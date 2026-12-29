/* global addEventListener, clearTimeout, console, document, innerHeight, performance, ResizeObserver, scrollY, setTimeout, window */
// One crowd of phones. It storms at the top of the page and lies still at the end; every section is another way they stand.
import * as THREE from './lib/three.js';
import { chapterAt, clamp, createEngine, drawing, mix, roomLight, slab, small, smooth, stacked } from './lib/engine.js';
import { feedPicture, loadPhotos } from './feed.js';
import { onPick, picked } from './sums.js';

const TAU = Math.PI * 2;
/** The app's greens, from its Home screen to its quiet white: top, middle and foot of the screen for each section. */
const SKIES = [
  ['#006B3E', '#00824C', '#4CCB92'],
  ['#35CC88', '#5AD89E', '#8FE8BE'],
  ['#6FD873', '#8AE28C', '#B0EFB6'],
  ['#9BE15D', '#ADE879', '#C8F29F'],
  ['#7FDDA3', '#98E5B4', '#BDF0CF'],
  ['#A5EDC4', '#B6F1CF', '#CEF7E0'],
  ['#CBF2A0', '#D6F6B4', '#E4FACD'],
  ['#B9F5D8', '#C4F7DE', '#D8FAE9'],
  ['#D3F58E', '#DDF8A2', '#E9FBC0'],
  ['#BDEFC4', '#CDF4D0', '#DDF6CA'],
  ['#D9F2A6', '#E3F7BD', '#EEFAD6'],
  ['#A9EBCB', '#BDF1D7', '#D6F8E7'],
  ['#D0F0C0', '#DCF5CF', '#E9F9E0'],
  ['#C6F4DD', '#D3F7E5', '#E2FAED'],
  ['#D6F2DC', '#DFF5E4', '#E9F8EC'],
  ['#DDF3E7', '#E4F6EC', '#ECF8F1'],
  ['#E2F2E9', '#E7F5ED', '#EDF7F1'],
  ['#E6F1EB', '#E9F3ED', '#EEF5F1'],
].map((l) => l.map((c) => new THREE.Color(c)));
const meta = document.querySelector('meta[name=theme-color]');
const blend = new THREE.Color();
const sky = document.getElementById('sky');
const head = document.querySelector('header');
let painted = '';
let barLater = 0;
function paintSky(p, last) {
  const i = Math.min(last - 1, Math.floor(p));
  const [top, mid, low] = SKIES[i].map(
    (c, n) =>
      `#${blend
        .copy(c)
        .lerp(SKIES[i + 1][n], p - i)
        .getHexString()}`,
  );
  if (top + mid + low === painted) return;
  painted = top + mid + low;
  // Only where the colours are used: on the whole page, every element would be looked at again in every frame.
  for (const [name, color] of [
    ['--bg', top],
    ['--mid', mid],
    ['--low', low],
  ])
    sky.style.setProperty(name, color);
  head.style.setProperty('--bg', top);
  const page = document.documentElement;
  const deep = p < 0.45;
  if (deep !== page.classList.contains('deep')) page.classList.toggle('deep', deep);
  // The browser's own bar, and what shows when the page is pulled past its end, follow when it rests.
  clearTimeout(barLater);
  barLater = setTimeout(() => (meta.content = page.style.backgroundColor = top), 120);
}
const N = small.matches ? 132 : 208;
const sections = [...document.querySelectorAll('main > section')];
const LAST = sections.length - 1;
sections.forEach((s, i) => s.style.setProperty('--loud', String(1.12 - (i / LAST) * 0.28)));

const chance = (i, k) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** The sections where one big phone shows the app itself, in runs: it stays up between two that are next to each other. */
const APPS = sections.flatMap((s, i) => (s.classList.contains('app') ? [i] : []));
const SHOTS = APPS.map((i) => sections[i].querySelector('img').getAttribute('src'));
const RUNS = APPS.reduce((runs, i) => {
  const run = runs.at(-1);
  if (run && run[1] === i - 1) run[1] = i;
  else runs.push([i, i]);
  return runs;
}, []);
/** Where the sections are on the page. Measured only when the page changes its size: asking in every frame is slow. */
let middles = [];
let ends = [];
let high = 0;
const crossing = [...new Set(APPS.flatMap((i) => [i - 1, i]))].map((i) => sections[i].firstElementChild);
const measure = () => {
  high = innerHeight;
  const from = scrollY;
  middles = sections.map((s) => {
    const b = s.getBoundingClientRect();
    return b.top + b.height / 2 + from;
  });
  ends = crossing.map((el) => el.getBoundingClientRect().bottom + from);
};
const chapter = (from = scrollY) => chapterAt(middles, from + high / 2, 0.2);

