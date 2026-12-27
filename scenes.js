// Les images et animations du site, dessinées par le navigateur : aucune image toute faite.
'use strict';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const stillness = matchMedia('(prefers-reduced-motion: reduce)');
const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// --- Paysages : ciel, soleil, crêtes dans la brume, sapins au premier plan ---
const VIEWS = [
  { seed: 7, sky: ['#5f8fb4', '#b9cfd6', '#f3dcbc'], sun: [.7, .44, '#fff1cf'], far: [176, 192, 200], near: [28, 52, 50] },
  { seed: 21, sky: ['#33405f', '#a86f72', '#f2b27c'], sun: [.32, .52, '#ffe0a8'], far: [204, 142, 122], near: [34, 28, 44] },
  { seed: 43, sky: ['#7fa9bd', '#c9dcdd', '#eef0e6'], sun: [.5, .2, '#ffffff'], far: [186, 206, 208], near: [30, 68, 62] },
  { seed: 88, sky: ['#141d33', '#2c4463', '#6f8f9f'], sun: [.76, .22, '#e9f1f7'], far: [82, 112, 134], near: [9, 18, 27] },
  { seed: 5, sky: ['#7d92a8', '#d9c4b6', '#f6e3c4'], sun: [.24, .4, '#fff6dd'], far: [198, 180, 168], near: [62, 56, 40] },
  { seed: 132, sky: ['#4c7f9e', '#92bcc4', '#dfe9d8'], sun: [.82, .34, '#fffbe6'], far: [150, 186, 184], near: [20, 60, 48] },
];
function landscape(index, w, h) {
  const view = VIEWS[index % VIEWS.length], rand = random(view.seed), c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = w; c.height = h;
  const sky = g.createLinearGradient(0, 0, 0, h * .75);
  view.sky.forEach((tone, i) => sky.addColorStop(i / 2, tone));
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const [sx, sy, tone] = view.sun, halo = g.createRadialGradient(sx * w, sy * h, 0, sx * w, sy * h, w * .42);
  halo.addColorStop(0, tone); halo.addColorStop(.05, tone + 'd0'); halo.addColorStop(.09, tone + '66'); halo.addColorStop(1, tone + '00');
  g.fillStyle = halo; g.fillRect(0, 0, w, h);
  const layers = 7;
  for (let n = 0; n < layers; n++) {
    const k = n / (layers - 1), base = h * mix(.5, .93, k ** 1.15), rough = h * mix(.13, .1, k);
    let line = [rand() - .5, rand() - .5], step = .62;
    while (line.length < 700) { // relief par subdivisions successives
      const next = [];
      for (let i = 0; i < line.length - 1; i++) next.push(line[i], (line[i] + line[i + 1]) / 2 + (rand() - .5) * step);
      next.push(line[line.length - 1]);
      line = next; step *= .54;
    }
    const y = x => base + line[Math.floor(clamp(x / w, 0, .9999) * line.length)] * rough * 1.7;
    const rgb = view.far.map((v, i) => Math.round(mix(v, view.near[i], k ** .8)));
    const fill = g.createLinearGradient(0, base - rough, 0, base + h * .22);
    fill.addColorStop(0, `rgb(${rgb})`); fill.addColorStop(1, `rgb(${rgb.map((v, i) => Math.round(mix(v, view.far[i], .5 * (1 - k))))})`);
    g.fillStyle = fill; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 2) g.lineTo(x, y(x));
    g.lineTo(w, h); g.fill();
    if (n < 3) continue;
    g.fillStyle = `rgb(${rgb.map(v => Math.round(v * .9))})`;
    const size = h * mix(.012, .13, ((n - 3) / 3) ** 1.6), trees = mix(260, 34, (n - 3) / 3);
    for (let i = 0; i < trees; i++) {
      const x = rand() * w, tall = size * (.55 + rand() * .75), foot = y(x) + tall * .12, wide = tall * .2;
      g.beginPath(); g.moveTo(x, foot - tall);
      for (let s = 1; s <= 6; s++) { g.lineTo(x + wide * s / 6 * (.8 + rand() * .3), foot - tall * (1 - s / 6)); g.lineTo(x + wide * s / 6 * .45, foot - tall * (1 - s / 6) - tall * .012); }
      for (let s = 6; s >= 1; s--) { g.lineTo(x - wide * s / 6 * .45, foot - tall * (1 - s / 6) - tall * .012); g.lineTo(x - wide * s / 6 * (.8 + rand() * .3), foot - tall * (1 - s / 6)); }
      g.fill();
    }
  }
  // Grain de photo
  const grain = document.createElement('canvas'), gg = grain.getContext('2d'), n = 128, px = gg.createImageData(n, n);
  grain.width = grain.height = n;
  for (let i = 0; i < px.data.length; i += 4) { px.data[i] = px.data[i + 1] = px.data[i + 2] = rand() * 255; px.data[i + 3] = 6; }
  gg.putImageData(px, 0, 0); g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, w, h);
  return c;
}

