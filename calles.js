'use strict';
/* Red de calles: curvas que se cruzan en nodos con nombre. Sin gráficos.
   Rumbo h: (sin h, cos h) es "adelante" y (-cos h, sin h) es "derecha". */
const Calles = (() => {
  const HALF = 7.5, WALL = 12.5, STEP = 2;      // media calzada, línea de fachada, muestreo
  const nodes = {
    B: [330, 40], C: [560, 110], G: [660, 320], J: [560, 520], I: [340, 575], H: [110, 510],
    D: [20, 290], E: [230, 225], F: [440, 250], K: [200, 400], L: [400, 410],
    // Colinas y mirador (norte)
    M1: [335, -150], M2: [110, -330], M3: [560, -330], M4: [335, -545], M5: [70, -660], M6: [650, -660],
    // Distrito Financiero (este)
    T1: [810, 90], T2: [1020, 60], T3: [1240, 110], T4: [800, 300], T5: [1020, 285], T6: [1250, 315], T7: [810, 500], T8: [1025, 505], T9: [1240, 520],
    // Puerto (sureste) e isla (sur)
    P2: [1030, 800], S1: [335, 930], S2: [165, 1170], S3: [505, 1175],
    // Campo (oeste)
    W1: [-170, 300], W2: [-220, 500], W3: [-480, 250], W4: [-780, 420], W5: [-760, 20], W6: [-420, -190],
  };
  // Cada vía es una curva suave que pasa por nodos (letras) y puntos intermedios
  const ways = [
    { closed: true, pts: ['D', [50, 130], [175, 62], 'B', [415, 22], [490, 78], 'C', [655, 160], [650, 240], 'G', [655, 400], [612, 462], 'J', [495, 575], [415, 548], 'I', [278, 545], [185, 580], 'H', [38, 445], [52, 365]] },
    { pts: ['D', [92, 292], [160, 226], 'E', [305, 186], [372, 236], 'F', [520, 322], [592, 296], 'G'] },
    { pts: ['B', [300, 100], [240, 160], 'E', [232, 315], 'K', [150, 452], 'H'] },
    { pts: ['C', [522, 185], 'F', [408, 330], 'L', [355, 492], 'I'] },
    { pts: ['K', [300, 428], 'L', [488, 450], 'J'] },
    // De aquí en adelante, fuera del centro. zona decide el paisaje, y muro hasta dónde se puede circular desde el eje
    { zona: 'colinas', name: 'Subida al Mirador', pts: ['B', [318, -50], 'M1', [240, -225], 'M2', [40, -480], 'M5', [190, -790], [430, -815], 'M6', [700, -480], 'M3', [450, -225], 'M1'] },
    { zona: 'colinas', name: 'Carretera del Observatorio', pts: ['M2', [200, -470], 'M4', [445, -440], 'M3'] },
    { zona: 'colinas', name: 'Cuesta de las Villas', pts: ['M4', [470, -640], 'M6'] },
    { zona: 'financiero', name: 'Avenida del Capital', pts: ['C', [598, 38], [695, 18], 'T1', [915, 62], 'T2', [1130, 72], 'T3'] },
    { zona: 'financiero', name: 'Bulevar Central', pts: ['G', 'T4', [910, 280], 'T5', [1135, 302], 'T6'] },
    { zona: 'financiero', name: 'Calle de la Bolsa', pts: ['J', [680, 545], 'T7', [915, 515], 'T8', [1135, 500], 'T9'] },
    { zona: 'financiero', name: 'Calle de los Rascacielos', pts: ['T1', [818, 195], 'T4', [792, 400], 'T7'] },
    { zona: 'financiero', name: 'Avenida de las Torres', pts: ['T2', [1032, 170], 'T5', [1012, 395], 'T8'] },
    { zona: 'financiero', name: 'Ronda Este', pts: ['T3', [1262, 210], 'T6', [1258, 420], 'T9'] },
    { zona: 'puerto', name: 'Camino de los Muelles', pts: ['T7', [790, 640], [845, 775], 'P2', [1200, 790], [1268, 660], 'T9'] },
    { zona: 'puerto', name: 'Calle de la Lonja', pts: ['T8', [1040, 650], 'P2'] },
    { zona: 'puente', name: 'Puente de la Bahía', pts: ['I', [338, 750], 'S1'] },
    { zona: 'puente', name: 'Puente Largo', pts: ['P2', [1025, 925], [900, 1085], [700, 1165], 'S3'] },
    { zona: 'isla', name: 'Paseo de la Isla', pts: ['S1', [205, 1000], 'S2', [225, 1285], [345, 1320], [455, 1280], 'S3', [470, 1000], 'S1'] },
    { zona: 'isla', name: 'Calle de la Feria', pts: ['S2', [335, 1135], 'S3'] },
    { zona: 'campo', name: 'Carretera del Oeste', pts: ['D', [-70, 300], 'W1', [-320, 262], 'W3', [-630, 320], 'W4'] },
    { zona: 'campo', name: 'Carretera del Aeródromo', muro: 78, pts: ['H', [-20, 562], 'W2', [-480, 560], 'W4'] },
    { zona: 'campo', name: 'Camino del Pozo', pts: ['W1', [-205, 400], 'W2'] },
    { zona: 'campo', name: 'Pista del Cañón', pts: ['W4', [-890, 230], 'W5', [-610, -150], 'W6', [-260, 60], 'W1'] },
    { zona: 'campo', name: 'Camino de los Molinos', pts: ['W3', [-600, 110], 'W5'] },
    { zona: 'sierra', name: 'Puerto de la Sierra', pts: ['W6', [-330, -430], [-140, -625], 'M5'] },
    { zona: 'sierra', name: 'Autovía de la Sierra', pts: ['M6', [850, -685], [1130, -400], [1235, -110], 'T3'] },
    { zona: 'sierra', name: 'Bajada del Embalse', pts: ['M3', [745, -210], [800, -70], 'T1'] },
  ];
  const MURO = { campo: 44, sierra: 17 };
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
      if (typeof end === 'string') { raw.push(nodes[end]); edges.push(Object.assign(resample(from, end, raw), { way, zone: w.zona || 'centro', name: w.name, wall: w.muro || MURO[w.zona] || WALL })); raw = []; from = end; }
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
  const CELL = 80, grid = new Map(), key = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
  for (const e of edges) for (let i = 0; i < e.pts.length - 1; i++) { const k = key(e.pts[i].x, e.pts[i].z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([e, i]); }
  function near(x, z) {
    let best = null, bd = 1e9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [e, i] of grid.get(key(x + a * CELL, z + b * CELL)) || []) {
      const p = e.pts[i], q = e.pts[i + 1], dx = q.x - p.x, dz = q.z - p.z, f = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz))), px = p.x + dx * f, pz = p.z + dz * f, d = (px - x) ** 2 + (pz - z) ** 2;
      if (d < bd) { bd = d; best = { e, s: (i + f) * e.ds, px, pz, h: p.h }; }
    }
    if (best) best.d = Math.sqrt(bd); return best;
  }
  /* Cuánto se sale un punto del terreno por el que se puede circular (negativo si está dentro) y hacia dónde hay que volver */
  function edge(x, z) {
    let best = null, bd = 1e9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [e, i] of grid.get(key(x + a * CELL, z + b * CELL)) || []) {
      const p = e.pts[i], q = e.pts[i + 1], dx = q.x - p.x, dz = q.z - p.z, f = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz))), px = p.x + dx * f, pz = p.z + dz * f, d2 = (px - x) ** 2 + (pz - z) ** 2, lim = bd + e.wall;
      if (lim > 0 && d2 < lim * lim) { bd = Math.sqrt(d2) - e.wall; best = { e, px, pz, h: p.h }; }
    }
    if (best) { best.over = bd; best.d = bd + best.e.wall; } return best;
  }
  /* Relieve: altura del suelo en cualquier punto. Es suave, así que calles, aceras y vehículos se apoyan en ella sin más */
  const dome = (x, z, cx, cz, rx, rz, h) => { const t = Math.hypot((x - cx) / rx, (z - cz) / rz); return t >= 1 ? 0 : h * Math.cos(t * Math.PI / 2) ** 2; };
  const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  function land(x, z) {   // el terreno, sin puentes. Nunca baja de 0, que es el nivel del mar
    let y = 0;
    if (z < 40) y += dome(x, z, 345, -570, 640, 560, 58) + dome(x, z, 1060, -330, 330, 340, 24) + dome(x, z, -200, -420, 330, 330, 26);
    if (x > 780) y += dome(x, z, 1090, 190, 300, 300, 13);
    if (x < -60) y += ease((-60 - x) / 220) * (4.5 + 4.5 * Math.sin(x / 66 + .6) * Math.cos(z / 74) + dome(x, z, -770, 40, 330, 330, 24)) * ease((700 - z) / 220);
    y += (ease((-880 - z) / 260) + ease((-985 - x) / 240) + ease((x - 1345) / 240) * ease((760 - z) / 200)) * (70 + 26 * Math.sin(x / 90) * Math.cos(z / 80));   // montañas que cierran el mapa
    return y;
  }
  function height(x, z) {
    let y = land(x, z);
    if (z > 578 && (x < 740 || z > 805)) { const q = near(x, z); if (q && q.e.zone === 'puente' && q.d < WALL + 6) y += (q.e.len > 450 ? 16 : 13) * Math.sin(Math.PI * q.s / q.e.len) ** 2; }   // los puentes suben hacia el centro
    return y;
  }
  /* Pendiente hacia delante y hacia la izquierda de un rumbo */
  function slope(x, z, h, b = 3) {
    const s = Math.sin(h), c = Math.cos(h), g = (u, v) => (height(x + u * b, z + v * b) - height(x - u * b, z - v * b)) / (2 * b); return [g(s, c), g(c, -s)];
  }
  /* Explanadas asfaltadas fuera de la carretera: x, z, rumbo, ancho y largo */
  const pads = [];
  { const D = dirs.find(D => D.a === 'W2' && D.b === 'W4'), p = pose(D, D.len * .5, 46); pads.push({ kind: 'pista', x: p.x, z: p.z, h: p.h, w: 26, l: 230 }); }
  const onPad = (x, z) => pads.some(p => { const dx = x - p.x, dz = z - p.z, s = Math.sin(p.h), c = Math.cos(p.h); return Math.abs(dx * s + dz * c) < p.l / 2 && Math.abs(dz * s - dx * c) < p.w / 2; });
  /* Calle, sentido y desvío lateral de un vehículo */
  function locate(x, z, h) {
    const q = near(x, z); if (!q) return null; const fwd = Math.cos(h - q.h) >= 0, D = fwd ? q.e.f : q.e.r, dh = q.h + (fwd ? 0 : Math.PI);
    return { D, s: fwd ? q.s : q.e.len - q.s, lat: (x - q.px) * -Math.cos(dh) + (z - q.pz) * Math.sin(dh), d: q.d, h: dh };
  }
  function inPoly(x, z, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [p, q] = poly[j]; if ((b > z) !== (q > z) && x < (p - a) * (z - b) / (q - b) + a) c = !c; } return c; }
  function onRoad(x, z) {
    const q = near(x, z); if (!q) return false; if (q.d < HALF) return true; if (onPad(x, z)) return true; if (q.d > WALL) return false;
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
  return { HALF, WALL, nodes: node, edges, dirs, pose, near, edge, height, land, slope, pads, locate, onRoad, turn, light, between, stopAt, trimA, trimB, wrap };
})();
if (typeof module !== 'undefined') module.exports = Calles;