const LEAGUE = APPS.at(-1);
const STAIR = LEAGUE - 2;
/** An example group: name and minutes a day. Each phone in a stack is 4 of them. */
const GROUP = [
  ['Meena', 116],
  ['Asha', 52],
  ['You', 80],
  ['Kiran', 160],
  ['Ravi', 64],
];
const standing = (n) => (n - (GROUP.length - 1) / 2) * 1.14;
const FLOOR = -2.3;
const THICK = 0.102;

/** The week of the two sliders, on its way to what was picked. Each phone is an hour, each row a day. */
const week = { ...picked };
const DAY = 0.96;

/* Every way the phones can stand. Each writes place, turn, size and whether the screen is on into `o`. */
const o = { x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, s: 1, on: 1 };
const put = (x, y, z, a, b, c, s, on) => Object.assign(o, { x, y, z, a, b, c, s, on });
/** A slow whirl around the big phone. It goes dark from the middle as `shut` goes up to 1. */
const whirl = (shut) => (i, t) => {
  const r = 0.85 + 0.235 * Math.sqrt(i) * (N > 150 ? 1 : 1.2);
  const a = i * 2.39996 + t * 0.14 * (1 - shut * 0.6);
  const lit = i / N >= shut ? 1 : 0;
  put(Math.sin(a) * r, Math.sin(a * 2 + t * 0.6 + r) * 0.07, Math.cos(a) * r, -Math.PI / 2 + 0.12 * Math.sin(i * 3.7), a, 0, 0.29, lit);
};
const WAYS = [
  // The storm: they rush up around you.
  (i, t) => {
    const tall = stacked.matches ? 10 : 17;
    const q = (((i / N) * tall * 3 + t * (2.1 + chance(i, 1) * 1.3)) % tall) / tall;
    const a = i * 2.399 + t * 0.35 + q * 2.6;
    const r = 1.3 + chance(i, 2) * 2.7;
    const s = (0.62 + chance(i, 3) * 0.42) * smooth(0, 0.12, q) * (1 - smooth(0.84, 1, q)) * (stacked.matches && i > 84 ? 0 : 1);
    put(
      Math.sin(a) * r,
      (q - 0.5) * tall,
      Math.cos(a) * r,
      0.25 * Math.sin(t + i),
      Math.sin(t * 0.8 + i * 1.3) * 0.95,
      Math.sin(i * 4.1 + t * 0.7) * 0.5,
      s,
      1,
    );
  },
  // A week of hours: the ones you get back go dark and step away.
  (i, t) => {
    const day = i % 7;
    const hour = Math.floor(i / 7);
    const there = clamp(week.now - hour);
    const lit = clamp(week.goal - hour);
    put(
      (hour - (week.now - 1) / 2) * 0.56,
      (3 - day) * DAY,
      lit ? Math.sin(t * 1.1 + hour * 0.6 + day * 0.8) * 0.06 : 0,
      0,
      (1 - lit) * -0.5,
      0,
      0.44 * there,
      lit,
    );
  },
  // A wall; the picked ones step out and go dark.
  (i, t) => {
    const wide = N > 150 ? 20 : 14;
    const col = i % wide;
    const row = Math.floor(i / wide);
    const rows = Math.ceil(N / wide);
    const picked = (col * 3 + row * 5) % 11 === 0;
    const s = 0.46;
    put(
      (col - (wide - 1) / 2) * 0.54,
      (row - (rows - 1) / 2) * -1.02,
      picked ? 1.15 + Math.sin(t * 0.8 + i) * 0.05 : Math.sin(t * 1.1 + col * 0.5 + row * 0.7) * 0.12,
      0,
      picked ? -0.12 : 0,
      0,
      picked ? s * 1.12 : s,
      picked ? 0 : 1,
    );
  },
  // A day of 48 half hours. The evening is off.
  (i, t) => {
    const per = N > 150 ? 48 : 36;
    const spoke = i % per;
    const ring = Math.floor(i / per);
    const part = spoke / per;
    const a = part * TAU;
    const r = 1.35 + ring * 0.68;
    const off = part >= 0.75 && part < 0.875;
    const s = 0.15 + ring * 0.05;
    const wave = Math.sin(a * 3 - t * 1.1) * 0.07;
    put(Math.sin(a) * r, Math.cos(a) * r, off ? 0.62 : wave, 0, 0, -a, ring > 3 || i >= per * Math.floor(N / per) ? 0 : s * 2, off ? 0 : 1);
  },
  // Around the big phone, darker with every screen.
  ...[0, 0.5, 1].map(whirl),
  // Shut: one solid block.
  (i, t) => {
    const deep = Math.ceil(N / 20);
    const col = i % 5;
    const row = Math.floor(i / 5) % 4;
    const z = Math.floor(i / 20);
    const s = 0.6;
    put((col - 2) * 0.605, (row - 1.5) * 1.205, (z - (deep - 1) / 2) * -0.078 + Math.sin(t * 0.6) * 0.004, 0, 0, 0, s, 0);
  },
  // Loops of video. One slides out of the stack and stops.
  (i, t) => {
    const per = N > 150 ? 34 : 26;
    const k = i % per;
    const ring = Math.floor(i / per);
    const out = ring === 2;
    const a = (k / per) * TAU + (out ? 0.4 : t * 0.16 * (ring % 2 ? 1 : -1));
    const r = out ? 3 : 2.15;
    const s = ring > 4 ? 0 : 0.36;
    put(Math.sin(a) * r, (ring - 2) * 0.86, Math.cos(a) * r, 0, a, 0, s * (out ? 1.1 : 1), out ? 0 : 1);
  },
  // A stair, one more every day.
  (i, t) => {
    let step = 0;
    let n = Math.floor(i / 2);
    while (n > step) n -= ++step;
    const steps = N > 150 ? 13 : 10;
    const top = n === step;
    const lift = Math.sin(t * 0.7 - step * 0.4) * 0.02;
    put(
      (step - (steps - 1) / 2) * 0.5,
      -2.3 + n * 0.3 + (top ? lift : 0),
      i % 2 ? 0.48 : -0.48,
      -Math.PI / 2,
      0,
      0,
      step >= steps ? 0 : 0.46,
      top ? 1 : 0,
    );
  },
  // A stack for each friend: the more they scroll, the higher it is.
  (i) => {
    let n = 0;
    let j = i;
    while (n < GROUP.length && j >= GROUP[n][1] / 4) j -= GROUP[n++][1] / 4;
    if (n === GROUP.length) return put(0, 0, 0, 0, 0, 0, 0, 0);
    const top = j === GROUP[n][1] / 4 - 1;
    put(standing(n), FLOOR + j * THICK, 0, -Math.PI / 2, 0, (chance(i, 9) - 0.5) * 0.14, 0.8, top ? 1 : 0);
  },
  whirl(0.5),
  // An arch: two sides that hold each other up.
  (i) => {
    const [along, wide] = [10, 5];
    const k = i % along;
    const row = Math.floor(i / along) % wide;
    const layer = Math.floor(i / along / wide);
    const a = ((k + 0.5) / along) * Math.PI;
    const r = 2.95 - layer * 0.075;
    const full = Math.floor(N / along / wide);
    put(
      -Math.cos(a) * r,
      FLOOR + Math.sin(a) * r * 1.12,
      (row - (wide - 1) / 2) * 0.5,
      -a,
      -Math.PI / 2,
      0,
      layer >= full ? 0 : 0.46,
      layer ? 0 : k < along / 2 ? 1 : 0,
    );
  },
  // Twelve stand in a circle and face each other.
  (i, t) => {
    const a = ((i % 12) / 12) * TAU + 0.13;
    const j = Math.floor(i / 12);
    const r = 2.5 + j * 0.105;
    const s = 0.82;
    put(Math.sin(a) * r, -1.45 + Math.sin(t * 0.5 + a * 2) * 0.012, Math.cos(a) * r, 0, a + Math.PI, 0, j > 5 ? 0 : s, j === 0 ? 0.85 : 0);
  },
  // A feed with an end: it runs down, turns onto the table and goes dark.
  (i) => {
    const wide = 3;
    const row = Math.floor(i / wide);
    const rows = Math.ceil(N / wide);
    const bend = 1.6;
    const long = row * 0.31;
    const drop = 6.4;
    const a = clamp((long - drop) / (bend * (Math.PI / 2))) * (Math.PI / 2);
    const out = Math.max(0, long - drop - bend * (Math.PI / 2));
    put(
      ((i % wide) - 1) * 0.66,
      FLOOR + 0.05 + (long < drop ? bend + drop - long : bend * (1 - Math.sin(a))),
      bend * (1 - Math.cos(a)) + out - 1.6,
      -a,
      0,
      0,
      row % 4 ? 0 : 0.6,
      1 - smooth(rows * 0.35, rows * 0.6, row),
    );
  },
  // Laid flat in rows, dark.
  ...[0, 1].map((far) => (i, t) => {
    const wide = N > 150 ? 16 : 12;
    const col = i % wide;
    const row = Math.floor(i / wide);
    const x = (col - (wide - 1) / 2) * 0.62;
    const z = (row - (Math.ceil(N / wide) - 1) / 2) * 1.14;
    // One by one they are put away.
    const kept = far && (col + row * 2) % 5 ? 0 : 0.52;
    put(x, -2.25 + Math.sin(Math.hypot(x, z) * 1.1 - t * 0.5) * 0.02, z, Math.PI / 2, 0, 0, kept, 0);
  }),
  // One phone, face down.
  (i) => put(0, -2.2, 0, Math.PI / 2, 0, 0.32, i === 0 ? 1.6 : 0, 0),
];
/** Where the crowd is and how it is turned: on a computer, then on a phone. x and y in units, then turn x, turn y, size. */
const PLACES = [
  [
    [4.7, 0, 0.1, 0, 1],
    [0.1, -3.75, 0.1, 0, 0.8],
  ],
  [
    [4, 0, 0.06, -0.3, 0.98],
    [0.15, 2.35, 0.06, -0.2, 0.56],
  ],
  [
    [-4.3, -0.4, 0.08, 0.5, 0.72],
    [0, 2, 0.1, 0.4, 0.46],
  ],
  [
    [3.9, 0, -0.62, 0.28, 0.98],
    [0, 2.5, -0.5, 0.2, 0.56],
  ],
  [
    [3.9, -2.95, 0.36, 0.2, 1],
    [0, -0.2, 0.36, 0.2, 0.58],
  ],
  [
    [3.9, -2.95, 0.36, 0.5, 1],
    [0, -0.2, 0.36, 0.5, 0.58],
  ],
  [
    [3.9, -2.95, 0.36, 0.8, 1],
    [0, -0.2, 0.36, 0.8, 0.58],
  ],
  [
    [-3.6, 0, 0.16, 0.66, 1],
    [0, 2.7, 0.16, 0.62, 0.62],
  ],
  [
    [3.9, 0, 0.3, 0.2, 1],
    [0, 2.7, 0.32, 0.2, 0.6],
  ],
  [
    [-3.6, 0.4, 0.42, 0.55, 0.92],
    [0, 2.9, 0.42, 0.55, 0.58],
  ],
  [
    [3.8, 0, 0.2, -0.3, 1],
    [0, 2.75, 0.2, -0.3, 0.62],
  ],
  [
    [-3.9, -2.95, 0.36, -0.2, 1],
    [0, -0.2, 0.36, 0.2, 0.58],
  ],
  [
    [3.9, 0.5, 0.22, -0.42, 1],
    [0, 2.8, 0.22, -0.42, 0.62],
  ],
  [
    [-3.7, 0.5, 0.5, -0.3, 0.95],
    [0, 3.3, 0.5, 0.3, 0.6],
  ],
  [
    [4.1, -1.6, 0.3, -0.5, 0.9],
    [0, 2.5, 0.3, -0.5, 0.48],
  ],
  [
    [-4.3, 0.9, 0.72, 0.34, 0.64],
    [0, 3.1, 0.8, 0.4, 0.4],
  ],
  [
    [4.3, 0.9, 0.72, -0.34, 0.64],
    [0, 3.5, 0.8, -0.2, 0.4],
  ],
  [
    [0, -1.95, 0.85, 0, 0.68],
    [0, -1.1, 0.9, 0, 0.62],
  ],
];