// Boucle qui ne tourne que lorsque l'élément est à l'écran.
function loop(el, draw) {
  let seen = false, last = 0, on = true, id = 0;
  const frame = t => { id = 0; if (!seen || !on) return; draw(Math.min((t - last) / 1000 || 0, .05)); last = t; id = requestAnimationFrame(frame); };
  const wake = () => { if (seen && on && !id) { last = performance.now(); id = requestAnimationFrame(frame); } };
  new IntersectionObserver(list => { seen = list[list.length - 1].isIntersecting; wake(); }).observe(el);
  return { set on(v) { on = v; wake(); }, get on() { return on; } };
}
function fit(canvas, most = 2) {
  const k = Math.min(devicePixelRatio || 1, most), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
  if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
  return canvas.width / 1000; // on dessine toujours sur 1000 unités de large
}

// Photos de la galerie : trois paysages et trois prises de vue dans le monde de Route 9.
function holiday(small) {
  const k = small ? .3 : 1, set = [0, 1, 2, 3, 4, 5].map(() => null), studio = document.createElement('canvas');
  const shots = [[1, 88, .8, 2.5, 6.4, 1.1, 2200], [3, 470, -2, -2.35, 7.5, 1.7, 1300], [5, 250, 0, .6, 13, 5, 1300]]; // place, z, écart, angle, recul, hauteur, taille
  studio.width = 2; const d = new Drive(studio);
  if (d.gl) {
    for (const [i, z, off, turn, back, up, size] of shots) {
      studio.width = size * k; studio.height = size * k * .49;
      Object.assign(d, { z, off, watch: true, shot: { turn, back, up }, clock: 0, yaw: Math.atan(roadDX(z)), slide: .3 });
      d.draw();
      const c = document.createElement('canvas'); c.width = studio.width; c.height = studio.height; c.getContext('2d').drawImage(studio, 0, 0); set[i] = c;
    }
    d.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return set.map((c, i) => c || landscape(i, 1300 * k, 640 * k));
}

// --- Démonstration du tactile : une galerie de photos manipulée au doigt ---
class Touch {
  static LENGTH = 13;
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); this.t = 0; this.photos = holiday(); }
  step(dt) { this.t = (this.t + dt) % Touch.LENGTH; this.draw(); }
  draw() {
    const g = this.g, k = fit(this.canvas), H = this.canvas.height / k, t = this.t, W = 1000;
    g.setTransform(k, 0, 0, k, 0, 0);
    // Fenêtre de la galerie
    g.fillStyle = '#1b1d21'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f1f2f4'; g.font = '600 25px "Segoe UI", system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillText('Vacances', 52, 40);
    g.fillStyle = '#9ba0a8'; g.font = '18px "Segoe UI", system-ui, sans-serif'; g.fillText('6 photos', 172, 42);
    const gap = 14, cw = (W - 104 - 2 * gap) / 3, ch = (H - 78 - 24 - gap) / 2, cell = i => [52 + i % 3 * (cw + gap), 74 + Math.floor(i / 3) * (ch + gap), cw, ch];
    const picture = (img, x, y, w, h, r) => { // remplit le cadre sans déformer
      const s = Math.max(w / img.width, h / img.height), iw = w / s, ih = h / s;
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); g.drawImage(img, (img.width - iw) / 2, (img.height - ih) / 2, iw, ih, x, y, w, h); g.restore();
    };
    for (let i = 0; i < 6; i++) { const [x, y, w, h] = cell(i), p = i === 1 ? 1 - .05 * smooth(1, 1.12, t) * (1 - smooth(1.2, 1.35, t)) : 1; picture(this.photos[i], x + w * (1 - p) / 2, y + h * (1 - p) / 2, w * p, h * p, 8); }

    // Photo ouverte
    const open = smooth(1.25, 1.75, t) * (1 - smooth(12, 12.45, t));
    const zoom = mix(1, 2.5, smooth(2.9, 4.5, t)) - 1.5 * smooth(7.1, 8.1, t);
    const slide1 = smooth(9.15, 9.6, t), slide2 = smooth(10.5, 10.95, t), pull = (a, b) => clamp((t - a) / (b - a), 0, 1);
    const swipe = -(mix(pull(8.95, 9.2) * .28, 1, slide1) + mix(pull(10.3, 10.55) * .28, 1, slide2)); // le doigt tire, puis la photo finit seule
    const drag = [smooth(5.1, 6.4, t) * 250 * (1 - smooth(7.1, 8.1, t)), smooth(5.1, 6.4, t) * 78 * (1 - smooth(7.1, 8.1, t))];
    const spot = [500, H * .56];
    if (open > 0) {
      const from = cell(t > 9 ? 3 : 1), to = [0, 0, W, H], [x, y, w, h] = from.map((v, i) => mix(v, to[i], open));
      g.fillStyle = `rgb(8 9 11 / ${open})`; g.fillRect(0, 0, W, H);
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, 8 * (1 - open)); g.clip();
      for (let i = 1; i <= 3; i++) {
        const at = (i - 1 + swipe) * (W + 24);
        if (Math.abs(at) >= W + 20) continue;
        g.save(); g.translate(at, 0);
        if (i === 1) { g.translate(spot[0] + drag[0], spot[1] + drag[1]); g.scale(zoom, zoom); g.translate(-spot[0], -spot[1]); }
        picture(this.photos[i], x, y, w, h, 0); g.restore();
      }
      g.restore();
      g.globalAlpha = smooth(.8, 1, open); // commandes de la visionneuse
      g.fillStyle = 'rgb(12 13 16 / .62)'; g.beginPath(); g.roundRect(22, 20, 50, 44, 11); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(51, 32); g.lineTo(41, 42); g.lineTo(51, 52); g.stroke();
      if (zoom > 1.03) { g.fillStyle = 'rgb(12 13 16 / .62)'; g.beginPath(); g.roundRect(W - 112, 20, 90, 44, 11); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 20px "Segoe UI", system-ui, sans-serif'; g.fillText(Math.round(zoom * 100) + ' %', W - 67, 43); }
      g.globalAlpha = 1;
    }
    // Doigts : [début, contact, relâché, fin], position dans le temps
    const c1 = cell(1), mid = [c1[0] + c1[2] / 2, c1[1] + c1[3] / 2], spread = mix(46, 150, smooth(2.9, 4.5, t)), close = mix(150, 50, smooth(7.1, 8.1, t));
    const path = (a, b, from, to) => [mix(from[0], to[0], smooth(a, b, t)), mix(from[1], to[1], smooth(a, b, t))];
    this.finger(.25, 1, 1.18, 1.5, ...path(.25, .95, [mid[0] + 150, mid[1] + 190], mid));
    this.finger(2.5, 2.85, 4.55, 4.8, spot[0] - spread, spot[1] + spread * .55); this.finger(2.5, 2.85, 4.55, 4.8, spot[0] + spread, spot[1] - spread * .55);
    this.finger(4.85, 5.08, 6.45, 6.7, ...path(5.1, 6.4, [430, H * .52], [680, H * .52 + 78]));
    this.finger(6.75, 7.05, 8.15, 8.4, spot[0] - close, spot[1] + close * .55); this.finger(6.75, 7.05, 8.15, 8.4, spot[0] + close, spot[1] - close * .55);
    this.finger(8.6, 8.92, 9.2, 9.5, mix(760, 480, pull(8.95, 9.2)), H * .6); this.finger(9.95, 10.27, 10.55, 10.85, mix(760, 480, pull(10.3, 10.55)), H * .6);
    this.finger(11.4, 11.85, 12, 12.4, ...path(11.4, 11.8, [210, 200], [47, 42]));
  }
  finger(from, down, up, to, x, y) {
    const t = this.t, g = this.g, alpha = smooth(from, from + .2, t) * (1 - smooth(up, to, t));
    if (alpha <= 0) return;
    const held = smooth(down - .1, down, t) * (1 - smooth(up, up + .12, t)), r = mix(35, 28, held);
    g.save(); g.globalAlpha = alpha;
    if (t > down && t < down + .5) { const k = (t - down) / .5; g.strokeStyle = `rgb(255 255 255 / ${(1 - k) * .8})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 38 * k, 0, 7); g.stroke(); }
    g.shadowColor = 'rgb(0 0 0 / .55)'; g.shadowBlur = mix(34, 12, held); g.shadowOffsetY = mix(16, 4, held);
    g.fillStyle = `rgb(255 255 255 / ${mix(.55, .82, held)})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.shadowColor = 'transparent'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke(); g.restore();
  }
}

