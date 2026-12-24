// WebGL stage. One fixed canvas, two scenes:
//   A: the bottle (hero, opening, closing) and the olive (early harvest)
//   B: the olive groves (start of the journey; the bottle, the table and the map of A are drawn over it)
// Everything is procedural; the only artwork loaded is the brand logo.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Vector2, Vector3, Group, Mesh, InstancedMesh, Object3D,
  LatheGeometry, SphereGeometry, PlaneGeometry, CircleGeometry, IcosahedronGeometry, CylinderGeometry, TubeGeometry,
  InstancedBufferAttribute, ExtrudeGeometry, QuadraticBezierCurve3, Shape, ShapeGeometry, BoxGeometry, BufferAttribute, CatmullRomCurve3,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, MeshLambertMaterial, ShaderMaterial,
  CanvasTexture, SRGBColorSpace, ACESFilmicToneMapping, PMREMGenerator,
  DirectionalLight, HemisphereLight, Fog, DoubleSide, BackSide, RepeatWrapping,
} from 'three';
import logo from './assets/logo.json';
import land from './assets/land.json';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

const NOISE = /* glsl */`
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ return noise(p)*.55 + noise(p*2.1+3.7)*.3 + noise(p*4.3+9.1)*.15; }`;

/* ---------- bottle ---------- */

// Outer radius by height, measured from the real 500 ml bottle.
const PROFILE = [
  [0.0, 0.0], [0.70, 0.0], [0.755, 0.025], [0.785, 0.09], [0.80, 0.3], [0.85, 1.6], [0.893, 2.75], [0.9, 2.98],
  [0.885, 3.14], [0.835, 3.31], [0.74, 3.47], [0.62, 3.6], [0.51, 3.73], [0.435, 3.86], [0.395, 4.0], [0.378, 4.14], [0.37, 4.4],
];
const LABEL_H = 4.4;

function smoothProfile(points, n = 90) {
  const curve = new CatmullRomCurve3(points.slice(1).map(([r, y]) => new Vector3(r, y, 0)), false, 'centripetal');
  return [new Vector2(0, 0), ...curve.getPoints(n).map((p) => new Vector2(p.x, p.y))];
}

function drawLabel(metal) {
  const W = 2048, H = 1696;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const ink = metal ? '#000' : '#16170f';
  const gold = metal ? '#fff' : '#b8892b';
  g.fillStyle = metal ? '#000' : '#f4f4f0'; g.fillRect(0, 0, W, H);
  const y = (h) => H - (h / LABEL_H) * H;
  const cx = W / 2;

  // logo
  const lw = 560, s = lw / logo.w;
  g.save(); g.translate(cx - lw / 2 - 6, y(2.86)); g.scale(s, s);
  for (const p of logo.paths) { g.fillStyle = p.gold ? gold : ink; g.fill(new Path2D(p.d), 'evenodd'); }
  g.restore();

  // sweeping gold line under the logo
  g.fillStyle = gold; g.beginPath();
  g.moveTo(cx - 420, y(2.3)); g.bezierCurveTo(cx - 60, y(2.16), cx + 330, y(1.95), cx + 400, y(1.28));
  g.bezierCurveTo(cx + 310, y(1.86), cx - 40, y(2.06), cx - 420, y(2.3)); g.fill();

  const L = cx - 268;
  const text = (t, h, size, color = ink, weight = 400, stretch = 'normal') => {
    g.font = `${weight} ${size}px "Archivo Variable", sans-serif`; g.fontStretch = stretch; g.fillStyle = color; g.fillText(t, L, y(h));
  };
  text('Edición limitada', 1.7, 36); text('Limited Edition', 1.58, 36);
  text('Aceite virgen extra', 1.26, 33); text('Extra Virgin Olive Oil', 1.15, 33);
  text('PICUAL TEMPRANO', 0.9, 60, gold, 300);
  text('PREMIUM EXTRA', 0.7, 41, ink, 500); text('VIRGIN OLIVE OIL', 0.57, 41, ink, 500);
  g.fillStyle = ink; g.fillRect(L, y(0.48), 520, 3);
  text('NET. WT', 0.35, 28, ink, 500);
  g.textAlign = 'right'; g.font = '500 28px "Archivo Variable", sans-serif'; g.fillText('500 ML   16.9 OZ', L + 520, y(0.35));

  const t = new CanvasTexture(c); t.wrapS = RepeatWrapping; t.offset.x = 0.5; t.anisotropy = 8;
  if (!metal) t.colorSpace = SRGBColorSpace;
  return t;
}

