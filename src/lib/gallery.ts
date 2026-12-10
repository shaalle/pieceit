/**
 * Built-in gallery: every artwork is generated locally on a canvas from a fixed seed,
 * so the game works offline and never depends on external image URLs.
 * Drawing code is resolution-independent (all coordinates are fractions of S).
 */
import { mulberry32, type Rng } from './puzzle';
import { canvasToBlob } from './image';

export type Category = 'Nature' | 'Animals' | 'Architecture' | 'Space' | 'Abstract' | 'Landscapes';
export const CATEGORIES: Category[] = ['Nature', 'Animals', 'Architecture', 'Space', 'Abstract', 'Landscapes'];

type Ctx = CanvasRenderingContext2D;
type Draw = (ctx: Ctx, S: number, rng: Rng) => void;

export interface Artwork {
  id: string;
  title: string;
  category: Category;
  seed: number;
  draw: Draw;
}

const rand = (rng: Rng, a: number, b: number) => a + (b - a) * rng();
const pick = <T,>(rng: Rng, arr: readonly T[]) => arr[Math.floor(rng() * arr.length)];

function linear(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function radial(ctx: Ctx, x: number, y: number, r: number, stops: [number, string][]) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function fill(ctx: Ctx, style: string | CanvasGradient, S: number) {
  ctx.fillStyle = style;
  ctx.fillRect(0, 0, S, S);
}
function circle(ctx: Ctx, x: number, y: number, r: number, style: string | CanvasGradient) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fillStyle = style;
  ctx.fill();
}
function poly(ctx: Ctx, pts: [number, number][], style: string, S = 1) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S)));
  ctx.closePath();
  ctx.fillStyle = style;
  ctx.fill();
}
function ridge(rng: Rng) {
  const waves = Array.from({ length: 5 }, (_, i) => ({ f: (i + 1) * rand(rng, 1.2, 2.6), a: rand(rng, 0.2, 1) / (i + 1), p: rand(rng, 0, 6.28) }));
  return (x: number) => waves.reduce((s, w) => s + Math.sin(x * w.f * Math.PI + w.p) * w.a, 0);
}
function stars(ctx: Ctx, S: number, rng: Rng, n: number, maxY = 1, alpha = 1) {
  for (let i = 0; i < n; i++) {
    const r = rand(rng, 0.3, 1.6) * (S / 800);
    circle(ctx, rng() * S, rng() * S * maxY, r, `rgba(255,255,255,${(rand(rng, 0.3, 1) * alpha).toFixed(2)})`);
  }
}
function hsl(h: number, s: number, l: number, a = 1) {
  return `hsla(${h},${s}%,${l}%,${a})`;
}

/* ---------------- Landscapes ---------------- */

const sunsetPeaks: Draw = (ctx, S, rng) => {
  fill(ctx, linear(ctx, 0, 0, 0, S, [[0, '#2a1250'], [0.35, '#8e3b8a'], [0.6, '#f0727a'], [0.8, '#ffb36b']]), S);
  stars(ctx, S, rng, 120, 0.3, 0.7);
  circle(ctx, 0.64 * S, 0.56 * S, 0.34 * S, radial(ctx, 0.64 * S, 0.56 * S, 0.34 * S, [[0, 'rgba(255,230,160,0.8)'], [1, 'rgba(255,200,120,0)']]));
  circle(ctx, 0.64 * S, 0.56 * S, 0.1 * S, '#fff1c9');
  const layers = ['#c45a8c', '#9a3f86', '#6f2c78', '#4a1f62', '#2c1444'];
  layers.forEach((col, i) => {
    const r = ridge(rng);
    const base = 0.5 + i * 0.1;
    const amp = 0.09 - i * 0.008;
    ctx.beginPath();
    ctx.moveTo(0, S);
    for (let x = 0; x <= 1.001; x += 0.005) ctx.lineTo(x * S, (base + r(x) * amp) * S);
    ctx.lineTo(S, S);
    ctx.fillStyle = col;
    ctx.fill();
  });
  ctx.strokeStyle = 'rgba(40,10,40,0.7)';
  ctx.lineWidth = S / 400;
  for (let i = 0; i < 7; i++) {
    const x = rand(rng, 0.15, 0.55) * S, y = rand(rng, 0.2, 0.42) * S, w = rand(rng, 0.012, 0.022) * S;
    ctx.beginPath();
    ctx.moveTo(x - w, y - w * 0.4);
    ctx.quadraticCurveTo(x - w / 2, y - w * 0.7, x, y);
    ctx.quadraticCurveTo(x + w / 2, y - w * 0.7, x + w, y - w * 0.4);
    ctx.stroke();
  }
};

