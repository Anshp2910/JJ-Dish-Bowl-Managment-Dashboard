const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'app', 'globals.css');
let content = fs.readFileSync(filePath, 'utf8');

// Fix leading semicolons on lines that start with semicolon followed by word characters, dots, hashes, or @
content = content.replace(/^;(\w)/gm, '$1');
content = content.replace(/^;(\.)/gm, '$1');
content = content.replace(/^;(#)/gm, '$1');
content = content.replace(/^;(@)/gm, '$1');

// Fix trailing periods that should be semicolons (but not in URLs, decimals, or comments)
// This is tricky - we need to be careful not to break URLs, decimals, etc.
// Fix periods at end of CSS declarations (before } or ;)
content = content.replace(/(\d)\.(?=\s*[;}])/g, '$1;');
content = content.replace(/([a-zA-Z0-9#%])\.(?=\s*[;}])/g, '$1;');

// Fix double colons that aren't pseudo-elements
content = content.replace(/(?<!:)::(?![a-z-])/g, ':');

// Fix any remaining leading semicolons on property lines
content = content.replace(/^;(\s*\w)/gm, '$1');

fs.writeFileSync(filePath, content);
console.log('CSS fixed successfully');