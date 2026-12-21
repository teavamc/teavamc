// Run from the profile root with Node 20+ using node scripts/profile.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const read = file => readFileSync(file, 'utf8');
const root = 'https://teavamc.github.io';
const dir = 'assets/profile';
const files = {};
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const image = (name, w, h, title, body) => {
  files[`${dir}/${name}.svg`] = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${escape(title)}</title>
<style>
text { font-family: Arial, "Liberation Sans", sans-serif }
.display { font-family: "Times New Roman", "Liberation Serif", serif; letter-spacing: -.04em }
.label { font-family: "SFMono-Regular", Consolas, "Liberation Mono", monospace; font-weight: bold }
</style>
${body}
</svg>\n`;
};

// Keep the original contribution SVG as the source for counts and project artwork.
const source = read('assets/upstream-contributions.svg');
const desc = source.match(/<desc[^>]*>(.*?)<\/desc>/)[1];
const [, submitted, accepted, merged, credited, repos] = desc.match(/(\d+) submitted, (\d+) accepted contributions \((\d+) merged PRs and (\d+) verified co-authored fixes\), (\d+) public upstream repositories/);
const ranks = heading => desc.split(heading + ': ')[1].split('.')[0].split(', ').map(entry => {
  const [, name, n] = entry.match(/^(.+) (\d+)$/);
  return { name, n: Number(n) };
});
const sent = ranks('Top submitted');
const landed = ranks('Accepted');
const logos = source.split('aria-label="Projects in submission order">')[1];
const projects = [...logos.matchAll(/<g>(?:<image[^>]*href="(data:image\/(?:png|svg\+xml);base64,[a-zA-Z0-9+/=]+)"[^>]*\/>)?<text[^>]*>([^<]+)<\/text><\/g>/g)];
if (projects.length !== +repos || projects.length > 12 || sent.length !== 4 || landed.length !== 4 ||
    +merged + +credited !== +accepted || landed.reduce((total, p) => total + p.n, 0) !== +accepted)
  throw Error('Review the upstream data and the space for project rows');

const overview = `${submitted} PRs submitted to ${repos} projects. ${accepted} accepted contributions including ${merged} merged PRs and ${credited} co-authored fixes.`;
const breakdown = `${merged} merged PRs · ${credited} co-authored fixes`;
const defs = `<defs>
<linearGradient id="sky" x2="1" y2=".35"><stop stop-color="#0c1428"/><stop offset=".5" stop-color="#060913"/><stop offset="1" stop-color="#0b0e20"/></linearGradient>
<linearGradient id="ice" x2=".18" y2="1"><stop stop-color="#f5fcff"/><stop offset=".45" stop-color="#d4e8ff"/><stop offset="1" stop-color="#80a9ff"/></linearGradient>
<linearGradient id="edge"><stop stop-color="#354e77"/><stop offset=".5" stop-color="#212c45"/><stop offset="1" stop-color="#504f81"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#517dff" stop-opacity=".27"/><stop offset="1" stop-color="#517dff" stop-opacity="0"/></radialGradient>
<linearGradient id="limb"><stop stop-color="#719dfd" stop-opacity="0"/><stop offset=".55" stop-color="#93caff"/><stop offset="1" stop-color="#ac99ff" stop-opacity=".18"/></linearGradient>
<filter id="glow" x="-20%" y="-100%" width="140%" height="300%"><feGaussianBlur stdDeviation="4"/></filter>
</defs>
<style>
.kicker { font-size:11px; letter-spacing:1.45px; font-weight:600; fill:#afc6ec }
</style>`;
const sky = (w, h) => `${defs}
<rect x=".5" y=".5" width="${w-1}" height="${h-1}" rx="9" fill="url(#sky)" stroke="url(#edge)"/>
<ellipse cx="84" cy="0" rx="202" ry="110" fill="url(#halo)" opacity=".57"/>`;
const ranking = (label, count, rows, y) => `<g transform="translate(22 ${y})">
  <text class="kicker">${label}</text>
  <text x="-2" y="53" font-size="55" font-weight="700" fill="url(#ice)" letter-spacing="-2">${count}</text>
  ${rows.map(({name, n}, i) => `<g transform="translate(124 ${i * 17})">
    <text font-size="12" fill="#dce7fb">${escape(name)}</text>
    <text class="label" x="130" text-anchor="end" font-size="12" fill="#aacfff">${n}</text>
  </g>`).join('\n    ')}
</g>`;
const projectGrid = projects.map(([, icon, name], i) => {
  const mark = icon ? `<image width="15" height="15" y="-12" href="${icon}"/>` :
    '<path d="M3 -9L0 -5L3 -1M12 -9L15 -5L12 -1M9 -11L6 1" stroke="#9ab6e7" fill="none"/>';
  return `<g transform="translate(${i % 2 * 137} ${33 + Math.floor(i / 2) * 26})">${mark}<text x="21">${name}</text></g>`;
}).join('\n    ');
image('header-dark', 900, 208, desc, `${sky(900, 208)}
<g>
<ellipse cx="810" cy="0" rx="190" ry="112" fill="url(#halo)"/>
<path d="M688 47Q791 4 899 20" fill="none" stroke="url(#limb)" stroke-width="5" opacity=".72" filter="url(#glow)"/>
<path d="M688 47Q791 4 899 20" fill="none" stroke="url(#limb)" opacity=".82"/>
<path fill="none" stroke="#cbe7ff" stroke-linecap="round" stroke-width="1.6" d="M688 13h.1M720 27h.1M770 9h.1M832 36h.1M860 9h.1M884 47h.1M746 34h.1M874 83h.1"/>
<circle cx="766" cy="23" r="2.4" fill="#effaff"/>
<path d="M22 94H277M298 18V190M589 18V190M22 171H277" stroke="#93b3e5" stroke-opacity=".24"/>
${ranking('SUBMITTED PRs', submitted, sent, 29)}
${ranking('ACCEPTED', accepted, landed, 112)}
<text x="22" y="190" font-size="12" fill="#a9c7ef">${breakdown}</text>
<g transform="translate(319 29)" fill="#dfeafa" font-size="12.5" font-weight="500">
  <text class="kicker">${repos} UPSTREAM PROJECTS</text>
  ${projectGrid}
</g>
<g transform="translate(612 29)" fill="#c7daf8">
  <text class="kicker">FOCUS AREAS</text>
  <text y="38" font-size="29" font-weight="bold" fill="#f0f6ff" letter-spacing="-1">Agent Harness</text>
  <text y="65" font-size="24" font-weight="bold" fill="#a5c9ff" letter-spacing="-.6">Cloud Sandboxes</text>
  <path d="M0 79H265" stroke="#93b3e5" stroke-opacity=".24"/>
  <g font-size="12.5">
    <text y="98">Agent Loops</text><text x="145" y="98">Multi-Agent</text>
    <text y="118">Workflow Scheduling</text><text x="145" y="118">Context &amp; Skills</text>
    <text y="138">MCP &amp; Tool Calls</text><text x="145" y="138">PostgreSQL Perf</text>
  </g>
  <text y="161" font-size="11" fill="#abbcda">RPC &amp; Observability · SDK Integrations · UI State</text>
</g>
</g>`);

// Compact view keeps the totals and both rankings.
image('compact-dark', 380, 134, overview, `${sky(380, 134)}
<path stroke="#8ab4ea" stroke-opacity=".3" d="M190 12V102M16 107H364"/>
${[sent, landed].map((rows, i) => `<g transform="translate(${16 + i * 190} 32)" fill="#d9e6fb">
<text font-size="27" font-weight="bold" fill="url(#ice)">${i ? accepted : submitted}</text>
<text x="158" text-anchor="end" font-size="12" fill="#b6cdef">${i ? 'ACCEPTED' : 'SUBMITTED PRs'}</text>
${rows.map(({name, n}, j) => `<text y="${19 + 16*j}" font-size="13">${escape(name)}</text><text class="label" x="158" text-anchor="end" y="${19 + 16*j}" font-size="13">${n}</text>`).join('\n  ')}
</g>`).join('\n')}
<text x="190" text-anchor="middle" y="125" font-size="12.5" fill="#b9d2ff">${breakdown} · ${repos} projects</text>`);

// Two panoramic headings. Keep the illustrations at the right edge so the
// title stays clear on both desktop and the narrower phone crop.
function chapter(name, title, width) {
  const compact = width < 600;
  const h = compact ? 40 : 52;
  const work = name === 'experience';
  const fill = work ? '#77baff' : '#a6a3ff';
  const scene = work ? `
    <circle cx="365" cy="131" r="119" fill="url(#atmosphere)" opacity=".65"/>
    <circle cx="365" cy="131" r="113" fill="url(#planet)" stroke="#8ad4ff" stroke-width="2" filter="url(#glow)"/>
    <circle cx="365" cy="131" r="113" fill="url(#planet)" stroke="url(#dawn)" stroke-width="1"/>
    <ellipse cx="296" cy="41.6" rx="58" ry="19" fill="url(#flare)" transform="rotate(-32 296 41.6)"/>
    <path d="M116 59 Q316 41 458 -9" stroke="url(#limb)" fill="none" stroke-width=".85"/>
    <path d="M150 64 Q329 42 470 0" stroke="url(#limb)" fill="none" opacity=".38" stroke-width=".6"/>
    <circle cx="375" cy="16.7" r="9" fill="url(#flare)"/>
    <path d="M375 10 L376 15.7 L382 16.7 L376 17.7 L375 23 L374 17.7 L368 16.7 L374 15.7Z" fill="#ecfaff"/>
  ` : `
    <ellipse cx="326" cy="32" rx="146" ry="52" fill="url(#atmosphere)"/>
    <circle cx="334" cy="26" r="26" fill="url(#flare)" opacity=".67"/>
    <circle cx="334" cy="26" r="13" fill="url(#moon)"/>
    <path fill="#4b568b" d="M70 53 L158 41 L202 44 L238 35 L280 41 L304 33 L318 36 L329 32 L342 35 L370 24 L389 34 L427 24 L480 41 V54Z"/>
    <path fill="#24365e" d="M54 54 L152 49 L204 38 L223 41 L264 26 L293 38 L303 36 L325 43 L358 33 L376 39 L408 20 L453 34 L480 37 V54Z"/>
    <path fill="#12213f" d="M125 54 L192 45 L208 47 L226 39 L238 42 L265 30 L292 43 L318 47 L353 42 L393 33 L399 36 L434 21 L480 33 V54Z"/>
    <path fill="#080e20" d="M176 53 L226 45 L238 47 L267 40 L307 50 L340 46 L384 39 L401 42 L445 28 L480 23 V54Z"/>
    <path fill="none" stroke="#b9d5ff" stroke-width=".7" opacity=".75" d="M239 35 L264 26 L281 33 M346 34 L370 24 L381 30 M386 33 L408 20 L425 25"/>
  `;
  const stars = Array.from({ length: 83 }, (_, i) => {
    const x = (i * 83 + 47) % 477;
    const y = 3 + (i * i * 13 + i * 31) % 46;
    return `M${x} ${y}h.1`;
  });
  const label = compact ? `${name}-mobile` : name;
  image(label, width, h, title, `${defs}
<defs>
<clipPath id="frame"><rect x=".5" y=".5" width="${width-1}" height="${h-1}" rx="7"/></clipPath>
<linearGradient id="night"><stop stop-color="#0c1831"/><stop offset=".48" stop-color="#080d19"/><stop offset="1" stop-color="#111932"/></linearGradient>
<linearGradient id="dawn"><stop stop-color="#5d94fb"/><stop offset=".27" stop-color="#d6fbff"/><stop offset=".58" stop-color="#7195ee"/><stop offset="1" stop-color="#21274a"/></linearGradient>
<radialGradient id="atmosphere"><stop stop-color="${fill}"/><stop offset="1" stop-color="${fill}" stop-opacity="0"/></radialGradient>
<radialGradient id="planet"><stop offset=".79" stop-color="#070e20"/><stop offset=".91" stop-color="#102247"/><stop offset=".976" stop-color="#214f9e"/><stop offset="1" stop-color="#649cef"/></radialGradient>
<radialGradient id="flare"><stop stop-color="#f2fbff"/><stop offset=".23" stop-color="${fill}" stop-opacity=".75"/><stop offset="1" stop-color="#428dff" stop-opacity="0"/></radialGradient>
<linearGradient id="moon" x2=".2" y2="1"><stop stop-color="#f0f9ff"/><stop offset="1" stop-color="#9aaaff"/></linearGradient>
<linearGradient id="veil"><stop stop-color="#0c1831"/><stop offset="1" stop-color="#0c1831" stop-opacity="0"/></linearGradient>
</defs>
<g clip-path="url(#frame)">
<rect width="${width}" height="${h}" fill="url(#night)"/>
<g transform="translate(${width-h*9} 0) scale(${h/52})">
  <ellipse cx="353" cy="52" rx="251" ry="89" fill="url(#halo)"/>
  <g stroke-linecap="round" stroke="#d2e5ff" fill="none">
    <path d="${stars.slice(0,64).join('')}" opacity=".52" stroke-width=".9"/>
    <path d="${stars.slice(64).join('')}" opacity=".87" stroke-width="1.5"/>
  </g>
  ${scene}
</g>
<rect width="${compact ? 200 : 384}" height="${h}" fill="url(#veil)"/>
<text x="${compact ? 16 : 22}" y="${compact ? 26 : 33}" font-size="${compact ? 17 : 21}" letter-spacing="-.45" font-weight="bold" fill="url(#ice)">${title}</text>
</g>
<rect x=".5" y=".5" width="${width-1}" height="${h-1}" rx="7" fill="none" stroke="url(#edge)"/>`);
}

for (const width of [900, 380]) {
  chapter('experience', 'Experience', width);
  chapter('education', 'Education', width);
}

const block = `<!-- profile:start -->
<a href="${root}/">
  <picture>
    <source media="(max-width: 600px)" srcset="./${dir}/compact-dark.svg">
    <img src="./${dir}/header-dark.svg" width="100%" alt="${escape(desc)}">
  </picture>
</a>
<!-- profile:end -->`;
const md = read('README.md');
const header = /<!-- profile:start -->[\s\S]*?<!-- profile:end -->/;
if (!header.test(md)) throw Error('Missing profile header in README.md');
mkdirSync(dir, { recursive: true });
for (const [file, svg] of Object.entries(files)) writeFileSync(file, svg);
writeFileSync('README.md', md.replace(header, () => block));
