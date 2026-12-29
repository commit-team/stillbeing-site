/* global Image, performance, setTimeout */
// What the phones show: 32 screens of a made-up social feed. No real apps, people or brands.
import { drawing, small } from './lib/engine.js';

const W = 256;
const H = 512;
const TAU = Math.PI * 2;

const fill = (g, c) => ((g.fillStyle = c), g.fill());
const disc = (g, x, y, r, c) => (g.beginPath(), g.arc(x, y, r, 0, TAU), fill(g, c));
const oval = (g, x, y, a, b, c, turn = 0) => (g.beginPath(), g.ellipse(x, y, a, b, turn, 0, TAU), fill(g, c));
const box = (g, x, y, w, h, r, c) => (g.beginPath(), g.roundRect(x, y, w, h, r), fill(g, c));
const poly = (g, pts, c) => (g.beginPath(), pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)), g.closePath(), fill(g, c));
const down = (g, y0, y1, ...cs) => {
  const q = g.createLinearGradient(0, y0, 0, y1);
  cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c));
  return q;
};
const ball = (g, x, y, r, ...cs) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c));
  return q;
};
/** Light that fades out from a point. The colour is "r,g,b". */
const glow = (g, x, y, r, rgb, a = 1) => {
  g.fillStyle = ball(g, x, y, r, `rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.35})`, `rgba(${rgb},0)`);
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
const sky = (g, ...cs) => ((g.fillStyle = down(g, 0, H, ...cs)), g.fillRect(-20, -20, W + 40, H + 40));
/** The same dice every time. */
const dice = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Head and shoulders, seen from the front. */
function person(g, x, y, k, { skin, dark, hair, top, long = false, smile = true }) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  if (long) box(g, -62, -66, 124, 190, 58, hair);
  box(g, -20, 40, 40, 60, 16, dark);
  g.beginPath();
  g.moveTo(-118, 240);
  g.bezierCurveTo(-114, 116, -70, 100, -22, 86);
  g.quadraticCurveTo(0, 108, 22, 86);
  g.bezierCurveTo(70, 100, 114, 116, 118, 240);
  fill(g, down(g, 80, 240, top[0], top[1]));
  oval(g, 0, 0, 48, 60, ball(g, -12, -14, 84, skin, skin, dark));
  g.beginPath();
  g.moveTo(-54, 10);
  g.bezierCurveTo(-66, -86, 60, -96, 54, 10);
  g.bezierCurveTo(46, -22, 26, -36, -2, -32);
  g.bezierCurveTo(-30, -30, -46, -16, -54, 10);
  fill(g, hair);
  for (const s of [-1, 1]) {
    oval(g, s * 18, 2, 7.5, 5, '#fff');
    disc(g, s * 18, 2, 4.2, '#2a1812');
    disc(g, s * 18 + 1.5, 0.5, 1.3, '#fff');
    g.lineWidth = 3.6;
    g.lineCap = 'round';
    g.strokeStyle = hair;
    g.beginPath();
    g.arc(s * 18, 6, 15, Math.PI * 1.25, Math.PI * 1.75);
    g.stroke();
    glow(g, s * 27, 20, 14, '240,110,100', 0.45);
  }
  g.strokeStyle = dark;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 12, 6, 0.4, Math.PI - 0.4);
  g.stroke();
  g.beginPath();
  if (smile) {
    g.arc(0, 26, 15, 0.1, Math.PI - 0.1);
    g.closePath();
    fill(g, '#fff');
    g.strokeStyle = '#b8443f';
    g.stroke();
  } else oval(g, 0, 34, 8, 5, '#c04a4a');
  g.restore();
}

