// Run from the profile root with Node 20+. The second repo is read-only.
// node scripts/profile.mjs ../teavamc.github.io
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const site = process.argv[2] || '../teavamc.github.io';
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

// Compact view keeps the totals and both rankings. Full project and focus lists are linked below.
image('compact-dark', 380, 134, overview, `${sky(380, 134)}
<path stroke="#8ab4ea" stroke-opacity=".3" d="M190 12V102M16 107H364"/>
${[sent, landed].map((rows, i) => `<g transform="translate(${16 + i * 190} 32)" fill="#d9e6fb">
<text font-size="27" font-weight="bold" fill="url(#ice)">${i ? accepted : submitted}</text>
<text x="158" text-anchor="end" font-size="12" fill="#b6cdef">${i ? 'ACCEPTED' : 'SUBMITTED PRs'}</text>
${rows.map(({name, n}, j) => `<text y="${19 + 16*j}" font-size="13">${escape(name)}</text><text class="label" x="158" text-anchor="end" y="${19 + 16*j}" font-size="13">${n}</text>`).join('\n  ')}
</g>`).join('\n')}
<text x="190" text-anchor="middle" y="125" font-size="12.5" fill="#b9d2ff">${breakdown} · ${repos} projects</text>`);

const index = read(site + '/index.html');
const reports = JSON.parse(read(site + '/contribution-previews.json'));
const lines = (rows, y, step, style = '') => rows.map((row, i) => `<text class="${style}" x="0" y="${y + i * step}">${escape(row)}</text>`).join('\n    ');
const link = (url, file, alt) => {
  if (!/^\/(notes|contributions)\/[a-z0-9-]+\/$/.test(url) || !existsSync(site + url + 'index.html'))
    throw Error('Missing page ' + url);
  return `<a href="${root}${url}"><img src="./${dir}/${file}.svg" alt="${escape(alt)}"></a>`;
};

// Check the line breaks against the full article titles.
const papers = [
  ['agentteams-task-reliability',
    ['Keeping task', 'decisions, reports', 'and Matrix delivery', 'consistent in', 'AgentTeams']],
  ['multica-six-buffers',
    ['The joy of getting', 'one Multica', 'comment down to', 'six buffers']],
  ['dubbo-mcp-ack',
    ['How a 43-byte', 'Dubbo reply broke', 'initialize() in the', 'MCP Java SDK']],
];

