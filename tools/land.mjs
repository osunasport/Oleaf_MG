// Samples Natural Earth land (public domain) on a grid for the dotted world map. Run once: node tools/land.mjs
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url); const { feature } = require('topojson-client');
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/land-50m.json')));
const polys = feature(topo, topo.objects.land).features.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates));
const inside = (x, y, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [d, e] = ring[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
const land = (x, y) => polys.some(([outer, ...holes]) => inside(x, y, outer) && !holes.some((h) => inside(x, y, h)));
const STEP = 2.6, dots = [];
for (let lat = -38; lat <= 66; lat += STEP) for (let lon = -126, k = 0; lon <= 152; lon += STEP, k++) if (land(lon, lat)) dots.push([+lon.toFixed(1), +lat.toFixed(1)]);
// Islands smaller than the grid that must not go missing: Taiwan, Hainan, Canary, Balearic, Hawaii is out of frame.
for (const [x, y] of [[121, 23.8], [109.8, 19.2], [-15.6, 28], [3, 39.6]]) if (!dots.some(([a, b]) => Math.hypot(a - x, b - y) < 1.2)) dots.push([x, y]);
writeFileSync('src/assets/land.json', JSON.stringify(dots)); console.log(dots.length, 'dots');
