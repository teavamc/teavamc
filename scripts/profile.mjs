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
.copy { font-family: "Times New Roman", "Liberation Serif", serif }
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
  for (const small of [false, true]) {
    const w = small ? 390 : 820;
    const h = small ? 320 : 208;
    image((small ? 'compact-' : 'header-') + (dark ? 'dark' : 'light'), w, h, overview, `
<rect width="${w}" height="${h}" fill="${paper}"/>
<g transform="translate(${small ? '23 30' : '30 38'})" fill="${ink}">
  <text font-weight="900" font-size="17" letter-spacing="-.9" transform="skewX(-14)" stroke="currentColor" stroke-width=".35" color="${ink}">TEAVAMC</text>
  <g class="display" font-size="${small ? 43 : 52}">
    <text class="display" y="${small ? 49 : 61}">Read the source.</text>
    <text class="display" font-style="italic" y="${small ? 91 : 112}" fill="${muted}">Share the findings.</text>
  </g>
</g>
<g transform="translate(${small ? '23 163' : '448 39'})" fill="${ink}">
  <text class="label" fill="${gold}" font-size="13" letter-spacing="1">${accepted} ACCEPTED CONTRIBUTIONS</text>
  <path d="M0 15H342M0 95H342" stroke="${gold}" opacity=".45"/>
  ${projects.map(([, name, n], i) => `<g transform="translate(${i % 2 * 181} ${46 + Math.floor(i / 2) * 30})">
    <text font-size="16" font-weight="bold">${escape(name.trim())}</text>
    <text x="159" text-anchor="end" class="label" font-size="16" fill="${gold}">${n}</text>
  </g>`).join('\n  ')}
  <text font-size="14" fill="${muted}" y="119">${merged} merged PRs · ${credited} co-authored fixes</text>
  <text font-size="14" fill="${muted}" y="140">${submitted} PRs submitted across ${repos} repositories</text>
</g>`);
  }
}

const index = read(site + '/index.html');
const reports = JSON.parse(read(site + '/contribution-previews.json'));
const lines = (rows, y, step, style = '') => rows.map((row, i) => `<text class="${style}" x="0" y="${y + i * step}">${escape(row)}</text>`).join('\n    ');
const link = (url, file, alt) => {
  if (!/^\/(notes|contributions)\/[a-z0-9-]+\/$/.test(url) || !existsSync(site + url + 'index.html'))
    throw Error('Missing page ' + url);
  return `<a href="${root}${url}"><img src="./${dir}/${file}.svg" alt="${escape(alt)}"></a>`;
};

// Line breaks and excerpts are editorial choices. Check them against the source before writing.
const papers = [
  ['agentteams-task-reliability',
    ['Keeping task', 'decisions, reports', 'and Matrix delivery', 'consistent in', 'AgentTeams'],
    ['I cut the wait for a new Matrix', 'message from 5 s to 51 ms with', '50 receipts pending.']],
  ['multica-six-buffers',
    ['The joy of getting', 'one Multica', 'comment down to', 'six buffers'],
    ['Today I got it down from', '11,368 to 6 for one MCP', 'comment lookup.']],
  ['dubbo-mcp-ack',
    ['How a 43-byte', 'Dubbo reply broke', 'initialize() in the', 'MCP Java SDK'],
    ['I got the Java client working', 'with the wrong HTTP status.', 'When I fixed the status, the', 'client hung for twenty seconds.']],
];

