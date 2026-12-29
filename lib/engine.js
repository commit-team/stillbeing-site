/* global addEventListener, devicePixelRatio, document, matchMedia, navigator, performance, requestAnimationFrame */
// Draws every 3D scene of the page on one fixed canvas: each view owns the part of the screen its element covers.
import * as THREE from './three.js';

export const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** A phone, also on its side. */
export const small = matchMedia('(max-width: 820px), (max-height: 500px)');
/** The words stand under the scene and not next to it; the same rule as in style.css. */
export const stacked = matchMedia('(max-width: 820px) and (orientation: portrait)');
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/** Which chapter is in the middle of the screen, with the part of the way to the next one. It rests on each for a while. */
export function chapterAt(middles, middle, rest = 0.24) {
  if (middle <= middles[0]) return 0;
  for (let i = 0; i < middles.length - 1; i++) {
    if (middle < middles[i + 1]) return i + smooth(rest, 1 - rest, (middle - middles[i]) / (middles[i + 1] - middles[i]));
  }
  return middles.length - 1;
}

/** A phone or laptop that says it has little memory, few cores or a data limit starts with less to draw. */
const weak = (navigator.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 2 || Boolean(navigator.connection?.saveData);
/** What is drawn when a device cannot keep up: how much of the dots, and the shadows once in how many frames. */
const LEVELS = [
  [1, 1],
  [0.8, 2],
  [0.62, 3],
  [0.48, 4],
];

export function createEngine(canvas, view) {
  // Without a real graphics chip this throws, and the page shows its pictures instead.
  const r = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  });
  r.setClearColor(0, 0);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.shadowMap.autoUpdate = false;
  r.toneMapping = THREE.NeutralToneMapping;
  let level = weak ? 1 : 0;
  let W = 0;
  let H = 0;
  let last = 0;
  let time = 0;
  let dirty = true;
  let count = 0;
  // How long a frame took, on average, and at the level before.
  let spent = 0;
  let frames = 0;
  let before = 0;
  let settled = false;
  /** Even at the lowest level it is too much: move only while the page is scrolled. */
  let resting = false;

  const resize = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    const most = small.matches ? 1.3e6 : 3.4e6;
    const dots = Math.min(devicePixelRatio || 1, small.matches ? 1.75 : 2, Math.sqrt(most / (W * H)));
    r.setPixelRatio(Math.max(0.6, dots * LEVELS[level][0]));
    r.setSize(W, H, false);
    view.fit(W, H);
    dirty = true;
  };
  const wake = () => (dirty = true);
  const setLevel = (n) => {
    level = n;
    spent = frames = 0;
    resize();
  };

  /** Looks every second or so if the device keeps up. */
  const judge = (real) => {
    if (settled || real > 0.25 || ++frames < 20) return;
    spent += real;
    if (frames < 75) return;
    const ms = (spent / (frames - 19)) * 1000;
    spent = frames = 0;
    if (ms < 21) {
      before = 0;
      return;
    }
    if (level < LEVELS.length - 1) {
      before ||= ms;
      setLevel(level + 1);
      return;
    }
    settled = true;
    if (ms > 45) resting = true;
    // Less to draw did not help: the screen itself is slow, as in a phone's battery saver. Then it may look good.
    else if (before && ms > before * 0.88) setLevel(weak ? 1 : 0);
  };

  const frame = (now) => {
    requestAnimationFrame(frame);
    // The first frame's time can be a little before `start` looked at the clock.
    const real = Math.max(0, now - last) / 1000;
    last = now;
    const still = calm.matches;
    // With less motion asked for, a picture is drawn only when something changed.
    if ((still || resting) && !dirty) return;
    dirty = false;
    const dt = Math.min(real, 0.05);
    if (!still) time += dt;
    if (view.update({ dt, t: time, still, w: W, h: H })) dirty = true;
    r.shadowMap.needsUpdate = count++ % LEVELS[level][1] === 0;
    r.render(view.scene, view.cam);
    if (!still) judge(real);
  };

  return {
    renderer: r,
    wake,
    /** Gets everything ready without holding up the page, and draws the first picture. */
    async start() {
      resize();
      view.update({ dt: 0, t: 0, still: calm.matches, w: W, h: H });
      await r.compileAsync(view.scene, view.cam);
      r.shadowMap.needsUpdate = true;
      r.render(view.scene, view.cam);
      addEventListener('resize', resize);
      addEventListener('scroll', wake, { passive: true });
      calm.addEventListener('change', wake);
      last = performance.now();
      requestAnimationFrame(frame);
    },
    stats: () => ({ level, resting, density: r.getPixelRatio() }),
  };
}

/** Soft boxes of light in a dark or bright room, for things to reflect. */
export function roomLight(renderer, boxes, ambient) {
  const room = new THREE.Scene();
  room.background = new THREE.Color().setRGB(...ambient);
  for (const [x, y, z, w, h, k, c = [1, 1, 1]] of boxes) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    m.material.color.setRGB(c[0] * k, c[1] * k, c[2] * k);
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  }
  const maker = new THREE.PMREMGenerator(renderer);
  const out = maker.fromScene(room, 0.012).texture;
  maker.dispose();
  return out;
}

/** A picture drawn with the page's own fonts. */
export function drawing(w, h, draw, renderer) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  t.redraw = (fn = draw) => {
    const g = el.getContext('2d');
    g.clearRect(0, 0, w, h);
    fn(g, w, h);
    t.needsUpdate = true;
  };
  t.redraw();
  return t;
}

/** A box with round corners and a soft edge. */
export function slab(w, h, d, radius, bevel = 0.02, curve = 6) {
  const s = new THREE.Shape();
  const x = w / 2 - bevel;
  const y = h / 2 - bevel;
  const q = Math.max(0.001, Math.min(radius - bevel, x * 0.999, y * 0.999));
  s.absarc(x - q, -y + q, q, -Math.PI / 2, 0);
  s.absarc(x - q, y - q, q, 0, Math.PI / 2);
  s.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI);
  s.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: curve,
  });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  return g;
}
