'use strict';
{
const $ = id => document.getElementById(id);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // ciudad siempre igual
const pick = a => a[Math.floor(rnd() * a.length)];

/* ---------- Datos del juego ---------- */
const { HALF, WALL, pose, near, edge, height, slope, locate, onRoad, trimA, trimB, stopAt, between, wrap } = Calles;   // red de calles: calles.js
const BUS_LANE = 5.5, CAR_LANE = 2.1;
const FARE = 1.5;

const LINES = [
  { n: 1, name: 'Centro – Playa', color: '#d92b34', mood: 'dia', info: 'del centro al mar',
    path: 'BEKLJIH', stops: [1,2,3,4,5],
    names: ['Mercado', 'Plaza del Reloj', 'Teatro', 'Paseo Marítimo', 'Playa del Faro'] },
  { n: 2, name: 'Ensanche', color: '#1c7f56', mood: 'tarde', info: 'vuelta por los barrios',
    path: 'GFEDHKEBC', stops: [1,2,3,4,5,6,7],
    names: ['Jardines', 'Biblioteca', 'Molino', 'Instituto', 'Hospital', 'Avenida Mayor', 'Estación Norte'] },
  { n: 3, name: 'Búho nocturno', color: '#34408f', mood: 'noche', wx: 'lluvia', info: 'de noche y con lluvia',
    path: 'HDBCFLKEFGJ', stops: [1,2,3,4,5,6,7,8,9],
    names: ['Universidad', 'Estación Norte', 'Cines', 'Catedral', 'Plaza del Reloj', 'Hospital', 'Museo', 'Avenida del Este', 'Puerto'] },
  // A partir de aquí, por el mapa grande. rural: fuera de la ciudad, con límite de 90 y horarios más ágiles
  { n: 4, name: 'Rascacielos', color: '#6a5acd', mood: 'dia', info: 'por el Distrito Financiero', path: ['G', 'T4', 'T5', 'T2', 'T3', 'T6', 'T9', 'T8', 'T7', 'J'], stops: [0, 1, 2, 4, 6, 7, 8], names: ['Bulevar Central', 'Las Torres', 'Congresos', 'Ronda Este', 'La Bolsa', 'Banco Central', 'Puerto Viejo'] },
  { n: 5, name: 'Muelles – Isla de la Feria', color: '#0f8fb0', mood: 'tarde', info: 'cruza los dos puentes', path: ['T4', 'T7', 'P2', 'S3', 'S2', 'S1', 'I'], stops: [0, 1, 3, 4, 5], names: ['Rascacielos', 'Muelles', 'La Feria', 'Paseo de las Palmeras', 'Paseo Marítimo'] },
  { n: 6, name: 'Subida al Mirador', color: '#b8553c', mood: 'tarde', info: 'cuestas hasta el observatorio', path: ['E', 'B', 'M1', 'M2', 'M4', 'M6', 'M3', 'M1', 'B'], stops: [0, 1, 2, 3, 4, 5, 6, 7], names: ['Molino', 'Subida al Mirador', 'Las Villas', 'Observatorio', 'Cuesta de las Villas', 'Torre de la Radio', 'Vista Alegre', 'Estación Norte'] },
  { n: 7, name: 'Pueblos del Oeste', color: '#a9752b', rural: true, mood: 'dia', info: 'entre granjas, hasta el aeródromo', path: ['D', 'W1', 'W3', 'W4', 'W2', 'H'], stops: [0, 1, 2, 3, 4], names: ['Cruce del Oeste', 'Granja Vieja', 'Tierra Seca', 'Aeródromo', 'Universidad'] },
  { n: 8, name: 'Cañón y molinos', color: '#c2572b', rural: true, mood: 'tarde', info: 'pista de tierra entre rocas', path: ['W2', 'W1', 'W3', 'W5', 'W6', 'W1', 'D'], stops: [0, 1, 2, 3, 4, 5], names: ['El Pozo', 'Granja Vieja', 'Los Molinos', 'Mirador del Cañón', 'Las Rocas', 'Puerta del Oeste'] },
  { n: 9, name: 'Embalse y observatorio', color: '#2f7f6b', rural: true, mood: 'dia', info: 'del lago a la cima', path: ['T1', 'M3', 'M4', 'M2', 'M5', 'M6'], stops: [0, 1, 2, 3, 4], names: ['Embalse', 'Observatorio', 'Las Villas', 'Pinar Alto', 'Torre de la Radio'] },
  { n: 10, name: 'Puerto de la Sierra', color: '#4c6b3c', rural: true, mood: 'dia', info: 'la montaña de lado a lado', path: ['T3', 'M6', 'M5', 'W6', 'W1', 'D'], stops: [0, 1, 2, 3, 4], names: ['Autovía de la Sierra', 'Balcón Norte', 'Puerto de la Sierra', 'Las Rocas', 'Puerta del Oeste'] },
  { n: 11, name: 'La Gran Vuelta', color: '#23323a', rural: true, mood: 'dia', info: 'todo el mapa en un solo viaje', path: ['C', 'T1', 'T2', 'T3', 'M6', 'M5', 'W6', 'W5', 'W4', 'W2', 'H', 'I', 'S1', 'S3', 'P2', 'T8', 'T5', 'T4', 'G'], stops: [0, 2, 3, 5, 6, 8, 10, 12, 14, 17], names: ['Avenida del Capital', 'Congresos', 'Autovía de la Sierra', 'Puerto de la Sierra', 'Mirador del Cañón', 'Aeródromo', 'Paseo Marítimo', 'La Feria', 'La Lonja', 'Bulevar Central'] },
];
const FREE = { n: 'L', name: 'Conducción libre', color: '#1b78c2', free: true, mood: 'dia', names: ['Conducción libre'] };
const HOURS = [['dia', 'Salir por la mañana', '#8fd0e6', 9], ['tarde', 'Salir al atardecer', '#ffc39a', 18.4], ['noche', 'Salir de noche', '#2b3a5c', 22.3]], horaDe = id => (HOURS.find(q => q[0] === id) || HOURS[0])[3];
const STREETS = ['Ronda del Litoral', 'Avenida Mayor', 'Calle del Molino', 'Paseo del Teatro', 'Gran Vía del Puerto'];
const TRAFFIC = [['nada', 0], ['poco', 12], ['normal', 28]];
let tab = 'free';
const BUSES = [
  { id: 'urbano', name: 'Urbano 11', info: '40 plazas, equilibrado', grip: 1, lean: 1, len: 11, h: 3, cap: 40, acc: 2.3, price: 0, rake: .18, num: '114' },
  { id: 'mini', name: 'Microbús', info: '26 plazas, rápido y ágil en las curvas', grip: 1.14, lean: .8, len: 8, h: 2.8, cap: 26, acc: 3, price: 120, rake: .4, style: 'diagonal', num: '27', seat: '#d9702b', seat2: '#a9531c' },
  { id: 'doble', name: 'Dos pisos', info: '75 plazas, pesado, se inclina mucho', grip: .86, lean: 1.6, len: 10.6, h: 4.3, cap: 75, acc: 2, price: 300, deck: true, style: 'recto', num: '305', seat: '#8f2f3a', seat2: '#6f222c' },
  { id: 'rural', name: 'Rural clásico', info: '32 plazas, de morro, se agarra a la tierra', grip: 1.02, lean: 1.25, len: 9.6, h: 2.95, cap: 32, acc: 2.4, price: 200, eye: 2.35, nose: 1.75, base: 6.7, wr: .56, sill: 1.6, rake: .1, dirt: true, style: 'recto', num: '58', seat: '#8a5a34', seat2: '#6b4427' },
  { id: 'autocar', name: 'Gran Turismo', info: '55 plazas, el más rápido: 110 km/h', grip: 1.04, lean: 1.1, len: 12, h: 3.5, cap: 55, acc: 2.5, eye: 2.7, top: 31, price: 380, sill: 1.85, rake: .62, solid: 1.3, wr: .52, style: 'diagonal', num: '820', seat: '#3b3f6b', seat2: '#2b2e52' },
  { id: 'electrico', name: 'Eléctrico', info: '70 plazas, silencioso, sale disparado', grip: 1.08, lean: .75, len: 12, h: 3.05, cap: 70, acc: 3.4, price: 450, rake: .42, quiet: true, style: 'diagonal', num: '901', seat: '#2f8f7a', seat2: '#226b5b' },
  { id: 'articulado', name: 'Articulado 18', info: '120 plazas, dos cuerpos con fuelle', grip: .95, lean: 1.1, len: 10.4, h: 3, cap: 120, acc: 2.1, price: 600, tail: 7.1, axle: 4.7, rake: .2, num: '718' },
];
/* Taller: cada autobús guarda sus mejoras; los adornos se compran una vez y sirven para todos */
const PIEZAS = [['motor', 'Motor', 'más aceleración y velocidad', [80, 160, 280]], ['freno', 'Frenos', 'para en menos metros', [50, 110, 190]], ['ruedas', 'Neumáticos', 'más agarre, también en mojado', [60, 130, 220]], ['susp', 'Suspensión', 'se inclina y rebota menos', [40, 90, 160]]];
const LLANTAS = [['De serie', 0], ['Deportivas', 60], ['Doradas', 120], ['Cromadas', 90]], NEONES = [['Sin neón', 0, ''], ['Azul', 80, '#1e90ff'], ['Verde', 80, '#1fe06a'], ['Morado', 80, '#a03cff'], ['Rojo', 80, '#ff2a30'], ['Ámbar', 80, '#ff9a1e']];
const tuned = b => { const t = save.tune[b.id] || {}, m = t.motor || 0, f = t.freno || 0, r = t.ruedas || 0, s = t.susp || 0; return { ...b, acc: b.acc * (1 + .13 * m), top: (b.top || 25) + 1.4 * m, freno: 1 + .13 * f, grip: b.grip * (1 + .05 * r), mojado: 1 - .22 * r, lean: b.lean * (1 - .17 * s), susp: 1 - .18 * s, llanta: t.llanta || 0, neon: (NEONES[t.neon] || NEONES[0])[2] }; };
const PAINTS = ['#d92b34', '#1b78c2', '#f2a51d', '#1c8a5c', '#f3f1ea', '#17909c', '#e2622b', '#2b3036'];
/* ---------- Partida guardada ---------- */
const KEY = 'ultima-parada-v1';
const save = { money: 0, owned: ['urbano'], bus: 'urbano', paint: 0, stars: [0, 0, 0], assist: 1, mute: false, cam: 1, fov: 60, look: true, guide: false, st: {}, tier: {}, traf: 2, hour: 'dia', people: false, best: {}, zones: ['centro'], avanza: true, clima: 'cambia', tune: {}, extras: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* sin almacenamiento */ }
save.fov = clamp(Math.round(+save.fov / 5) * 5 || 60, 45, 90);
FREE.mood = HOURS.some(q => q[0] === save.hour) ? save.hour : 'dia'; if (!TRAFFIC[save.traf]) save.traf = 2;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* idem */ } };
/* Siempre horizontal: si el móvil está en vertical (o con el giro bloqueado) se gira todo el juego 90° */
const touch = matchMedia('(pointer:coarse)'); let rot = false, VW = 0, VH = 0;
const area = () => { const d = document.documentElement; return [Math.max(innerWidth, d.clientWidth), Math.max(innerHeight, d.clientHeight)]; };   // todo el hueco disponible
function layout() {
  const [W, H] = area(); rot = touch.matches && H > W; VW = rot ? H : W; VH = rot ? W : H;
  const a = $('app'); a.style.width = VW + 'px'; a.style.height = VH + 'px'; a.style.transform = rot ? `translateX(${W}px) rotate(90deg)` : '';
  a.className = (rot ? 'rot ' : '') + (VW > VH ? 'land ' : '') + (VW > VH && VH <= 560 ? 'low' : '');
}
layout();
const eur = x => x.toFixed(2).replace('.', ',').replace(',00', '') + ' €';

/* ---------- Sonido ---------- */
let ac, engine, engine2, engCut, engGain, master, road, tyre, wet;
function initAudio() {
  if (ac) { ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.connect(ac.destination); master.gain.value = save.mute ? 0 : 1;
    engine = ac.createOscillator(); engine.type = 'sawtooth'; engine2 = ac.createOscillator(); engine2.type = 'square';
    const f = engCut = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 230; engine2.connect(f); engine2.start();
    // Un solo ruido en bucle, filtrado de tres maneras: rodadura y viento, neumáticos y lluvia
    const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true; ns.start();
    [road, tyre, wet] = [['lowpass', 420, .7], ['bandpass', 1050, 7], ['highpass', 3800, .5]].map(([type, fr, q]) => { const b = ac.createBiquadFilter(), g = ac.createGain(); b.type = type; b.frequency.value = fr; b.Q.value = q; g.gain.value = 0; ns.connect(b).connect(g).connect(master); return g; });
    engGain = ac.createGain(); engGain.gain.value = 0;
    engine.connect(f).connect(engGain).connect(master); engine.start();
  } catch (e) { ac = null; }
}
function tone(freq, dur, vol = .15, type = 'sine', when = 0) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur);
}
function hiss(dur, vol = .2, cut = 2500, when = 0) {
  if (!ac) return;
  const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = cut; g.gain.value = vol;
  s.connect(f).connect(g).connect(master); s.start(ac.currentTime + when);
}
function hush() { if (ac) for (const g of [engGain, road, tyre, wet]) g.gain.setTargetAtTime(0, ac.currentTime, .06); }
function thud(p) { hiss(.35, clamp(p, .15, 1), 170); tone(70, .3, clamp(p * .5, .1, .45), 'triangle'); if (p > .5) hiss(.5, .3 * p, 2600); }
function driveSound(gas) {
  if (!ac) return; const t = ac.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, t, .07), v = Math.abs(bus.v), q = bus.spec.quiet ? .45 : 1, f = bus.spec.quiet ? 90 + v * 17 : 26 + bus.rpm * 66;
  engine.frequency.setTargetAtTime(f, t, .05); engine2.frequency.setTargetAtTime(f / 2, t, .05); engCut.frequency.setTargetAtTime(170 + bus.rpm * 330 + bus.thr * 360, t, .06);
  set(engGain, (.08 + bus.thr * .1) * q); set(road, Math.min(.34, v * v * .0007) + (run.curb && v > 1 ? .22 : 0)); set(tyre, clamp((run.skid - .6) * .16, 0, lerp(.34, .12, mood.wet))); set(wet, mood.lluvia * .055);
}
const BOCINAS = [['De serie', 0, () => { tone(311, .5, .16, 'square'); tone(392, .5, .16, 'square'); }], ['Camión', 40, () => { for (const f of [147, 185, 220]) tone(f, .9, .15, 'sawtooth'); }], ['Barco', 60, () => { for (const f of [82, 123, 164]) tone(f, 1.7, .2, 'sawtooth'); }], ['Tren', 60, () => { for (const t of [0, .55]) for (const f of [277, 330, 415, 494]) tone(f, t ? 1 : .4, .09, 'square', t); }], ['Cucaracha', 90, () => [[262, 0], [262, .13], [262, .26], [349, .39], [440, .72], [262, 1.05], [262, 1.18], [262, 1.31], [349, 1.44], [440, 1.77]].forEach(([f, t]) => tone(f * 1.5, .17, .15, 'square', t))]];
const tuneOf = () => save.tune[save.bus] = save.tune[save.bus] || {};
const horn = () => (BOCINAS[tuneOf().bocina] || BOCINAS[0])[2]();

/* ---------- Escena ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.querySelector('#menu header p').textContent = 'Este navegador no puede mostrar gráficos 3D (WebGL). Prueba con Safari actualizado.'; throw e; }
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, .5, 900);
const hemi = new THREE.HemisphereLight('#fff', '#998', 1.5);
const sun = new THREE.DirectionalLight('#fff', 3);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 220 });
sun.shadow.bias = -.0006; sun.shadow.normalBias = .08;
scene.add(hemi, sun, sun.target);
scene.fog = new THREE.Fog('#fff', 90, 330);

/* Lo pequeño deja de dibujarse a partir de cierta distancia */
const FARS = [];
/* Una vez en la tarjeta gráfica, la geometría fija no hace falta también en memoria */
function frugal(g) { g.computeBoundingSphere(); for (const k in g.attributes) g.attributes[k].onUpload(function () { this.array = null; }); return g; }
function hideFar() { const x = camera.position.x, z = camera.position.z; for (const [m, a, b, f] of FARS) m.visible = (a - x) ** 2 + (b - z) ** 2 < Math.min(f, scene.fog.far + 130) ** 2; }
/* Constructor de geometría fusionada: toda la ciudad en pocas llamadas de dibujo */
class Merge {
  constructor(hug = false) { this.p = []; this.n = []; this.c = []; this.u = []; this.y0 = hug ? null : 0; }   // hug: cada pieza se apoya en el relieve
  lift(x, z) { return this.y0 === null ? height(x, z) : this.y0; }
  quad(a, b, c, d, nor, col, uv = [0, 0, 1, 1]) {
    [a, b, c, d] = [a, b, c, d].map(q => [q[0], q[1] + this.lift(q[0], q[2]), q[2]]); this.p.push(...a, ...b, ...c, ...a, ...c, ...d);
    const [u0, v0, u1, v1] = uv;
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    const k = new THREE.Color(col);
    for (let i = 0; i < 6; i++) { this.n.push(...nor); this.c.push(k.r, k.g, k.b); }
  }
  flat(x, z, w, d, y, col) {
    this.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], [0, 1, 0], col);
  }
  walls(x, z, w, d, y0, y1, col, uw, uh) {
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, o = Math.floor(rnd() * 8) / 8;
    const uv = l => [o, 0, o + Math.max(1, Math.round(l / uw * 8)) / 8, Math.max(1, Math.round((y1 - y0) / uh * 8)) / 8];
    this.quad([a, y0, e], [b, y0, e], [b, y1, e], [a, y1, e], [0, 0, 1], col, uv(w));
    this.quad([b, y0, c], [a, y0, c], [a, y1, c], [b, y1, c], [0, 0, -1], col, uv(w));
    this.quad([b, y0, e], [b, y0, c], [b, y1, c], [b, y1, e], [1, 0, 0], col, uv(d));
    this.quad([a, y0, c], [a, y0, e], [a, y1, e], [a, y1, c], [-1, 0, 0], col, uv(d));
  }
  tri(a, b, c, y, col, deep = 0) {   // triángulo de suelo, siempre mirando hacia arriba. Se parte si el relieve se curva por debajo
    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) [b, c] = [c, b];
    const A = this.lift(...a), B = this.lift(...b), C = this.lift(...c);
    if (this.y0 === null && deep < 5) {
      const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], off = (p, q, P, Q) => { const m = mid(p, q); return Math.abs(height(m[0], m[1]) - (P + Q) / 2); }, e = [off(a, b, A, B), off(b, c, B, C), off(c, a, C, A)], w = Math.max(...e);
      if (w > .012) { const [p, q, o] = w === e[0] ? [a, b, c] : w === e[1] ? [b, c, a] : [c, a, b], m = mid(p, q); this.tri(p, m, o, y, col, deep + 1); this.tri(m, q, o, y, col, deep + 1); return; }
    }
    const k = new THREE.Color(col), ux = b[0] - a[0], uy = B - A, uz = b[1] - a[1], vx = c[0] - a[0], vy = C - A, vz = c[1] - a[1]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const [p, h] of [[a, A], [b, B], [c, C]]) { this.p.push(p[0], y + h, p[1]); this.n.push(nx, ny, nz); this.c.push(k.r, k.g, k.b); this.u.push(0, 0); }
  }
  ribbon(a, b, y0, y1, col) {   // tira vertical visible por los dos lados, que sigue la pendiente
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l];
    this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n, col); this.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], n.map(v => -v), col);
  }
  four(a, b, c, d, y, col) { this.tri(a, b, c, y, col); this.tri(a, c, d, y, col); }
  strip(D, s0, s1, o0, o1, y, col) {   // banda que sigue la curva de la calle
    const n = Math.max(1, Math.ceil((s1 - s0) / 2)); let A, B;
    for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, p = pose(D, s, o0), q = pose(D, s, o1), a = [p.x, p.z], b = [q.x, q.z]; if (A) this.four(A, B, b, a, y, col); A = a; B = b; }
  }
  turnFrom(i0, x, z, h, y = 0) {   // coloca lo añadido desde i0 en (x, z) con rumbo h
    const c = Math.cos(h), d = Math.sin(h);
    for (let i = i0; i < this.p.length; i += 3) { const a = this.p[i], b = this.p[i + 2]; this.p[i] = x + a * c + b * d; this.p[i + 1] += y; this.p[i + 2] = z - a * d + b * c; const m = this.n[i], n = this.n[i + 2]; this.n[i] = m * c + n * d; this.n[i + 2] = -m * d + n * c; }
  }
  add(geo, col, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = sx, sz = sx) {
    y += this.lift(x, z); const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz)));
    const k = new THREE.Color(col), n = g.attributes.position.count, P0 = g.attributes.position.array, N0 = g.attributes.normal.array;
    for (let i = 0; i < n * 3; i++) { this.p.push(P0[i]); this.n.push(N0[i]); }
    for (let i = 0; i < n; i++) { this.c.push(k.r, k.g, k.b); this.u.push(0, 0); }
    return this;
  }
  box(x, y, z, w, h, d, col, ry = 0) { return this.add(BOX, col, x, y, z, ry, w, h, d); }
  tiles(mat, cast = false, receive = true, size = 160, far = 1e9) {   // divide en zonas para no dibujar lo que queda fuera de la vista
    const zones = new Map(), G = new THREE.Group(), p = this.p;
    for (let t = 0; t < p.length; t += 9) {
      const k = Math.floor((p[t] + p[t + 3] + p[t + 6]) / 3 / size) + ',' + Math.floor((p[t + 2] + p[t + 5] + p[t + 8]) / 3 / size);
      let z = zones.get(k); if (!z) zones.set(k, z = new Merge());
      for (let i = 0; i < 9; i++) { z.p.push(p[t + i]); z.n.push(this.n[t + i]); z.c.push(this.c[t + i]); } for (let i = 0, u = t / 3 * 2; i < 6; i++) z.u.push(this.u[u + i]);
    }
    for (const [k, z] of zones) { const m = z.mesh(mat, cast, receive), [a, b] = k.split(','); frugal(m.geometry); G.add(m); if (far < 1e9) FARS.push([m, (+a + .5) * size, (+b + .5) * size, far + size * .7]); } this.p = this.n = this.c = this.u = null; return G;
  }
  mesh(mat, cast = false, receive = true) {
    const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3));
    g.setAttribute('color', F(this.c, 3)); g.setAttribute('uv', F(this.u, 2));
    const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = receive; return m;
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
const BALL = new THREE.IcosahedronGeometry(1, 1), POLE = new THREE.CylinderGeometry(1, 1, 1, 7);
const vmat = new THREE.MeshLambertMaterial({ vertexColors: true }), groundMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: '#000' });

