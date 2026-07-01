import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const CONTENT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'content');

// Minimal YAML-frontmatter parser: enough for scalar keys and simple [a, b] lists.
function parseFrontmatter(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw.trim() };
  const data = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w[\w-]*):\s*(.*)$/);
    if (!kv) continue;
    let [, key, val] = kv;
    val = val.trim();
    if (val.startsWith('[') && val.endsWith(']')) {
      data[key] = val.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean);
    } else {
      data[key] = val.replace(/^["']|["']$/g, '');
    }
  }
  return { data, body: m[2].trim() };
}

export function loadDocs() {
  return readdirSync(CONTENT_DIR)
    .filter(f => f.endsWith('.md'))
    .map(f => {
      const { data, body } = parseFrontmatter(readFileSync(join(CONTENT_DIR, f), 'utf8'));
      return {
        slug: data.slug || f.replace(/\.md$/, ''),
        title: data.title || f,
        summary: data.summary || '',
        tags: data.tags || [],
        updated: data.updated || '',
        body,
      };
    });
}

export function searchDocs(query) {
  const q = query.toLowerCase();
  return loadDocs()
    .map(d => {
      const hay = (d.title + ' ' + d.summary + ' ' + d.tags.join(' ') + ' ' + d.body).toLowerCase();
      const score = hay.split(q).length - 1;
      return { doc: d, score };
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(r => r.doc);
}