function buildBottle() {
  const outer = smoothProfile(PROFILE);
  const inner = outer.map((p) => new Vector2(Math.max(0, p.x - 0.05), Math.max(0.06, p.y)));
  const shellMat = new MeshPhysicalMaterial({
    map: drawLabel(false), metalnessMap: drawLabel(true), metalness: 1, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.22,
  });
  const innerMat = new MeshStandardMaterial({ color: 0xc9cfa8, roughness: 0.5, side: BackSide });
  const cutMat = new MeshStandardMaterial({ color: 0xeceee2, roughness: 0.4, side: DoubleSide });

  const wall = new Shape();
  outer.forEach((p, i) => (i ? wall.lineTo(p.x, p.y) : wall.moveTo(p.x, p.y)));
  [...inner].reverse().forEach((p) => wall.lineTo(p.x, p.y));
  const wallGeo = new ShapeGeometry(wall, 1);

  const skin = (start, arc) => {
    const og = new LatheGeometry(outer, 96, start, arc);
    const pos = og.attributes.position, uv = og.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (start + uv.getX(i) * arc) / (Math.PI * 2), pos.getY(i) / LABEL_H);
    return new Mesh(og, shellMat);
  };
  // closed bottle: one seamless skin, with the join at the back
  const whole = skin(-Math.PI, Math.PI * 2);
  const half = (start) => {
    const g = new Group(); g.add(skin(start, Math.PI));
    g.add(new Mesh(new LatheGeometry(inner, 64, start, Math.PI), innerMat));
    for (const r of [-Math.PI / 2, Math.PI / 2]) { const m = new Mesh(wallGeo, cutMat); m.rotation.y = r; g.add(m); }
    return g;
  };
  const right = half(0), left = half(Math.PI);

  // cap: brushed gold, knurled crown
  const cap = new Group();
  const goldMat = new MeshPhysicalMaterial({ color: 0xb08a38, metalness: 1, roughness: 0.3 });
  const capProfile = [[0.386, 4.1], [0.39, 4.12], [0.39, 4.74], [0.38, 4.76], [0.38, 4.79], [0.39, 4.81], [0.39, 4.85], [0.383, 4.87]].map(([a, b]) => new Vector2(a, b));
  cap.add(new Mesh(new LatheGeometry(capProfile, 96), goldMat));
  const crown = new CylinderGeometry(0.392, 0.392, 0.3, 240, 1, true);
  const cp = crown.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const a = Math.atan2(cp.getX(i), cp.getZ(i)); const k = 1 + 0.012 * Math.sign(Math.sin(a * 60));
    cp.setX(i, cp.getX(i) * k); cp.setZ(i, cp.getZ(i) * k);
  }
  crown.computeVertexNormals();
  const crownMesh = new Mesh(crown, goldMat); crownMesh.position.y = 5.02; cap.add(crownMesh);
  const top = [[0, 5.24], [0.33, 5.24], [0.37, 5.225], [0.39, 5.19], [0.39, 5.16]].reverse().map(([a, b]) => new Vector2(a, b));
  cap.add(new Mesh(new LatheGeometry(top, 96), goldMat));

  // oil body, revealed when the shell parts
  const oilPts = outer.map((p) => new Vector2(Math.max(0, p.x - 0.075), Math.max(0.075, p.y))).filter((p) => p.y < 4.05);
  oilPts.push(new Vector2(0, oilPts.at(-1).y));
  const oilMat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uLevel: { value: 4.1 } },
    vertexShader: `varying vec3 vN, vV, vP; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uTime,uLevel; varying vec3 vN,vV,vP; ${NOISE}
      void main(){
        if(vP.y>uLevel) discard;
        vec3 n=normalize(vN); float f=clamp(dot(n,vV),0.,1.);
        float depth=pow(f,.75);
        float drift=fbm(vec2(atan(vP.x,vP.z)*2.2, vP.y*1.2-uTime*.12));
        float edge=1.-depth;
        vec3 rim=vec3(.004,.022,.001), body=vec3(.022,.135,.003), core=vec3(.115,.43,.008); // sampled from the freshly milled oil
        float glow=smoothstep(.35,1.,depth+drift*.34-.14)*(.55+.45*smoothstep(0.,3.4,vP.y));
        vec3 c=mix(rim,body,smoothstep(0.,.42,depth)); c=mix(c,core,glow);
        // light bent through the liquid: a bright band on the far side from the softbox
        c+=vec3(.20,.50,.01)*smoothstep(.34,.6,n.x)*smoothstep(.9,.66,n.x)*.6;
        c+=vec3(1.,1.,.82)*smoothstep(-.74,-.66,n.x)*smoothstep(-.5,-.58,n.x)*(.35+.3*drift);
        c+=vec3(1.,1.,.8)*pow(max(0.,dot(reflect(-vV,n),normalize(vec3(.5,.62,.6)))),60.)*.55;
        c+=vec3(.25,.5,.03)*smoothstep(uLevel-.05,uLevel,vP.y)*.45;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const oil = new Mesh(new LatheGeometry(oilPts, 96), oilMat);
  const surface = new Mesh(new CircleGeometry(1, 64), new MeshBasicMaterial({ color: 0x7dbb1e }));
  surface.rotation.x = -Math.PI / 2;

  // soft contact shadow
  const shadow = new Mesh(new PlaneGeometry(5, 5), new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uA: { value: 0.4 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vUv; uniform float uA; void main(){ float d=length(vUv-.5)*2.; gl_FragColor=vec4(.06,.07,.04, uA*pow(max(0.,1.-d),2.2)*1.6); }',
  }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.005;

  const group = new Group(); group.add(whole, left, right, cap, oil, surface, shadow);
  const radiusAt = (h) => { let i = 1; while (i < oilPts.length - 2 && oilPts[i + 1].y < h) i++; const a = oilPts[i], b = oilPts[i + 1]; return mix(a.x, b.x, clamp((h - a.y) / (b.y - a.y || 1))); };
  return { group, whole, left, right, cap, oil, oilMat, surface, shadow, radiusAt };
}

/* ---------- olive ---------- */

function buildOlive() {
  const group = new Group();
  const geo = new SphereGeometry(1, 160, 120);
  const p = geo.attributes.position; const seeds = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    seeds[i] = 0.5 + 0.22 * Math.sin(x * 2.1 + y * 1.7) + 0.16 * Math.sin(z * 3.3 - y * 2.4 + 1) + 0.12 * Math.sin(x * 5.2 + z * 4.1);
    const tip = y < -0.86 ? (-(y + 0.86)) * 0.6 : 0;
    const waist = 1 - 0.05 * y;
    p.setXYZ(i, x * 0.8 * waist, y * 1.12 - tip, z * 0.8 * waist);
  }
  geo.computeVertexNormals();
  geo.setAttribute('aSeed', new BufferAttribute(seeds, 1));
  const uniforms = { uRipe: { value: 0 } };
  const mat = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.28 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uRipe = uniforms.uRipe;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSeed; varying float vSeed; varying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeed=aSeed; vObj=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uRipe; varying float vSeed; varying vec3 vObj; ${NOISE}`)
      .replace('#include <color_fragment>', `
        float fine = noise(vObj.xy*46.)*noise(vObj.zy*46.+7.);
        float speck = smoothstep(.62,.8,fine);
        float t = uRipe*1.9 - vSeed*.8 + (fbm(vObj.xy*3.+vObj.z*2.)-.5)*.35;
        vec3 green=vec3(.20,.39,.022), purple=vec3(.19,.035,.085), black=vec3(.022,.014,.022);
        vec3 c=mix(green*(.86+.3*fbm(vObj.yz*2.)),purple,smoothstep(.12,.55,t)); c=mix(c,black,smoothstep(.6,1.1,t));
        c+=vec3(.16,.17,.07)*speck*(1.-smoothstep(.3,.9,uRipe)*.75);
        diffuseColor.rgb=c;`);
  };
  group.add(new Mesh(geo, mat));

  const stem = new Mesh(
    new TubeGeometry(new CatmullRomCurve3([[0, 1.08, 0], [0.03, 1.35, 0], [0.12, 1.75, -0.05], [0.34, 2.25, -0.1]].map((v) => new Vector3(...v))), 24, 0.035, 8),
    new MeshStandardMaterial({ color: 0x59621f, roughness: 0.7 }),
  );
  group.add(stem);
  const leaf = (len, wid, bend) => {
    const g = new PlaneGeometry(1, 1, 12, 40); const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const v = q.getY(i) + 0.5, u = q.getX(i) * 2; const w = wid * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.8);
      q.setXYZ(i, u * w, v * len, -bend * v * v + Math.abs(u) * w * 0.35);
    }
    g.computeVertexNormals();
    return new Mesh(g, new MeshPhysicalMaterial({ color: 0x3e5a1c, roughness: 0.42, clearcoat: 0.3, side: DoubleSide }));
  };
  const a = leaf(2.3, 0.27, 0.5); a.position.set(0.12, 1.72, -0.04); a.rotation.set(0.15, 0.4, -1.15); group.add(a);
  const b = leaf(1.9, 0.23, 0.45); b.position.set(0.2, 1.95, -0.08); b.rotation.set(-0.1, -0.5, 0.95); group.add(b);
  return { group, uniforms };
}

