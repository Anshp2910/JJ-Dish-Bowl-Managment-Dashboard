import fs from 'node:fs';
const a = fs.readFileSync('src/app/globals.css', 'utf8');
const b = fs.readFileSync('src/index.css', 'utf8');
const sel = (css) => new Set([...css.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map((m) => m[1]));
const A = sel(a), B = sel(b);
console.log('globals-only:', [...A].filter((x) => !B.has(x)).sort().join(', ') || '(none)');
console.log('index-only  :', [...B].filter((x) => !A.has(x)).sort().join(', ') || '(none)');
console.log('globals lines', a.split('\n').length, 'index lines', b.split('\n').length);
// first difference in tokens
const ra = a.match(/:root\s*\{[\s\S]*?\}/)?.[0] || '';
const rb = b.match(/:root\s*\{[\s\S]*?\}/)?.[0] || '';
console.log('roots equal:', ra.trim() === rb.trim());