/** The photos and videos. Each fills the whole screen; a photo post shows its middle. */
const SHOTS = {
  beach(g) {
    sky(g, '#3b2a78', '#c2447f', '#ff8a4c', '#ffd27a', '#ffd27a');
    glow(g, 128, 268, 190, '255,236,170', 0.9);
    disc(g, 128, 268, 40, '#fff6d2');
    g.fillStyle = down(g, 290, 420, '#e9755a', '#6b2f73', '#2c1c58');
    g.fillRect(0, 290, W, 150);
    const r = dice(7);
    for (let i = 0; i < 46; i++) {
      const y = 294 + r() * 116;
      const w = 12 + (y - 290) * 0.4 * r();
      box(g, 128 + (r() - 0.5) * (30 + (y - 290) * 0.9) - w / 2, y, w, 2.4, 1, 'rgba(255,236,180,.75)');
    }
    g.beginPath();
    g.moveTo(0, 408);
    g.bezierCurveTo(80, 386, 160, 436, W, 402);
    g.lineTo(W, H);
    g.lineTo(0, H);
    fill(g, down(g, 400, H, '#57305f', '#1d1236'));
    for (const [x, y, k] of [
      [34, 190, 1],
      [212, 236, 0.72],
    ]) {
      g.strokeStyle = '#1a1030';
      g.lineWidth = 9 * k;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - 18 * k, 430);
      g.quadraticCurveTo(x - 14 * k, 300, x, y);
      g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3;
        g.lineWidth = 7 * k;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          x + Math.cos(a) * 44 * k,
          y + Math.sin(a) * 30 * k - 24 * k,
          x + Math.cos(a) * 78 * k,
          y + Math.sin(a) * 46 * k + 16 * k,
        );
        g.stroke();
      }
    }
  },
  peaks(g) {
    sky(g, '#2f7fd6', '#8cc7f2', '#e6f4fb', '#e6f4fb');
    const range = (y, c, light, pts) => {
      poly(g, [[-10, H], ...pts.map(([x, h]) => [x, y - h]), [W + 10, H]], c);
      pts.forEach(([x, h], i) => {
        if (h < 80) return;
        const n = pts[i + 1] ?? [x + 60, 0];
        poly(
          g,
          [
            [x, y - h],
            [x + (n[0] - x) * 0.55, y - h + (h - n[1]) * 0.55],
            [x + 10, y - h * 0.62],
            [x + 2, y - h * 0.7],
            [x - 16, y - h * 0.58],
            [x - 24, y - h * 0.72],
          ],
          light,
        );
      });
    };
    range(300, '#7f9cc0', '#f4f9ff', [
      [-10, 40],
      [44, 124],
      [92, 60],
      [150, 168],
      [208, 70],
      [250, 118],
      [270, 60],
    ]);
    range(312, '#476a93', '#e7f1fb', [
      [-10, 90],
      [30, 40],
      [86, 96],
      [130, 30],
      [196, 92],
      [266, 24],
    ]);
    g.fillStyle = '#1f4d3f';
    for (let i = 0; i < 34; i++)
      poly(
        g,
        [
          [i * 8 - 8, 318],
          [i * 8, 280 - ((i * 37) % 22)],
          [i * 8 + 8, 318],
        ],
        i % 2 ? '#1f4d3f' : '#28604c',
      );
    g.fillStyle = down(g, 314, H, '#4aa3c4', '#1c6b96', '#0d3d63');
    g.fillRect(0, 314, W, 200);
    for (let i = 0; i < 26; i++) box(g, (i * 71) % 230, 326 + i * 7, 26 + ((i * 13) % 30), 2, 1, 'rgba(255,255,255,.28)');
    poly(
      g,
      [
        [78, 404],
        [178, 404],
        [160, 424],
        [96, 424],
      ],
      '#c8432f',
    );
    poly(
      g,
      [
        [78, 404],
        [178, 404],
        [174, 410],
        [82, 410],
      ],
      '#f0785c',
    );
    disc(g, 126, 372, 9, '#d99a72');
    box(g, 113, 380, 26, 26, 9, '#ffc93d');
  },
  city(g) {
    sky(g, '#0a0c2b', '#2a1a5c', '#8a2f7c', '#e0567a');
    const r = dice(19);
    for (let i = 0; i < 12; i++) {
      const w = 26 + r() * 26;
      const h = 130 + r() * 200;
      const x = i * 23 - 14;
      g.fillStyle = down(g, 430 - h, 430, '#1a1740', '#0d0b26');
      g.fillRect(x, 430 - h, w, h + 90);
      for (let y = 438 - h; y < 420; y += 11)
        for (let q = x + 5; q < x + w - 5; q += 8) if (r() > 0.48) box(g, q, y, 4, 6, 0.5, r() > 0.3 ? '#ffd98a' : '#8fd7ff');
    }
    g.fillStyle = down(g, 400, H, '#191436', '#07060f');
    g.fillRect(0, 418, W, 100);
    for (let i = 0; i < 26; i++)
      glow(g, r() * W, 396 + r() * 100, 9 + r() * 17, ['255,90,110', '255,206,110', '110,190,255', '255,120,220'][i % 4], 0.75);
  },
  cat(g) {
    sky(g, '#f7c7a8', '#efa386', '#b96a63');
    glow(g, 40, 90, 170, '255,244,214', 0.9);
    oval(g, 128, 470, 118, 130, ball(g, 110, 410, 150, '#f3a550', '#d97a2c'));
    poly(
      g,
      [
        [46, 236],
        [54, 130],
        [122, 196],
      ],
      '#e28a38',
    );
    poly(
      g,
      [
        [210, 236],
        [202, 130],
        [134, 196],
      ],
      '#e28a38',
    );
    poly(
      g,
      [
        [62, 212],
        [66, 156],
        [104, 196],
      ],
      '#f7b9a4',
    );
    poly(
      g,
      [
        [194, 212],
        [190, 156],
        [152, 196],
      ],
      '#f7b9a4',
    );
    oval(g, 128, 270, 92, 80, ball(g, 108, 240, 120, '#ffbf6c', '#f3a550', '#dc7f30'));
    g.strokeStyle = '#c26420';
    g.lineCap = 'round';
    g.lineWidth = 8;
    for (const [a, b, c, d] of [
      [128, 196, 128, 226],
      [106, 200, 110, 224],
      [150, 200, 146, 224],
      [40, 266, 62, 270],
      [42, 290, 64, 288],
      [216, 266, 194, 270],
      [214, 290, 192, 288],
    ]) {
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(c, d);
      g.stroke();
    }
    oval(g, 128, 312, 44, 30, '#fff1dc');
    for (const x of [92, 164]) {
      oval(g, x, 266, 21, 22, '#3b2412');
      oval(g, x, 266, 18, 19, ball(g, x, 272, 22, '#d9ef7a', '#7fae3a'));
      oval(g, x, 266, 9, 16, '#140c08');
      disc(g, x - 5, 257, 5, '#fff');
    }
    poly(
      g,
      [
        [118, 294],
        [138, 294],
        [128, 305],
      ],
      '#e2737a',
    );
    g.strokeStyle = '#6b3a20';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(118, 306, 10, 0, Math.PI * 0.9);
    g.moveTo(148, 306);
    g.arc(138, 306, 10, 0, Math.PI * 0.9);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.9)';
    g.lineWidth = 2;
    for (const s of [-1, 1])
      for (const n of [-1, 0, 1]) {
        g.beginPath();
        g.moveTo(128 + s * 36, 308 + n * 7);
        g.lineTo(128 + s * 104, 304 + n * 20);
        g.stroke();
      }
  },
  dog(g) {
    sky(g, '#7ccaf5', '#c4ecff', '#8fd06b', '#4c9a3e');
    for (let i = 0; i < 9; i++) glow(g, (i * 67) % W, 250 + ((i * 41) % 70), 36, '230,255,190', 0.5);
    oval(g, 128, 480, 98, 120, down(g, 380, H, '#fdf6ea', '#d8c3a5'));
    oval(g, 44, 262, 27, 66, down(g, 200, 330, '#9a6236', '#6d4020'), 0.24);
    oval(g, 212, 262, 27, 66, down(g, 200, 330, '#9a6236', '#6d4020'), -0.24);
    oval(g, 128, 262, 78, 84, ball(g, 112, 230, 120, '#d79a5e', '#c08248', '#935c2e'));
    oval(g, 128, 236, 17, 62, '#fdf3e2');
    oval(g, 128, 304, 47, 40, ball(g, 120, 292, 56, '#ffffff', '#f3e4cd'));
    for (const x of [92, 164]) {
      disc(g, x, 250, 13, '#25150d');
      disc(g, x - 4, 245, 4.5, '#fff');
    }
    oval(g, 128, 284, 18, 13, '#20140f');
    oval(g, 123, 279, 6, 3, 'rgba(255,255,255,.5)');
    g.beginPath();
    g.moveTo(108, 312);
    g.quadraticCurveTo(128, 324, 148, 312);
    g.bezierCurveTo(150, 366, 106, 366, 108, 312);
    fill(g, down(g, 310, 360, '#f0717d', '#ff9ba0'));
    box(g, 70, 366, 116, 17, 8, '#e8433f');
    disc(g, 128, 388, 11, '#ffd257');
  },
  pizza(g) {
    sky(g, '#6b4128', '#4f2d1b', '#3a1f13');
    for (let i = 0; i < 9; i++) box(g, -10, i * 62, 280, 3, 0, 'rgba(0,0,0,.28)');
    disc(g, 134, 266, 124, 'rgba(0,0,0,.35)');
    disc(g, 128, 256, 122, ball(g, 128, 256, 122, '#eeb765', '#e0a04e', '#a8642a'));
    disc(g, 128, 256, 102, '#cf3e22');
    disc(g, 128, 256, 97, ball(g, 104, 220, 130, '#ffe08a', '#ffc75a', '#eb9a3c'));
    const r = dice(5);
    for (let i = 0; i < 20; i++) glow(g, 128 + (r() - 0.5) * 150, 256 + (r() - 0.5) * 150, 15, '255,248,214', 0.75);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4;
      const d = 18 + i * 6.4;
      const [x, y] = [128 + Math.cos(a) * d, 256 + Math.sin(a) * d];
      disc(g, x + 1.5, y + 2.5, 17, 'rgba(110,30,10,.4)');
      disc(g, x, y, 16.5, ball(g, x - 5, y - 6, 24, '#e2553c', '#a92a1c'));
    }
    for (let i = 0; i < 9; i++)
      oval(
        g,
        128 + Math.cos(i * 1.7 + 1) * (24 + i * 6),
        256 + Math.sin(i * 1.7 + 1) * (24 + i * 6),
        14,
        7,
        i % 2 ? '#3f8f3a' : '#55a848',
        i,
      );
    g.strokeStyle = 'rgba(120,60,20,.55)';
    g.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(128 - Math.cos(i * 0.785) * 118, 256 - Math.sin(i * 0.785) * 118);
      g.lineTo(128 + Math.cos(i * 0.785) * 118, 256 + Math.sin(i * 0.785) * 118);
      g.stroke();
    }
  },
  coffee(g) {
    sky(g, '#f4e6d6', '#ead4bd', '#d9b99a');
    poly(
      g,
      [
        [0, 90],
        [256, 20],
        [256, 56],
        [0, 130],
      ],
      'rgba(255,255,255,.55)',
    );
    box(g, 150, 60, 130, 120, 6, '#fff');
    for (let i = 0; i < 6; i++) box(g, 164, 78 + i * 15, 80, 4, 2, '#cfc3b7');
    disc(g, 122, 282, 114, 'rgba(90,50,20,.22)');
    disc(g, 118, 270, 112, ball(g, 90, 230, 150, '#ffffff', '#f3ece4', '#d5c7b8'));
    box(g, 190, 254, 60, 32, 16, '#f6efe7');
    disc(g, 118, 270, 80, '#fffdfa');
    disc(g, 118, 270, 71, ball(g, 104, 250, 90, '#c98d55', '#a8683a', '#6e3d1f'));
    for (let i = 0; i < 4; i++) {
      const k = 1 - i * 0.22;
      g.beginPath();
      g.moveTo(118, 270 + 48 * k);
      g.bezierCurveTo(118 - 78 * k, 270 - 4 * k, 118 - 34 * k, 270 - 58 * k, 118, 270 - 24 * k);
      g.bezierCurveTo(118 + 34 * k, 270 - 58 * k, 118 + 78 * k, 270 - 4 * k, 118, 270 + 48 * k);
      fill(g, i % 2 ? '#b67a48' : '#fff3df');
    }
    for (const [x, y, t] of [
      [42, 420, 0.4],
      [72, 440, 1.2],
      [56, 456, 2],
    ])
      oval(g, x, y, 13, 9, '#5d3219', t);
  },
  dance(g) {
    sky(g, '#24104f', '#5a1c8c', '#b52a92');
    glow(g, 60, 150, 170, '255,70,170', 0.75);
    glow(g, 210, 210, 160, '60,160,255', 0.75);
    g.strokeStyle = '#ffe9fb';
    g.lineWidth = 9;
    g.beginPath();
    g.arc(128, 200, 92, 0, TAU);
    g.stroke();
    glow(g, 128, 200, 150, '255,190,250', 0.35);
    g.fillStyle = down(g, 420, H, '#421370', '#180730');
    g.fillRect(0, 428, W, 90);
    oval(g, 128, 440, 84, 13, 'rgba(0,0,0,.4)');
    const limb = (c, w, ...p) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
      g.stroke();
    };
    limb('#2f6bff', 30, [118, 306], [92, 362], [104, 426]);
    limb('#2f6bff', 30, [138, 306], [178, 350], [166, 422]);
    limb('#fff', 17, [92, 434], [112, 434]);
    limb('#fff', 17, [160, 432], [182, 432]);
    limb('#b97850', 17, [98, 220], [56, 188], [70, 126]);
    limb('#b97850', 17, [156, 222], [204, 226], [220, 168]);
    g.beginPath();
    g.moveTo(94, 208);
    g.lineTo(162, 210);
    g.lineTo(156, 312);
    g.lineTo(100, 312);
    fill(g, down(g, 200, 312, '#ffe14d', '#ff9d2e'));
    disc(g, 126, 146, 38, '#2a1430');
    oval(g, 130, 168, 25, 31, ball(g, 124, 160, 38, '#d7966a', '#b97850'));
    box(g, 102, 128, 56, 17, 8, '#ff4f7b');
    disc(g, 121, 168, 3.2, '#26120c');
    disc(g, 141, 168, 3.2, '#26120c');
    g.beginPath();
    g.arc(131, 176, 10, 0.1, Math.PI - 0.1);
    fill(g, '#fff');
  },
  selfie(g) {
    sky(g, '#ffd9e2', '#f7a8bd', '#c3699a');
    glow(g, 200, 90, 180, '255,250,230', 0.95);
    for (let i = 0; i < 7; i++) glow(g, (i * 83) % W, 60 + ((i * 59) % 190), 24, '255,255,255', 0.5);
    person(g, 128, 236, 1.42, { skin: '#f0bb93', dark: '#cc875f', hair: '#4a2618', top: ['#7fd8c4', '#38a08c'], long: true });
  },
  friends(g) {
    sky(g, '#ffcf6b', '#ff9d5c', '#e8605c');
    glow(g, 128, 90, 200, '255,250,210', 0.85);
    person(g, 176, 226, 1.06, { skin: '#8f5a3a', dark: '#673c24', hair: '#17100e', top: ['#4a7dff', '#2849b8'] });
    person(g, 78, 262, 1.14, { skin: '#d99a6c', dark: '#ad6f45', hair: '#241510', top: ['#ffffff', '#d6dbe8'], long: true });
  },
  concert(g) {
    sky(g, '#120a3a', '#3b1173', '#b01f84', '#ff5d6c');
    for (const [x, a, c] of [
      [40, -0.3, '110,190,255'],
      [100, 0.12, '255,120,220'],
      [160, -0.14, '255,220,130'],
      [220, 0.32, '120,255,210'],
    ]) {
      g.save();
      g.translate(x, 20);
      g.rotate(a);
      g.fillStyle = down(g, 0, 380, `rgba(${c},.75)`, `rgba(${c},0)`);
      g.beginPath();
      g.moveTo(-6, 0);
      g.lineTo(6, 0);
      g.lineTo(58, 380);
      g.lineTo(-58, 380);
      g.fill();
      g.restore();
      glow(g, x, 20, 36, '255,255,255', 0.95);
    }
    glow(g, 128, 330, 130, '255,220,190', 0.85);
    const r = dice(31);
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 9; i++) {
        const x = i * 32 - 8 + r() * 14 + row * 8;
        const y = 372 + row * 38 + r() * 12;
        const c = ['#4c1552', '#2c0d3c', '#12061f'][row];
        disc(g, x, y, 15, c);
        box(g, x - 21, y + 12, 42, 120, 18, c);
        if (r() > 0.5) {
          g.strokeStyle = c;
          g.lineWidth = 10;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x + 14, y + 26);
          g.lineTo(x + 18 + r() * 10, y - 42);
          g.stroke();
        }
      }
  },
  football(g) {
    sky(g, '#0f2f57', '#2c6ea3', '#2c6ea3');
    for (const x of [50, 206]) {
      glow(g, x, 80, 90, '255,255,235', 0.95);
      box(g, x - 22, 68, 44, 20, 4, '#fff');
    }
    const r = dice(3);
    for (let i = 0; i < 300; i++) disc(g, r() * W, 160 + r() * 70, 3, ['#e8584f', '#f3f0e6', '#ffc94d', '#5a87c9', '#2b3c63'][i % 5]);
    for (let i = 0; i < 7; i++) {
      g.fillStyle = i % 2 ? '#3fa64a' : '#4dba57';
      g.fillRect(0, 232 + i * 42, W, 42);
    }
    g.strokeStyle = 'rgba(255,255,255,.9)';
    g.lineWidth = 5;
    g.strokeRect(58, 172, 140, 74);
    g.lineWidth = 1;
    for (let i = 1; i < 14; i++) {
      g.beginPath();
      g.moveTo(58 + i * 10, 172);
      g.lineTo(58 + i * 10, 246);
      g.moveTo(58, 172 + i * 5.3);
      g.lineTo(198, 172 + i * 5.3);
      g.stroke();
    }
    oval(g, 132, 432, 60, 11, 'rgba(0,50,10,.4)');
    disc(g, 128, 372, 57, ball(g, 108, 348, 84, '#ffffff', '#f1f3f6', '#a9b2bf'));
    const five = (x, y, k, t) =>
      poly(
        g,
        Array.from({ length: 5 }, (_, i) => [x + Math.sin((i / 5) * TAU + t) * k, y - Math.cos((i / 5) * TAU + t) * k]),
        '#1b2230',
      );
    g.save();
    g.beginPath();
    g.arc(128, 372, 57, 0, TAU);
    g.clip();
    five(128, 372, 20, 0.2);
    for (let i = 0; i < 5; i++) five(128 + Math.sin((i / 5) * TAU + 0.2) * 52, 372 - Math.cos((i / 5) * TAU + 0.2) * 52, 18, 0.2 + Math.PI);
    g.restore();
  },
  car(g) {
    sky(g, '#1f2a63', '#8b4a92', '#ff8b6b', '#ffcf8a');
    glow(g, 128, 268, 120, '255,240,190', 0.95);
    poly(
      g,
      [
        [0, 290],
        [52, 236],
        [110, 282],
        [170, 226],
        [256, 288],
        [256, 330],
        [0, 330],
      ],
      '#5b3a78',
    );
    g.fillStyle = '#3c2a50';
    g.fillRect(0, 300, W, 220);
    poly(
      g,
      [
        [108, 300],
        [148, 300],
        [300, H],
        [-44, H],
      ],
      '#2a2838',
    );
    for (let i = 0; i < 5; i++)
      poly(
        g,
        [
          [127 - i, 306 + i * i * 9],
          [129 + i, 306 + i * i * 9],
          [131 + i * 2, 318 + i * i * 12],
          [125 - i * 2, 318 + i * i * 12],
        ],
        '#ffe3a1',
      );
    oval(g, 128, 446, 98, 14, 'rgba(0,0,0,.45)');
    g.beginPath();
    g.moveTo(66, 372);
    g.lineTo(86, 328);
    g.quadraticCurveTo(128, 318, 170, 328);
    g.lineTo(190, 372);
    fill(g, down(g, 320, 372, '#ff6a52', '#c92f35'));
    poly(
      g,
      [
        [78, 368],
        [92, 336],
        [164, 336],
        [178, 368],
      ],
      down(g, 336, 368, '#ffc59a', '#51365f'),
    );
    box(g, 38, 366, 180, 66, 20, down(g, 366, 432, '#ff5648', '#a81f2d'));
    box(g, 48, 426, 30, 24, 7, '#14121c');
    box(g, 178, 426, 30, 24, 7, '#14121c');
    box(g, 48, 382, 42, 13, 6, '#ffdada');
    box(g, 166, 382, 42, 13, 6, '#ffdada');
    glow(g, 68, 388, 36, '255,90,80', 0.9);
    glow(g, 188, 388, 36, '255,90,80', 0.9);
    box(g, 102, 400, 52, 18, 3, '#f7f3e8');
  },
  cake(g) {
    sky(g, '#c9f0ea', '#8fd9d0', '#ffd0dc');
    for (let i = 0; i < 14; i++) box(g, (i * 53) % W, 40 + ((i * 47) % 150), 9, 9, 2, ['#ff6f91', '#ffd257', '#5a8dff', '#fff'][i % 4]);
    oval(g, 128, 420, 112, 24, '#fff');
    oval(g, 128, 414, 100, 19, '#e3eef0');
    box(g, 48, 300, 160, 112, 14, down(g, 300, 412, '#f9b6c6', '#e8829d'));
    box(g, 48, 346, 160, 12, 0, '#fff5e8');
    box(g, 72, 222, 112, 84, 12, down(g, 222, 306, '#fff7ea', '#f3dcc0'));
    for (const [x, y, w, n] of [
      [48, 298, 160, 8],
      [72, 220, 112, 6],
    ])
      for (let i = 0; i < n; i++) box(g, x + (i * w) / n, y, w / n + 1, 24 + ((i * 17) % 22), 10, y > 250 ? '#7a3f2a' : '#ff8fa8');
    for (let i = 0; i < 5; i++) {
      box(g, 85 + i * 20, 186, 7, 36, 2, ['#5a8dff', '#ffd257', '#ff6f91', '#54c7a0', '#a77bff'][i]);
      glow(g, 88.5 + i * 20, 176, 20, '255,214,110', 0.95);
      oval(g, 88.5 + i * 20, 176, 4, 8, '#fff3c0');
    }
  },
  game(g) {
    sky(g, '#43c3ff', '#a5e8ff', '#ffe9b0', '#ffe9b0');
    for (const [x, y, k] of [
      [50, 110, 1],
      [196, 150, 0.8],
    ])
      for (const d of [-26, 0, 26]) disc(g, x + d * k, y - (d ? 0 : 10), 21 * k, '#fff');
    poly(
      g,
      [
        [0, 250],
        [60, 210],
        [130, 246],
        [200, 200],
        [256, 240],
        [256, 300],
        [0, 300],
      ],
      '#6fcf74',
    );
    poly(
      g,
      [
        [78, 262],
        [178, 262],
        [330, H],
        [-74, H],
      ],
      '#c98d5a',
    );
    for (const k of [-1, 1])
      poly(
        g,
        [
          [128 + k * 16, 262],
          [128 + k * 18, 262],
          [128 + k * 78, H],
          [128 + k * 68, H],
        ],
        '#8f5d38',
      );
    for (let i = 0; i < 6; i++) {
      const q = 0.4 + i * 0.14;
      disc(g, 128 - 25 - i * i * 1.7, 278 + i * i * 6.4, 8 * q + 3, '#d88a12');
      disc(g, 127 - 25 - i * i * 1.7, 277 + i * i * 6.4, 7 * q + 2, '#ffd84a');
    }
    box(g, 158, 300, 54, 46, 6, '#e94f4a');
    box(g, 158, 316, 54, 12, 0, '#fff');
    oval(g, 128, 446, 34, 8, 'rgba(70,30,10,.4)');
    box(g, 108, 404, 15, 40, 7, '#2a3f8f');
    box(g, 134, 396, 15, 40, 7, '#2a3f8f');
    box(g, 102, 344, 52, 66, 18, down(g, 344, 410, '#ff7a3c', '#e4491f'));
    box(g, 110, 352, 36, 40, 10, '#3b2b73');
    disc(g, 128, 326, 25, '#f0b98c');
    g.beginPath();
    g.arc(128, 323, 27, Math.PI, 0);
    fill(g, '#2f55d4');
  },
  shoe(g) {
    sky(g, '#ffe45c', '#ffc933', '#ffa51f');
    disc(g, 128, 256, 104, 'rgba(255,255,255,.45)');
    oval(g, 128, 338, 108, 15, 'rgba(120,60,0,.35)');
    g.save();
    g.translate(128, 262);
    g.rotate(-0.16);
    g.beginPath();
    g.moveTo(-98, 48);
    g.lineTo(-92, -34);
    g.quadraticCurveTo(-66, -26, -46, -54);
    g.lineTo(-10, -40);
    g.quadraticCurveTo(18, -4, 62, 6);
    g.quadraticCurveTo(102, 16, 100, 48);
    fill(g, down(g, -54, 48, '#ffffff', '#dfe5ee'));
    g.beginPath();
    g.moveTo(-98, 48);
    g.lineTo(-94, 0);
    g.quadraticCurveTo(-60, 8, -44, 48);
    fill(g, '#ff4f6d');
    g.beginPath();
    g.moveTo(-34, 48);
    g.quadraticCurveTo(0, 6, 44, 2);
    g.quadraticCurveTo(16, 22, 4, 48);
    fill(g, '#3767ff');
    g.strokeStyle = '#26304a';
    g.lineWidth = 5;
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(-34 + i * 15, -36 + i * 11);
      g.lineTo(-14 + i * 15, -46 + i * 12);
      g.stroke();
    }
    box(g, -102, 44, 206, 24, 12, '#fff');
    box(g, -102, 58, 206, 11, 5, '#26304a');
    g.restore();
  },
};

