// Genera HTML estático por artículo (para que Google lea el contenido) y el sitemap completo.
import fs from 'node:fs';
import path from 'node:path';
import articles from '../src/data/blog.js';

const SITE = 'https://www.selah-vida.com.ar';
const dist = path.resolve('dist');
const base = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const MESES = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
function iso(d) {
  const m = /(\d{1,2}) de (\w+),? (\d{4})/.exec(d || '');
  if (!m || !MESES[m[2].toLowerCase()]) return null;
  return `${m[3]}-${String(MESES[m[2].toLowerCase()]).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

function page({ url, title, desc, body, ld }) {
  let h = base
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(desc)}" />`)
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`)
    .replace(/<meta property="og:type"[^>]*>/, `<meta property="og:type" content="${ld ? 'article' : 'website'}" />`)
    .replace(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(title)}" />`)
    .replace(/<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${esc(desc)}" />`)
    .replace('</head>', `    <link rel="canonical" href="${url}" />\n${ld ? `    <script type="application/ld+json">${JSON.stringify(ld)}</script>\n` : ''}  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  return h;
}

function write(rel, html) {
  const f = path.join(dist, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
}

const list = articles.map((a) => `<li><a href="/blog/${a.slug}">${esc(a.title)}</a> — ${esc(a.excerpt)}</li>`).join('');
write('blog/index.html', page({
  url: `${SITE}/blog`,
  title: 'Blog — Oraciones, versículos y enseñanzas | Selah Vida',
  desc: 'Oraciones, versículos y enseñanzas bíblicas para la ansiedad, la tristeza, la soledad y los momentos difíciles. Acompañamiento cristiano de Selah Vida.',
  body: `<main><h1>Blog de Selah Vida</h1><ul>${list}</ul></main>`,
}));

for (const a of articles) {
  const url = `${SITE}/blog/${a.slug}`;
  const date = iso(a.date);
  write(`blog/${a.slug}/index.html`, page({
    url,
    title: `${a.title} — Selah Vida`,
    desc: a.metaDescription || a.excerpt,
    body: `<article><h1>${esc(a.title)}</h1>${a.content}</article>`,
    ld: {
      '@context': 'https://schema.org', '@type': 'Article', headline: a.title,
      description: a.metaDescription || a.excerpt, inLanguage: 'es',
      ...(date ? { datePublished: date } : {}),
      mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Selah Vida' },
      publisher: { '@type': 'Organization', name: 'Selah Vida', logo: { '@type': 'ImageObject', url: `${SITE}/logo.png` } },
    },
  }));
}

const urls = [
  ['/', 'weekly', '1.0'], ['/blog', 'weekly', '0.9'],
  ...articles.map((a) => [`/blog/${a.slug}`, 'monthly', '0.8']),
  ['/login', 'monthly', '0.4'], ['/register', 'monthly', '0.5'], ['/privacy', 'yearly', '0.3'], ['/terms', 'yearly', '0.3'],
];
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([p, c, pr]) => `  <url><loc>${SITE}${p === '/' ? '/' : p}</loc><changefreq>${c}</changefreq><priority>${pr}</priority></url>`).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(dist, 'sitemap.xml'), xml);
console.log(`prerender: ${articles.length} artículos + sitemap (${urls.length} URLs)`);
