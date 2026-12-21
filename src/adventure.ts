import { esc } from './html.ts';
import { letters, kicker } from 'toonish-ui/markup';
import { viewer3d } from 'toonish-ui/markup';
import { studies, type Accent } from './content.ts';
import type { Page } from './pages.ts';

/** Files the adventure page uses when they exist: one model of the whole lab and one still per layer. The build reads them from `public/adventure/`. */
export interface AdventureAssets {
  model: string;
  still: string;
  /** Layer id to the path of that layer's still. */
  layers: Record<string, string>;
}

/** One chapter per layer of the stack. The words are the public tier's: roles and counts, never a host name, an address or a node name. */
export const CHAPTERS: { id: string; label: string; says: string; accent: Accent; study?: string }[] = [
  { id: 'hardware', label: 'Hardware', says: 'Proxmox nodes, bare metal and GPUs. Every layer above stands on these, so a loss here is the biggest test of the layers above.', accent: 'red', study: 'rack-loss-recovery' },
  { id: 'platform', label: 'Platform', says: 'The containers and virtual machines the nodes run. Each one is declared in code, so it can be patched or rebuilt the same way.', accent: 'blue', study: 'fleet-patching' },
  { id: 'data', label: 'Data', says: 'Object storage, databases, secrets and backups. This is the layer that cannot be rebuilt from code, so it gets the care.', accent: 'blue', study: 'deciding-what-to-stop-running' },
  { id: 'identity_edge', label: 'Identity and edge', says: 'Sign-in, tunnels and the public routes. One login sits in front of the lab’s web tools.', accent: 'violet', study: 'authentik-on-aws-with-a-way-back' },
  { id: 'delivery', label: 'Delivery', says: 'CI runners, pipelines and deploys. A read runs free, and a write waits for a tap.', accent: 'yellow', study: 'lab-runner-keyless-and-short-lived' },
  { id: 'change', label: 'Change', says: 'Change IDs, pull requests and deploy events. A change names the layers it touches, so you can see where it landed.', accent: 'red', study: 'agent-merge-gate' },
];


/** What the colours in the render mean. The labels are the public tier's fixed set, and each swatch is decoration beside its own words. */
const BLOCKS: [string, string, string][] = [
  ['#a99ad0', 'Media', 'services that find, fetch and play media'],
  ['#6fa6dc', 'Core services', 'the shared services the rest depend on'],
  ['#dca994', 'Apps', 'the apps I build and run'],
  ['#e0834a', 'Compute', 'machines for heavy jobs, such as models'],
  ['#3f5a61', 'Cluster nodes', 'the servers that run everything above'],
  ['#b4cdd2', 'Bare metal', 'machines that run no virtual layer'],
];
const MARKS: [string, string, string][] = [
  ['#86c49b', 'Green mark', 'the service is up'],
  ['#aa521d', 'Rust mark', 'the service is down'],
  ['#b4cdd2', 'Grey mark', 'its state is not known'],
];
const legendList = (rows: [string, string, string][]) =>
  `<ul class="m-0 grid list-none gap-s2 p-0">${rows.map(([c, name, what]) => `<li class="m-0 flex items-baseline gap-s3"><span aria-hidden="true" class="inline-block h-[14px] w-[14px] shrink-0 translate-y-[2px] border-2 border-toon-ink" style="background:${c}"></span><span><strong>${esc(name)}</strong>: ${esc(what)}</span></li>`).join('')}</ul>`;

