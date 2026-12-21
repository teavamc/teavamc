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
.kicker { font-size:11.5px; font-weight:600; fill:#9ab3d5; letter-spacing:1.5px }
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

const breakdown = `${merged} merged PRs · ${credited} co-authored fixes`;
const ranking = (label, count, rows, y, color) => `<g transform="translate(22 ${y})">
  <text class="kicker">${label}</text>
  <text x="-2" y="53" font-size="55" font-weight="700" fill="${color}" letter-spacing="-2">${count}</text>
  ${rows.map(({name, n}, i) => `<g transform="translate(124 ${i * 17})">
    <text font-size="12" fill="#ccd5e1">${escape(name)}</text>
    <text class="label" x="130" text-anchor="end" font-size="12" fill="#a3c6ff">${n}</text>
  </g>`).join('\n    ')}
</g>`;
const projectGrid = (step = 137) => projects.map(([, icon, name], i) => {
  const mark = icon ? `<image width="15" height="15" y="-12" href="${icon}"/>` :
    '<path d="M3 -9L0 -5L3 -1M12 -9L15 -5L12 -1M9 -11L6 1" stroke="#9ab6e7" fill="none"/>';
  return `<g transform="translate(${i % 2 * step} ${33 + Math.floor(i / 2) * 26})">${mark}<text x="21">${name}</text></g>`;
}).join('\n    ');
const desktop = `
<g>
<path d="M22 94H277M22 171H277" stroke="#2a3545"/>
${ranking('SUBMITTED PRs', submitted, sent, 29, '#f2f5fa')}
${ranking('ACCEPTED', accepted, landed, 112, '#a3c6ff')}
<text x="22" y="190" font-size="12" fill="#a2b1c6">${breakdown}</text>
<g transform="translate(319 29)" fill="#dce5f1" font-size="12.5" font-weight="500">
  <text class="kicker">${repos} UPSTREAM PROJECTS</text>
  ${projectGrid()}
</g>
<g transform="translate(612 29)" fill="#ccd5e1">
  <text class="kicker">FOCUS AREAS</text>
  <text y="35" font-size="26" font-weight="bold" fill="#f0f6ff" letter-spacing="-1">Agent Harness</text>
  <text y="68" font-size="26" font-weight="bold" fill="#f0f6ff" letter-spacing="-.6">Cloud Sandboxes</text>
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
<text font-size="27" font-weight="bold" fill="${i ? '#a3c6ff' : '#f2f5fa'}">${i ? accepted : submitted}</text>
<text x="158" text-anchor="end" font-size="12" fill="#b6cdef">${i ? 'ACCEPTED' : 'SUBMITTED PRs'}</text>
${rows.map(({name, n}, j) => `<text y="${19 + 16*j}" font-size="13">${escape(name)}</text><text class="label" x="158" text-anchor="end" y="${19 + 16*j}" font-size="13">${n}</text>`).join('\n  ')}
</g>`).join('\n')}
<text x="190" text-anchor="middle" y="125" font-size="12.5" fill="#b9d2ff">${breakdown} · ${repos} projects</text>`;

// The linked Markdown file is also the source of the résumé. Keep the
// paragraphs intact and embed each logo so the SVG needs no network access.
const sections = read('PROFILE.md').trim().split(/^## /m).slice(1).map(section => {
  const [title, ...rows] = section.trim().split(/\n\n+/);
  const entries = rows.map(row => {
    const match = row.match(/^<img src="\.\/(assets\/logos\/[a-z-]+\.png)"[^>]*> \*\*(.+?)\*\* · (.+?) *\n([\s\S]+)$/);
    if (!match) throw Error(`Check the ${title} entry beginning ${row.slice(0, 60)}`);
    const [, path, name, role, md] = match;
    return { name, role, icon: readFileSync(path, 'base64'),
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
<g transform="translate(16 350)" fill="#ccd5e1" font-size="12.5">
  <text class="kicker">FOCUS AREAS</text>
  <text y="25" font-size="17" font-weight="bold" fill="#f2f5fa">Agent Harness · Cloud Sandboxes</text>
  <text y="47">Agent Loops · Multi-Agent · Workflow Scheduling</text>
  <text y="66">Context &amp; Skills · MCP &amp; Tool Calls · PostgreSQL Perf</text>
  <text y="85">RPC &amp; Observability · SDK Integrations · UI State</text>
</g>`;

// On desktop the text column follows the left edge of the project list.
// On phones, place the description underneath its organization.
function profile(small) {
  const width = small ? 380 : 900;
  const pad = small ? 16 : 22;
  const bodyX = small ? pad : 319;
  const size = small ? 14.5 : 15;
  const leading = small ? 20 : 21;
  const content = [small ? phone + phoneProjects : desktop];
  let y = small ? 455 : 211;
  for (const section of sections) {
    content.push(`<path d="M${pad} ${y}H${width-pad}" stroke="#2a3545"/>
<text class="kicker" x="${pad}" y="${y+27}">${escape(section.title.toUpperCase())}</text>`);
    y += 57;
    for (const { name, role, icon, body } of section.entries) {
      const names = wrap(name, 17, small ? 290 : 218);
      const rows = wrap(body, size, width - bodyX - pad - (small ? 9 : 14));
      const x = pad + 26;
      content.push(`<image x="${pad}" y="${y-17}" width="18" height="22.5" href="data:image/png;base64,${icon}"/>`);
      names.forEach((line, i) => {
        content.push(`<text x="${x}" y="${y + 20*i}" font-size="17" letter-spacing="-.35" font-weight="bold" fill="#f2f5fa">${escape(line)}</text>`);
      });
      const jobY = y + names.length * 20;
      content.push(`<text x="${x}" y="${jobY}" font-size="14" fill="#a2b1c6">${escape(role)}</text>`);
      const start = small ? jobY + 23 : y;
      rows.forEach((line, i) => {
        content.push(`<text x="${bodyX}" y="${start + leading*i}" font-size="${size}" fill="#ccd5e1">${escape(line)}</text>`);
      });
      y = Math.max(jobY, start + (rows.length - 1) * leading) + (small ? 34 : 38);
    }
    y -= 16;
  }
  const alt = [desc, ...sections.flatMap(s => [s.title, ...s.entries.map(item => `${item.name}, ${item.role}. ${item.body}`)])].join(' ');
  const height = y + 6;
  image(small ? 'profile-mobile' : 'profile', width, height, alt, `<rect width="${width}" height="${height}" rx="8" fill="#0a101b"/>
${content.join('\n')}`);
}
profile(false);
profile(true);
mkdirSync(dir, { recursive: true });
for (const [file, svg] of Object.entries(files)) writeFileSync(file, svg);
