#!/usr/bin/env node
// Builds every SVG in assets/. Fonts are embedded so GitHub renders them exactly.
// Run: GITHUB_TOKEN=... node scripts/generate.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets');
const USER = 'BobzTH';

const C = { black: '#0d0b08', board: '#1b1610', line: '#332c23', cream: '#f3ede1', tan: '#a89b84', ink: '#6b5f4b', bulb: '#ffd98a' };

const font = async (file, family) =>
  `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${(await readFile(join(ROOT, 'scripts/fonts', file))).toString('base64')}) format('woff2')}`;
const FONTS = {
  anton: await font('Anton.woff2', 'Anton'),
  mono: await font('SpaceMono.woff2', 'Space Mono'),
  grot: await font('SpaceGrotesk.woff2', 'Space Grotesk'),
};
const style = (...keys) => `<style>${keys.map((k) => FONTS[k]).join('')}</style>`;
const ANTON = "Anton,Impact,'Arial Narrow',sans-serif";
const MONO = "'Space Mono',ui-monospace,Menlo,monospace";
const GROT = "'Space Grotesk',-apple-system,Segoe UI,sans-serif";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- data ----------
async function loadData() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN is required');
  const query = `{user(login:"${USER}"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'bobzth-profile', 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? res.status));
  const cal = json.data.user.contributionsCollection.contributionCalendar;
  const days = cal.weeks.flatMap((w) => w.contributionDays);
  const week = days.slice(-7);
  // streak: today may still be empty, so start from yesterday if so
  let i = days.length - 1;
  if (days[i].contributionCount === 0) i--;
  let streak = 0;
  while (i >= 0 && days[i].contributionCount > 0) { streak++; i--; }
  return {
    week: week.reduce((n, d) => n + d.contributionCount, 0),
    best: Math.max(...week.map((d) => d.contributionCount)),
    streak,
    year: cal.totalContributions,
  };
}

// ---------- hero: the marquee ----------
function hero() {
  const bulbs = Array.from({ length: 23 }, (_, k) => {
    const x = 110 + k * 30;
    const anim = `<animate attributeName="opacity" values="1;.35;1" dur="1.6s" begin="${(k % 2) * 0.8}s" repeatCount="indefinite"/>`;
    return `<circle cx="${x}" cy="56" r="4">${anim}</circle><circle cx="${x}" cy="204" r="4">${anim}</circle>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 300" width="880" height="300">${style('anton', 'mono', 'grot')}
  <defs>
    <radialGradient id="beam" cx=".5" cy="0" r="1"><stop offset="0" stop-color="${C.cream}" stop-opacity=".14"/><stop offset="1" stop-color="${C.cream}" stop-opacity="0"/></radialGradient>
    <filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <clipPath id="c"><rect width="880" height="300" rx="14"/></clipPath>
  </defs>
  <g clip-path="url(#c)"><rect width="880" height="300" fill="${C.black}"/><path d="M440 0 L140 300 H740 Z" fill="url(#beam)"/></g>
  <rect x="90" y="40" width="700" height="180" rx="10" fill="${C.board}" stroke="${C.line}" stroke-width="2"/>
  <g fill="${C.bulb}" filter="url(#glow)">${bulbs}</g>
  <text x="440" y="96" text-anchor="middle" font-family="${MONO}" font-size="13" letter-spacing="4" fill="${C.tan}">BHLABS PRESENTS</text>
  <text x="440" y="164" text-anchor="middle" font-family="${ANTON}" font-size="68" letter-spacing="3" fill="${C.cream}">BOBBY HOLMES</text>
  <text x="440" y="190" text-anchor="middle" font-family="${GROT}" font-size="14" fill="${C.tan}">independent developer · Oxford, UK</text>
  <g transform="translate(440,262)" font-family="${ANTON}" font-size="20">
    <text x="-160" y="8" fill="${C.line}">3<animate attributeName="fill" values="${C.tan};${C.line};${C.line}" dur="3s" repeatCount="indefinite"/></text>
    <text x="0" y="8" text-anchor="middle" fill="${C.line}">2<animate attributeName="fill" values="${C.line};${C.tan};${C.line}" dur="3s" repeatCount="indefinite"/></text>
    <text x="160" y="8" text-anchor="end" fill="${C.line}">1<animate attributeName="fill" values="${C.line};${C.line};${C.tan}" dur="3s" repeatCount="indefinite"/></text>
    <path d="M-130 0H-30M30 0H130" stroke="${C.line}"/>
  </g>