const lavenderFields: Draw = (ctx, S, rng) => {
  fill(ctx, linear(ctx, 0, 0, 0, S * 0.55, [[0, '#7fb8f0'], [0.7, '#cfe3f7'], [1, '#ffe3c4']]), S);
  for (let i = 0; i < 6; i++) {
    const cx = rand(rng, 0, 1) * S, cy = rand(rng, 0.06, 0.32) * S;
    for (let k = 0; k < 6; k++) circle(ctx, cx + rand(rng, -0.08, 0.08) * S, cy + rand(rng, -0.015, 0.02) * S, rand(rng, 0.025, 0.05) * S, 'rgba(255,255,255,0.75)');
  }
  const r1 = ridge(rng);
  ctx.beginPath();
  ctx.moveTo(0, S);
  for (let x = 0; x <= 1.001; x += 0.01) ctx.lineTo(x * S, (0.5 + r1(x) * 0.03) * S);
  ctx.lineTo(S, S);
  ctx.fillStyle = '#8fae8b';
  ctx.fill();
  const vx = 0.5 * S, vy = 0.54 * S;
  ctx.fillStyle = '#6e8f4e';
  ctx.fillRect(0, vy, S, S - vy);
  const rows = 22;
  for (let i = 0; i < rows; i++) {
    const a = -0.6 * S + (i / rows) * 2.2 * S;
    const b = -0.6 * S + ((i + 0.55) / rows) * 2.2 * S;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    ctx.lineTo(a, S);
    ctx.lineTo(b, S);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, vy, 0, S, [[0, '#9b7fd1'], [1, i % 2 ? '#7c3aed' : '#6d28d9']]);
    ctx.fill();
  }
  for (let i = 0; i < 500; i++) {
    const y = vy + Math.pow(rng(), 1.6) * (S - vy);
    const t = (y - vy) / (S - vy);
    circle(ctx, rng() * S, y, (0.002 + t * 0.006) * S, hsl(rand(rng, 260, 285), 70, rand(rng, 55, 75), 0.8));
  }
  // lone tree
  const tx = 0.76 * S, ty = 0.53 * S;
  ctx.fillStyle = '#3b2a1e';
  ctx.fillRect(tx - 0.006 * S, ty - 0.06 * S, 0.012 * S, 0.07 * S);
  for (let k = 0; k < 9; k++) circle(ctx, tx + rand(rng, -0.04, 0.04) * S, ty - rand(rng, 0.06, 0.11) * S, rand(rng, 0.025, 0.04) * S, pick(rng, ['#2f5d34', '#3b6e3c', '#294f2c']));
};

/* ---------------- Nature ---------------- */

