// Seeds the case-study table from content/studies/*.json, then writes .cache/updated.json for the build.
// The table is a read model: git stays the source of truth. A row's `modified` changes only when the
// study's content hash changes, so a re-seed with no edits keeps the date. Uses the aws CLI, which the
// deploy runner has, so the repo keeps zero runtime dependencies.
//
//   bun run scripts/studies-table.ts            seed, then write .cache/updated.json
//   bun run scripts/studies-table.ts --read     only read the table and write .cache/updated.json (staging)
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

export interface Row { slug: string; hash: string; modified: string }

/**
 * Pure: what to write and delete so the table matches `local`. A row keeps its `modified` when the hash is unchanged.
 * A study with no row yet takes `firstSeen(slug)`, its last commit date, so a first seed or a rebuilt table does not
 * stamp every study with the deploy date. A changed study takes `now`.
 */
export function plan(local: Record<string, string>, remote: Row[], now: string, firstSeen: (slug: string) => string = () => now) {
  const byslug = new Map(remote.map((r) => [r.slug, r]));
  const put: Row[] = [];
  const keep: Row[] = [];
  for (const [slug, hash] of Object.entries(local).sort()) {
    const r = byslug.get(slug);
    if (r && r.hash === hash) keep.push(r);
    else put.push({ slug, hash, modified: r ? now : firstSeen(slug) });
  }
  const del = remote.filter((r) => !(r.slug in local)).map((r) => r.slug).sort();
  return { put, keep, del };
}

export const hashOf = (text: string) => createHash('sha256').update(text).digest('hex');

function aws(args: string[]): string {
  const p = Bun.spawnSync(['aws', ...args, '--region', 'us-east-2', '--output', 'json'], { stdout: 'pipe', stderr: 'pipe' });
  if (p.exitCode !== 0) throw new Error(`aws ${args.slice(0, 2).join(' ')} failed: ${p.stderr.toString().trim()}`);
  return p.stdout.toString();
}

function git(args: string[]): string {
  const p = Bun.spawnSync(['git', '-C', `${import.meta.dir}/..`, ...args], { stdout: 'pipe', stderr: 'pipe' });
  if (p.exitCode !== 0) throw new Error(`git ${args[0]} failed: ${p.stderr.toString().trim()}`);
  return p.stdout.toString().trim();
}

/** The last commit date of a study file. A shallow clone would report the deployed commit for every file, so it stops. */
function committed(slug: string): string {
  if (git(['rev-parse', '--is-shallow-repository']) !== 'false') throw new Error('the clone is shallow, so git cannot date a study; check out with fetch-depth: 0');
  const when = git(['log', '-1', '--format=%cI', '--', `content/studies/${slug}.json`]);
  return when ? new Date(when).toISOString() : new Date().toISOString();
}

function scan(table: string): Row[] {
  const out = JSON.parse(aws(['dynamodb', 'scan', '--table-name', table, '--projection-expression', 'slug, #h, modified', '--expression-attribute-names', '{"#h":"hash"}']));
  return (out.Items ?? []).map((i: any) => ({ slug: i.slug.S, hash: i.hash.S, modified: i.modified.S }));
}

if (import.meta.main) {
  const table = process.env.STUDIES_TABLE;
  if (!table) throw new Error('STUDIES_TABLE is not set');
  const readOnly = process.argv.includes('--read');
  const dir = `${import.meta.dir}/../content/studies`;
  const local: Record<string, string> = {};
  const bodies: Record<string, string> = {};
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const text = JSON.stringify(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
    local[f.slice(0, -5)] = hashOf(text);
    bodies[f.slice(0, -5)] = text;
  }
  const remote = scan(table);
  const { put, keep, del } = plan(local, remote, new Date().toISOString(), committed);
  if (!readOnly) {
    for (const r of put) aws(['dynamodb', 'put-item', '--table-name', table, '--item', JSON.stringify({ slug: { S: r.slug }, hash: { S: r.hash }, modified: { S: r.modified }, body: { S: bodies[r.slug]! } })]);
    for (const slug of del) aws(['dynamodb', 'delete-item', '--table-name', table, '--key', JSON.stringify({ slug: { S: slug } })]);
  }
  const after = readOnly ? remote : [...keep, ...put];
  const missing = Object.keys(local).filter((s) => !after.some((r) => r.slug === s));
  if (missing.length) throw new Error(`no row for ${missing.length} studies: ${missing.join(', ')}`);
  mkdirSync(`${import.meta.dir}/../.cache`, { recursive: true });
  writeFileSync(`${import.meta.dir}/../.cache/updated.json`, JSON.stringify(Object.fromEntries(after.map((r) => [r.slug, r.modified])), null, 2) + '\n');
  console.log(`studies table ${readOnly ? 'read' : 'seeded'}: read ${remote.length} rows, wrote ${put.length}, kept ${keep.length}, deleted ${readOnly ? 0 : del.length}; .cache/updated.json holds ${after.length} dates for ${Object.keys(local).length} studies`);
}
