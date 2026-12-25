// Cake o'clock - 3D birthday cake scene.
// Only dependency: three (npm i three). All shapes and textures are generated in code.
//
//   const cake = createCakeScene(containerElement, { glaze: 'crema', deco: 'fresas', sponge: 'chocolate' });
//   cake.cut()      blows out the next candle and removes its slice (3 cuts, the 4th slice stays)
//   cake.open()     opens the gift once the three slices are gone: the view zooms into the box and the card comes up
//   cake.look(bool) false goes back to the cake, true returns to the card
//   cake.set({ to, message, from })     text of the card written by the sender
//   cake.set({ extraTitle, extraText }) optional second card (game or fun fact), empty = no second card
//   cake.show(1)    slides the first card away and brings up the second, show(0) goes back
//   cake.offer()    serves the slice that is left, to invite the person to make a cake for someone else
//   cake.regrow()   the slice becomes a whole new cake, ready to decorate
//   cake.set({ glaze, deco, sponge })   applies the sender's choices
//   cake.rotate(radians), cake.setPaused(true|false), cake.reset(), cake.dispose()
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const GLAZES = {
  crema: { top: '#ffedcf', body: '#d3a072' },
  naranja: { top: '#d9763a', body: '#fff0d6' },
  pistacho: { top: '#a9bd80', body: '#fff0d6' },
  fresa: { top: '#ee9f98', body: '#fff0d6' },
};
// Slightly deeper versions, for page backgrounds as light as the cake itself
const GLAZES_DEEP = {
  crema: { top: '#f6dab0', body: '#c08653' },
  naranja: { top: '#cd6630', body: '#f4ddb9' },
  pistacho: { top: '#99b06c', body: '#f4ddb9' },
  fresa: { top: '#e58884', body: '#f4ddb9' }
};
export const SPONGES = { chocolate: '#5a2e18', vainilla: '#eec46f', velvet: '#9c2a27' };
export const DECOS = ['perlas', 'fresas', 'flores'];

const PI = Math.PI, R = 1.6, H = 1.12, T = 0.045, BEVEL = 0.1, CUTS = 3;
const clockPoint = (r, a, y = 0) => new THREE.Vector3(r * Math.sin(a), y, -r * Math.cos(a));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const rand = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Surface made of angular columns of points; used for the glaze and the piped cream.
function gridGeometry(cols, rows, point) {
  const pos = [], idx = [];
  for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) pos.push(...point(i / cols, j / rows));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = i * (rows + 1) + j, b = a + rows + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const DRIPS = 17;
