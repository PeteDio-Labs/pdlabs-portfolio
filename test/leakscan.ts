// Scans lab render assets for detail that must never ship (PET-1111, CHG-0003). Ported from
// petedio-workspace lab-scene/render/leakscan.py.
//
//   bun run test/leakscan.ts [PATH...]     (default: public/adventure and the study screenshots)
//
// It reads every string a reader of a file can get back: the path, a PNG's text and metadata chunks,
// and in a glTF binary the JSON chunk's keys and values, the printable runs everywhere else and the
// text chunks of any embedded PNG. It names each hit by kind and file, never by the matched text.
// It exits 1 on a hit, on a file it cannot read, and on a run that read no files. This repo is
// public, so the patterns describe shapes and never list a real lab name.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

const PUBLISHED_HOSTS = new Set(['pdlab.dev', 'www.pdlab.dev']);

const LEAKS: [string, (s: string) => boolean][] = [
  ['an IP address', (s) => /(?<![0-9])\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(?![0-9])|(?<![0-9a-z:])(?:fe80|f[cd][0-9a-f]{2}|[23][0-9a-f]{3}):[0-9a-f]{0,4}:[0-9a-f:]*/i.test(s)],
  ['a Proxmox node name', (s) => /pve[\s_-]?\d/i.test(s)],
  ['a tailnet name', (s) => /\.ts\.net|tailnet/i.test(s)],
  ['a VMID', (s) => /(?<![a-z0-9])(?:vmid|ctid|lxc)s?(?![a-z])|(?<![a-z0-9])(?:(?:vm|ct) id(?![a-z])|(?:pct|qm) \d)|(?<![a-z0-9])(?:ct|vm)s?[\s_-]?\d{1,4}(?![a-z0-9])/i.test(s)],
  ['a port', (s) => /:\d{2,5}\b|(?<![a-z])ports?(?![a-z])/i.test(s)],
  ['an unpublished hostname', (s) =>
    (s.match(/(?<![a-z0-9.-])(?:[a-z0-9-]+\.)*pdlab\.dev(?![a-z0-9-])/gi) ?? []).some((h) => !PUBLISHED_HOSTS.has(h.toLowerCase())) ||
    /[a-z0-9-]\.(?:local|lan|internal|localdomain|home\.arpa)(?![a-z0-9-])/i.test(s)],
];

export const PNG_SIG = Buffer.from('\x89PNG\r\n\x1a\n', 'latin1');

export class Unreadable extends Error {}

const printableRuns = (b: Buffer): string[] => b.toString('latin1').match(/[\x20-\x7e]{4,}/g) ?? [];

/** Every string in a PNG outside the pixel data, with compressed text inflated. */
export function pngStrings(data: Buffer): string[] {
  if (!data.subarray(0, 8).equals(PNG_SIG)) throw new Unreadable('not a PNG');
  const out: string[] = [];
  let i = 8;
  while (i < data.length) {
    if (i + 8 > data.length) throw new Unreadable('a PNG chunk header is cut short');
    const n = data.readUInt32BE(i);
    const kind = data.toString('latin1', i + 4, i + 8);
    if (i + 12 + n > data.length) throw new Unreadable('a PNG chunk is cut short');
    const body = data.subarray(i + 8, i + 8 + n);
    i += 12 + n;
    if (kind === 'IDAT') continue;
    if (kind === 'iCCP') {
      // name\0, compression method, then a deflated colour profile
      const z = body.indexOf(0);
      out.push(body.toString('latin1', 0, z), ...printableRuns(inflateSync(body.subarray(z + 2))));
      continue;
    }
    if (kind !== 'tEXt' && kind !== 'zTXt' && kind !== 'iTXt') {
      out.push(...printableRuns(body));
      continue;
    }
    const cut = (b: Buffer): [Buffer, Buffer] => {
      const z = b.indexOf(0);
      return z < 0 ? [b, b.subarray(b.length)] : [b.subarray(0, z), b.subarray(z + 1)];
    };
    const [key, rest] = cut(body);
    out.push(key.toString('latin1'));
    if (kind === 'tEXt') out.push(rest.toString('latin1'));
    else if (kind === 'zTXt') out.push(inflateSync(rest.subarray(1)).toString('latin1'));
    else {
      // iTXt: compressed flag, method, language\0, translated key\0, text
      const [lang, afterLang] = cut(rest.subarray(2));
      const [translated, text] = cut(afterLang);
      out.push(lang.toString('utf8'), translated.toString('utf8'), (rest[0] ? inflateSync(text) : text).toString('utf8'));
    }
  }
  return out;
}

