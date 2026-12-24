// Renders the still images (no-JS, reduced motion, first paint) and the social card from the real 3D scene.
// Usage: npm run dev, then: node tools/posters.mjs http://localhost:8787   (needs Playwright + Pillow)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] ?? 'http://localhost:8787'; mkdirSync('src/img', { recursive: true });
const wanted = process.argv.slice(3); // optional: only these names
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const shot = async (name, sel, frac, css = '', size = { width: 1600, height: 1000 }) => {
  if (wanted.length && !wanted.includes(name)) return;
  const ctx = await browser.newContext({ viewport: size, bypassCSP: true }); const p = await ctx.newPage();
  await p.goto(base); await p.mouse.move(9, 9); await p.mouse.move(12, 12); await p.waitForSelector('html.gl');
  await p.addStyleTag({ content: `html{scroll-behavior:auto!important}${css}` });
  if (name === 'olive') await p.evaluate(() => { document.querySelector('#stage').dataset.cutout = '1'; });
  await p.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollTo(0, scrollY + r.top + (r.height - innerHeight) * f); }, [sel, frac]);
  await p.waitForTimeout(1200); await p.screenshot({ path: `src/img/${name}.png`, omitBackground: true }); await ctx.close();
};
const only = 'html,body,section,main{background:transparent!important} main *, header, footer{visibility:hidden!important}';
await Promise.all([
  shot('bottle', '.hero', 0, only), shot('olive', '.early', 0.3, only), shot('bottle-dark', '.closing', 0, only),
  shot('groves', '.journey', 0.12, only),
  shot('og', '.hero', 0, 'header,.hero-copy{visibility:hidden!important} .giant{top:50%!important}', { width: 1200, height: 630 }),
]);
await browser.close();
execFileSync('python3', ['tools/posters.py'], { stdio: 'inherit' });
