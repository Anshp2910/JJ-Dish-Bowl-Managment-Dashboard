import fs from 'node:fs';

const a = fs.readFileSync('src/app/globals.css', 'utf8');
const b = fs.readFileSync('src/index.css', 'utf8');

const selectorRe = /(^|\n)\s*([^{}@\/][^{}]*?)\{/g;
const sels = (css) => {
  const out = new Set();
  for (const m of css.matchAll(selectorRe)) {
    for (const part of m[2].split(',')) {
      const s = part.trim().replace(/\s+/g, ' ');
      if (s && !s.startsWith('/*') && !s.includes('/*')) out.add(s);
    }
  }
  return out;
};
const A = sels(a);
const B = sels(b);
const both = [...A].filter((s) => B.has(s)).sort();
console.log('globals selectors:', A.size, 'index selectors:', B.size);
console.log('shared count:', both.length);
console.log(both.join('\n'));
