// Run from the profile root with Node 20+ using node scripts/profile.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const read = file => readFileSync(file, 'utf8');
const dir = 'assets/profile';
const files = {};
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const image = (name, w, h, title, body) => {
  files[`${dir}/${name}.svg`] = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${escape(title)}</title>
<style>
text { font-family: Arial, "Liberation Sans", sans-serif }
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
const ranking = (label, count, rows, y) => `<g transform="translate(22 ${y})">
  <text class="kicker">${label}</text>
  <text x="-2" y="53" font-size="55" font-weight="700" fill="url(#ice)" letter-spacing="-2">${count}</text>
  ${rows.map(({name, n}, i) => `<g transform="translate(124 ${i * 17})">
    <text font-size="12" fill="#dce7fb">${escape(name)}</text>
    <text class="label" x="130" text-anchor="end" font-size="12" fill="#aacfff">${n}</text>
  </g>`).join('\n    ')}
</g>`;
const projectGrid = (step = 137) => projects.map(([, icon, name], i) => {
  const mark = icon ? `<image width="15" height="15" y="-12" href="${icon}"/>` :
    '<path d="M3 -9L0 -5L3 -1M12 -9L15 -5L12 -1M9 -11L6 1" stroke="#9ab6e7" fill="none"/>';
  return `<g transform="translate(${i % 2 * step} ${33 + Math.floor(i / 2) * 26})">${mark}<text x="21">${name}</text></g>`;
}).join('\n    ');
const desktop = `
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
  ${projectGrid()}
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
</g>`;

const phone = `
<path stroke="#8ab4ea" stroke-opacity=".3" d="M190 12V102M16 107H364"/>
${[sent, landed].map((rows, i) => `<g transform="translate(${16 + i * 190} 32)" fill="#d9e6fb">
<text font-size="27" font-weight="bold" fill="url(#ice)">${i ? accepted : submitted}</text>
<text x="158" text-anchor="end" font-size="12" fill="#b6cdef">${i ? 'ACCEPTED' : 'SUBMITTED PRs'}</text>
${rows.map(({name, n}, j) => `<text y="${19 + 16*j}" font-size="13">${escape(name)}</text><text class="label" x="158" text-anchor="end" y="${19 + 16*j}" font-size="13">${n}</text>`).join('\n  ')}
</g>`).join('\n')}
<text x="190" text-anchor="middle" y="125" font-size="12.5" fill="#b9d2ff">${breakdown} · ${repos} projects</text>`;

const artwork = `<defs>
<linearGradient id="dawn"><stop stop-color="#5d94fb"/><stop offset=".27" stop-color="#d6fbff"/><stop offset=".58" stop-color="#7195ee"/><stop offset="1" stop-color="#21274a"/></linearGradient>
<radialGradient id="aura"><stop stop-color="#81aaff"/><stop offset="1" stop-color="#81aaff" stop-opacity="0"/></radialGradient>
<radialGradient id="planet"><stop offset=".79" stop-color="#070e20"/><stop offset=".91" stop-color="#102247"/><stop offset=".976" stop-color="#214f9e"/><stop offset="1" stop-color="#649cef"/></radialGradient>
<radialGradient id="flare"><stop stop-color="#f2fbff"/><stop offset=".23" stop-color="#81aaff" stop-opacity=".75"/><stop offset="1" stop-color="#428dff" stop-opacity="0"/></radialGradient>
<linearGradient id="moon" x2=".2" y2="1"><stop stop-color="#f0f9ff"/><stop offset="1" stop-color="#9aaaff"/></linearGradient>
<linearGradient id="falloff" x2="0" y2="1">
  <stop stop-color="black"/><stop offset=".3" stop-color="white"/><stop offset=".62" stop-color="white"/><stop offset="1" stop-color="black"/>
</linearGradient>
<mask id="horizon" maskUnits="userSpaceOnUse" x="0" y="0" width="468" height="60">
  <rect width="468" height="60" fill="url(#falloff)"/>
</mask>
</defs>`;
const stars = `<path fill="none" stroke="#c7dcff" stroke-width="1.4" stroke-linecap="round" opacity=".7"
  d="M115 23h.1M155 19h.1M172 36h.1M185 14h.1M225 32h.1M234 17h.1M256 23h.1M287 15h.1M309 24h.1M369 11h.1M417 18h.1M451 25h.1"/>`;
const orbit = `<g mask="url(#horizon)">
    ${stars}
    <circle cx="365" cy="131" r="119" fill="url(#aura)" opacity=".65"/>
    <circle cx="365" cy="131" r="113" fill="url(#planet)" stroke="#8ad4ff" stroke-width="2" filter="url(#glow)"/>
    <circle cx="365" cy="131" r="113" fill="url(#planet)" stroke="url(#dawn)" stroke-width="1"/>
    <ellipse cx="296" cy="41.6" rx="58" ry="19" fill="url(#flare)" transform="rotate(-32 296 41.6)"/>
    <path d="M116 59 Q316 41 458 -9" stroke="url(#limb)" fill="none" stroke-width=".85"/>
    <path d="M150 64 Q329 42 470 0" stroke="url(#limb)" fill="none" opacity=".38" stroke-width=".6"/>
    <circle cx="375" cy="16.7" r="9" fill="url(#flare)"/>
    <path d="M375 10 L376 15.7 L382 16.7 L376 17.7 L375 23 L374 17.7 L368 16.7 L374 15.7Z" fill="#ecfaff"/>
</g>`;
const mountains = `${stars}
    <ellipse cx="326" cy="32" rx="146" ry="52" fill="url(#aura)"/>
    <circle cx="334" cy="26" r="26" fill="url(#flare)" opacity=".67"/>
    <circle cx="334" cy="26" r="13" fill="url(#moon)"/>
    <path fill="#4b568b" d="M70 53 L158 41 L202 44 L238 35 L280 41 L304 33 L318 36 L329 32 L342 35 L370 24 L389 34 L427 24 L480 41 V54Z"/>
    <path fill="#24365e" d="M54 54 L152 49 L204 38 L223 41 L264 26 L293 38 L303 36 L325 43 L358 33 L376 39 L408 20 L453 34 L480 37 V54Z"/>
    <path fill="#12213f" d="M125 54 L192 45 L208 47 L226 39 L238 42 L265 30 L292 43 L318 47 L353 42 L393 33 L399 36 L434 21 L480 33 V54Z"/>
    <path fill="#080e20" d="M176 53 L226 45 L238 47 L267 40 L307 50 L340 46 L384 39 L401 42 L445 28 L480 23 V54Z"/>
    <path fill="none" stroke="#b9d5ff" stroke-width=".7" opacity=".75" d="M239 35 L264 26 L281 33 M346 34 L370 24 L381 30 M386 33 L408 20 L425 25"/>
`;

// The linked Markdown file is also the source of the résumé. Keep the
// paragraphs intact and embed each logo so the SVG needs no network access.
const sections = read('PROFILE.md').trim().split(/^## /m).slice(1).map(section => {
  const [title, ...rows] = section.trim().split(/\n\n+/);
  const entries = rows.map(row => {
    const match = row.match(/^<img src="\.\/(assets\/logos\/[a-z-]+\.png)"[^>]*> \*\*(.+?)\*\* · (.+?) · `([^`]+)` *\n([\s\S]+)$/);
    if (!match) throw Error(`Check the ${title} entry beginning ${row.slice(0, 60)}`);
    const [, path, name, role, dates, md] = match;
    return { name, role, dates, icon: readFileSync(path, 'base64'),
      body: md.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') };
  });
  return { title, entries };
});
if (sections.length !== 2 || sections.some(s => !s.entries.length)) throw Error('Missing experience or education');

// Approximate Arial advances in ems. Leave a margin for fallback fonts and
// check the final, rendered text bounds in Chrome.
function advance(char) {
  if ("ilI.,'!|:;’".includes(char)) return .24;
  if (' fjrt-()'.includes(char)) return char === ' ' ? .278 : .312;
  if ('mwMW@'.includes(char)) return char === 'w' ? .73 : .86;
  if ('ksvcxyz'.includes(char)) return .50;
  if (/[A-Z]/.test(char)) return .69;
  return .556;
}
function wrap(value, size, width) {
  const rows = [];
  let row = '', used = 0;
  for (const word of value.split(/\s+/)) {
    const length = Array.from(word).reduce((sum, c) => sum + advance(c) * size, 0);
    if (row && used + length > width) {
      rows.push(row);
      row = '';
      used = 0;
    }
    row += (row ? ' ' : '') + word;
    used += length + size * .278;
  }
  // Avoid leaving the last word alone on a new line.
  if (rows.length && !row.includes(' ')) {
    const prev = rows.at(-1).split(' ');
    const tail = prev.slice(-2).join(' ') + ' ' + row;
    if (prev.length > 3 && Array.from(tail).reduce((sum, c) => sum + advance(c) * size, 0) <= width) {
      rows[rows.length - 1] = prev.slice(0, -2).join(' ');
      row = tail;
    }
  }
  return [...rows, row];
}

const phoneProjects = `<g transform="translate(16 156)" fill="#dce8ff" font-size="13">
  <text class="kicker">${repos} UPSTREAM PROJECTS</text>
  ${projectGrid(174)}
</g>
<g transform="translate(16 350)" fill="#c7daf8" font-size="12.5">
  <text class="kicker">FOCUS AREAS</text>
  <text y="25" font-size="17" font-weight="bold" fill="url(#ice)">Agent Harness · Cloud Sandboxes</text>
  <text y="47">Agent Loops · Multi-Agent · Workflow Scheduling</text>
  <text y="66">Context &amp; Skills · MCP &amp; Tool Calls · PostgreSQL Perf</text>
  <text y="85">RPC &amp; Observability · SDK Integrations · UI State</text>
</g>`;

function profile(small) {
  const width = small ? 380 : 900;
  const pad = small ? 16 : 22;
  const left = small ? pad : 158;
  const size = small ? 14.5 : 15;
  const step = small ? 20 : 21;
  const content = [small ? phone + phoneProjects : desktop];
  let y = small ? 454 : 209;
  for (const [sectionIndex, section] of sections.entries()) {
    const path = [];
    content.push(`<path d="M${pad} ${y}H${width-pad}" stroke="#8cb6ff" opacity=".29"/>`);
    if (!sectionIndex) {
      const scale = small ? .56 : 1;
      content.push(`<g transform="translate(${width-468*scale} ${y}) scale(${scale})">${orbit}</g>`);
    }
    content.push(`<text x="${pad}" y="${y+35}" font-size="23" fill="url(#ice)" font-weight="bold" letter-spacing="-.6">${section.title}</text>`);
    y += 68;
    for (const item of section.entries) {
      const { name, role, dates, body, icon } = item;
      const current = dates.endsWith('present');
      const titleRows = small ? wrap(name, 17, 215) : [name];
      const bodyRows = wrap(body, size, width - left - pad - (small ? 9 : 18));
      path.push(y - 5);
      if (!small) {
        content.push(`<circle cx="27" cy="${y-5}" r="4" fill="${current ? '#b8e5ff' : '#152445'}" stroke="#8bbaff"/>`);
        if (current) content.push(`<circle cx="27" cy="${y-5}" r="11" fill="url(#flare)" opacity=".72"/>`);
      }
      content.push(`<text class="label" x="${small ? width-pad : 41}" text-anchor="${small ? 'end' : 'start'}" y="${y}" font-size="${small ? 12 : 13}" fill="${current ? '#b9e5ff' : '#a9c2ea'}">${escape(dates)}</text>`);
      content.push(`<image x="${left}" y="${y-17}" width="18" height="22.5" href="data:image/png;base64,${icon}"/>`);
      for (const [i, line] of titleRows.entries()) {
        if (i) y += 20;
        const job = small ? '' : `<tspan dx="9" fill="#afc9f0" font-weight="normal" font-size="15">·  ${escape(role)}</tspan>`;
        content.push(`<text x="${left+25}" y="${y}" fill="#f1f6ff" font-weight="bold" font-size="17">${escape(line)}${job}</text>`);
      }
      if (small) {
        y += 20;
        content.push(`<text x="${left+25}" y="${y}" fill="#afc9f0" font-size="14">${escape(role)}</text>`);
      }
      y += small ? 23 : 24;
      for (const line of bodyRows) {
        content.push(`<text x="${left}" y="${y}" font-size="${size}" fill="${sectionIndex ? '#b2d2ff' : '#c5d1e5'}">${escape(line)}</text>`);
        y += step;
      }
      y += small ? 13 : 7;
    }
    if (!small) {
      for (let i = 1; i < path.length; i++)
        content.push(`<path d="M27 ${path[i-1]+6}V${path[i]-6}" stroke="#82acff" stroke-opacity=".34"/>`);
    }
  }
  const height = y + (small ? 13 : 4);
  const scale = small ? .80 : 1.17;
  const landscape = `<g transform="translate(${width-468*scale} ${height-52*scale}) scale(${scale})">${mountains}</g>`;
  const alt = [desc, ...sections.flatMap(s => s.entries.map(item => `${item.dates} ${item.name}, ${item.role}. ${item.body}`))].join(' ');
  image(small ? 'profile-mobile' : 'profile', width, height, alt, `${defs}
${artwork}
<clipPath id="frame"><rect x=".5" y=".5" width="${width-1}" height="${height-1}" rx="10"/></clipPath>
<g clip-path="url(#frame)">
<rect width="${width}" height="${height}" fill="url(#sky)"/>
<ellipse cx="84" cy="0" rx="202" ry="110" fill="url(#halo)" opacity=".57"/>
${landscape}
${content.join('\n  ')}
</g>
<rect x=".5" y=".5" width="${width-1}" height="${height-1}" rx="10" fill="none" stroke="url(#edge)"/>`);
}

profile(false);
profile(true);
mkdirSync(dir, { recursive: true });
for (const [file, svg] of Object.entries(files)) writeFileSync(file, svg);