/** The adventure page: six chapters, one per layer. The text version is the whole page. The 3D model is an extra on top of it. */
export function adventurePage(assets: AdventureAssets | null = null): Page {
  return {
    path: '/adventure.html',
    title: 'The lab, by layer',
    kind: 'html',
    remote: true,
    description: 'A walk up the layers of my homelab, from hardware to change, with a 3D model of each and the case study that shows it working.',
    get body() {
      const chapters = CHAPTERS.map((c, i) => {
        const s = c.study ? studies.find((x) => x.slug === c.study) : undefined;
        if (c.study && !s) throw new Error(`adventure: chapter "${c.label}" links the case study "${c.study}", and content/studies has none`);
        const still = assets?.layers[c.id];
        return `
      <section class="toon-panel" aria-labelledby="ch-${c.id}">
        ${kicker(String(i + 1).padStart(2, '0'), c.label)}
        <h2 id="ch-${c.id}" class="mb-s3 mt-s4 text-title1 font-bold">${esc(c.label)}</h2>
        <p class="my-s2 max-w-[60ch]">${esc(c.says)}</p>
        ${still ? `<img class="my-s4 block h-auto w-full max-w-[640px] border-2 border-toon-ink" src="${esc(still)}" width="1280" height="720" loading="lazy" alt="An isometric render of the ${esc(c.label.toLowerCase())} layer: blocks on a floor, one per kind of service, with no names.">` : ''}
        ${s ? `<p class="mb-0 mt-s4"><a class="toon-link inline-flex min-h-[44px] items-center" href="/work/${s.slug}.html">${esc(s.title)}<span class="sr-only"> (case study)</span></a></p>` : ''}
      </section>`;
      }).join('');
      const view = assets
        ? viewer3d({
            label: 'The lab, by layer',
            model: assets.model,
            still: assets.still,
            alt: 'An isometric render of the lab as six floors, one per layer, from hardware at the bottom to change at the top. Blocks stand for kinds of service.',
            summary: 'Six floors, from hardware at the bottom to change at the top. Each block stands for a kind of service. The chapters below say the same in words.',
            width: 1280,
            height: 720,
          })
        : '';
      return `
    <article class="py-s8">
      <h1 class="mt-0 leading-none">${letters('The lab, by layer', 'blue', { cls: 'text-display2' })}</h1>
      <p class="max-w-[60ch]">My homelab is six layers high. Each chapter is one layer, what it does, and a case study that shows it working. The scene shows roles and counts only, so no name, address or port of the real lab is in it.</p>
      ${view}
      ${assets ? `<section class="toon-panel mt-s8" aria-labelledby="room-h">
        <h2 id="room-h" class="mb-s3 mt-0 text-title2 font-bold">Walk the lab, room by room</h2>
        <p>One room per layer, built live. Pick a room, tap the floor to walk, tap a part to read what it does.</p>
        <div role="group" aria-label="Rooms" class="flex flex-wrap gap-s2"><button type="button" data-room-pick="hardware" aria-pressed="false" class="toon-btn inline-flex min-h-[44px] items-center">Hardware</button><button type="button" data-room-pick="platform" aria-pressed="false" class="toon-btn inline-flex min-h-[44px] items-center">Platform</button><button type="button" data-room-pick="data" aria-pressed="false" class="toon-btn inline-flex min-h-[44px] items-center">Data</button><button type="button" data-room-pick="identity" aria-pressed="false" class="toon-btn inline-flex min-h-[44px] items-center">Identity and edge</button><button type="button" data-room-pick="delivery" aria-pressed="false" class="toon-btn inline-flex min-h-[44px] items-center">Delivery</button><button type="button" data-room-pick="observability" aria-pressed="false" class="toon-btn inline-flex min-h-[44px] items-center">Observability</button><button type="button" data-room-pick="change" aria-pressed="false" class="toon-btn inline-flex min-h-[44px] items-center">Change</button></div>
        <div data-room hidden style="position:relative;width:100%;height:min(62vh,500px);margin-top:12px;border:3px solid currentColor;border-radius:14px;overflow:hidden"></div>
        <h3 class="mb-s2 mt-s4 text-title3 font-bold">What is in the Data room</h3>
        <ul><li><strong>Databases:</strong> where the lab keeps its records, backed up every night.</li><li><strong>Object storage:</strong> files and archives.</li><li><strong>GPU worker:</strong> runs the model jobs, at night only.</li><li><strong>Backups:</strong> copies kept off the main machines.</li><li><strong>Server rack:</strong> a machine that runs lab services.</li><li><strong>Edge:</strong> where traffic enters the lab.</li></ul>
      </section>
      <section class="toon-panel mt-s8" aria-labelledby="legend-h">
        <h2 id="legend-h" class="mb-s3 mt-0 text-title2 font-bold">How to read the model</h2>
        <p class="mt-0 max-w-[60ch]">Each flat floor is one layer. The bottom floor is hardware and the top floor is change, in the order of the chapters below. Each block is one kind of service, and the colour and the name tag say which kind. The model shows no names, so the blocks stand for roles, not for single machines.</p>
        <h3 class="mb-s2 mt-s4 text-title3 font-bold">Block colours</h3>${legendList(BLOCKS)}
        <h3 class="mb-s2 mt-s4 text-title3 font-bold">Marks on a block</h3>${legendList(MARKS)}
      </section>` : ''}
      <div class="mt-s8 grid gap-s8">${chapters}
      </div>
    </article>`;
    },
  };
}

