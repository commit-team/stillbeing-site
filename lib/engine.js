/* global addEventListener, devicePixelRatio, document, innerHeight, matchMedia, requestAnimationFrame */
// Draws every 3D scene of the page on one fixed canvas: each view owns the part of the screen its element covers.
import * as THREE from './three.js';

export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const small = matchMedia('(max-width: 820px)');
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/** Which chapter is in the middle of the screen, with the part of the way to the next one. It rests on each for a while. */
export function chapterAt(list, rest = 0.24) {
  const middle = innerHeight / 2;
  const at = list.map((el) => {
    const r = el.getBoundingClientRect();
    return r.top + r.height / 2;
  });
  if (middle <= at[0]) return 0;
  for (let i = 0; i < at.length - 1; i++) {
    if (middle < at[i + 1]) return i + smooth(rest, 1 - rest, (middle - at[i]) / (at[i + 1] - at[i]));
  }
  return at.length - 1;
}

export function createEngine(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setClearColor(0, 0);
  r.autoClear = false;
  r.setScissorTest(true);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  const views = [];
  let density = Math.min(devicePixelRatio || 1, small.matches ? 1.75 : 2);
  let W = 0;
  let H = 0;
  let last = 0;
  let time = 0;
  let dirty = true;
  let drawn = false;
  let slow = 0;
  let frames = 0;

  const resize = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    r.setPixelRatio(density);
    r.setSize(W, H, false);
    dirty = true;
  };
  const wake = () => (dirty = true);
  addEventListener('resize', resize);
  addEventListener('scroll', wake, { passive: true });
  calm.addEventListener('change', wake);
  document.fonts?.ready.then(wake);
  resize();

  const frame = (now) => {
    requestAnimationFrame(frame);
    const real = (now - last) / 1000;
    last = now;
    const still = calm.matches;
    // With less motion asked for, a picture is drawn only when something changed.
    if (still && !dirty) return;
    dirty = false;
    const dt = Math.min(real, 0.05);
    if (!still) time += dt;

    r.setScissor(0, 0, W, H);
    r.setViewport(0, 0, W, H);
    let any = false;
    for (const v of views) {
      const b = v.el.getBoundingClientRect();
      const on = b.width > 0 && b.bottom > 0 && b.top < innerHeight;
      if (!on) {
        // Fetch what the next scene needs a little before it is seen.
        if (v.near && b.top < innerHeight * 2.2 && b.bottom > -innerHeight) {
          v.near();
          v.near = null;
        }
        continue;
      }
      if (v.near) {
        v.near();
        v.near = null;
      }
      if (!any) r.clear();
      any = true;
      if (v.w !== b.width || v.h !== b.height) {
        v.w = b.width;
        v.h = b.height;
        v.cam.aspect = b.width / b.height;
        v.fit?.(b.width, b.height);
        v.cam.updateProjectionMatrix();
      }
      if (v.update({ dt, t: time, still, box: b, w: b.width, h: b.height }) === false) continue;
      r.toneMapping = v.tone ?? THREE.NeutralToneMapping;
      r.toneMappingExposure = v.exposure ?? 1;
      const y = H - b.bottom;
      r.setViewport(b.left, y, b.width, b.height);
      r.setScissor(b.left, y, b.width, b.height);
      r.clearDepth();
      r.render(v.scene, v.cam);
    }
    if (!any && drawn) r.clear();
    drawn = any;

    // A phone that cannot keep up draws fewer dots.
    if (any && !still && real < 0.2 && ++frames > 40) {
      slow = slow * 0.95 + real * 0.05;
      if (frames > 110 && slow > 0.0235 && density > 1) {
        density = Math.max(1, density * 0.82);
        frames = 0;
        slow = 0;
        resize();
      }
    }
  };
  requestAnimationFrame(frame);

  return {
    renderer: r,
    wake,
    add: (v) => (views.push(v), v),
    stats: () => ({ density, ms: slow * 1000 }),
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
