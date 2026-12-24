import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { content, contactEmail } from './src/content.mjs';
import { page, legalPage, notFound, iconSvg } from './src/template.mjs';

// SITE_URL is the final public address. Without it the site builds as a preview: noindex, no canonical.
const site = (process.env.SITE_URL ?? '').replace(/\/$/, ''); const preview = !site;
if (!preview && !contactEmail && !site.startsWith('http://localhost')) throw new Error('Set contactEmail in src/content.mjs before building for production.');
const out = 'public'; rmSync(out, { recursive: true, force: true });
const langs = Object.values(content); const file = (p) => `${p.slice(1)}index.html`;
for (const d of ['assets', 'img', 'fonts', ...langs.map((c) => c.legal.path.slice(1))]) mkdirSync(`${out}/${d}`, { recursive: true });
const hashed = (name, ext, data) => { const p = `/assets/${name}-${createHash('sha256').update(data).digest('hex').slice(0, 10)}.${ext}`; writeFileSync(out + p, data); return p; };

for (const [f, n] of [['archivo/files/archivo-latin-standard-normal', 'archivo'], ['hanken-grotesk/files/hanken-grotesk-latin-wght-normal', 'hanken'], ['readex-pro/files/readex-pro-arabic-wght-normal', 'readex-ar']]) cpSync(`node_modules/@fontsource-variable/${f}.woff2`, `${out}/fonts/${n}.woff2`);
cpSync('src/fonts/noto-zh.woff2', `${out}/fonts/noto-zh.woff2`);
// The Chinese font only carries the characters in use: stop if the copy has gained new ones.
const have = new Set(readFileSync('src/fonts/noto-zh.txt', 'utf8')); const lost = [...new Set(JSON.stringify(content.zh) + content.zh.name)].filter((ch) => ch > '\u2e7f' && !have.has(ch));
if (lost.length) throw new Error(`Missing in the Chinese font: ${lost.join('')}. Run: node tools/font-zh.mjs`);
if (existsSync('src/img')) cpSync('src/img', `${out}/img`, { recursive: true });
cpSync('src/video', `${out}/video`, { recursive: true });
writeFileSync(`${out}/img/icon.svg`, iconSvg);

const bundle = async (entry, opts = {}) => (await build({ entryPoints: [entry], bundle: true, minify: true, write: false, format: 'esm', target: 'es2022', legalComments: 'none', ...opts })).outputFiles[0].contents;
const css = await bundle('src/styles.css', { external: ['/fonts/*', '/img/*'], format: undefined, target: ['chrome112', 'safari16.4', 'firefox121'] });
const stamp = readFileSync('src/styles.css', 'utf8').split('\n').slice(0, 2).join('\n');
const a = { site, preview, font: '/fonts/archivo.woff2', css: hashed('site', 'css', `${stamp}\n${Buffer.from(css)}`), js: hashed('app', 'js', await bundle('src/app.js')), scene: hashed('scene', 'js', await bundle('src/scene.js')) };

const put = (p, html) => writeFileSync(`${out}/${p}`, html);
for (const c of langs) { put(file(c.path), page(c, a)); put(file(c.legal.path), legalPage(c, a)); put(`${c.path.slice(1)}404.html`, notFound(c, a)); }

put('robots.txt', preview ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${site}/sitemap.xml\n`);
if (!preview) put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${[(c) => c.path, (c) => c.legal.path].flatMap((p) => langs.map((c) => `<url><loc>${site}${p(c)}</loc>${langs.map((l) => `<xhtml:link rel="alternate" hreflang="${l.html ?? l.lang}" href="${site}${p(l)}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${site}${p(content.en)}"/></url>`)).join('')}</urlset>\n`);
// Plain-text summary for AI assistants: the same facts as the pages, nothing extra.
if (!preview) put('llms.txt', `# Oleaf\n\n> ${content.en.description}\n\n- Product: early-harvest Picual extra virgin olive oil from Spain, 500 ml (16.9 fl oz) opaque white bottle\n- Company: TERRA OIL S.L., Albolote (Granada), Spain\n- Availability: no bottles for sale right now; waiting list and trade enquiries through the form\n\n## Pages\n\n${langs.map((c) => `- [${c.name}](${site}${c.path}): ${c.description}`).join('\n')}\n\n${langs.map((c) => `## FAQ (${c.name})\n\n${c.faq.items.map(([q, t]) => `### ${q}\n\n${t}`).join('\n\n')}`).join('\n\n')}\n`);
put('_headers', `/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; upgrade-insecure-requests
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=31536000
  Cross-Origin-Opener-Policy: same-origin
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/video/*
  Cache-Control: public, max-age=86400
/img/*
  Cache-Control: public, max-age=86400
`);
console.log(preview ? 'Built as PREVIEW (noindex). Set SITE_URL for production.' : `Built for ${site}`);
