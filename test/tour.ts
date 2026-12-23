// The brain tour's controls must not move: Back and Next stay at one spot on all seven steps, on phones upright and sideways and on
// a desktop. Also checks they are inside the screen and that nothing covers a button. Prints what it read. Run after `bun run build`.
import { chromium } from 'playwright-core';

const root = new URL('../dist', import.meta.url).pathname;
const server = Bun.serve({ port: 0, async fetch(r) { const f = Bun.file(root + new URL(r.url).pathname); return (await f.exists()) ? new Response(f) : new Response('not found', { status: 404 }); } });
const sizes = [[320, 568], [390, 664], [390, 844], [568, 320], [740, 360], [844, 390], [1280, 800]] as const;
const fail: string[] = [];
let steps = 0;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const [w, h] of sizes) {
    const p = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await p.goto(server.url.origin + '/adventure.html', { waitUntil: 'load' });
    await p.waitForFunction(() => (window as any).__roomReady === true, null, { timeout: 30000 });
    const tour = p.locator('[data-room]');
    const next = tour.getByRole('button', { name: /^(Next|Start over)$/ }), back = tour.getByRole('button', { name: 'Back' });
    const spot = async () => JSON.stringify([await back.boundingBox(), await next.boundingBox()].map((b) => b && [b.x, b.y, b.width, b.height].map(Math.round)));
    const first = await spot();
    // Every button must be the thing under a finger at its middle: nothing may cover one.
    for (const name of ['Back', /^(Next|Start over)$/, 'Read as text', /motion/]) {
      const covered = await tour.getByRole('button', { name }).evaluate((b) => { const r = b.getBoundingClientRect(); return !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); });
      if (covered) fail.push(`${w}x${h}: the ${name} button is covered`);
    }
    for (const [x, y, bw, bh] of JSON.parse(first) as number[][]) if (x! < 0 || y! < 0 || x! + bw! > w || y! + bh! > h) fail.push(`${w}x${h}: a button is off the screen at ${x},${y}`);
    // Eight presses: every step, and round to the first again.
    for (let i = 1; i <= 7; i++) {
      await next.click(); steps++;
      if (!(await tour.getByText(`Part ${(i % 7) + 1} of 7`).count())) fail.push(`${w}x${h}: press ${i} of Next did not reach part ${(i % 7) + 1}`);
      const now = await spot();
      // The last step's button says what it does.
      if ((await next.textContent()) !== (i === 6 ? 'Start over' : 'Next')) fail.push(`${w}x${h} step ${(i % 7) + 1}: the button says "${await next.textContent()}"`);
      if (now !== first) fail.push(`${w}x${h} step ${(i % 7) + 1}: Back and Next moved from ${first} to ${now}`);
    }
    await p.close();
  }
} finally {
  await browser.close();
  server.stop();
}
if (steps !== sizes.length * 7) fail.push(`read ${steps} steps, expected ${sizes.length * 7}`);
for (const f of fail) console.error(f);
console.log(`tour: stepped ${steps} times over ${sizes.length} screen sizes, ${fail.length} failures`);
if (fail.length) process.exit(1);
