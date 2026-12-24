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

const cucumberSlice = (x, y, r) => {
  let s = `<circle class="g1" cx="${f(x)}" cy="${f(y)}" r="${r}"/><circle class="g2" cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.88)}"/><circle class="g3" cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.56)}"/>`; const o = rnd() * 6;
  for (let i = 0; i < 9; i++) { const a = o + (i / 9) * 6.283, cx = x + Math.cos(a) * r * 0.36, cy = y + Math.sin(a) * r * 0.36; s += `<ellipse class="p1" cx="${f(cx)}" cy="${f(cy)}" rx="${f(r * 0.12)}" ry="${f(r * 0.05)}" transform="rotate(${f((a * 180) / Math.PI)} ${f(cx)} ${f(cy)})"/>`; }
  return s;
};
const rings = (n, spread, cls = 'g4') => { let s = ''; for (let i = 0; i < n; i++) { const [x, y] = at(Math.sqrt(rnd()) * spread, rnd() * 6.283); s += `<ellipse class="${cls}" cx="${x}" cy="${y}" rx="${f(5 + rnd() * 4)}" ry="${f(4 + rnd() * 3)}" transform="rotate(${f(rnd() * 180)} ${x} ${y})"/>`; } return s; };
const shreds = (n, spread, cls) => { let s = ''; for (let i = 0; i < n; i++) { const [x, y] = at(Math.sqrt(rnd()) * spread, rnd() * 6.283); const w = 26 + rnd() * 26; s += `<path class="${cls}" d="M${f(-w)} 0Q0 ${f((rnd() - 0.5) * 34)} ${f(w)} 0" transform="translate(${x} ${y}) rotate(${f(rnd() * 180)})"/>`; } return s; };

const hummus = () => {
  let s = blob(300, 300, 192, 'h1', 0.03, 14); // the spoon leaves a spiral that holds the oil
  for (const [r, c] of [[158, 'h2'], [122, 'h1'], [92, 'h2']]) s += `<circle class="${c}" cx="300" cy="300" r="${r}"/>`;
  s += pools([[300, 300, 78], [420, 268, 22], [212, 408, 24], [196, 214, 16]]);
  for (const [x, y] of [[286, 288], [318, 300], [294, 322], [402, 372], [178, 306]]) s += `<circle class="h3" cx="${x}" cy="${y}" r="17"/><path class="l4" d="M${x - 8} ${y - 4}Q${x} ${y - 11} ${x + 8} ${y - 4}"/>`;
  for (let i = 0; i < 60; i++) { const [x, y] = at(108 + rnd() * 74, rnd() * 6.283); s += `<circle class="t2" cx="${x}" cy="${y}" r="${f(1.2 + rnd() * 2.4)}"/>`; }
  return s + rings(9, 150);
};
const zaatar = () => {
  let s = blob(300, 300, 200, 'b1', 0.025, 16) + blob(300, 300, 190, 'b2', 0.03, 16) + blob(300, 300, 158, 'z1', 0.05, 18);
  for (let i = 0; i < 260; i++) { const [x, y] = at(Math.sqrt(rnd()) * 158, rnd() * 6.283); s += `<ellipse class="${['z2', 'z3', 't4', 'z2'][i % 4]}" cx="${x}" cy="${y}" rx="${f(2 + rnd() * 5)}" ry="${f(1.5 + rnd() * 2.5)}" transform="rotate(${f(rnd() * 180)} ${x} ${y})"/>`; }
  return s + pools([[262, 254, 34], [346, 330, 46], [262, 372, 22], [372, 232, 17]]);
};
const salad = () => tomatoSlice(232, 236, 78) + cucumberSlice(368, 220, 56) + tomatoSlice(388, 340, 76) + cucumberSlice(214, 362, 58) + cucumberSlice(300, 296, 54) + tomatoSlice(296, 414, 62) + pools([[300, 236, 28], [328, 352, 34], [196, 300, 17], [424, 272, 15], [252, 420, 15]]) + rings(12, 170);
const cucumber = () => { let s = ''; for (const [x, y, r] of [[222, 218, 60], [336, 196, 56], [424, 276, 58], [404, 388, 58], [292, 424, 58], [186, 336, 60], [262, 312, 62], [346, 302, 60]]) s += cucumberSlice(x, y, r); for (let i = 0; i < 16; i++) { const [x, y] = at(Math.sqrt(rnd()) * 165, rnd() * 6.283); s += `<rect class="n1" x="${x}" y="${y}" width="${f(8 + rnd() * 6)}" height="${f(6 + rnd() * 4)}" rx="2" transform="rotate(${f(rnd() * 90)} ${x} ${y})"/>`; } return s + pools([[302, 254, 36], [236, 392, 24], [384, 338, 28], [170, 266, 15], [350, 428, 15]]); };
const tofu = () => { let s = '<g transform="rotate(-9 300 300)">'; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const x = 172 + c * 88, y = 172 + r * 88; s += `<rect class="d1" x="${x}" y="${y + 9}" width="80" height="80" rx="9"/><rect class="d2" x="${x}" y="${y}" width="80" height="78" rx="9"/>`; } return s + '</g>' + pools([[270, 262, 40], [356, 344, 44], [234, 384, 20], [392, 230, 18], [448, 398, 20]]) + rings(44, 130); };
const steamed = () => '<g transform="rotate(-24 300 300)"><path class="f1" d="M96 300C150 214 300 206 408 284L486 232Q468 300 486 368L408 316C300 394 150 386 96 300Z"/><path class="f2" d="M160 300C210 250 300 246 392 298C300 354 210 350 160 300Z"/><path class="f4" d="M158 256Q178 300 158 344"/><circle class="f5" cx="130" cy="288" r="7"/></g>' + shreds(16, 92, 's1') + shreds(18, 96, 's2') + pools([[246, 400, 34], [392, 208, 24], [364, 404, 17], [204, 210, 13], [300, 306, 24]]);
const noodles = () => { let s = blob(300, 300, 178, 'b3', 0.05, 14); for (let i = 0; i < 46; i++) { const [x, y] = at(rnd() * 96, rnd() * 6.283); const r = 34 + rnd() * 62; s += `<ellipse class="${i % 3 ? 'n2' : 'n3'}" cx="${x}" cy="${y}" rx="${f(r)}" ry="${f(r * (0.55 + rnd() * 0.4))}" transform="rotate(${f(rnd() * 180)} ${x} ${y})"/>`; } return s + pools([[262, 262, 34], [348, 330, 42], [262, 372, 20], [366, 230, 15]]) + rings(30, 130); };

