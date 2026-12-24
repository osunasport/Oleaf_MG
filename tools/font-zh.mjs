// Fetches a Noto Sans SC (SIL Open Font License) subset with only the characters the Chinese copy uses.
import { writeFileSync } from 'node:fs';
import { content } from '../src/content.mjs';
const chars = [...new Set(JSON.stringify(content.zh))].filter((c) => c > '\u00b6').sort().join('');
const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@100..900&text=${encodeURIComponent(chars)}`, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' } })).text();
const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
if (urls.length !== 1) throw new Error(`Expected one font file, got ${urls.length}\n${css.slice(0, 400)}`);
const font = Buffer.from(await (await fetch(urls[0])).arrayBuffer());
if (font.toString('latin1', 0, 4) !== 'wOF2') throw new Error('Not a woff2 file');
writeFileSync('src/fonts/noto-zh.woff2', font); writeFileSync('src/fonts/noto-zh.txt', chars);
console.log(`${[...chars].length} characters, ${Math.round(font.length / 1024)} KB`);
