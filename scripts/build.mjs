import { mkdirSync, writeFileSync, cpSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { loadDocs } from '../src/content.mjs';

const OUT = 'dist';
if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });

const docs = loadDocs();

// Very small Markdown -> HTML (headings, code fences, paragraphs, lists).
function md(src) {
  const lines = src.split('\n');
  let html = '', inCode = false, inList = false;
  for (const line of lines) {
    if (line.startsWith('```')) { html += (inCode ? '</code></pre>' : '<pre><code>'); inCode = !inCode; continue; }
    if (inCode) { html += line.replace(/[&<]/g, c => ({ '&': '&amp;', '<': '&lt;' }[c])) + '\n'; continue; }
    if (/^#{1,3}\s/.test(line)) { const n = line.match(/^#+/)[0].length; html += `<h${n}>${line.slice(n + 1)}</h${n}>`; continue; }
    if (/^- /.test(line)) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${line.slice(2)}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    if (line.trim()) html += `<p>${line}</p>`;
  }
  if (inList) html += '</ul>';
  if (inCode) html += '</code></pre>';
  return html;
}

const shell = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{font:16px/1.6 -apple-system,system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;color:#161616}
h1,h2,h3{line-height:1.25}pre{background:#f4f4f4;padding:12px;overflow-x:auto}code{font-family:monospace}
a{color:#0f62fe}table{border-collapse:collapse}td,th{border:1px solid #e0e0e0;padding:6px 10px}</style>
</head><body>${body}</body></html>`;

// Index
const list = docs.map(d => `<li><a href="./${d.slug}.html">${d.title}</a> — ${d.summary}</li>`).join('');
writeFileSync(join(OUT, 'index.html'), shell('Orbit API docs', `<h1>Orbit API documentation</h1><ul>${list}</ul>`));

// One page per doc
for (const d of docs) writeFileSync(join(OUT, `${d.slug}.html`), shell(d.title, md(d.body)));

// Machine-readable index for agents (llms.txt convention)
const llms = `# Orbit API docs\n\n> Machine-readable index. One line per topic.\n\n`
  + docs.map(d => `- [${d.title}](./${d.slug}.html): ${d.summary}`).join('\n') + '\n';
writeFileSync(join(OUT, 'llms.txt'), llms);

console.log(`Built ${docs.length} topics + index + llms.txt into ${OUT}/`);
