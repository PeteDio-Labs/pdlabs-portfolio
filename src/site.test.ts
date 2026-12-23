import { test, expect } from 'bun:test';
import { esc } from './html.ts';
import { CHAPTERS, adventurePage } from './adventure.ts';
import { ROLES } from './roles.ts';
import { LOST, roleStudies, LOST_LOOKS, SERVICES, aboutPage, bySlug, isResultHeading, kitMoved, landingPage, legalPage, notFoundPage, pageFor, personJsonLd, sectionIds, studyPage, workPage, type Page } from './pages.ts';
import { document as render } from './document.tsx';
import { llmsTxt, robotsTxt, sitemapFiles, sitemapXml } from './seo.ts';
import { motionScript } from './script.ts';

import { site, studies, featured, latest, fit, type CaseStudy } from './content.ts';

// The client bundle, as the build writes it. It carries the router, the app and the kit's behaviour.
const built = await Bun.build({ entrypoints: ['src/client.tsx'], target: 'browser', format: 'iife', define: { 'process.env.CF_ANALYTICS_TOKEN': '""' }, plugins: [{ name: 'content', setup(b) { b.onResolve({ filter: /(^|\/)content\.ts$/ }, () => ({ path: 'c', namespace: 'c' })); b.onLoad({ filter: /.*/, namespace: 'c' }, () => ({ loader: 'js', contents: `export * from ${JSON.stringify(import.meta.dir + '/content-core.ts')}; export const studies = [], fit = {}, featured = {}, latest = undefined, tags = [];` })); } }] });
const appScript = built.success ? await built.outputs[0]!.text() : '';

// Each page as the build writes it: the head, then the app shell rendered to HTML.
const home = () => render(landingPage());
const about = () => render(aboutPage());
const workIndex = () => render(workPage());
const notFound = () => render(notFoundPage());
const legal = (slug: 'privacy' | 'terms') => render(legalPage(slug));
const study = (s: (typeof studies)[number]) => render(studyPage(s));

const all = () => [home(), about(), workIndex(), notFound(), legal('privacy'), legal('terms'), ...studies.map(study)];

test('every page has one h1, a title, and a description', () => {
  for (const html of all()) {
    expect(html.match(/<h1[ >]/g)?.length).toBe(1);
    expect(html).toMatch(/<title>[^<]+<\/title>/);
    expect(html).toMatch(/<meta name="description" content="[^"]+">/);
  }
});

test('case studies carry no draft markers or private details', () => {
  const text = all().join('\n');
  expect(text).not.toContain('[TODO');
  expect(text).not.toMatch(/192\.168\.|\.internal|petedio-ops|ghp_|hvs\./);
});

test('every case study links to the previous one, the next one and back', () => {
  studies.forEach((s, i) => {
    const html = study(s);
    const next = studies[(i + 1) % studies.length];
    const prev = studies[(i + studies.length - 1) % studies.length];
    expect(html).toContain('href="/work.html"');
    expect(html).toContain(`href="/work/${next.slug}.html"`);
    expect(html).toContain(`href="/work/${prev.slug}.html"`);
    expect(html).not.toContain(`href="/work/${s.slug}.html"`);
  });
});

test('the nav is the same on every page and marks the current one, and each tab is a page of its own', () => {
  const nav = (html: string) => html.match(/<nav class="toon-nav [^"]*" aria-label="Main">(.*?)<\/nav>/s)![1];
  expect(nav(home())).toBe('<a href="/" aria-current="page">Home</a><a href="/work.html">Work</a><a href="/roles.html">Roles</a><a href="/about.html">About</a>');
  expect(nav(about())).toBe('<a href="/">Home</a><a href="/work.html">Work</a><a href="/roles.html">Roles</a><a href="/about.html" aria-current="page">About</a>');
  for (const page of [workIndex(), study(studies[0])]) expect(nav(page)).toBe('<a href="/">Home</a><a href="/work.html" aria-current="page">Work</a><a href="/roles.html">Roles</a><a href="/about.html">About</a>');
  expect(nav(notFound())).toBe('<a href="/">Home</a><a href="/work.html">Work</a><a href="/roles.html">Roles</a><a href="/about.html">About</a>');
  for (const html of [home(), about()]) expect(html).toContain('<main id="main" tabindex="-1"');
  // The sections that moved to About leave no id behind on the landing page.
  for (const id of ['about', 'how', 'review']) expect(home()).not.toContain(`id="${id}"`);
});

test('home leads with the featured study, then the three newest others, and links to /work', () => {
  const html = home();
  const rest = studies.filter((s) => s !== featured).slice(0, 3);
  expect(rest).toHaveLength(3);
  expect(rest[0]).toBe(latest!);
  expect(html).toContain(`/work/${featured.slug}.html`);
  for (const s of rest) expect(html).toContain(`/work/${s.slug}.html`);
  expect(html.match(/<article[^>]* data-home="lead"/g)?.length).toBe(1);
  expect(html.match(/<article[^>]* data-home="card"/g)?.length).toBe(3);
  // The lead comes first, and the cards are the compact kind: no summary.
  expect(html.indexOf('data-home="lead"')).toBeLessThan(html.indexOf('data-home="card"'));
  const cards = html.split('data-home="card"').slice(1).map((c) => c.slice(0, c.indexOf('</article>')));
  for (const c of cards) expect(c).not.toMatch(/<p class="my-0">/);
  expect(html).toContain('href="/work.html"');
  // On a phone the row is a pile of cards you flip through, labelled, with real links in every card.
  expect(html).toMatch(/role="group" aria-roledescription="carousel" aria-label="More recent case studies"/);
});