const forestMist: Draw = (ctx, S, rng) => {
  fill(ctx, linear(ctx, 0, 0, 0, S, [[0, '#f8e9d2'], [0.4, '#bfe0d7'], [1, '#2f6b66']]), S);
  circle(ctx, 0.3 * S, 0.22 * S, 0.08 * S, 'rgba(255,248,230,0.95)');
  const layers = 6;
  for (let L = 0; L < layers; L++) {
    const t = L / (layers - 1);
    const base = (0.42 + t * 0.55) * S;
    const col = hsl(170 - t * 20, 30 + t * 20, 70 - t * 55);
    ctx.fillStyle = col;
    ctx.fillRect(0, base, S, S - base);
    const count = 14 - L;
    for (let i = 0; i < count; i++) {
      const x = ((i + rand(rng, -0.3, 0.3)) / (count - 1)) * S;
      const h = rand(rng, 0.14, 0.26) * S * (0.7 + t * 0.6);
      const w = h * rand(rng, 0.32, 0.42);
      for (let k = 0; k < 4; k++) {
        const yTop = base - h + (k * h) / 4.6;
        const ww = (w * (k + 1.2)) / 4.2;
        poly(ctx, [[x / S, yTop / S], [(x + ww) / S, (yTop + h * 0.42) / S], [(x - ww) / S, (yTop + h * 0.42) / S]], col, S);
      }
      ctx.fillRect(x - w * 0.04, base - h * 0.2, w * 0.08, h * 0.25);
    }
    ctx.fillStyle = linear(ctx, 0, base - 0.08 * S, 0, base + 0.03 * S, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(240,250,245,0.38)']]);
    ctx.fillRect(0, base - 0.08 * S, S, 0.11 * S);
  }
};

const bloom: Draw = (ctx, S, rng) => {
  fill(ctx, radial(ctx, 0.5 * S, 0.5 * S, 0.75 * S, [[0, '#fff4e0'], [0.6, '#ffd6e5'], [1, '#c084fc']]), S);
  for (let i = 0; i < 26; i++) {
    const x = rng() * S, y = rng() * S, r = rand(rng, 0.02, 0.05) * S, hue = rand(rng, 260, 360);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      circle(ctx, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.55, hsl(hue, 70, 78, 0.9));
    }
    circle(ctx, x, y, r * 0.35, '#fbbf24');
  }
  const cx = 0.5 * S, cy = 0.5 * S;
  const rings = [
    { n: 14, len: 0.42, wid: 0.11, c1: '#7c3aed', c2: '#c4b5fd' },
    { n: 14, len: 0.34, wid: 0.1, c1: '#db2777', c2: '#f9a8d4' },
    { n: 12, len: 0.25, wid: 0.085, c1: '#f97316', c2: '#fed7aa' },
    { n: 10, len: 0.17, wid: 0.07, c1: '#f59e0b', c2: '#fef3c7' },
  ];
  rings.forEach((ring, ri) => {
    for (let i = 0; i < ring.n; i++) {
      const a = (i / ring.n) * Math.PI * 2 + ri * 0.22;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(ring.len * S * 0.55, 0, ring.len * S * 0.5, ring.wid * S * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = linear(ctx, 0, 0, ring.len * S, 0, [[0, ring.c1], [1, ring.c2]]);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = S / 500;
      ctx.beginPath();
      ctx.moveTo(ring.len * S * 0.12, 0);
      ctx.lineTo(ring.len * S * 0.95, 0);
      ctx.stroke();
      ctx.restore();
    }
  });
  circle(ctx, cx, cy, 0.1 * S, '#78350f');
  for (let i = 0; i < 260; i++) {
    const r = Math.sqrt(i / 260) * 0.095 * S;
    const a = i * 2.39996;
    circle(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.0045 * S, i % 3 ? '#fbbf24' : '#fde68a');
  }
};

/* ---------------- Animals ---------------- */

const fox: Draw = (ctx, S, rng) => {
  fill(ctx, linear(ctx, 0, 0, S, S, [[0, '#0f766e'], [1, '#134e4a']]), S);
  for (let i = 0; i < 40; i++) {
    ctx.save();
    ctx.translate(rng() * S, rng() * S);
    ctx.rotate(rng() * 6.28);
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.05 * S, 0.018 * S, 0, 0, Math.PI * 2);
    ctx.fillStyle = pick(rng, ['#14b8a6', '#2dd4bf', '#0d9488', '#f59e0b', '#fbbf24']) + '88';
    ctx.fill();
    ctx.restore();
  }
  // body/chest
  poly(ctx, [[0.2, 1], [0.32, 0.78], [0.5, 0.86], [0.68, 0.78], [0.8, 1]], '#c2410c', S);
  poly(ctx, [[0.36, 1], [0.42, 0.84], [0.5, 0.88], [0.58, 0.84], [0.64, 1]], '#fff7ed', S);
  // ears
  poly(ctx, [[0.2, 0.1], [0.4, 0.34], [0.17, 0.44]], '#ea580c', S);
  poly(ctx, [[0.8, 0.1], [0.6, 0.34], [0.83, 0.44]], '#ea580c', S);
  poly(ctx, [[0.23, 0.19], [0.35, 0.34], [0.21, 0.39]], '#431407', S);
  poly(ctx, [[0.77, 0.19], [0.65, 0.34], [0.79, 0.39]], '#431407', S);
  // facets
  const head: [number, number][] = [[0.17, 0.44], [0.4, 0.34], [0.5, 0.3], [0.6, 0.34], [0.83, 0.44], [0.9, 0.57], [0.66, 0.7], [0.5, 0.88], [0.34, 0.7], [0.1, 0.57]];
  const c: [number, number] = [0.5, 0.5];
  const shades = ['#f97316', '#ea580c', '#fb923c', '#c2410c', '#f97316', '#fdba74', '#ea580c', '#fb923c', '#f97316', '#c2410c'];
  head.forEach((p, i) => poly(ctx, [c, p, head[(i + 1) % head.length]], shades[i], S));
  poly(ctx, [[0.5, 0.3], [0.45, 0.5], [0.5, 0.56], [0.55, 0.5]], '#fdba74', S);
  // cheeks
  poly(ctx, [[0.1, 0.57], [0.34, 0.7], [0.5, 0.88], [0.4, 0.64]], '#fff7ed', S);
  poly(ctx, [[0.1, 0.57], [0.4, 0.64], [0.28, 0.6]], '#fde7d4', S);
  poly(ctx, [[0.9, 0.57], [0.66, 0.7], [0.5, 0.88], [0.6, 0.64]], '#ffedd5', S);
  poly(ctx, [[0.9, 0.57], [0.6, 0.64], [0.72, 0.6]], '#fff7ed', S);
  // eyes
  poly(ctx, [[0.31, 0.5], [0.39, 0.47], [0.43, 0.53], [0.36, 0.55]], '#1c1917', S);
  poly(ctx, [[0.69, 0.5], [0.61, 0.47], [0.57, 0.53], [0.64, 0.55]], '#1c1917', S);
  circle(ctx, 0.385 * S, 0.5 * S, 0.008 * S, '#fff');
  circle(ctx, 0.615 * S, 0.5 * S, 0.008 * S, '#fff');
  // nose
  poly(ctx, [[0.455, 0.8], [0.545, 0.8], [0.5, 0.87]], '#1c1917', S);
};