const paperLinks = papers.map(([slug, headline, excerpt], i) => {
  const url = '/notes/' + slug + '/';
  const item = index.split('\n').find(line => line.includes('class="sheet" href="' + url + '"'));
  if (!item || !item.includes(escape(headline.join(' '))) || !item.includes(escape(excerpt.join(' '))))
    throw Error('Review cover copy for ' + slug);
  const [, project, mark] = item.match(/press-top"><span>([^<]+)<\/span><img class="engraving" src="(\/brands\/notes\/[a-z-]+\.svg)"/);
  const [, date, time] = item.match(/<time [^>]+>([^<]+)<\/time><span>([^<]+)<\/span>/);
  const logo = read(site + mark).trim().replace('<svg ', '<svg x="181" y="19" width="23" height="23" ').replace(/<title>.*?<\/title>/, '');
  if (/<script|<image|href=|\son\w+=/i.test(logo)) throw Error('Expected a self-contained project mark');
  const title = headline.join(' ');
  const name = 'paper-' + (i + 1);
  image(name, 248, 342, title, `
<defs>
  <linearGradient id="stock" x2=".94" y2="1">
    <stop stop-color="${['#faf7ee','#f7f1e3','#fcf9f1'][i]}"/><stop offset=".8" stop-color="${['#f5f1e6','#f1eada','#f7f5ee'][i]}"/>
    <stop offset=".94" stop-color="#eae4d6"/><stop offset=".97" stop-color="#fffef8"/><stop offset="1" stop-color="#d6cdbb"/>
  </linearGradient>
  <filter id="lift" x="-15%" y="-10%" width="130%" height="125%"><feDropShadow dx="1" dy="3" stdDeviation="3" flood-opacity=".18"/></filter>
</defs>
<g transform="rotate(${[-1, .8, -.55][i]} 124 171) translate(12 10)">
  <path d="M0 0H224V307Q224 319 211 320H0Z" fill="url(#stock)" stroke="#9e9174" stroke-opacity=".36" filter="url(#lift)"/>
  ${logo}
  <path d="M18 53H206M18 279H206" stroke="#a38e63" stroke-opacity=".74"/>
  <text class="label" x="18" y="36" font-size="13" fill="#815515" letter-spacing=".65">${escape(project.toUpperCase())}</text>
  <g transform="translate(18 0)" fill="#231f19" font-size="23">
    ${lines(headline, 82, 24, 'display')}
  </g>
  <g transform="translate(18 0)" fill="#534d42" font-size="14" letter-spacing="-.1">
    ${lines(excerpt, 265 - (excerpt.length - 1) * 18, 18, 'copy')}
  </g>
  <g font-size="12.5" fill="#534b3b"><text x="18" y="302">${escape(date)}</text><text x="206" y="302" text-anchor="end">${escape(time)}</text></g>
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
  image(name, 186, 186, label, `
<defs>
  <linearGradient id="paper" x2=".04" y2="1">
    <stop stop-color="${hue}"/><stop offset=".17" stop-color="#c89530" stop-opacity=".2"/>
    <stop offset=".25" stop-color="#fff9cc" stop-opacity=".23"/><stop offset="1" stop-color="#faf1cc" stop-opacity=".44"/>
  </linearGradient>
  <linearGradient id="curl" x1=".84" y1=".81" x2="1" y2="1">
    <stop stop-color="#aa7f38" stop-opacity="0"/><stop offset=".46" stop-color="#896432" stop-opacity=".1"/>
    <stop offset=".77" stop-color="#fff9e4"/><stop offset="1" stop-color="#bba069"/>
  </linearGradient>
  <path id="slip" d="M0 0H166V154Q163 165 130 166H0Z"/>
  <filter id="blur" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>
<g transform="rotate(${[-1.25,.7,-.5,1,.55,-.85,1.1,-.7][i]} 93 93) translate(10 8)">
  <path d="M4 10H163L164 163L7 169Z" opacity=".22" filter="url(#blur)"/>
  <use href="#slip" fill="${hue}"/><use href="#slip" fill="url(#paper)"/><use href="#slip" fill="url(#curl)"/>
  <g font-size="12" fill="#694919">
    <text x="12" y="21" font-weight="bold">${escape(project)}</text>
    <text class="label" x="154" y="21" text-anchor="end">#${pr}</text>
  </g>
  <g transform="translate(12 0)" font-weight="bold" font-size="18" letter-spacing="-.55" fill="#272318">
    ${lines(heading, 58, 20)}
  </g>
  <text x="12" y="115" font-size="13" fill="#584623">${escape(metric)}</text>
  <text class="label" x="12" y="137" font-size="${delta.length > 15 ? 13 : 14.5}" letter-spacing="-.45" fill="#322810">${escape(delta)}</text>
  <path d="M12 144 Q73 ${i % 2 ? 139 : 148} ${Math.min(151, 13 + 8 * delta.length)} 143" fill="none" stroke="#96601c" stroke-width="1.25"/>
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
for (const [id, value] of [['profile', block], ['papers', section('papers', paperLinks)], ['reports', section('reports', notes)]]) {
  const match = new RegExp('<!-- ' + id + ':start -->[\\s\\S]*?<!-- ' + id + ':end -->');
  if (!match.test(md)) throw Error('Missing README section ' + id);
  md = md.replace(match, () => value);
}
mkdirSync(dir, { recursive: true });
for (const [file, svg] of Object.entries(files)) writeFileSync(file, svg);
writeFileSync('README.md', md);
