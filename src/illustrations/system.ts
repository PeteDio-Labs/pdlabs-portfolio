// The drawings on the home page: how the lab fits together, one picture per part. Flat inline SVG on a 320 px grid, ink
// outlines on the kit's paper. Every number drawn here is checked against its case study by src/site.test.ts.
const INK = '#0a0a1f';
const ACCENT = '#f3c6a5';
const BLUE = '#175a8c';
const ORANGE = '#b4551c';
const GREY = '#c9d5d9';

/** Pull requests merged per complete week, from the merge gate study's table. */
export const WEEKS: [string, number][] = [['Nov 2', 238], ['9', 247], ['16', 151], ['23', 9], ['30', 85], ['Dec 7', 156], ['14', 146]];

/** Each drawing is its own image with a text alternative. `id` keeps the arrowhead unique on the page. */
const draw = (id: string, h: number, alt: string, body: string) =>
  `<svg class="system-draw" viewBox="0 0 320 ${h}" role="img" aria-label="${alt}" focusable="false"><defs><marker id="ah-${id}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="${INK}"/></marker></defs>${body.replaceAll('url(#ah)', `url(#ah-${id})`)}</svg>`;
const box = (x: number, y: number, w: number, h: number, label: string, fill = '#ffffff') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fill}" stroke="${INK}" stroke-width="2.5"/><text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle">${label}</text>`;
const arrow = (d: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.5" marker-end="url(#ah)"/>`;
const meter = (y: number, label: string, value: string, frac: number, fill = BLUE) =>
  `<text x="0" y="${y + 12}">${label}</text><text x="320" y="${y + 12}" text-anchor="end">${value}</text><rect x="0" y="${y + 18}" width="320" height="14" rx="3" fill="${GREY}"/><rect x="0" y="${y + 18}" width="${Math.max(3, Math.round(320 * frac))}" height="14" rx="3" fill="${fill}"/>`;

export const overview = () =>
  draw('overview', 92, 'How it connects: I ask, agents work, a gate checks the change, the servers run it, and metrics and alerts come back to me',
    box(1, 8, 56, 36, 'Me', ACCENT) + box(79, 8, 66, 36, 'Agents') + box(167, 8, 60, 36, 'Gate') + box(249, 8, 70, 36, 'Servers') +
    arrow('M57 26H75') + arrow('M145 26H163') + arrow('M227 26H245') + arrow('M284 44V72H29V47') +
    '<text x="156" y="88" text-anchor="middle">metrics and alerts come back</text>');

export const toolSquares = () =>
  draw('tools', 108, '39 squares, one for each lab tool. Eight are highlighted: the tools that can change something.',
    Array.from({ length: 39 }, (_, i) => `<rect x="${2 + (i % 13) * 24.5}" y="${2 + Math.floor(i / 13) * 28}" width="19" height="21" rx="3" fill="${i < 8 ? ORANGE : GREY}" stroke="${INK}" stroke-width="2"/>`).join('') +
    `<rect x="2" y="92" width="12" height="12" rx="2" fill="${ORANGE}" stroke="${INK}" stroke-width="1.5"/><text x="20" y="102">8 can change</text><rect x="170" y="92" width="12" height="12" rx="2" fill="${GREY}" stroke="${INK}" stroke-width="1.5"/><text x="188" y="102">31 only read</text>`);

export const gateway = () =>
  draw('gateway', 150, 'Every model call goes to one gateway, which routes it to my own graphics cards or to a hosted model behind a 50 dollar monthly cap',
    box(1, 55, 80, 40, 'Callers') + box(116, 55, 90, 40, 'Gateway', ACCENT) + box(235, 8, 84, 44, 'My GPUs') + box(235, 98, 84, 44, 'Hosted') +
    arrow('M81 75H112') + arrow('M206 66L232 37') + arrow('M206 84L232 113') + '<text x="161" y="126" text-anchor="middle">cap $50</text>');

export const weekly = () =>
  draw('weekly', 146, `Pull requests merged each week: ${WEEKS.map(([d, n], i) => `week of ${/^\d/.test(d) ? `${i < 5 ? 'Nov' : 'Dec'} ${d}` : d}, ${n}`).join('; ')}.`,
    WEEKS.map(([d, n], i) => {
      const h = Math.max(3, Math.round((n / 247) * 100)), x = 8 + i * 44;
      return `<rect x="${x}" y="${122 - h}" width="30" height="${h}" rx="3" fill="${BLUE}"/><text x="${x + 15}" y="${116 - h}" text-anchor="middle">${n}</text><text x="${x + 15}" y="140" text-anchor="middle">${d}</text>`;
    }).join(''));

export const certificate = () =>
  draw('cert', 74, 'A deploy borrows a certificate, uses it, and it expires after 30 minutes',
    box(1, 8, 92, 38, 'Borrow') + box(114, 8, 92, 38, 'Deploy', ACCENT) + box(227, 8, 92, 38, 'Expired', GREY) +
    arrow('M93 27H110') + arrow('M206 27H223') + '<text x="160" y="68" text-anchor="middle">30 minutes, then it is useless</text>');

const server = (x: number, label: string) =>
  `<g transform="translate(${x} 36)"><rect width="84" height="92" rx="6" fill="#ffffff" stroke="${INK}" stroke-width="2.5"/>${[0, 1, 2].map((i) => `<rect x="10" y="${10 + i * 25}" width="64" height="17" rx="3" fill="#10343f"/><circle cx="65" cy="${18.5 + i * 25}" r="3.5" fill="#6fcf8a"/>`).join('')}</g><text x="${x + 42}" y="148" text-anchor="middle">${label}</text>`;

export const machines = () =>
  draw('machines', 156, 'Code in git sets up three servers. One of them holds the graphics cards.',
    box(105, 1, 110, 24, 'Code in git', ACCENT) + arrow('M148 25L54 34') + arrow('M160 25V32') + arrow('M172 25L266 34') +
    server(8, 'Server 1') + server(118, 'Server 2') + server(228, 'GPU server'));

export const targets = () =>
  draw('targets', 92, '47 monitoring targets drawn as dots: 46 are up and one is down',
    Array.from({ length: 47 }, (_, i) => {
      const x = 12 + (i % 12) * 27, y = 11 + Math.floor(i / 12) * 23;
      return i === 46 ? `<path d="M${x - 7} ${y - 7}l14 14m0-14l-14 14" stroke="#a5271c" stroke-width="4"/>` : `<circle cx="${x}" cy="${y}" r="8" fill="#1d7a47"/>`;
    }).join(''));

export const warehouse = () =>
  draw('warehouse', 172, 'Lab data flows through Kafka into ClickHouse. Rows read on December 23: 673,900 log rows, 325,084 metric rows and 1,253 model-call rows.',
    box(1, 4, 70, 30, 'Lab') + box(118, 4, 80, 30, 'Kafka') + box(229, 4, 90, 30, 'ClickHouse', ACCENT) + arrow('M71 19H114') + arrow('M198 19H225') +
    meter(46, 'Log rows', '673,900', 1) + meter(90, 'Metric rows', '325,084', 325084 / 673900) + meter(134, 'Model-call rows', '1,253', 1253 / 673900));

export const searchScore = () =>
  draw('search', 88, 'Right answer in the top five: 40 percent before, 70 percent with a reranker, on 20 held-back questions',
    meter(0, 'Before', '40%', 0.4, '#5d6e78') + meter(46, 'With reranker', '70%', 0.7));