/* ---------- oil flood (screen-space) ---------- */

function buildFlood() {
  const mat = new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uFlood: { value: 0 }, uAspect: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy*2.,.999,1.); }',
    fragmentShader: `uniform float uTime,uFlood,uAspect; varying vec2 vUv; ${NOISE}
      void main(){
        vec2 p=vec2(vUv.x*uAspect,vUv.y);
        float amp=.035*(1.-smoothstep(.8,1.,uFlood))+.004;
        float s=mix(-.12,1.16,uFlood)+sin(p.x*3.1+uTime*1.1)*amp+sin(p.x*7.3-uTime*1.7)*amp*.35;
        float d=s-vUv.y; float a=smoothstep(0.,.003,d); if(a<.001) discard;
        vec2 q=p*1.7; q+=vec2(fbm(q+uTime*.06),fbm(q.yx-uTime*.05))*1.5;
        float n=fbm(q); float c1=1.-abs(n*2.-1.); c1=pow(c1,7.);
        vec3 deep=vec3(.29,.59,.06), lit=vec3(.56,.77,.10);
        vec3 c=mix(deep,lit,smoothstep(-.1,1.05,vUv.y+n*.35-.1));
        c+=vec3(.20,.17,.02)*c1*.6;
        c+=vec3(.25,.24,.12)*smoothstep(.035,0.,d);
        gl_FragColor=vec4(c,a);
      }`,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), mat); mesh.frustumCulled = false; mesh.renderOrder = -10;
  return { mesh, mat };
}

