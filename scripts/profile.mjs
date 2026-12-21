// Run from the profile root with Node 20+ using node scripts/profile.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const read = file => readFileSync(file, 'utf8');
const dir = 'assets/profile';
const files = {};
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const image = (name, w, h, title, body) => {
  files[`${dir}/${name}.svg`] = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${escape(title)}</title>
<defs>
  <filter id="mono" color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer>
      <feFuncR type="gamma" amplitude="1" exponent=".64" offset="0"/>
      <feFuncG type="gamma" amplitude="1" exponent=".64" offset="0"/>
      <feFuncB type="gamma" amplitude="1" exponent=".64" offset="0"/>
    </feComponentTransfer>
  </filter>
</defs>
<style>
text { font-family: Arial, "Liberation Sans", sans-serif; fill: #fff }
.secondary { fill: #b9b9b9 }
.count { font-variant-numeric: tabular-nums; font-weight: bold }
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
const landed = ranks('Accepted');
const logos = source.split('aria-label="Projects in submission order">')[1];
const projects = [...logos.matchAll(/<g>(?:<image[^>]*href="(data:image\/(?:png|svg\+xml);base64,[a-zA-Z0-9+/=]+)"[^>]*\/>)?<text[^>]*>([^<]+)<\/text><\/g>/g)];
if (projects.length !== +repos || !landed.length ||
    +merged + +credited !== +accepted || landed.reduce((total, p) => total + p.n, 0) !== +accepted)
  throw Error('Review the upstream data and the space for project rows');

// The linked Markdown file is also the source of the résumé. Keep the
// paragraphs intact and embed each logo so the SVG needs no network access.
const sections = read('PROFILE.md').trim().split(/^## /m).slice(1).map(section => {
  const [title, ...rows] = section.trim().split(/\n\n+/);
  const entries = rows.map(row => {
    const match = row.match(/^<img src="\.\/(assets\/logos\/[a-z-]+\.png)"[^>]*> \*\*(.+?)\*\* · (.+?) *\n([\s\S]+)$/);
    if (!match) throw Error(`Check the ${title} entry beginning ${row.slice(0, 60)}`);
    const [, path, name, role] = match;
    return { name, role, icon: readFileSync(path, 'base64') };
  });
  return { title, entries };
});
if (sections.length !== 2 || sections[0].entries.length !== 4 || sections[1].entries.length !== 2)
  throw Error('Review the profile layout when adding an employer or school');

const [current, ...previous] = sections[0].entries;
const [college, school] = sections[1].entries;
const details = {
  YOUZAN: ['Visual workflows and tool calls', 'for commerce agents'],
  BYAI: ['Dialogue engines for outbound', 'voice agents'],
  'SeeNew (Alibaba Health)': ['Clinical decision support', 'for three tertiary hospitals'],
};
const brand = (x, y) => `<g transform="translate(${x} ${y}) skewX(-14)">
  <text font-size="18" font-weight="900" letter-spacing="-.9" stroke="white" stroke-width=".55">TEAVAMC</text>
</g>`;
const logo = (src, x, baseline, size = 17) =>
  `<image x="${x}" y="${baseline - size + 1}" width="${size}" height="${size + 4}" filter="url(#mono)" href="${src}"/>`;
const mark = (org, x, y, size) => logo('data:image/png;base64,' + org.icon, x, y, size);
const rule = (x, y, end) => `<path d="M${x} ${y}H${end}" stroke="#303030"/>`;
const scope = `${submitted} PRs submitted across ${repos} projects`;
const title = `Teavamc — ${current.role} at ${current.name}. ${desc} Open the text profile for experience, education and links.`;

// One white tick per accepted contribution, with a common scale for all rows.
function breakdown(left, top, right, mobile) {
  const start = left + (mobile ? 132 : 155);
  const max = Math.max(...landed.map(item => item.n));
  const pitch = (right - start - 38) / max;
  return landed.map(({name, n}, i) => {
    const project = projects.find(([, , label]) => label === name);
    if (!project) throw Error('Missing project: ' + name);
    const y = top + i * 30;
    const ticks = Array.from({length:n}, (_, j) =>
      `M${(start + pitch * (j + .25)).toFixed(2)} ${y-12}v13`).join('');
    return `<g>
  ${project[1] ? logo(project[1], left, y, 16) : ''}
  <text x="${left+24}" y="${y}" font-size="${mobile ? 14 : 15}" font-weight="bold">${escape(name)}</text>
  <path d="${ticks}" fill="none" stroke="white" stroke-width="${(pitch * .44).toFixed(2)}"/>
  <text x="${right}" y="${y}" font-size="15" text-anchor="end" class="count">${n}</text>
</g>`;
  }).join('\n');
}

function experience(item, x, y, mobile) {
  const lines = details[item.name];
  if (!lines) throw Error('Add a short profile summary for ' + item.name);
  return `<g transform="translate(${x} ${y})">
  ${mark(item, 0, 0)}
  <text x="25" font-weight="bold" font-size="17" letter-spacing="-.45">${escape(item.name)}</text>
  ${mobile ? `<text y="23" font-size="13.5" class="secondary">${lines.join(' ')}</text>` :
    lines.map((line, i) => `<text y="${26 + i*20}" font-size="15" class="secondary">${line}</text>`).join('\n    ')}
</g>`;
}

function total(x, y, mobile) {
  const offset = mobile ? 109 : 134;
  return `<g transform="translate(${x} ${y})">
  <text x="-4" y="-5" class="count" font-size="${mobile ? 80 : 100}" letter-spacing="-5">${accepted}</text>
  <text x="${offset}" y="${mobile ? -38 : -46}" font-size="${mobile ? 17 : 20}" letter-spacing="-.55" font-weight="bold">Accepted contributions</text>
  <text x="${offset}" y="${mobile ? -16 : -19}" font-size="${mobile ? 14 : 15}" class="secondary">${merged} merged PRs</text>
  <text x="${offset}" y="2" font-size="${mobile ? 14 : 15}" class="secondary">${credited} co-authored fixes</text>
  <text x="0" y="37" font-size="14" class="secondary">${scope}</text>
</g>`;
}

const role = `${escape(current.name)}   /   ${escape(current.role)}`;
const degree = `${escape(college.name)} · ${escape(college.role)}`;
image('profile', 900, 528, title, `<rect width="900" height="528" fill="black"/>
${brand(39, 43)}
${mark(current, 571, 43)}
<text x="860" text-anchor="end" y="43" font-size="15" xml:space="preserve">${role}</text>
<text x="37" y="111" font-size="48" font-weight="bold" letter-spacing="-2.25">Agent harnesses <tspan font-family="Times New Roman, serif" font-style="italic" font-weight="normal">&amp;</tspan> cloud sandboxes</text>
<g font-size="16">
<text x="40" y="147" class="secondary">I build Spring AI infrastructure for user growth agents. I coordinate Codex, Claude Code, DSH, Pi and CFuse</text>
<text x="40" y="170" class="secondary">across cloud sandboxes, focusing on agent loops and harness performance.</text>
</g>
${rule(40, 201, 860)}
${total(40, 301, false)}
${breakdown(464, 241, 860, false)}
${rule(40, 368, 860)}
${previous.map((item, i) => experience(item, [40, 319, 602][i], 406, false)).join('\n')}
${mark(college, 40, 496, 15)}
<text x="63" y="496" font-size="14" class="secondary">${degree}</text>
${mark(school, 499, 496, 15)}
<text x="860" text-anchor="end" y="496" font-size="14" class="secondary">${escape(school.name)}</text>`);

image('profile-mobile', 380, 808, title, `<rect width="380" height="808" fill="black"/>
${brand(20, 36)}
${mark(current, 20, 73, 15)}
<text x="43" y="73" font-size="14" xml:space="preserve">${role}</text>
<g font-size="34" font-weight="bold" letter-spacing="-1.45">
<text x="19" y="124">Agent harnesses</text>
<text x="19" y="161"><tspan font-family="Times New Roman, serif" font-style="italic" font-weight="normal">&amp;</tspan> cloud sandboxes</text>
</g>
<g font-size="14">
<text x="20" y="193" class="secondary">I build Spring AI infrastructure for user growth agents.</text>
<text x="20" y="213" class="secondary">I coordinate Codex, Claude Code, DSH, Pi and CFuse</text>
<text x="20" y="233" class="secondary">across cloud sandboxes, focusing on agent loops</text>
<text x="20" y="253" class="secondary">and harness performance.</text>
</g>
${rule(20, 279, 360)}
${total(20, 357, true)}
${breakdown(20, 429, 360, true)}
${rule(20, 547, 360)}
${previous.map((item, i) => experience(item, 20, 581 + 56*i, true)).join('\n')}
${mark(college, 20, 753, 14)}
<text x="41" y="753" font-size="12.5" class="secondary">${degree}</text>
${mark(school, 20, 776, 14)}
<text x="41" y="776" font-size="12.5" class="secondary">${escape(school.name)}</text>`);
mkdirSync(dir, { recursive: true });
for (const [file, svg] of Object.entries(files)) writeFileSync(file, svg);