/** Photos of people who do not exist, and how far down the picture the faces are. Until one has loaded, its drawing is shown. */
const PHOTOS = { selfie: ['dinner', 0.38], friends: ['friends', 0.41], shoe: ['shopping', 0.21] };
const photos = {};
/** Fills the screen from `y0`, `tall` high, and keeps the faces in view. */
const shoot =
  (name) =>
  (g, y0 = 0, tall = H) => {
    const img = photos[name];
    if (!img) return SHOTS[name](g);
    const k = Math.max(W / img.width, tall / img.height);
    const high = img.height * k;
    const y = Math.min(0, Math.max(tall - high, tall * 0.4 - high * PHOTOS[name][1]));
    g.drawImage(img, (W - img.width * k) / 2, y0 + y, img.width * k, high);
  };
export const loadPhotos = () =>
  Promise.all(
    Object.entries(PHOTOS).map(async ([name, [file]]) => {
      const img = new Image();
      img.src = `img/feed/${file}.jpg`;
      await img.decode().then(
        () => (photos[name] = img),
        () => {},
      );
    }),
  );

const FACES = ['#ff7a59', '#4a7dff', '#ffc93d', '#c061e8', '#2fb79a', '#ff5c8a'];
/** A small round picture of someone, with a coloured ring when they have a story. */
function avatar(g, x, y, r, n, ring) {
  if (ring) {
    const q = g.createLinearGradient(x - r, y + r, x + r, y - r);
    ['#ffb02e', '#ff3d77', '#a03cf0'].forEach((c, i) => q.addColorStop(i / 2, c));
    disc(g, x, y, r + 4, q);
    disc(g, x, y, r + 1.8, '#fff');
  }
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.clip();
  g.fillStyle = FACES[n % 6];
  g.fillRect(x - r, y - r, r * 2, r * 2);
  disc(g, x, y + r * 0.95, r * 0.72, '#fff');
  disc(g, x, y - r * 0.12, r * 0.44, ['#f0bb93', '#8f5a3a', '#d99a6c'][n % 3]);
  g.beginPath();
  g.arc(x, y - r * 0.2, r * 0.47, Math.PI, 0);
  fill(g, ['#2a1812', '#17100e', '#5b3018'][(n + 1) % 3]);
  g.restore();
}