/** Every key and string value in parsed JSON. A number is judged by the key that names it. */
function walk(v: unknown, out: string[]): void {
  if (typeof v === 'string') {
    const inline = /^data:[^,]*;base64,(.*)$/s.exec(v);
    if (!inline) out.push(v);
    else {
      const bytes = Buffer.from(inline[1]!, 'base64');
      out.push(...(bytes.subarray(0, 8).equals(PNG_SIG) ? pngStrings(bytes) : printableRuns(bytes)));
    }
  }
  else if (Array.isArray(v)) for (const x of v) walk(x, out);
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      out.push(k);
      walk(x, out);
    }
  }
}

/** The JSON chunk's keys and values, the printable runs elsewhere, and the text of embedded PNGs. */
export function glbStrings(data: Buffer): string[] {
  if (data.length < 20 || data.toString('latin1', 0, 4) !== 'glTF') throw new Unreadable('not a glTF binary');
  const out = printableRuns(data.subarray(0, 12));
  let i = 12;
  while (i < data.length) {
    if (i + 8 > data.length) throw new Unreadable('a glTF chunk header is cut short');
    const n = data.readUInt32LE(i);
    const kind = data.toString('latin1', i + 4, i + 8);
    const body = data.subarray(i + 8, i + 8 + n);
    if (body.length !== n) throw new Unreadable('a glTF chunk is cut short');
    out.push(...printableRuns(data.subarray(i, i + 8)));
    if (kind === 'JSON') walk(JSON.parse(body.toString('utf8')), out);
    else {
      out.push(...printableRuns(body));
      // A texture's compressed text is invisible to the printable runs, so read each PNG up to its IEND.
      for (let at = body.indexOf(PNG_SIG); at >= 0; at = body.indexOf(PNG_SIG, at + 1)) {
        const end = body.indexOf('IEND', at, 'latin1');
        if (end < 0) throw new Unreadable('an embedded PNG is cut short');
        out.push(...pngStrings(body.subarray(at, end + 8)));
      }
    }
    i += 8 + n;
  }
  return out;
}

export function stringsOf(path: string): string[] {
  const data = readFileSync(path);
  if (data.subarray(0, 8).equals(PNG_SIG)) return pngStrings(data);
  if (data.toString('latin1', 0, 4) === 'glTF') return glbStrings(data);
  if (path.endsWith('.json')) {
    const out: string[] = [];
    walk(JSON.parse(data.toString('utf8')), out);
    return out;
  }
  throw new Unreadable(`${path} is not a PNG, a glTF binary or JSON`);
}

/** Files under a path. A directory is read whole, so a new asset is scanned without a list to update. */
function filesUnder(path: string): string[] {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).sort().flatMap((name) => filesUnder(join(path, name)));
}

export function scan(paths: string[]): { files: number; strings: number; hits: string[] } {
  let files = 0;
  let strings = 0;
  const hits = new Set<string>();
  for (const p of paths.flatMap(filesUnder)) {
    let found: string[];
    try {
      found = [p, ...stringsOf(p)];
    } catch (e) {
      // A parser's message can quote the file, and CI logs are public: name the file and the kind of error only.
      throw new Unreadable(`${p}: ${e instanceof Unreadable ? e.message : (e as Error).name}`);
    }
    files += 1;
    strings += found.length;
    for (const s of found) {
      // Read `ssh_port` and `hostVmid` as words too.
      const words = s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
      for (const [what, leaks] of LEAKS) if (leaks(s) || leaks(words)) hits.add(`${what} in ${p}`);
    }
  }
  return { files, strings, hits: [...hits].sort() };
}

export function main(argv: string[]): number {
  let r: ReturnType<typeof scan>;
  try {
    r = scan(argv.length ? argv : ['public/adventure', ...[...new Bun.Glob('public/studies/**/*.png').scanSync('.')].sort()]);
  } catch (e) {
    console.error(`leakscan: could not read a file: ${e instanceof Error ? e.message : e}`);
    return 1;
  }
  for (const h of r.hits) console.log(`leakscan: hit: ${h}`);
  console.log(`leakscan: read ${r.files} files, ${r.strings} strings, ${r.hits.length} hits`);
  if (r.files === 0) console.error('leakscan: read no files, so nothing is proven');
  return r.hits.length || r.files === 0 ? 1 : 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));