// --- Route 9 : petit jeu de conduite en 3D (WebGL, sans bibliothèque) ---
const LAP = 640, TURN = Math.PI * 2 / LAP;
const roadX = z => 20 * Math.sin(2 * TURN * z) + 6 * Math.sin(5 * TURN * z + 1), roadDX = z => TURN * (40 * Math.cos(2 * TURN * z) + 30 * Math.cos(5 * TURN * z + 1));
const roadY = z => 4.5 * Math.sin(3 * TURN * z) + 1.4 * Math.sin(7 * TURN * z + 2), roadDY = z => TURN * (13.5 * Math.cos(3 * TURN * z) + 9.8 * Math.cos(7 * TURN * z + 2));
function ground(x, z) {
  const d = Math.abs(x - roadX(z)), k = smooth(8, 46, d);
  const hills = 5 + 4 * Math.sin(x * .06 + 3 * TURN * z * 2) + 3.4 * Math.sin(9 * TURN * z + x * .045) + 2 * Math.sin(x * .16 + 17 * TURN * z) + d * .13;
  return roadY(z) - .45 * smooth(5.5, 9, d) * (1 - k) + k * hills;
}
const M = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let i = 0; i < 4; i++) s += a[i * 4 + r] * b[c * 4 + i]; o[c * 4 + r] = s; } return o; },
  move: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
};
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit(a) { const l = Math.hypot(...a) || 1; return a.map(v => v / l); } };
class Shape {
  data = [];
  tri(a, b, c, tone, n) { n = n || V.unit(V.cross(V.sub(b, a), V.sub(c, a))); for (const p of [a, b, c]) this.data.push(...p, ...n, ...tone); return this; }
  quad(a, b, c, d, tone, n) { return this.tri(a, b, c, tone, n).tri(a, c, d, tone, n); }
  // Sections [z, demi-largeur bas, demi-largeur haut, y bas, y haut] reliées entre elles, z croissant
  loft(sections, tone, cap = tone) {
    const ring = ([z, wb, wt, yb, yt]) => [[-wb, yb, z], [-wt, yt, z], [wt, yt, z], [wb, yb, z]];
    for (let i = 0; i < sections.length - 1; i++) { const a = ring(sections[i]), b = ring(sections[i + 1]); for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; this.quad(a[e], b[e], b[f], a[f], tone); } }
    const s = ring(sections[0]), e = ring(sections[sections.length - 1]);
    return this.quad(s[0], s[1], s[2], s[3], cap).quad(e[3], e[2], e[1], e[0], cap);
  }
  box(x, y, z, w, h, d, tone) {
    const at = (a, b, c) => [x + a * w / 2, y + b * h / 2, z + c * d / 2];
    for (const [a, b, c, e] of [[[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]], [[1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, 1]], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]]) this.quad(at(...a), at(...b), at(...c), at(...e), tone);
    return this;
  }
  cone(x, y, z, r, h, sides, tone, turn = 0, top = 0) {
    for (let i = 0; i < sides; i++) { const a = turn + i / sides * Math.PI * 2, b = turn + (i + 1) / sides * Math.PI * 2, p = (s, q, yy) => [x + Math.cos(s) * q, yy, z + Math.sin(s) * q]; this.tri(p(a, r, y), p(a, top, y + h), p(b, r, y), tone); if (top) this.tri(p(b, r, y), p(a, top, y + h), p(b, top, y + h), tone); }
    return this;
  }
}
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