/* ---------- olive groves ---------- */

function buildGroves(small) {
  const scene = new Scene();
  const haze = new Color(0xe9dcb4);
  scene.fog = new Fog(haze, 26, 118);
  const height = (x, z) => 2.4 * Math.sin(x * 0.055 + 0.6) * Math.cos(z * 0.05) + 1.5 * Math.sin(x * 0.11 + z * 0.075) + 0.5 * Math.sin(z * 0.21 + x * 0.05) + Math.max(0, (Math.abs(x) - 14) * 0.075);
  const ground = new PlaneGeometry(190, 170, 150, 140); ground.rotateX(-Math.PI / 2); ground.translate(0, 0, -60);
  const gp = ground.attributes.position; const col = new Float32Array(gp.count * 3); const c = new Color();
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), h = height(x, z); gp.setY(i, h);
    c.setHSL(0.098 + 0.006 * Math.sin(x * 0.3), 0.42, 0.5 + h * 0.018 + 0.02 * Math.sin(z * 1.7 + x)); col.set([c.r, c.g, c.b], i * 3);
  }
  ground.computeVertexNormals(); ground.setAttribute('color', new BufferAttribute(col, 3));
  scene.add(new Mesh(ground, new MeshLambertMaterial({ vertexColors: true })));

  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const spots = []; const step = small ? 2.5 : 2.05;
  for (let z = 10; z > -112; z -= step) for (let x = -66; x <= 66; x += step) {
    if (Math.abs(x) > 14 + Math.max(0, 8 - z) * 0.62) continue;
    spots.push([x + (rnd() - 0.5) * 0.28, z + (rnd() - 0.5) * 0.28, 0.5 + rnd() * 0.2, rnd()]);
  }
  const crownGeo = small ? new SphereGeometry(1, 10, 7) : new IcosahedronGeometry(1, 2); const v = crownGeo.attributes.position;
  for (let i = 0; i < v.count; i++) { const k = 1 + 0.13 * Math.sin(v.getX(i) * 9 + v.getY(i) * 7) * Math.cos(v.getZ(i) * 8); v.setXYZ(i, v.getX(i) * k, v.getY(i) * k * 0.82, v.getZ(i) * k); }
  const cn = crownGeo.attributes.normal; for (let i = 0; i < v.count; i++) { const k = Math.hypot(v.getX(i), v.getY(i), v.getZ(i)); cn.setXYZ(i, v.getX(i) / k, v.getY(i) / k, v.getZ(i) / k); }
  const trees = new InstancedMesh(crownGeo, new MeshLambertMaterial({ color: 0xffffff }), spots.length);
  const shades = new InstancedMesh(new CircleGeometry(1, 14).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x4f3f1c, transparent: true, opacity: 0.42, depthWrite: false }), spots.length);
  const o = new Object3D();
  spots.forEach(([x, z, r, k], i) => {
    const h = height(x, z);
    o.rotation.set(0, k * 6, 0); o.position.set(x, h + r * 0.78, z); o.scale.setScalar(r); o.updateMatrix(); trees.setMatrixAt(i, o.matrix);
    c.setHSL(0.2 + k * 0.04, 0.3 + k * 0.1, 0.17 + k * 0.08); trees.setColorAt(i, c);
    const sl = (height(x + 0.5, z) - height(x - 0.5, z)), sz = (height(x, z + 0.5) - height(x, z - 0.5));
    o.rotation.set(sz, 0, sl); o.position.set(x + r * 0.95, h + sl * r * 0.95 + 0.06, z + 0.1); o.scale.set(r * 1.7, 1, r * 0.75); o.updateMatrix(); shades.setMatrixAt(i, o.matrix);
  });
  scene.add(shades, trees);

  // the massif, as layered ridges
  const ridge = (z, base, amp, color, s) => {
    const sh = new Shape(); sh.moveTo(-150, -20);
    for (let x = -150; x <= 150; x += 1.5) {
      const peak = Math.exp(-Math.pow((x - s * 9 + 20) / 46, 2));
      const y = base + amp * peak * (0.72 + 0.28 * Math.sin(x * 0.09 + s)) + amp * 0.16 * Math.abs(Math.sin(x * 0.21 + s * 2)) + amp * 0.06 * Math.sin(x * 0.63 + s * 5) + amp * 0.03 * Math.sin(x * 1.7);
      sh.lineTo(x, y);
    }
    sh.lineTo(150, -20); const m = new Mesh(new ShapeGeometry(sh), new MeshBasicMaterial({ color, fog: false })); m.position.z = z; scene.add(m);
  };
  ridge(-150, 6, 27, 0xcfcba9, 1); ridge(-138, 4, 17, 0xb3b58c, 3.4); ridge(-128, 2, 10, 0x959c69, 5.2);

  scene.add(new HemisphereLight(0xfff6da, 0x7a6a35, 1.7));
  const sun = new DirectionalLight(0xffe2a0, 3.1); sun.position.set(-9, 7, 3); scene.add(sun);
  return scene;
}

