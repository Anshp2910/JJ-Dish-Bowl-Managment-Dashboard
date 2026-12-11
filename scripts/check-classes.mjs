import fs from 'node:fs';
import path from 'node:path';

const target = process.argv[2] || 'src/app/globals.css';
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    const s = fs.statSync(p);
    if (s.isDirectory()) walk(p);
    else if (/\.(tsx|ts)$/.test(f)) files.push(p);
  }
})('src');

const used = new Set();
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  for (const m of t.matchAll(/className=(?:"([^"]+)"|\{`([^`]+)`\}|\{'([^']+)'\})/g)) {
    const raw = m[1] || m[2] || m[3] || '';
    raw.replace(/\$\{[^}]*\}/g, ' ').split(/\s+/).filter(Boolean).forEach((c) => used.add(c));
  }
}
const css = fs.readFileSync(target, 'utf8');
const defined = new Set([...css.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map((m) => m[1]));
const missing = [...used].filter((c) => !defined.has(c)).sort();
console.log('TARGET', target, 'USED', used.size, 'DEFINED', defined.size, 'MISSING', missing.length);
console.log(missing.join('\n'));
