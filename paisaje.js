'use strict';
/* Paisaje de todo el mapa: costa, terreno, decorado de cada zona y plano. Usa las utilidades de game.js (Merge, solid…) */
const COAST = (() => {   // línea de costa de oeste a este: campo, playa del paseo marítimo y muelles
  const { between, pose } = Calles, l = []; for (const D of [between('H', 'I'), between('I', 'J')]) for (let s = 0; s <= D.len; s += 4) { const p = pose(D, s); l.push([p.x, p.z]); }
  l.sort((p, q) => p[0] - q[0]); const a = l[0], b = l[l.length - 1];
  return [[-1400, 720], [-420, 720], [-240, 690], [-90, 640], [40, a[1] + 40], ...l.filter((p, i) => !i || p[0] - 60 > 50 && p[0] > a[0]), [b[0] + 60, b[1] + 60], [b[0] + 150, b[1] + 95], [750, 690], [778, 800], [830, 838], [1240, 838], [1330, 790], [1700, 770]];
})();
function coastZ(x) { let k = 1; while (k < COAST.length - 1 && COAST[k][0] < x) k++; const a = COAST[k - 1], b = COAST[k], f = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0] || 1))); return a[1] + (b[1] - a[1]) * f; }
const ISLA = { x: 335, z: 1122, rx: 222, rz: 238 }, LAGO = { x: 575, z: -88, rx: 82, rz: 40 };
const inIsle = (x, z) => (1 - Math.hypot((x - ISLA.x) / ISLA.rx, (z - ISLA.z) / ISLA.rz)) * 225;
/* Metros tierra adentro desde la orilla (negativo en la arena y el mar) */
function shore(x, z) { const l = Math.hypot((x - LAGO.x) / LAGO.rx, (z - LAGO.z) / LAGO.rz); return Math.min(Math.max(coastZ(x) - z, inIsle(x, z)), (l - 1) * 45); }

