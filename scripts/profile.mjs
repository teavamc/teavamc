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

// Use the profile's own contribution snapshot. The site can be a release behind.
const desc = read('assets/upstream-contributions.svg').match(/<desc[^>]*>(.*?)<\/desc>/)[1];
const [, submitted, accepted, merged, credited, repos] = desc.match(/(\d+) submitted, (\d+) accepted contributions \((\d+) merged PRs and (\d+) verified co-authored fixes\), (\d+) public upstream repositories/);
const projects = [...desc.split('Accepted: ')[1].split('. Focus')[0].matchAll(/([^,]+?) (\d+)/g)];
if (+merged + +credited !== +accepted || projects.length !== 4 || projects.reduce((s, p) => s + Number(p[2]), 0) !== +accepted)
  throw Error('Check the accepted totals and the four-project masthead layout');
const overview = `Read the source. Share the findings. ${submitted} PRs across ${repos} repositories. ${accepted} accepted contributions including ${merged} merged PRs and ${credited} co-authored fixes.`;
for (const dark of [false, true]) {
  const [paper, ink, muted, gold] = dark ? ['#151513', '#f6f1e6', '#beb8ab', '#eac27d'] : ['#faf8f2', '#191915', '#656159', '#895915'];
  const stats = `<text class="label" fill="${gold}" font-size="13" letter-spacing=".8">${accepted} ACCEPTED CONTRIBUTIONS</text>
  <path d="M0 10H340" stroke="${gold}" opacity=".45"/>
  ${projects.map(([, name, n], i) => `<g transform="translate(${i % 2 * 181} ${31 + Math.floor(i / 2) * 22})">
    <text font-size="15" font-weight="bold">${escape(name.trim())}</text>
    <text x="159" text-anchor="end" class="label" font-size="15" fill="${gold}">${n}</text>
  </g>`).join('\n  ')}
  <text font-size="13" fill="${muted}" y="76">${merged} merged PRs · ${credited} co-authored fixes</text>`;
  const wordmark = `<text font-weight="900" font-size="16" letter-spacing="-.8" transform="skewX(-14)" stroke="${ink}" stroke-width=".35">TEAVAMC</text>`;
  const total = `${submitted} PRs across ${repos} repositories`;
  const scheme = dark ? 'dark' : 'light';
  image('header-' + scheme, 820, 148, overview, `
<rect width="820" height="148" fill="${paper}"/>
<g transform="translate(26 33)" fill="${ink}">
  ${wordmark}
  <text class="display" y="43" font-size="41">Read the source.</text>
  <text class="display" y="83" font-style="italic" font-size="41" fill="${muted}">Share the findings.</text>
</g>
<g transform="translate(452 29)" fill="${ink}">
  ${stats}
  <text font-size="13" fill="${muted}" y="95">${total}</text>
</g>`);
  image('compact-' + scheme, 380, 134, overview, `
<rect width="380" height="134" fill="${paper}"/>
<g transform="translate(20 26)" fill="${ink}">
  ${wordmark}
  <text x="340" text-anchor="end" fill="${muted}" font-size="14">${total}</text>
</g>
<g transform="translate(20 43)" fill="${ink}">
  ${stats}
</g>`);
}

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
  const logo = read(site + mark).trim().replace('<svg ', '<svg x="155" y="13" width="18" height="18" ').replace(/<title>.*?<\/title>/, '');
  if (/<script|<image|href=|\son\w+=/i.test(logo)) throw Error('Expected a self-contained project mark');
  const title = headline.join(' ');
  const name = 'paper-' + (i + 1);
  image(name, 208, 232, title, `
<defs>
  <linearGradient id="stock" x2=".94" y2="1">
    <stop stop-color="${['#faf7ee','#f7f1e3','#fcf9f1'][i]}"/><stop offset=".8" stop-color="${['#f5f1e6','#f1eada','#f7f5ee'][i]}"/>
    <stop offset=".94" stop-color="#eae4d6"/><stop offset=".97" stop-color="#fffef8"/><stop offset="1" stop-color="#d6cdbb"/>
  </linearGradient>
  <filter id="lift" x="-15%" y="-10%" width="130%" height="125%"><feDropShadow dx="1" dy="3" stdDeviation="3" flood-opacity=".18"/></filter>
</defs>
<g transform="rotate(${[-1, .8, -.55][i]} 104 116) translate(10 8)">
  <path d="M0 0H188V204Q188 214 177 214H0Z" fill="url(#stock)" stroke="#9e9174" stroke-opacity=".36" filter="url(#lift)"/>
  ${logo}
  <path d="M14 41H174M14 179H174" stroke="#a38e63" stroke-opacity=".74"/>
  <text class="label" x="14" y="26" font-size="12" fill="#815515" letter-spacing=".65">${escape(project.toUpperCase())}</text>
  <g transform="translate(14 0)" fill="#231f19" font-size="19">
    ${lines(headline, 67, 21, 'display')}
  </g>
  <g font-size="12" fill="#534b3b"><text x="14" y="201">${escape(date)}</text><text x="174" y="201" text-anchor="end">${escape(time)}</text></g>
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
  const hue = ['#f5e2a6', '#f7ebc3', '#f3df9d', '#f6e6b7'][(i + Math.floor(i / 4)) % 4];
  image(name, 152, 144, label, `
<defs>
  <linearGradient id="paper" x2=".04" y2="1">
    <stop stop-color="${hue}"/><stop offset=".17" stop-color="#c89530" stop-opacity=".2"/>
    <stop offset=".25" stop-color="#fff9cc" stop-opacity=".23"/><stop offset="1" stop-color="#faf1cc" stop-opacity=".44"/>
  </linearGradient>
  <linearGradient id="curl" x1=".84" y1=".81" x2="1" y2="1">
    <stop stop-color="#aa7f38" stop-opacity="0"/><stop offset=".46" stop-color="#896432" stop-opacity=".1"/>
    <stop offset=".77" stop-color="#fff9e4"/><stop offset="1" stop-color="#bba069"/>
  </linearGradient>
  <path id="slip" d="M0 0H138V117Q134 127 107 128H0Z"/>
  <filter id="blur" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<g transform="rotate(${[-1.25,.7,-.5,1,.55,-.85,1.1,-.7][i]} 76 72) translate(7 6)">
  <path d="M4 10H135L136 125L7 131Z" opacity=".22" filter="url(#blur)"/>
  <use href="#slip" fill="${hue}"/><use href="#slip" fill="url(#paper)"/><use href="#slip" fill="url(#curl)"/>
  <g font-size="11.5" fill="#694919">
    <text x="9" y="18" font-weight="bold">${escape(project)}</text>
    <text class="label" x="129" y="18" text-anchor="end">#${pr}</text>
  </g>
  <g transform="translate(9 0)" font-weight="bold" font-size="16" letter-spacing="-.55" fill="#272318">
    ${lines(heading, 45, 17)}
  </g>
  <text x="9" y="86" font-size="12" fill="#584623">${escape(metric)}</text>
  <text class="label" x="9" y="106" font-size="${delta.length > 15 ? 11.5 : 13}" letter-spacing="-.45" fill="#322810">${escape(delta)}</text>
  <path d="M9 112 Q54 ${i % 2 ? 109 : 115} ${Math.min(128, 10 + 7 * delta.length)} 111" fill="none" stroke="#96601c" stroke-width="1.25"/>
</g>`);
  return link(url, name, label);
});

const block = `<!-- profile:start -->
<a href="${root}/">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="./${dir}/compact-dark.svg">
    <source media="(max-width: 600px)" srcset="./${dir}/compact-light.svg">
    <source media="(prefers-color-scheme: dark)" srcset="./${dir}/header-dark.svg">
    <img src="./${dir}/header-light.svg" width="100%" alt="${escape(overview)}">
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
