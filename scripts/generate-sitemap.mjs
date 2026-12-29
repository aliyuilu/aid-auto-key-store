// Optional build-time sitemap updater.
// Set sheetsApiUrl to include published product routes.
import fs from 'node:fs';
import path from 'node:path';

const siteUrl = (process.env.VITE_SITE_URL || 'https://aidautokeystore.com').replace(/\/$/, '');
const sheetsApiUrl = 'https://script.google.com/macros/s/AKfycbx4pXx6un_qIS0xeQkmqhxEAWLSIcjKAilj2MyN957ALUJ8jFbaztLj_C6L6Xc4UxWC/exec';

const staticUrls = [
  { loc: `${siteUrl}/`, changefreq: 'weekly', priority: '1.0' },
  { loc: `${siteUrl}/shop`, changefreq: 'daily', priority: '0.9' },
  { loc: `${siteUrl}/delivery`, changefreq: 'monthly', priority: '0.6' },
  { loc: `${siteUrl}/contact`, changefreq: 'monthly', priority: '0.6' },
];

async function run() {
  const urls = [...staticUrls];

  if (sheetsApiUrl) {
    const endpoint = new URL(sheetsApiUrl);
    endpoint.searchParams.set('action', 'products');
    const response = await fetch(endpoint);
    if (!response.ok) throw new Error(`Sheets API request failed (${response.status})`);
    const result = await response.json();
    if (!result.ok) throw new Error(result.error || 'Sheets API request failed');
    const products = Array.isArray(result.data)
      ? result.data
      : Array.isArray(result.data?.products)
        ? result.data.products
        : [];
    let publishedCount = 0;
    for (const product of products) {
      const isPublished = product.is_published === true ||
        ['true', '1', 'yes'].includes(String(product.is_published).toLowerCase());
      if (!isPublished) continue;
      urls.push({
        loc: `${siteUrl}/product/${encodeURIComponent(product.id)}`,
        lastmod: product.updated_at ? String(product.updated_at).slice(0, 10) : undefined,
        changefreq: 'weekly',
        priority: '0.8',
      });
      publishedCount += 1;
    }
    console.log(`Included ${publishedCount} published products in sitemap.xml`);
  } else {
    console.warn('sheetsApiUrl is not configured; writing static routes only.');
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  const outPath = path.resolve(process.cwd(), 'public', 'sitemap.xml');
  fs.writeFileSync(outPath, xml, 'utf-8');
  console.log(`Wrote ${outPath}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