function dripLength(a) {
  const u = ((a / (2 * PI)) * DRIPS + DRIPS * 4) % DRIPS, i = Math.floor(u), f = u - i;
  const w = 0.25 + 0.1 * rand(i + 21), c = 0.5 + 0.12 * (rand(i + 50) - 0.5);
  return 0.13 + (0.07 + 0.46 * rand(i + 3)) * Math.exp(-Math.pow(Math.abs(f - c) / w, 3.2));
}
function glazeGeometry(m) {
  const rows = 34, top = 6, corner = 14;
  return gridGeometry(110, rows, (u, v) => {
    const a = PI / 4 - u * PI / 2, j = Math.round(v * rows);
    let r, y;
    if (j <= top) { r = (R - BEVEL) * (j / top); y = H + T; }
    else if (j <= corner) { const k = (j - top) / (corner - top) * PI / 2; r = R - BEVEL + (BEVEL + T) * Math.sin(k); y = H - BEVEL + (BEVEL + T) * Math.cos(k); }
    else { const k = (j - corner) / (rows - corner); r = R + T * (1 + 0.55 * Math.exp(-Math.pow((k - 0.82) / 0.16, 2))) * Math.sqrt(Math.max(0, 1 - Math.pow(k, 10))) - (k === 1 ? 0.01 : 0); y = H - BEVEL - dripLength(a + m) * k; }
    return clockPoint(r, a, y).toArray();
  });
}
function creamGeometry(r, h) { // piped star-nozzle rosette
  return gridGeometry(48, 18, (u, v) => {
    const th = -u * 2 * PI, k = Math.pow(1 - v, 0.75) * (1 + 0.12 * Math.sin(v * 9));
    const rr = r * k * (1 + 0.13 * Math.cos(6 * (th + v * 1.9)));
    return [rr * Math.cos(th), h * v, rr * Math.sin(th)];
  });
}
function colored(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (g.index === null) g.setIndex([...Array(n).keys()]);
  g.deleteAttribute('uv');
  return g;
}
function strawberryGeometry() {
  const parts = [], shape = (y) => Math.sqrt(Math.max(0, 1 - y * y)) * (1 - 0.32 * y);
  const pts = Array.from({ length: 21 }, (_, i) => { const y = Math.cos(PI * (1 - i / 20)); return new THREE.Vector2(0.135 * shape(y), 0.17 * y); });
  parts.push(colored(new THREE.LatheGeometry(pts, 28), '#c3201d'));
  for (let i = 0; i < 34; i++) {
    const y = -0.65 + 1.4 * ((i + 0.5) / 34), a = i * 2.4, r = 0.136 * shape(y);
    const s = new THREE.SphereGeometry(0.009, 6, 5); s.scale(1, 1.7, 1); s.translate(r * Math.cos(a), 0.17 * y, r * Math.sin(a));
    parts.push(colored(s, '#f4c65a'));
  }
  const g = mergeGeometries(parts);
  g.translate(0, 0.17, 0);
  return g;
}
function flowerGeometry() {
  const parts = [];
  for (let i = 0; i < 6; i++) { const p = new THREE.SphereGeometry(0.075, 16, 10); p.scale(1, 0.32, 0.72); p.rotateZ(0.35); p.translate(0.095, 0.05, 0); p.rotateY(i * PI / 3); parts.push(colored(p, i % 2 ? '#fffaf0' : '#ffe3d2')); }
  const c = new THREE.SphereGeometry(0.052, 16, 12); c.scale(1, 0.75, 1); c.translate(0, 0.06, 0); parts.push(colored(c, '#e0912c'));
  return mergeGeometries(parts);
}
// Vertical face seen after a cut. a = local clock angle, side = +1 / -1 for the outward direction.
function cutFaceGeometry(a, side) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(R, 0); s.lineTo(R, H - BEVEL); s.absarc(R - BEVEL, H - BEVEL, BEVEL + T * 0.6, 0, PI / 2, false); s.lineTo(0, H + T * 0.6); s.closePath();
  const g = new THREE.ShapeGeometry(s, 10), p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const r = p.getX(i), y = p.getY(i), v = clockPoint(r, a, y); uv.setXY(i, r / (R + T), y / (H + T)); p.setXYZ(i, v.x, v.y, v.z); n.setXYZ(i, side * Math.cos(a), 0, side * Math.sin(a)); }
  const ix = g.index.array, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  A.fromBufferAttribute(p, ix[0]); B.fromBufferAttribute(p, ix[1]).sub(A); C.fromBufferAttribute(p, ix[2]).sub(A);
  if (B.cross(C).dot(new THREE.Vector3(side * Math.cos(a), 0, side * Math.sin(a))) < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
  return g;
}
function cutFaceTexture(sponge, glaze) {
  return canvasTexture(1024, 720, (c, w, h) => {
    c.fillStyle = sponge; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { c.fillStyle = rand(i * 3) > 0.5 ? 'rgba(255,240,215,.13)' : 'rgba(30,8,0,.2)'; c.beginPath(); c.ellipse(rand(i) * w, rand(i + 9000) * h, 1 + rand(i + 5) * 5, 1 + rand(i + 7) * 3, rand(i) * 3, 0, 7); c.fill(); }
    c.fillStyle = '#fff3dc';
    [0.3, 0.55, 0.8].forEach((y, k) => { c.beginPath(); c.moveTo(0, h * y); for (let x = 0; x <= w; x += 16) c.lineTo(x, h * y - 13 + 4 * Math.sin(x / 37 + k * 2)); for (let x = w; x >= 0; x -= 16) c.lineTo(x, h * y + 13 + 4 * Math.sin(x / 29 + k)); c.fill(); });
    c.fillStyle = glaze.body; c.fillRect(w - 42, 0, 42, h);
    c.fillStyle = glaze.top; c.fillRect(0, 0, w, 44);
  });
}
function radialTexture(stops) {
  return canvasTexture(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach((s) => g.addColorStop(s[0], s[1])); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
}

// Draws the sender's card. The message shrinks to fit, up to about 500 characters.
function cardTexture({ title, message, from, frame = '#c67139' }) {
  return canvasTexture(1160, 1440, (c, w, h) => {
    const head = 'Caprasimo, Georgia, serif', text = 'Figtree, system-ui, sans-serif';
    c.fillStyle = '#fffaf1'; c.beginPath(); c.roundRect(0, 0, w, h, 54); c.fill();
    c.strokeStyle = frame; c.lineWidth = 7; c.beginPath(); c.roundRect(36, 36, w - 72, h - 72, 34); c.stroke();
    c.fillStyle = '#e8b04a'; [[36, 36], [w - 36, 36], [36, h - 36], [w - 36, h - 36]].forEach((p) => { c.beginPath(); c.arc(p[0], p[1], 17, 0, 7); c.fill(); });
    c.textBaseline = 'alphabetic'; c.fillStyle = '#8c491a';
    let size = 104; do { size -= 4; c.font = `400 ${size}px ${head}`; } while (c.measureText(title).width > w - 200 && size > 40);
    c.fillText(title, 100, 190);
    const wrap = (px) => { c.font = `500 ${px}px ${text}`; const lines = []; String(message || '').split('\n').forEach((para) => { let line = ''; para.split(/\s+/).forEach((word) => {
      while (c.measureText(word).width > w - 200) { let k = word.length; while (k > 1 && c.measureText(word.slice(0, k)).width > w - 200) k--; if (line) { lines.push(line); line = ''; } lines.push(word.slice(0, k)); word = word.slice(k); }
      const next = line ? `${line} ${word}` : word; if (c.measureText(next).width > w - 200 && line) { lines.push(line); line = word; } else line = next; }); lines.push(line); }); return lines; };
    const room = h - 270 - 210; let px = 78, lines = wrap(px); while (lines.length * px * 1.4 > room && px > 30) { px -= 2; lines = wrap(px); }
    c.fillStyle = '#2a1a10'; lines.forEach((l, k) => c.fillText(l, 100, 270 + px + k * px * 1.4));
    c.font = `600 50px ${text}`; c.fillStyle = '#8c491a'; if (from) c.fillText(from, 100, h - 110, w - 200);
  });
}

// What the sender can choose, in the order of the page: [value, label]
export const CHOICES = {
  sponge: [['chocolate', 'Chocolate'], ['vainilla', 'Vainilla'], ['velvet', 'Red velvet']],
  glaze: [['crema', 'Crema'], ['naranja', 'Naranja'], ['pistacho', 'Pistacho'], ['fresa', 'Fresa']],
  deco: [['perlas', 'Perlas'], ['fresas', 'Fresas'], ['flores', 'Flores']]
};

// Look options, fixed at creation. The defaults are the final look, made for a peach page (#f6cfb4):
//   table: true        adds the round table under the cake stand (default: no table)
//   confetti: 'always' keeps the confetti falling (default 'party': only when the gift appears and opens)
//   deep: false        lighter glaze and sides (default true: slightly darker, so the cake stands out on peach)
//   balloons: false    no balloons
//   balloonColor       colour of the first balloon (default: terracotta)
export function createCakeScene(container, options = {}) {
  const { table: withTable = false, confetti = 'party', balloons: withBalloons = true, deep = true, balloonColor = '#c67139' } = options;
  const state = { glaze: 'crema', deco: 'fresas', sponge: 'chocolate', n: 0, opened: false, to: '', message: '', from: '', extraTitle: '', extraText: '', ...options };
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false, visible = true, raf = 0, last = 0, time = 0, disposed = false;
  const still = () => mq.matches || paused;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%', touchAction: 'pan-y', cursor: 'grab' });
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.62;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

  const sun = new THREE.DirectionalLight('#fff1dc', 2.0);
  sun.position.set(-4, 7.5, 4.5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 4.6, bottom: -3.6, near: 1, far: 18 });
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#ffd0a6', 0.8); rim.position.set(5, 3, -5); scene.add(rim);

  const ceramic = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.16, ...extra });
  const M = {
    top: ceramic('#fff', { roughness: 0.38, clearcoat: 0.65, clearcoatRoughness: 0.25, side: THREE.DoubleSide }),
    body: new THREE.MeshStandardMaterial({ roughness: 0.62 }),
    cream: new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, side: THREE.DoubleSide }),
    pearl: ceramic('#fff6e6', { roughness: 0.18, sheen: 1, sheenColor: new THREE.Color('#ffd9c2') }),
    berry: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    flower: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    stand: ceramic('#6f8252'), gold: new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 0.9, roughness: 0.28 }),
    dark: ceramic('#2a211c', { roughness: 0.25 }), box: ceramic('#97302b', { roughness: 0.45, clearcoat: 0.4 }), ribbon: ceramic('#fff0d6', { roughness: 0.35 }),
    face: new THREE.MeshStandardMaterial({ roughness: 0.85 }), wick: new THREE.MeshStandardMaterial({ color: '#241a15', roughness: 1 }),
    wax: new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.6, map: canvasTexture(128, 256, (c, w, h) => { c.fillStyle = '#fffaf1'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0322b'; for (let y = -h; y < h * 2; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + 64); c.lineTo(w, y + 94); c.lineTo(0, y + 30); c.fill(); } }) }),
  };
  const mesh = (g, m, parent, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; };
  const lathe = (pts, seg = 96) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);

  // --- table, stand -------------------------------------------------------
  const turn = new THREE.Group(); scene.add(turn);
  const tableTop = -0.98;
  const dots = canvasTexture(1024, 1024, (c, w) => { c.fillStyle = '#b4683a'; c.fillRect(0, 0, w, w); c.fillStyle = '#e2a074'; for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) { c.beginPath(); c.arc((i + (j % 2) / 2 + 0.25) * w / 26, (j + 0.5) * w / 26, 5.4, 0, 7); c.fill(); } });
  const table = mesh(new THREE.CylinderGeometry(2.95, 2.95, 0.34, 128), [ceramic('#a4552a', { roughness: 0.5 }), new THREE.MeshStandardMaterial({ map: dots, roughness: 0.6 }), M.dark], turn);
  table.position.y = tableTop - 0.17; table.visible = withTable;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.16, color: '#5b3216' }));
  floor.rotation.x = -PI / 2; floor.position.y = withTable ? tableTop - 0.36 : tableTop; floor.material.opacity = withTable ? 0.16 : 0.3; floor.receiveShadow = true; scene.add(floor);
  mesh(lathe([[0, -0.98], [1.02, -0.98], [1.06, -0.93], [0.98, -0.87], [0.5, -0.78], [0.24, -0.62], [0.2, -0.46], [0.3, -0.27], [0.7, -0.19], [1.9, -0.15], [2.18, -0.06], [2.28, 0.03], [2.3, 0.08], [2.26, 0.1], [2.14, 0.03], [1.95, -0.01], [0, -0.01]]), M.stand, turn);
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.052, 16, 12), M.ribbon, 56);
  for (let i = 0; i < 56; i++) beads.setMatrixAt(i, new THREE.Matrix4().setPosition(clockPoint(2.29, i * PI / 28, 0.07)));
  beads.castShadow = true; turn.add(beads);

  // --- balloons -----------------------------------------------------------
  const balloons = [[-2.55, 2.95, -2.3, balloonColor, 1], [-3.3, 2.05, -1.7, '#7a8a5e', 0.8], [2.85, 2.6, -2.2, '#ee9f98', 0.92], [3.5, 1.8, -1.6, '#e8b04a', 0.78], [1.7, 2.68, -3, '#8c491a', 0.8]].map((b, i) => {
    const g = new THREE.Group(); g.position.set(b[0], tableTop - 0.3, b[2]); g.visible = withBalloons; scene.add(g);
    const geo = new THREE.SphereGeometry(0.58 * b[4], 40, 32), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k); if (y < 0) { const s = 1 - 0.28 * Math.pow(-y / (0.58 * b[4]), 2); p.setX(k, p.getX(k) * s); p.setZ(k, p.getZ(k) * s); p.setY(k, y * 1.22); } }
    geo.computeVertexNormals();
    const top = b[1] - tableTop, ball = mesh(geo, ceramic(b[3], { roughness: 0.2, clearcoat: 1 }), g, false); ball.position.y = top;
    const knot = mesh(new THREE.ConeGeometry(0.07 * b[4], 0.09, 16), ball.material, g, false); knot.position.y = top - 0.74 * b[4];
    const curve = new THREE.CatmullRomCurve3([0, 0.35, 0.7, 1].map((t, j) => new THREE.Vector3(j === 1 ? 0.07 : j === 2 ? -0.06 : 0, t * (top - 0.75 * b[4]), 0)));
    mesh(new THREE.TubeGeometry(curve, 30, 0.009, 6), M.ribbon, g, false);
    return { g, i, x: b[0] };
  });

  // --- gift hidden in the cake ---------------------------------------------
  const gift = new THREE.Group(); gift.position.set(0, 0, 0.56); turn.add(gift);
  const lining = new THREE.MeshStandardMaterial({ color: '#f2b3a6', roughness: 0.8 });
  const slab = (w, h, d, x, y, z, m = M.box) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m, gift); o.position.set(x, y, z); return o; };
  slab(0.98, 0.04, 0.82, 0, 0.02, 0);
  [-1, 1].forEach((k) => {
    slab(0.04, 0.62, 0.82, k * 0.47, 0.31, 0); slab(0.9, 0.62, 0.04, 0, 0.31, k * 0.39);
    slab(0.006, 0.57, 0.74, k * 0.447, 0.325, 0, lining); slab(0.9, 0.57, 0.006, 0, 0.325, k * 0.367, lining);
    slab(0.16, 0.624, 0.012, 0, 0.312, k * 0.414, M.ribbon); slab(0.012, 0.624, 0.16, k * 0.494, 0.312, 0, M.ribbon);
  });
  slab(0.9, 0.006, 0.74, 0, 0.045, 0, lining);
  { // shredded paper at the bottom of the box
    const n = 150, strip = new THREE.PlaneGeometry(0.2, 0.024, 8, 1), p = strip.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, 0.03 * Math.sin(p.getX(k) * 34)); strip.computeVertexNormals();
    const shred = new THREE.InstancedMesh(strip, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), n), d = new THREE.Object3D(), tones = ['#fff4de', '#f3c15b', '#ee9f98', '#a9bd80'].map((c) => new THREE.Color(c));
    for (let k = 0; k < n; k++) { d.position.set((rand(k + 11) - 0.5) * 0.72, 0.07 + 0.1 * rand(k + 77), (rand(k + 33) - 0.5) * 0.56); d.rotation.set(-PI / 2 + (rand(k) - 0.5) * 1.1, (rand(k + 5) - 0.5) * 0.9, rand(k + 9) * 6.3); d.updateMatrix(); shred.setMatrixAt(k, d.matrix); shred.setColorAt(k, tones[k % 4]); }
    shred.receiveShadow = true; gift.add(shred);
  }
  // the card written by the sender
  const CARD_W = 0.58, CARD_H = 0.72, TILT = 0.3;
  const cards = [0, 1].map((i) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true })); o.renderOrder = 5 - i; gift.add(o); return o; });
  const lid = new THREE.Group(); lid.position.y = 0.62; gift.add(lid);
  mesh(new RoundedBoxGeometry(1.06, 0.17, 0.9, 4, 0.03), M.box, lid).position.y = 0.06;
  mesh(new THREE.BoxGeometry(0.165, 0.18, 0.915), M.ribbon, lid).position.y = 0.06;
  mesh(new THREE.BoxGeometry(1.075, 0.18, 0.165), M.ribbon, lid).position.y = 0.06;
  [-1, 1].forEach((s) => { const t = mesh(new THREE.TorusGeometry(0.115, 0.036, 14, 36), M.ribbon, lid); t.scale.set(1.25, 0.85, 1.5); t.position.set(s * 0.14, 0.23, 0); t.rotation.set(0, s * 0.35, s * 0.35); });
  mesh(new THREE.SphereGeometry(0.06, 18, 14), M.ribbon, lid).position.y = 0.18;

  // --- clock hand -----------------------------------------------------------
  const hand = new THREE.Group(); hand.position.y = H + T + 0.035; turn.add(hand);
  { const s = new THREE.Shape(); s.moveTo(-0.045, -0.2); s.lineTo(-0.085, 0.42); s.lineTo(0, 0.8); s.lineTo(0.085, 0.42); s.lineTo(0.045, -0.2); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }); g.rotateX(-PI / 2); mesh(g, M.dark, hand); }
  mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.07, 36), M.gold, hand).position.y = 0.02;

  // --- slices ----------------------------------------------------------------
  const glowTex = radialTexture([[0, 'rgba(255,214,130,.95)'], [0.25, 'rgba(255,170,70,.42)'], [1, 'rgba(255,140,40,0)']]);
  const smokeTex = radialTexture([[0, 'rgba(120,104,92,.5)'], [0.5, 'rgba(120,104,92,.2)'], [1, 'rgba(120,104,92,0)']]);
  const flamePts = Array.from({ length: 18 }, (_, i) => { const t = i / 17; return [0.062 * Math.pow(Math.sin(PI * Math.pow(t, 0.62)), 1.1), t * 0.27]; });
  const G = { body: lathe([[R - 0.05, 0], [R, 0.05], ...Array.from({ length: 9 }, (_, i) => [R - BEVEL + BEVEL * Math.cos(i * PI / 16), H - BEVEL + BEVEL * Math.sin(i * PI / 16)])], 4), cream: creamGeometry(0.155, 0.2), small: creamGeometry(0.095, 0.12), pearl: new THREE.SphereGeometry(0.082, 22, 16), berry: strawberryGeometry(), flower: flowerGeometry(),
    candle: new THREE.CylinderGeometry(0.052, 0.052, 0.56, 24), wick: new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), flame: lathe(flamePts, 20), faceA: cutFaceGeometry(PI / 4, 1), faceB: cutFaceGeometry(-PI / 4, -1) };
  G.body.dispose();
  G.body = new THREE.LatheGeometry([[R - 0.05, 0], [R, 0.05], ...Array.from({ length: 9 }, (_, i) => [R - BEVEL + BEVEL * Math.cos(i * PI / 16), H - BEVEL + BEVEL * Math.sin(i * PI / 16)])].map((p) => new THREE.Vector2(...p)), 48, 0.75 * PI, PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ffb52e', toneMapped: false }), coreMat = new THREE.MeshBasicMaterial({ color: '#fff6cf', toneMapped: false });

  const slices = [0, 1, 2, 3].map((i) => {
    const m = PI / 2 * ((i + 1) % 4), pivot = new THREE.Group(), move = new THREE.Group();
    pivot.rotation.y = -m; pivot.add(move); turn.add(pivot);
    mesh(G.body, M.body, move); mesh(glazeGeometry(m), M.top, move); mesh(G.faceA, M.face, move); mesh(G.faceB, M.face, move);
    for (let k = 0; k < 10; k++) mesh(G.pearl, M.cream, move).position.copy(clockPoint(R + 0.05, (k + 0.5) * PI / 20 - PI / 4, 0.075));
    const deg = PI / 180, y = H + T - 0.01, r = 1.27;
    [-15, 15].forEach((d) => mesh(G.small, M.cream, move).position.copy(clockPoint(r + 0.03, d * deg, y)));
    [-31, 0, 31].forEach((d) => mesh(G.cream, M.cream, move).position.copy(clockPoint(r, d * deg, y)));
    const decos = {};
    DECOS.forEach((name) => { const g = new THREE.Group(); move.add(g); decos[name] = g;
      [-31, 31].forEach((d) => { const p = clockPoint(r, d * deg, y);
        if (name === 'perlas') { [[0, 0.2, 0, 1.15], [0.085, 0.1, 0.06, 0.7], [-0.08, 0.1, 0.07, 0.62], [0.01, 0.09, -0.1, 0.66]].forEach((q) => { const o = mesh(G.pearl, M.pearl, g); o.position.set(p.x + q[0], p.y + q[1], p.z + q[2]); o.scale.setScalar(q[3]); }); }
        if (name === 'fresas') { const o = mesh(G.berry, M.berry, g); o.position.set(p.x, p.y + 0.09, p.z); o.rotation.set(0.18, d, 0.12); }
        if (name === 'flores') { const o = mesh(G.flower, M.flower, g); o.position.set(p.x, p.y + 0.15, p.z); o.scale.setScalar(1.25); o.rotation.set(0.1, d, 0); } }); });
    const candle = new THREE.Group(); candle.position.copy(clockPoint(r, 0, y + 0.09)); move.add(candle);
    mesh(G.candle, M.wax, candle).position.y = 0.28;
    mesh(G.wick, M.wick, candle, false).position.y = 0.59;
    const flame = new THREE.Group(); flame.position.y = 0.58; candle.add(flame);
    const outer = new THREE.Mesh(G.flame, flameMat); flame.add(outer);
    const core = new THREE.Mesh(G.flame, coreMat); core.scale.set(0.5, 0.55, 0.5); core.position.set(0, 0.015, 0); core.renderOrder = 2; coreMat.depthTest = true; flame.add(core); outer.material.transparent = true; outer.material.opacity = 0.86;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 })); glow.position.y = 0.13; glow.scale.setScalar(0.95); flame.add(glow);
    const light = new THREE.PointLight('#ffa94d', 1, 3.2, 2); light.position.y = 0.16; flame.add(light);
    const smoke = Array.from({ length: 6 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, depthWrite: false, transparent: true, opacity: 0 })); s.position.y = 0.62; candle.add(s); return s; });
    return { i, m, pivot, move, decos, flame, light, glow, smoke, lit: 1 };
  });

  const dish = mesh(lathe([[0, -0.05], [0.8, -0.05], [1.18, 0.02], [1.34, 0.07], [1.32, 0.09], [1.12, 0.03], [0.85, -0.005], [0, -0.005]], 72), ceramic('#fff0d6', { roughness: 0.35, side: THREE.DoubleSide }), slices[3].move);
  dish.position.set(0, 0, -0.88); dish.visible = false;

  // --- confetti ---------------------------------------------------------------
  const PAL = ['#c67139', '#7a8a5e', '#ee9f98', '#f3c15b', '#fff4de', '#8c491a'].map((c) => new THREE.Color(c));
  const paper = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.55 });
  const makeConfetti = (n, w, h) => { const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, h), paper, n); for (let i = 0; i < n; i++) o.setColorAt(i, PAL[i % PAL.length]); o.frustumCulled = false; scene.add(o); return o; };
  const fall = makeConfetti(90, 0.085, 0.05), burst = makeConfetti(170, 0.1, 0.06); burst.visible = false;
  const dummy = new THREE.Object3D(); let burstT = -1, party = confetti === 'always' ? 1 : 0, partyT = -1;
  function placeConfetti() {
    for (let i = 0; i < 90; i++) {
      const sp = 0.22 + 0.2 * rand(i + 40), span = 6.4, y = 4.9 - ((time * sp + rand(i) * span) % span), a = rand(i + 90) * 2 * PI, r = 2.1 + 2.7 * rand(i + 60);
      dummy.position.set(r * Math.sin(a) + 0.2 * Math.sin(time * 0.9 + i), y, r * Math.cos(a) * 0.8 - 0.5); dummy.rotation.set(time * (0.6 + rand(i + 7)) + i, time * 0.5 + i * 2, i);
      dummy.scale.setScalar(clamp01((y - tableTop + 0.35) * 2) * clamp01((4.9 - y) * 1.5) * party); dummy.updateMatrix(); fall.setMatrixAt(i, dummy.matrix);
    }
    fall.instanceMatrix.needsUpdate = true;
    if (burstT < 0) return;
    const o = gift.getWorldPosition(new THREE.Vector3());
    for (let i = 0; i < 170; i++) {
      const t = burstT, a = rand(i + 200) * 2 * PI, v = 0.5 + 1.5 * rand(i + 300), up = 3.6 + 2.6 * rand(i + 400), d = (1 - Math.exp(-1.6 * t)) / 1.6;
      dummy.position.set(o.x + Math.sin(a) * v * d * 1.7, o.y + 0.7 + up * d - 0.62 * t * t, o.z + Math.cos(a) * v * d * 1.7); dummy.rotation.set(t * 5 * rand(i) + i, t * 4 * rand(i + 1), i); dummy.scale.setScalar(clamp01((4.6 - t) * 1.2)); dummy.updateMatrix(); burst.setMatrixAt(i, dummy.matrix);
    }
    burst.instanceMatrix.needsUpdate = true;
  }

  // --- animation ----------------------------------------------------------------
  let tweens = [];
  const tween = (dur, fn, delay = 0, view = false) => { if (mq.matches) { fn(1); return; } tweens.push({ t: -delay, dur, fn, view }); };
  const yawFor = (n) => [-0.96, -0.85, -0.1, 0.38][n]; // keeps the opening, and the gift, facing the viewer
  let targetYaw = yawFor(state.n), yaw = targetYaw, tilt = 0, targetTilt = 0, handA = PI / 2;
  turn.rotation.y = yaw;
  const setSlice = (s, k) => { // k: 0 in place, 1 gone
    const out = ease(clamp01(k / 0.6)), up = ease(clamp01((k - 0.45) / 0.55));
    s.move.position.set(0, 0.16 * Math.sin(PI * clamp01(k / 0.6)) + 1.5 * up, -1.35 * out - 0.6 * up);
    s.move.rotation.set(0, 0, 0); s.move.scale.setScalar(Math.max(0.001, 1 - up)); s.pivot.visible = k < 1;
  };
  let zoom = 0, lift = 0; // zoom: 0 whole scene, 1 above the open box. lift: 0 card in the box, 1 card in front of the viewer
  const setLid = (k) => { const e = ease(k); lid.position.set(1.16 * e, 0.62 - 0.6 * e + 0.8 * Math.sin(PI * k), 0.22 * e); lid.rotation.set(0, -0.35 * e, 0.5 * Math.sin(PI * k)); };
  let away = 0, rise = 0, offered = 0; // away: first card moved aside. rise: second card in front. offered: slice served
  const setCards = () => {
    const place = (o, i, k, side) => { o.position.set(i * 0.03 * (1 - k) - 0.98 * side, 0.2 - i * 0.018 + 0.72 * k - i * 0.004, 0.12 * Math.sin(PI * k)); o.rotation.set(-PI / 2 + 0.05 + (TILT - 0.05) * k, 0, (i ? -0.13 : 0.09) * (1 - k) + 0.3 * side); };
    place(cards[0], 0, lift, away); place(cards[1], 1, rise, 0);
  };
  const setCard = (k) => { lift = k; setCards(); };
  const setOffer = (k) => { offered = k; const last = slices[3]; last.move.position.set(0, 0.26 * k, -0.42 * k); dish.visible = k > 0.001; dish.scale.setScalar(Math.max(0.001, clamp01(k * 1.6))); hand.visible = k < 0.5; hand.scale.setScalar(Math.max(0.001, 1 - 2 * k)); };
  function drawCard() {
    [[`Para ${state.to}`, state.message, state.from, '#c67139'], [state.extraTitle, state.extraText, '', '#6f8252']].forEach((c, i) => { const m = cards[i].material; if (m.map) m.map.dispose(); m.map = cardTexture({ title: state.to || i ? c[0] : '', message: c[1], from: c[2], frame: c[3] }); m.needsUpdate = true; });
    cards[1].visible = state.opened && Boolean(state.extraTitle || state.extraText); needs = true;
  }
  const setHand = (a) => { handA = a; hand.rotation.y = -a; };
  function sync() { // jump to the current state without animating
    tweens = []; burstT = -1; burst.visible = false; partyT = -1; if (confetti === 'party') party = 0;
    slices.forEach((s) => { setSlice(s, s.i < state.n ? 1 : 0); s.lit = s.i < state.n ? 0 : 1; s.smoke.forEach((p) => { p.material.opacity = 0; }); });
    setHand(PI / 2 * (state.n + 1)); gift.position.y = 0; gift.scale.setScalar(1);
    setLid(state.opened ? 1 : 0); zoom = 0; away = 0; rise = 0; setCard(0); setOffer(0); cards[0].visible = state.opened; cards[1].visible = state.opened && Boolean(state.extraTitle || state.extraText);
    targetYaw = yawFor(state.n);
  }
  function paint() {
    const set = deep ? GLAZES_DEEP : GLAZES, g = set[state.glaze] || set.crema, sp = SPONGES[state.sponge] || SPONGES.chocolate;
    M.top.color.set(g.top); M.body.color.set(g.body); M.cream.color.set(g.top).lerp(new THREE.Color('#fffaf0'), 0.55);
    if (M.face.map) M.face.map.dispose(); M.face.map = cutFaceTexture(sp, g); M.face.needsUpdate = true;
    slices.forEach((s) => DECOS.forEach((d) => { s.decos[d].visible = d === state.deco; }));
    needs = true;
  }
  let needs = true;

  function step(dt) {
    if (!still()) time += dt;
    tweens = tweens.filter((w) => { w.t += dt; if (w.t < 0) return true; const k = clamp01(w.t / w.dur); w.fn(k); return k < 1; });
    if (partyT >= 0) { partyT += dt; party = clamp01(partyT / 0.8) * clamp01((9 - partyT) / 2); if (partyT > 9) { partyT = -1; party = 0; } }
    if (burstT >= 0) { burstT += dt; if (burstT > 4.6) { burstT = -1; burst.visible = false; } }
    const sway = still() ? 0 : 0.2 * (1 - zoom) * (1 - 0.6 * offered) * Math.sin(time * 0.35), k = mq.matches ? 1 : 1 - Math.exp(-dt * 3.4);
    yaw += (targetYaw + sway - yaw) * k; tilt += (targetTilt - tilt) * k; turn.rotation.y = yaw;
    slices.forEach((s) => { const f = still() ? 1 : 1 + 0.09 * Math.sin(time * 11 + s.i * 2) + 0.05 * Math.sin(time * 23 + s.i); s.flame.visible = s.lit > 0.02; s.flame.scale.set(s.lit, s.lit * f, s.lit); s.flame.rotation.z = still() ? 0 : 0.06 * Math.sin(time * 5 + s.i * 3); s.light.intensity = 0.55 * s.lit * f; });
    balloons.forEach((b) => { b.g.rotation.z = 0.035 * Math.sin(time * 0.7 + b.i * 2); b.g.rotation.x = 0.025 * Math.cos(time * 0.55 + b.i); });
    placeConfetti(); placeCamera(); renderer.render(scene, camera); needs = false;
  }
  function placeCamera() {
    const asp = camera.aspect, half = Math.tan(camera.fov * PI / 360), dist = (withTable ? Math.max(3.1 / half, 2.72 / (half * asp)) : Math.max((withBalloons ? 2.45 : 1.75) / half, (withBalloons ? 2.3 : 2.2) / (half * asp))) * 1.12, midY = withTable ? 0.4 : withBalloons ? 0.98 : 0.35, e = 0.42 + tilt;
    const near = clamp01((asp - 0.7) / 0.6); balloons.forEach((b) => { b.g.position.x = b.x * (withTable ? 0.68 + 0.32 * near : 0.55 + 0.34 * near); });
    camera.position.set(0, midY + 0.3 + dist * Math.sin(e), dist * Math.cos(e)); camera.lookAt(0, midY, 0);
    if (offered > 0) { camera.position.multiplyScalar(1 - 0.3 * offered); camera.position.y += 0.2 * offered; const at = slices[3].move.localToWorld(new THREE.Vector3(0, 0.55, -0.85)); camera.position.x += at.x * 0.8 * offered; camera.lookAt(new THREE.Vector3(0, midY, 0).lerp(at, offered)); }
    if (zoom <= 0) return;
    // above the box, then close enough for the card to fill the view
    const fit = (w, h) => Math.max(h / 2 / half, w / 2 / (half * asp)), top = gift.localToWorld(new THREE.Vector3(0, 0.45, 0)), far = fit(1.22, 1.08) + 0.2, close = fit(CARD_W, CARD_H) * 1.09;
    const lean = 0.13 + (TILT - 0.13) * Math.max(lift, rise), dir = new THREE.Vector3(0, Math.cos(lean), Math.sin(lean)), inside = top.clone().addScaledVector(dir, far), face = gift.localToWorld(new THREE.Vector3(0, 0.2 + 0.72 * Math.max(lift, rise), 0.12 * Math.sin(PI * Math.max(lift, rise)))), near2 = face.clone().addScaledVector(dir, close);
    const up2 = Math.max(lift, rise), to = inside.lerp(near2, up2), look = top.lerp(face, up2), start = new THREE.Vector3(0, midY, 0);
    camera.position.lerp(to, zoom); camera.lookAt(start.lerp(look, zoom));
  }
  // Lowers the quality on slow devices: 0 full, 1 lighter, 2 minimal at a few frames per second.
  let level = 0, frames = 0, slow = 0, skipUntil = 0;
  function adapt(ms) {
    frames += 1; slow += ms; if (frames < 12) return;
    const avg = slow / frames; frames = 0; slow = 0;
    if (level === 2 || avg < 45) return;
    level = avg > 140 ? 2 : level + 1;
    renderer.setPixelRatio(level === 2 ? 0.7 : 1); sun.shadow.mapSize.setScalar(level === 2 ? 512 : 1024);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } resize();
  }
  function loop(now) {
    raf = 0; if (disposed || !visible || document.hidden) return;
    if (now < skipUntil) { raf = requestAnimationFrame(loop); return; }
    const gap = last ? now - last : 16, dt = Math.min(level === 2 ? 0.25 : 0.05, gap / 1000); last = now;
    if (gap < 1000 && level < 2) adapt(gap);
    if (level === 2) skipUntil = now + 160;
    if (!still() || tweens.length || needs || burstT >= 0 || partyT >= 0 || Math.abs(targetYaw - yaw) > 0.001 || Math.abs(targetTilt - tilt) > 0.001) step(dt);
    raf = requestAnimationFrame(loop);
  }
  const wake = () => { needs = true; if (!raf && !disposed) { last = 0; raf = requestAnimationFrame(loop); } };

  const resize = () => { const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); wake(); };
  const ro = new ResizeObserver(resize); ro.observe(container);
  const io = new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) wake(); }); io.observe(container);
  document.addEventListener('visibilitychange', wake); mq.addEventListener('change', wake);

  // drag to turn
  let grab = null;
  const down = (e) => { grab = { x: e.clientX, y: e.clientY }; canvas.style.cursor = 'grabbing'; try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic pointer */ } };
  const drag = (e) => { if (!grab || zoom > 0) return; targetYaw += (e.clientX - grab.x) * 0.009; if (e.pointerType === 'mouse') targetTilt = Math.min(0.55, Math.max(-0.28, targetTilt + (e.clientY - grab.y) * 0.004)); grab = { x: e.clientX, y: e.clientY }; wake(); };
  const up = () => { grab = null; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', drag); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  function cut() {
    if (state.n >= CUTS) return state.n;
    const done = tweens; tweens = []; done.forEach((w) => w.fn(1)); // finish a cut still running
    const s = slices[state.n]; state.n += 1;
    tween(0.28, (k) => { s.lit = 1 - k; });
    if (!mq.matches) s.smoke.forEach((p, j) => tween(1.1, (k) => { p.position.set(0.05 * Math.sin(k * 5 + j), 0.62 + 0.62 * k, 0); p.scale.setScalar(0.08 + 0.26 * k); p.material.opacity = 0.8 * Math.sin(PI * k); }, 0.2 + j * 0.07));
    tween(1.15, (k) => setSlice(s, k), 0.5);
    const from = handA, to = PI / 2 * (state.n + 1); tween(0.55, (k) => setHand(from + (to - from) * outBack(k)), 0.95);
    tween(0.01, () => { const y = yawFor(state.n); targetYaw = y + 2 * PI * Math.round((targetYaw - y) / (2 * PI)); targetTilt = 0; }, 0.45);
    if (state.n === CUTS && confetti === 'party' && !mq.matches) tween(0.01, () => { partyT = 0; burstT = 0; burst.visible = true; }, 1.6);
    if (state.n === CUTS && !mq.matches) tween(0.7, (k) => { gift.position.y = 0.34 * Math.sin(PI * k); const q = 1 + 0.06 * Math.sin(PI * 2 * k); gift.scale.set(1 / q, q, 1 / q); }, 1.7);
    wake(); return state.n;
  }
  function open() {
    if (state.n < CUTS || state.opened) return; state.opened = true;
    cards[0].visible = true; cards[1].visible = Boolean(state.extraTitle || state.extraText); targetTilt = 0; targetYaw = 2 * PI * Math.round(targetYaw / (2 * PI));
    tween(0.9, setLid);
    if (!mq.matches) { burstT = 0; burst.visible = true; if (confetti === 'party') partyT = Math.max(0.8, partyT); }
    look(true, 0.7);
  }
  // Moves the view into the box and brings the card up, or goes back to the cake.
  function look(on, delay = 0) {
    if (!state.opened) return;
    tweens = tweens.filter((w) => !w.view); // drop a view move still running
    const z = zoom, l = lift, r2 = rise, a = away, f = offered;
    if (f > 0) tween(0.7, (k) => setOffer(f * (1 - ease(k))), 0, true);
    if (on) { targetYaw = 2 * PI * Math.round(targetYaw / (2 * PI)); targetTilt = 0; tween(1.7, (k) => { zoom = z + (1 - z) * ease(k); }, delay, true); tween(1.2, (k) => setCard(l + (1 - l) * ease(k)), delay + 2.1 - 1.7 * z, true); }
    else { tween(0.8, (k) => { away = a * (1 - ease(k)); rise = r2 * (1 - ease(k)); setCard(l * (1 - ease(k))); }, 0, true); tween(1.4, (k) => { zoom = z * (1 - ease(k)); }, 0.5, true); }
    wake();
  }

  // Second card: 1 brings it up, 0 returns to the sender's message.
  function show(i) {
    if (!state.opened) return;
    tweens = tweens.filter((w) => !w.view);
    const a = away, r2 = rise, l = lift, z = zoom, to = i ? 1 : 0;
    tween(0.75, (k) => { const e = ease(k); away = a + (to - a) * e; zoom = z + (1 - z) * e; setCard(l + (1 - l) * e); }, to ? 0 : 0.35, true);
    tween(0.95, (k) => { rise = r2 + (to - r2) * ease(k); setCards(); }, to ? 0.45 : 0, true);
    wake();
  }
  // The slice that is left comes forward on its own plate, candle still lit.
  function offer() {
    if (state.n < CUTS) return;
    look(false); const f = offered, wait = zoom > 0 && !mq.matches ? 1.5 : 0;
    tween(0.01, () => { const y = PI + 1.05; targetYaw = y + 2 * PI * Math.round((targetYaw - y) / (2 * PI)); }, wait, true);
    tween(1.3, (k) => setOffer(f + (1 - f) * ease(k)), wait + 0.25, true); wake();
  }
  // From one slice, a whole new cake: the other three grow back and their candles light up.
  function regrow() {
    if (state.n < CUTS) return;
    tweens.forEach((w) => { if (!w.view) w.fn(1); }); tweens = [];
    const f = offered, z = zoom, l = lift, from = handA, lidOn = state.opened; state.n = 0; state.opened = false; burstT = -1; burst.visible = false;
    away = 0; rise = 0; tween(0.5, (k) => { setCard(l * (1 - k)); zoom = z * (1 - ease(k)); });
    if (lidOn) tween(0.7, (k) => { setLid(1 - k); if (k === 1) cards.forEach((o) => { o.visible = false; }); });
    tween(0.9, (k) => setOffer(f * (1 - ease(k))), 0.1);
    tween(0.01, () => { targetYaw = yawFor(0) + 2 * PI * Math.round((targetYaw - yawFor(0)) / (2 * PI)); }, 0.3);
    [2, 1, 0].forEach((i, j) => { const s = slices[i]; tween(0.95, (k) => setSlice(s, 1 - k), 0.75 + j * 0.38); tween(0.4, (k) => { s.lit = k * (1 + 0.5 * Math.sin(PI * k)); }, 1.6 + j * 0.38); });
    tween(1.1, (k) => setHand(from + (PI / 2 - from) * ease(k)), 1.1); wake();
  }

  sync(); paint(); drawCard(); resize();
  if (document.fonts) Promise.all(['400 60px Caprasimo', '500 60px Figtree', '600 60px Figtree'].map((f) => document.fonts.load(f))).then(() => { if (!disposed) { drawCard(); wake(); } }).catch(() => {});
  return {
    cut, open, look, show, offer, regrow, state, wake,
    set(o) { Object.assign(state, o); if ('glaze' in o || 'deco' in o || 'sponge' in o) paint(); if (['to', 'message', 'from', 'extraTitle', 'extraText'].some((k) => k in o)) drawCard(); wake(); },
    reset() { state.n = 0; state.opened = false; sync(); wake(); },
    rotate(d) { targetYaw += d; wake(); },
    setPaused(p) { paused = p; wake(); },
    step, // manual clock, for tests
    dispose() {
      disposed = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', wake); mq.removeEventListener('change', wake);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); });
      env.dispose(); pmrem.dispose(); renderer.dispose(); canvas.remove();
    },
  };
}