/* ---------- the table that is a world map ---------- */

const LAID = [[-2.05, 0.35], [2.25, -0.5], [1.15, 1.6]]; const HOME = [-3.6, 37.5]; const CITIES = [[-74, 40.7], [55.3, 25.2], [121.5, 31.2]]; // New York, Dubai, Shanghai
const DEG = 0.043; const onMap = ([lon, lat]) => [(lon - HOME[0]) * DEG, -(lat - HOME[1]) * DEG * 1.18];

function buildTable() {
  const group = new Group(); const [w, d, cx, cz] = [13.2, 12.5, 0.75, 3.8];
  const sh = new Shape(); const r = 0.7, x0 = cx - w / 2, x1 = cx + w / 2, y0 = -cz - d / 2, y1 = -cz + d / 2;
  sh.moveTo(x0 + r, y0); sh.lineTo(x1 - r, y0); sh.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0); sh.lineTo(x1, y1 - r); sh.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2); sh.lineTo(x0 + r, y1); sh.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI); sh.lineTo(x0, y0 + r); sh.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);
  const cloth = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, emissive: 0x3a3a34 });
  const top = new Mesh(new ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 16 }), cloth); top.rotation.x = -Math.PI / 2; top.position.y = -0.21; group.add(top);

  const reach = { value: 0 }; // how far the map has spread from the bottle
  const dot = new CircleGeometry(0.036, 10).rotateX(-Math.PI / 2); const far = new Float32Array(land.length);
  const dots = new InstancedMesh(dot, new ShaderMaterial({
    uniforms: { uReach: reach },
    vertexShader: 'attribute float aFar; uniform float uReach; void main(){ float s=smoothstep(aFar,aFar+.9,uReach); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position*s,1.); }',
    fragmentShader: 'void main(){ gl_FragColor=vec4(.45,.41,.22,1.); }',
  }), land.length);
  const o = new Object3D(); land.forEach((p, i) => { const [x, z] = onMap(p); o.position.set(x, 0.012, z); o.updateMatrix(); dots.setMatrixAt(i, o.matrix); far[i] = Math.hypot(x, z); });
  dot.setAttribute('aFar', new InstancedBufferAttribute(far, 1)); dots.frustumCulled = false; group.add(dots);

  const dish = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, clearcoat: 0.6, side: DoubleSide }); const oil = new MeshPhysicalMaterial({ color: 0x5f9f12, roughness: 0.08, clearcoat: 1 });
  const plateGeo = new LatheGeometry([[0, 0.02], [0.26, 0.02], [0.4, 0.075], [0.41, 0.06], [0.27, 0], [0, 0]].map(([a, b]) => new Vector2(a, b)), 48);
  const stops = CITIES.map((c) => {
    const [x, z] = onMap(c); const g = new Group(); g.position.set(x, 0.015, z);
    const pool = new Mesh(new CircleGeometry(0.25, 40).rotateX(-Math.PI / 2), oil); pool.position.y = 0.035; g.add(new Mesh(plateGeo, dish), pool); group.add(g);
    const len = Math.hypot(x, z); const curve = new QuadraticBezierCurve3(new Vector3(0, 0.35, 0), new Vector3(x * 0.5, 0.5 + len * 0.42, z * 0.5), new Vector3(x, 0.05, z));
    const run = { value: 0 };
    const thread = new Mesh(new TubeGeometry(curve, 70, 0.024, 8), new ShaderMaterial({ uniforms: { uRun: run }, vertexShader: 'varying float vT; void main(){ vT=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uRun; varying float vT; void main(){ if(vT>uRun) discard; gl_FragColor=vec4(.30,.56,.06,1.); }' }));
    thread.frustumCulled = false; group.add(thread);
    return { g, at: [x, z], run };
  });
  // the three plates laid round the bottle are the ones that travel to the cities
  const setMap = (p, away) => {
    reach.value = p * 9; group.children[1].visible = p > 0.001;
    stops.forEach((s, i) => { const [ax, az] = LAID[i], [bx, bz] = s.at; s.g.position.set(mix(ax, bx, away), 0.015 + Math.sin(away * Math.PI) * 0.5, mix(az, bz, away)); s.g.scale.setScalar(mix(2.3, 1, away)); s.run.value = span(p, 0.25 + i * 0.14, 0.62 + i * 0.14); });
  };
  return { group, setMap };
}