function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/* ---------- Ciudad ---------- */
const facadeMats = [], nightOnly = [];
const Paisaje = crearPaisaje({ Merge, scene, vmat, BALL, POLE, clamp, rnd, pick, canvasTex, FARS, frugal });
function buildCity() {
  const styles = [
    (g, x, y) => { g.fillStyle = '#51707d'; g.fillRect(x + 18, y + 14, 28, 42); g.fillStyle = '#8fb0b8'; g.fillRect(x + 18, y + 14, 28, 12); g.fillStyle = '#4c5558'; g.fillRect(x + 11, y + 46, 42, 3); for (let i = 0; i < 7; i++) g.fillRect(x + 12 + i * 6.5, y + 46, 2, 14); },
    (g, x, y) => { g.fillStyle = '#3f6f63'; g.fillRect(x + 10, y + 12, 44, 38); g.fillStyle = '#4d6873'; g.fillRect(x + 20, y + 12, 24, 38); g.fillStyle = '#fff'; g.fillRect(x + 31, y + 12, 2, 38); g.fillStyle = '#c9c2b6'; g.fillRect(x + 8, y + 50, 48, 4); },
    (g, x, y) => { g.fillStyle = '#48626e'; g.fillRect(x, y + 14, 64, 34); g.fillStyle = '#7b9aa5'; g.fillRect(x, y + 14, 64, 9); g.fillStyle = '#dcd8cf'; g.fillRect(x + 30, y + 14, 3, 34); g.fillRect(x + 62, y + 14, 2, 34); },
  ];
  for (const st of styles) {
    const map = canvasTex(512, 512, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#e4e0da'; for (let y = 0; y < 8; y++) g.fillRect(0, y * 64 + 61, 512, 3); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) st(g, x * 64, y * 64); });
    const em = canvasTex(512, 512, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (rnd() < .4) { g.fillStyle = pick(['#ffcf7a', '#ffe2a8', '#e8b060', '#bcd4ff']); g.fillRect(x * 64 + 19, y * 64 + 14, 26, 33); } });
    facadeMats.push(new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: '#000', vertexColors: true }));
  }
  const shopDraw = lit => g => {
    g.fillStyle = lit ? '#000' : '#e9e2d6'; g.fillRect(0, 0, 512, 64);
    const c = ['#c8412f', '#2f7d6b', '#e5a92c', '#2e5d8c', '#a83a62', '#3f7d3a', '#d9702b', '#4b4b72'];
    for (let i = 0; i < 8; i++) {
      const x = i * 64;
      g.fillStyle = lit ? (i % 3 ? '#ffd58c' : '#000') : '#3c5660'; g.fillRect(x + 5, 24, 54, 36);
      if (!lit) { g.fillStyle = '#7d9ca5'; g.fillRect(x + 8, 27, 20, 14); for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#fff' : c[i]; g.fillRect(x + 2 + k * 10, 12, 10, 14); } g.fillStyle = c[i]; g.fillRect(x + 2, 3, 60, 9); }
    }
  };
  const shopMat = new THREE.MeshLambertMaterial({ map: canvasTex(512, 64, shopDraw(false)), emissiveMap: canvasTex(512, 64, shopDraw(true)), emissive: '#000' });
  facadeMats.push(shopMat);

  const fac = [new Merge(true), new Merge(true), new Merge(true)], shops = new Merge(true), solid = new Merge(true), glow = new Merge(true);
  const walls = ['#f2d9b0', '#e9b58e', '#f6ead4', '#d98e73', '#e8c56f', '#c9d6cf', '#f0c9b8', '#b9ccd8', '#fff4e2'];
  const roofs = ['#b8674a', '#8e8a84', '#a95b42', '#9c968c'];
  /* Construye algo alrededor del origen y lo coloca entero, sin deformarlo con la cuesta. Los cimientos tapan el desnivel */
  function place(X, Z, ry, w, d, make) {
    const M = [...fac, shops, solid], i0 = M.map(m => m.p.length), c = Math.cos(ry), s = Math.sin(ry), hs = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => height(X + a * w / 2 * c + b * d / 2 * s, Z - a * w / 2 * s + b * d / 2 * c)), y = Math.max(...hs), low = Math.min(...hs);
    M.forEach(m => m.y0 = 0); if (y - low > .15) solid.box(0, (low - y) / 2 - .1, 0, w, y - low + .2, d, '#b5aa9a'); make(y); M.forEach((m, k) => { m.y0 = null; m.turnFrom(i0[k], X, Z, ry, y); });
  }
  function building(X, Z, w, d, hMax, ry) { place(X, Z, ry, w, d, () => {
    const x = 0, z = 0;
    const fl = 3 + Math.floor(rnd() * hMax), h = 4 + fl * 3.2, col = pick(walls);
    shops.walls(x, z, w, d, .16, 4, '#ffffff', 40, 3.84 * 8);
    pick(fac).walls(x, z, w, d, 4, h, col, 25.6, 25.6);
    solid.box(x, h + .25, z, w + .7, .5, d + .7, '#efe6d8');
    solid.box(x, h + .55, z, w - .6, .15, d - .6, pick(roofs));
    solid.box(x, 4, z, w + .35, .3, d + .35, '#efe6d8');
    if (rnd() < .6) solid.box(x + (rnd() - .5) * w * .5, h + 1.5, z + (rnd() - .5) * d * .5, 3.4, 2, 3, '#d8d0c3');
    if (rnd() < .5) solid.box(x + (rnd() - .5) * w * .5, h + 1.2, z + (rnd() - .5) * d * .5, 1.4, 1.2, 2, '#8d9797');
  }); }
  const greens = ['#4f8f4a', '#6aa24c', '#3f7f4c', '#7aa845'];
  function tree(x, z, s = 1) {
    solid.add(POLE, '#6b4d38', x, 1.5 * s, z, 0, .16, 3 * s, .16);
    solid.add(BALL, pick(greens), x, 4 * s, z, rnd() * 6, 1.7 * s, 1.9 * s, 1.7 * s);
    solid.add(BALL, pick(greens), x + .8 * s, 3.4 * s, z + .5 * s, rnd() * 6, 1.1 * s);
  }
  const leaf = new THREE.ConeGeometry(.42, 3.4, 4).translate(0, 1.7, 0).rotateX(1.85);
  function palm(x, z) {
    solid.add(POLE, '#94755a', x, 3.4, z, 0, .2, 6.8, .2);
    for (let k = 0; k < 7; k++) solid.add(leaf, k % 2 ? '#4c8b46' : '#639c45', x, 6.8, z, k * .9 + x);
  }
  function lamp(x, z, dx, dz) {
    solid.add(POLE, '#35484f', x, 3.3, z, 0, .09, 6.4, .09);
    solid.box(x + dx * .9, 6.5, z + dz * .9, .16, .12, 1.9, '#35484f', Math.atan2(dx, dz));
    solid.box(x + dx * 1.7, 6.4, z + dz * 1.7, .6, .14, .6, '#fff3c4');
    const gx = x + dx * 4, gz = z + dz * 4, r = 9;
    glow.quad([gx - r, .13, gz + r], [gx + r, .13, gz + r], [gx + r, .13, gz - r], [gx - r, .13, gz - r], [0, 1, 0], '#fff');
  }

  const ground = new Merge(true), road = ground, busText = new Merge(true), SIDE = '#d6cec2', ASPH = '#5c6468', WHITE = '#f1efe8';
  const stops = LINES.flatMap(l => l.stops.map(k => { const D = between(l.path[k], l.path[k + 1]); return pose(D, stopAt(D), 9); }));
  const byStop = (p, r) => stops.some(q => Math.hypot(q.x - p.x, q.z - p.z) < r);
  const isCoast = D => 'HIJ'.includes(D.a) && 'HIJ'.includes(D.b), seaSide = D => isCoast(D) && pose(D, D.len / 2, 20).z > coastZ(pose(D, D.len / 2, 20).x);

  // Calzadas y aceras: bandas que siguen cada curva. Cada zona tiene su firme
  for (const { f: D, r: R } of Calles.edges) {
    const a = trimA(D), b = D.len - trimB(D), zone = D.e.zone, rural = zone === 'campo' || zone === 'sierra', dirt = (D.e.name || '').startsWith('Pista'), lane = !rural && zone !== 'puente' && zone !== 'colinas', asph = dirt ? '#a5825a' : ASPH, side = rural ? dirt ? '#b8955f' : '#a99a78' : SIDE, W = rural ? HALF + 1.6 : WALL;
    for (const q of [-1, 1]) { ground.strip(D, 0, D.len, Math.min(q * HALF, q * W), Math.max(q * HALF, q * W), .03, side); if (!rural) ground.strip(D, 0, D.len, Math.min(q * HALF, q * (HALF + .35)), Math.max(q * HALF, q * (HALF + .35)), .045, '#f3eee4'); ground.strip(D, 0, D.len, Math.min(0, q * HALF), Math.max(0, q * HALF), .06, asph); }
    if (!dirt) for (let s = a + 6; s < b - 7; s += rural ? 9 : 6) road.strip(D, s, s + (rural ? 5 : 3), -.08, .08, .09, lane ? WHITE : '#f0c948');
    for (const E of [D, R]) {
      const e0 = trimA(E), e1 = E.len - trimB(E);
      if (lane) { road.strip(E, e0 + 5, e1 - 5, 3.85, 7.35, .075, '#925048'); road.strip(E, e0 + 5, e1 - 5, 3.72, 3.88, .09, WHITE); } else if (!dirt) road.strip(E, e0 + 5, e1 - 5, 7, 7.16, .09, WHITE);
      if (!dirt) road.strip(E, e1 - 4.6, e1 - 4, .1, 7.3, .09, WHITE);
      if (!rural) for (let o = -6.9; o < 7.2; o += 1.4) road.strip(E, e1 - 3.2, e1 - .2, o - .35, o + .35, .09, WHITE);
      if (lane) for (const s of [e0 + 7, e1 - 15]) { const p = (x, o) => { const q = pose(E, x, o); return [q.x, .1, q.z]; }; busText.quad(p(s, 4.4), p(s, 6.8), p(s + 5, 6.8), p(s + 5, 4.4), [0, 1, 0], '#fff'); }
      // Farolas y árboles en la acera
      for (let s = e0 + 8, k = 0; s < e1 - 6; s += 13, k++) {
        const p = pose(E, s, rural ? 10 : 11.7), x = Math.cos(p.h), z = -Math.sin(p.h); if (byStop(p, 7)) continue;
        if (rural) { if (k % 6 === 0) lamp(p.x, p.z, x, z); continue; }
        if (k % 3 === 0) lamp(p.x, p.z, x, z); else if (zone === 'puente' || zone === 'puerto' || zone === 'colinas') continue; else if (seaSide(E) || zone === 'isla' || zone === 'financiero' && k % 3 === 1) palm(p.x, p.z); else if (k % 3 === 1) tree(p.x, p.z, .62);
      }
    }
  }
  for (const N of Object.values(Calles.nodes)) for (const f of N.fillets) for (let k = 0; k < f.length - 1; k++) {
    const out = p => { const d = Math.hypot(p[0] - N.x, p[1] - N.z); return [p[0] + (p[0] - N.x) / d * .4, p[1] + (p[1] - N.z) / d * .4]; };
    ground.tri([N.x, N.z], out(f[k]), out(f[k + 1]), .045, '#f3eee4'); ground.tri([N.x, N.z], f[k], f[k + 1], .06, N.arms.every(a => (a.D.e.name || '').startsWith('Pista')) ? '#a5825a' : ASPH);
  }
  // Plaza del Reloj y parques
  const parks = [[312, 382, 26, 'plaza'], [128, 200, 34, 'parque'], [548, 250, 34, 'parque'], [330, 300, 34, 'parque'], [150, 330, 26, 'parque']];
  for (const [cx, cz, R, kind] of parks) {
    const disc = (r, y, c) => { for (let k = 0; k < 28; k++) { const p = q => [cx + Math.cos(q / 28 * 6.2832) * r, cz + Math.sin(q / 28 * 6.2832) * r]; ground.tri([cx, cz], p(k), p(k + 1), y, c); } };
    disc(R, .015, kind === 'plaza' ? '#e3c7a4' : '#7fae5a');
    if (kind === 'plaza') {
      solid.box(cx, 9, cz, 5, 18, 5, '#e9c79c'); solid.box(cx, 18.4, cz, 6, .8, 6, '#fff4e2'); solid.add(new THREE.ConeGeometry(3.8, 6, 4), '#b8553c', cx, 21.8, cz, Math.PI / 4);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { solid.box(cx + a * 2.55, 15, cz + b * 2.55, a ? .1 : 3, 3, b ? .1 : 3, '#fffdf4'); solid.box(cx + a * 2.62, 15.4, cz + b * 2.62, a ? .1 : .2, 1.3, b ? .1 : .2, '#23383f'); }
    } else { disc(9, .02, '#dcc9a2'); solid.add(new THREE.CylinderGeometry(5, 5.3, .8, 16), '#d9d3c7', cx, .4, cz); solid.add(new THREE.CylinderGeometry(4.5, 4.5, .1, 16), '#58b4cf', cx, .85, cz); }
    for (let k = 0; k < 22; k++) { const a = k * 2.4, d = 10 + (k * 7.3) % (R - 11), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, q = near(x, z); if (!q || q.d > 14) tree(x, z, .9 + rnd() * .5); }
    for (let k = 0; k < 7; k++) { const a = k * .9, x = cx + Math.cos(a) * 9.5, z = cz + Math.sin(a) * 9.5; solid.box(x, .45, z, 2.2, .14, .6, '#9b6a43', Math.PI / 2 - a); }
  }
  // Edificios: primero los que dan a la calle, orientados según la curva; luego el relleno interior
  const placed = new Map(), cell = (x, z) => Math.floor(x / 40) * 4096 + Math.floor(z / 40);
  const about = (x, z) => { const o = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) o.push(...placed.get(cell(x + a * 40, z + b * 40)) || []); return o; };
  parks.push(...Paisaje.SITES);
  function fits(x, z, w, d, h) {   // w = fondo, d = fachada
    const ax = [Math.cos(h), -Math.sin(h)], az = [Math.sin(h), Math.cos(h)], pts = [];
    for (const u of [-.5, 0, .5]) for (const v of [-.5, -.25, 0, .25, .5]) pts.push([x + ax[0] * w * u + az[0] * d * v, z + ax[1] * w * u + az[1] * d * v]);
    for (const [a, b] of pts) { if (shore(a, b) < 6) return false; const q = edge(a, b); if (q && q.over < .45) return false; if (parks.some(p => Math.hypot(p[0] - a, p[1] - b) < p[2])) return false; }
    const cs = [pts[0], pts[4], pts[10], pts[14]];
    for (const o of about(x, z)) { if (Math.hypot(o.x - x, o.z - z) > 45) continue; let sep = false; for (const n of [ax, az, o.ax, o.az]) { const p = cs.map(c => c[0] * n[0] + c[1] * n[1]), q = o.cs.map(c => c[0] * n[0] + c[1] * n[1]); if (Math.max(...p) < Math.min(...q) + .02 || Math.max(...q) < Math.min(...p) + .02) { sep = true; break; } } if (!sep) return false; }
    const k = cell(x, z); if (!placed.has(k)) placed.set(k, []); placed.get(k).push({ x, z, ax, az, cs }); return true;
  }
  for (const E of Calles.dirs) {
    if (seaSide(E) || E.e.zone !== 'centro') continue;
    for (let s = 6; s < E.len - 6;) {
      let done = 0;
      for (const d of [17, 13, 9.5]) { for (const gap of [.5, 1, 1.8, 3]) { const p = pose(E, s + d / 2, WALL + gap + 7); if (s + d < E.len && fits(p.x, p.z, 14, d, p.h)) { building(p.x, p.z, 14, d, 5, p.h); done = d; break; } } if (done) break; }
      s += done ? done + .1 : 3;
    }
  }
  for (let x = -110; x < 790; x += 19) for (let z = -90; z < 600; z += 19) { const X = x + rnd() * 6, Z = z + rnd() * 6, q = near(X, Z); if (rnd() < .78 && fits(X, Z, 15, 15, q ? q.h : .4)) building(X, Z, 15, 15, 7, q ? q.h : .4); }
  for (let k = 0; k < 900; k++) { const x = -120 + rnd() * 920, z = -110 + rnd() * 700, q = near(x, z); if ((q && q.d < WALL + 2) || shore(x, z) < 5 || parks.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2]) || about(x, z).some(o => Math.abs(o.x - x) < 11.5 && Math.abs(o.z - z) < 11.5)) continue; tree(x, z, .8 + rnd() * .5); }

  // Paseo marítimo: barandilla, sombrillas y faro
  for (const E of Calles.dirs) if (seaSide(E)) for (let s = 4; s < E.len - 4; s += 4) { const p = pose(E, s, WALL + .3), q = edge(p.x, p.z); if (q.over < .1) continue; solid.box(p.x, .95, p.z, .1, .1, 4.3, '#fff', p.h); solid.box(p.x, .5, p.z, .14, 1, .14, '#fff'); }
  for (let k = 0; k < 60; k++) { const x = 20 + rnd() * 640, z = coastZ(x) + 27 + rnd() * 24, q = near(x, z), c = pick(['#d92b34', '#ffd02e', '#2a86b8', '#fff']); if (q && q.d < 17) continue; solid.add(POLE, '#eee', x, 1.1, z, 0, .05, 2.2, .05); solid.add(new THREE.ConeGeometry(1.6, .7, 8), c, x, 2.4, z); solid.box(x + 1.5, .2, z, .8, .1, 1.9, pick(['#e97451', '#5cb8b2', '#ffd02e'])); }
  const fx = 60, fz = coastZ(60) + 95; solid.add(BALL, '#8c7b6b', fx, -1, fz, 0, 16, 5, 13);
  for (let k = 0; k < 5; k++) solid.add(new THREE.CylinderGeometry(3 - k * .3, 3.3 - k * .3, 5, 12), k % 2 ? '#fff' : '#d92b34', fx, 6 + k * 5, fz);
  solid.add(new THREE.CylinderGeometry(1.4, 1.4, 2.4, 8), '#ffe9a0', fx, 29.7, fz); solid.add(new THREE.ConeGeometry(2.2, 2, 8), '#d92b34', fx, 32, fz);
  const tx = canvasTex(128, 256, g => { g.fillStyle = '#f1efe8'; g.font = '800 72px "Barlow Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.scale(1, 3); g.fillText('BUS', 64, 70, 120); }, false);
  Paisaje.build({ ground, solid, fac, shops, fits, place, building, palm, tree, about, parks });
  scene.add(ground.tiles(groundMat), solid.tiles(vmat, true), busText.tiles(new THREE.MeshLambertMaterial({ map: tx, transparent: true, depthWrite: false }), false, true, 160, 150));
  fac.forEach((f, k) => scene.add(f.tiles(facadeMats[k], true)));
  const sm = shops.tiles(shopMat, true); scene.add(sm);
  const gt = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,205,120,.6)'); r.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, false);
  const gm = glow.tiles(new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }), false, false, 160, 240);
  nightOnly.push(gm); scene.add(gm);
}
buildCity();
const sea = new THREE.Mesh(new THREE.PlaneGeometry(4600, 2600).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#2b9fc0', shininess: 90, specular: '#88aabb' }));
sea.position.set(250, -.5, 1900); scene.add(sea);

const skyGeo = new THREE.SphereGeometry(600, 16, 12); skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(skyGeo.attributes.position.count * 3), 3));
const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -1; scene.add(sky);
const clouds = new THREE.Group(); scene.add(clouds);
{ const m = new THREE.MeshBasicMaterial({ color: '#fff', fog: false, transparent: true, opacity: .85 });
  for (let k = 0; k < 9; k++) { const c = new Merge(), a = k * .7; for (let b = 0; b < 4; b++) c.add(BALL, '#fff', (b - 1.5) * 17, rnd() * 5, 0, 0, 17 - Math.abs(b - 1.5) * 4, 7, 9); const o = c.mesh(m, false, false); o.position.set(Math.cos(a) * 470, 120 + rnd() * 90, Math.sin(a) * 470); o.lookAt(0, o.position.y, 0); clouds.add(o); } clouds.userData.m = m; }