const crearPaisaje = ({ Merge, scene, vmat, BALL, POLE, clamp, rnd, pick, canvasTex, FARS, frugal }) => {
  const { dirs, edges, pose, near, edge, land, height, between, pads } = Calles;
  const ZONES = {
    centro: { name: 'Centro', at: [300, 300] }, colinas: { name: 'Colinas del Mirador', at: [345, -430] }, financiero: { name: 'Distrito Financiero', at: [1030, 215] }, puerto: { name: 'Puerto', at: [1040, 700] },
    isla: { name: 'Isla de la Feria', at: [335, 1120] }, campo: { name: 'Tierra Seca', at: [-520, 130] }, sierra: { name: 'Sierra Norte', at: [1010, -420] }, puente: { name: 'Puentes de la Bahía' },
  };
  const TRIPS = [['centro', 'E', 'F', 12], ['financiero', 'T4', 'T5', 10], ['colinas', 'M2', 'M4', 200], ['sierra', 'M6', 'T3', 30], ['puerto', 'T8', 'P2', 30], ['isla', 'S1', 'S3', 20], ['campo', 'W2', 'W4', 60]];
  const NORIA = { x: 335, z: 1040 }, OBS = { x: 322, z: -598 }, LETRAS = { x: 335, z: -392 };
  const SITES = [[NORIA.x, NORIA.z, 42], [OBS.x, OBS.z, 34], ...[-80, -40, 0, 40, 80].flatMap(d => [[LETRAS.x + d, LETRAS.z, 36], [LETRAS.x + d, LETRAS.z + 45, 36]])];
  const spin = [];
  /* Altura visible del terreno: baja hacia el mar y un poco bajo las calles, para que no asome */
  function ground(x, z) {
    let y = land(x, z); const s = coastZ(x) - z, dock = x > 745, main = dock ? s + 1 : s + 52, isle = inIsle(x, z) + 26, d = Math.max(main, isle);
    if (d < 0) y = Math.max(-5, y + d * (dock && main > isle ? .8 : .1)); else if (x > -60 && d < 30 && !dock) y = Math.min(y, d * .01);
    const l = Math.hypot((x - LAGO.x) / LAGO.rx, (z - LAGO.z) / LAGO.rz); if (l < 1.05) y = Math.min(y, -2 + Math.max(0, l - .8) * 8);
    const q = edge(x, z); if (q && q.over < 14 && d > 0) y -= .22; return y;
  }
  const C = c => new THREE.Color(c), MIX = { grass: C('#93b06a'), dry: C('#cdae72'), red: C('#b98458'), hill: C('#9fa865'), rock: C('#998d7c'), pine: C('#6d8a55'), stone: C('#b9b5aa'), quay: C('#a5a39b'), sand: C('#f0d79c'), wet: C('#d9c48f'), snow: C('#e9ecec') };
  function tint(x, z, y, steep) {
    const f = (v, a, b) => clamp((v - a) / (b - a), 0, 1), c = MIX.grass.clone(), n = Math.sin(x * .071) * Math.cos(z * .063) * .5 + Math.sin(x * .19 + z * .13) * .25;
    c.lerp(MIX.dry, f(-x, 60, 260)); c.lerp(MIX.red, f(-x, 420, 900) * .7); if (z < 0) { c.lerp(MIX.hill, f(-z, 30, 200) * .8 * f(x, -400, -100)); c.lerp(MIX.pine, f(x, 560, 800) * f(-z, 60, 200) * .9); }
    if (x > 770 && z > 30) c.lerp(z > 560 ? MIX.quay : MIX.stone, f(x, 770, 800) * f(z, 30, 60)); c.lerp(MIX.rock, f(steep, .22, .5)); if (y > 78) c.lerp(MIX.snow, f(y, 78, 96));
    c.offsetHSL(0, 0, n * .035); const s = shore(x, z); if (s < -8 && x < 760 && Math.hypot(x - LAGO.x, z - LAGO.z) > 130) c.lerp(s < -48 ? MIX.wet : MIX.sand, f(-s, 8, 18)); return c;
  }
  function terrain() {
    const S = 16, N = 10, X0 = -1300, Z0 = -1180, NX = 19, NZ = 17, W = NX * N + 3, memo = new Float32Array(W * (NZ * N + 3)).fill(NaN);
    const at = (i, j) => { const k = (j + 1) * W + i + 1; if (memo[k] !== memo[k]) memo[k] = ground(X0 + i * S, Z0 + j * S); return memo[k]; };
    for (let a = 0; a < NX; a++) for (let b = 0; b < NZ; b++) {
      const P = [], K = [], I = [], M = []; let wet = 0; const x0 = X0 + a * S * N, z0 = Z0 + b * S * N;
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
        const x = x0 + i * S, z = z0 + j * S, gi = a * N + i, gj = b * N + j, y = at(gi, gj), nx = at(gi - 1, gj) - at(gi + 1, gj), nz = at(gi, gj - 1) - at(gi, gj + 1), l = Math.hypot(nx, 32, nz), c = tint(x, z, y, Math.hypot(nx, nz) / 32);
        P.push(x, y, z); M.push(nx / l, 32 / l, nz / l); K.push(c.r, c.g, c.b); if (y <= -4.9) wet++;
        if (i < N && j < N) { const v = i * (N + 1) + j; I.push(v, v + 1, v + N + 2, v, v + N + 2, v + N + 1); }
      }
      if (wet === (N + 1) ** 2) continue;
      const g = new THREE.BufferGeometry(), F = (q, k) => new THREE.Float32BufferAttribute(q, k); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(M, 3)); g.setAttribute('color', F(K, 3)); g.setIndex(I);
      frugal(g); const m = new THREE.Mesh(g, vmat); m.receiveShadow = true; scene.add(m);
    }
    const lago = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(LAGO.rx * .985, 1, LAGO.rz * .985), new THREE.MeshPhongMaterial({ color: '#3f9db5', shininess: 90, specular: '#88aabb' })); lago.position.set(LAGO.x, -.35, LAGO.z); scene.add(lago);
  }

  function build(T) {
    terrain(); const { solid, fits } = T;
    streets(T); rails(solid); bridges(solid); port(T); island(T); hills(T); country(T); flora(T);
  }
  /* Edificios que dan a la calle, según la zona */
  function streets({ solid, fac, shops, fits, place, building }) {
    const glassy = ['#a9c6d6', '#8fb0c4', '#c7d3d8', '#d8c8a8', '#9fb3b0', '#e4e0d6'], bright = ['#f4c95d', '#ef8f6b', '#7cc6b8', '#f6ead4', '#e58fa0', '#8fb8de'], shed = ['#8a97a0', '#b0603f', '#4f7f8f', '#c2a15a', '#6f8f6a'];
    function tower(X, Z, w, d, fl, ry) { place(X, Z, ry, w, d, () => {
      const h = 5 + fl * 3.2, col = pick(glassy), f = fac[rnd() < .75 ? 2 : 0], top = fl > 14 ? .62 + rnd() * .2 : 1, h1 = 5 + Math.round(fl * top) * 3.2;
      shops.walls(0, 0, w, d, .16, 5, '#ffffff', 40, 38); solid.box(0, 5, 0, w + .6, .5, d + .6, '#e9e4da'); f.walls(0, 0, w - .6, d - .6, 5.2, h1, col, 25.6, 25.6); solid.box(0, h1 + .3, 0, w - .2, .7, d - .2, '#d9d4c8');
      let k = w; if (top < 1) { k = w * .7; f.walls(0, 0, k, d * .7, h1 + .5, h, col, 25.6, 25.6); solid.box(0, h + .3, 0, k + .4, .7, d * .7 + .4, '#d9d4c8'); }
      if (fl > 20) { solid.add(POLE, '#8d979c', 0, h + 7, 0, 0, .22, 13, .22); solid.box(0, h + 13.6, 0, .7, .7, .7, '#ff3b30'); } else solid.box(k * .15, h + 1.6, 0, 4, 2.4, 4, '#c4c0b6');
    }); }
    function villa(X, Z, ry, k) { place(X, Z, ry, 18, 20, () => {
      const c = pick(['#fbf6ea', '#f3e3c8', '#f7f7f2', '#e9d3b8']), t = pick(['#b8674a', '#a5553c', '#7c7f82']);
      solid.box(1, 1.9, -2, 10, 3.8, 14, c); solid.box(2, 5.2, -4, 7.5, 3, 8, c); if (t === '#7c7f82') { solid.box(1, 3.95, -2, 11, .3, 15, '#e8e4da'); solid.box(2, 6.85, -4, 8.6, .3, 9, t); } else { solid.add(ROOF, t, 1, 4.7, 4, 0, 11.4, 1.8, 3.6); solid.add(HIP, t, 2, 7.6, -4, Math.PI / 4, 6.6, 2, 6.8); }
      solid.box(-4.05, 2, -1, .12, 2.2, 9, '#3f5a66'); solid.box(-1.8, 5.3, -4, .12, 1.7, 5.5, '#3f5a66'); solid.box(-4.1, 1.2, 4.2, .14, 2.3, 1.2, '#6d4a34');
      if (k) { solid.box(3, .12, 8, 8, .24, 4, '#efe9dc'); solid.box(3, .2, 8, 7, .2, 3, '#49b6d6'); }
    }); }
    function shedAt(X, Z, w, d, ry) { place(X, Z, ry, w, d, () => {
      const c = pick(shed), h = 7 + rnd() * 3; solid.box(0, h / 2, 0, w, h, d, c); for (let k = 0; k < 3; k++) { const s = d / 3; solid.add(ROOF, '#d5d8d6', 0, h + 1.1, (k - 1) * s, 0, w + .6, 2.2, s); }
      for (let z = -d / 2 + 5; z < d / 2 - 2; z += 8) solid.box(-w / 2 - .06, 2.4, z, .14, 4.6, 4.4, '#e6e2d6'); solid.box(-w / 2 - .05, h - .7, 0, .12, .7, d, '#f2efe6');
    }); }
    function house(X, Z, w, d, ry) { place(X, Z, ry, w, d, () => { const c = pick(bright), h = rnd() < .5 ? 4 : 7; shops.walls(0, 0, w, d, .16, 4, '#ffffff', 40, 30); if (h > 4) pick(fac).walls(0, 0, w, d, 4, 7.2, c, 25.6, 25.6); solid.box(0, h + .3, 0, w + .8, .5, d + .8, '#fff8ea'); if (rnd() < .5) solid.add(HIP, pick(['#d9694a', '#3f9c98', '#e0a63c']), 0, h + 1.7, 0, Math.PI / 4, w * .72, 2.4, d * .72); }); }
    const line = (E, sizes, w, gaps, make, skip = 0, step = 4) => { for (let s = 6; s < E.len - 6;) { let done = 0; if (rnd() >= skip) for (const d of sizes) { for (const gap of gaps) { const p = pose(E, s + d / 2, E.e.wall + gap + w / 2); if (s + d < E.len && fits(p.x, p.z, w, d, p.h)) { make(p, w, d); done = d; break; } } if (done) break; } s += done ? done + .4 : step; } };
    const tall = p => { const k = 1 - Math.hypot(p.x - 1030, p.z - 300) / 330; return Math.round(5 + Math.max(0, k) * 24 * (.45 + rnd() * .75) + rnd() * 5); };
    for (const E of dirs) {
      const z = E.e.zone;
      if (z === 'financiero') line(E, [26, 20, 14], 22, [.6, 2, 4], (p, w, d) => tower(p.x, p.z, w, d, d < 18 ? 4 + rnd() * 6 | 0 : tall(p), p.h), .06);
      else if (z === 'puerto') line(E, [40, 26], 26, [3, 7], (p, w, d) => shedAt(p.x, p.z, w, d, p.h), .3, 14);
      else if (z === 'isla') line(E, [15, 11], 11, [1, 3], (p, w, d) => house(p.x, p.z, w, d, p.h), .25, 7);
      else if (z === 'colinas') line(E, [22], 18, [2.5, 6], p => villa(p.x, p.z, p.h, rnd() < .7), .22, 13);
    }
    for (let x = 800; x < 1290; x += 32) for (let z = 80; z < 540; z += 32) { const X = x + rnd() * 6, Z = z + rnd() * 6, q = near(X, Z); if (rnd() < .5 && fits(X, Z, 24, 24, q ? q.h : 0)) tower(X, Z, 24, 24, tall({ x: X, z: Z }) + 3, q ? q.h : 0); }
  }
  /* Lo que marca el límite de cada zona: vallas, quitamiedos, muros y barandillas */
  function rails(solid) {
    const kind = { campo: 8, sierra: 5, colinas: 5, puerto: 8, puente: 4, isla: 6 };
    for (const E of dirs) {
      const z = E.e.zone, step = kind[z]; if (!step) continue; let a = null;
      for (let s = 0; s <= E.len; s += step) {
        const p = pose(E, s, E.e.wall + .5), q = edge(p.x, p.z), ok = q && q.over > .3, b = [p.x, p.z];
        if (ok && a && Math.hypot(a[0] - b[0], a[1] - b[1]) < step * 2.2) {
          if (z === 'campo') { solid.ribbon(a, b, .55, .7, '#8a6a48'); solid.ribbon(a, b, 1, 1.15, '#8a6a48'); solid.box(b[0], .6, b[1], .16, 1.3, .16, '#6f5438'); }
          else if (z === 'sierra') { solid.ribbon(a, b, .45, .8, '#c5cbcd'); solid.box(b[0], .4, b[1], .14, .9, .14, '#8d9699'); }
          else if (z === 'colinas') { solid.ribbon(a, b, -.6, .85, '#d9ccb4'); }
          else if (z === 'puerto') { solid.ribbon(a, b, 0, .5, '#d8b63c'); }
          else if (z === 'isla') { solid.ribbon(a, b, .75, .95, '#fff'); solid.box(b[0], .45, b[1], .16, 1, .16, '#fff'); }
          else { solid.ribbon(a, b, -1.7, .35, '#c3c0b7'); solid.ribbon(a, b, .9, 1.05, '#dfe3e3'); solid.box(b[0], .5, b[1], .14, 1.1, .14, '#dfe3e3'); }
        }
        a = ok ? b : null;
      }
    }
  }
  function bridges(solid) {
    for (const e of edges) if (e.zone === 'puente') {
      const D = e.f, hang = e.len < 450;
      solid.y0 = 0;   // vientre del tablero y pilares, en alturas absolutas
      for (let s = 40; s < e.len - 36; s += 40) { const p = pose(D, s), y = height(p.x, p.z); if (shore(p.x, p.z) > -30) continue; solid.box(p.x, (y - 6) / 2 - 1, p.z, 3, Math.max(1, y + 3), 3, '#b3afa5', p.h); solid.box(p.x, y - 2, p.z, 23, 1.4, 3.4, '#b3afa5', p.h); }
      for (let s = 10; s < e.len - 8; s += 5) { const p = pose(D, s), y = height(p.x, p.z), h = p.h; if (shore(p.x, p.z) < 0) solid.box(p.x, y - 1.2, p.z, 24.8, 1, 5.6, '#a8a59c', h); }
      if (hang) {   // puente colgante
        const at = [e.len * .3, e.len * .7], top = 48, col = '#c8452f';
        for (const s of at) { const p = pose(D, s); for (const o of [-12.9, 12.9]) { const q = pose(D, s, o); solid.box(q.x, top / 2 - 3, q.z, 1.8, top + 6, 2.4, col, p.h); } for (const y of [height(p.x, p.z) + 11, 32, top - 2]) solid.box(p.x, y, p.z, 26, 1.8, 1.8, col, p.h); }
        const cable = s => { const u = s / e.len; return u < .3 ? 2 + (top - 2) * (u / .3) ** 1.3 : u > .7 ? 2 + (top - 2) * ((1 - u) / .3) ** 1.3 : 18 + (top - 18) * ((u - .5) / .2) ** 2; };
        for (const o of [-12.9, 12.9]) { let a = null; for (let s = 6; s <= e.len - 6; s += 6) { const p = pose(D, s, o), y = Math.max(cable(s), height(p.x, p.z) + .8), b = [p.x, y, p.z]; if (a) { for (const f of [0, 1]) { const [m, n] = f ? [b, a] : [a, b]; solid.quad(m, n, [n[0], n[1] + .5, n[2]], [m[0], m[1] + .5, m[2]], [f ? 1 : -1, 0, 0], col); } } if (s % 12 === 0 && y > height(p.x, p.z) + 2) { const g = height(p.x, p.z) + .8; solid.box(p.x, (y + g) / 2, p.z, .12, y - g, .12, '#d9d9d4'); } a = b; } }
      }
      solid.y0 = null;
    }
  }
  function port({ solid, fits, place }) {
    const box = ['#c23b31', '#2f6f9f', '#e0a63c', '#3f8f6a', '#d9d6cc', '#7a4f86', '#d9702b'];
    for (let k = 0; k < 260; k++) { const X = 790 + rnd() * 480, Z = 570 + rnd() * 255, ry = rnd() < .7 ? 0 : Math.PI / 2; if (!fits(X, Z, 13, 15, ry)) continue; place(X, Z, ry, 12, 14, () => { for (const x of [-4, 0, 4]) for (let y = 0, n = 1 + rnd() * 3.4 | 0; y < n; y++) solid.box(x, 1.3 + y * 2.6, 0, 2.5, 2.55, 12.4, pick(box)); }); }
    for (const X of [900, 985, 1120, 1205]) {   // grúas del muelle
      const Z = 829, c = pick(['#e0a63c', '#c8452f', '#2f6f9f']); for (const x of [-7, 7]) for (const z of [-5, 5]) solid.box(X + x, 13, Z + z, 1.1, 26, 1.1, c); solid.box(X, 26, Z, 16, 1.8, 12, c); solid.box(X, 29, Z + 8, 3, 2.4, 62, c); solid.box(X, 33, Z - 2, 1.4, 10, 1.4, c); solid.box(X, 25, Z + 30, .3, 9, .3, '#444'); solid.box(X, 19.5, Z + 30, 3, 2.6, 6, pick(box)); solid.box(X, 27, Z - 12, 5, 4, 6, '#e9e4da');
    }
    const S = (x, y, z, w, h, d, c) => solid.box(x, y, z, w, h, d, c); solid.y0 = 0;   // carguero atracado
    S(1050, 2.4, 862, 150, 7, 24, '#2c3f55'); S(1050, -.2, 862, 150.4, 2.4, 24.4, '#a5392f'); S(1131, 3.4, 862, 14, 5, 14, '#2c3f55'); S(990, 13, 862, 16, 15, 20, '#f3f1ea'); S(990, 19, 862, 17, 2, 21, '#2f3f48'); S(984, 24, 862, 5, 8, 5, '#c8452f');
    for (let x = 1010; x < 1115; x += 13.4) for (let z = -8; z <= 8; z += 4) for (let y = 0, n = 1 + rnd() * 3.5 | 0; y < n; y++) S(x, 7.2 + y * 2.6, 862 + z, 12.4, 2.5, 3.6, pick(box)); solid.y0 = null;
  }
  function island({ solid }) {
    const { x: X, z: Z } = NORIA, wheel = new Merge(), R = 24;   // noria, que gira despacio
    for (let k = 0; k < 32; k++) { const a = k / 32 * 2 * Math.PI, l = 2 * Math.PI * R / 32 + .2; for (const z of [-1.6, 1.6]) { const g = new THREE.BoxGeometry(l, .45, .3).translate(0, R, 0).rotateZ(a); wheel.add(g, k % 2 ? '#f6f3ea' : '#e5533d', 0, 0, z); } }
    for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * Math.PI; wheel.add(new THREE.BoxGeometry(.18, R, .18).translate(0, R / 2, 0).rotateZ(a), '#f6f3ea'); wheel.box(-Math.sin(a) * R, Math.cos(a) * R, 0, 2.2, 2.4, 2.6, ['#f4c95d', '#3f9c98', '#e58fa0', '#2f6f9f'][k % 4]); }
    const m = wheel.mesh(vmat, true); m.position.set(X, 28.5, Z); scene.add(m); spin.push([m, 'z', .09]);
    for (const z of [-3.4, 3.4]) for (const s of [-1, 1]) solid.add(new THREE.BoxGeometry(.9, 31, .9).translate(0, 0, 0).rotateZ(s * .36), '#e9e4da', X + s * 5.4, 14.3, Z + z); solid.box(X, 28.5, Z, 1.6, 1.6, 8, '#e5533d'); solid.box(X, .3, Z, 18, .6, 12, '#cfc7b6');
    for (let k = 0; k < 9; k++) { const a = k * .7 + .3, x = X + Math.cos(a) * 34, z = Z + Math.sin(a) * 34; if (edge(x, z).over < 5) continue; const c = ['#d92b34', '#ffd02e', '#2a86b8', '#3f9c98'][k % 4]; solid.add(new THREE.CylinderGeometry(3.2, 3.2, 2.8, 8), '#fff8ea', x, 1.4, z); solid.add(new THREE.ConeGeometry(4.1, 3, 8), c, x, 4.3, z); }
    // Veleros en la bahía
    solid.y0 = 0; for (const [x, z] of [[205, 760], [450, 800], [560, 700], [120, 830], [650, 860], [720, 1010], [-40, 980], [470, 720]]) { solid.box(x, .4, z, 2.2, 1.2, 8, '#fbf8f0', x); solid.add(POLE, '#ddd', x, 6, z, 0, .1, 11, .1); solid.add(new THREE.ConeGeometry(3, 9, 3).scale(1, 1, .06), pick(['#fff', '#ffd9bd', '#ef8f6b']), x, 6.4, z, x); } solid.y0 = null;
  }
  function hills({ solid, place }) {
    place(OBS.x, OBS.z, .35, 34, 26, () => {   // observatorio en la cima
      solid.box(0, 2.6, 0, 34, 5.2, 14, '#f3ead6'); solid.box(0, 5.5, 0, 35, .6, 15, '#d8c9a8'); for (const [x, r, h] of [[0, 8, 9], [-15, 4.4, 7], [15, 4.4, 7]]) { solid.add(new THREE.CylinderGeometry(r, r, h, 20), '#f3ead6', x, h / 2, 0); solid.add(new THREE.SphereGeometry(r * .98, 20, 8, 0, 6.3, 0, Math.PI / 2), '#5f8f86', x, h, 0); } solid.box(0, 14, -5, 1.6, 6, 7, '#4b746c');
      for (let x = -15; x <= 15; x += 5) solid.box(x, 2.8, 7.06, 1.4, 3.2, .2, '#4a5f68');
    });
    const word = 'ÚLTIMA PARADA', t = canvasTex(1024, 256, g => { g.clearRect(0, 0, 1024, 256); g.fillStyle = '#fff'; g.font = '800 138px Arial'; g.textAlign = 'center'; for (let k = 0; k < word.length; k++) g.fillText(word[k], (k % 7 + .5) * 146, (k / 7 | 0) * 128 + 125, 132); }, false);
    const M = new Merge(); M.y0 = 0; for (let k = 0; k < word.length; k++) { if (word[k] === ' ') continue; const x = LETRAS.x + (k - 6) * 15, z = LETRAS.z + Math.sin(k * 1.9) * 1.6, y = height(x, z) - .4, u = k % 7 * 146 / 1024, v = 1 - (k / 7 | 0) * .5; M.quad([x - 8, y + 2, z], [x + 8, y + 2, z], [x + 8, y + 20, z], [x - 8, y + 20, z], [0, .3, .95], '#ffffff', [u + .002, v - .497, u + .14, v - .01]); for (const o of [-4, 4]) solid.box(x + o, 6, z - 1.2, .35, 13, .35, '#8a7d68'); }
    scene.add(M.mesh(new THREE.MeshBasicMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, fog: false }), false, false));
    for (const [x, z] of [[470, -575], [860, -480]]) { solid.box(x, 17, z, .9, 36, .9, '#d2503f'); for (const y of [8, 18, 28]) solid.box(x, y, z, 5 - y * .12, .4, 5 - y * .12, '#f3f1ea'); solid.box(x, 35.5, z, 1, 1, 1, '#ff3b30'); }   // antenas
    const p = pose(between('M3', 'T1'), 330, 21); solid.box(p.x, 1, p.z, 3, 2, 14, '#c9c4b8', p.h);
  }
  function country({ solid, fits, place }) {
    const P = pads[0], c = Math.cos(P.h), s = Math.sin(P.h), at = (f, o) => [P.x + s * f - c * o, P.z + c * f + s * o], M = new Merge(true);   // pista del aeródromo
    const mat = (f0, f1, o0, o1, y, col) => M.four(at(f0, o0), at(f1, o0), at(f1, o1), at(f0, o1), y, col), H = P.l / 2;
    for (let f = -H; f < H; f += 10) mat(f, f + 10, -13, 13, .05, '#6b7276'); for (let f = -H + 34; f < H - 34; f += 14) mat(f, f + 8, -.35, .35, .09, '#f1efe8'); for (const e of [-1, 1]) for (let o = -10; o <= 10; o += 3.4) mat(Math.min(e * (H - 6), e * (H - 24)), Math.max(e * (H - 6), e * (H - 24)), o - .8, o + .8, .09, '#f1efe8'); for (const o of [-12.4, 12]) mat(-H, H, o, o + .4, .09, '#f1efe8');
    scene.add(M.mesh(vmat));
    const E = between('W2', 'W4');
    for (let k = -2; k <= 2; k++) { const p = pose(E, E.len / 2 + k * 32, 122); if (k === 2) { if (fits(p.x, p.z, 9, 9, p.h)) place(p.x, p.z, p.h, 8, 8, () => { solid.box(0, 9, 0, 5, 18, 5, '#f3f1ea'); solid.box(0, 19.6, 0, 8.4, 3.2, 8.4, '#35505c'); solid.box(0, 21.5, 0, 9.4, .6, 9.4, '#d92b34'); solid.add(POLE, '#ddd', 0, 25, 0, 0, .12, 7, .12); }); continue; }
      if (fits(p.x, p.z, 24, 26, p.h)) place(p.x, p.z, p.h, 24, 26, () => { solid.box(0, 3.6, 0, 24, 7.2, 26, ['#9fb3b8', '#c2a15a', '#b0603f', '#8a97a0'][k + 2]); solid.add(new THREE.CylinderGeometry(13, 13, 24, 18, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2).scale(1, .42, 1), '#dfe3e3', 0, 7.2, 0); solid.box(-12.06, 3, 0, .16, 5.8, 17, '#39474d'); }); }
    for (let k = -3; k <= 2; k++) { const p = pose(E, E.len / 2 + k * 24 + 6, 92); place(p.x, p.z, p.h + .3, 1, 1, () => { const q = pick(['#d92b34', '#1b78c2', '#f2a51d', '#1c8a5c']); solid.box(0, 1.5, 0, 1.3, 1.5, 7.4, '#fbf8f0'); solid.box(0, 1.5, 3.9, 1, 1.1, .8, q); solid.box(0, 2.4, .9, 11.5, .22, 1.7, q); solid.box(0, 1.7, -3.4, 3.8, .16, 1, q); solid.box(0, 2.5, -3.5, .16, 1.8, 1.1, q); solid.box(0, 1.5, 4.4, 2.4, .2, .1, '#222'); solid.box(0, .4, .8, 2.2, .8, .3, '#333'); }); }
    // Granjas, molinos y torres de roca del cañón
    let farms = 0; for (const D of dirs) if (D.e.zone === 'campo' && D.e.wall < 60) for (let q = 60; q < D.len - 50; q += 130) { const p = pose(D, q + rnd() * 30, D.e.wall + 22 + rnd() * 14); if (rnd() < .75 && p.x > -720 && fits(p.x, p.z, 15, 22, p.h)) { farms++; place(p.x, p.z, p.h, 14, 20, () => { const col = pick(['#b0463a', '#e9dcc0', '#8f6b4a']); solid.box(0, 2.6, 0, 11, 5.2, 18, col); solid.add(ROOF, '#6d6259', 0, 7, 0, Math.PI / 2, 19, 3.8, 12.4); solid.box(-5.56, 1.9, 0, .14, 3.6, 4.4, '#f6f1e4'); solid.add(new THREE.CylinderGeometry(2, 2, 9, 12), '#c9ced0', 1, 4.5, 12.4); solid.add(BALL, '#aeb5b8', 1, 9, 12.4, 0, 2); }); } }
    const A = between('W3', 'W5'); for (let k = 0; k < 7; k++) { const p = pose(A, 40 + k * 48, (k % 2 ? 1 : -1) * 66), y = height(p.x, p.z); if (edge(p.x, p.z).over < 10) continue; solid.add(new THREE.CylinderGeometry(.7, 1.5, 38, 10), '#f3f3ef', p.x, 19, p.z); solid.box(p.x, 38.6, p.z + 1, 2, 2, 5, '#f3f3ef'); const R = new Merge(); for (let b = 0; b < 3; b++) R.add(new THREE.BoxGeometry(1.1, 17, .3).translate(0, 8.5, 0).rotateZ(b * 2.094), '#f7f7f4'); R.add(BALL, '#f3f3ef', 0, 0, 0, 0, 1.2); const m = R.mesh(vmat, true); m.position.set(p.x, y + 38.6, p.z + 3.8); m.rotation.z = k; scene.add(m); spin.push([m, 'z', .8 + k * .04]); }
    const rock = ['#b8754c', '#a9683f', '#c58a5c', '#9b5d3b'];
    for (let k = 0; k < 420; k++) { const x = -960 + rnd() * 640, z = -260 + rnd() * 560, q = edge(x, z), big = 7 + rnd() * 12; if (!q || q.over < big + 2 || q.over > 90 || x > -380 && z > -120) continue; const h = 14 + rnd() * 34; if (!fits(x, z, big * 1.6, big * 1.6, 0)) continue; solid.add(new THREE.CylinderGeometry(big * .72, big, h, 7), pick(rock), x, h / 2 - 2, z, rnd() * 6, 1, 1, .8 + rnd() * .5); solid.add(new THREE.CylinderGeometry(big * .8, big * .74, h * .14, 7), pick(rock), x, h - 1, z, rnd() * 6); }
  }
  /* Vegetación repetida: una sola malla por especie y cuadrante */
  function flora({ about, parks }) {
    const make = f => { const m = new Merge(); f(m); return m.mesh(vmat).geometry; }, ICO = new THREE.IcosahedronGeometry(1, 0), P5 = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true);
    const KINDS = {
      pino: make(m => { m.add(P5, '#6b4d38', 0, 1, 0, 0, .22, 2.4, .22); [[1.9, 3.4, 3], [1.5, 3, 4.8], [1, 2.6, 6.6]].forEach(([r, h, y], k) => m.add(new THREE.ConeGeometry(r, h, 6, 1, true), ['#3c6b45', '#467a4c', '#528a54'][k], 0, y, 0, k)); }),
      arbol: make(m => { m.add(P5, '#6b4d38', 0, 1.4, 0, 0, .2, 3, .2); m.add(ICO, '#5d9549', 0, 4, 0, .4, 2, 2.1, 2); m.add(ICO, '#74a84c', 1, 3.3, .6, 1, 1.3); }),
      cactus: make(m => { m.add(new THREE.CylinderGeometry(.34, .38, 4.2, 7), '#5f8f4e', 0, 2, 0); for (const [x, y] of [[-.9, 2], [.9, 2.6]]) { m.box(x / 2, y, 0, .9, .36, .36, '#5f8f4e'); m.add(new THREE.CylinderGeometry(.22, .24, 1.6, 6), '#6b9c57', x, y + .7, 0); } }),
      mata: make(m => { m.add(ICO, '#9aa35c', 0, .4, 0, 0, 1, .7, 1); m.add(ICO, '#a89a56', .8, .3, .3, 1, .6, .5, .6); }),
      roca: make(m => { m.add(ICO, '#a48a6c', 0, .5, 0, 0, 1.5, 1.1, 1.2); m.add(ICO, '#947b60', 1.3, .3, .5, 1, .8, .7, .8); }),
      palmera: make(m => { m.add(P5, '#94755a', 0, 3.6, 0, 0, .2, 7.2, .2); for (let k = 0; k < 7; k++) m.add(new THREE.ConeGeometry(.42, 3.4, 4).translate(0, 1.7, 0).rotateX(1.85), k % 2 ? '#4c8b46' : '#639c45', 0, 7.1, 0, k * .9); }),
    };
    const S = 160, bags = new Map(), put = (kind, x, z, s) => { const k = kind + Math.floor(x / S) + ',' + Math.floor(z / S); if (!bags.has(k)) bags.set(k, { kind, l: [] }); bags.get(k).l.push([x, z, s]); };
    for (let k = 0; k < 15000; k++) {
      const x = -1100 + rnd() * 2560, z = -1000 + rnd() * 2330; if (x > -115 && x < 795 && z > -20 && z < 640 || x > 770 && z > 40) { if (!(z > 860)) continue; }
      const sh = shore(x, z); if (sh < 4) continue; const q = edge(x, z), over = q ? q.over : 99, inner = q && q.over < 0; if (Math.abs(over) < 1.6 || inner && (q.e.wall < 40 || near(x, z).d < 11)) continue; if (over > 60 && rnd() < .6) continue;
      if (parks.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2]) || about(x, z).some(o => Math.hypot(o.x - x, o.z - z) < 13)) continue;
      const west = x < -100 && z > -260, r = rnd(), y = height(x, z); if (y > 80) continue;
      const kind = z > 860 ? 'palmera' : west ? inner ? 'mata' : r < .3 ? 'cactus' : r < .72 ? 'mata' : 'roca' : x > 640 || z < -560 || x < -80 ? r < .9 ? 'pino' : 'roca' : r < .45 ? 'arbol' : r < .8 ? 'pino' : 'mata';
      if (west && rnd() < .45 || inner && rnd() < .5) continue; put(kind, x, z, (.8 + rnd() * .7) * (inner ? .5 : 1));
    }
    const Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4();
    for (const { kind, l } of bags.values()) { const m = new THREE.InstancedMesh(KINDS[kind], vmat, l.length); let cx = 0, cz = 0; l.forEach(([x, z, s], i) => { cx += x / l.length; cz += z / l.length; m.setMatrixAt(i, M.compose(V.set(x, height(x, z) - .2, z), Q.setFromAxisAngle(U, x * 7), W.set(s, s, s))); }); m.castShadow = kind !== 'mata'; m.receiveShadow = false; m.computeBoundingSphere(); scene.add(m); FARS.push([m, cx, cz, kind === 'mata' ? 230 : 430]); }
  }
  /* Techo a dos aguas y a cuatro, de tamaño unidad y centrados */
  const tent = () => { const s = new THREE.Shape(); s.moveTo(-.5, -.5); s.lineTo(.5, -.5); s.lineTo(0, .5); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5).rotateY(Math.PI / 2); };
  const ROOF = tent(), HIP = new THREE.ConeGeometry(1, 1, 4);

  /* Plano: tierra, mar, lago y calles */
  function map() {
    const roads = new Path2D(), main = new Path2D(), isle = new Path2D(), lake = new Path2D(), town = new Path2D(), dry = new Path2D();
    for (const e of edges) e.pts.forEach((p, i) => i ? roads.lineTo(p.x, p.z) : roads.moveTo(p.x, p.z));
    main.moveTo(-6000, -5000); main.lineTo(-6000, 760); COAST.forEach(([x, z]) => main.lineTo(x, z + (x < 745 ? 40 : 2))); main.lineTo(6000, 772); main.lineTo(6000, -5000); main.closePath();
    isle.ellipse(ISLA.x, ISLA.z, ISLA.rx + 14, ISLA.rz + 14, 0, 0, 7); lake.ellipse(LAGO.x, LAGO.z, LAGO.rx, LAGO.rz, 0, 0, 7); town.rect(780, 45, 510, 515); dry.moveTo(-6000, 700); dry.lineTo(-420, 700); dry.lineTo(-150, 600); dry.lineTo(-110, 200); dry.lineTo(-240, -170); dry.lineTo(-520, -330); dry.lineTo(-6000, -330); dry.closePath();
    const F = (c, p, a, b, n) => { c.fillStyle = n ? b : a; c.fill(p); };
    return { roads, land(c, n) { c.fillStyle = n ? '#1d3f5e' : '#5cb8d6'; c.fillRect(-6000, -5000, 12000, 11000); F(c, main, '#c3d6a8', '#2f4a45', n); F(c, dry, '#e3cf9f', '#4d4a42', n); F(c, isle, '#efdfae', '#4a4f4b', n); F(c, town, '#d3d5d2', '#3a4552', n); F(c, lake, '#5cb8d6', '#1d3f5e', n); } };
  }
  const move = dt => { for (const [m, k, v] of spin) m.rotation[k] += v * dt; };
  return { ZONES, TRIPS, SITES, build, map, move, ground };
};
