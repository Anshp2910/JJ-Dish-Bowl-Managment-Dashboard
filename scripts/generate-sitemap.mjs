// ===========================
// Sitemap Generator
// Run with: node scripts/generate-sitemap.mjs
// ===========================

import { writeFileSync } from 'fs';
import { resolve } from 'path';

const BASE_URL = 'https://jayjalaram.dpdns.org';
const PAGES = [
  { path: '/', changefreq: 'daily', priority: 1.0 },
  { path: '/login', changefreq: 'monthly', priority: 0.3 },
];

function generateSitemap() {
  const today = new Date().toISOString().split('T')[0];

  const urls = PAGES.map(page => `
  <url>
    <loc>${BASE_URL}${page.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>`;

  const outputPath = resolve(process.cwd(), 'public', 'sitemap.xml');
  writeFileSync(outputPath, sitemap.trim());
  console.log(`Sitemap generated at ${outputPath}`);
}

generateSitemap();