const RAIN = 900, rainGeo = new THREE.BufferGeometry(); { const a = []; for (let i = 0; i < RAIN; i++) { const x = (Math.random() - .5) * 40, y = Math.random() * 20, z = (Math.random() - .5) * 40; a.push(x, y, z, x + .08, y + 1.05, z); } rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#a9c3e6', transparent: true, opacity: .45 })); rain.frustumCulled = false; scene.add(rain);

const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const Cielo = crearCielo({ scene, sun, hemi, sky, skyGeo, clouds, sea, rain, rainMax: RAIN, facadeMats, glow: nightOnly[0], groundMat, clamp, lerp, calm, trueno: t => { hiss(2.4, .3, 240, t); tone(48, 1.8, .22, 'triangle', t); } });
const mood = Cielo.M;
function setMood(name, wx) { Cielo.poner(horaDe(name), wx); Cabina.setMood(mood); }
const reloj = () => { const h = mood.horaH; return Math.floor(h) + ':' + String(Math.floor(h % 1 * 60 / 5) * 5).padStart(2, '0'); };
const AVISOS = { lluvia: 'Empieza a llover: la calzada resbala', tormenta: 'Se acerca una tormenta', niebla: 'Entra la niebla', despejado: 'El cielo se despeja' }; let skyT = 0;
function vivirCielo(dt) {
  const n = Cielo.paso(dt, save.avanza, run.line.free ? save.clima : run.line.wx || 'sol'); if (n && AVISOS[n] && run.line.free) say(AVISOS[n], false, 2.6);
  if ((skyT -= dt) < 0) { skyT = .12; Cielo.aplicar(); Cabina.setMood(mood); }
}

/* ---------- Semáforos ---------- */
const lights = []; let clock = 0;
const lightState = D => Calles.light(D, clock);
let lamps;
{ const m = new Merge(true);
  for (const D of Calles.dirs) {
    const { x, z, h } = pose(D, D.len - trimB(D) - 1.5, 8.7);
    m.add(POLE, '#2d3d43', x, 2.2, z, 0, .09, 4.4, .09); m.box(x, 4.6, z, .62, 1.9, .45, '#1b2529', h);
    lights.push({ D, x: x - Math.sin(h) * .24, z: z - Math.cos(h) * .24 });
  }
  scene.add(m.tiles(vmat, true, true, 160, 300));
  lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(.23, 8, 6), new THREE.MeshBasicMaterial(), lights.length * 3); lamps.frustumCulled = false;
  const M4 = new THREE.Matrix4(); lights.forEach((l, k) => { for (let q = 0; q < 3; q++) lamps.setMatrixAt(k * 3 + q, M4.makeTranslation(l.x, height(l.x, l.z) + 5.2 - q * .6, l.z)); });
  scene.add(lamps); }
const LC = { r: ['#ff2a20', '#3a1512'], y: ['#ffbe10', '#3a2e10'], g: ['#1fe06a', '#103420'] }, cc = new THREE.Color();
function paintLights() { lights.forEach((l, k) => { const s = lightState(l.D); 'ryg'.split('').forEach((q, n) => lamps.setColorAt(k * 3 + n, cc.set(LC[q][s === q ? 0 : 1]))); }); lamps.instanceColor.needsUpdate = true; }

/* ---------- Personas (paradas y paseantes) ---------- */
const MAXP = 130, bodyG = new THREE.CapsuleGeometry(.24, .75, 3, 8).translate(0, .95, 0), headG = new THREE.SphereGeometry(.19, 8, 7).translate(0, 1.72, 0), legG = new THREE.BoxGeometry(.32, .55, .2).translate(0, .28, 0);
const crowd = [bodyG, headG, legG].map(g => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), MAXP); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
const CLOTH = ['#d9573f', '#2f7fa8', '#f0b93a', '#f5efe2', '#4d8c65', '#8b5a8f', '#39495a', '#e58fa0'], SKIN = ['#f0c4a0', '#d9a077', '#8d5b3c', '#5f3d2a', '#e8b48c'], LEG = ['#2f3f55', '#4a4038', '#6a7480'];
const person = (x, z) => ({ x, z, h: Math.random() * 6, a: Math.random() * CLOTH.length | 0, b: Math.random() * SKIN.length | 0, c: Math.random() * 3 | 0, ph: Math.random() * 6, moving: false, tall: .9 + Math.random() * .18 });
const walkers = [], WALKS = Calles.dirs.filter(D => !['campo', 'sierra', 'puente'].includes(D.e.zone));
function putWalker(w, gap) {   // cerca del autobús, que es donde se ven
  for (let q = 0; q < 60; q++) { w.D = WALKS[Math.random() * WALKS.length | 0]; w.s = trimA(w.D) + 4 + Math.random() * (w.D.len - trimA(w.D) - trimB(w.D) - 8); const p = pose(w.D, w.s), d = Math.hypot(p.x - bus.x, p.z - bus.z); if (d < 220 && d > gap) return; }
}
for (let k = 0; k < 46; k++) { const w = person(0, 0); w.moving = true; w.D = WALKS[k]; w.s = 40; w.sp = (.8 + Math.random() * .7) * (Math.random() < .5 ? 1 : -1); walkers.push(w); }
function moveWalkers(dt) {
  for (const w of walkers) {
    w.s += w.sp * dt; if (w.s < trimA(w.D) + 3 || w.s > w.D.len - trimB(w.D) - 3) { w.sp *= -1; w.s = clamp(w.s, trimA(w.D) + 3, w.D.len - trimB(w.D) - 3); }
    // Si el autobús se sube a la acera, se apartan corriendo
    if (Math.hypot(bus.x - w.x, bus.z - w.z) > 240 && Math.random() < dt * 2) putWalker(w, 110);
    const o = pose(w.D, w.s, 0), dx = bus.x - o.x, dz = bus.z - o.z, lat = dz * Math.sin(o.h) - dx * Math.cos(o.h), near0 = Math.abs(dx * Math.sin(o.h) + dz * Math.cos(o.h)) < 9 + Math.abs(bus.v) && lat > 6 && lat < 14;
    const to = near0 ? lat < 9.6 ? 12 : 6.2 : 8.35; w.off = w.off || 8.35; w.off += clamp(to - w.off, -(near0 ? 5.5 : 1) * dt, (near0 ? 5.5 : 1) * dt);
    const p = pose(w.D, w.s, w.off); w.x = p.x; w.z = p.z; w.h = p.h + (w.sp > 0 ? 0 : Math.PI);
  }
}
const M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const Q2 = new THREE.Quaternion(), E2 = new THREE.Euler();
function stand(x, z, h) { const [a, b] = slope(x, z, h, 1.5); return a || b ? Q2.setFromEuler(E2.set(-Math.atan(a), h, Math.atan(b), 'YXZ')) : Q2.setFromAxisAngle(UP, h); }   // orientación de algo apoyado en la cuesta
function drawCrowd(list) {
  let n = 0;
  for (const p of list) { if (n >= MAXP) break; const bob = p.moving ? Math.abs(Math.sin(clock * 7 + p.ph)) * .07 : 0;
    M1.compose(V1.set(p.x, height(p.x, p.z) + .04 + bob, p.z), Q1.setFromAxisAngle(UP, p.h), V2.set(1, p.tall, 1));
    crowd.forEach((m, k) => { m.setMatrixAt(n, M1); m.setColorAt(n, cc.set(k === 0 ? CLOTH[p.a] : k === 1 ? SKIN[p.b] : LEG[p.c])); }); n++; }
  crowd.forEach(m => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
}

/* ---------- Tráfico ---------- */
const CARS = 28, cars = [];
const carMesh = []; { const paint = new Merge(), dark = new Merge(), lamp = new Merge(), W = '#ffffff';
  paint.box(0, .62, 0, 1.8, .62, 4.3, W); paint.box(0, 1.42, -.25, 1.45, .1, 1.9, W); paint.box(0, .98, 0, 1.7, .12, 4, W);
  dark.box(0, 1.18, -.25, 1.55, .42, 2.3, '#263940'); for (const x of [-.82, .82]) for (const z of [-1.35, 1.35]) dark.add(new THREE.CylinderGeometry(.34, .34, .24, 10).rotateZ(Math.PI / 2), '#1b1e20', x, .34, z);
  lamp.box(-.6, .7, 2.16, .4, .18, .05, '#fffbe0'); lamp.box(.6, .7, 2.16, .4, .18, .05, '#fffbe0'); lamp.box(-.6, .75, -2.16, .4, .18, .05, '#ff2f25'); lamp.box(.6, .75, -2.16, .4, .18, .05, '#ff2f25');
  [[paint, vmat], [dark, vmat], [lamp, new THREE.MeshBasicMaterial({ vertexColors: true })]].forEach(([g, mat]) => { const m = new THREE.InstancedMesh(g.mesh(mat).geometry, mat, CARS); m.castShadow = true; m.frustumCulled = false; scene.add(m); carMesh.push(m); });
  const cs = ['#e9e6df', '#3a4b57', '#b9c0c2', '#c23b31', '#2f6f9f', '#e0b040', '#5b7a62']; for (let k = 0; k < CARS; k++) carMesh[0].setColorAt(k, cc.set(cs[k % cs.length])); }
function newCar(gap) {
  for (let q = 0; q < 260; q++) {
    const D = Calles.dirs[Math.random() * Calles.dirs.length | 0], s = trimA(D) + 4 + Math.random() * (D.len - trimA(D) - trimB(D) - 20), { x, z, h } = pose(D, s, CAR_LANE);
    const far = Math.hypot(bus.x - x, bus.z - z); if (far < gap || far > 320 || cars.some(c => Math.hypot(c.x - x, c.z - z) < 11)) continue;
    return { D, s, x, z, h, v: 6, max: 8.5 + Math.random() * 2.5, turn: null, stuck: 0, free: 0, stun: 0, jam: 0, hit: null, near: 0 };
  }
}
function spawnCars() { const n = run.line.free ? TRAFFIC[save.traf][1] : CARS; cars.length = 0; for (let k = 0; k < n; k++) { const c = newCar(16); if (c) cars.push(c); } }
/* Los coches ceden el paso al autobús que entra o está en su cruce */
function busHas(D) {
  if (run.state !== 'drive' || Math.abs(bus.v) < 1 || !run.D || run.D === D || run.D.b !== D.b) return false;
  return run.node ? Math.hypot(bus.x - run.node.x, bus.z - run.node.z) < 26 : run.rest < 24 && lightState(run.D) !== 'r';
}
/* Puntos por los que va a pasar el coche: así no frena por lo que hay fuera de su carril en las curvas */
function ahead(c) {
  const out = [];
  for (let f = 2.4; f < 14; f += 1.6) {
    let x, z;
    if (c.turn) { const t = c.turn, u = t.s + f; if (u < t.len) [x, z] = t.at(u / t.len); else ({ x, z } = pose(t.to, trimA(t.to) + u - t.len, CAR_LANE)); }
    else { const u = c.s + f, end = c.D.len - trimB(c.D); if (u < end) ({ x, z } = pose(c.D, u, CAR_LANE)); else { const p = pose(c.D, end, CAR_LANE); x = p.x + Math.sin(p.h) * (u - end); z = p.z + Math.cos(p.h) * (u - end); } }
    out.push([f, x, z]);
  }
  return out;
}
/* Coche golpeado: sale despedido, gira, roza y se queda donde caiga hasta que te alejas */
function slideCar(c, dt) {
  const q = c.hit, v = Math.hypot(q.vx, q.vz), f = Math.max(0, 1 - 6.5 * dt / (v || 1)); q.t += dt; c.v = 0;
  q.vx *= f; q.vz *= f; q.w *= Math.exp(-dt * 2.2); c.x += q.vx * dt; c.z += q.vz * dt; c.h += q.w * dt; q.vy -= 14 * dt; q.y = Math.max(0, q.y + q.vy * dt); if (!q.y) q.vy = 0;
  const n = edge(c.x, c.z), over = n ? n.over + 1.3 : 0;
  if (over > 0) { const nx = (n.px - c.x) / n.d, nz = (n.pz - c.z) / n.d, vn = q.vx * nx + q.vz * nz; c.x += nx * over; c.z += nz * over; if (vn < 0) { q.vx -= 1.35 * vn * nx; q.vz -= 1.35 * vn * nz; q.w *= -.5; } }
  if (v > 2.5) for (const o of cars) if (o !== c && !o.hit && Math.hypot(o.x - c.x, o.z - c.z) < 2.7) { o.hit = { vx: q.vx * .6, vz: q.vz * .6, w: -q.w * .6 + .5, y: 0, vy: 0, t: 0 }; q.vx *= .4; q.vz *= .4; }
  const far = Math.hypot(c.x - bus.x, c.z - bus.z); if (q.t > 5 && far > 75 || q.t > 20 && far > 40) { const m = newCar(90); if (m) Object.assign(c, m); }
}
/* Choque del autobús con un coche: reparte el impulso según las masas. n apunta del coche al autobús */
function knock(c, nx, nz, q) {
  const s = Math.sin(bus.h), t = Math.cos(bus.h), hit = c.hit || { vx: Math.sin(c.h) * c.v, vz: Math.cos(c.h) * c.v, w: 0, y: 0, vy: 0, t: 0 };
  const vx = s * bus.v - t * bus.vl, vz = t * bus.v + s * bus.vl, vn = (hit.vx - vx) * nx + (hit.vz - vz) * nz; if (vn < .3) return 0;
  const J = 1.3 * vn / (1 / 1300 + 1 / 9000), ax = -nx * J, az = -nz * J; hit.vx += ax / 1300; hit.vz += az / 1300;
  const rx = Math.sin(c.h) * q + nx * .85, rz = Math.cos(c.h) * q + nz * .85; hit.w = clamp(hit.w + (rz * ax - rx * az) / 2600, -5, 5); hit.vy = Math.max(hit.vy, Math.min(3.4, vn * .24)); hit.t = 0; c.hit = hit;
  bus.v -= (ax * s + az * t) / 9000; bus.vl -= (-ax * t + az * s) / 9000; return vn;
}
function moveCars(dt) {
  const fx = Math.sin(bus.h), fz = Math.cos(bus.h), L = bus.spec.len;
  for (const c of cars) {
    if (c.hit) { slideCar(c, dt); continue; }
    if (Math.hypot(c.x - bus.x, c.z - bus.z) > 360 && Math.random() < dt * 4) { const n = newCar(170); if (n) { Object.assign(c, n); continue; } }   // el tráfico acompaña al autobús por todo el mapa
    c.stun -= dt; c.free -= dt;
    let want = c.stun > 0 ? 0 : c.turn ? Math.min(c.max, Math.abs(c.turn.angle) < .5 ? 9 : 5.5) : c.max;
    const path = ahead(c), block = (x, z, r) => { for (const [f, a, b] of path) if ((a - x) ** 2 + (b - z) ** 2 < r * r) { want = Math.min(want, Math.max(0, (f - 3.6) * 1.2)); return; } };
    if (c.free < 0) for (const o of cars) if (o !== c && Math.abs(o.x - c.x) < 15 && Math.abs(o.z - c.z) < 15 && Math.cos(o.h - c.h) > -.7) block(o.x, o.z, 1.7);
    if (Math.abs(bus.x - c.x) < 24 && Math.abs(bus.z - c.z) < 24) for (let k = -2; k <= 2; k++) block(bus.x + fx * k * L * .23, bus.z + fz * k * L * .23, 2.25);
    if (bus.spec.tail && bus.ax != null && Math.abs(bus.ax - c.x) < 24 && Math.abs(bus.az - c.z) < 24) for (let z = 1; z < bus.spec.tail; z += 2.2) block(bus.hx - Math.sin(bus.tr) * z, bus.hz - Math.cos(bus.tr) * z, 2.25);
    if (!c.turn) {
      const rest = c.D.len - trimB(c.D) - 4.6 - 2.2 - c.s;   // hasta la línea de detención
      if (rest > -1) { const st = lightState(c.D); if (st === 'r' || (st === 'y' && rest > 5) || busHas(c.D)) want = Math.min(want, Math.max(0, (rest - .4) * .9)); }
    }
    c.v += clamp(want - c.v, -9 * dt, 2.6 * dt); if (c.v < .05 && want < .05) c.v = 0;
    // Si se queda cara a cara con el autobús, desaparece y vuelve en otra calle
    const dx = c.x - bus.x, dz = c.z - bus.z, front = dx * fx + dz * fz, side = Math.abs(dz * fx - dx * fz);
    c.jam = c.v < .2 && Math.abs(bus.v) < .4 && front > L / 2 - 1 && front < L / 2 + 6 && side < 2.6 && Math.cos(c.h - bus.h) < .8 ? c.jam + dt : 0;
    if (c.jam > 3) { const n = newCar(90); if (n) { Object.assign(c, n); continue; } }
    c.stuck = c.v < .2 && c.turn ? c.stuck + dt : 0; if (c.stuck > 3) { c.free = 2.5; c.stuck = 0; }
    if (c.turn) {
      const t = c.turn; t.s += c.v * dt; const k = t.s / t.len;
      if (k >= 1) { c.D = t.to; c.s = trimA(t.to); c.turn = null; }
      else { const p = t.at(k), q = t.at(Math.min(1, k + .03)); c.x = p[0]; c.z = p[1]; c.h = Math.atan2(q[0] - p[0], q[1] - p[1]); }
    } else {
      c.s += c.v * dt;
      if (c.s >= c.D.len - trimB(c.D)) { let o = Calles.nodes[c.D.b].out.filter(D => D !== c.D.rev); if (run.D === c.D && Math.hypot(bus.x - c.x, bus.z - c.z) < 32) { const safe = o.filter(D => Calles.turn(c.D, D, CAR_LANE).angle > -.5); if (safe.length) o = safe; } const to = o[Math.random() * o.length | 0]; c.turn = Object.assign(Calles.turn(c.D, to, CAR_LANE), { to, s: 0 }); }
    }
    if (!c.turn) { const p = pose(c.D, c.s, CAR_LANE); c.x = p.x; c.z = p.z; c.h = p.h; }
  }
}
function drawCars() { cars.forEach((c, k) => { M1.compose(V1.set(c.x, height(c.x, c.z) + .06 + (c.hit ? c.hit.y : 0), c.z), stand(c.x, c.z, c.h), V2.set(1, 1, 1)); carMesh.forEach(m => m.setMatrixAt(k, M1)); }); carMesh.forEach(m => { m.count = cars.length; m.instanceMatrix.needsUpdate = true; }); }

/* ---------- Autobús ---------- */
const bus = { x: 0, z: 0, h: 0, v: 0, steer: 0, door: 0, spec: BUSES[0], roll: 0, pitch: 0, vl: 0, yaw: 0, thr: 0, rpm: .2, gear: 0, shift: 0, y: 0, vy: 0, rollV: 0, pitchV: 0, gy: 0, up: 0, side: 0, climb: 0 };
const busG = new THREE.Group(), tilt = new THREE.Group(); busG.add(tilt); scene.add(busG);
const brakeMat = new THREE.MeshBasicMaterial({ color: '#7a1712' }), headMat = new THREE.MeshBasicMaterial({ color: '#fffbe6' }), blinkMat = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: '#7c4a12' }));
const glass = new THREE.MeshPhongMaterial({ color: '#1f3841', specular: '#9fc4d0', shininess: 80, emissive: '#000' });
const mirrorMat = new THREE.MeshPhongMaterial({ color: '#a9c7d2', specular: '#fff', shininess: 90 });
const spot = new THREE.SpotLight('#fff0cc', 110, 46, .62, .6, 1.5); busG.add(spot, spot.target);
const Autobuses = crearAutobuses({ Merge, BALL, canvasTex });
const neonTex = canvasTex(64, 128, (c, w, h) => { const d = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.min(1, Math.min(x, w - 1 - x) / 20), b = Math.min(1, Math.min(y, h - 1 - y) / 16), v = 255 * (a * a * (3 - 2 * a)) * (b * b * (3 - 2 * b)), k = (y * w + x) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; } c.putImageData(d, 0, 0); }, false);
let neon = null, wheels = [], doors = [], model = null, trailer = null, signTex, bodyMat = new THREE.MeshPhongMaterial({ shininess: 70, specular: '#777' });
const lunas = new THREE.MeshPhongMaterial({ color: '#16282f', specular: '#cfe6ee', shininess: 110, transparent: true, opacity: .52, depthWrite: false, emissive: '#000' });
const wipe = o => o.traverse(q => { if (q.geometry && q.geometry !== Autobuses.BOXG) q.geometry.dispose(); if (q.material && q.material.map) { q.material.map.dispose(); q.material.dispose(); } });
function buildBus(spec, paint, sign) {
  if (wheels[0]) wheels[0].spin.geometry.dispose(); wipe(tilt); tilt.clear(); if (trailer) { wipe(trailer); scene.remove(trailer); } wheels.forEach(w => w.pivot.removeFromParent());
  bus.spec = spec; bodyMat.color.set(PAINTS[paint]); if (paint === 7) bodyMat.color.set('#33393f');
  model = Autobuses.make(spec, PAINTS[paint], paint === 4, sign, { paint: bodyMat, glass: lunas, glassy: glass, head: headMat, brake: brakeMat, bl0: blinkMat[0], bl1: blinkMat[1] });
  tilt.add(model.G); trailer = model.tail; if (trailer) scene.add(trailer); doors = model.doors; signTex = model.signTex; wheels = model.wheels;
  for (const z of [model.wl, -model.wl]) for (const x of [-1.06, 1.06]) model.wheel(busG, x, z, z > 0);
  bus.base = 2 * model.wl; bus.ax = null; bus.tr = bus.h;
  Cabina.vestir(spec, bodyMat.color); if (neon) neon.forEach(m => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); neon = null;
  if (spec.neon) { neon = []; const luz = (P, z0, z1) => { const g = new THREE.PlaneGeometry(5.4, z1 - z0 + 2.6).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: neonTex, color: spec.neon, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.position.set(0, .07, (z0 + z1) / 2); P.add(m); neon.push(m); const t = new THREE.Mesh(new THREE.BoxGeometry(2.3, .05, z1 - z0 - .6), new THREE.MeshBasicMaterial({ color: spec.neon, transparent: true })); t.position.set(0, .31, (z0 + z1) / 2); P.add(t); neon.push(t); }; luz(busG, -spec.len / 2, spec.len / 2); if (trailer) luz(trailer, -spec.tail, -.3); }
  spot.position.set(0, 1.2, spec.len / 2 + .3); spot.target.position.set(0, -.5, spec.len / 2 + 16);
}
/* Remolque del articulado: su eje sigue a la articulación sin resbalar, como en uno de verdad */
const HITCH = .25;
function haul(dt) {
  const { tail, axle, len } = bus.spec; if (!tail) return; const hx = bus.x - Math.sin(bus.h) * (len / 2 + HITCH), hz = bus.z - Math.cos(bus.h) * (len / 2 + HITCH);
  if (bus.ax == null || Math.hypot(hx - bus.ax, hz - bus.az) > axle + 3) bus.tr = bus.h; else bus.tr = Math.atan2(hx - bus.ax, hz - bus.az);
  bus.tr = bus.h + clamp(wrap(bus.tr - bus.h), -.95, .95);
  for (const z of [axle, tail]) { const x0 = hx - Math.sin(bus.tr) * z, z0 = hz - Math.cos(bus.tr) * z, q = edge(x0, z0), over = q ? q.over + 1.25 : 0; if (over > 0) { const x1 = x0 + (q.px - x0) / q.d * over, z1 = z0 + (q.pz - z0) / q.d * over; bus.tr = Math.atan2(hx - x1, hz - z1); if (Math.abs(bus.v) > 3) bus.v *= 1 - .6 * dt; } }
  bus.ax = hx - Math.sin(bus.tr) * axle; bus.az = hz - Math.cos(bus.tr) * axle; bus.hx = hx; bus.hz = hz;
  for (const c of cars) if (Math.abs(c.x - bus.ax) < 9 && Math.abs(c.z - bus.az) < 9) for (let z = 1; z < tail; z += 1.2) {   // el segundo cuerpo aparta los coches que roza
    const dx = c.x - hx + Math.sin(bus.tr) * z, dz = c.z - hz + Math.cos(bus.tr) * z, d = Math.hypot(dx, dz), m = 2.25 - d; if (m <= 0 || d < .01) continue; const nx = dx / d, nz = dz / d, p = 1.2 + Math.abs(bus.v) * .3; c.x += nx * m; c.z += nz * m;
    if (!c.hit) { c.hit = { vx: nx * p, vz: nz * p, w: (Math.random() - .5) * p * .5, y: 0, vy: 0, t: 0 }; if (p > 2.5) { thud(.25); shake = Math.max(shake, .12); } } break; }
}
/* Apoya el autobús en el terreno: altura, cuesta (up) e inclinación lateral (side) */
function settle() {
  const s = Math.sin(bus.h) * bus.base / 2, c = Math.cos(bus.h) * bus.base / 2, a = height(bus.x + s, bus.z + c), b = height(bus.x - s, bus.z - c);
  bus.gy = (a + b) / 2; bus.up = Math.atan((a - b) / bus.base); bus.side = Math.atan(slope(bus.x, bus.z, bus.h, 1.1)[1]);
}
function drawBus(dt) {
  settle(); busG.position.set(bus.x, bus.gy + .06, bus.z); tilt.position.y = bus.y; busG.rotation.set(-bus.up, bus.h, bus.side, 'YXZ');
  tilt.rotation.set(bus.pitch, 0, bus.roll);
  if (trailer) {
    if (bus.ax == null || run.state === 'menu') { bus.ax = null; haul(0); } const y = bus.gy + .06 - Math.sin(bus.up) * (bus.spec.len / 2 + HITCH), psi = wrap(bus.tr - bus.h);
    trailer.position.set(bus.hx, y + bus.y * .6, bus.hz); trailer.rotation.set(-Math.atan((y - .06 - height(bus.ax, bus.az)) / bus.spec.axle), bus.tr, bus.side + bus.roll * .7, 'YXZ');
    model.rings.forEach((g, k) => { const t = k / 6, a = psi * t, z = HITCH - 2 * HITCH * t; g.rotation.y = a; g.position.x = Math.sin(a) * z; g.position.z = -bus.spec.len / 2 - HITCH + Math.cos(a) * z; });
  }
  for (const w of wheels) { w.spin.rotation.x += bus.v * dt / w.r; if (w.front) w.pivot.rotation.y = -bus.steer; }
  for (const d of doors) { d.g.position.z = d.z + d.q * .5 * bus.door; d.g.position.x = -1.29 - Math.min(1, bus.door * 4) * .08; }
  brakeMat.color.set(input.brake > .05 || input.hand > 0 && run.line.free || run.state !== 'drive' ? '#ff2a20' : '#7a1712');
  const on = clock % .8 < .4; blinkMat[0].color.set(on && run.blink === 'left' ? '#ffb020' : '#7c4a12'); blinkMat[1].color.set(on && run.blink === 'right' ? '#ffb020' : '#7c4a12');
  spot.intensity = 110 * mood.luces; glass.emissive.set('#6b5a30').multiplyScalar(mood.luces); lunas.emissive.set('#a8873c').multiplyScalar(mood.luces); if (neon) neon.forEach(m => { m.material.opacity = lerp(.4, 1, mood.dark); });
}