const paperLinks = papers.map(([slug, headline], i) => {
  const url = '/notes/' + slug + '/';
  const item = index.split('\n').find(line => line.includes('class="sheet" href="' + url + '"'));
  if (!item || !item.includes(escape(headline.join(' '))))
    throw Error('Review cover copy for ' + slug);
  const [, project, mark] = item.match(/press-top"><span>([^<]+)<\/span><img class="engraving" src="(\/brands\/notes\/[a-z-]+\.svg)"/);
  const [, date, time] = item.match(/<time [^>]+>([^<]+)<\/time><span>([^<]+)<\/span>/);
  const logo = read(site + mark).trim()
    .replace(/<linearGradient id="foil"[\s\S]*?<\/linearGradient>/,
      '<linearGradient id="foil" x2=".8" y2="1"><stop stop-color="#ecf8ff"/><stop offset="1" stop-color="#87b9ff"/></linearGradient>')
    .replaceAll('#f6f3e9', '#111d33')
    .replace('<svg ', '<svg x="155" y="13" width="18" height="18" ').replace(/<title>.*?<\/title>/, '');
  if (/<script|<image|href=|\son\w+=/i.test(logo)) throw Error('Expected a self-contained project mark');
  const title = headline.join(' ');
  const name = 'paper-' + (i + 1);
  image(name, 208, 232, title, `
<defs>
  <linearGradient id="stock" x2=".94" y2="1">
    <stop stop-color="${['#172945','#202641','#14273c'][i]}"/><stop offset=".8" stop-color="${['#0b1221','#0e1325','#0a1320'][i]}"/>
    <stop offset=".94" stop-color="#111c33"/><stop offset=".97" stop-color="#364f75"/><stop offset="1" stop-color="#182743"/>
  </linearGradient>
  <filter id="lift" x="-15%" y="-10%" width="130%" height="125%"><feDropShadow dx="1" dy="3" stdDeviation="3" flood-opacity=".18"/></filter>
</defs>
<g transform="rotate(${[-1, .8, -.55][i]} 104 116) translate(10 8)">
  <path d="M0 0H188V204Q188 214 177 214H0Z" fill="url(#stock)" stroke="#6a94c8" stroke-opacity=".36" filter="url(#lift)"/>
  ${logo}
  <path d="M14 41H174M14 179H174" stroke="#46618a" stroke-opacity=".74"/>
  <text class="label" x="14" y="26" font-size="12" fill="#b4d9ff" letter-spacing=".65">${escape(project.toUpperCase())}</text>
  <g transform="translate(14 0)" fill="#f2f6ff" font-size="19">
    ${lines(headline, 67, 21, 'display')}
  </g>
  <g font-size="12" fill="#aec4e6"><text x="14" y="201">${escape(date)}</text><text x="174" y="201" text-anchor="end">${escape(time)}</text></g>
</g>`);
  return link(url, name, project + ' · ' + title + ' · ' + time);
});

// By project and PR number, so reordering or adding reports cannot change the selection.
const picks = [
  ['AgentTeams', 1951, ['50 pending', 'read receipts']],
  ['Multica', 13000, ['One MCP', 'comment']],
  ['Apache Dubbo', 16750, ['20 HTTP/2', 'tool calls']],
  ['DeerFlow', 9471, ['20 batches']],
  ['Multica', 12976, ['10,000 chat', 'messages']],
  ['AgentTeams', 1944, ['Outdated', 'task results']],
  ['Multica', 12975, ['55,602-byte', 'timeline']],
  ['Apache Dubbo', 16748, ['4 Java MCP', 'clients']],
];
function format(n, unit) {
  if (unit === 'ms') return n >= 1000 ? (n / 1000).toFixed(2) + ' s' : Math.round(n) + ' ms';
  if (unit === 'count') return n.toLocaleString('en-US');
  if (unit === 'MB') return n.toFixed(2) + ' MB';
  throw Error('Review metric unit ' + unit);
}
const notes = picks.map(([project, pr, heading], i) => {
  const item = reports.find(r => r.project === project && r.pr === pr);
  if (!item?.metric || heading.join(' ') !== item.title) throw Error('Check report ' + pr);
  const { before, after, unit, metric, url } = item;
  const delta = format(before, unit) + ' → ' + format(after, unit);
  const label = project + ' #' + pr + ' · ' + item.title + ' · ' + metric + ' ' + delta;
  const name = 'result-' + (i + 1);
  const hue = ['#152846', '#1b2343', '#102437', '#1a2540'][(i + Math.floor(i / 4)) % 4];
  image(name, 152, 144, label, `
<defs>
  <linearGradient id="paper" x2=".04" y2="1">
    <stop stop-color="${hue}"/><stop offset=".17" stop-color="#4673a9" stop-opacity=".2"/>
    <stop offset=".25" stop-color="#111d35" stop-opacity=".23"/><stop offset="1" stop-color="#040819" stop-opacity=".44"/>
  </linearGradient>
  <linearGradient id="curl" x1=".84" y1=".81" x2="1" y2="1">
    <stop stop-color="#426592" stop-opacity="0"/><stop offset=".46" stop-color="#344564" stop-opacity=".1"/>
    <stop offset=".77" stop-color="#415880"/><stop offset="1" stop-color="#1d2a42"/>
  </linearGradient>
  <path id="slip" d="M0 0H138V117Q134 127 107 128H0Z"/>
  <filter id="blur" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<g transform="rotate(${[-1.25,.7,-.5,1,.55,-.85,1.1,-.7][i]} 76 72) translate(7 6)">
  <path d="M4 10H135L136 125L7 131Z" opacity=".22" filter="url(#blur)"/>
  <use href="#slip" fill="${hue}"/><use href="#slip" fill="url(#paper)"/><use href="#slip" fill="url(#curl)" stroke="#57759e" stroke-opacity=".5"/>
  <g font-size="11.5" fill="#b0ceff">
    <text x="9" y="18" font-weight="bold">${escape(project)}</text>
    <text class="label" x="129" y="18" text-anchor="end">#${pr}</text>
  </g>
  <g transform="translate(9 0)" font-weight="bold" font-size="16" letter-spacing="-.55" fill="#f3f8ff">
    ${lines(heading, 45, 17)}
  </g>
  <text x="9" y="86" font-size="12" fill="#c4d2ee">${escape(metric)}</text>
  <text class="label" x="9" y="106" font-size="${delta.length > 15 ? 11.5 : 13}" letter-spacing="-.45" fill="#b8e3ff">${escape(delta)}</text>
  <path d="M9 112 Q54 ${i % 2 ? 109 : 115} ${Math.min(128, 10 + 7 * delta.length)} 111" fill="none" stroke="#709ada" stroke-width="1.25"/>
</g>`);
  return link(url, name, label);
});

const block = `<!-- profile:start -->
<a href="${root}/">
  <picture>
    <source media="(max-width: 600px)" srcset="./${dir}/compact-dark.svg">
    <img src="./${dir}/header-dark.svg" width="100%" alt="${escape(desc)}">
  </picture>
</a>
<!-- profile:end -->`;
const section = (id, value) => `<!-- ${id}:start -->\n<p align="center">\n${value.join('\n')}\n</p>\n<!-- ${id}:end -->`;
let md = read('README.md');
for (const [id, value] of [['profile', block], ['papers', section('papers', paperLinks)], ['reports', section('reports', [...notes.slice(0, 4), '<br>', ...notes.slice(4)])]]) {
  const match = new RegExp('<!-- ' + id + ':start -->[\\s\\S]*?<!-- ' + id + ':end -->');
  if (!match.test(md)) throw Error('Missing README section ' + id);
  md = md.replace(match, () => value);
}
mkdirSync(dir, { recursive: true });
for (const [file, svg] of Object.entries(files)) writeFileSync(file, svg);
writeFileSync('README.md', md);
