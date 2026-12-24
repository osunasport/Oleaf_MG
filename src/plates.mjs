// Top-down dishes as flat geometric SVG, generated once at build time.
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const f = (n) => n.toFixed(1);
const at = (r, a) => [f(300 + r * Math.cos(a)), f(300 + r * Math.sin(a))];

const blob = (cx, cy, r, cls, wob = 0.12, n = 10) => {
  const pts = [...Array(n)].map((_, i) => { const a = (i / n) * Math.PI * 2, k = r * (1 + (rnd() - 0.5) * wob * 2); return [cx + k * Math.cos(a), cy + k * Math.sin(a)]; });
  const mid = (a, b) => [f((a[0] + b[0]) / 2), f((a[1] + b[1]) / 2)];
  let d = `M${mid(pts[n - 1], pts[0])}`;
  pts.forEach((p, i) => { d += `Q${f(p[0])},${f(p[1])} ${mid(p, pts[(i + 1) % n])}`; });
  return `<path class="${cls}" d="${d}Z"/>`;
};

const pools = (list) => `<g class="oil">${list.map(([x, y, r]) => blob(x, y, r, 'o1', 0.13, 7) + `<ellipse class="o2" cx="${f(x - r * 0.28)}" cy="${f(y - r * 0.32)}" rx="${f(r * 0.3)}" ry="${f(r * 0.14)}" transform="rotate(-28 ${f(x - r * 0.28)} ${f(y - r * 0.32)})"/>`).join('')}</g>`;
const plate = (inner) => `<svg viewBox="0 0 600 600" aria-hidden="true" focusable="false"><circle class="p-shadow" cx="306" cy="314" r="284"/><circle class="p1" cx="300" cy="300" r="282"/><circle class="p2" cx="300" cy="300" r="206"/>${inner}</svg>`;

function tomatoSlice(x, y, r) {
  let s = `<circle class="t1" cx="${x}" cy="${y}" r="${r}"/><circle class="t2" cx="${x}" cy="${y}" r="${f(r * 0.9)}"/>`;
  const n = 6, off = rnd();
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * Math.PI * 2, cx = x + Math.cos(a) * r * 0.53, cy = y + Math.sin(a) * r * 0.53;
    s += `<ellipse class="t3" cx="${f(cx)}" cy="${f(cy)}" rx="${f(r * 0.27)}" ry="${f(r * 0.19)}" transform="rotate(${f((a * 180) / Math.PI)} ${f(cx)} ${f(cy)})"/>`;
    for (let k = 0; k < 4; k++) s += `<circle class="t4" cx="${f(cx + (rnd() - 0.5) * r * 0.34)}" cy="${f(cy + (rnd() - 0.5) * r * 0.22)}" r="${f(r * 0.03)}"/>`;
  }
  return s;
}

const toast = () => {
  let s = '<g transform="rotate(-14 300 300)"><path class="b1" d="M170 236C150 170 236 150 300 152S450 170 430 236C424 256 424 270 428 300L434 410Q436 446 400 448L200 448Q164 446 166 410L172 300Q176 262 170 236Z"/><path class="b2" d="M188 238C176 188 246 170 300 171S424 188 412 238C404 262 406 280 409 304L414 404Q415 428 392 429L208 429Q185 428 186 404L191 304Q194 270 188 238Z"/>';
  for (let i = 0; i < 46; i++) { const x = 206 + rnd() * 188, y = 196 + rnd() * 216; s += `<ellipse class="b3" cx="${f(x)}" cy="${f(y)}" rx="${f(3 + rnd() * 8)}" ry="${f(2 + rnd() * 5)}" transform="rotate(${f(rnd() * 180)} ${f(x)} ${f(y)})"/>`; }
  return s + '</g>';
};
const pulses = () => {
  let s = '';
  for (let r = 0; r < 178; r += 23) { const n = Math.max(1, Math.round((r * 2 * Math.PI) / 25)); for (let i = 0; i < n; i++) { const [x, y] = at(r + rnd() * 7, (i / n) * 6.283 + rnd() * 0.12); s += `<g transform="translate(${x} ${y}) rotate(${f(rnd() * 360)})"><ellipse class="l${1 + Math.floor(rnd() * 3)}" rx="15" ry="12.5"/><path class="l4" d="M-8-4Q0-11 8-4"/></g>`; } }
  return s;
};
const fish = () => {
  let s = '<g transform="rotate(-24 300 300)"><path class="f1" d="M96 300C150 214 300 206 408 284L486 232Q468 300 486 368L408 316C300 394 150 386 96 300Z"/><path class="f2" d="M160 300C210 250 300 246 392 298C300 354 210 350 160 300Z"/>';
  for (let i = 0; i < 6; i++) { const x = 196 + i * 34; s += `<path class="f3" d="M${x} ${f(246 + Math.abs(i - 1.5) * 4)}L${x + 20} ${f(354 - Math.abs(i - 1.5) * 4)}"/>`; }
  return s + '<path class="f4" d="M158 256Q178 300 158 344"/><circle class="f5" cx="130" cy="288" r="7"/></g>';
};

export const plates = {
  toast: plate(toast() + pools([[262, 262, 34], [338, 318, 46], [286, 374, 24], [352, 236, 14], [234, 326, 11]])),
  tomato: plate(tomatoSlice(236, 232, 92) + tomatoSlice(376, 262, 84) + tomatoSlice(282, 382, 94) + pools([[322, 318, 40], [206, 318, 18], [398, 356, 22], [300, 196, 13], [222, 214, 20]])),
  pulses: plate(pulses() + pools([[256, 256, 42], [352, 330, 54], [262, 376, 20], [366, 226, 16]])),
  fish: plate(fish() + pools([[246, 392, 32], [392, 214, 24], [360, 398, 15], [286, 296, 26], [200, 214, 12]])),
};