function heart(g, x, y, k, c, line) {
  g.beginPath();
  g.moveTo(x, y + 10 * k);
  g.bezierCurveTo(x - 22 * k, y - 4 * k, x - 10 * k, y - 18 * k, x, y - 6 * k);
  g.bezierCurveTo(x + 10 * k, y - 18 * k, x + 22 * k, y - 4 * k, x, y + 10 * k);
  if (!line) return fill(g, c);
  g.strokeStyle = c;
  g.lineWidth = 2.6;
  g.stroke();
}
function bubble(g, x, y, k, c, line) {
  g.beginPath();
  g.arc(x, y, 11 * k, Math.PI * 0.8, Math.PI * 2.55);
  g.lineTo(x - 11 * k, y + 12 * k);
  g.closePath();
  if (!line) return fill(g, c);
  g.strokeStyle = c;
  g.lineWidth = 2.6;
  g.lineJoin = 'round';
  g.stroke();
}
function send(g, x, y, k, c, line) {
  g.beginPath();
  [
    [-12, -9],
    [13, -10],
    [-1, 13],
    [-3, 1],
  ].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * k, y + b * k));
  g.closePath();
  if (!line) return fill(g, c);
  g.strokeStyle = c;
  g.lineWidth = 2.6;
  g.lineJoin = 'round';
  g.stroke();
}
const glass = (g, x, y, c) => {
  g.strokeStyle = c;
  g.lineWidth = 2.8;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(x - 2, y - 2, 8, 0, TAU);
  g.moveTo(x + 4, y + 4);
  g.lineTo(x + 10, y + 10);
  g.stroke();
};
const someone = (g, x, y, c) => {
  disc(g, x, y - 5, 5.5, c);
  g.beginPath();
  g.arc(x, y + 12, 10, Math.PI, 0);
  fill(g, c);
};
const say = (g, text, x, y, size, c, weight = 700) => (
  (g.font = `${weight} ${size}px Instrument, sans-serif`),
  (g.fillStyle = c),
  g.fillText(text, x, y)
);

