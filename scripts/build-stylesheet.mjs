import fs from 'node:fs';

const g = fs.readFileSync('src/app/globals.css', 'utf8');
const idx = fs.readFileSync('src/index.css', 'utf8');

/** Extract a balanced block starting at the first occurrence of `head`. */
function block(css, head) {
  const start = css.indexOf(head);
  if (start === -1) throw new Error('missing ' + head);
  let i = css.indexOf('{', start);
  let depth = 0;
  for (; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}') {
      depth--;
      if (depth === 0) return css.slice(start, i + 1);
    }
  }
  throw new Error('unbalanced ' + head);
}

const theme = block(g, '@theme inline');
const gRoot = block(g, ':root {');

// index.css without its remote font import (fonts are loaded in layout.tsx)
let indexBody = idx.replace(/^\s*\/\*[\s\S]*?\*\/\s*/, (m) => m);
indexBody = indexBody.replace(/@import url\('https:\/\/fonts\.googleapis\.com[^']*'\);\s*/g, '');
// keep its own :root (index tokens win where they overlap; they are the values
// the component rules were authored against)
indexBody = indexBody.trim();

const out = `/* ==========================================================================
   Jay Jalaram Rentals — single stylesheet
   --------------------------------------------------------------------------
   1. Tailwind v4 (utilities only; the app is styled by the design system)
   2. Design tokens        (heritage palette, status, elevation, layout)
   3. Design system        (layout, cards, tables, forms, charts, drawers…)
   ========================================================================== */

@import "tailwindcss";

/* ==========================================================================
   1. Design tokens
   ========================================================================== */

${gRoot}

${theme}

/* Z-index layering */
:root {
  --z-overlay: 90;
  --z-sticky: 100;
  --z-dropdown: 200;
  --z-modal: 300;
  --z-toast: 400;
}

/* Keep native date/time pickers in the warm neutral palette. */
input[type="date"]::-webkit-calendar-picker-indicator,
input[type="datetime-local"]::-webkit-calendar-picker-indicator,
input[type="time"]::-webkit-calendar-picker-indicator {
  opacity: 0.45;
  cursor: pointer;
  transition: opacity 150ms ease;
}
input[type="date"]::-webkit-calendar-picker-indicator:hover,
input[type="datetime-local"]::-webkit-calendar-picker-indicator:hover,
input[type="time"]::-webkit-calendar-picker-indicator:hover {
  opacity: 0.75;
}

/* Remove the default number-input spinners — quantities are typed, not nudged. */
input[type="number"]::-webkit-outer-spin-button,
input[type="number"]::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input[type="number"] {
  -moz-appearance: textfield;
  appearance: textfield;
}

::selection {
  background-color: var(--brand-gold-soft);
  color: var(--brand-primary-hover);
}

/* Zari thread across the top of primary cards and active modal headers. */
.zari-top {
  position: relative;
}
.zari-top::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--brand-primary) 0%, var(--brand-gold) 100%);
  pointer-events: none;
  z-index: 1;
}

/* Jaali lattice watermark — sidebar and sign-in panel only, 3% strength. */
.jaali {
  isolation: isolate;
}
.jaali::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  opacity: 0.03;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120' fill='none'%3E%3Cg stroke='%231C1917' stroke-width='1.25'%3E%3Cpath d='M60 6 L114 60 L60 114 L6 60 Z'/%3E%3Cpath d='M60 26 L94 60 L60 94 L26 60 Z'/%3E%3Ccircle cx='60' cy='60' r='11'/%3E%3Cpath d='M60 0 V6 M60 114 V120 M0 60 H6 M114 60 H120'/%3E%3C/g%3E%3C/svg%3E");
  background-size: 120px 120px;
  background-repeat: repeat;
}
.jaali-light::before {
  opacity: 0.06;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120' fill='none'%3E%3Cg stroke='%23FAF8F5' stroke-width='1.25'%3E%3Cpath d='M60 6 L114 60 L60 114 L6 60 Z'/%3E%3Cpath d='M60 26 L94 60 L60 94 L26 60 Z'/%3E%3Ccircle cx='60' cy='60' r='11'/%3E%3Cpath d='M60 0 V6 M60 114 V120 M0 60 H6 M114 60 H120'/%3E%3C/g%3E%3C/svg%3E");
}

/* ==========================================================================
   2. Design system (complete)
   ========================================================================== */

${indexBody}
`;

fs.writeFileSync('src/app/globals.css', out);
console.log('written', out.length, 'bytes /', out.split('\n').length, 'lines');