/* ---------- studio light ---------- */

function studio(renderer) {
  const s = new Scene(); s.background = new Color(0x5c5e56);
  const panel = (x, y, z, w, h, i, color = 0xffffff) => {
    const m = new Mesh(new BoxGeometry(w, h, 0.1), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(i) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(-7, 2, 4, 4, 10, 6.5); panel(7, 3, 2, 2, 9, 4); panel(0, 8, 2, 9, 5, 4.2); panel(2, 1, 9, 5, 5, 0.9); panel(9, 0, -5, 3, 12, 0.05); panel(-9, 0, -5, 3, 12, 0.05); panel(0, -8, 0, 14, 14, 0.7, 0xeae8d8);
  const pm = new PMREMGenerator(renderer); const t = pm.fromScene(s, 0.03).texture; pm.dispose(); return t;
}

/* ---------- stage ---------- */

export function createStage(canvas) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0); renderer.autoClear = false; renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;

  const A = new Scene(); A.environment = studio(renderer);
  const camA = new PerspectiveCamera(28, 1, 0.1, 60);
  const key = new DirectionalLight(0xffffff, 0.7); key.position.set(-3, 5, 6); A.add(key);
  const bottle = buildBottle(); const olive = buildOlive(); const flood = buildFlood();
  A.add(bottle.group, olive.group, flood.mesh);

  let B = null, table = null; const camB = new PerspectiveCamera(38, 1, 0.1, 260);

  const sections = Object.fromEntries([...document.querySelectorAll('[data-stage]')].map((el) => [el.dataset.stage, el]));
  let W = 0, H = 0, ripe = 0, ripeNow = 0;
  const side = document.documentElement.dir === 'rtl' ? -1 : 1; // right-to-left pages mirror the composition
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; } }, { passive: true });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === W && h === H)) return;
    W = w; H = h; renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 1.75)); renderer.setSize(w, h, false);
    camA.aspect = camB.aspect = w / h; camA.updateProjectionMatrix(); camB.updateProjectionMatrix(); flood.mat.uniforms.uAspect.value = w / h;
  }
  // 0 when the section top meets the viewport top, 1 when its bottom meets the viewport bottom
  const progress = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - H)); };
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < H; };

  // From the grove to the table to the world: the camera tilts up out of the grove, a table rises
  // under the bottle, and the cloth turns out to be a map with oil running to three cities.
  function journey(t, portrait) {
    B ??= buildGroves(small); if (!table) { table = buildTable(); A.add(table.group); }
    const p = progress(sections.journey); const lead = clamp((H - sections.journey.getBoundingClientRect().top) / H);
    const up = span(p, 0.21, 0.42), rise = span(p, 0.2, 0.36), world = span(p, 0.55, 0.72); const fit = Math.min(1, W / H / 1.55);
    renderer.clear();
    if (up < 0.999) {
      camB.position.set(mix(-3.2, 1.4, p / 0.46) + pointer.sx * 0.8, mix(10.8, 8.4, p / 0.46), mix(15, 1, p / 0.46)); camB.lookAt(mix(1, 0, p), mix(4.2, 5.2, p) + up * 78, -60);
      renderer.toneMappingExposure = 1.0; renderer.render(B, camB); renderer.clearDepth();
    }
    const g = bottle.group; g.visible = true; olive.group.visible = flood.mesh.visible = bottle.oil.visible = bottle.surface.visible = false;
    bottle.whole.visible = true; bottle.left.visible = bottle.right.visible = false; bottle.cap.position.y = 0; bottle.cap.rotation.y = 0;
    const s = portrait ? mix(mix(0.62, 0.56, rise), 0.27, world) : mix(mix(0.92, 0.78, rise), 0.46 * fit, world);
    const x = portrait ? mix(0, -0.36, world) : mix(1.5 * side * fit, -0.6 * fit, world), y = portrait ? mix(mix(-2.75, -2.3, rise), -1.15, world) : mix(mix(-2.75, -2.2, rise), -1.25, world);
    const pitch = mix(mix(0.05, 0.2, rise), portrait ? 0.95 : 0.66, world);
    // a new bottle arrives from below as the grove scrolls in
    g.scale.setScalar(s); g.position.set(x, y - (1 - span(lead, 0.35, 1)) * 5, 0);
    g.rotation.set(pitch + pointer.sy * 0.04, mix(-0.9, -0.12, span(p, 0, 0.3)) + pointer.sx * 0.35, 0);
    bottle.shadow.material.uniforms.uA.value = 0.42;
    const T = table.group; T.visible = rise > 0.001; T.scale.setScalar(portrait ? mix(0.5, 0.275, world) : mix(0.8, 0.74 * fit, world));
    T.position.set(x, y - 0.012 - (1 - rise) * 5, 0); T.rotation.set(pitch + pointer.sy * 0.04, 0, 0); table.setMap(clamp((p - 0.6) / 0.36), world);
    A.environmentIntensity = 0.86; key.intensity = 0.7;
    camA.position.set(0, 0, 13); camA.lookAt(0, 0, 0); renderer.toneMappingExposure = 1.02; renderer.render(A, camA);
  }

  function frame(time) {
    resize();
    const portrait = W / H < 0.85;
    const t = time / 1000;
    pointer.sx += (pointer.x - pointer.sx) * 0.06; pointer.sy += (pointer.y - pointer.sy) * 0.06; ripeNow += (ripe - ripeNow) * 0.09;

    if (sections.journey && visible(sections.journey)) { journey(t, portrait); return; }
    if (table) table.group.visible = false;

    const closing = sections.closing && visible(sections.closing);
    const inside = closing ? 0 : progress(sections.inside);
    const early = closing ? 0 : clamp((H - sections.early.getBoundingClientRect().top) / H);
    const heroOut = closing ? 0 : clamp(-sections.hero.getBoundingClientRect().top / H);

    // the shell parts, the cap lifts, the oil runs out and fills the screen
    const open = span(inside, 0.1, 0.42), pour = span(inside, 0.56, 0.94);
    const g = bottle.group;
    bottle.whole.visible = open < 0.001; bottle.left.visible = bottle.right.visible = !bottle.whole.visible;
    const sink = -span(pour, 0, 0.75) * 6;
    bottle.left.position.set(-open * 1.55, sink, 0); bottle.right.position.set(open * 1.55, sink, 0);
    bottle.left.rotation.y = -open * 0.5; bottle.right.rotation.y = open * 0.5;
    bottle.left.rotation.z = open * 0.06; bottle.right.rotation.z = -open * 0.06;
    bottle.cap.position.y = open * 0.75 + pour * 5; bottle.cap.rotation.y = open * 2.4;
    const level = mix(3.98, 0.02, pour);
    bottle.oilMat.uniforms.uLevel.value = level; bottle.oilMat.uniforms.uTime.value = t;
    const showOil = open > 0.001 && pour < 0.985;
    bottle.oil.visible = showOil; bottle.surface.visible = showOil && pour > 0.002;
    bottle.surface.position.y = Math.max(0.08, level); bottle.surface.scale.setScalar(bottle.radiusAt(level) * 0.995);
    bottle.shadow.material.uniforms.uA.value = closing ? 0.0 : 0.42 * (1 - open);
    g.visible = pour < 0.985;

    if (closing) {
      const r = sections.closing.getBoundingClientRect(); const p = clamp((H - r.top) / (H + r.height * 0.4));
      const s = portrait ? 0.62 : 1.12;
      g.scale.setScalar(s); g.position.set(portrait ? 0 : 1.95 * side, portrait ? -0.1 - 0 + (r.top / H) * -6.5 : -2.95, 0);
      g.rotation.set(0.03, mix(-1.5, -0.24, span(p, 0.1, 0.85)) + pointer.sx * 0.5, portrait ? 0 : -0.07);
      A.environmentIntensity = 0.5; key.intensity = 0.25;
    } else {
      const s = portrait ? mix(0.66, 0.78, span(heroOut, 0.1, 0.9)) : mix(1.02, 1.0, open);
      g.scale.setScalar(s);
      g.position.set(portrait ? 0 : -open * 1.75 * side, (portrait ? mix(-0.95, mix(-2.45, -1.75, open), span(heroOut, 0.1, 0.9)) : -2.72) + Math.sin(t * 0.9) * 0.025, 0);
      g.rotation.set(0.03 + pointer.sy * 0.05, mix(-0.32, 0, span(heroOut, 0, 0.9)) + pointer.sx * 0.45 * (1 - open), mix(0.05, 0, span(heroOut, 0, 0.8)));
      A.environmentIntensity = 0.86; key.intensity = 0.7;
    }

    flood.mat.uniforms.uFlood.value = closing ? 0 : pour; flood.mat.uniforms.uTime.value = t; flood.mesh.visible = !closing && pour > 0.001 && !canvas.dataset.cutout;
    flood.mat.depthTest = pour >= 1; // rising oil covers the bottle; once full it sits behind the olive

    const eIn = span(early, 0.25, 1);
    olive.group.visible = !closing && eIn > 0.001;
    if (olive.group.visible) {
      const ep = progress(sections.early); const s = portrait ? 0.82 : 1.42;
      olive.uniforms.uRipe.value = ripeNow; olive.group.scale.setScalar(s);
      olive.group.position.set(portrait ? 0.1 : 1.95 * side, (portrait ? 1.0 : -0.35) + (1 - eIn) * 6 - Math.max(0, -sections.early.getBoundingClientRect().bottom + H) / H * -6.5 + Math.sin(t * 0.8) * 0.05, 0);
      olive.group.rotation.set(0.12 + pointer.sy * 0.3, t * 0.12 + ep * 1.4 + pointer.sx, -0.24);
    }
    camA.position.set(0, 0, 13); camA.lookAt(0, 0, 0);
    renderer.toneMappingExposure = 1.02; renderer.clear(); renderer.render(A, camA);
  }

  let live = false, raf = 0;
  const loop = (time) => { raf = 0; if (!live || document.hidden) return; frame(time); raf = requestAnimationFrame(loop); };
  const wake = () => { if (live && !raf && !document.hidden) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver(() => { live = Object.values(sections).some(visible); canvas.classList.toggle('is-idle', !live); wake(); }, { threshold: [0, 0.01] });
  Object.values(sections).forEach((el) => io.observe(el));
  document.addEventListener('visibilitychange', wake); addEventListener('scroll', () => { const v = Object.values(sections).some(visible); if (v !== live) { live = v; canvas.classList.toggle('is-idle', !v); } wake(); }, { passive: true });
  H = canvas.clientHeight; live = true; frame(performance.now()); wake();
  return { setRipeness(v) { ripe = v; } };
}