test('the proof strip reads its figures from the studies and links each to its source', () => {
  const html = home();
  const gate = studies.find((s) => s.slug === 'agent-merge-gate')!;
  const rack = studies.find((s) => s.slug === 'rack-loss-recovery')!;
  const patching = studies.find((s) => s.slug === 'fleet-patching')!;
  // 1,200+ is the one figure with no field of its own, so this guards it against its source.
  expect(gate.summary).toContain('Over 1,200 pull requests');
  // The patching label names the guest count, which lives in that study's own stat label.
  expect(patching.stat.label).toContain('across 21 guests');
  const cells = [...html.matchAll(/<a class="toon-strip-item" href="([^"]+)"><span class="toon-strip-value"[^>]*>([^<]*)<\/span>/g)].map((m) => [m[1], m[2]]);
  expect(cells).toEqual([
    ['/work/agent-merge-gate.html', '1,200+'],
    ['/work/rack-loss-recovery.html', esc(rack.stat.value)],
    ['/work/fleet-patching.html', esc(patching.stat.value)],
    ['/work.html', String(studies.length)],
  ]);
  expect(html.indexOf('toon-strip')).toBeGreaterThan(html.indexOf('toon-blink'));
  expect(html.indexOf('toon-strip')).toBeLessThan(html.indexOf('id="work"'));
});

test('the landing page offers the work, then the services Pedro maintains', () => {
  const html = home();
  const nums = [...html.matchAll(/<span class="toon-kicker-num">(\d+)<\/span><span class="toon-kicker-label">([^<]*)</g)].map((m) => [m[1], m[2]]);
  expect(nums).toEqual([['01', 'The work'], ['02', 'The upkeep']]);
  expect(html.indexOf('<section id="work"')).toBeLessThan(html.indexOf('<section id="services"'));
  expect(html).toContain('href="/about.html">About me, and how I work</a>');
});

test('the services list is technology only, with public-safe names', () => {
  const html = home();
  const list = html.slice(html.indexOf('data-home="services"'), html.indexOf('</section>', html.indexOf('data-home="services"')));
  expect(list.match(/class="toon-row" role="listitem"/g)).toHaveLength(SERVICES.length);
  const text = SERVICES.map((r) => `${r.lead} ${r.title} ${r.sub}`).join('\n');
  // Media services stay off the list (Pedro, 2026-11-18), and so does anything that names a host, an address or an account.
  expect(text).not.toMatch(/plex|sonarr|radarr|prowlarr|bazarr|qbit|torrent|arr stack/i);
  expect(text).not.toMatch(/192\.168|\.pdlab\.dev|\.internal|https?:\/\/|CT \d|\b\d{12}\b/);
  for (const name of ['Authentik', 'Vault', 'Plane', 'pete-bot', 'Prometheus', 'AWS failover']) expect(text).toContain(name);
});

test('the about page leads with who Pedro is, then the method and the review', () => {
  const html = about();
  const nums = [...html.matchAll(/<span class="toon-kicker-num">(\d+)<\/span><span class="toon-kicker-label">([^<]*)</g)].map((m) => [m[1], m[2]]);
  expect(nums).toEqual([['01', 'About'], ['02', 'The method'], ['03', 'The review']]);
  for (const id of ['how', 'review']) expect(html).toContain(`<section id="${id}"`);
  expect(html.indexOf('id="about-h"')).toBeLessThan(html.indexOf('id="how"'));
  expect(html.indexOf('id="how"')).toBeLessThan(html.indexOf('id="review"'));
  for (const t of ['One task, one session, one branch.', 'Nothing merges unreviewed.', 'Declared, not hand-run.']) expect(html).toContain(t);
  expect(html.match(/class="toon-step-arrow" aria-hidden="true"/g)).toHaveLength(2);
  const panel = html.slice(html.indexOf('class="toon-panel"'));
  expect(panel).toContain('pedro-cutout.webp');
  expect(panel).toContain('toon-bubble-up');
  expect(panel).toContain('toon-bubble-left');
  expect(panel).toContain(`href="${site.linkedin}"`);
  expect(panel).toContain(`href="${site.github}"`);
  expect(panel).toContain(esc(site.background));
});

