import { esc } from './html.ts';
import { letters } from 'toonish-ui/markup';
import { studies } from './content.ts';
import type { Page } from './pages.ts';
import { PARTS } from './adventure-data.ts';

/** The seven parts as text: the same words the 3D tour shows, so the page reads without it. */
function partsHtml(): string {
  return PARTS.map((p, i) => {
    const s = p.study ? studies.find((x) => x.slug === p.study) : undefined;
    if (p.study && !s) throw new Error(`adventure: part "${p.name}" links the case study "${p.study}", and content/studies has none`);
    return `<li class="m-0"><section class="toon-panel" aria-labelledby="part-${p.id}">
        <h2 id="part-${p.id}" class="mb-s2 mt-0 text-title2 font-bold">${i + 1}. ${esc(p.name)}, ${esc(p.role.toLowerCase())}</h2>
        <p class="my-s2 max-w-[60ch]">${esc(p.body)}</p>
        <p class="my-s2">Runs on: <strong>${esc(p.runs)}</strong><br>Skill: <strong>${esc(p.skill)}</strong></p>
        <p class="mb-0 mt-s4 flex flex-wrap gap-s3"><button type="button" data-part-go="${p.id}" class="toon-btn inline-flex min-h-[44px] items-center">See it in 3D<span class="sr-only">: ${esc(p.name)}</span></button>${s ? `<a class="toon-link inline-flex min-h-[44px] items-center" href="/work/${s.slug}.html" data-part-study="${p.id}" data-href="/work/${s.slug}.html" data-title="${esc(s.title)}">${esc(s.title)}<span class="sr-only"> (case study)</span></a>` : ''}</p>
      </section></li>`;
  }).join('');
}

export function adventurePage(): Page {
  return {
    path: '/adventure.html',
    title: 'The lab is a brain',
    kind: 'html',
    remote: true,
    description: 'A 3D tour of my homelab as a brain: seven regions, the part of the server each one runs, and the case studies behind them.',
    get body() {
      return `
    <article class="py-s8">
      <h1 class="mt-0 leading-none">${letters('The lab is a brain', 'blue', { cls: 'text-display2' })}</h1>
      <p class="max-w-[60ch]">My homelab works like a brain. Each region runs one part of the server. The names are roles only, so no name, address or port of the real lab is here.</p>
      <p class="mt-s4"><button type="button" data-room-open class="toon-btn inline-flex min-h-[44px] items-center">Take the 3D tour</button></p>
      <ol class="m-0 mt-s8 grid list-none gap-s8 p-0">${partsHtml()}</ol>
      <div data-room hidden style="position:fixed;inset:0;z-index:60;background:#0a2a33;overflow:hidden"></div>
    </article>`;
    },
  };
}