/** The four kinds of screen. */
const KINDS = {
  video(g, shot, n, words) {
    shot(g);
    g.fillStyle = down(g, 330, 470, 'rgba(0,0,0,0)', 'rgba(0,0,0,.7)');
    g.fillRect(0, 330, W, 140);
    g.fillStyle = down(g, 0, 90, 'rgba(0,0,0,.4)', 'rgba(0,0,0,0)');
    g.fillRect(0, 0, W, 90);
    say(g, 'Following', 52, 60, 17, 'rgba(255,255,255,.7)');
    say(g, 'For You', 146, 60, 17, '#fff');
    box(g, 162, 67, 26, 3, 1.5, '#fff');
    avatar(g, 230, 226, 16, n);
    disc(g, 230, 243, 7, '#ff2d55');
    box(g, 226, 242, 8, 2, 1, '#fff');
    box(g, 229, 239, 2, 8, 1, '#fff');
    heart(g, 230, 280, 1.15, n % 3 ? '#fff' : '#ff3158');
    bubble(g, 230, 320, 1.1, '#fff');
    poly(
      g,
      [
        [222, 346],
        [238, 346],
        [238, 368],
        [230, 361],
        [222, 368],
      ],
      n % 2 ? '#ffd23f' : '#fff',
    );
    send(g, 230, 394, 0.95, '#fff');
    disc(g, 230, 434, 14, '#15151c');
    disc(g, 230, 434, 6, FACES[(n + 2) % 6]);
    box(g, 14, 416, 82, 9, 4.5, '#fff');
    say(g, words, 14, 448, 18, '#fff');
    g.fillStyle = '#000';
    g.fillRect(0, 464, W, 48);
    box(g, 0, 463, 50 + ((n * 47) % 150), 2.5, 0, '#fff');
    poly(
      g,
      [
        [14, 486],
        [26, 475],
        [38, 486],
        [34, 486],
        [34, 497],
        [18, 497],
        [18, 486],
      ],
      '#fff',
    );
    glass(g, 78, 484, '#9a9aa2');
    box(g, 108, 475, 40, 23, 7, '#fff');
    box(g, 122, 485.5, 12, 2.5, 1, '#000');
    box(g, 126.8, 480.5, 2.5, 12, 1, '#000');
    bubble(g, 180, 486, 0.8, '#9a9aa2', true);
    someone(g, 228, 486, '#9a9aa2');
  },
  post(g, shot, n, words) {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) avatar(g, 32 + i * 52, 62, 18, n + i, true);
    avatar(g, 25, 107, 11, n + 2, true);
    box(g, 44, 102, 82, 9, 4.5, '#20242c');
    for (let i = 0; i < 3; i++) disc(g, 226 + i * 7, 107, 2.2, '#20242c');
    g.save();
    g.beginPath();
    g.rect(0, 126, W, 268);
    g.clip();
    shot(g, 126, 268);
    g.restore();
    heart(g, 26, 416, 1.05, n % 2 ? '#ff3158' : '#20242c', !(n % 2));
    bubble(g, 62, 414, 0.95, '#20242c', true);
    send(g, 98, 414, 0.85, '#20242c', true);
    g.strokeStyle = '#20242c';
    g.lineWidth = 2.6;
    g.lineJoin = 'round';
    g.beginPath();
    [
      [222, 404],
      [238, 404],
      [238, 426],
      [230, 418],
      [222, 426],
    ].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
    g.closePath();
    g.stroke();
    say(g, words, 14, 453, 18, '#20242c');
    box(g, 0, 468, W, 1.5, 0, '#e3e6ea');
    poly(
      g,
      [
        [16, 489],
        [28, 478],
        [40, 489],
        [36, 489],
        [36, 500],
        [20, 500],
        [20, 489],
      ],
      '#20242c',
    );
    glass(g, 77, 487, '#20242c');
    g.strokeStyle = '#20242c';
    g.beginPath();
    g.roundRect(117, 478, 22, 22, 6);
    g.moveTo(128, 484);
    g.lineTo(128, 494);
    g.moveTo(123, 489);
    g.lineTo(133, 489);
    g.stroke();
    g.beginPath();
    g.roundRect(168, 478, 22, 22, 6);
    g.stroke();
    poly(
      g,
      [
        [176, 484],
        [176, 494],
        [184, 489],
      ],
      '#20242c',
    );
    avatar(g, 230, 489, 11, n + 4);
  },
  // A picture sent to a friend, with a strip of words across it.
  story(g, shot, n, words) {
    shot(g);
    g.fillStyle = down(g, 0, 110, 'rgba(0,0,0,.45)', 'rgba(0,0,0,0)');
    g.fillRect(0, 0, W, 110);
    avatar(g, 28, 60, 15, n);
    glass(g, 64, 59, '#fff');
    disc(g, 226, 60, 16, 'rgba(0,0,0,.35)');
    g.strokeStyle = '#fff';
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(226, 60, 7, 0.6, TAU - 0.5);
    g.stroke();
    g.fillStyle = 'rgba(0,0,0,.55)';
    g.fillRect(0, 336, W, 34);
    g.font = '700 20px Instrument, sans-serif';
    say(g, words, (W - g.measureText(words).width) / 2, 360, 20, '#fff', 400);
    g.strokeStyle = '#fff';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(128, 424, 29, 0, TAU);
    g.stroke();
    disc(g, 62, 424, 16, 'rgba(0,0,0,.35)');
    avatar(g, 62, 424, 12, n + 1);
    disc(g, 194, 424, 16, 'rgba(0,0,0,.35)');
    heart(g, 194, 426, 0.7, '#fff');
    g.fillStyle = '#000';
    g.fillRect(0, 472, W, 40);
    bubble(g, 48, 490, 0.8, '#9a9aa2', true);
    disc(g, 128, 490, 9, '#ffe14d');
    someone(g, 206, 490, '#9a9aa2');
  },
  live(g, shot, n) {
    shot(g);
    g.fillStyle = down(g, 330, H, 'rgba(0,0,0,0)', 'rgba(0,0,0,.65)');
    g.fillRect(0, 330, W, H - 330);
    avatar(g, 30, 58, 15, n, true);
    box(g, 188, 44, 54, 27, 8, '#ff2d55');
    say(g, 'LIVE', 197, 64, 18, '#fff');
    for (let i = 0; i < 3; i++) {
      avatar(g, 27, 392 + i * 32, 11, n + i + 1);
      box(g, 46, 380 + i * 32, 70 + ((n * 31 + i * 43) % 60), 23, 11, 'rgba(255,255,255,.88)');
    }
    for (let i = 0; i < 6; i++)
      heart(g, 222 + Math.sin(i * 1.9 + n) * 15, 476 - i * 42, 1.15 - i * 0.12, ['#ff3158', '#ffc93d', '#ff7ac8'][i % 3]);
  },
};

