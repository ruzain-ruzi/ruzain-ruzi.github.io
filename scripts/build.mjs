import { build, transform } from 'esbuild';
import { mkdir, writeFile, readFile, readdir, unlink, copyFile } from 'node:fs/promises';
import { profile, projects } from '../src/content.mjs';
import { escapeHtml, homeMain, topBar, casePage } from './templates/parts.mjs';

const summary = 'Ruzain Abdurahman is a software developer with almost four years of production Android work, open to any stack. See the work and download a resume.';
const person = { '@context': 'https://schema.org', '@type': 'Person', name: profile.name, jobTitle: profile.role, url: profile.origin, email: profile.email, sameAs: [profile.linkedin, profile.github] };
// Decide on motion before first paint. Reduced motion and a saved choice both count.
const boot = `(function(d,s){try{s=localStorage.getItem('motion')}catch(e){}d.classList.add('js',s==='still'||(s!=='on'&&matchMedia('(prefers-reduced-motion: reduce)').matches)?'calm':'moving')})(document.documentElement)`;

function page({ title, description, path, body, schema = person, home = false, cls = '', robots = '' }) {
  const url = profile.origin + path;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#ffd75e">
<title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(description)}"><link rel="canonical" href="${url}">${robots}
<link rel="icon" type="image/png" sizes="96x96" href="/images/favicon-96x96.png"><link rel="apple-touch-icon" href="/images/apple-touch-icon.png">
<meta property="og:type" content="website"><meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${profile.origin}/assets/social-preview.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/mona-sans.woff2" as="font" type="font/woff2" crossorigin>
<script>${boot}</script><link rel="stylesheet" href="/assets/site.css"><script type="module" src="/assets/main.js"></script>
<script type="application/ld+json">${JSON.stringify(schema)}</script>
</head>
<body class="${cls}"><nav aria-label="Skip"><a class="skip" href="#content">Skip to content</a></nav>
<canvas id="space" aria-hidden="true"></canvas>
${topBar(home)}
${body}
</body>
</html>
`;
}
await mkdir('assets/fonts', { recursive: true }); await mkdir('work', { recursive: true }); await mkdir('.qa', { recursive: true });
const result = await build({ entryPoints: ['src/site/main.ts'], bundle: true, format: 'esm', splitting: true, outdir: 'assets', entryNames: '[name]', chunkNames: 'chunks/[name]-[hash]', minify: true, target: ['es2022'], legalComments: 'eof', metafile: true });
await writeFile('.qa/bundle-meta.json', JSON.stringify(result.metafile));
// Clear out this build's own stale chunks only.
for (const file of await readdir('assets/chunks')) if (/^(field|space|stations|chunk)-[A-Z0-9]+\.js$/.test(file) && !result.metafile.outputs[`assets/chunks/${file}`]) await unlink(`assets/chunks/${file}`);
await writeFile('assets/site.css', (await transform(await readFile('src/site/site.css', 'utf8'), { loader: 'css', minify: true })).code);
await copyFile('node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-standard-normal.woff2', 'assets/fonts/mona-sans.woff2');

await writeFile('index.html', page({ title: 'Ruzain Abdurahman, software developer', description: summary, path: '/', home: true, cls: 'home', body: `<main id="content">${homeMain()}</main>` }));
for (const [i, p] of projects.entries()) await writeFile(`work/${p.slug}.html`, page({ title: `${p.title}, a case study by Ruzain Abdurahman`, description: p.description, path: `/work/${p.slug}.html`, cls: 'inner', body: casePage(p, i), schema: { '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.title, description: p.description, url: `${profile.origin}/work/${p.slug}.html`, author: { '@type': 'Person', name: profile.name, url: profile.origin } } }));
await writeFile('404.html', page({ title: 'Page not found, Ruzain Abdurahman', description: 'This page does not exist.', path: '/404.html', cls: 'inner', robots: '<meta name="robots" content="noindex">', body: '<main class="lost" id="content"><div class="stage poster" data-space="lost" aria-hidden="true"><p class="lockup"><span data-line>404</span></p></div><div class="copy"><h1>This page doesn’t exist</h1><p class="lead">It may have moved. Everything is on the home page.</p><p class="actions"><a class="button" href="/">Go to the home page</a></p></div></main>' }));
await writeFile('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', ...projects.map(p => `/work/${p.slug}.html`)].map(p => `<url><loc>${profile.origin}${p}</loc></url>`).join('')}</urlset>`);
await writeFile('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${profile.origin}/sitemap.xml\n`);
console.log('Built the home page, four case studies and 404.');