const koiPond: Draw = (ctx, S, rng) => {
  fill(ctx, radial(ctx, 0.45 * S, 0.4 * S, 0.9 * S, [[0, '#38bdf8'], [0.5, '#0e7490'], [1, '#082f49']]), S);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 9; i++) {
    const x = rng() * S, y = rng() * S;
    for (let k = 1; k <= 3; k++) {
      ctx.lineWidth = S / 700;
      ctx.beginPath();
      ctx.arc(x, y, k * 0.035 * S, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const fish = (x: number, y: number, ang: number, sc: number, patches: string) => {
    ctx.save();
    ctx.translate(x * S, y * S);
    ctx.rotate(ang);
    ctx.scale(sc * S, sc * S);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0.02, 0.03, 0.13, 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    // tail
    ctx.beginPath();
    ctx.moveTo(-0.1, 0);
    ctx.quadraticCurveTo(-0.2, -0.07, -0.24, -0.06);
    ctx.quadraticCurveTo(-0.19, 0, -0.24, 0.06);
    ctx.quadraticCurveTo(-0.2, 0.07, -0.1, 0);
    ctx.fillStyle = 'rgba(255,237,213,0.85)';
    ctx.fill();
    // fins
    ctx.beginPath();
    ctx.ellipse(0.04, -0.05, 0.04, 0.015, -0.6, 0, Math.PI * 2);
    ctx.ellipse(0.04, 0.05, 0.04, 0.015, 0.6, 0, Math.PI * 2);
    ctx.fill();
    // body
    const body = new Path2D();
    body.ellipse(0, 0, 0.13, 0.045, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fff7ed';
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    for (let i = 0; i < 4; i++) circle(ctx, rand(rng, -0.1, 0.12), rand(rng, -0.04, 0.04), rand(rng, 0.02, 0.045), patches);
    ctx.restore();
    circle(ctx, 0.1, -0.02, 0.008, '#111');
    circle(ctx, 0.1, 0.02, 0.008, '#111');
    ctx.restore();
  };
  fish(0.32, 0.3, 0.5, 1.6, '#f97316');
  fish(0.7, 0.62, 3.6, 1.9, '#dc2626');
  fish(0.35, 0.78, -0.4, 1.3, '#f59e0b');
  fish(0.78, 0.22, 2.4, 1.1, '#ea580c');
  // lily pads
  for (let i = 0; i < 6; i++) {
    const x = rng() * S, y = rng() * S, r = rand(rng, 0.05, 0.09) * S, a = rng() * 6.28;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, a + 0.35, a + Math.PI * 2 - 0.05);
    ctx.closePath();
    ctx.fillStyle = pick(rng, ['#16a34a', '#15803d', '#22c55e']);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = S / 600;
    ctx.stroke();
    if (rng() < 0.5) {
      for (let p = 0; p < 8; p++) {
        const pa = (p / 8) * 6.28;
        circle(ctx, x + Math.cos(pa) * r * 0.2, y + Math.sin(pa) * r * 0.2, r * 0.2, '#fbcfe8');
      }
      circle(ctx, x, y, r * 0.12, '#fde047');
    }
  }
};

/* ---------------- Architecture ---------------- */

const nightCity: Draw = (ctx, S, rng) => {
  fill(ctx, linear(ctx, 0, 0, 0, S, [[0, '#0b1026'], [0.55, '#3b2a6b'], [0.7, '#e76f8a'], [1, '#1e1b4b']]), S);
  stars(ctx, S, rng, 160, 0.45);
  circle(ctx, 0.78 * S, 0.16 * S, 0.06 * S, '#fef3c7');
  circle(ctx, 0.8 * S, 0.15 * S, 0.055 * S, '#121534');
  const horizon = 0.72 * S;
  const layer = (n: number, hMin: number, hMax: number, color: string, lit: number) => {
    let x = -0.02 * S;
    while (x < S) {
      const w = rand(rng, 0.05, 0.11) * S * (n / 3);
      const h = rand(rng, hMin, hMax) * S;
      ctx.fillStyle = color;
      ctx.fillRect(x, horizon - h, w, h);
      if (rng() < 0.3) ctx.fillRect(x + w * 0.45, horizon - h - 0.04 * S, w * 0.08, 0.04 * S);
      const cols = Math.max(2, Math.floor(w / (0.018 * S)));
      const rows = Math.floor(h / (0.026 * S));
      for (let r = 1; r < rows; r++)
        for (let c = 0; c < cols; c++)
          if (rng() < lit) {
            ctx.fillStyle = pick(rng, ['#fde68a', '#fcd34d', '#fbbf24', '#e0f2fe']);
            ctx.fillRect(x + (c + 0.3) * (w / cols), horizon - h + r * 0.026 * S, (w / cols) * 0.45, 0.012 * S);
          }
      x += w + rand(rng, 0, 0.01) * S;
    }
  };
  layer(3, 0.15, 0.3, '#2e2560', 0.12);
  layer(3, 0.08, 0.42, '#1a1640', 0.28);
  layer(4, 0.05, 0.18, '#0f0c29', 0.35);
  // water reflection
  ctx.save();
  ctx.translate(0, 2 * horizon);
  ctx.scale(1, -1);
  ctx.globalAlpha = 0.35;
  ctx.drawImage(ctx.canvas, 0, horizon - 0.28 * S, S, 0.28 * S, 0, horizon - 0.28 * S, S, 0.28 * S);
  ctx.restore();
  ctx.fillStyle = 'rgba(15,12,41,0.55)';
  ctx.fillRect(0, horizon, S, S - horizon);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(253,230,138,${rand(rng, 0.1, 0.4).toFixed(2)})`;
    ctx.fillRect(rng() * S, horizon + rng() * (S - horizon), rand(rng, 0.02, 0.08) * S, S / 400);
  }
};

const pastelRow: Draw = (ctx, S, rng) => {
  fill(ctx, linear(ctx, 0, 0, 0, S, [[0, '#bae6fd'], [0.6, '#e0f2fe']]), S);
  for (let i = 0; i < 4; i++) {
    const cx = rng() * S, cy = rand(rng, 0.05, 0.18) * S;
    for (let k = 0; k < 5; k++) circle(ctx, cx + (k - 2) * 0.03 * S, cy + rand(rng, -0.01, 0.01) * S, rand(rng, 0.02, 0.035) * S, '#ffffffd0');
  }
  const colors = ['#fbcfe8', '#fde68a', '#bbf7d0', '#c7d2fe', '#fed7aa', '#a5f3fc'];
  const street = 0.84 * S;
  const n = 5;
  const w = S / n;
  for (let i = 0; i < n; i++) {
    const x = i * w;
    const h = rand(rng, 0.48, 0.62) * S;
    const top = street - h;
    const col = colors[i % colors.length];
    ctx.fillStyle = col;
    ctx.fillRect(x, top, w, h);
    const roof = rng() < 0.5;
    if (roof) poly(ctx, [[x / S, top / S], [(x + w / 2) / S, (top - 0.12 * S) / S], [(x + w) / S, top / S]], col, S);
    else {
      ctx.fillStyle = col;
      ctx.fillRect(x + w * 0.2, top - 0.05 * S, w * 0.6, 0.05 * S);
      ctx.fillRect(x + w * 0.35, top - 0.09 * S, w * 0.3, 0.04 * S);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x, top, w, 0.012 * S);
    // windows
    const rows = Math.floor((h - 0.14 * S) / (0.1 * S));
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < 2; c++) {
        const wx = x + w * (0.18 + c * 0.42), wy = top + 0.04 * S + r * 0.1 * S;
        ctx.fillStyle = '#fff';
        ctx.fillRect(wx - 0.004 * S, wy - 0.004 * S, w * 0.24 + 0.008 * S, 0.068 * S);
        ctx.fillStyle = pick(rng, ['#1e3a8a', '#334155', '#0f172a']);
        ctx.fillRect(wx, wy, w * 0.24, 0.06 * S);
        ctx.fillStyle = '#fff';
        ctx.fillRect(wx + w * 0.115, wy, 0.004 * S, 0.06 * S);
        if (rng() < 0.4) {
          ctx.fillStyle = '#92400e';
          ctx.fillRect(wx - 0.006 * S, wy + 0.06 * S, w * 0.24 + 0.012 * S, 0.012 * S);
          for (let f = 0; f < 5; f++) circle(ctx, wx + (f + 0.5) * (w * 0.048), wy + 0.058 * S, 0.007 * S, pick(rng, ['#ef4444', '#ec4899', '#f59e0b', '#a855f7']));
        }
      }
    // door
    const dx = x + w * 0.36;
    ctx.fillStyle = pick(rng, ['#7c3aed', '#be123c', '#047857', '#1d4ed8', '#b45309']);
    ctx.beginPath();
    ctx.roundRect(dx, street - 0.1 * S, w * 0.28, 0.1 * S, [w * 0.14, w * 0.14, 0, 0]);
    ctx.fill();
    circle(ctx, dx + w * 0.22, street - 0.05 * S, 0.004 * S, '#fde047');
  }
  ctx.fillStyle = '#d6d3d1';
  ctx.fillRect(0, street, S, S - street);
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 24; c++) {
      ctx.fillStyle = pick(rng, ['#a8a29e', '#b8b2ad', '#9c9590', '#c4beb9']);
      ctx.beginPath();
      ctx.roundRect(((c + (r % 2) * 0.5) / 24) * S - 0.01 * S, street + r * 0.027 * S + 0.004 * S, S / 24 - 0.005 * S, 0.022 * S, 0.006 * S);
      ctx.fill();
    }
};

/* ---------------- Space ---------------- */

const ringedPlanet: Draw = (ctx, S, rng) => {
  fill(ctx, '#07051a', S);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = rng() * S, y = rng() * S, r = rand(rng, 0.2, 0.45) * S;
    circle(ctx, x, y, r, radial(ctx, x, y, r, [[0, hsl(pick(rng, [265, 300, 200, 330]), 80, 50, 0.35)], [1, 'rgba(0,0,0,0)']]));
  }
  ctx.globalCompositeOperation = 'source-over';
  stars(ctx, S, rng, 420);
  const cx = 0.5 * S, cy = 0.52 * S, R = 0.23 * S;
  const ring = (front: boolean) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.35);
    for (let k = 0; k < 16; k++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, R * (1.45 + k * 0.045), R * (0.32 + k * 0.01), 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
      ctx.strokeStyle = hsl(30 + k * 4, 60, 60 + (k % 3) * 8, k % 4 === 0 ? 0.25 : 0.6);
      ctx.lineWidth = S / 140;
      ctx.stroke();
    }
    ctx.restore();
  };
  ring(false);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();
  for (let b = 0; b < 14; b++) {
    ctx.fillStyle = hsl(20 + b * 6, 65, 45 + (b % 3) * 10);
    ctx.fillRect(cx - R, cy - R + (b * 2 * R) / 14, 2 * R, (2 * R) / 14 + 1);
  }
  circle(ctx, cx - R * 0.3, cy + R * 0.35, R * 0.12, 'rgba(160,60,40,0.7)');
  fill(ctx, radial(ctx, cx - R * 0.5, cy - R * 0.5, R * 2.1, [[0, 'rgba(255,255,255,0.15)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,10,0.92)']]), S);
  ctx.restore();
  ring(true);
  circle(ctx, 0.18 * S, 0.2 * S, 0.04 * S, '#cbd5e1');
  circle(ctx, 0.19 * S, 0.21 * S, 0.04 * S, 'rgba(7,5,26,0.75)');
};

const galaxy: Draw = (ctx, S, rng) => {
  fill(ctx, radial(ctx, 0.5 * S, 0.5 * S, 0.8 * S, [[0, '#1e1b4b'], [1, '#020010']]), S);
  stars(ctx, S, rng, 300);
  ctx.globalCompositeOperation = 'lighter';
  const cx = 0.5 * S, cy = 0.5 * S;
  const arms = 3;
  for (let i = 0; i < 5200; i++) {
    const arm = i % arms;
    const t = Math.pow(rng(), 0.7);
    const ang = (arm / arms) * Math.PI * 2 + t * 4.4;
    const rad = t * 0.46 * S;
    const spread = (rng() - 0.5 + (rng() - 0.5)) * (0.03 + t * 0.07) * S;
    const x = cx + Math.cos(ang) * rad + Math.cos(ang + 1.57) * spread;
    const y = cy + (Math.sin(ang) * rad + Math.sin(ang + 1.57) * spread) * 0.78;
    const hue = t < 0.3 ? 40 : pick(rng, [220, 260, 300, 330, 200]);
    circle(ctx, x, y, rand(rng, 0.6, 2.2) * (S / 1000), hsl(hue, 80, 70, rand(rng, 0.25, 0.8)));
  }
  circle(ctx, cx, cy, 0.18 * S, radial(ctx, cx, cy, 0.18 * S, [[0, 'rgba(255,240,210,0.95)'], [0.3, 'rgba(255,170,120,0.35)'], [1, 'rgba(120,60,200,0)']]));
  ctx.globalCompositeOperation = 'source-over';
};

/* ---------------- Abstract ---------------- */

const bauhaus: Draw = (ctx, S, rng) => {
  const pal = ['#7c3aed', '#f59e0b', '#ef4444', '#0ea5e9', '#22c55e', '#18181b', '#fde68a', '#ede9fe', '#fb7185'];
  fill(ctx, '#faf9f6', S);
  const n = 6;
  const c = S / n;
  for (let r = 0; r < n; r++)
    for (let k = 0; k < n; k++) {
      const x = k * c, y = r * c;
      const bg = pick(rng, pal);
      let fg = pick(rng, pal);
      if (fg === bg) fg = pal[(pal.indexOf(bg) + 3) % pal.length];
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, c + 1, c + 1);
      ctx.fillStyle = fg;
      const motif = Math.floor(rng() * 6);
      const rot = Math.floor(rng() * 4) * (Math.PI / 2);
      ctx.save();
      ctx.translate(x + c / 2, y + c / 2);
      ctx.rotate(rot);
      ctx.beginPath();
      if (motif === 0) ctx.arc(-c / 2, -c / 2, c, 0, Math.PI / 2);
      else if (motif === 1) ctx.arc(0, 0, c * 0.36, 0, Math.PI * 2);
      else if (motif === 2) ctx.arc(0, c / 2, c / 2, Math.PI, 0);
      else if (motif === 3) {
        ctx.moveTo(-c / 2, c / 2);
        ctx.lineTo(c / 2, c / 2);
        ctx.lineTo(c / 2, -c / 2);
      } else if (motif === 4) for (let s = 0; s < 4; s++) ctx.rect(-c / 2, -c / 2 + s * (c / 4), c, c / 8);
      else {
        ctx.arc(0, 0, c * 0.4, 0, Math.PI * 2);
        ctx.arc(0, 0, c * 0.2, 0, Math.PI * 2, true);
      }
      ctx.fill();
      if (rng() < 0.35) circle(ctx, c * 0.22, -c * 0.22, c * 0.08, pick(rng, pal));
      ctx.restore();
    }
};

const waves: Draw = (ctx, S, rng) => {
  fill(ctx, '#1e1b4b', S);
  const bands = 16;
  for (let b = 0; b < bands; b++) {
    const t = b / bands;
    const amp = rand(rng, 0.02, 0.06);
    const freq = rand(rng, 1.5, 3.5);
    const ph = rng() * 6.28;
    const y0 = (t * 1.15 - 0.08) * S;
    ctx.beginPath();
    ctx.moveTo(0, S);
    for (let x = 0; x <= 1.001; x += 0.005) ctx.lineTo(x * S, y0 + Math.sin(x * freq * Math.PI + ph) * amp * S + Math.sin(x * 9 + ph) * 0.008 * S);
    ctx.lineTo(S, S);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, 0, 0, S, 0, [[0, hsl(260 + t * 90, 75, 30 + t * 35)], [1, hsl(220 + t * 140, 80, 45 + t * 25)]]);
    ctx.fill();
  }
  for (let i = 0; i < 40; i++) circle(ctx, rng() * S, rng() * S, rand(rng, 0.004, 0.018) * S, `rgba(255,255,255,${rand(rng, 0.2, 0.7).toFixed(2)})`);
};

const lowPoly: Draw = (ctx, S, rng) => {
  const n = 12;
  const pts: [number, number][][] = [];
  for (let r = 0; r <= n; r++) {
    pts.push([]);
    for (let c = 0; c <= n; c++) {
      const edgeX = c === 0 || c === n, edgeY = r === 0 || r === n;
      pts[r].push([(c + (edgeX ? 0 : rand(rng, -0.35, 0.35))) / n, (r + (edgeY ? 0 : rand(rng, -0.35, 0.35))) / n]);
    }
  }
  const color = (x: number, y: number) => {
    const h = 250 + x * 70 + Math.sin(y * 5) * 25 - y * 40;
    return hsl(h, 70 + rng() * 10, 45 + y * 20 + rng() * 10 - Math.abs(x - 0.5) * 10);
  };
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const a = pts[r][c], b = pts[r][c + 1], d = pts[r + 1][c], e = pts[r + 1][c + 1];
      const flip = rng() < 0.5;
      const tris: [number, number][][] = flip ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]];
      for (const tri of tris) {
        const mx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, my = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
        const col = color(mx, my);
        poly(ctx, tri, col, S);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  circle(ctx, 0.7 * S, 0.3 * S, 0.12 * S, 'rgba(245,158,11,0.85)');
  circle(ctx, 0.7 * S, 0.3 * S, 0.07 * S, 'rgba(254,243,199,0.9)');
};

const desertDunes: Draw = (ctx, S, rng) => {
  fill(ctx, linear(ctx, 0, 0, 0, S * 0.6, [[0, '#fb923c'], [0.6, '#fdba74'], [1, '#fde68a']]), S);
  circle(ctx, 0.3 * S, 0.3 * S, 0.11 * S, '#fff7ed');
  circle(ctx, 0.3 * S, 0.3 * S, 0.3 * S, radial(ctx, 0.3 * S, 0.3 * S, 0.3 * S, [[0, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]));
  const cols = ['#f59e0b', '#d97706', '#ea7a1a', '#c2410c', '#9a3412'];
  cols.forEach((col, i) => {
    const r = ridge(rng);
    const base = 0.52 + i * 0.1;
    ctx.beginPath();
    ctx.moveTo(0, S);
    for (let x = 0; x <= 1.001; x += 0.005) ctx.lineTo(x * S, (base + r(x) * 0.05) * S);
    ctx.lineTo(S, S);
    ctx.fillStyle = linear(ctx, 0, (base - 0.06) * S, S, (base + 0.1) * S, [[0, col], [1, '#7c2d12']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,237,213,0.35)';
    ctx.lineWidth = S / 500;
    ctx.stroke();
  });
  const cactus = (x: number, y: number, h: number) => {
    ctx.fillStyle = '#365314';
    ctx.beginPath();
    ctx.roundRect((x - 0.012) * S, (y - h) * S, 0.024 * S, h * S, 0.012 * S);
    ctx.roundRect((x - 0.045) * S, (y - h * 0.7) * S, 0.018 * S, h * 0.35 * S, 0.009 * S);
    ctx.roundRect((x - 0.045) * S, (y - h * 0.42) * S, 0.04 * S, 0.016 * S, 0.008 * S);
    ctx.roundRect((x + 0.027) * S, (y - h * 0.8) * S, 0.018 * S, h * 0.4 * S, 0.009 * S);
    ctx.roundRect((x + 0.005) * S, (y - h * 0.45) * S, 0.04 * S, 0.016 * S, 0.008 * S);
    ctx.fill();
  };
  cactus(0.72, 0.8, 0.2);
  cactus(0.18, 0.9, 0.14);
};

const jellyfish: Draw = (ctx, S, rng) => {
  fill(ctx, linear(ctx, 0, 0, 0, S, [[0, '#0c4a6e'], [0.5, '#172554'], [1, '#020617']]), S);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = 'rgba(186,230,253,0.05)';
    ctx.beginPath();
    const x = rng() * S;
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 0.08 * S, 0);
    ctx.lineTo(x + 0.3 * S, S);
    ctx.lineTo(x + 0.1 * S, S);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter';
  const jelly = (x: number, y: number, r: number, hue: number) => {
    ctx.lineWidth = r * 0.05;
    for (let t = 0; t < 7; t++) {
      const tx = x + (t / 6 - 0.5) * r * 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, y);
      const ph = rng() * 6;
      for (let k = 0; k <= 20; k++) ctx.lineTo(tx + Math.sin(k * 0.6 + ph) * r * 0.12, y + (k / 20) * r * rand(rng, 2.2, 3.2));
      ctx.strokeStyle = hsl(hue, 90, 70, 0.45);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.8, 0, Math.PI, 0);
    ctx.quadraticCurveTo(x, y + r * 0.25, x - r, y);
    ctx.fillStyle = radial(ctx, x, y - r * 0.3, r * 1.2, [[0, hsl(hue, 100, 85, 0.95)], [0.6, hsl(hue, 90, 60, 0.6)], [1, hsl(hue, 90, 50, 0.1)]]);
    ctx.fill();
    circle(ctx, x, y - r * 0.2, r * 2, radial(ctx, x, y - r * 0.2, r * 2, [[0, hsl(hue, 100, 70, 0.25)], [1, 'rgba(0,0,0,0)']]));
  };
  jelly(0.33 * S, 0.3 * S, 0.12 * S, 300);
  jelly(0.7 * S, 0.45 * S, 0.09 * S, 190);
  jelly(0.5 * S, 0.68 * S, 0.07 * S, 45);
  jelly(0.2 * S, 0.7 * S, 0.05 * S, 160);
  jelly(0.82 * S, 0.15 * S, 0.05 * S, 260);
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 60; i++) {
    const r = rand(rng, 0.002, 0.01) * S;
    const x = rng() * S, y = rng() * S;
    ctx.strokeStyle = 'rgba(224,242,254,0.5)';
    ctx.lineWidth = S / 900;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
};

const aurora: Draw = (ctx, S, rng) => {
  fill(ctx, linear(ctx, 0, 0, 0, S, [[0, '#020617'], [0.6, '#0f172a'], [1, '#1e293b']]), S);
  stars(ctx, S, rng, 260, 0.7);
  ctx.globalCompositeOperation = 'lighter';
  const ribbons = [
    { y: 0.3, hue: 150, amp: 0.08 },
    { y: 0.22, hue: 170, amp: 0.06 },
    { y: 0.36, hue: 290, amp: 0.05 },
  ];
  for (const rb of ribbons) {
    const ph = rng() * 6;
    for (let x = 0; x <= 1; x += 0.004) {
      const yy = (rb.y + Math.sin(x * 5 + ph) * rb.amp + Math.sin(x * 13 + ph) * 0.015) * S;
      const h = (0.12 + Math.sin(x * 7 + ph) * 0.05) * S;
      ctx.fillStyle = linear(ctx, 0, yy - h, 0, yy, [[0, 'rgba(0,0,0,0)'], [0.7, hsl(rb.hue, 90, 55, 0.08)], [1, hsl(rb.hue, 90, 70, 0.22)]]);
      ctx.fillRect(x * S, yy - h, 0.006 * S, h);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  const r = ridge(rng);
  ctx.beginPath();
  ctx.moveTo(0, S);
  for (let x = 0; x <= 1.001; x += 0.005) ctx.lineTo(x * S, (0.6 - Math.abs(r(x)) * 0.1) * S);
  ctx.lineTo(S, S);
  ctx.fillStyle = '#0b1120';
  ctx.fill();
  // lake reflection
  const lake = 0.72 * S;
  ctx.save();
  ctx.translate(0, 2 * lake);
  ctx.scale(1, -1);
  ctx.globalAlpha = 0.4;
  ctx.drawImage(ctx.canvas, 0, lake - 0.55 * S, S, 0.55 * S, 0, lake - 0.55 * S, S, 0.55 * S);
  ctx.restore();
  ctx.fillStyle = 'rgba(2,6,23,0.45)';
  ctx.fillRect(0, lake, S, S - lake);
  ctx.fillStyle = '#020617';
  for (let i = 0; i < 18; i++) {
    const x = rng() * S, h = rand(rng, 0.06, 0.13) * S, w = h * 0.35;
    poly(ctx, [[x / S, (lake - h) / S], [(x + w / 2) / S, lake / S], [(x - w / 2) / S, lake / S]], '#020617', S);
  }
  ctx.fillRect(0, lake - 0.004 * S, S, 0.008 * S);
};

export const ARTWORKS: Artwork[] = [
  { id: 'sunset-peaks', title: 'Sunset Peaks', category: 'Landscapes', seed: 11, draw: sunsetPeaks },
  { id: 'koi-pond', title: 'Koi Pond', category: 'Animals', seed: 7, draw: koiPond },
  { id: 'bloom', title: 'Bloom', category: 'Nature', seed: 5, draw: bloom },
  { id: 'ringed-planet', title: 'Ringed Planet', category: 'Space', seed: 3, draw: ringedPlanet },
  { id: 'pastel-row', title: 'Pastel Row', category: 'Architecture', seed: 21, draw: pastelRow },
  { id: 'bauhaus', title: 'Bauhaus', category: 'Abstract', seed: 9, draw: bauhaus },
  { id: 'fox', title: 'Clever Fox', category: 'Animals', seed: 13, draw: fox },
  { id: 'forest-mist', title: 'Forest Mist', category: 'Nature', seed: 17, draw: forestMist },
  { id: 'night-city', title: 'Night City', category: 'Architecture', seed: 19, draw: nightCity },
  { id: 'galaxy', title: 'Spiral Galaxy', category: 'Space', seed: 23, draw: galaxy },
  { id: 'lavender-fields', title: 'Lavender Fields', category: 'Landscapes', seed: 29, draw: lavenderFields },
  { id: 'waves', title: 'Neon Waves', category: 'Abstract', seed: 31, draw: waves },
  { id: 'jellyfish', title: 'Jelly Glow', category: 'Animals', seed: 41, draw: jellyfish },
  { id: 'desert-dunes', title: 'Desert Dunes', category: 'Landscapes', seed: 43, draw: desertDunes },
  { id: 'aurora', title: 'Northern Lights', category: 'Space', seed: 47, draw: aurora },
  { id: 'low-poly', title: 'Prism', category: 'Abstract', seed: 37, draw: lowPoly },
];

export const DEFAULT_ARTWORK = ARTWORKS[0];

export function renderArtwork(art: Artwork, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  art.draw(ctx, size, mulberry32(art.seed));
  return canvas;
}

const thumbs = new Map<string, string>();
export function artworkThumb(art: Artwork): string {
  let t = thumbs.get(art.id);
  if (!t) {
    t = renderArtwork(art, 360).toDataURL('image/jpeg', 0.85);
    thumbs.set(art.id, t);
  }
  return t;
}

export async function artworkBlob(art: Artwork, size = 1024): Promise<Blob> {
  return canvasToBlob(renderArtwork(art, size));
}