/* ---------- Objetos que se pueden derribar (modo libre) ---------- */
const props = [], KIND = {}, PMAX = 420; let close = [], closeAt = [1e9, 1e9];
{ const cone = new Merge(), crate = new Merge(), bin = new Merge();
  cone.box(0, .04, 0, .52, .08, .52, '#e2561f'); cone.add(new THREE.CylinderGeometry(.05, .2, .66, 10), '#f06a24', 0, .4, 0); cone.add(new THREE.CylinderGeometry(.1, .145, .17, 10), '#fff', 0, .45, 0);
  crate.box(0, .32, 0, .7, .64, .7, '#b98a54'); crate.box(0, .32, 0, .72, .1, .72, '#d9b27c'); crate.box(0, .645, 0, .12, .01, .7, '#e8d2a8');
  bin.add(new THREE.CylinderGeometry(.3, .25, .95, 10), '#2f6b52', 0, .48, 0); bin.add(new THREE.CylinderGeometry(.33, .33, .1, 10), '#1d4435', 0, .98, 0);
  const hay = new Merge(); hay.box(0, .55, 0, 1.2, 1.1, 1.6, '#dcb458'); for (const z of [-.4, .4]) hay.box(0, .55, z, 1.22, 1.12, .08, '#a87f35');
  const lay = (kind, D, s, off, y = 0) => { const p = pose(D, s, off); props.push({ kind, D, x: p.x, y, z: p.z, h: p.h + rnd() * .6, home: [p.x, y, p.z], on: false, down: false, vx: 0, vy: 0, vz: 0, ax: 0, az: 0, rx: 0, rz: 0, n: -1 }); };
  Calles.dirs.forEach((D, i) => {
    const zone = D.e.zone; if (zone === 'puente' || zone === 'sierra') return;
    if (zone === 'campo') { for (let s = trimA(D) + 20, q = i; s < D.len - trimB(D) - 14; s += 34, q++) { const off = 13 + (q * 11) % 24, p = pose(D, s, off), e = edge(p.x, p.z), n = near(p.x, p.z); if (e.over > -3 || n.d < 11) continue; if (q % 4 === 1) for (let m = 0; m < 6; m++) lay('cone', D, s + m * 2, off); else { lay('hay', D, s, off); if (q % 2) { lay('hay', D, s + 1.7, off); lay('hay', D, s + .8, off, 1.1); } } } return; }
    const a = trimA(D) + 8, b = D.len - trimB(D) - 8, st = stopAt(D);
    for (let s = a, q = i; s < b; s += zone === 'centro' ? 19 : 38, q++) { if (Math.abs(s - st) < 14) continue;
      if (q % 3 === 0) lay('bin', D, s, 8.1);
      else if (q % 3 === 1) { for (let n = 0; n < 3; n++) lay('crate', D, s + n * .8, 10.2); lay('crate', D, s + .4, 10.2, .65); lay('crate', D, s + 1.2, 10.2, .65); }
      else for (let n = 0; n < 4; n++) lay('cone', D, s + n * 1.7, 8); }
    if (i % 5 === 2) for (let n = 0; n < 9 && a + 18 + n * 13 < b; n++) lay('cone', D, a + 18 + n * 13, n % 2 ? 3.9 : 7);   // eslalon por el carril bus
  });
  for (const [id, g] of [['cone', cone], ['crate', crate], ['bin', bin], ['hay', hay]]) { const m = new THREE.InstancedMesh(g.mesh(vmat).geometry, vmat, PMAX); m.count = 0; m.castShadow = true; m.frustumCulled = false; scene.add(m); KIND[id] = m; } }
const E1 = new THREE.Euler(); let propsDirty = true;
/* Solo se dibujan y se mueven los objetos que rodean al autobús */
function gather() {
  if (Math.hypot(bus.x - closeAt[0], bus.z - closeAt[1]) < 30) return; closeAt = [bus.x, bus.z];
  const was = new Set(close); close = props.filter(p => Math.abs(p.x - bus.x) < 210 && Math.abs(p.z - bus.z) < 210); close.forEach(p => was.delete(p)); was.forEach(p => { if (p.down || p.on) resetProp(p); p.n = -1; });
  for (const id in KIND) { let n = 0; for (const p of close) if (p.kind === id) p.n = n < PMAX ? n++ : -1; KIND[id].count = n; } close.forEach(putProp);
}
function putProp(p) { if (p.n < 0) return; if (p.gy === undefined || p.on) p.gy = height(p.x, p.z); M1.compose(V1.set(p.x, p.gy + .1 + p.y, p.z), Q1.setFromEuler(E1.set(p.rx, p.h, p.rz)), V2.set(1, 1, 1)); KIND[p.kind].setMatrixAt(p.n, M1); propsDirty = true; }
function resetProp(p) { [p.x, p.y, p.z] = p.home; Object.assign(p, { gy: undefined, on: false, down: false, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0 }); putProp(p); }
function moveProps(dt) {   // devuelve cuántos ha derribado ahora el autobús
  const s = Math.sin(bus.h), t = Math.cos(bus.h), L = bus.spec.len / 2, v = Math.hypot(bus.v, bus.vl); let n = 0; gather();
  for (const p of close) {
    const dx = p.x - bus.x, dz = p.z - bus.z, d2 = dx * dx + dz * dz;
    if (d2 > 130 * 130) { if (p.down) resetProp(p); continue; }
    if (d2 < 60 && p.y < 2.2) {
      const f = dx * s + dz * t, o = dz * s - dx * t;
      if (Math.abs(f) < L + .3 && Math.abs(o) < 1.55) {
        const vx = s * bus.v - t * bus.vl, vz = t * bus.v + s * bus.vl, side = Math.sign(o) || 1, k = .9 + Math.random() * .5, out = 1 + v * .22 * Math.random();
        if (Math.abs(f) > L - .8) { const e = (L + .32 - Math.abs(f)) * Math.sign(f); p.x += s * e; p.z += t * e; } else { const e = (1.57 - Math.abs(o)) * side; p.x -= t * e; p.z += s * e; }
        if (v > .4) { p.vx = vx * k - t * side * out; p.vz = vz * k + s * side * out; p.vy = Math.max(p.vy, Math.min(5.5, v * .32 * (.6 + Math.random()))); p.ax = (Math.random() - .5) * v; p.az = (Math.random() - .5) * v; p.on = true; bus.v *= p.kind === 'cone' ? .997 : .988; }
        if (!p.down && v > .4) { p.down = true; n++; for (const q of close) if (q.home[1] > 0 && !q.on && Math.abs(q.x - p.x) < 1.4 && Math.abs(q.z - p.z) < 1.4) { q.on = true; q.vx = p.vx * .5; q.vz = p.vz * .5; q.az = 1; } }
      }
    }
    if (!p.on) continue;
    p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.ax * dt; p.rz += p.az * dt;
    const boxy = p.kind === 'crate' || p.kind === 'hay', lie = boxy ? 0 : .16, q = edge(p.x, p.z), lim = q ? q.d - q.over : 0;
    if (q && q.over > -.3) { const nx = (q.px - p.x) / q.d, nz = (q.pz - p.z) / q.d, vn = p.vx * nx + p.vz * nz; p.x += nx * (q.d - lim + .3); p.z += nz * (q.d - lim + .3); if (vn < 0) { p.vx -= 1.5 * vn * nx; p.vz -= 1.5 * vn * nz; } }
    if (p.y < lie) {
      p.y = lie; p.vy = p.vy < -1.5 ? p.vy * -.35 : 0; const g = Math.exp(-dt * 3.2); p.vx *= g; p.vz *= g; p.ax *= g; p.az *= g;
      if (!p.vy) { const sq = boxy ? Math.PI / 2 : Math.PI, base = boxy ? 0 : Math.PI / 2, near1 = a => base + Math.round((a - base) / sq) * sq; p.rx = lerp(p.rx, Math.round(p.rx / Math.PI) * Math.PI * (boxy ? 1 : 0), dt * 7); p.rz = lerp(p.rz, near1(p.rz), dt * 7); if (Math.hypot(p.vx, p.vz) < .15) p.on = false; }
    }
    putProp(p);
  }
  if (n) { hiss(.18, .28, 700 + Math.random() * 900); tone(140 + Math.random() * 80, .12, .12, 'triangle'); }
  return n;
}
const MARKS = 420, marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(.3, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#15181a', transparent: true, opacity: .42, depthWrite: false }), MARKS); marks.frustumCulled = false; marks.count = 0; scene.add(marks);
let markN = 0; const markAt = [null, null];
function skidMarks() {
  if (run.skid < 1.1 || run.curb) { markAt[0] = markAt[1] = null; return; }
  const s = Math.sin(bus.h), t = Math.cos(bus.h), b = bus.base / 2;
  [-1.1, 1.1].forEach((w, k) => {
    const x = bus.x - s * b - t * w, z = bus.z - t * b + s * w, a = markAt[k]; if (!a) { markAt[k] = [x, z]; return; }
    const l = Math.hypot(x - a[0], z - a[1]); if (l < .45) return; markAt[k] = [x, z]; if (l > 4) return;
    M1.compose(V1.set((x + a[0]) / 2, height((x + a[0]) / 2, (z + a[1]) / 2) + .115, (z + a[1]) / 2), stand(x, z, Math.atan2(x - a[0], z - a[1])), V2.set(1, 1, l + .05)); marks.setMatrixAt(markN % MARKS, M1); markN++; marks.count = Math.min(markN, MARKS); marks.instanceMatrix.needsUpdate = true;
  });
}

/* ---------- Ruta ---------- */
const route = { pts: [], len: 0, stops: [], turns: [] };
const stopG = new THREE.Group(); scene.add(stopG);
const chevG = new THREE.BufferGeometry(); chevG.setAttribute('position', new THREE.Float32BufferAttribute([-.95, 0, -.7, 0, 0, .3, 0, 0, 1.1, -.95, 0, -.7, 0, 0, 1.1, -.95, 0, .1, .95, 0, -.7, .95, 0, .1, 0, 0, 1.1, .95, 0, -.7, 0, 0, 1.1, 0, 0, .3], 3));
const chev = new THREE.InstancedMesh(chevG, new THREE.MeshBasicMaterial({ color: '#ffd02e', side: THREE.DoubleSide, transparent: true, opacity: .9 }), 12); chev.frustumCulled = false; scene.add(chev);
function buildFree() {   // sin ruta: todas las paradas de la ciudad, abiertas a la vez
  const all = new Map();
  for (const l of LINES) { tracePath(l); for (const q of route.stops) { const k = q.D.id; if (!all.has(k)) all.set(k, { ...q, s: 0, color: l.color }); } }
  route.pts = []; route.turns = []; route.len = 0; route.stops = [...all.values()]; buildStops(FREE);
}
function buildRoute(line) { tracePath(line); buildStops(line); }
/* La misma ruta sin viajeros, horarios ni multas: solo conducir y batir tu tiempo */
const tourOf = l => ({ ...l, free: true, tour: true, stops: [] });
function tracePath(line) {
  const Ds = [...line.path].slice(1).map((b, k) => between(line.path[k], b)), pts = []; route.stops = []; route.turns = [];
  const push = (x, z) => { const l = pts[pts.length - 1]; pts.push({ x, z, s: l ? l.s + Math.hypot(x - l.x, z - l.z) : 0 }); };
  Ds.forEach((D, k) => {
    const si = line.stops.indexOf(k), S = stopAt(D), a = trimA(D), n = Math.round((D.len - trimB(D) - a) / 2);
    for (let q = 0; q <= n; q++) { const s = a + (D.len - trimB(D) - a) * q / n, p = pose(D, s, BUS_LANE); push(p.x, p.z); if (si >= 0 && s >= S && !route.stops[si]) route.stops[si] = { ...pose(D, S, BUS_LANE), D, s: pts[pts.length - 1].s, name: line.names[si] }; }
    const next = Ds[k + 1]; if (next) { const t = Calles.turn(D, next, BUS_LANE); if (Math.abs(t.angle) > .6) route.turns.push({ s: pts[pts.length - 1].s, dir: t.angle < 0 ? 'right' : 'left' }); for (let q = 1; q < 12; q++) push(...t.at(q / 12)); }
  });
  route.pts = pts; route.len = pts[pts.length - 1].s;
}
/* Punto respecto a la parada: a metros hacia delante, o metros a la derecha del eje de la calle */
const spot2 = (s, a, o) => [s.x + Math.sin(s.h) * a - Math.cos(s.h) * (o - BUS_LANE), s.z + Math.cos(s.h) * a + Math.sin(s.h) * (o - BUS_LANE)];
function waiting(s) {   // viajeros que esperan bajo la marquesina
  const n = 5 + (Math.random() * 5 | 0) + (bus.spec.deck ? 4 : 0), h = s.h;
  return Array.from({ length: n }, (_, q) => { const [x, z] = spot2(s, -3.4 + (q % 6) * 1.25 + Math.random() * .4, 9 + (q / 6 | 0) + Math.random() * .7), p = person(x, z); p.h = h + Math.PI / 2 + Math.random() - .5; return p; });
}
function buildStops(line) {   // marquesinas y viajeros
  stopG.traverse(o => { if (o.geometry && o.isMesh) o.geometry.dispose(); }); stopG.clear();
  const m = new Merge(true), gl = new Merge(true);
  let due = 6, prev = 0;
  route.stops.forEach((s, k) => {
    const color = s.color || line.color, h = s.h, L = (a, o) => spot2(s, a, o), put = (M, a, o, y, w, hh, dd, c) => { const [x, z] = L(a, o); M.y0 = height(s.x, s.z); M.box(x, y, z, w, hh, dd, c, h); M.y0 = null; };
    due += (s.s - prev - (k ? 0 : 10)) / (line.rural ? 9 : 5.9) + (k ? 13 : 0); prev = s.s; s.due = due;
    put(m, 0, 10.9, 2.75, 1.9, .14, 6, color); put(m, 0, 10.9, 2.63, 1.7, .08, 5.8, '#f7f3ea');
    for (const a of [-2.8, 2.8]) put(m, a, 11.6, 1.45, .1, 2.6, .1, '#34454c'), put(m, a, 10.2, 1.45, .1, 2.6, .1, '#34454c');
    put(m, 0, 11.4, .65, .5, .1, 3.6, '#a06c43'); put(gl, 0, 11.7, 1.55, .04, 1.9, 5.5, '#bfe2ea');
    put(m, 4.6, 8.6, 1.7, .1, 3.4, .1, '#34454c'); put(m, 4.6, 8.6, 3.2, .9, .9, .08, color); put(m, 4.6, 8.6, 3.2, .5, .5, .1, '#fff');
    if (!line.free) { const c = stopAt(s.D), R = (a, b, o0, o1) => m.strip(s.D, c + a, c + b, o0, o1, .11, '#ffd02e'); R(-8.15, -7.85, 3.7, 7.3); R(7.85, 8.15, 3.7, 7.3); R(-8, 8, 3.65, 3.95); R(-8, 8, 7.1, 7.4); for (let z = -7; z < 8; z += 2) R(z - .45, z + .45, 6.75, 7.05); }
    const last = !line.free && k === route.stops.length - 1; Object.assign(s, { last, state: 'wait', alight: 0, people: last || line.free ? [] : waiting(s) });
  });
  stopG.add(m.mesh(vmat, true), gl.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .45 })));
}