/** Where the big phone stands: x, y and size, on a computer and on a phone. */
const STAR = [
  [3.9, 0.45, 3.2],
  [0, 1.95, 1.95],
];

/** One big phone with the app on it. It turns round once between two screens, and the next one is there when it faces you. */
function appPhone(renderer) {
  const tall = 1408 / 720;
  const phone = new THREE.Group();
  const body = new THREE.Mesh(
    slab(1.07, tall + 0.07, 0.11, 0.15, 0.03, 12),
    new THREE.MeshStandardMaterial({ color: '#0A2A1E', roughness: 0.28, metalness: 0.55 }),
  );
  body.castShadow = true;
  const pane = new THREE.ShapeGeometry(round(1, tall, 0.115), 12);
  const uv = pane.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + 0.5, uv.getY(i) / tall + 0.5);
  // A plain dark picture until the real one is here, so that nothing has to be prepared again.
  const plain = (color) => drawing(4, 4, (g) => ((g.fillStyle = color), g.fillRect(0, 0, 4, 4)));
  const off = plain('#0E3B2A');
  const look = new THREE.MeshBasicMaterial({ map: off, toneMapped: false });
  const screen = new THREE.Mesh(pane, look);
  screen.position.z = 0.0565;
  // Only what the glass reflects.
  const shine = new THREE.Mesh(
    pane,
    new THREE.MeshStandardMaterial({
      color: '#000000',
      roughness: 0.08,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shine.position.z = 0.058;
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), new THREE.MeshBasicMaterial({ color: '#04140D', toneMapped: false }));
  eye.position.set(0, tall / 2 - 0.052, 0.0585);
  const keys = [
    [0.3, 0.2],
    [0.02, 0.13],
  ].map(([y, h]) => {
    const key = new THREE.Mesh(slab(0.03, h, 0.035, 0.012, 0.006, 3), body.material);
    key.position.set(0.537, y, 0);
    return key;
  });
  const back = cameras('#12402F');
  back.position.set(0.28, tall / 2 - 0.27, -0.065);
  phone.add(body, screen, shine, eye, back, ...keys);
  // The logo on its back, from the page's own drawing of it.
  const figure = document.querySelector('#mark g').innerHTML.replaceAll('#006B3E', '#D9F7E8');
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.42).rotateY(Math.PI),
    new THREE.MeshBasicMaterial({ map: plain('rgba(0,0,0,0)'), transparent: true, depthWrite: false, toneMapped: false }),
  );
  logo.position.set(0, -0.08, -0.0565);
  phone.add(logo);

  const pictures = [];
  let asked = false;
  return {
    phone,
    load(wake) {
      if (asked) return;
      asked = true;
      new THREE.TextureLoader().load(
        `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="60 60 904 904">${figure}</svg>`)}`,
        (map) => {
          map.colorSpace = THREE.SRGBColorSpace;
          logo.material.map = map;
          wake();
        },
      );
      SHOTS.forEach((src, i) =>
        new THREE.TextureLoader().load(src, (map) => {
          map.colorSpace = THREE.SRGBColorSpace;
          map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          renderer.initTexture(map);
          pictures[i] = map;
          wake();
        }),
      );
    },
    show(i) {
      look.map = pictures[i] ?? off;
    },
  };
}

/** The camera bump on the back of a phone. */
function cameras(color) {
  const back = new THREE.Group();
  const bump = new THREE.Mesh(slab(0.4, 0.4, 0.07, 0.11, 0.02, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
  bump.castShadow = bump.receiveShadow = true;
  back.add(bump);
  for (const [x, y] of [
    [-0.085, 0.085],
    [0.085, -0.085],
  ]) {
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.03, 32).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#05261A', roughness: 0.12, metalness: 0.3 }),
    );
    lens.position.set(x, y, -0.045);
    back.add(lens);
  }
  return back;
}

/** A flat shape with round corners. */
function round(wide, high, q) {
  const [w, h] = [wide / 2, high / 2];
  const s = new THREE.Shape();
  s.absarc(w - q, -h + q, q, -Math.PI / 2, 0);
  s.absarc(w - q, h - q, q, 0, Math.PI / 2);
  s.absarc(-w + q, h - q, q, Math.PI / 2, Math.PI);
  s.absarc(-w + q, -h + q, q, Math.PI, Math.PI * 1.5);
  return s;
}

function build(renderer, feed, wake) {
  const scene = new THREE.Scene();
  scene.environment = roomLight(
    renderer,
    [
      [0, 9, 2, 14, 7, 3.2],
      [-9, 2, 4, 4, 10, 3],
      [9, 3, 4, 3, 10, 1.6],
      [0, 0, 12, 12, 10, 0.8],
    ],
    [0.6, 0.56, 0.62],
  );
  const cam = new THREE.PerspectiveCamera(32, 1, 1, 80);
  const sunlight = new THREE.DirectionalLight('#ffffff', 2.4);
  sunlight.position.set(-5, 12, 8);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.setScalar(small.matches ? 1024 : 2048);
  Object.assign(sunlight.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 });
  sunlight.shadow.bias = -0.0008;
  sunlight.shadow.normalBias = 0.03;
  sunlight.shadow.radius = 5;
  scene.add(sunlight);
  const crowd = new THREE.Group();
  scene.add(crowd);

  const bodyLook = new THREE.MeshStandardMaterial({ color: '#05261A', roughness: 0.34, metalness: 0.1 });
  const bodies = new THREE.InstancedMesh(slab(1, 2, 0.12, 0.17, 0.03, 5), bodyLook, N);
  bodies.castShadow = bodies.receiveShadow = true;

  const [w, h] = [0.445, 0.945];
  const glass = new THREE.ShapeGeometry(round(w * 2, h * 2, 0.12), 5);
  const uv = glass.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / (w * 2) + 0.5, uv.getY(i) / (h * 2) + 0.5);
  glass.translate(0, 0, 0.0625);
  const cell = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const n = (i * 7 + Math.floor(i / 32) * 3) % 32;
    cell[i * 3] = (n % 8) / 8;
    cell[i * 3 + 1] = Math.floor(n / 8) / 4;
  }
  const cells = new THREE.InstancedBufferAttribute(cell, 3);
  cells.setUsage(THREE.DynamicDrawUsage);
  glass.setAttribute('cell', cells);
  const dark = { value: new THREE.Color('#0E3B2A') };
  const screenLook = new THREE.MeshStandardMaterial({ map: feed, roughness: 0.25, envMapIntensity: 0.5 });
  // Each phone shows its own part of the picture, and its screen can go off.
  screenLook.onBeforeCompile = (s) => {
    s.uniforms.dark = dark;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 cell;varying float lit;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2(.004)+uv*vec2(.117,.242)+cell.xy;lit=cell.z;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float lit;uniform vec3 dark;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=mix(dark,diffuseColor.rgb*.72,lit);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.5*lit;');
  };
  const screens = new THREE.InstancedMesh(glass, screenLook, N);
  bodies.frustumCulled = screens.frustumCulled = false;
  crowd.add(bodies, screens);

  // The table they come to lie on: only its shadow is seen.
  const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#05261A', opacity: 0 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -2.32;
  table.receiveShadow = true;
  crowd.add(table);

  // The back of the last phone: its cameras.
  const back = cameras('#E3E7EC');
  back.position.set(0.23, 0.73, -0.07);
  const last = new THREE.Group();
  last.add(back);
  last.position.set(0, -2.2, 0);
  last.rotation.set(Math.PI / 2, 0, 0.32, 'YXZ');
  crowd.add(last);

  // Each friend's name and time, on top of their stack.
  const names = GROUP.map(([name, min], n) => {
    const best = min === Math.min(...GROUP.map((g) => g[1]));
    const [back, text] = best ? ['#05261A', '#9BE15D'] : name === 'You' ? ['#006B3E', '#FFFFFF'] : ['#FFFFFF', '#05261A'];
    const map = drawing(
      320,
      176,
      (g) => {
        g.fillStyle = back;
        g.beginPath();
        g.roundRect(6, 6, 308, 164, 44);
        g.fill();
        g.fillStyle = text;
        g.textAlign = 'center';
        g.font = '700 58px Instrument, sans-serif';
        g.fillText(name, 160, 76);
        g.font = '400 50px Instrument, sans-serif';
        g.fillText(min < 60 ? `${min}m` : `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m`, 160, 138);
      },
      renderer,
    );
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map, toneMapped: false, depthWrite: false }));
    tag.position.set(standing(n), FLOOR + (min / 4) * THICK + 0.42, 0);
    crowd.add(tag);
    return tag;
  });
  // What a partner gets, over the arch: the app's own words.
  const alert = new THREE.Sprite(
    new THREE.SpriteMaterial({
      toneMapped: false,
      depthWrite: false,
      map: drawing(
        760,
        200,
        (g) => {
          g.fillStyle = '#FFFFFF';
          g.beginPath();
          g.roundRect(6, 6, 748, 188, 52);
          g.fill();
          g.fillStyle = '#006B3E';
          g.textAlign = 'left';
          g.font = '700 42px Instrument, sans-serif';
          g.fillText('Stillbeing', 48, 80);
          g.fillStyle = '#05261A';
          g.font = '400 50px Instrument, sans-serif';
          g.fillText("Asha missed today's goal", 48, 146);
          g.fillStyle = '#4B6358';
          g.font = '400 38px Instrument, sans-serif';
          g.textAlign = 'right';
          g.fillText('now', 712, 78);
        },
        renderer,
      ),
    }),
  );
  crowd.add(alert);
  // The days, beside the week of hours.
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const daysLook = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    map: drawing(
      96,
      7 * 96,
      (g) => {
        g.fillStyle = '#05261A';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '700 46px Instrument, sans-serif';
        days.forEach((d, i) => g.fillText(d, 48, 48 + i * 96));
      },
      renderer,
    ),
  });
  const dayNames = new THREE.Mesh(new THREE.PlaneGeometry(DAY, 7 * DAY), daysLook);
  crowd.add(dayNames);
  const star = appPhone(renderer);
  scene.add(star.phone);

  const m = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const pos2 = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const turn2 = new THREE.Quaternion();
  const e = new THREE.Euler();
  const size = new THREE.Vector3();
  const ink = new THREE.Color('#05261A');
  const pale = new THREE.Color('#ffffff');
  const inkGlass = new THREE.Color('#0E3B2A');
  const line = document.querySelector('#line path');
  const shownAt = [];
  let p = -1;

  return {
    scene,
    cam,
    fit(vw, vh) {
      cam.aspect = vw / vh;
      // Ten units from top to bottom, and never less than what a formation needs across on a computer.
      const tall = stacked.matches ? 10 : Math.max(9.6, 15.4 / (vw / vh));
      cam.position.set(0, 0, tall / 2 / Math.tan((16 * Math.PI) / 180));
      cam.updateProjectionMatrix();
    },
    update({ dt, t, still }) {
      // Asked once, before anything is changed: later in the frame the browser would have to work it all out again.
      const scrolled = scrollY;
      const goal = chapter(scrolled);
      p = p < 0 ? goal : still ? Math.round(goal) : p + (goal - p) * (1 - Math.exp(-dt * 6));
      const from = Math.min(LAST - 1, Math.floor(p));
      const k = p - from;
      const quiet = p / LAST;
      const now = still ? 0 : t;
      const phone = stacked.matches ? 1 : 0;

      const ease = still ? 1 : 1 - Math.exp(-dt * 9);
      for (const key of ['now', 'goal']) week[key] += (picked[key] - week[key]) * ease;
      daysLook.opacity = smooth(0.3, 0.05, Math.abs(p - 1));
      dayNames.visible = daysLook.opacity > 0;
      dayNames.position.x = (week.now / 2) * -0.56 - 0.34;

      paintSky(p, LAST);
      // Near the end the phones lose their colour too.
      const fade = smooth(LAST - 2.4, LAST, p);
      bodyLook.color.copy(ink).lerp(pale, fade);
      bodyLook.roughness = 0.34 + fade * 0.3;
      dark.value.copy(inkGlass).lerp(pale, fade * 0.9);
      table.material.opacity = smooth(STAIR - 0.6, STAIR, p) * (1 - smooth(0.2, 0.6, 1 - Math.abs(p - LEAGUE))) * 0.26;
      table.visible = table.material.opacity > 0;
      last.visible = p > LAST - 0.2;
      last.scale.setScalar(1.6 * smooth(LAST - 0.2, LAST - 0.01, p) || 0.001);

      // The big phone rises into the middle of them, shows the app, and leaves.
      if (p > APPS[0] - 1.6) star.load(wake);
      const [start, end] = RUNS.find((run) => p < run[1] + 0.7) ?? RUNS.at(-1);
      const here = smooth(start - 0.65, start, p) * (1 - smooth(end + 0.1, end + 0.65, p));
      star.phone.visible = here > 0.001;
      if (star.phone.visible) {
        const [x, y, s] = STAR[phone];
        const side = sections[start].classList.contains('right') ? -1 : 1;
        const at = clamp(p, start, end);
        star.show(APPS.indexOf(Math.round(at)));
        star.phone.scale.setScalar(s * (0.55 + 0.45 * here));
        star.phone.position.set(x * side, y + (here - 1) * (p < start ? 9 : -9) + Math.sin(now * 0.7) * 0.05, 0);
        star.phone.rotation.set(
          0.03 + Math.sin(now * 0.5) * 0.015,
          -0.3 * side + (at - start) * TAU + Math.sin(now * 0.4) * 0.06,
          0.02 * side,
          'YXZ',
        );
      }
      const ping = smooth(0.25, 0.02, Math.abs(p - LEAGUE - 1));
      alert.visible = ping > 0.01;
      alert.scale.set(3.8 * ping, ping, 1);
      alert.position.set(0, 1.75 + Math.sin(now * 0.9) * 0.05, 0);
      names.forEach((tag, n) => {
        const up = smooth(0.25 + n * 0.04, 0.02, Math.abs(p - LEAGUE + 1));
        tag.visible = up > 0.01;
        tag.scale.set(1.09 * up, 0.6 * up, 1);
      });

      // On a phone the words leave before they cross it.
      crossing.forEach((el, n) => {
        const seen = phone ? smooth(0.6, 0.8, (ends[n] - scrolled) / high).toFixed(2) : '1.00';
        if (seen !== shownAt[n]) el.style.opacity = shownAt[n] = seen;
      });

      const a = PLACES[from][phone];
      const b = PLACES[from + 1][phone];
      crowd.position.set(mix(a[0], b[0], k), mix(a[1], b[1], k), 0);
      const sway = (1 - quiet) * 0.12;
      crowd.rotation.set(mix(a[2], b[2], k), mix(a[3], b[3], k) + Math.sin(now * 0.4) * sway + Math.sin(k * Math.PI) * 0.35, 0);
      crowd.scale.setScalar(mix(a[4], b[4], k));

      for (let i = 0; i < N; i++) {
        const late = chance(i, 5) * 0.42;
        const go = smooth(late, late + 0.58, k);
        let s = 0;
        let on = 0;
        if (go < 1) {
          WAYS[from](i, now);
          pos.set(o.x, o.y, o.z);
          turn.setFromEuler(e.set(o.a, o.b, o.c, 'YXZ'));
          s = o.s * (1 - go);
          on = o.on * (1 - go);
        }
        if (go > 0) {
          WAYS[from + 1](i, now);
          pos2.set(o.x, o.y, o.z);
          turn2.setFromEuler(e.set(o.a, o.b, o.c, 'YXZ'));
          s += o.s * go;
          on += o.on * go;
          if (go < 1) {
            pos.lerp(pos2, go);
            turn.slerp(turn2, go);
            // On the way they swing out a little, less and less down the page.
            const arc = Math.sin(go * Math.PI) * (1.7 - quiet * 1.4);
            pos.x += (chance(i, 6) - 0.5) * arc;
            pos.y += (chance(i, 7) - 0.5) * arc;
            pos.z += chance(i, 8) * arc;
          } else {
            pos.copy(pos2);
            turn.copy(turn2);
          }
        }
        m.compose(pos, turn, size.setScalar(Math.max(s, 0.0001)));
        bodies.setMatrixAt(i, m);
        screens.setMatrixAt(i, m);
        cell[i * 3 + 2] = on;
      }
      bodies.instanceMatrix.needsUpdate = screens.instanceMatrix.needsUpdate = cells.needsUpdate = true;

      // The line in the header: noise at the top, flat at the end.
      const loud = Math.pow(1 - clamp(quiet), 1.4) * 17;
      let d = '';
      for (let i = 0; i <= 120; i += small.matches ? 2 : 1) {
        const x = i * 5;
        const v = Math.sin(i * 0.9 + now * 7) * 0.5 + Math.sin(i * 2.3 - now * 11) * 0.32 + Math.sin(i * 0.23 + now * 2) * 0.4;
        d += `${i ? 'L' : 'M'}${x} ${(20 + v * loud * Math.sin((i / 120) * Math.PI)).toFixed(1)}`;
      }
      line.setAttribute('d', d);
      // Not there yet: go on, also when only scrolling moves things.
      return Math.abs(goal - p) > 0.002 || Math.abs(picked.now - week.now) + Math.abs(picked.goal - week.goal) > 0.01;
    },
  };
}

measure();
addEventListener('resize', measure);
new ResizeObserver(measure).observe(document.body);
document.fonts.ready.then(measure);

/** The letters and photos the scene is drawn with, but never longer than this: then it goes on without them. */
const inTime = (ms, ...all) => Promise.race([Promise.allSettled(all), new Promise((done) => setTimeout(done, ms))]);

async function show() {
  const canvas = document.getElementById('gl');
  const view = {};
  const engine = createEngine(canvas, view);
  await inTime(4000, document.fonts.load('400 20px Instrument'), document.fonts.load('700 20px Instrument'), loadPhotos());
  Object.assign(view, build(engine.renderer, await feedPicture(engine.renderer), engine.wake));
  await engine.start();
  onPick(engine.wake);
  // The picture in the first section looks the same as this first moment, so nobody sees the change.
  document.documentElement.classList.add('live');
  performance.mark('shown');
  window.stage = engine;
}

show().catch((err) => {
  // No 3D on this device: the words, the pictures and the colours still tell the story.
  console.warn(err);
  const paint = () => paintSky(chapter(), LAST);
  addEventListener('scroll', paint, { passive: true });
  paint();
});