// Shot, kind, words. Neighbours differ in both.
const FEED = [
  ['beach', 'video', 'wait for it...'],
  ['cat', 'post', 'monday face'],
  ['dance', 'video', 'part 1 of 40'],
  ['pizza', 'story', 'so hungry'],
  ['selfie', 'live'],
  ['peaks', 'post', 'take me back'],
  ['game', 'video', 'one more try'],
  ['shoe', 'post', 'new drop'],
  ['concert', 'story', 'last night!!'],
  ['dog', 'video', 'he said hello'],
  ['coffee', 'post', 'slow morning'],
  ['city', 'video', 'POV: 2 AM'],
  ['friends', 'story', 'miss you all'],
  ['football', 'video', 'watch till the end'],
  ['cake', 'post', 'best day ever'],
  ['car', 'video', 'just one more'],
  ['selfie', 'post', 'golden hour'],
  ['pizza', 'video', '3 step dinner'],
  ['cat', 'live'],
  ['beach', 'post', 'no filter'],
  ['football', 'story', 'what a goal'],
  ['dance', 'live'],
  ['dog', 'post', 'good boy'],
  ['concert', 'video', 'sound on'],
  ['shoe', 'video', 'link below'],
  ['friends', 'post', 'my people'],
  ['peaks', 'video', 'keep scrolling'],
  ['cake', 'story', 'make a wish'],
  ['car', 'post', 'night drive'],
  ['coffee', 'video', 'you need this'],
  ['city', 'story', 'still awake'],
  ['game', 'live'],
];

const pause = () => new Promise((done) => setTimeout(done));

/** All 32 screens in one picture, 8 across and 4 down. Drawn a few at a time, so that the page never stops answering. */
export async function feedPicture(renderer) {
  // On a phone they are shown smaller, so less is enough.
  const k = small.matches ? 0.75 : 1;
  let g;
  const map = drawing(W * 8 * k, H * 4 * k, (ctx) => (g = ctx), renderer);
  let since = performance.now();
  for (const [n, [shot, kind, words]] of FEED.entries()) {
    g.save();
    g.scale(k, k);
    g.translate((n % 8) * W, Math.floor(n / 8) * H);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    KINDS[kind](g, shoot(shot), n, words);
    // The camera in the glass.
    box(g, 98, 12, 60, 17, 8.5, '#05060a');
    g.restore();
    if (performance.now() - since > 10) {
      await pause();
      since = performance.now();
    }
  }
  map.needsUpdate = true;
  return map;
}