/* ---------- Partida ---------- */
const STILL = { vl: 0, yaw: 0, thr: 0, rpm: .2, gear: 0, shift: 0, y: 0, vy: 0, rollV: 0, pitchV: 0, ax: null };
const input = { hand: 0, steer: 0, gas: 0, brake: 0, wheel: 0, keys: {} };
const run = { state: 'menu', line: LINES[0], t: 0, stop: 0, idx: 0, pax: 0, sat: 100, fares: 0, bonus: 0, fines: 0, rev: false, doorsOpen: false, exiting: [], cam: 0, blink: '', boarded: 0, onTime: 0 };
/* Retos: al completar uno se cobra el premio y sube de nivel */
const GOALS = [
  ['drift', 'Derrapa segundos', 10, 20], ['near', 'Pasa rozando coches', 8, 20], ['props', 'Derriba conos, cajas y pacas', 25, 20], ['combo', 'Encadena rachas de 5', 1, 25], ['km', 'Conduce kilómetros', 5, 15],
  ['pax', 'Transporta viajeros', 40, 15], ['perf', 'Haz paradas perfectas', 6, 12], ['time', 'Llega en hora a paradas', 8, 12],
  ['clean', 'Termina líneas sin multas', 2, 20], ['soft', 'Termina líneas con confort de 95 o más', 2, 20],
];
const goalOf = ([id, text, base, prize]) => { const t = save.tier[id] || 0; return { id, text, level: t + 1, need: base * (t + 1) * (t + 2) / 2, prize: prize * (t + 1), have: save.st[id] || 0 }; };
function gain(add) {   // suma lo conseguido y devuelve los retos completados
  for (const k in add) save.st[k] = (save.st[k] || 0) + add[k]; const won = [];
  for (const g of GOALS) for (let q = goalOf(g); q.have >= q.need; q = goalOf(g)) { save.money += q.prize; save.tier[q.id] = q.level; won.push(q); }
  store(); return won;
}
function bankKm() { const won = run.kmNew > 0 ? gain({ km: run.kmNew }) : []; run.kmNew = 0; return won; }
const num = x => (Math.round(x * 10) / 10 + '').replace('.', ',');
/* Guía del primer viaje: cada paso desaparece al hacerlo */
const GUIDE = [
  ['Pon el dedo en Gas y deslízalo hacia arriba para arrancar', () => Math.abs(bus.v) > 2.5],
  ['Sigue las flechas. Para girar, arrastra el volante en círculo', () => dock().dist < 60],
  ['Suelta el gas y frena suave hasta el recuadro amarillo', () => dock().ok && Math.abs(bus.v) < .4 || run.stop > 0],
  ['Pulsa Abrir puertas', () => run.doorsOpen || run.stop > 0],
  ['Cuando suban todos, pulsa Cerrar puertas y sigue la ruta', () => run.stop > 0],
];
function guide() {
  const on = !save.guide && !run.line.free && run.state === 'drive';
  while (on && GUIDE[run.tip] && GUIDE[run.tip][1]()) run.tip++;
  if (on && run.tip === 3 && !dock().ok) run.tip = 2;   // se ha pasado o movido: vuelve a pedir que pare en el recuadro
  if (on && !GUIDE[run.tip]) { save.guide = true; store(); }
  const show = on && !!GUIDE[run.tip]; $('tip').hidden = !show; if (show) set('tipText', GUIDE[run.tip][0]);
}
let msgT = 0;
function say(text, bad, secs = 2.4) { $('msg').textContent = text; $('msg').className = 'on' + (bad ? ' bad' : ''); msgT = secs; }
const nag = (t, secs) => { if (!run.line.free) say(t, true, secs); };
function hurt(n) { if (run.line.free) return; run.sat = clamp(run.sat - n, 0, 100); }
function fine(eu, text, pts) { if (run.line.free) return; run.fines += eu; hurt(pts); say(`${text}: −${eu} €`, true); tone(150, .35, .2, 'square'); }

function start(line) {
  bankKm();
  initAudio();
  const spec = tuned(BUSES.find(b => b.id === save.bus) || BUSES[0]);
  setMood(line.mood, line.free ? Cielo.FIJO[save.clima] || line.wx : line.wx); buildBus(spec, save.paint, line.tour ? line.n + ' ' + line.name : line.free ? line.name : line.n + ' ' + line.names[line.names.length - 1]); if (line.free && !line.tour) buildFree(); else buildRoute(line);
  const D = between('E', 'F'), p = line.free && !line.tour ? pose(D, trimA(D) + 12, BUS_LANE) : route.pts[4], q = line.free && !line.tour ? pose(D, trimA(D) + 13, BUS_LANE) : route.pts[5];
  Object.assign(bus, { x: p.x, z: p.z, h: Math.atan2(q.x - p.x, q.z - p.z), v: 0, steer: 0, door: 0, roll: 0, pitch: 0, ...STILL }); walkers.forEach(w => putWalker(w, 0)); run.zone = '';
  Object.assign(run, { state: 'drive', line, t: 0, stop: 0, idx: 4, pax: 0, sat: 100, fares: 0, bonus: 0, fines: 0, rev: false, doorsOpen: false, exiting: [], boarded: 0, onTime: 0, hitT: 0, node: null, D: null, speedT: 0, tick: 0, off: 0, blink: '', pullout: 0, curb: false, km: 0, kmNew: 0, won: 0, limit: 50, toured: false, drift: 0, combo: 0, comboT: 0, skid: 0, latA: 0, topple: 0, toppleT: 0, perf: 0, tip: 0, turn: null, light: '' });
  release(); Object.assign(input, { steer: 0, wheel: 0 }); closeAt = [1e9, 1e9]; close.forEach(p => { if (p.down) resetProp(p); }); gather(); Object.values(KIND).forEach(m => m.visible = !!line.free); marks.count = markN = 0; $('hud').classList.toggle('libre', !!line.free);
  wang = shown = 0; wp = null; run.cam = save.cam; Cabina.reset(); spawnCars(); camInit = false;
  $('badge').textContent = line.n; $('badge').style.background = line.color;
  $('menu').hidden = true; $('dialog').hidden = true; $('hud').hidden = false; resize();
  $('satBox').hidden = !!line.free; $('cashLabel').textContent = line.free ? 'Recorrido' : 'Caja';
  say(line.tour ? 'Sigue las flechas hasta el final' : line.free ? 'Gana dinero haciendo locuras' : 'Próxima parada: ' + route.stops[0].name, false, 3.5); tone(660, .3); tone(520, .5, .15, 'sine', .22);
}
function toMenu() { bankKm(); run.state = 'menu'; $('hud').hidden = true; $('dialog').hidden = true; $('menu').hidden = false; showroom(); renderMenu(); hush(); }
function showroom() {
  Object.values(KIND).forEach(m => m.visible = false); marks.count = 0;
  run.line = LINES[0];
  setMood(tab === 'shop' ? 'noche' : 'dia'); buildBus(tuned(BUSES.find(b => b.id === save.bus) || BUSES[0]), save.paint, 'Última Parada'); buildRoute(LINES[0]);
  const s = route.stops[4]; Object.assign(bus, { x: s.x, z: s.z, h: s.h, v: 0, steer: 0, door: 0, roll: 0, pitch: 0, ...STILL }); run.exiting = []; spawnCars(); run.blink = '';
}
/* Alineación con la parada actual */
function dock() {
  const s = route.stops[run.stop]; if (!s) return null;
  const dx = bus.x - s.x, dz = bus.z - s.z, along = dx * Math.sin(s.h) + dz * Math.cos(s.h), lat = dz * Math.sin(s.h) - dx * Math.cos(s.h), ali = Math.cos(bus.h - s.h);
  return { along, lat, ok: Math.abs(along) < 6 && lat > -1.7 && lat < 2.5 && ali > .96, dist: Math.hypot(dx, dz) };
}
/* Premios del modo libre. Encadenarlos en menos de 7 s multiplica el dinero hasta por 5 */
function trick(text, eu, add) {
  run.combo = run.comboT > 0 ? Math.min(5, run.combo + 1) : 1; run.comboT = 7; const w = eu * run.combo; run.won += w; save.money += w;
  if (run.combo === 5 && !run.full) { run.full = true; add = { ...add, combo: 1 }; } else if (run.combo < 5) run.full = false;
  say(`${text}  +${eur(w)}${run.combo > 1 ? '  ×' + run.combo : ''}`, false, 1.8); [660, 784, 880, 988, 1175].slice(0, run.combo).forEach((f, q) => tone(f, .16, .1, 'triangle', q * .06));
  prize(gain(add || {}));
}
function prize(won) { if (won.length) { const g = won[0]; say(`Reto conseguido: ${g.text.toLowerCase()}  +${eur(g.prize)}`, false, 3.5); run.won += won.reduce((a, q) => a + q.prize, 0); [523, 659, 784, 1047].forEach((f, q) => tone(f, .35, .14, 'triangle', .3 + q * .12)); } }
function recenter() {   // vuelve al carril más cercano, parado
  const q = locate(bus.x, bus.z, bus.h); if (!q) return; const p = pose(q.D, clamp(q.s, trimA(q.D) + 8, q.D.len - trimB(q.D) - 12), BUS_LANE);
  Object.assign(bus, { x: p.x, z: p.z, h: p.h, v: 0, steer: 0, ...STILL }); run.rev = false; wang = shown = 0; input.wheel = 0; camInit = false;
  for (const c of cars) if (Math.hypot(c.x - bus.x, c.z - bus.z) < 14) { const n = newCar(60); if (n) Object.assign(c, n); }
}
function toggleDoors() {
  if (run.state !== 'drive' || run.line.free) return;
  if (run.doorsOpen) { run.doorsOpen = false; hiss(.6); const s = route.stops[run.stop]; if (s && s.state === 'open') leaveStop(s); return; }
  if (Math.abs(bus.v) > .4) return say('Detén el autobús antes de abrir', true);
  const s = route.stops[run.stop], d = dock();
  run.doorsOpen = true; hiss(.7);
  if (s && d && d.ok && s.state === 'wait') {
    s.state = 'open'; s.next = .7;
    if (run.line.free) { s.alight = Math.floor(run.pax * (.2 + Math.random() * .4)); return; }
    const late = run.t - s.due;
    s.alight = s.last ? run.pax : Math.min(run.pax, Math.floor(run.pax * (.2 + Math.random() * .3)));
    let text; const good = Math.abs(d.along) < 1.6;
    if (late < 4) { run.bonus += 4; run.onTime++; run.sat = Math.min(100, run.sat + 3); text = 'En hora, +4 €'; tone(784, .2); tone(988, .4, .15, 'sine', .14); }
    else { hurt(Math.min(18, late * .35)); text = `Llegas ${Math.round(late)} s tarde`; }
    if (good) { run.bonus += 2; run.perf++; text += '. Parada perfecta, +2 €'; }
    say(text, late >= 4, 3);
  } else if (s && d && d.dist < 26) say(d.lat < -1.7 ? 'Acércate más al bordillo' : 'Colócate dentro del recuadro amarillo', true);
}
function leaveStop(s) {
  const left = s.people.length; s.state = 'done'; if (run.line.free) return;
  if (left && run.pax < bus.spec.cap) { hurt(left * 2); say(`${left} viajeros se quedan en tierra`, true); }
  if (s.last) return finish();
  run.stop++; run.pullout = 2; setTimeout(() => { if (run.state === 'drive' && !run.doorsOpen) { say('Próxima parada: ' + route.stops[run.stop].name); tone(660, .3); tone(520, .5, .15, 'sine', .22); } }, 900);
}
function doorPos(k) { const z = k ? -.4 : bus.spec.len / 2 - (bus.spec.nose || 0) - .82, fx = Math.sin(bus.h), fz = Math.cos(bus.h); return [bus.x + fx * z - Math.cos(bus.h) * 1.5, bus.z + fz * z + Math.sin(bus.h) * 1.5]; }
function boarding(dt) {
  const s = route.stops[run.stop];
  if (run.doorsOpen && s && s.state === 'open') {
    s.next -= dt;
    if (s.next <= 0) {
      if (s.alight > 0) { s.alight--; run.pax--; s.next = s.last ? .22 : .32; const [x, z] = doorPos(1), p = person(x, z), a = (Math.random() < .5 ? -1 : 1) * (9 + Math.random() * 6), g = spot2(s, a, 9 + Math.random() * 2); Object.assign(p, { moving: true, tx: g[0], tz: g[1], life: 7 }); run.exiting.push(p); }
      else { const q = s.people.find(p => !p.moving), going = s.people.filter(p => p.moving).length; if (q && run.pax + going < bus.spec.cap) { q.moving = true; s.next = .34; } }
    }
    const [x, z] = doorPos(0);
    for (let k = s.people.length - 1; k >= 0; k--) { const p = s.people[k]; if (!p.moving) continue; if (walk(p, x, z, dt, 4)) { s.people.splice(k, 1); run.pax++; run.boarded++; if (!run.line.free) run.fares += FARE; tone(1250, .09, .07); } }
    s.done = s.alight === 0 && (s.people.length === 0 || run.pax >= bus.spec.cap);
    if (s.done && !s.told) { s.told = true; s.last ? setTimeout(() => { if (run.state === 'drive' && s.state === 'open') { run.doorsOpen = false; s.state = 'done'; finish(); } }, 1400) : say('Todos a bordo. Cierra puertas'); }
  }
  for (let k = run.exiting.length - 1; k >= 0; k--) { const p = run.exiting[k]; p.life -= dt; if (walk(p, p.tx, p.tz, dt, 1.9) || p.life < 0) run.exiting.splice(k, 1); }
}
function walk(p, x, z, dt, sp) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < sp * dt + .15) return true; p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; p.h = Math.atan2(dx, dz); return false; }

const onCurb = (x, z) => !onRoad(x, z);
const inBlock = (x, z, r = 0) => { const q = edge(x, z); return !q || q.over + r > 0; };
function collide() {
  const L = bus.spec.len, fx = Math.sin(bus.h), fz = Math.cos(bus.h), r = 1.25; let wall = null, hitCar = null, power = 0;
  for (const k of [-1, -.4, .4, 1]) {
    const o = k * (L / 2 - r); let x = bus.x + fx * o, z = bus.z + fz * o, px = 0, pz = 0;
    const q = edge(x, z), over = q ? q.over + r : 0; if (over > 0) { px = (q.px - x) / q.d * over; pz = (q.pz - z) / q.d * over; }
    if (px || pz) { bus.x += px; bus.z += pz; bus.h += clamp((px * fz - pz * fx) * Math.sign(k) * .12, -.04, .04); x += px; z += pz; if (!wall || over > wall[2]) wall = [px / over, pz / over, over]; }
    for (const c of cars) { if (Math.abs(c.x - x) > 5 || Math.abs(c.z - z) > 5) continue; const sx = Math.sin(c.h), sz = Math.cos(c.h); for (const q of [-1.2, 1.2]) { const dx = x - c.x - sx * q, dz = z - c.z - sz * q, d = Math.hypot(dx, dz), m = r + .85 - d; if (m > 0 && d > .01) {
      const p = knock(c, dx / d, dz / d, q), part = c.hit ? .12 : 1; power = Math.max(power, p); if (p > .8 || !c.hit) hitCar = c;
      bus.x += dx / d * m * part; bus.z += dz / d * m * part; if (c.hit) { c.x -= dx / d * m * .88; c.z -= dz / d * m * .88; } else if (Math.abs(bus.v) < 1) bus.v = 0; } } }
  }
  if (wall) {   // pierde solo la velocidad que lleva contra la pared y sigue rozándola
    const [nx, nz] = wall, vx = fx * bus.v - fz * bus.vl, vz = fz * bus.v + fx * bus.vl, vn = vx * nx + vz * nz;
    if (vn < 0) { const f = 1 - clamp(-vn * .03 + .004, 0, .5), ax = (vx - 1.15 * vn * nx) * f, az = (vz - 1.15 * vn * nz) * f; bus.v = ax * fx + az * fz; bus.vl = az * fx - ax * fz; power = Math.max(power, -vn); }
    // Al rozar en ángulo, la pared endereza el autobús
    const along = fx * -nz + fz * nx, tan = Math.atan2(-nz * Math.sign(along), nx * Math.sign(along)), da = wrap(tan - bus.h); if (bus.v > .5 && Math.abs(da) < 1.05) bus.h += clamp(da, -.035, .035);
  }
  if (power > .8) {
    if (run.hitT <= 0 || power > 4) { shake = Math.max(shake, Math.min(.6, .12 + power * .05)); if (run.thudT <= 0) { thud(power / 11); run.thudT = .18; } bus.pitchV += Math.min(.5, power * .05); }
    if (power > 4) run.comboT = 0;
    if (run.hitT <= 0) { run.hitT = 2.5; if (hitCar) fine(30, 'Choque con un coche', 14); else { hurt(10); nag('¡Golpe! Los viajeros protestan'); } }
  }
}
let shake = 0;
/* Dirección que seguiría la ruta: base de la ayuda al volante */
function laneAssist() {   // en modo libre: road es el giro que pide la curva y fix el que además centra en el carril. En los cruces decide el conductor
  const q = locate(bus.x, bus.z, bus.h); if (!q || q.s < trimA(q.D) - 2 || q.s > q.D.len - trimB(q.D) - 3 || q.lat < .6 || q.lat > 7.5 || Math.abs(wrap(bus.h - q.h)) > .5) return null;
  const mid = (CAR_LANE + BUS_LANE) / 2; if (!run.lane || Math.abs(q.lat - mid) > .5) run.lane = q.lat < mid ? CAR_LANE : BUS_LANE;   // no salta de carril a carril al rodar entre los dos
  const v = Math.abs(bus.v), far = 4.6 + v * .3 + Math.max(0, v - 12) * .45, p = pose(q.D, q.s - bus.base / 2 + far, run.lane), a = pose(q.D, q.s), b = pose(q.D, Math.min(q.D.len, q.s + far));
  return { fix: aim(p.x, p.z), road: Math.atan(-wrap(b.h - a.h) / far * bus.base) };
}
function aim(x, z) {   // giro de ruedas que lleva el eje trasero hasta el punto
  const fx = Math.sin(bus.h), fz = Math.cos(bus.h), dx = x - bus.x + fx * bus.base / 2, dz = z - bus.z + fz * bus.base / 2;
  return Math.atan(2 * bus.base * (dz * fx - dx * fz) / (dx * dx + dz * dz));
}
function pursuit() {
  const fx = Math.sin(bus.h), fz = Math.cos(bus.h), goal = route.pts[run.idx].s - bus.base / 2 + 4.6 + Math.abs(bus.v) * .3;
  let k = Math.max(0, run.idx - 3); while (k < route.pts.length - 1 && route.pts[k].s < goal) k++;
  let { x, z } = route.pts[k]; if (k === route.pts.length - 1) { x += fx * 8; z += fz * 8; }
  return aim(x, z);
}
/* En primera persona se conduce con el mismo volante táctil; el de la cabina y las manos lo imitan.
   El encuadre centra la cabina en el hueco entre el volante táctil y los botones */
