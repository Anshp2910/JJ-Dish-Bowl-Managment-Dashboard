import fs from 'node:fs';

const g = fs.readFileSync('src/app/globals.css', 'utf8');
const idx = fs.readFileSync('src/index.css', 'utf8');

// Pull the app’s own :root token block out of globals.css.
function firstBlock(css, head) {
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

const gRoot = firstBlock(g, ':root {');

// index.css without its remote font import (fonts are loaded in layout.tsx).
let indexBody = idx.replace(/^\s*\/\*[\s\S]*?\*\/\s*/, (m) => m);
indexBody = indexBody.replace(/@import url\('https:\/\/fonts\.googleapis\.com[^']*'\);\s*/g, '');
indexBody = indexBody.trim();

const out = `/* ==========================================================================
   Jay Jalaram Rentals — single stylesheet
   --------------------------------------------------------------------------
   1. Design tokens        (heritage palette, status, elevation, layout)
   2. Design system        (layout, cards, tables, forms, charts, drawers…)
   3. Auth pages           (sign-in / sign-up panels)
   ========================================================================== */

/* ==========================================================================
   1. Design tokens
   ========================================================================== */

${gRoot}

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

/* ==========================================================================
   2. Design system (complete)
   ========================================================================== */

${indexBody}
`;

fs.writeFileSync('src/app/globals.css', out);
console.log('written', out.length, 'bytes /', out.split('\n').length, 'lines');