const avocado = () => {
  let s = toast();
  s += '<g transform="rotate(-14 300 300)">'; for (let i = 0; i < 6; i++) { const y = 204 + i * 38; s += `<path class="g1" d="M206 ${y + 20}Q300 ${y - 26} 396 ${y + 16}Q300 ${y + 34} 206 ${y + 20}Z"/><path class="a1" d="M212 ${y + 18}Q300 ${y - 21} 390 ${y + 15}Q300 ${y + 30} 212 ${y + 18}Z"/><path class="a2" d="M236 ${y + 18}Q300 ${y - 4} 366 ${y + 15}Q300 ${y + 27} 236 ${y + 18}Z"/>`; } s += '</g>';
  for (let i = 0; i < 34; i++) { const [x, y] = at(Math.sqrt(rnd()) * 118, rnd() * 6.283); s += `<rect class="n1" x="${x}" y="${y}" width="${f(3 + rnd() * 4)}" height="${f(3 + rnd() * 3)}" transform="rotate(${f(rnd() * 90)} ${x} ${y})"/>`; }
  return s + pools([[268, 258, 26], [342, 322, 34], [276, 378, 19], [448, 420, 18]]);
};
const steak = () => {
  let s = '<g transform="rotate(-18 300 300)">';
  for (let i = 0; i < 6; i++) { const x = 132 + i * 58, h = [94, 118, 126, 122, 110, 88][i]; s += `<rect class="k1" x="${x}" y="${300 - h}" width="50" height="${h * 2}" rx="22"/><rect class="k2" x="${x + 8}" y="${312 - h}" width="34" height="${h * 2 - 24}" rx="16"/>`; }
  s += '</g>'; for (let i = 0; i < 40; i++) { const [x, y] = at(Math.sqrt(rnd()) * 130, rnd() * 6.283); s += `<rect class="n1" x="${x}" y="${y}" width="${f(3 + rnd() * 4)}" height="${f(3 + rnd() * 4)}" transform="rotate(${f(rnd() * 90)} ${x} ${y})"/>`; }
  return s + pools([[254, 270, 32], [352, 316, 42], [420, 434, 24], [180, 430, 17], [282, 372, 17]]);
};
const icecream = () => {
  let s = '<circle class="p1" cx="300" cy="300" r="186"/><circle class="c1" cx="300" cy="304" r="168"/>';
  for (const [x, y, r] of [[246, 250, 88], [364, 268, 86], [296, 368, 90]]) s += blob(x, y + 7, r, 'c1', 0.05, 12) + blob(x, y, r - 3, 'c2', 0.05, 12) + `<path class="l4" d="M${x - r * 0.5} ${y - r * 0.2}Q${x} ${y - r * 0.7} ${x + r * 0.55} ${y - r * 0.15}M${x - r * 0.4} ${y + r * 0.2}Q${x} ${y - r * 0.2} ${x + r * 0.4} ${y + r * 0.25}"/>`;
  s += pools([[302, 292, 52], [226, 214, 20], [392, 230, 18], [318, 396, 28], [212, 366, 17]]);
  for (let i = 0; i < 22; i++) { const [x, y] = at(Math.sqrt(rnd()) * 100, rnd() * 6.283); s += `<rect class="b3" x="${x}" y="${y}" width="5" height="4" transform="rotate(${f(rnd() * 90)} ${x} ${y})"/>`; }
  return s;
};

export const plates = {
  toast: plate(toast() + pools([[262, 262, 34], [338, 318, 46], [286, 374, 24], [352, 236, 14], [234, 326, 11]])),
  tomato: plate(tomatoSlice(236, 232, 92) + tomatoSlice(376, 262, 84) + tomatoSlice(282, 382, 94) + pools([[322, 318, 40], [206, 318, 18], [398, 356, 22], [300, 196, 13], [222, 214, 20]])),
  pulses: plate(pulses() + pools([[256, 256, 42], [352, 330, 54], [262, 376, 20], [366, 226, 16]])),
  fish: plate(fish() + pools([[246, 392, 32], [392, 214, 24], [360, 398, 15], [286, 296, 26], [200, 214, 12]])),
  hummus: plate(hummus()), zaatar: plate(zaatar()), salad: plate(salad()),
  cucumber: plate(cucumber()), tofu: plate(tofu()), steamed: plate(steamed()), noodles: plate(noodles()),
  avocado: plate(avocado()), steak: plate(steak()), icecream: plate(icecream()),
};