let headLook = 0;
function setView() {
  const fp = run.cam === 1 && run.state !== 'menu'; $('hud').classList.toggle('fp', fp);
  if (fp) Cabina.frame(camera, VW, VH, VW > VH ? clamp((180 + VW - 348) / 2 / VW, .36, .45) : .5, save.fov);
}
/* Giro máximo de las ruedas: a más velocidad, menos, para que el volante sea preciso sin pasarse de adherencia */
const steerCap = () => { const v = Math.abs(bus.v); return Math.min(lerp(.8, .4, clamp(v / 15, 0, 1)), v > 4 ? Math.atan(bus.base * (run.grip || 7.6) * 1.06 / (v * v)) : 1); };
const GEARS = [[5, 9.5, 14.5, 20, 27], [4, 7.5, 11, 14.8, 19]];   // velocidad máxima de cada marcha, libre y en línea
function step(dt) {
  clock += dt;
  moveWalkers(dt);
  if (run.state !== 'drive') { moveCars(dt); return; }
  vivirCielo(dt); run.t += dt; run.hitT -= dt; run.thudT = (run.thudT || 0) - dt;
  const K = input.keys, gas = Math.max(input.gas, K.up ? 1 : 0), brk = Math.max(input.brake, K.down ? 1 : 0);
  run.brk = lerp(run.brk || 0, brk, Math.min(1, dt * 3.2)); if (!brk) run.brk = 0;      // freno progresivo
  const ks = (K.right ? 1 : 0) - (K.left ? 1 : 0); input.steer = lerp(input.steer, clamp(input.wheel + ks, -1, 1), Math.min(1, dt * (ks ? 4 : 14)));
  // Velocidad
  const spec = bus.spec, free = !!run.line.free, v0 = bus.v, vmax = run.rev ? (free ? 5 : 3.5) : free ? spec.top || 25 : run.limit > 50 ? 25 : 18, dir = run.rev ? -1 : 1;
  if (input.handOn) input.hand = .75; else input.hand -= dt; const hand = free && input.hand > 0;   // un toque ya da para un derrape corto
  bus.thr = lerp(bus.thr, gas, Math.min(1, dt * 7));
  // Cambio automático: sube y baja de marcha, con un instante sin fuerza
  const tops = GEARS[free || run.limit > 50 ? 0 : 1], sp = Math.abs(bus.v); bus.shift -= dt;
  if (bus.shift < -.35) { if (bus.gear < 4 && sp > tops[bus.gear] * (.8 + .16 * bus.thr)) { bus.gear++; bus.shift = .24; hiss(.12, .07, 1800); } else if (bus.gear && sp < tops[bus.gear - 1] * (.6 + .12 * bus.thr)) { bus.gear--; bus.shift = .16; } }
  bus.rpm = lerp(bus.rpm, clamp(Math.max(.2 + bus.thr * .16, sp / tops[bus.gear]), .2, 1.05), Math.min(1, dt * 9));
  let acc = 0; const locked = run.doorsOpen || bus.door > .1;
  if (gas && !locked) acc += dir * spec.acc * (free ? 1.6 : 1) * Math.max(0, bus.thr - Math.pow(Math.abs(bus.v) / vmax, 2)) * (bus.shift > 0 ? .3 : 1);
  if (gas && locked && msgT <= 0 && run.t - (run.lockMsg || -9) > 3) { run.lockMsg = run.t; say('Cierra las puertas para arrancar', true); }
  bus.v += acc * dt;
  const grip = (7.6 - 2.2 * mood.wet * (spec.mojado || 1)) * (spec.grip || 1) * (run.curb ? spec.dirt ? .97 : .8 : 1); run.grip = grip;
  const drag = (acc ? .05 : .55) + run.brk * lerp(free ? 6.4 : 5.2, 4.6, mood.wet * (spec.mojado || 1)) * (spec.freno || 1) + (hand ? 1.6 : 0) + (locked ? 4 : 0) + (run.curb ? spec.dirt ? .25 : 1 : 0);
  // Cuestas: frenan al subir y empujan al bajar. Parado y sin gas, el autobús no se va
  settle(); const pull = 6.4 * Math.sin(bus.up); if (Math.abs(bus.v) > .35 || acc) bus.v -= pull * dt; if (!acc && Math.abs(bus.v) < .35) bus.v = 0;
  bus.v -= Math.sign(bus.v) * Math.min(Math.abs(bus.v), drag * dt);
  // Dirección
  let want = input.steer * steerCap();
  const helping = save.assist && !run.rev && run.off < 9 && !hand && Math.abs(bus.vl) < .8;
  if (free) {   // la ayuda acompaña la curva, pero deja de corregir en cuanto se mueve el volante y vuelve poco a poco al soltarlo
    const p = helping ? laneAssist() : null, s = Math.abs(input.steer), cap = steerCap(), lim = Math.min(save.assist === 2 ? .8 : .32, cap * .9), to = p ? clamp(1 - s / .045, 0, 1) : 0;
    run.aid = clamp((run.aid || 0) + clamp(to - (run.aid || 0), -9 * dt, 1.3 * dt), 0, 1); run.road = lerp(run.road || 0, p ? clamp(p.road, -lim, lim) : 0, Math.min(1, dt * 7)); if (p) run.fix = clamp(p.fix, -lim, lim);
    const soft = sp > 4 ? Math.atan(bus.base * 1.7 / (sp * sp)) : 1;   // vuelve al carril sin tirones
    want += run.road * (1 - s) + clamp((run.fix || 0) - run.road, -soft, soft) * run.aid;
  } else if (helping) { const lim = save.assist === 2 ? .8 : .17; want += clamp(pursuit(), -lim, lim) * (1 - Math.min(1, Math.abs(input.steer) * 2)); }
  bus.steer += clamp(want - bus.steer, -1.9 * dt, 1.9 * dt);
  /* Neumáticos: el eje delantero no puede pedir más giro del que da la adherencia (subviraje) y el trasero
     resbala de lado, sobre todo con el freno de mano. vl es la velocidad lateral del eje trasero, a la derecha */
  let yawTo = bus.v * Math.tan(bus.steer) / bus.base; const lim = grip * 1.04 / Math.max(2, sp);
  if (hand && sp > 4) yawTo = clamp(yawTo * 1.7, -1.25, 1.25); else if (Math.abs(bus.vl) > 1) yawTo = clamp(yawTo, -lim * 1.5, lim * 1.5); else yawTo = clamp(yawTo, -lim, lim);
  bus.yaw = sp < 3 && !hand ? yawTo : lerp(bus.yaw, yawTo, Math.min(1, dt * (hand ? 5 : 14)));
  const yaw = bus.yaw, hx = Math.sin(bus.h) * bus.base / 2, hz = Math.cos(bus.h) * bus.base / 2, sx = Math.sin(bus.h), sz = Math.cos(bus.h);
  const rx = bus.x - hx + (sx * bus.v - sz * bus.vl) * dt, rz = bus.z - hz + (sz * bus.v + sx * bus.vl) * dt;
  bus.h -= yaw * dt; bus.x = rx + Math.sin(bus.h) * bus.base / 2; bus.z = rz + Math.cos(bus.h) * bus.base / 2;
  const v1 = bus.v; bus.vl -= bus.v * yaw * dt; if (Math.abs(bus.vl) > .05) bus.v += clamp(bus.vl * yaw * dt, -Math.abs(v1) * .02, Math.abs(v1) * .02);
  const bite = Math.min(Math.abs(bus.vl), (hand ? grip * .36 : grip) * 1.06 * dt); bus.vl -= Math.sign(bus.vl) * bite;
  const back = bite - Math.abs(bus.v * yaw * dt); if (bus.v > 2 && back > 0) bus.v += back * (bus.thr > .1 ? .75 : .45);   // al recuperar agarre, parte del deslizamiento vuelve a ser avance
  run.skid = Math.max(Math.abs(bus.vl), hand && sp > 2 ? 1.3 : 0, run.brk > .92 && sp > 5 && free ? 1.2 : 0, Math.abs(bus.v * bus.yaw) > grip * .93 ? 1 : 0);
  // Confort
  const a = (bus.v - v0) / dt, latA = bus.v * yaw;
  if (a * Math.sign(v0) < -4.5 && Math.abs(v0) > 2) { hurt(9 * dt); if (run.hitT < 0) { run.hitT = 1.5; nag('Frenazo: frena con más suavidad', 1.4); } }
  if (Math.abs(latA) > 3.1) { hurt((Math.abs(latA) - 2.6) * 6 * dt); if (run.hitT < 0) { run.hitT = 1.5; nag('Curva demasiado rápida', 1.4); } }
  // Suspensión: la carrocería cabecea y se inclina con muelle y amortiguador
  const lean = spec.lean || 1, pT = clamp(-a * .0075 * (spec.susp || 1), -.045, .05), rT = clamp(-latA * .0135 * lean, -.1 * lean, .1 * lean);
  bus.pitchV += ((pT - bus.pitch) * 55 - bus.pitchV * 8) * dt; bus.rollV += ((rT - bus.roll) * 42 - bus.rollV * 6) * dt; bus.vy += (-bus.y * 130 - bus.vy * 9) * dt;
  bus.pitch = clamp(bus.pitch + bus.pitchV * dt, -.09, .09); bus.roll = clamp(bus.roll + bus.rollV * dt, -.14, .14); bus.y = clamp(bus.y + bus.vy * dt, -.14, .16);
  const climb = Math.tan(bus.up) * bus.v; bus.vy = clamp(bus.vy - clamp((climb - bus.climb) * .5, -.12, .12), -2, 2); bus.climb = climb; if (spec.susp) { bus.vy *= 1 - (1 - spec.susp) * 3 * dt; bus.rollV *= 1 - (1 - spec.susp) * 3 * dt; }
  bus.door = clamp(bus.door + (run.doorsOpen ? 1 : -1) * dt * 1.8, 0, 1);
  collide(); haul(dt);
  // Bordillo
  const fx = Math.sin(bus.h), fz = Math.cos(bus.h); let curb = false;
  for (const l of [-1, 1]) for (const w of [-1.05, 1.05]) if (onCurb(bus.x + fx * l * bus.base / 2 + fz * w, bus.z + fz * l * bus.base / 2 - fx * w)) curb = true;
  if (curb && Math.abs(bus.v) > .5) { hurt(4 * dt); if (!run.curb) { nag('¡Cuidado con el bordillo!', 1.5); shake = Math.max(shake, .2); hiss(.2, .4, 300); } }
  if (curb !== run.curb && Math.abs(bus.v) > 1) { const p = Math.min(1, Math.abs(bus.v) / 12); bus.vy += (curb ? 1 : -.7) * p; bus.rollV += (Math.random() < .5 ? -1 : 1) * p * .3; bus.pitchV -= p * .2; }
  run.curb = curb;
  // Exceso de velocidad
  const kmh = Math.abs(bus.v) * 3.6; run.speedT = kmh > run.limit + 6 ? run.speedT + dt : 0; if (run.speedT > 2.5) { run.speedT = -8; fine(15, 'Exceso de velocidad', 4); }
  // Semáforo en rojo
  const nx = bus.x + fx * spec.len / 2, nz = bus.z + fz * spec.len / 2, loc = locate(nx, nz, bus.h);
  if (run.node && Math.hypot(nx - run.node.x, nz - run.node.z) > 34) run.node = null;
  run.light = ''; if (loc) run.limit = ['campo', 'sierra', 'puente'].includes(loc.D.e.zone) ? 90 : 50;
  if (loc && !run.node) {
    const rest = loc.D.len - trimB(loc.D) - 4.6 - loc.s, st = lightState(loc.D); run.rest = rest;
    if (rest < -1.2) { if (rest > -9 && bus.v > 0 && run.D === loc.D && loc.lat > 0 && st === 'r') fine(20, 'Semáforo en rojo', 8); run.node = Calles.nodes[loc.D.b]; }
    else { run.D = loc.D; if (rest < 55) run.light = st; }
  }
  run.km += Math.abs(bus.v) * dt / 1000; run.kmNew += Math.abs(bus.v) * dt / 1000; skidMarks();
  if (run.line.free) freeRoam(dt); else followRoute(dt);
  boarding(dt); moveCars(dt);
  driveSound(gas);
  if (ac) { if (run.blink && Math.floor(clock / .4) !== run.tick) { run.tick = Math.floor(clock / .4); tone(run.tick % 2 ? 900 : 1100, .03, .04, 'square'); } }
}
function track() {   // punto de la ruta más cercano
  let best = 1e9, bi = run.idx; const lim = run.off > 14 ? route.pts.length : Math.min(route.pts.length, run.idx + 14);
  for (let k = Math.max(0, run.idx - 6); k < lim; k++) { const p = route.pts[k], q = Math.hypot(p.x - bus.x, p.z - bus.z) + Math.abs(k - run.idx) * .002; if (q < best) { best = q; bi = k; } }
  run.idx = bi; if (best > 14 && run.off <= 14) say('Fuera de ruta: mira el mapa', true, 3); run.off = best;
}
function endTour() {
  run.toured = true; const n = run.line.n, t = run.t, old = save.best[n], rec = !old || t < old, eu = Math.round(route.len / 100); if (rec) save.best[n] = t; save.money += eu; run.won += eu; const won = bankKm(); store(); run.state = 'end'; hush(); release();
  [523, 659, 784].forEach((f, q) => tone(f, .4, .16, 'triangle', q * .18)); const row = (a, b, c = '') => `<div class="row ${c}"><span>${a}</span><span>${b}</span></div>`, l = LINES[n - 1];
  dialog('Ruta completada', row('Tiempo', mmss(t), rec ? 'won' : '') + row(rec && old ? 'Récord anterior' : 'Tu mejor tiempo', mmss(rec && old ? old : save.best[n])) + row('Premio de la ruta', '+' + eur(eu)) + row('Ganado en total', eur(run.won)) + won.map(g => row(`Reto conseguido: ${g.text.toLowerCase()}`, '+' + eur(g.prize), 'won')).join(''), [['Seguir conduciendo', () => { run.state = 'drive'; $('dialog').hidden = true; }], ['Repetir la ruta', () => start(tourOf(l))], [LINES[n] ? 'Ruta siguiente' : 'Primera ruta', () => start(tourOf(LINES[n] || LINES[0]))], ['Volver al menú', toMenu]]);
}
function freeRoam(dt) {
  if (run.line.tour && !run.toured) { track(); if (run.idx > route.pts.length - 8 && run.off < 14) return endTour(); }
  run.comboT -= dt; if (run.comboT <= 0) { run.combo = 0; run.full = false; }
  if (run.kmNew > .25) prize(bankKm());
  // Objetos: se cuentan juntos los que caen seguidos
  const n = moveProps(dt); if (n) { run.topple += n; run.toppleT = .7; }
  if (run.topple && (run.toppleT -= dt) <= 0) { const q = run.topple; run.topple = 0; trick(q === 1 ? '¡Uno al suelo!' : `¡${q} al suelo!`, q * .5, { props: q }); }
  // Derrape
  if (Math.abs(bus.vl) > 1.4 && bus.v > 4) { run.drift += dt; run.driftT = .35; } else if (run.drift && (run.driftT -= dt) <= 0) { const d = run.drift; run.drift = 0; if (d > .5) trick(`Derrape de ${num(d)} s`, Math.max(1, Math.round(d * 2)), { drift: d }); }
  // Pasar rozando un coche sin tocarlo
  const s = Math.sin(bus.h), t = Math.cos(bus.h);
  for (const c of cars) {
    const dx = c.x - bus.x, dz = c.z - bus.z; if (Math.abs(dx) > 16 || Math.abs(dz) > 16) { c.near = 0; continue; }
    if (c.hit) { c.near = 0; continue; }
    const f = Math.abs(dx * s + dz * t), gap = Math.abs(dz * s - dx * t) - 1.25 - .9, rel = Math.abs(bus.v - c.v * Math.cos(c.h - bus.h));
    if (f < bus.spec.len / 2 + 1.5) { if (gap < .95 && rel > 6 && bus.v > 6) c.near = 1; } else if (c.near) { c.near = 0; tone(420, .25, .08, 'square'); trick('¡Por los pelos!', 2, { near: 1 }); }
  }
  run.blink = Math.abs(bus.v) > 9 ? '' : bus.steer > .2 ? 'right' : bus.steer < -.2 ? 'left' : '';
}
function followRoute(dt) {
  track();
  const s = route.pts[run.idx].s, tn = route.turns.find(t => t.s > s - 16); run.turn = tn && tn.s - s < 75 ? tn : null; run.blink = tn && tn.s - s < 32 ? tn.dir : '';
  const st = route.stops[run.stop]; if (st && Math.abs(st.s - s) < 28 && st.state === 'wait') run.blink = 'right'; run.pullout -= dt; if (run.pullout > 0) run.blink = 'left';
  if (st && st.state === 'wait' && s > st.s + 18 && !run.doorsOpen && run.off < 8) {
    st.state = 'done'; hurt(15); say(`Te has saltado ${st.name}`, true, 3); if (st.last) finish(); else run.stop++;
  }
}

function finish() {
  if (run.state === 'end') return;
  run.state = 'end'; bus.v = 0; hush();
  const stars = run.sat >= 85 ? 3 : run.sat >= 60 ? 2 : 1, total = Math.max(0, run.fares + run.bonus - run.fines), k = run.line.n - 1, first = !save.stars[k];
  save.money += total; save.stars[k] = Math.max(save.stars[k], stars); const won = [...gain({ pax: run.boarded, perf: run.perf, time: run.onTime, clean: run.fines ? 0 : 1, soft: run.sat >= 95 ? 1 : 0 }), ...bankKm()];
  [523, 659, 784].slice(0, stars).forEach((f, q) => tone(f, .4, .16, 'triangle', q * .18));
  const row = (a, b, c = '') => `<div class="row ${c}"><span>${a}</span><span>${b}</span></div>`;
  dialog('Fin de trayecto', starsHtml(stars) + won.map(g => row(`Reto conseguido: ${g.text.toLowerCase()}, nivel ${g.level}`, '+' + eur(g.prize), 'won')).join('') + row(`Billetes (${run.boarded} viajeros)`, eur(run.fares)) + row(`Puntualidad (${run.onTime} de ${route.stops.length} en hora)`, eur(run.bonus)) + row('Multas', (run.fines ? '−' : '') + eur(run.fines)) + row('Confort', Math.round(run.sat) + ' / 100') + row('Ganancia', eur(total), 'total') + (first && LINES[k + 1] ? `<p>Has desbloqueado la línea ${k + 2}: ${LINES[k + 1].name}.</p>` : ''),
    [first && LINES[k + 1] ? ['Conducir la línea ' + (k + 2), () => start(LINES[k + 1])] : ['Repetir la línea', () => start(run.line)], ['Volver a la cochera', toMenu]]);
}