test('the home page keeps one primary button in the hero and a text link for the repos', () => {
  const hero = home().slice(0, home().indexOf('toon-strip'));
  expect(hero.match(/class="toon-btn /g)?.length).toBe(1);
  expect(hero).toContain(`<a class="toon-link inline-flex min-h-[44px] items-center" href="${site.org}">Browse the repos</a>`);
});

test('the proof strip fails the build when a study it reads is missing', () => {
  expect(() => bySlug('no-such-study')).toThrow('no-such-study');
  expect(bySlug('fleet-patching').slug).toBe('fleet-patching');
});

test('studies are newest first, with unique slugs and real dates', () => {
  const dates = studies.map((s) => s.date);
  expect(dates).toEqual([...dates].sort().reverse());
  expect(new Set(studies.map((s) => s.slug)).size).toBe(studies.length);
});

test('/work lists every study without JavaScript, and its controls start hidden', () => {
  const html = workIndex();
  for (const x of studies) expect(html).toContain(`href="/work/${x.slug}.html"`);
  expect(html.match(/<article[^>]* data-study/g)?.length).toBe(studies.length);
  expect(html).toMatch(/id="study-controls"[^>]*hidden/);
  expect(html).toContain('id="study-sort"');
  expect(html).toMatch(/data-tag(="")?[ >]/);
});

test('every page ships the main nav with Work pointing at /work', () => {
  expect(study(studies[0])).toContain('<a href="/work.html" aria-current="page">Work</a>');
  expect(workIndex()).toContain('<a href="/work.html" aria-current="page">Work</a>');
});

test('the privacy page says no cookies, so no page or script sets one or uses web storage beyond the motion setting', () => {
  // The privacy page names these APIs, so it is left out of the scan. The one allowed use is the motion
  // switch's saved choice, which the privacy page states.
  // The bundle holds the privacy text, which names these APIs to say the site does not use them, so that sentence is left out of the scan.
  const text = [home(), notFound(), ...studies.map(study), appScript.replace(/"The site sets no cookies[^"]*"/, '')].join('\n');
  expect(text).not.toMatch(/document\.cookie|sessionStorage|indexedDB|Set-Cookie/i);
  expect([...(text + motionScript).matchAll(/localStorage\.\w+\('([^']+)'/g)].every((m) => m[1] === 'pd-motion')).toBe(true);
  expect(legal('privacy')).toContain('pd-motion');
  expect(legal('privacy')).toContain('sets no cookies');
});

test('every page loads the one app script, deferred, and the motion script in the head', () => {
  const pages = all();
  expect(pages.length).toBeGreaterThan(20);
  expect(appScript.length).toBeGreaterThan(10_000);
  for (const html of pages) {
    expect(html).toContain('<script src="/app.js" defer></script>');
    expect(html).toContain('<script src="/motion.js"></script>');
    expect(html).not.toContain('/site.js');
    expect(html).not.toContain('/toonish.js');
    expect(html).toContain('<div id="root">');
  }
});

test('every route is a real file the router also knows, with or without .html', () => {
  for (const path of ['/', '/about.html', '/work.html', '/roles.html', ...ROLES.map((r) => `/roles/${r.slug}.html`), '/privacy.html', '/terms.html', ...studies.map((x) => `/work/${x.slug}.html`)]) expect(pageFor(path)?.path).toBe(path);
  // CloudFront rewrites the extensionless address, and the router takes it too.
  expect(pageFor('/about')?.path).toBe('/about.html');
  expect(pageFor('/work/')?.path).toBe('/work.html');
  expect(pageFor('/no-such-page')).toBeUndefined();
  expect(pageFor('/ui.html')).toBeUndefined();
  // A study's page is fetched by the browser, so the bundle does not carry its text.
  expect(pageFor(`/work/${studies[0].slug}.html`)?.remote).toBe(true);
});

test('no page carries an inline script, so the CSP needs no hash', () => {
  for (const html of all()) {
    const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>/g)].filter((m) => !m[1].includes('application/ld+json'));
    expect(inline.length).toBe(0);
  }
});

test('every page has Open Graph and Twitter tags, and the 404 is noindex', () => {
  for (const html of all()) {
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="twitter:card"');
    expect(html).toContain('rel="canonical"');
  }
  expect(notFound()).toContain('name="robots" content="noindex"');
  expect(home()).not.toContain('noindex');
});

test('footer links the privacy and terms pages', () => {
  for (const html of all()) {
    expect(html).toContain('href="/privacy.html"');
    expect(html).toContain('href="/terms.html"');
  }
});

test('sitemap lists given pages, robots points at it and allows all crawlers', () => {
  const xml = sitemapXml(['index.html', 'work/a.html', 'privacy.html'], '2026-01-01');
  expect(xml).toContain('<loc>https://pdlab.dev/</loc>');
  expect(xml).toContain('<loc>https://pdlab.dev/work/a.html</loc>');
  expect(robotsTxt()).toContain('Sitemap: https://pdlab.dev/sitemap.xml');
  expect(robotsTxt()).not.toMatch(/Disallow:\s*\//);
});

test('llms.txt names the person and every case study', () => {
  const txt = llmsTxt();
  expect(txt).toContain(site.name);
  for (const s of studies) expect(txt).toContain(`/work/${s.slug}.html`);
});

test('home carries valid JSON-LD and states the background in About', () => {
  const html = home();
  const m = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s);
  expect(m).not.toBeNull();
  expect(JSON.parse(m![1])).toEqual(JSON.parse(JSON.stringify(personJsonLd())));
  expect(html).toContain('studying for an M.S. in computer science');
  // The M.S. is in progress: the page must not say he holds it.
  expect(site.background).not.toMatch(/master/i);
  expect(site.background).toMatch(/studying for an M\.S\./);
  expect(html).toContain('one year at Apple as a full-stack engineer');
});

test('sitemap source covers the work index, and llms.txt points at the list and its JSON', () => {
  expect(llmsTxt()).toContain('https://pdlab.dev/work.html');
  expect(llmsTxt()).toContain('https://pdlab.dev/studies.json');
});

test('footer links open Privacy and Terms in a modal and stay real links without JavaScript', async () => {
  for (const html of all()) {
    expect(html).toContain('href="/privacy.html" data-toon-modal');
    expect(html).toContain('href="/terms.html" data-toon-modal');
    expect(html).toContain('class="toon-link whitespace-nowrap" href="https://github.com/PeteDio-Labs/toonish-ui"');
    expect(html).not.toContain('href="/ui.html"');
  }
  expect(appScript).toContain('showModal');
  // The kit's own script never writes markup from a string. The app does, only from the build's own page strings and the site's own files.
  expect(await Bun.file('node_modules/toonish-ui/dist/toonish.js').text()).not.toMatch(/innerHTML|eval\(|document\.write/);
  expect(appScript).not.toMatch(/\beval\(|document\.write/);
});

test('no page loads a font or stylesheet from Google, because the fonts are self-hosted', () => {
  for (const html of all()) expect(html).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
});

test('every case study ends with a hiring call to action, and the fit notes name real studies', () => {
  for (const s of studies) {
    const html = study(s);
    expect(html).toContain('id="hire-h"');
    expect(html).toContain(`href="${site.linkedin}"`);
  }
  for (const slug of Object.keys(fit)) expect(study(studies.find((s) => s.slug === slug)!)).toContain('Why it matters for hiring teams');
  expect(Object.keys(fit).length).toBeGreaterThan(0);
  expect(study(studies[0])).toContain('Hiring for AI automation or forward-deployed engineering?');
  expect(home()).toContain(site.linkedin);
});

test('a stat figure shrinks as its value gets longer, so it fits its card', () => {
  const sizes = (html: string) => [...html.matchAll(/toon-type-flat block max-w-full leading-none[^>]*font-size:(\d+)px/g)].map((m) => Number(m[1]));
  const bySize = studies.map((s) => ({ s, size: sizes(study(s))[0] }));
  for (const { size } of bySize) {
    expect(size).toBeGreaterThanOrEqual(18);
    expect(size).toBeLessThanOrEqual(72);
  }
  const short = bySize.find((x) => x.s.stat.value.length <= 4)!;
  const long = bySize.find((x) => x.s.stat.value.length >= 11)!;
  expect(short).toBeDefined();
  expect(long).toBeDefined();
  expect(long.size).toBeLessThan(short.size);
  // The lead story and the three compact cards each carry one sized figure.
  expect(sizes(home()).length).toBe(4);
});

test('sitemap dates a page by its own date and leaves the moved kit page out', () => {
  const xml = sitemapXml(['work/a.html', 'index.html'], '2026-01-01', { 'work/a.html': '2025-05-05' });
  expect(xml).toContain('<loc>https://pdlab.dev/work/a.html</loc><lastmod>2025-05-05</lastmod>');
  expect(xml).toContain('<loc>https://pdlab.dev/</loc><lastmod>2026-01-01</lastmod>');
  expect(kitMoved()).toContain('<meta name="robots" content="noindex">');
  expect(sitemapFiles(['index.html', 'ui.html', '404.html', 'work.html'])).toEqual(['index.html', 'work.html']);
});

test('home JSON-LD links GitHub and LinkedIn as the same person', () => {
  expect(personJsonLd().mainEntity.sameAs).toEqual(expect.arrayContaining([site.github, site.linkedin]));
});

test('headings never skip a level on any page', () => {
  for (const html of all()) {
    let prev = 0;
    for (const m of html.matchAll(/<h([1-6])[ >]/g)) {
      const level = Number(m[1]);
      expect(level - prev).toBeLessThanOrEqual(1);
      prev = level;
    }
  }
});

test('every <img> has an alt attribute', () => {
  for (const html of all()) for (const m of html.matchAll(/<img\b[^>]*>/g)) expect(m[0]).toMatch(/\balt=/);
});

// WCAG contrast of the palette pairs the site uses for text: paper on ground, and ink on every fill.
test('palette text pairs meet WCAG AA contrast (4.5:1)', async () => {
  // The palette is the toonish-ui package's: read its token file.
  const tokens = (await Bun.file('node_modules/toonish-ui/tokens/toonish.tokens.json').json()) as { color: Record<string, { $value: string }> };
  const color = (n: string) => tokens.color[n]!.$value;
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const pairs: [string, string][] = [['paper', 'ground'], ['ink', 'paper'], ['ink', 'blue'], ['ink', 'red'], ['ink', 'yellow'], ['ink', 'violet']];
  for (const [fg, bg] of pairs) expect(ratio(color(fg), color(bg))).toBeGreaterThanOrEqual(4.5);
});

test('the JSON API lists every study and carries one file per study, without private fields', async () => {
  const { apiFiles } = await import('./api.ts');
  const files = apiFiles(studies, fit);
  expect(Object.keys(files)).toHaveLength(studies.length + 1);
  const index = JSON.parse(files['api/studies.json']);
  expect(index.map((s: any) => s.slug)).toEqual(studies.map((s) => s.slug));
  for (const s of studies) {
    const one = JSON.parse(files[`api/studies/${s.slug}.json`]);
    expect(one.slug).toBe(s.slug);
    expect(one.sections.length).toBeGreaterThan(0);
    expect(one.api).toBe(`/api/studies/${s.slug}.json`);
    expect(index.find((i: any) => i.slug === s.slug).api).toBe(one.api);
  }
  const text = Object.values(files).join('\n');
  expect(text).not.toContain('"sources"');
  expect(text).not.toMatch(/192\.168\.|ghp_|hvs\./);
});

test('the CSP stays tight: the API adds no inline script and no new origin to the pages', () => {
  for (const html of all()) expect(html).not.toMatch(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/);
});

test('study screenshots render with alt text, size, caption and transcript, and ship in the build', () => {
  const s = studies.find((x) => x.slug === 'media-assistant-discovery-to-demo')!;
  const shots = s.sections.flatMap((sec) => sec.shots ?? []);
  expect(shots.length).toBeGreaterThan(0);
  const html = study(s);
  for (const h of shots) {
    expect(html).toContain(`src="/studies/${s.slug}/${h.file}"`);
    expect(html).toMatch(new RegExp(`<img src="/studies/${s.slug}/${h.file}" alt="[^"]+" width="${h.width}" height="${h.height}"`));
    expect(html).toContain(esc(h.caption));
  }
  expect(html).toContain('toon-shot-text');
  expect(html.match(/aria-label="Open the full-size picture: /g)?.length).toBe(shots.length);
});

test('the site study page links to the kit repository, not the removed kit page', () => {
  const html = study(studies.find((s) => s.slug === 'how-this-site-is-built')!);
  expect(html).toContain('href="https://github.com/PeteDio-Labs/toonish-ui"');
  expect(html).not.toContain('ui.html');
});

test('every preloaded font is a file the kit ships', () => {
  const { existsSync } = require('node:fs');
  const hrefs = [...home().matchAll(/<link rel="preload" href="\/fonts\/([^"]+)" as="font"/g)].map((m) => m[1]);
  expect(hrefs.length).toBe(2);
  for (const f of hrefs) expect(existsSync(`node_modules/toonish-ui/dist/fonts/${f}`)).toBe(true);
});

test('a study with facts shows them as tiles, and every table has a caption, headers and rows', () => {
  const withFacts = studies.filter((s) => s.facts);
  const withTables = studies.flatMap((s) => s.sections.filter((x) => x.table).map((x) => ({ s, t: x.table! })));
  expect(withFacts.length).toBeGreaterThan(0);
  expect(withTables.length).toBeGreaterThan(0);
  for (const s of withFacts) {
    const html = study(s);
    const tiles = [...html.matchAll(/<div class="toon-stat"><span class="toon-stat-label">([^<]*)<\/span><span class="toon-stat-value">([^<]*)<\/span>/g)].map((m) => [m[1], m[2]]);
    expect(tiles).toEqual(s.facts!.map((f) => [esc(f.label), esc(f.value)]));
  }
  for (const { s, t } of withTables) {
    const html = study(s);
    const at = html.indexOf(`<caption class="sr-only">${esc(t.caption)}</caption>`);
    expect(at).toBeGreaterThan(-1);
    const table = html.slice(at, html.indexOf('</table>', at));
    expect((table.match(/<th scope="col">/g) ?? []).length).toBe(t.columns.length);
    expect((table.match(/<th scope="row"/g) ?? []).length).toBe(t.rows.length);
    expect((table.match(/<td>/g) ?? []).length).toBe(t.rows.length * (t.columns.length - 1));
    if (!t.columns[0].trim()) expect(table).toContain('<th scope="col"><span class="sr-only">Item</span></th>');
  }
  const plain = studies.find((s) => !s.facts && !s.sections.some((x) => x.table));
  expect(plain).toBeDefined();
  expect(study(plain!)).not.toContain('toon-stats');
});

test('the JSON API carries a study\'s facts and its section tables', async () => {
  const { apiFiles } = await import('./api.ts');
  const files = apiFiles(studies, fit);
  const s = studies.find((x) => x.facts)!;
  const one = JSON.parse(files[`api/studies/${s.slug}.json`]);
  expect(one.facts).toEqual(s.facts);
  expect(one.sections.filter((x: any) => x.table).length).toBe(s.sections.filter((x) => x.table).length);
});

test('a malformed table or facts list fails the build with the file name', async () => {
  const { writeFileSync, rmSync, readFileSync } = await import('node:fs');
  const path = `${import.meta.dir}/../content/studies/zz-bad.json`;
  const base = JSON.parse(readFileSync(`${import.meta.dir}/../content/studies/ssh-ca.json`, 'utf8'));
  const run = async (patch: object) => {
    writeFileSync(path, JSON.stringify({ ...base, slug: 'zz-bad', ...patch }));
    try {
      const p = Bun.spawnSync(['bun', '-e', `import('${import.meta.dir}/content.ts')`], { stderr: 'pipe' });
      return { code: p.exitCode, err: p.stderr.toString() };
    } finally { rmSync(path); }
  };
  const ok = await run({});
  expect(ok.code).toBe(0);
  const row = await run({ sections: [{ heading: 'H', paragraphs: ['p'], table: { caption: 'c', columns: ['a', 'b'], rows: [['only one']] } }] });
  expect(row.code).not.toBe(0);
  expect(row.err).toContain('zz-bad.json');
  const facts = await run({ facts: [{ label: 'one', value: '1' }] });
  expect(facts.code).not.toBe(0);
  expect(facts.err).toContain('2 to 4');
  const many = await run({ facts: [1, 2, 3, 4, 5].map((n) => ({ label: `l${n}`, value: `${n}` })) });
  expect(many.err).toContain('2 to 4');
  const numeric = await run({ facts: [{ label: 'a', value: 1 }, { label: 'b', value: '2' }] });
  expect(numeric.err).toContain('zz-bad.json');
  const blankHead = await run({ sections: [{ heading: 'H', paragraphs: ['p'], table: { caption: 'c', columns: ['', '  '], rows: [['a', 'b']] } }] });
  expect(blankHead.err).toContain('text header');
  const noCaption = await run({ sections: [{ heading: 'H', paragraphs: ['p'], table: { caption: '', columns: ['a', 'b'], rows: [['a', 'b']] } }] });
  expect(noCaption.err).toContain('caption');
  const numCell = await run({ sections: [{ heading: 'H', paragraphs: ['p'], table: { caption: 'c', columns: ['a', 'b'], rows: [['a', 2]] } }] });
  expect(numCell.err).toContain('non-empty text cells');
});

test('the about page shows the cut-out portrait on the kit backdrop, with alt text, and the build ships the file', () => {
  const { existsSync, statSync } = require('node:fs');
  const html = about();
  const m = html.match(/<div class="toon-portrait"[^>]*>.*?<img src="\/pedro-cutout\.webp"[^>]*>/s);
  expect(m).not.toBeNull();
  expect(m![0]).toContain('<svg class="toon-portrait-bg"');
  expect(m![0]).toMatch(/alt="[^"]{20,}"/);
  expect(m![0]).toMatch(/width="640" height="768"/);
  expect(existsSync('public/pedro-cutout.webp')).toBe(true);
  expect(statSync('public/pedro-cutout.webp').size).toBeLessThan(60_000);
  expect(existsSync('public/pedro-headshot.webp')).toBe(false);
});

test('the landing and about pages have six sound effects between them, all hidden from readers, all shown on a phone, and none in the closing panel', () => {
  const words = (html: string) => [...html.matchAll(/<span class="toon-sfx[^"]*"[^>]*aria-hidden="true">((?:<span[^>]*>[^<]*<\/span>)+)<\/span>/g)].map((m) => [...m[1].matchAll(/>([^<]*)<\/span>/g)].map((x) => x[1]).join(''));
  expect(words(home())).toEqual(['MERGE!', 'SHIP!', 'FIXED!']);
  expect(words(about())).toEqual(['CLICK!', 'DEPLOY!', 'STACK!']);
  // STACK! is the stack list's title, so the heading keeps its words for a screen reader.
  expect(about()).toContain('<span class="sr-only">The stack</span>');
  for (const html of [home(), about()]) {
    if (html === about()) expect(html.slice(html.indexOf('<section id="about"'), html.indexOf('<section id="how"'))).not.toContain('toon-sfx');
    // Pedro, 2026-11-13: a phone showed only the hero's word. No word hides below md.
    expect(html).not.toMatch(/class="toon-sfx[^"]*\bhidden\b/);
  }
});

test('the hybrid diagram sits in a window like the hero terminal: a title bar with three dots, hidden from readers', () => {
  const html = about();
  const win = html.slice(html.indexOf('data-home="window"'), html.indexOf('Hybrid by design'));
  expect(win).toContain('bg-toon-violet');
  expect(win).toContain('aria-hidden="true"');
  expect(win.match(/rounded-full/g)).toHaveLength(3);
});

test('the stack on the about page is a kit list of six labelled rows, not a bullet list', () => {
  const html = about();
  const stack = html.slice(html.indexOf('data-home="stack"'), html.indexOf('</section>', html.indexOf('data-home="stack"')));
  expect(stack.match(/class="toon-row" role="listitem"/g)).toHaveLength(6);
  expect([...stack.matchAll(/toon-row-lead">([^<]*)</g)].map((m) => m[1])).toEqual(['Compute', 'Cloud', 'IaC', 'Secrets', 'Runtime', 'AI']);
  expect(html).not.toContain('list-disc');
  // The stack and both drawings of the hybrid diagram name the Lambda watchdog.
  expect(stack).toContain('Lambda watchdog');
  expect(html.match(/>Lambda<\/text>/g)).toHaveLength(2);
});

test('the home row is a deck of the three newest studies that are not featured, and it has no sideways scroller', () => {
  const html = home();
  const at = html.indexOf('class="toon-deck"');
  expect(at).toBeGreaterThan(-1);
  const deckHtml = html.slice(at, html.indexOf('All ' + studies.length + ' case studies<span', at));
  const rest = studies.filter((s) => s !== featured).slice(0, 3);
  expect(deckHtml.match(/data-home="card"/g)).toHaveLength(3);
  expect(deckHtml.match(/class="toon-deck-card" role="group" aria-roledescription="slide" aria-label="\d of 3"/g)).toHaveLength(3);
  const hrefs = [...deckHtml.matchAll(/<a class="toon-link inline-flex min-h-\[44px\] items-center self-start" href="(\/work\/[^"]+)"/g)].map((m) => m[1]);
  expect(hrefs).toEqual(rest.map((s) => `/work/${s.slug}.html`));
  expect(deckHtml).not.toMatch(/overflow-x-auto|snap-x|snap-mandatory|snap-start|w-\[78%\]/);
  expect(html).not.toMatch(/overflow-x-auto/);
  expect(html).toContain('data-toon-deck="phone"');
});

test('section ids come from the heading, stay unique, and avoid ids the page already uses', () => {
  expect(sectionIds(['What I built', 'What I built', 'Result: 57/57!', '???', 'Contents', 'Main'])).toEqual(['what-i-built', 'what-i-built-2', 'result-57-57', 'section', 'contents-2', 'main-2']);
  expect(isResultHeading('Result so far')).toBe(true);
  expect(isResultHeading('  outcome')).toBe(true);
  expect(isResultHeading('Results that matter')).toBe(true);
  expect(isResultHeading('Why it was not a result')).toBe(false);
});

test('every study has unique section ids and a contents list that links to each one, on the rail and the phone disclosure', () => {
  for (const s of studies) {
    const html = study(s);
    const ids = [...html.matchAll(/<section id="([^"]+)" class="scroll-mt-s8/g)].map((m) => m[1]);
    expect(ids).toHaveLength(s.sections.length);
    expect(new Set(ids).size).toBe(ids.length);
    const allIds = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(allIds).size).toBe(allIds.length);
    const rail = html.slice(html.indexOf('<nav id="contents"'), html.indexOf('</nav>', html.indexOf('<nav id="contents"')));
    const phone = html.slice(html.indexOf('<details'), html.indexOf('</details>'));
    for (const part of [rail, phone]) {
      const links = [...part.matchAll(/<a class="toon-link inline-flex min-h-\[44px\] items-center" href="#([^"]+)">([^<]*)<\/a>/g)];
      expect(links.map((m) => m[1])).toEqual(ids);
      expect(links.map((m) => m[2])).toEqual(s.sections.map((x) => esc(x.heading)));
    }
    expect(phone).toContain(`In this study (${s.sections.length} parts)`);
    expect(html).toContain('aria-label="In this study"');
  }
});

test('a study puts its Result or Outcome section in the one paper panel, and a study without one has none in the text', () => {
  for (const s of studies) {
    const html = study(s);
    const results = s.sections.filter((x) => isResultHeading(x.heading));
    const inText = html.slice(html.indexOf('<section id='), html.indexOf('<aside class="toon-panel mt-16"'));
    expect(inText.match(/<section [^>]*class="[^"]*toon-panel/g)?.length ?? 0).toBe(results.length);
  }
  expect(studies.some((s) => s.sections.some((x) => isResultHeading(x.heading)))).toBe(true);
  // Text on paper is ink, so the heading inside the panel is not the accent colour.
  const gate = study(bySlug('agent-merge-gate'));
  const panel = gate.slice(gate.indexOf('toon-panel" style'), gate.indexOf('</section>', gate.indexOf('toon-panel" style')));
  expect(panel).toMatch(/<h2 class="[^"]*text-toon-ink"/);
  expect(panel).not.toMatch(/<h2[^>]*style=/);
});

test('the study header carries the key figure with "The result", and the facts tiles follow it at full width', () => {
  for (const s of studies) {
    const html = study(s);
    const header = html.slice(html.indexOf('<header class="mt-s6'), html.indexOf('</header>', html.indexOf('<header class="mt-s6')));
    expect(header).toContain('<h1');
    expect(header).toContain('aria-label="Key result"');
    expect(header).toContain('>The result</span>');
    expect(header).toContain(esc(s.stat.label));
    expect(html.indexOf('aria-label="Key result"')).toBeGreaterThan(html.indexOf('<h1'));
    if (s.facts) expect(html.indexOf('toon-stats')).toBeGreaterThan(html.indexOf('</header>', html.indexOf('<header class="mt-s6')));
  }
});

test('the study with pictures has no sideways scroller, and each picture links to its full-size file', () => {
  const s = studies.find((x) => x.slug === 'media-assistant-discovery-to-demo')!;
  const shots = s.sections.flatMap((sec) => sec.shots ?? []);
  expect(shots.length).toBeGreaterThan(1);
  const html = study(s);
  expect(html).not.toMatch(/overflow-x-auto|w-\[760px\]/);
  for (const img of html.match(/<img [^>]*>/g)!.filter((i) => i.includes('/studies/'))) expect(img).not.toContain('max-w-none');
  shots.forEach((h, n) => {
    const file = `/studies/${s.slug}/${h.file}`;
    expect(html).toContain(`<a class="toon-shot-link" href="${file}" target="_blank" rel="noopener" aria-label="Open the full-size picture: ${esc(h.alt)}"><img src="${file}"`);
    expect(html).toContain(`toon-shot-badge-end">${n + 1} / ${shots.length}<`);
  });
  expect(html.match(/Tap to enlarge/g)).toHaveLength(shots.length);
  expect(html.match(/loading="lazy"/g)!.length).toBeGreaterThanOrEqual(shots.length);
  // Tilt only from lg, alternating.
  expect(html).toContain('lg:rotate-1');
  expect(html).toContain('lg:-rotate-1');
});

test('the study closing panel holds the fit text, the skills and the hiring call, and a study page has one sound effect, on its result panel', () => {
  for (const s of studies) {
    const html = study(s);
    const at = html.indexOf('<aside class="toon-panel mt-16"');
    expect(at).toBeGreaterThan(-1);
    const panel = html.slice(at, html.indexOf('</aside>', at));
    if (fit[s.slug]) expect(panel).toContain('Why it matters for hiring teams');
    expect(panel).toContain('Skills shown');
    for (const k of s.skills) expect(panel).toContain(esc(k));
    expect(panel).toContain('Hiring for AI automation or forward-deployed engineering?');
    expect(panel).toContain(`href="${site.linkedin}"`);
    expect(panel).toContain(`href="${site.github}"`);
    // One sound effect at most, on the result panel, hidden from readers and never hidden on a phone.
    const fx = html.match(/<span class="toon-sfx[^"]*"[^>]*>/g) ?? [];
    expect(fx.length).toBe(s.sections.some((x) => isResultHeading(x.heading)) ? 1 : 0);
    for (const f of fx) { expect(f).toContain('aria-hidden="true"'); expect(f).not.toMatch(/class="[^"]*\bhidden\b/); }
  }
});

test('every study ends with a pager to the previous and the next study, by title', () => {
  studies.forEach((s, i) => {
    const html = study(s);
    const prev = studies[(i + studies.length - 1) % studies.length];
    const next = studies[(i + 1) % studies.length];
    expect(html).toContain(`<a class="toon-pager-link toon-pager-prev" href="/work/${prev.slug}.html">`);
    expect(html).toContain(`<a class="toon-pager-link toon-pager-next" href="/work/${next.slug}.html">`);
    expect(html).toContain(`<span class="toon-pager-title">${esc(prev.title)}</span>`);
    expect(html).toContain(`<span class="toon-pager-title">${esc(next.title)}</span>`);
    expect(html.match(/class="toon-pager-arrow"/g)?.length).toBe(2);
  });
});

test('the 404 card holds every line in one of four looks, shows only the first with scripts off, and links home', () => {
  const page = notFound();
  const lines = [...page.matchAll(/<div data-lost-line data-lost-look="([a-z]+)"( hidden)?>/g)];
  expect(LOST.length).toBeGreaterThanOrEqual(6);
  expect(lines.length).toBe(LOST.length);
  expect(lines.map((m) => Boolean(m[2]))).toEqual(LOST.map((_, i) => i > 0));
  // Every look is used, and each the same number of times, so a random line gives a random look.
  const uses = LOST_LOOKS.map((k) => lines.filter((m) => m[1] === k).length);
  expect(LOST_LOOKS.length).toBe(4);
  expect(new Set(uses).size).toBe(1);
  expect(uses[0]).toBeGreaterThan(0);
  for (const l of LOST) {
    expect(l.word).toMatch(/^[A-Z0-9!?]+$/);
    expect(page).toContain(esc(l.line));
  }
  expect(new Set(LOST.map((l) => l.line)).size).toBe(LOST.length);
  expect(page).toContain('<h1 class="sr-only">Page not found</h1>');
  expect(page).toMatch(/<a class="toon-pager-link toon-pager-prev" href="\/">.*Go to the home page/);
  // The button does nothing without the script, so it ships hidden and the app reveals it.
  expect(page).toMatch(/<button class="toon-pager-link toon-pager-next[^>]*data-lost-next hidden>/);
  expect(page).toContain('aria-live="polite"');
  expect(appScript).toContain('[data-lost-line]');
  expect(appScript).toContain('[data-lost-next]');
});

test('the nav is Home, Work, Roles and About on every page, and no page links to the removed kit page', () => {
  for (const html of all()) {
    const nav = html.match(/<nav class="toon-nav [^"]*" aria-label="Main">(.*?)<\/nav>/s)![1];
    expect([...nav.matchAll(/>([^<]+)<\/a>/g)].map((m) => m[1])).toEqual(['Home', 'Work', 'Roles', 'About']);
    expect(html).not.toMatch(/href="[^"]*ui\.html/);
  }
});

test('the old kit address redirects to the kit case study and is not indexed', () => {
  const html = kitMoved();
  expect(html).toContain('<meta http-equiv="refresh" content="0; url=/work/toonish-ui-design-system.html">');
  expect(html).toContain('href="/work/toonish-ui-design-system.html"');
  expect(html).toContain('href="https://github.com/PeteDio-Labs/toonish-ui"');
  expect(studies.some((s) => s.slug === 'toonish-ui-design-system')).toBe(true);
});

test('the build chip shows on a staging build with its commit and never on production', () => {
  const run = (env: Record<string, string>) => new TextDecoder().decode(Bun.spawnSync(['bun', '-e', "import { document } from './src/document.tsx'; import { pageFor } from './src/pages.ts'; console.log(document(pageFor('/')!))"], { env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', ...env }, cwd: import.meta.dir + '/..' }).stdout);
  expect(run({})).not.toContain('toon-build');
  expect(run({ BUILD_ENV: 'production', BUILD_SHA: 'c6329d4' })).not.toContain('toon-build');
  expect(run({ BUILD_ENV: 'staging', BUILD_SHA: 'c6329d4aaaa' })).toContain('<aside class="toon-build" aria-label="Build" data-toon-build="staging">staging build <code>c6329d4</code></aside>');
});

test('a study page prints its last-updated date in Eastern time, and only when the table gave one', () => {
  const s = studies[0]!;
  const html = studyPage({ ...s, updated: "2026-12-16T03:30:00.000Z" }).body;
  expect(html).toContain('Last updated <time datetime="2026-12-16T03:30:00.000Z">Dec 15, 2026</time>');
  expect(studyPage({ ...s, updated: undefined }).body).not.toContain('Last updated');
});

test('adventure: six chapters, one per layer, and each link goes to a study that exists', () => {
  expect(CHAPTERS.map((c) => c.id)).toEqual(['hardware', 'platform', 'data', 'identity_edge', 'delivery', 'change']);
  const html = adventurePage().body;
  expect((html.match(/<h2 id="ch-/g) ?? []).length).toBe(6);
  for (const c of CHAPTERS) if (c.study) expect(html).toContain(`href="/work/${c.study}.html"`);
  expect(pageFor('/adventure.html')?.remote).toBe(true);
});

test('adventure: with no scene the page is text only, and with a scene it holds one viewer and no private detail', () => {
  expect(adventurePage(null).body).not.toContain('toon-viewer3d');
  const assets = { model: '/adventure/lab.glb', still: '/adventure/lab.png', layers: Object.fromEntries(CHAPTERS.map((c) => [c.id, `/adventure/${c.id}.png`])) };
  const html = adventurePage(assets).body;
  expect((html.match(/class="toon-viewer3d/g) ?? []).length).toBeGreaterThanOrEqual(1);
  expect(html).not.toMatch(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b|\bpve\d|\.ts\.net|\bvmid\b/i);
});

test('a study lists on the roles its tracks name, newest first, and the seed list stands in when none do', () => {
  const [a, b, c] = [studies[0], studies[1], studies[2]];
  const tag = (s: CaseStudy, date: string, tracks: ('A' | 'B' | 'C')[]) => ({ ...s, date, tracks });
  const all = [tag(a, '2026-01-01', ['A']), tag(b, '2026-03-01', ['A', 'B']), tag(c, '2026-02-01', ['B'])];
  expect(roleStudies(ROLES[0], all).map((s) => s.slug)).toEqual([b.slug, a.slug]);
  expect(roleStudies(ROLES[1], all).map((s) => s.slug)).toEqual([b.slug, c.slug]);
  expect(roleStudies(ROLES[2], all).map((s) => s.slug)).toEqual(ROLES[2].studies);
});

test('each role page lists its studies and sets its cover letter', () => {
  expect(ROLES.map((r) => r.letter)).toEqual(['A', 'B', 'C']);
  for (const r of ROLES) {
    const html = render(pageFor(`/roles/${r.slug}.html`)!);
    expect(html).toContain(r.name);
    for (const { slug } of roleStudies(r)) expect(html).toContain(`href="/work/${slug}.html"`);
  }
  expect(home()).toContain('data-role-cover="data-platform"');
});
