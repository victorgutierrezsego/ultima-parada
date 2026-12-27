'use strict';
/* Red de calles: curvas que se cruzan en nodos con nombre. Sin gráficos.
   Rumbo h: (sin h, cos h) es "adelante" y (-cos h, sin h) es "derecha". */
const Calles = (() => {
  const HALF = 7.5, WALL = 12.5, STEP = 2;      // media calzada, línea de fachada, muestreo
  const nodes = {
    B: [330, 40], C: [560, 110], G: [660, 320], J: [560, 520], I: [340, 575], H: [110, 510],
    D: [20, 290], E: [230, 225], F: [440, 250], K: [200, 400], L: [400, 410],
  };
  // Cada vía es una curva suave que pasa por nodos (letras) y puntos intermedios
  const ways = [
    { closed: true, pts: ['D', [50, 130], [175, 62], 'B', [415, 22], [490, 78], 'C', [655, 160], [650, 240], 'G', [655, 400], [612, 462], 'J', [495, 575], [415, 548], 'I', [278, 545], [185, 580], 'H', [38, 445], [52, 365]] },
    { pts: ['D', [92, 292], [160, 226], 'E', [305, 186], [372, 236], 'F', [520, 322], [592, 296], 'G'] },
    { pts: ['B', [300, 100], [240, 160], 'E', [232, 315], 'K', [150, 452], 'H'] },
    { pts: ['C', [522, 185], 'F', [408, 330], 'L', [355, 492], 'I'] },
    { pts: ['K', [300, 428], 'L', [488, 450], 'J'] },
  ];
  const len2 = (x, z) => Math.hypot(x, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const edges = [];
  ways.forEach((w, way) => {
    const n = w.pts.length, P = w.pts.map(p => typeof p === 'string' ? nodes[p] : p);
    const get = i => w.closed ? P[(i + n) % n] : i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i >= n ? [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]] : P[i];
    let raw = [], from = w.pts[0];
    for (let i = 0; i < (w.closed ? n : n - 1); i++) {
      const p = [get(i - 1), get(i), get(i + 1), get(i + 2)], t = [0];      // Catmull-Rom centrípeta
      for (let k = 1; k < 4; k++) t[k] = t[k - 1] + Math.sqrt(len2(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
      for (let q = 0; q < 60; q++) {
        const u = t[1] + (t[2] - t[1]) * q / 60, mix = (a, b, ta, tb) => [0, 1].map(c => (a[c] * (tb - u) + b[c] * (u - ta)) / (tb - ta));
        const a1 = mix(p[0], p[1], t[0], t[1]), a2 = mix(p[1], p[2], t[1], t[2]), a3 = mix(p[2], p[3], t[2], t[3]);
        raw.push(mix(mix(a1, a2, t[0], t[2]), mix(a2, a3, t[1], t[3]), t[1], t[2]));
      }
      const end = w.pts[(i + 1) % n];
      if (typeof end === 'string') { raw.push(nodes[end]); edges.push(Object.assign(resample(from, end, raw), { way })); raw = []; from = end; }
    }
  });
  function resample(a, b, raw) {
    const acc = [0]; for (let i = 1; i < raw.length; i++) acc[i] = acc[i - 1] + len2(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
    const len = acc[acc.length - 1], n = Math.round(len / STEP), pts = []; let k = 0;
    for (let i = 0; i <= n; i++) { const s = len * i / n; while (k < raw.length - 2 && acc[k + 1] < s) k++; const f = (s - acc[k]) / (acc[k + 1] - acc[k] || 1); pts.push({ x: raw[k][0] + (raw[k + 1][0] - raw[k][0]) * f, z: raw[k][1] + (raw[k + 1][1] - raw[k][1]) * f }); }
    pts.forEach((p, i) => { const q = pts[Math.max(0, i - 1)], r = pts[Math.min(n, i + 1)]; p.h = Math.atan2(r.x - q.x, r.z - q.z); });
    return { a, b, len, ds: len / n, pts };
  }
  // Cada calle tiene dos sentidos
  const dirs = [];
  edges.forEach((e, k) => { e.id = k; e.f = { id: 2 * k, e, fwd: true, a: e.a, b: e.b, len: e.len }; e.r = { id: 2 * k + 1, e, fwd: false, a: e.b, b: e.a, len: e.len }; e.f.rev = e.r; e.r.rev = e.f; dirs.push(e.f, e.r); });
  /* Posición a s metros del inicio del sentido D y off metros a la derecha del eje */
  function pose(D, s, off = 0) {
    const e = D.e, u = Math.max(0, Math.min(e.len, D.fwd ? s : e.len - s)) / e.ds, i = Math.min(e.pts.length - 2, u | 0), f = u - i, p = e.pts[i], q = e.pts[i + 1];
    const h = p.h + wrap(q.h - p.h) * f + (D.fwd ? 0 : Math.PI);
    return { x: p.x + (q.x - p.x) * f - Math.cos(h) * off, z: p.z + (q.z - p.z) * f + Math.sin(h) * off, h };
  }
  const node = {};
  for (const id in nodes) {
    const arms = dirs.filter(D => D.a === id).map(D => ({ D, h: (pose(D, 14).h + 2 * Math.PI) % (2 * Math.PI) })).sort((p, q) => p.h - q.h);
    const N = node[id] = { id, x: nodes[id][0], z: nodes[id][1], arms, out: arms.map(a => a.D), fillets: [] };
    arms.forEach((a, k) => { a.gap = (arms[(k + 1) % arms.length].h - a.h + 2 * Math.PI) % (2 * Math.PI); });
    arms.forEach((a, k) => { const g = Math.min(a.gap, arms[(k + arms.length - 1) % arms.length].gap, Math.PI); a.D.trim = Math.max(12, Math.min(28, 14.5 / Math.tan(g / 2))); });
    // Fases: en un cruce de cuatro van juntas las calles enfrentadas; en uno de tres, la pareja más recta
    if (arms.length === 4) arms.forEach((a, k) => a.D.rev.phase = k % 2);
    else { let best = 9, solo = 0; arms.forEach((a, k) => { const v = Math.abs(Math.PI - a.gap); if (v < best) { best = v; solo = (k + 2) % 3; } }); arms.forEach((a, k) => a.D.rev.phase = k === solo ? 1 : 0); }
    // Esquinas redondeadas entre bordillos vecinos
    arms.forEach((a, k) => {
      const b = arms[(k + 1) % arms.length], p = pose(a.D, a.D.trim, -HALF), q = pose(b.D, b.D.trim, HALF), m = a.h + a.gap / 2, r = HALF / Math.sin(a.gap / 2), c = [N.x + Math.sin(m) * r, N.z + Math.cos(m) * r], line = [];
      for (let t = 0; t <= 8; t++) { const v = t / 8, w = 1 - v; line.push([w * w * p.x + 2 * w * v * c[0] + v * v * q.x, w * w * p.z + 2 * w * v * c[1] + v * v * q.z]); }
      N.fillets.push(line);
    });
  }
  const offset = {}; Object.keys(node).forEach((k, i) => offset[k] = (i * 7) % 20);
  const light = (D, clock) => { const t = (clock + offset[D.b] + D.phase * 10) % 20; return t < 6.8 ? 'g' : t < 9.4 ? 'y' : 'r'; };
  const trimA = D => D.trim, trimB = D => D.rev.trim;
  /* Índice espacial para saber cuál es la calle más próxima */
  const CELL = 40, grid = new Map(), key = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
  for (const e of edges) for (let i = 0; i < e.pts.length - 1; i++) { const k = key(e.pts[i].x, e.pts[i].z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([e, i]); }
  function near(x, z) {
    let best = null, bd = 1e9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [e, i] of grid.get(key(x + a * CELL, z + b * CELL)) || []) {
      const p = e.pts[i], q = e.pts[i + 1], dx = q.x - p.x, dz = q.z - p.z, f = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz))), px = p.x + dx * f, pz = p.z + dz * f, d = (px - x) ** 2 + (pz - z) ** 2;
      if (d < bd) { bd = d; best = { e, s: (i + f) * e.ds, px, pz, h: p.h }; }
    }
    if (best) best.d = Math.sqrt(bd); return best;
  }
  /* Calle, sentido y desvío lateral de un vehículo */
  function locate(x, z, h) {
    const q = near(x, z); if (!q) return null; const fwd = Math.cos(h - q.h) >= 0, D = fwd ? q.e.f : q.e.r, dh = q.h + (fwd ? 0 : Math.PI);
    return { D, s: fwd ? q.s : q.e.len - q.s, lat: (x - q.px) * -Math.cos(dh) + (z - q.pz) * Math.sin(dh), d: q.d, h: dh };
  }
  function inPoly(x, z, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [p, q] = poly[j]; if ((b > z) !== (q > z) && x < (p - a) * (z - b) / (q - b) + a) c = !c; } return c; }
  function onRoad(x, z) {
    const q = near(x, z); if (!q) return false; if (q.d < HALF) return true; if (q.d > WALL) return false;
    for (const id of [q.e.a, q.e.b]) { const N = node[id]; if (len2(N.x - x, N.z - z) < 34) for (const f of N.fillets) if (inPoly(x, z, [[N.x, N.z], ...f])) return true; }
    return false;
  }
  /* Trazada dentro de un cruce, de un carril al mismo carril de otra calle */
  function turn(D0, D1, off) {
    const p = pose(D0, D0.len - trimB(D0), off), q = pose(D1, trimA(D1), off), a = wrap(q.h - p.h), ch = len2(q.x - p.x, q.z - p.z), k = Math.abs(a) < .05 ? ch / 3 : ch * 2 / 3 * Math.tan(a / 4) / Math.sin(a / 2);
    const c = [[p.x, p.z], [p.x + Math.sin(p.h) * k, p.z + Math.cos(p.h) * k], [q.x - Math.sin(q.h) * k, q.z - Math.cos(q.h) * k], [q.x, q.z]];
    const at = t => { const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(i => c.reduce((s, v, n) => s + v[i] * w[n], 0)); };
    let len = 0, o = at(0); for (let i = 1; i <= 10; i++) { const v = at(i / 10); len += len2(v[0] - o[0], v[1] - o[1]); o = v; }
    return { at, len, angle: a };
  }
  const between = (a, b) => dirs.find(D => D.a === a && D.b === b);
  /* La parada se coloca en el tramo más recto de la calle */
  function stopAt(D) {
    if (D.stop) return D.stop; let best = 1e9;
    for (let s = trimA(D) + 26; s < D.len - trimB(D) - 24; s += 3) { const bend = Math.abs(wrap(pose(D, s + 12).h - pose(D, s - 12).h)) + Math.abs(s / D.len - .5) * .15; if (bend < best) { best = bend; D.stop = s; } }
    return D.stop;
  }
  return { HALF, WALL, nodes: node, edges, dirs, pose, near, locate, onRoad, turn, light, between, stopAt, trimA, trimB, wrap };
})();
if (typeof module !== 'undefined') module.exports = Calles;