/* ---------- Interfaz ---------- */
const STAR = f => `<svg class="${f ? 'f' : ''}" viewBox="0 0 24 24"><path d="M12 2.500l2.900 6.200 6.700.8-5 4.600 1.400 6.700-6-3.400-6 3.400 1.400-6.700-5-4.600 6.700-.8z"/></svg>`;
const starsHtml = n => `<span class="stars" role="img" aria-label="${n} de 3 estrellas">${[1, 2, 3].map(k => STAR(k <= n)).join('')}</span>`;
function dialog(title, body, btns) { $('dTitle').textContent = title; $('dBody').innerHTML = body; $('dBtns').replaceChildren(...btns.map(([t, f]) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; return b; })); $('dBtns').className = btns.length > 4 ? 'many' : ''; $('dialog').hidden = false; }
function pause() {
  if (run.state !== 'drive') return; run.state = 'pause'; release(); hush();
  const resume = () => { run.state = 'drive'; $('dialog').hidden = true; };
  const mute = () => ['Sonido: ' + (save.mute ? 'apagado' : 'encendido'), () => { save.mute = !save.mute; store(); if (master) master.gain.value = save.mute ? 0 : 1; show(); }];
  const hour = () => ['Hora: ' + reloj(), () => { const h = mood.horaH, q = HOURS.find(o => o[3] > h + .2) || HOURS[0]; mood.horaH = q[3]; Cielo.aplicar(); Cabina.setMood(mood); show(); }];
  const traf = () => ['Tráfico: ' + TRAFFIC[save.traf][0], () => { save.traf = (save.traf + 1) % 3; store(); spawnCars(); show(); }];
  const show = () => run.line.free ? dialog('Pausa', '<p>Para derrapar, gira y toca el freno de mano. Encadena derrapes, roces y derribos para multiplicar el dinero.</p><div class="live">' + skyOpts() + viewOpts() + '</div>', [['Seguir', resume], ['Volver a la calzada', () => { recenter(); resume(); }], hour(), traf(), mute(), ['Volver al menú', toMenu]]) : dialog('Pausa', '<p>Cuanto más arriba pongas el dedo en un pedal, más lo pisas. El volante da vuelta y media a cada lado. Párate dentro del recuadro, abre puertas y espera a que suban todos. Si te atascas, pulsa D para poner marcha atrás.</p><div class="live">' + viewOpts() + '</div>', [['Seguir', resume], mute(), ['Empezar de nuevo', () => start(run.line)], ['Abandonar el trayecto', toMenu]]);
  show();
}
const skyOpts = () => { const seg = (k, v, o) => `<div class="seg">${o.map(([id, t]) => `<button data-${k}="${id}" class="${v === id ? 'on' : ''}">${t}</button>`).join('')}</div>`; return `<div class="opt"><span>El día avanza</span>${seg('avanza', save.avanza ? '1' : '', [['1', 'Sí'], ['', 'No']])}</div><div class="opt"><span>Clima</span>${seg('clima', save.clima, [['cambia', 'Cambia'], ['sol', 'Sol'], ['lluvia', 'Lluvia'], ['niebla', 'Niebla']])}</div>`; };
const viewOpts = () => `<div class="opt"><span>Campo de visión</span><div class="seg"><button data-fov="-5" aria-label="Reducir campo de visión" ${save.fov <= 45 ? 'disabled' : ''}>−</button><b>${save.fov}°</b><button data-fov="5" aria-label="Ampliar campo de visión" ${save.fov >= 90 ? 'disabled' : ''}>+</button></div></div><div class="opt"><span>Girar la vista con el volante</span><div class="seg"><button data-look="1" class="${save.look ? 'on' : ''}">Sí</button><button data-look="" class="${save.look ? '' : 'on'}">No</button></div></div>`;
for (const id of ['viewOpts', 'dBody', 'skyOpts']) $(id).addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.fov) save.fov = clamp(save.fov + +b.dataset.fov, 45, 90); else if (b.dataset.look !== undefined) save.look = !!b.dataset.look; else if (b.dataset.avanza !== undefined) save.avanza = !!b.dataset.avanza; else if (b.dataset.clima) save.clima = b.dataset.clima; else return;
  store(); setView(); $('viewOpts').innerHTML = viewOpts(); $('skyOpts').innerHTML = skyOpts(); const live = $('dBody').querySelector('.live'); if (live) live.innerHTML = (run.line.free ? skyOpts() : '') + viewOpts();
});
function renderShop() {
  const t = tuneOf(), b = BUSES.find(q => q.id === save.bus), chips = (kind, list, cur, dot) => `<div class="chips">${list.map((o, k) => { const own = !o[1] || save.extras.includes(kind + k); return `<button data-x="${kind}" data-k="${k}" class="${cur === k ? 'on' : ''}" ${!own && save.money < o[1] ? 'disabled' : ''}>${dot && o[2] ? `<i style="background:${o[2]}"></i>` : ''}${o[0]}${own ? '' : `<small>${o[1]} €</small>`}</button>`; }).join('')}</div>`;
  $('shop').innerHTML = `<h3>${b.name}</h3>` + PIEZAS.map(([id, name, info, pr]) => { const n = t[id] || 0, c = pr[n]; return `<div class="bus"><span class="grow">${name}<small>${info}</small><i class="pips" role="img" aria-label="Nivel ${n} de 3">${[0, 1, 2].map(k => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</i></span><button data-up="${id}" ${!c || save.money < c ? 'disabled' : ''}>${!c ? 'Al máximo' : (save.money < c ? 'Cuesta ' : 'Mejorar, ') + c + ' €'}</button></div>`; }).join('') + `<h3>Llantas</h3>${chips('llanta', LLANTAS, t.llanta || 0)}<h3>Neón bajo el autobús</h3>${chips('neon', NEONES, t.neon || 0, true)}<h3>Bocina</h3>${chips('bocina', BOCINAS, t.bocina || 0)}`;
}
function renderMenu() {
  $('money').textContent = eur(save.money); $('tabLines').className = tab === 'lines' ? 'on' : ''; $('tabGarage').className = tab === 'garage' ? 'on' : ''; $('lines').hidden = tab !== 'lines'; $('tabFree').className = tab === 'free' ? 'on' : ''; $('free').hidden = tab !== 'free'; $('garage').hidden = tab !== 'garage'; $('tabGoals').className = tab === 'goals' ? 'on' : ''; $('goals').hidden = tab !== 'goals';
  $('goals').innerHTML = GOALS.map(goalOf).map(g => `<div class="goal"><span class="grow">${g.text}<small>Nivel ${g.level}: ${num(Math.floor(g.have * 10) / 10)} de ${g.need}</small><i class="bar"><i style="width:${Math.min(100, g.have / g.need * 100)}%"></i></i></span><b>${g.prize} €</b></div>`).join('');
  const kms = l => { let d = 0; for (let k = 0; k < l.path.length - 1; k++) d += between(l.path[k], l.path[k + 1]).len; return num(d / 1000) + ' km'; };
  $('lines').innerHTML = `<div class="opt"><span>Modo</span><div class="seg"><button data-people="" class="${save.people ? '' : 'on'}">Solo conducir</button><button data-people="1" class="${save.people ? 'on' : ''}">Con viajeros</button></div></div>` + [['Urbanas', false], ['Rurales', true]].map(([t, ru]) => `<h3>${t}</h3>` + LINES.map((l, k) => !!l.rural !== ru ? '' : `<button class="line" data-k="${k}"><b class="num" style="background:${l.color}">${l.n}</b><span class="grow">${l.name}<small>${kms(l)}, ${l.info}</small></span>${save.people ? save.stars[k] ? starsHtml(save.stars[k]) : '<span class="go">Conducir</span>' : save.best[l.n] ? `<span class="go">${mmss(save.best[l.n])}</span>` : '<span class="go">Conducir</span>'}</button>`).join('')).join('');
  $('garage').innerHTML = BUSES.map((b, k) => { const own = save.owned.includes(b.id), cur = save.bus === b.id; return `<div class="bus"><span class="grow">${b.name}<small>${b.info}</small></span><button data-k="${k}" ${cur || (!own && save.money < b.price) ? 'disabled' : ''}>${cur ? 'En uso' : own ? 'Usar' : (save.money < b.price ? 'Cuesta ' : 'Comprar, ') + b.price + ' €'}</button></div>`; }).join('') + `<div class="paint"><span class="grow">Pintura</span>${PAINTS.map((c, k) => `<button data-p="${k}" class="${k === save.paint ? 'on' : ''}" style="background:${c}" aria-label="Color ${k + 1}"></button>`).join('')}</div>`;
  $('viewOpts').innerHTML = viewOpts(); $('skyOpts').innerHTML = skyOpts(); $('tabShop').className = tab === 'shop' ? 'on' : ''; $('shop').hidden = tab !== 'shop'; if (tab === 'shop') renderShop();
  $('hours').innerHTML = HOURS.map(([id, t, c]) => `<button class="line" data-h="${id}"><b class="num" style="background:${c}"></b><span class="grow">${t}</span><span class="go">Conducir</span></button>`).join('');
  $('assist').innerHTML = ['Ninguna', 'Carril', 'Total'].map((t, k) => `<button data-k="${k}" class="${k === save.assist ? 'on' : ''}">${t}</button>`).join('');
}
const day = () => { if (mood.night) showroom(); };
$('tabLines').onclick = () => { tab = 'lines'; day(); renderMenu(); }; $('tabGarage').onclick = () => { tab = 'garage'; day(); renderMenu(); };
$('tabGoals').onclick = () => { tab = 'goals'; day(); renderMenu(); };
$('tabShop').onclick = () => { tab = 'shop'; showroom(); renderMenu(); };
$('shop').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const t = tuneOf(), pay = c => { if (save.money < c) return false; save.money -= c; return true; }; initAudio();
  if (b.dataset.up) { const p = PIEZAS.find(q => q[0] === b.dataset.up), n = t[p[0]] || 0; if (n > 2 || !pay(p[3][n])) return; t[p[0]] = n + 1; hiss(.18, .2, 2600); tone(880, .12, .12, 'triangle', .12); }
  else { const kind = b.dataset.x, k = +b.dataset.k, id = kind + k, c = { llanta: LLANTAS, neon: NEONES, bocina: BOCINAS }[kind][k][1]; if (c && !save.extras.includes(id)) { if (!pay(c)) return; save.extras.push(id); } t[kind] = k; if (kind === 'bocina') horn(); }
  store(); if (b.dataset.x !== 'bocina') showroom(); renderMenu();
};
$('skip').onclick = () => { save.guide = true; store(); guide(); };
$('tabFree').onclick = () => { tab = 'free'; day(); renderMenu(); };
$('hours').onclick = e => { const b = e.target.closest('button'); if (b) { FREE.mood = save.hour = b.dataset.h; store(); goFull(); start(FREE); } };
$('lines').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.people !== undefined) { save.people = !!b.dataset.people; store(); renderMenu(); return; } goFull(); const l = LINES[+b.dataset.k]; start(save.people ? l : tourOf(l)); };
$('garage').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.p) save.paint = +b.dataset.p; else { const s = BUSES[+b.dataset.k]; if (!save.owned.includes(s.id)) { if (save.money < s.price) return; save.money -= s.price; save.owned.push(s.id); } save.bus = s.id; } store(); showroom(); renderMenu(); };
$('assist').onclick = e => { const b = e.target.closest('button'); if (b) { save.assist = +b.dataset.k; store(); renderMenu(); } };