</svg>`;
}

// ---------- tickets ----------
export const TICKETS = [
  { slug: 'tessh', name: 'TESSH', line: 'A calm, native SSH client', plat: 'Mac · Windows · iPhone', color: '#2f8fe0', url: 'https://tessh.dev' },
  { slug: 'pushcloud', name: 'PUSHCLOUD', line: 'Every alert that matters', plat: 'iOS · Android · webhooks', color: '#ff8a3d', url: 'https://pushcloud.app' },
  { slug: 'kumaalert', name: 'KUMAALERT', line: 'Uptime Kuma in your pocket', plat: 'iPhone · iPad · Android', color: '#4ade80', url: 'https://kumaalert.app' },
  { slug: 'wallosgo', name: 'WALLOS GO', line: 'Your subscriptions, self-hosted', plat: 'iPhone · iPad', color: '#c084fc', url: 'https://wallosgo.app' },
  { slug: 'peerception', name: 'PEERCEPTION', line: 'See how others see you', plat: 'Web · teams', color: '#f472b6', url: 'https://peerception.app' },
  { slug: 'root3d', name: 'ROOT3D', line: 'Wall planters, printed to order', plat: 'Physical · UK', color: '#a3e635', url: 'https://root3d.co.uk' },
];

function ticket(t, i) {
  const no = String(i + 1).padStart(3, '0');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 150" width="430" height="150">${style('anton', 'mono', 'grot')}
  <defs><mask id="m"><rect width="430" height="150" fill="#fff"/><circle cx="330" cy="0" r="10" fill="#000"/><circle cx="330" cy="150" r="10" fill="#000"/></mask></defs>
  <g mask="url(#m)">
    <rect width="430" height="150" rx="10" fill="${C.cream}"/>
    <rect width="8" height="150" fill="${t.color}"/>
    <rect x=".5" y=".5" width="429" height="149" rx="10" fill="none" stroke="#d8cdb8"/>
  </g>
  <path d="M330 14v122" stroke="${C.black}" stroke-opacity=".25" stroke-dasharray="4 5"/>
  <text x="28" y="34" font-family="${MONO}" font-size="10" letter-spacing="2" fill="${C.ink}">NOW SHOWING · SCREEN ${i + 1}</text>
  <text x="28" y="78" font-family="${ANTON}" font-size="36" fill="${C.black}">${esc(t.name)}</text>
  <text x="28" y="104" font-family="${GROT}" font-size="14" fill="${C.line}">${esc(t.line)}</text>
  <text x="28" y="128" font-family="${MONO}" font-size="11" fill="${C.ink}">${esc(t.plat)}</text>
  <g transform="translate(380,75) rotate(-90)" text-anchor="middle">
    <text y="-6" font-family="${ANTON}" font-size="20" fill="${C.black}">ADMIT ONE</text>
    <text y="12" font-family="${MONO}" font-size="10" fill="${C.ink}">No. ${no}</text>
  </g>
</svg>`;
}

// ---------- end credits ----------
const CREDITS = [
  ['Edge & APIs', 'Cloudflare Workers · D1 · R2'],
  ['iOS & macOS', 'SwiftUI'],
  ['Cross-platform', 'Expo · React Native · TypeScript'],
  ['Self-hosted', 'Docker · Home Assistant · Uptime Kuma'],
  ['Physical goods', '3D printing, plant-based PLA'],
];
function credits() {
  const rows = CREDITS.map(([a, b], k) => {
    const y = 42 + k * 30;
    return `<text x="420" y="${y}" text-anchor="end" fill="${C.tan}">${esc(a)}</text><text x="460" y="${y}" fill="${C.cream}">${esc(b)}</text>`;
  }).join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 190" width="880" height="190" font-family="${MONO}" font-size="13">${style('mono')}
  <rect width="880" height="190" rx="12" fill="${C.black}"/>
  ${rows}
  <path d="M440 28v142" stroke="${C.line}"/>
</svg>`;
}

// ---------- box office ----------
function boxOffice(d) {
  const cells = [
    [d.week.toLocaleString('en-GB'), 'THIS WEEK'],
    [`${d.streak} days`, 'STREAK'],
    [d.best.toLocaleString('en-GB'), 'BEST DAY THIS WEEK'],
    [d.year.toLocaleString('en-GB'), 'LAST 12 MONTHS'],
  ];
  const xs = [110, 330, 550, 770];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 110" width="880" height="110">${style('anton', 'mono')}
  <rect x=".5" y=".5" width="879" height="109" rx="12" fill="${C.board}" stroke="${C.line}"/>
  ${cells.map(([v, l], k) => `<text x="${xs[k]}" y="58" text-anchor="middle" font-family="${ANTON}" font-size="34" fill="${k === 3 ? C.bulb : C.cream}">${esc(v)}</text>
  <text x="${xs[k]}" y="84" text-anchor="middle" font-family="${MONO}" font-size="11" letter-spacing="1" fill="${C.tan}">${l}</text>`).join('\n  ')}
  <path d="M220 26v58M440 26v58M660 26v58" stroke="${C.line}" stroke-dasharray="3 4"/>
</svg>`;
}

const data = await loadData();
await mkdir(OUT, { recursive: true });
const files = { 'hero.svg': hero(), 'credits.svg': credits(), 'box-office.svg': boxOffice(data) };
TICKETS.forEach((t, i) => { files[`ticket-${t.slug}.svg`] = ticket(t, i); });
for (const [f, svg] of Object.entries(files)) await writeFile(join(OUT, f), svg + '\n');
console.log(`wrote ${Object.keys(files).length} files`, data);