function buildWorld() {
  const s = new Shape(), rand = random(11), rows = 160, dz = LAP / rows;
  const cols = [-170, -125, -92, -68, -50, -37, -27, -19, -13, -9, -7, -5.2, -4.85, -4.7, -.09, .09, 4.7, 4.85, 5.2, 7, 9, 13, 19, 27, 37, 50, 68, 92, 125, 170];
  const wobble = Array.from({ length: rows }, () => cols.map(c => Math.abs(c) > 9 ? (rand() - .5) * Math.abs(c) * .16 : 0));
  const at = (i, r) => { const z = r * dz, x = roadX(z) + cols[i] + wobble[r % rows][i]; return [x, ground(x, z), z]; };
  const tar = rgb('#45474d'), white = rgb('#e8e4da'), gravel = rgb('#93876f'), grass = [rgb('#7d8a45'), rgb('#8f9450'), rgb('#6d7f42'), rgb('#a0995a')], rock = rgb('#8d8377');
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols.length - 1; i++) {
    const c = (cols[i] + cols[i + 1]) / 2, a = at(i, r), b = at(i + 1, r), d = at(i, r + 1), e = at(i + 1, r + 1), road = Math.abs(c) < 5.2;
    if (road) { const line = Math.abs(c) < .09 ? r % 3 === 0 : Math.abs(c) > 4.7 && Math.abs(c) < 4.85; s.quad(a, d, e, b, line ? white : tar, [0, 1, 0]); continue; }
    for (const [p, q, o] of [[a, d, e], [a, e, b]]) {
      const n = V.unit(V.cross(V.sub(q, p), V.sub(o, p))), base = Math.abs(c) < 7 ? gravel : n[1] < .74 ? rock : grass[Math.floor(rand() * 4)], shade = .92 + rand() * .16;
      s.tri(p, q, o, base.map(v => v * shade), n);
    }
  }
  const greens = ['#2f4d39', '#3a5a3c', '#456542', '#58703f'].map(rgb), autumn = ['#b8733a', '#c98e3f', '#9c5a35'].map(rgb), bark = rgb('#5a4433');
  for (let i = 0; i < 560; i++) {
    const z = rand() * LAP, side = rand() < .5 ? -1 : 1, d = 11 + rand() ** 1.7 * 105, x = roadX(z) + side * d, y = ground(x, z) - .2, h = 4 + rand() * 6, turn = rand() * 6;
    s.cone(x, y, z, h * .045, h * .3, 5, bark, turn, h * .035);
    if (rand() < .78) { const tone = greens[Math.floor(rand() * 4)]; for (let n = 0; n < 4; n++) s.cone(x, y + h * (.17 + n * .19), z, h * (.24 - n * .048), h * .33, 7, tone.map(v => v * (.86 + n * .08)), turn + n); }
    else { const tone = autumn[Math.floor(rand() * 3)], r = h * .23; s.cone(x, y + h * .32, z, r * .6, r * .55, 7, tone.map(v => v * .8), turn, r); s.cone(x, y + h * .32 + r * .55, z, r, r * .7, 7, tone, turn, r * .8); s.cone(x, y + h * .32 + r * 1.25, z, r * .8, r * .7, 7, tone.map(v => v * 1.08), turn, r * .1); }
  }
  for (let z = 0; z < LAP; z += 16) for (const side of [-1, 1]) { const x = roadX(z) + side * 6.1, y = ground(x, z); s.box(x, y + .45, z, .13, .95, .1, white).box(x, y + .76, z, .15, .16, .12, rgb('#c2402f')); }
  // Glissière dans les virages serrés
  for (let r = 0; r < 320; r++) { const z = r * 2, bend = 20 * Math.sin(2 * TURN * z); if (Math.abs(bend) < 13) continue; const side = Math.sign(bend), p = zz => { const x = roadX(zz) + side * 7.2; return [x, ground(x, zz) + .72, zz]; }, a = p(z), b = p(z + 2), up = q => [q[0], q[1] + .3, q[2]]; const steel = rgb('#a9adb0'); s.quad(a, up(a), up(b), b, steel).quad(b, up(b), up(a), a, steel); if (r % 2) s.box(a[0], a[1] - .25, a[2], .1, .9, .1, rgb('#77797c')); }
  return s.data;
}
function buildCar() {
  const paint = rgb('#c8432b'), dark = rgb('#1c1e22'), glass = rgb('#26323a'), trim = rgb('#2b2d31');
  const body = new Shape();
  body.loft([[-2.12, .8, .78, .42, .74], [-1.95, .92, .86, .3, .9], [-.9, .95, .88, .26, .93], [.75, .95, .87, .26, .86], [1.55, .93, .84, .27, .74], [2.05, .82, .72, .32, .6], [2.18, .7, .62, .38, .52]], paint);
  body.loft([[-1.72, .78, .7, .88, .92], [-1.02, .77, .56, .9, 1.33], [.05, .75, .55, .88, 1.36], [.98, .74, .62, .82, .86]], glass);
  body.loft([[-1.04, .575, .55, 1.32, 1.365], [.07, .565, .54, 1.35, 1.395]], paint);
  body.box(0, .33, 0, 1.93, .12, 2.1, trim).box(0, 1.05, -2.0, 1.62, .05, .3, dark).box(-.6, .97, -1.98, .06, .16, .14, dark).box(.6, .97, -1.98, .06, .16, .14, dark);
  body.box(0, .4, -2.12, 1.3, .16, .08, trim).box(0, .56, -2.15, .46, .12, .03, rgb('#e9e6dc')).box(-.99, .95, .55, .16, .11, .2, paint).box(.99, .95, .55, .16, .11, .2, paint);
  body.box(-.16, .865, 1.0, .1, .012, 1.5, white2).box(.16, .865, 1.0, .1, .012, 1.5, white2);
  body.box(-.58, .58, 2.09, .3, .1, .05, rgb('#fff4d0')).box(.58, .58, 2.09, .3, .1, .05, rgb('#fff4d0'));
  const wheel = new Shape(), sides = 14, r = .37, w = .13, rubber = rgb('#17181a'), rim = rgb('#b6b9bd');
  for (let i = 0; i < sides; i++) {
    const p = (k, q, x) => [x, Math.sin(k / sides * 6.2832) * q, Math.cos(k / sides * 6.2832) * q];
    wheel.quad(p(i, r, -w), p(i, r, w), p(i + 1, r, w), p(i + 1, r, -w), rubber);
    for (const x of [-w, w]) { const n = [Math.sign(x), 0, 0]; wheel.tri([x, 0, 0], p(i, r, x), p(i + 1, r, x), rubber, n); if (i % 2) wheel.tri([x * 1.03, 0, 0], p(i, r * .68, x * 1.03), p(i + 1, r * .68, x * 1.03), rim, n); }
  }
  const lights = new Shape().box(-.6, .73, -2.1, .42, .11, .06, [1, .12, .07]).box(.6, .73, -2.1, .42, .11, .06, [1, .12, .07]);
  const flame = new Shape(); for (const x of [-.42, .42]) for (let i = 0; i < 8; i++) { const a = i * .7854, b = a + .7854, p = q => [x + Math.cos(q) * .11, .42 + Math.sin(q) * .11, -2.15]; flame.tri(p(a), p(b), [x, .42, -3.3], [1, .55 + (i % 2) * .2, .2]); }
  const shadow = new Shape().quad([-1.35, .05, -2.7], [-1.35, .05, 2.6], [1.35, .05, 2.6], [1.35, .05, -2.7], [0, 0, 0], [0, 1, 0]);
  return { body: body.data, wheel: wheel.data, lights: lights.data, flame: flame.data, shadow: shadow.data };
}
const white2 = rgb('#efe9dc'), SUN = V.unit([-.55, .42, .72]);
const SKY = `vec3 air(vec3 d){float up=max(d.y,0.);vec3 c=mix(vec3(.90,.74,.56),vec3(.60,.70,.75),smoothstep(0.,.16,up));c=mix(c,vec3(.30,.47,.62),smoothstep(.12,.62,up));float s=max(dot(d,SUN),0.);return c+vec3(1.,.72,.38)*(pow(s,7.)*.22+pow(s,60.)*.35);}`.replace('SUN', `vec3(${SUN.map(v => v.toFixed(4))})`);