/* Controles táctiles: cada dedo queda ligado a su mando */
/* Pedal progresivo: cuanto más arriba está el dedo, más se pisa */
const pedals = [];
function hold(id, key) {
  const el = $(id); let ptr = null;
  const put = v => { input[key] = v; el.style.setProperty('--p', v); el.classList.toggle('down', v > 0); };
  const move = e => { const r = el.getBoundingClientRect(), f = rot ? (e.clientX - r.left) / r.width : (r.bottom - e.clientY) / r.height; put(clamp((f - .06) / .84, .08, 1)); };
  const up = e => { if (e.pointerId === ptr) { ptr = null; put(0); } };
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (ptr !== null) return; ptr = e.pointerId; try { el.setPointerCapture(ptr); } catch (_) { /* puntero sintético */ } move(e); });
  el.addEventListener('pointermove', e => { if (e.pointerId === ptr) move(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, up);
  pedals.push(() => { ptr = null; put(0); });
}
hold('gas', 'gas'); hold('brake', 'brake');
const LOCK = 3 * Math.PI;   // vuelta y media a cada lado, tres de tope a tope
const wheel = $('wheel'); let wp = null, wa = null, wang = 0, shown = 0, grip = 0;
function angOf(e) { const r = wheel.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return Math.hypot(x, y) < r.width * .1 ? null : Math.atan2(y, x); }   // cerca del eje el ángulo no es fiable
wheel.addEventListener('pointerdown', e => { e.preventDefault(); if (wp !== null) return; wp = e.pointerId; try { wheel.setPointerCapture(wp); } catch (_) { /* idem */ } wang = clamp(shown, -LOCK, LOCK); input.wheel = wang / LOCK; wa = angOf(e); });
wheel.addEventListener('pointermove', e => { if (e.pointerId !== wp) return; const a = angOf(e); if (a !== null && wa !== null) { let d = a - wa; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; wang = clamp(wang + d, -LOCK, LOCK); input.wheel = wang / LOCK; } wa = a; });
function turnWheel(dt) {
  if (wp !== null) { grip = .3; shown = wang; return; }
  // Al soltarlo espera un instante (para recolocar el dedo) y vuelve al centro según la velocidad
  if (wang && (grip -= dt) <= 0) { wang *= Math.exp(-dt * 4 * Math.min(1, Math.abs(bus.v) / 3)); if (Math.abs(wang) < .03) wang = 0; input.wheel = wang / LOCK; }
  shown = lerp(shown, wang || clamp(bus.steer / steerCap(), -1, 1) * LOCK, Math.min(1, dt * 12));
}
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) wheel.addEventListener(t, e => { if (e.pointerId === wp) wp = null; });
function release() { pedals.forEach(f => f()); input.handOn = false; input.hand = 0; $('hand').classList.remove('on'); input.keys = {}; wp = null; }
const tap = (id, f) => { $(id).addEventListener('pointerdown', e => { e.preventDefault(); f(); }); $(id).addEventListener('click', e => { if (e.detail === 0) f(); }); };
$('hand').addEventListener('pointerdown', e => { e.preventDefault(); input.handOn = true; $('hand').classList.add('on'); try { $('hand').setPointerCapture(e.pointerId); } catch (_) { /* puntero sintético */ } });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('hand').addEventListener(t, () => { input.handOn = false; $('hand').classList.remove('on'); });
tap('doors', toggleDoors); tap('horn', () => { horn(); for (const c of cars) if (Math.hypot(c.x - bus.x, c.z - bus.z) < 22 && c.turn) c.free = 2; });
const CAMS = ['Exterior', 'Primera persona', 'Aérea']; tap('cam', () => { run.cam = save.cam = (run.cam + 1) % 3; store(); camInit = false; setView(); say('Cámara: ' + CAMS[run.cam], false, 1); });
tap('gear', () => { if (Math.abs(bus.v) > (run.line.free ? 2 : .6)) return say('Párate para cambiar de marcha', true); run.rev = !run.rev; tone(400, .06, .08); });
$('pause').onclick = pause; tap('map', bigMap);
$('hud').addEventListener('touchstart', e => { if (!e.target.closest('#pause')) e.preventDefault(); }, { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.preventDefault());
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', e => { if (!$('mapa').hidden && (e.code === 'Escape' || e.code === 'KeyM')) return closeMap(); if (run.state !== 'drive') return; if (KEYS[e.code]) { input.keys[KEYS[e.code]] = true; e.preventDefault(); } if (e.code === 'Space' && run.line.free) { input.handOn = true; e.preventDefault(); return; } if (e.repeat) return; const b = { Space: 'doors', KeyC: 'cam', KeyR: 'gear', KeyH: 'horn' }[e.code]; if (b) { e.preventDefault(); $(b).dispatchEvent(new PointerEvent('pointerdown')); } if (e.code === 'KeyM') bigMap(); if (e.code === 'Escape' || e.code === 'KeyP') pause(); });
addEventListener('keyup', e => { if (KEYS[e.code]) input.keys[KEYS[e.code]] = false; if (e.code === 'Space') input.handOn = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('blur', release);

const MAP = Paisaje.map(); const mc = $('map').getContext('2d'), set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function drawHud() { if (run.line.free) freeHud(); else lineHud(); drawMap(); }
function freeHud() {
  const q = locate(bus.x, bus.z, bus.h), k = Math.round(Math.abs(bus.v) * 3.6); if (q && !run.node) { set('stopName', q.D.e.name || STREETS[q.D.e.way]); const z = Paisaje.ZONES[q.D.e.zone]; if (z && run.zone !== q.D.e.zone && q.d < 40) arrive(q.D.e.zone, z); }
  const tour = run.line.tour && !run.toured, togo = tour ? route.len - route.pts[run.idx].s : 0; set('stopDist', tour ? `Faltan ${togo > 950 ? num(togo / 1000) + ' km' : Math.round(togo / 10) * 10 + ' m'}` : eur(run.won) + ' ganados'); $('stopTime').className = ''; set('stopTime', tour ? mmss(run.t) : run.km.toFixed(1).replace('.', ',') + ' km · ' + reloj()); $('park').hidden = true;
  const tn = tour && route.turns.find(q => q.s > route.pts[run.idx].s - 4 && q.s - route.pts[run.idx].s < 160); $('turn').style.visibility = tn ? 'visible' : 'hidden'; if (tn) { $('turn').className = tn.dir; set('turnDist', Math.max(0, Math.round((tn.s - route.pts[run.idx].s) / 5) * 5) + ' m'); }
  $('racha').hidden = !(run.combo > 0); if (run.combo > 0) { set('rachaN', '×' + run.combo); $('rachaBar').style.width = clamp(run.comboT / 7 * 100, 0, 100) + '%'; }
  set('kmh', '' + k); $('speed').className = ''; $('light').className = run.light; set('gear', run.rev ? 'R' : 'D'); $('gear').className = run.rev ? 'rev' : '';
}
/* Cartel al entrar en una zona. La primera vez se cobra por descubrirla */
function arrive(id, z) {
  const first = run.zone !== ''; run.zone = id; $('zona').textContent = z.name; $('zona').classList.remove('on'); void $('zona').offsetWidth; $('zona').classList.add('on');
  if (first && !save.zones.includes(id)) { save.zones.push(id); store(); trick(`Zona descubierta: ${z.name}`, 5, {}); }
}
/* Mapa completo: se arrastra con un dedo, se amplía con dos y al tocar una zona se viaja a ella */
const big = { x: 0, z: 0, k: 1, min: 1, fingers: new Map(), moved: 0, tags: [] };
const BOUNDS = [-960, -880, 1340, 1370];
function bigMap() {
  if (run.state !== 'drive' || !run.line.free) return; run.state = 'pause'; release(); hush(); big.fingers.clear();
  big.min = Math.min(VW / (BOUNDS[2] - BOUNDS[0]), VH / (BOUNDS[3] - BOUNDS[1])); big.k = big.min; big.x = (BOUNDS[0] + BOUNDS[2]) / 2; big.z = (BOUNDS[1] + BOUNDS[3]) / 2; $('mapa').hidden = false; drawBig();
}
function closeMap() { $('mapa').hidden = true; if (run.state === 'pause') run.state = 'drive'; }
function drawBig() {
  const el = $('mapaC'), r = Math.min(devicePixelRatio || 1, 2), c = el.getContext('2d'), n = !!mood.night, Z = Paisaje.ZONES; if (el.width !== Math.round(VW * r) || el.height !== Math.round(VH * r)) { el.width = Math.round(VW * r); el.height = Math.round(VH * r); }
  big.k = clamp(big.k, big.min, big.min * 6); big.x = clamp(big.x, BOUNDS[0], BOUNDS[2]); big.z = clamp(big.z, BOUNDS[1], BOUNDS[3]); const k = big.k, px = x => VW / 2 + (x - big.x) * k, pz = z => VH / 2 + (z - big.z) * k;
  c.setTransform(k * r, 0, 0, k * r, (VW / 2 - big.x * k) * r, (VH / 2 - big.z * k) * r); MAP.land(c, n);
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = n ? '#22303f' : '#76868a'; c.lineWidth = Math.max(15, 6.5 / k); c.stroke(MAP.roads); c.strokeStyle = n ? '#8fa2b8' : '#fff'; c.lineWidth = Math.max(11, 4.2 / k); c.stroke(MAP.roads);
  c.setTransform(r, 0, 0, r, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 15px "Barlow Condensed","Arial Narrow",Arial'; big.tags = [];
  if (k > big.min * 2) { c.font = '600 13px "Barlow Condensed","Arial Narrow",Arial'; const seen = new Set(); c.lineWidth = 4; for (const e of Calles.edges) { const name = e.name || STREETS[e.way]; if (seen.has(name)) continue; const p = e.pts[e.pts.length >> 1], x = px(p.x), y = pz(p.z); if (x < 0 || y < 0 || x > VW || y > VH) continue; seen.add(name); c.strokeStyle = n ? '#12202c' : '#fff'; c.strokeText(name, x, y - 11); c.fillStyle = n ? '#dbe6ef' : '#33505a'; c.fillText(name, x, y - 11); } c.font = '700 15px "Barlow Condensed","Arial Narrow",Arial'; }
  for (const t of Paisaje.TRIPS) { const z = Z[t[0]], w = c.measureText(z.name).width + 24, x = px(z.at[0]), y = pz(z.at[1]); c.fillStyle = '#12303a'; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - 14, w, 28, 14) : c.rect(x - w / 2, y - 14, w, 28); c.fill(); c.fillStyle = '#fff'; c.fillText(z.name, x, y + 1); big.tags.push([t, x, y, w / 2 + 4, 23]); }
  c.translate(px(bus.x), pz(bus.z)); c.rotate(Math.PI - bus.h); c.beginPath(); c.moveTo(0, -15); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#d92b34'; c.fill();
}
function zoomBig(f, x = VW / 2, y = VH / 2) { const wx = big.x + (x - VW / 2) / big.k, wz = big.z + (y - VH / 2) / big.k; big.k = clamp(big.k * f, big.min, big.min * 6); big.x = wx - (x - VW / 2) / big.k; big.z = wz - (y - VH / 2) / big.k; drawBig(); }
const mapPoint = e => rot ? [e.clientY, VH - e.clientX] : [e.clientX, e.clientY];
$('mapaC').addEventListener('pointerdown', e => { e.preventDefault(); try { $('mapaC').setPointerCapture(e.pointerId); } catch (_) { /* puntero sintético */ } if (!big.fingers.size) big.moved = 0; big.fingers.set(e.pointerId, mapPoint(e)); if (big.fingers.size > 1) big.moved = 99; });
$('mapaC').addEventListener('pointermove', e => {
  const o = big.fingers.get(e.pointerId); if (!o) return; const p = mapPoint(e), other = [...big.fingers].find(([id]) => id !== e.pointerId), dx = p[0] - o[0], dy = p[1] - o[1]; big.moved += Math.hypot(dx, dy); if (big.moved < 8) return; big.fingers.set(e.pointerId, p);
  const n = big.fingers.size > 1 ? 2 : 1; big.x -= dx / big.k / n; big.z -= dy / big.k / n;
  if (other) { const q = other[1], a = Math.hypot(o[0] - q[0], o[1] - q[1]), b = Math.hypot(p[0] - q[0], p[1] - q[1]); if (a > 10) return zoomBig(b / a, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } drawBig();
});
$('mapaC').addEventListener('pointerup', e => { const p = big.fingers.get(e.pointerId); if (p && big.moved < 8) { const t = big.tags.find(([, x, y, w, h]) => Math.abs(p[0] - x) < w && Math.abs(p[1] - y) < h); if (t) { travel(between(t[0][1], t[0][2]), t[0][3]); closeMap(); } } big.fingers.delete(e.pointerId); });
$('mapaC').addEventListener('pointercancel', e => big.fingers.delete(e.pointerId));
$('mapaC').addEventListener('wheel', e => { e.preventDefault(); zoomBig(Math.exp(-e.deltaY * .002), ...mapPoint(e)); }, { passive: false });
$('mapaX').onclick = closeMap; $('mapaMas').onclick = () => zoomBig(1.5); $('mapaMenos').onclick = () => zoomBig(1 / 1.5);
function travel(D, s) {
  const p = pose(D, trimA(D) + s, BUS_LANE); Object.assign(bus, { x: p.x, z: p.z, h: p.h, v: 0, steer: 0, ...STILL, climb: 0 }); run.rev = false; run.node = run.D = null; bus.ax = null; run.lane = run.aid = run.road = run.fix = run.drift = 0; run.zone = ''; wang = shown = 0; input.wheel = 0; camInit = false; settle();
  spawnCars(); walkers.forEach(w => putWalker(w, 0)); gather(); hideFar();
}
function lineHud() {
  const s = route.stops[Math.min(run.stop, route.stops.length - 1)], at0 = route.pts[run.idx].s, d = dock(), left = s.due - run.t, here = s.state === 'open';
  set('stopName', s.name); set('stopDist', here ? 'Parada' : Math.max(0, Math.round((s.s - at0) / 5) * 5) + ' m'); set('stopTime', here ? 'suben viajeros' : left >= 0 ? 'quedan ' + mmss(left) : mmss(-left) + ' tarde'); $('stopTime').className = left < 0 && !here ? 'late' : '';
  // Al acercarse a la parada, distancia exacta al punto perfecto
  const near0 = !here && s.state === 'wait' && !run.doorsOpen && Math.abs(d.along) < 32 && Math.abs(d.lat) < 6 && Math.cos(bus.h - s.h) > .8, fit = near0 && d.ok, best = fit && Math.abs(d.along) < 1.6;
  if (near0) { $('stopTime').className = ''; set('stopDist', best ? 'Punto perfecto' : d.along < 0 ? `Faltan ${num(-d.along)} m` : `Te pasas ${num(d.along)} m`); set('stopTime', d.lat < -1.7 ? 'arrímate a la derecha' : Math.abs(bus.v) < .4 && fit ? 'abre puertas' : fit ? 'para aquí' : d.along > 0 ? 'marcha atrás' : 'frena'); }
  $('park').hidden = !near0; if (near0) { $('park').className = best ? 'best' : fit ? 'fit' : ''; $('parkDot').style.left = clamp(82 + d.along / 32 * 82, 2, 98) + '%'; }
  if (here && s.last) set('stopTime', 'bajan todos');
  $('turn').style.visibility = run.turn ? 'visible' : 'hidden'; if (run.turn) { $('turn').className = run.turn.dir; set('turnDist', Math.max(0, Math.round((run.turn.s - at0) / 5) * 5) + ' m'); }
  const k = Math.round(Math.abs(bus.v) * 3.6); set('kmh', '' + k); $('speed').className = k > run.limit + 2 ? 'over' : ''; $('light').className = run.light;
  set('pax', run.pax + '/' + bus.spec.cap); set('sat', '' + Math.round(run.sat)); set('cash', eur(run.fares + run.bonus - run.fines));
  const ready = !run.doorsOpen && d && d.ok && s.state === 'wait' && Math.abs(bus.v) < .4 || run.doorsOpen && s.done && !s.last;
  set('doors', run.doorsOpen ? 'Cerrar puertas' : 'Abrir puertas'); $('doors').className = ready ? 'ready' : run.doorsOpen ? 'open' : ''; set('gear', run.rev ? 'R' : 'D'); $('gear').className = run.rev ? 'rev' : '';
}
function drawMap() {
  const free = run.line.free;
  // Minimapa orientado al sentido de la marcha
  const c = mc, z = 1.05; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = mood.night ? '#33485a' : '#d9e2dc'; c.fillRect(0, 0, 224, 224); c.translate(112, 140); c.rotate(bus.h + Math.PI); c.scale(z, z); c.translate(-bus.x, -bus.z);
  c.strokeStyle = mood.night ? '#7488a0' : '#fff'; c.lineWidth = 15; MAP.land(c, !!mood.night); c.lineCap = 'round'; c.stroke(MAP.roads);
  c.strokeStyle = run.line.color; if (mood.night) c.strokeStyle = '#ffd02e'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath(); for (let q = run.idx; q < route.pts.length; q += 2) c.lineTo(route.pts[q].x, route.pts[q].z); c.stroke();
  if (free) for (const q of cars) { c.fillStyle = q.hit ? '#d92b34' : '#5d7380'; c.beginPath(); c.arc(q.x, q.z, 4, 0, 7); c.fill(); }
  route.stops.forEach((q, n) => { if (free || n < run.stop) return; c.beginPath(); c.arc(q.x, q.z, n === run.stop ? 11 : 7, 0, 7); c.fillStyle = n === run.stop ? '#ffd02e' : '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#12303a'; c.stroke(); });
  c.setTransform(1, 0, 0, 1, 112, 140); c.fillStyle = '#12303a'; c.beginPath(); c.moveTo(0, -17); c.lineTo(12, 13); c.lineTo(0, 6); c.lineTo(-12, 13); c.fill();
}
function drawChevrons() {
  const on = (!run.line.free || run.line.tour && !run.toured) && (run.state === 'drive' || run.state === 'pause'); chev.visible = on; if (!on || !route.pts[run.idx]) return;
  const st = route.stops[run.stop], end = st && st.state === 'wait' ? st.s - 6 : 1e9, s0 = Math.ceil((route.pts[run.idx].s + bus.spec.len / 2 + 3) / 6) * 6; let n = 0, k = run.idx;
  for (let q = 0; q < 12; q++) { const g = s0 + q * 6; if (g > end) break; while (k < route.pts.length - 2 && route.pts[k + 1].s < g) k++; const a = route.pts[k], b = route.pts[k + 1]; if (!b || g > route.len) break; const f = clamp((g - a.s) / (b.s - a.s), 0, 1); M1.compose(V1.set(lerp(a.x, b.x, f), height(lerp(a.x, b.x, f), lerp(a.z, b.z, f)) + .12, lerp(a.z, b.z, f)), Q1.setFromAxisAngle(UP, Math.atan2(b.x - a.x, b.z - a.z)), V2.set(1, 1, 1)); chev.setMatrixAt(n++, M1); }
  chev.count = n; chev.instanceMatrix.needsUpdate = true;
}

/* ---------- Cámara y bucle ---------- */
let camInit = false, camH = 0, camY = 0; const look = new THREE.Vector3();
function moveCam(dt) {
  const L = bus.spec.len, tall = VW < VH; let fov = tall ? 68 : 52;
  if (run.state === 'menu') {
    const a = bus.h + .62 + (calm ? 0 : Math.sin(clock * .12) * .3), D = (tall ? 18 : 15) + (bus.spec.tail ? 3 : 0);
    camera.position.set(bus.x + Math.sin(a) * D, 3.6, bus.z + Math.cos(a) * D); look.set(bus.x + Math.sin(bus.h) * 1.8, 2, bus.z + Math.cos(bus.h) * 1.8); camera.lookAt(look);
    const w = VW, h = VH; const mid = tall ? ($('menu').children[0].getBoundingClientRect().bottom + $('menu').children[1].getBoundingClientRect().top) / 2 : 0; tall ? camera.setViewOffset(w, h, 0, h / 2 - mid, w, h) : camera.setViewOffset(w, h, w * .22, 0, w, h);
  } else {
    if (camera.view && run.cam !== 1) camera.clearViewOffset();
    if (run.cam !== 1) fov += save.fov - 60;
    const fresh = !camInit; if (!camInit) { camH = bus.h; camInit = true; headLook = 0; }
    // La cabeza se gira hacia donde apunta el volante, hasta 30°. Deprisa, bastante menos
    headLook = lerp(headLook, save.look ? clamp(shown / LOCK, -1, 1) * .52 * (1 - .65 * clamp((Math.abs(bus.v) - 9) / 13, 0, 1)) : 0, Math.min(1, dt * 5));
    let dh = bus.h - camH; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); camH += dh * Math.min(1, dt * 3.4);
    const j = calm ? 0 : shake * .25, jy = (Math.random() - .5) * j;
    const v = Math.abs(bus.v), hum = calm ? 0 : Math.sin(clock * 31) * Math.sin(clock * 17.3) * (v * .0005 + (run.curb ? Math.min(.02, v * .004) : 0)), rush = calm ? 0 : clamp((v - 9) / 16, 0, 1) * 9;   // sensación de velocidad
    if (run.cam !== 1) fov += rush;
    if (run.cam === 1) {   // ojo del conductor, sentado a la izquierda
      const fx = Math.sin(bus.h), fz = Math.cos(bus.h), z = L / 2 - (bus.spec.nose || 0) - 1.25; fov = save.fov + rush;
      busG.updateMatrixWorld(); camera.position.set(.62, (bus.spec.eye || 2.14) + jy * .3 + bus.pitch * -z + bus.y + hum, z); busG.localToWorld(camera.position);
      camera.rotation.set(-Cabina.PITCH - bus.pitch * .6 + bus.up, bus.h + Math.PI - headLook, -bus.roll * .8 - bus.side, 'YXZ');
    }
    else if (run.cam === 2) { const fx = Math.sin(camH), fz = Math.cos(camH); camera.position.set(bus.x - fx * 9, bus.gy + (bus.spec.tail ? 48 : 40), bus.z - fz * 9); look.set(bus.x + fx * 7, bus.gy, bus.z + fz * 7); }
    else { const fx = Math.sin(camH), fz = Math.cos(camH); let D = L / 2 + (tall ? 9.5 : 8) + clamp(bus.v * .07, 0, 1.6) + (bus.spec.tail || 0), min = bus.spec.tail ? 17 : 5; while (D > min && inBlock(bus.x - fx * D, bus.z - fz * D, .6)) D -= .5; const cy = bus.gy - Math.sin(bus.up) * D * .75; camY = fresh ? cy : lerp(camY, cy, Math.min(1, dt * 7)); camera.position.set(bus.x - fx * D, Math.max(camY, height(bus.x - fx * D, bus.z - fz * D) - 1) + bus.spec.h + (tall ? 4.6 : 3.2) + jy, bus.z - fz * D); look.set(bus.x + fx * 9, bus.gy + Math.sin(bus.up) * 7 + (tall ? .4 : 1.2), bus.z + fz * 9); }
    if (run.cam !== 1) camera.lookAt(look);
  }
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  shake = Math.max(0, shake - dt); sky.position.copy(camera.position); clouds.position.set(camera.position.x, camera.position.y, camera.position.z);
  sun.target.position.set(bus.x, bus.gy, bus.z); sun.position.set(bus.x + mood.dir[0], bus.gy + mood.dir[1], bus.z + mood.dir[2]);
  if (rain.visible) { const p = rainGeo.attributes.position; for (let i = 0; i < p.count; i += 2) { let y = p.getY(i) - 24 * dt; if (y < 0) y += 20; p.setY(i, y); p.setY(i + 1, y + 1.05); } p.needsUpdate = true; rain.position.set(camera.position.x, bus.gy, camera.position.z); }
}
let ratio = Math.min(devicePixelRatio || 1, 2);
function resize() { layout(); const w = VW, h = VH; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); setView(); if (!$('mapa').hidden) drawBig(); }
/* Al girar el móvil o al esconderse las barras del navegador, iOS da el tamaño bueno un poco más tarde: se vuelve a medir */
let sized = ''; const refit = () => { const k = area().join() + devicePixelRatio; if (k !== sized) { sized = k; resize(); } };
const refitSoon = () => { refit(); for (const t of [120, 400, 1000]) setTimeout(refit, t); };
for (const t of ['resize', 'orientationchange', 'pageshow', 'fullscreenchange']) addEventListener(t, refitSoon);
if (window.visualViewport) visualViewport.addEventListener('resize', refitSoon); new ResizeObserver(refit).observe(document.documentElement);
/* Pantalla completa de verdad donde el navegador la permite; solo puede pedirse al tocar */
function goFull() {
  const d = document, e = d.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen; if (!touch.matches || !f || d.fullscreenElement || d.webkitFullscreenElement) return;
  try { const p = f.call(e, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (_) { /* no permitida: sigue en la página */ }
}
let mirrorTurn = 0, last = 0, frame = 0, slow = 0, lp = -1;
function tick(now) {
  requestAnimationFrame(tick);
  const raw = (now - last) / 1000, dt = clamp(raw, .001, .05); last = now; frame++;
  // Baja la resolución si el dispositivo no llega a 40 imágenes por segundo
  if (raw < .2) { slow = lerp(slow, raw, .03); if (frame > 150 && slow > .026 && ratio > 1) { ratio = Math.max(1, ratio - .35); frame = 0; resize(); } }
  if (run.state !== 'pause') { const n = dt > .02 ? 2 : 1; for (let k = 0; k < n; k++) step(dt / n); }
  if (run.state === 'drive') turnWheel(dt);
  render(run.state === 'pause' ? 0 : dt);
}
function render(dt) {
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').className = '';
  const p = Math.floor(clock * 5); if (p !== lp) { lp = p; paintLights(); }
  drawBus(dt); drawCars(); if (propsDirty) { propsDirty = false; Object.values(KIND).forEach(m => m.instanceMatrix.needsUpdate = true); }
  drawCrowd([...run.exiting, ...route.stops.filter(s => Math.hypot(s.x - bus.x, s.z - bus.z) < 160).flatMap(s => s.people), ...walkers]); drawChevrons(); moveCam(dt);
  if (run.state === 'drive') { wheel.firstElementChild.style.transform = `rotate(${shown * 57.3}deg)`; if (frame % 3 === 0) { drawHud(); guide(); } }
  const fp = run.cam === 1 && run.state !== 'menu';
  if (fp && dt && (slow < .024 || frame % 2)) {   // un espejo por fotograma; la mitad si el móvil va justo
    const m = Cabina.mirrors[mirrorTurn ^= 1]; Cabina.aimMirror(m, bus); tilt.visible = true; wheels.forEach(w => w.pivot.visible = true);
    const at0 = sky.position.clone(); sky.position.copy(m.cam.position); chev.visible = false; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(m.target); renderer.render(scene, m.cam); renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true; sky.position.copy(at0); drawChevrons();
  }
  if (frame % 10 === 0) hideFar(); Paisaje.move(dt);
  tilt.visible = !fp; wheels.forEach(w => w.pivot.visible = !fp);
  renderer.render(scene, camera);
  if (fp) {
    Cabina.update(dt, { angle: shown, look: headLook, rpm: bus.rpm, gear: bus.gear + 1, hand: input.hand > 0 && !!run.line.free, free: !!run.line.free, pitch: calm ? 0 : bus.pitch, roll: calm ? 0 : bus.roll, y: calm ? 0 : bus.y, kmh: Math.round(Math.abs(bus.v) * 3.6), pax: run.pax, door: run.doorsOpen, blink: run.blink, on: clock % .8 < .4, rev: run.rev, gas: Math.max(input.gas, input.keys.up ? 1 : 0), h: bus.h, sunDir: mood.dir, rain: mood.lluvia, clock, hora: reloj(), zona: (Paisaje.ZONES[run.zone] || {}).name || 'Última Parada', brk: run.brk || 0, km: run.km || 0, alt: bus.gy + 12, psi: bus.spec.tail ? wrap(bus.tr - bus.h) : 0, lat: bus.v * bus.yaw, bat: clamp(Math.round(100 - run.km * 1.4), 8, 100) });
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(Cabina.scene, Cabina.camera); renderer.autoClear = true;
  }
}
if (save.stars[0]) save.guide = true;   // quien ya ha completado una línea no necesita la guía
showroom(); renderMenu(); resize(); hideFar();
if (document.fonts) document.fonts.ready.then(() => { if (run.state === 'menu') showroom(); });
requestAnimationFrame(tick);
window.juego = { Cielo, tuned, vivirCielo, reloj, free3d: f => { drawBus(0); f(camera); renderer.render(scene, camera); }, BUSES, tourOf, buildBus, haul, showroom, settle, travel, bigMap, Paisaje, between, run, bus, input, route, cars, step, start, render, toggleDoors, dock, props, recenter, renderMenu, save, gain, info: renderer.info, view: () => ({ headLook, fov: camera.fov }), Calles, Cabina, LINES, FREE, lightState };   // útil para pruebas
}