class Drive {
  z = 30; off = 0; v = 22; slide = 0; yaw = 0; y = 0; vy = 0; clock = 0; roll = 0; spin = 0; push = 0; watch = false;
  input = { x: 0, gas: false, brake: false, boost: false, jump: false }; mine = -99; // mine : dernier geste du visiteur
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) return;
    const program = (vs, fs) => { const p = gl.createProgram(); for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, 'precision highp float;' + fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p; };
    this.solid = program(`attribute vec3 p,n,c;uniform mat4 vp,m;varying vec3 P,N,C,L;void main(){vec4 w=m*vec4(p,1.);P=w.xyz;N=mat3(m)*n;C=c;L=p;gl_Position=vp*w;}`,
      `varying vec3 P,N,C,L;uniform vec3 eye;uniform float glow,mode;${SKY}void main(){if(mode>1.5){float a=(1.-smoothstep(.55,1.3,abs(L.x)))*(1.-smoothstep(1.5,2.65,abs(L.z+.05)));gl_FragColor=vec4(.05,.05,.07,a*.62*glow);return;}
      vec3 n=normalize(N),v=normalize(P-eye),l=vec3(${SUN.map(x => x.toFixed(4))}),b=pow(C,vec3(2.2));float s=max(dot(n,l),0.);vec3 lit=b*(mix(vec3(.24,.22,.20),vec3(.46,.55,.68),n.y*.5+.5)+vec3(1.75,1.34,.90)*s);
      if(mode>.5)lit+=mix(vec3(.04),vec3(.9,.8,.65),pow(max(dot(reflect(v,n),l),0.),24.))*.6+air(reflect(v,n))*.10*pow(1.-max(dot(-v,n),0.),2.);lit=mix(lit,b*2.4,glow);
      float d=length(P-eye),f=1.-exp(-d*d*.000021);vec3 h=v;h.y=max(h.y,.02);lit=pow(lit/(lit*.35+.82),vec3(1./2.2));gl_FragColor=vec4(mix(lit,air(normalize(h)),f*(1.-glow*.7)),1.);}`);
    this.sky = program('attribute vec3 p;varying vec2 q;void main(){q=p.xy;gl_Position=vec4(p.xy,.9999,1.);}',
      `varying vec2 q;uniform vec3 r,u,f;${SKY}float ridge(float a,float k){return sin(a*3.+k)*.5+sin(a*7.3+k*2.)*.28+sin(a*17.+k*3.)*.13+sin(a*41.+k)*.05;}void main(){vec3 d=normalize(f+r*q.x+u*q.y);vec3 c=air(d);float a=atan(d.x,d.z);
      float h1=.085+.045*ridge(a,1.),h2=.05+.03*ridge(a*1.4,4.);vec3 h=air(normalize(vec3(d.x,.03,d.z)));c=mix(c,mix(h,vec3(.40,.48,.56),.42),smoothstep(h1+.002,h1-.002,d.y));c=mix(c,mix(h,vec3(.30,.38,.42),.6),smoothstep(h2+.002,h2-.002,d.y));gl_FragColor=vec4(c,1.);}`);
    const mesh = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { b, n: data.length / 9 }; };
    this.world = mesh(buildWorld());
    const car = buildCar(); this.car = Object.fromEntries(Object.entries(car).map(([k, d]) => [k, mesh(d)]));
    this.screen = mesh([[-1, -1], [3, -1], [-1, 3]].flatMap(p => [...p, 0, 0, 0, 0, 0, 0, 0]));
    this.names = {}; for (const u of ['vp', 'm', 'eye', 'glow', 'mode']) this.names[u] = gl.getUniformLocation(this.solid, u); for (const u of ['r', 'u', 'f']) this.names[u] = gl.getUniformLocation(this.sky, u);
    for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
    gl.bindAttribLocation(this.solid, 1, 'n'); gl.bindAttribLocation(this.solid, 2, 'c'); gl.linkProgram(this.solid);
    for (const u of ['vp', 'm', 'eye', 'glow', 'mode']) this.names[u] = gl.getUniformLocation(this.solid, u);
    gl.enable(gl.DEPTH_TEST);
  }
  get manual() { return this.clock - this.mine < 4; }
  step(dt) {
    this.clock += dt;
    const i = this.input, auto = this.clock % 11;
    if (!this.manual) { // pilote automatique : suit sa voie et montre les boutons
      const aim = 1.9 * Math.sin(this.clock * .55), bend = (roadDX(this.z + 14) - roadDX(this.z)) * 1.6;
      Object.assign(i, { x: clamp((aim - this.off) * .35 + bend, -1, 1), gas: auto < 8.6 || auto > 9.5, brake: auto > 8.7 && auto < 9.4, boost: auto > 3.4 && auto < 5.6, jump: auto > 7 && auto < 7.15 });
    }
    const top = i.boost ? 54 : i.gas ? 33 : 0, rough = Math.abs(this.off) > 5 ? .55 : 1;
    this.v += clamp(top * rough - this.v, -9, i.boost ? 24 : 11) * dt * (top ? 1.1 : .5); if (i.brake) this.v -= 26 * dt;
    this.v = clamp(this.v, 0, 56); this.push = mix(this.push, i.boost ? 1 : 0, 1 - Math.exp(-5 * dt));
    this.slide = mix(this.slide, i.x, 1 - Math.exp(-7 * dt));
    const pull = this.manual ? (roadDX(this.z + 6) - roadDX(this.z)) * this.v * .55 : 0; // la force du virage
    this.off = clamp(this.off + (this.slide * Math.min(this.v, 30) * .3 - pull) * dt, -10, 10);
    this.z += this.v * dt; if (this.z > LAP) this.z -= LAP; this.spin += this.v * dt / .37;
    if (i.jump && this.y === 0) this.vy = 6.4; this.vy -= 17 * dt; this.y = Math.max(0, this.y + this.vy * dt); if (!this.y) this.vy = 0;
    this.yaw = Math.atan(roadDX(this.z)) + this.slide * .2; this.roll = mix(this.roll, this.slide * .07 * Math.min(this.v / 25, 1), 1 - Math.exp(-6 * dt));
    this.draw(dt);
  }
  draw(dt = 0) {
    const gl = this.gl; if (!gl) return;
    fit(this.canvas, 1.75);
    const W = this.canvas.width, H = this.canvas.height, z = this.z, x = roadX(z) + this.off, floor = ground(x, z), y = floor + this.y;
    // Caméra de poursuite, ou de côté pour « Regarder »
    const shot = this.shot, turn = shot ? shot.turn : this.watch ? Math.sin(this.clock * .22) * 1.15 + .5 : 0, back = shot ? shot.back : this.watch ? 6.6 : 6.3 + this.push * .9, head = Math.atan(roadDX(z - 3)) + this.slide * .05 + turn;
    const want = [x - Math.sin(head) * back, y * .35 + floor * .65 + (shot ? shot.up : this.watch ? 1.5 : 2.25), z - Math.cos(head) * back];
    want[1] = Math.max(want[1], ground(want[0], want[2]) + .8);
    const look = [x + Math.sin(this.yaw) * (this.watch ? .3 : 5), mix(floor, y, .5) + (this.watch ? .75 : 1.05) + roadDY(z) * 3, z + Math.cos(this.yaw) * (this.watch ? .3 : 5)];
    const f = V.unit(V.sub(look, want)), r = V.unit(V.cross([0, 1, 0], f)), u = V.cross(f, r), wide = Math.tan((52 + this.push * 13) * Math.PI / 360), shape = W / H;
    // Vue en repère direct : x vers la gauche de l'écran est corrigé par la projection
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], near = .2, far = 700;
    const view = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, want), -dot(u, want), dot(f, want), 1]);
    const proj = new Float32Array([1 / (wide * shape), 0, 0, 0, 0, 1 / wide, 0, 0, 0, 0, -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0]);
    gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT);
    const bind = mesh => { gl.bindBuffer(gl.ARRAY_BUFFER, mesh.b); for (let i = 0; i < 3; i++) gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); };
    gl.useProgram(this.sky); gl.depthMask(false); gl.uniform3fv(this.names.r, r.map(v => v * wide * shape)); gl.uniform3fv(this.names.u, u.map(v => v * wide)); gl.uniform3fv(this.names.f, f); bind(this.screen); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    gl.useProgram(this.solid); gl.uniformMatrix4fv(this.names.vp, false, M.mul(proj, view)); gl.uniform3fv(this.names.eye, want);
    const put = (mesh, m, mode = 0, glow = 0) => { bind(mesh); gl.uniformMatrix4fv(this.names.m, false, m); gl.uniform1f(this.names.mode, mode); gl.uniform1f(this.names.glow, glow); gl.drawArrays(gl.TRIANGLES, 0, mesh.n); };
    for (const lap of [-LAP, 0, LAP]) if (z + lap > -LAP && !(lap === -LAP && z > 260) && !(lap === LAP && z < LAP - 420)) put(this.world, M.move(0, 0, lap));
    const base = M.mul(M.move(x, floor, z), M.mul(M.ry(this.yaw), M.rx(-Math.atan(roadDY(z)))));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); put(this.car.shadow, base, 2, 1 / (1 + this.y)); gl.depthMask(true); gl.disable(gl.BLEND);
    const car = M.mul(base, M.mul(M.move(0, this.y + .02 * Math.sin(this.clock * 31) * Math.min(this.v / 40, 1), 0), M.mul(M.rx(clamp(-this.vy * .03, -.16, .16) + (this.input.brake ? .025 : 0)), M.rz(this.roll))));
    put(this.car.body, car, 1); put(this.car.lights, car, 0, this.input.brake ? 1 : .28);
    for (const [wx, wz] of [[-.86, -1.3], [.86, -1.3], [-.86, 1.35], [.86, 1.35]]) put(this.car.wheel, M.mul(car, M.mul(M.move(wx, .37, wz), M.mul(M.ry(wz > 0 ? this.slide * .35 : 0), M.rx(this.spin)))));
    if (this.push > .15) { const k = this.push * (.75 + .25 * Math.sin(this.clock * 67)); const m = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, k, 0, 0, 0, -2.15 * (1 - k), 1]); put(this.car.flame, M.mul(car, m), 0, 1); }
  }
}
