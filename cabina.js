'use strict';
/* Puesto de conducción en primera persona. Tiene su propia escena, con el ojo del conductor en el origen:
   x a la derecha, y arriba, -z hacia delante. Se dibuja encima de la ciudad. */
const Cabina = (() => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 2, .05, 20);
  const PITCH = .245, R = .212, CENTER = new THREE.Vector3(0, -.325, -.62), LEAN = .7;
  camera.rotation.set(-PITCH, 0, 0, 'YXZ');
  const hemi = new THREE.HemisphereLight('#fff', '#665', 1.4), sun = new THREE.DirectionalLight('#fff', 2);
  scene.add(hemi, sun, sun.target);
  const mat = (color, o = {}) => new THREE.MeshPhongMaterial({ color, shininess: 18, specular: '#222', ...o });
  const M = { dash: mat('#30393e'), dark: mat('#1b2124'), trim: mat('#4b575d'), wall: mat('#cfd3cf'), rim: mat('#15191b', { shininess: 60, specular: '#666' }), skin: mat('#d9a077'), nail: mat('#edc3a4'), shirt: mat('#2f5f8f'), cuff: mat('#e9eef0'), red: mat('#d92b34'), sun: mat('#ffd02e'), steel: mat('#aab3b6', { shininess: 80, specular: '#fff' }) };
  const mesh = (g, m, x = 0, y = 0, z = 0, p = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
  const cube = new THREE.BoxGeometry(1, 1, 1), box = (m, x, y, z, w, h, d, p = scene, rx = 0, rz = 0) => { const o = mesh(cube, m, x, y, z, p); o.scale.set(w, h, d); o.rotation.set(rx, 0, rz); return o; };

  const rotor = new THREE.Group(), TUBE = .0155;
  /* Cada autobús tiene su puesto: colores, volante, cuadro, segunda pantalla y detalles propios */
  const BASE = { dash: '#30393e', dark: '#1b2124', trim: '#4b575d', wall: '#cfd3cf', rim: '#15191b', shirt: '#2f5f8f', right: 1.87, look: 'agujas', aro: 'normal' };
  const CABS = {
    urbano: {}, mini: { dash: '#4a4038', trim: '#c9632a', wall: '#e8dccb', shirt: '#3f7a5a', right: 1.56, look: 'claro', aro: 'deportivo' },
    doble: { dash: '#2a3350', trim: '#7d2430', wall: '#e5d9bd', shirt: '#7d2430', look: 'dorado' },
    rural: { dash: '#7a4c2a', dark: '#3a2a20', trim: '#d8cba8', wall: '#8fae98', rim: '#efe6cf', shirt: '#a5482f', look: 'clasico', aro: 'fino' },
    autocar: { dash: '#3a2f2c', trim: '#2a2422', wall: '#b9a78e', rim: '#2b1d18', shirt: '#26324a', right: 2.02, look: 'sport', aro: 'cuero' },
    electrico: { dash: '#e3e8e8', trim: '#f4f6f6', wall: '#eef1f0', shirt: '#1f7f74', look: 'digital', aro: 'plano' },
    articulado: { dash: '#3b4046', trim: '#e2622b', wall: '#d5d8da', shirt: '#454f8a', look: 'agujas' },
  };
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 224; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const gMat = new THREE.MeshBasicMaterial({ map: tex });
  const cv2 = document.createElement('canvas'); cv2.width = 320; cv2.height = 200; const g2 = cv2.getContext('2d'), tex2 = new THREE.CanvasTexture(cv2); tex2.colorSpace = THREE.SRGBColorSpace; const sMat = new THREE.MeshBasicMaterial({ map: tex2 });
  const cab = new THREE.Group(); scene.add(cab); const lit = {}, glowMat = c => lit[c] = lit[c] || new THREE.MeshBasicMaterial({ color: c }), cols = {}, tint = c => cols[c] = cols[c] || mat(c), paintM = mat('#fff', { shininess: 70, specular: '#777' });
  let C = BASE, seen = '', seen2 = '', moving = [], cur = '', topK = 100;
  const FONT = '"Barlow Condensed",Arial';
  function vestir(spec, paint) {
    C = { ...BASE, ...CABS[spec.id] }; seen = seen2 = ''; moving = []; topK = (spec.top || 25) * 3.6 > 104 ? 140 : 120; paintM.color.set(paint); if (cur === spec.id) return; cur = spec.id;
    for (const G of [cab, rotor]) { G.traverse(o => { if (o.geometry && o.geometry !== cube) o.geometry.dispose(); }); G.clear(); }
    for (const k of ['dash', 'dark', 'trim', 'wall', 'rim', 'shirt']) M[k].color.set(C[k]);
    const id = spec.id, X = C.right, mid = (X - .63) / 2, W = X + .63, b = (m, x, y, z, w, h, d, rx, rz) => box(m, x, y, z, w, h, d, cab, rx, rz), add = (geo, m, x, y, z) => mesh(geo, m, x, y, z, cab), cyl = (r, h, n = 14) => new THREE.CylinderGeometry(r, r, h, n);
    // Salpicadero, marco del parabrisas y laterales
    b(M.dash, mid, -.56, -1.05, W, .28, .5); b(id === 'rural' ? M.trim : M.dash, mid, -.435, -1.12, W, .05, .42, .14); b(M.dark, mid, -.41, -1.26, W, .03, .06); b(M.dash, mid, -.95, -.92, W, .6, .4);
    const pw = id === 'rural' ? .15 : id === 'autocar' || id === 'electrico' ? .075 : .11; b(M.trim, -.63, .1, -1.28, pw, 1.5, .1, 0, -.03); b(M.trim, X, .1, -1.28, pw, 1.5, .1, 0, .03);
    const low = id === 'doble' ? .09 : id === 'rural' ? .06 : 0; b(M.trim, mid, .66 - low, -1.24, W + .1, .24, .16); b(M.dark, .1, .5 - low, -1.16, .95, .16, .02, .25);
    b(M.wall, -.68, -.72, -.4, .06, .7, 1.8); b(M.dark, -.66, -.355, -.4, .08, .04, 1.8); b(M.trim, -.68, .2, -.36, .06, 1.2, .07);
    b(M.wall, X + .05, -.85, -.4, .06, .7, 1.8); b(M.trim, X + .05, .1, -.66, .06, 1.6, .06); b(M.trim, X + .05, .1, .1, .06, 1.6, .06); b(M.wall, mid, .82 - low, -.35, W + .2, .06, 2);
    // Cuadro de instrumentos y botonera
    b(M.dark, 0, -.36, -.98, .5, .23, .1, -.32); add(new THREE.PlaneGeometry(.47, .205), gMat, 0, -.343, -.93).rotation.x = -.32; if (id !== 'electrico') b(M.dark, 0, -.236, -.965, .52, .02, .16, .1);
    if (id !== 'rural') { b(M.dark, -.42, -.44, -.86, .2, .03, .2, .3); (id === 'electrico' ? ['#38e08a', '#4aa3e0', '#e9eef0'] : ['#d92b34', '#ffd02e', '#37d67a', '#e9eef0', '#4aa3e0', '#e9eef0']).forEach((c, k) => b(cols['b' + c] = cols['b' + c] || mat(c, { emissive: c, emissiveIntensity: .25 }), -.475 + (k % 3) * .055, -.418 - (k > 2 ? -.016 : 0), -.83 - (k > 2 ? .06 : 0), .032, .018, .032, .3)); }
    const barra = x => add(cyl(.02, 2, 8), M.sun, x, -.1, -.86), caja = () => { b(M.dark, .78, -.42, -.86, .24, .2, .16, -.35); b(glowMat('#8fd9c8'), .78, -.385, -.782, .18, .1, .01, -.35); b(M.sun, 1.2, -.5, -.72, .13, .24, .1); b(glowMat('#37d67a'), 1.2, -.42, -.667, .07, .03, .01); };
    const pantalla = (x, y, z, w, ry = -.25, rx = -.2) => { const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.set(rx, ry, 0, 'YXZ'); cab.add(G); box(M.dark, 0, 0, -.012, w + .03, w * .625 + .03, .02, G); mesh(new THREE.PlaneGeometry(w, w * .625), sMat, 0, 0, .001, G); };
    if (id === 'urbano') { caja(); barra(1.5); }
    if (id === 'articulado') { caja(); barra(1.5); pantalla(.43, -.3, -1.0, .27, -.35); b(M.trim, mid, -.585, -.795, W, .035, .01); }
    if (id === 'doble') {   // monitor de la planta alta, escalera y latón
      pantalla(.45, -.29, -1.0, .29, -.35); caja(); const laton = tint('#c9a14a'); b(laton, mid, -.45, -.795, W, .018, .01); b(laton, mid, -.68, -.715, W, .018, .01);
      for (let k = 0; k < 5; k++) b(M.trim, X - .16, -.7 + k * .27, -.5 + k * .1, .34, .04, .2); const r = add(cyl(.018, 1.6, 8), laton, X - .36, .05, -.32); r.rotation.x = .36;
    }
    if (id === 'mini') {   // compacto y personal: móvil con el mapa, planta y perrito que asiente
      pantalla(.36, -.27, -.98, .2, -.3); b(M.trim, mid, -.5, -.797, W, .04, .01); barra(1.3);
      add(new THREE.CylinderGeometry(.045, .034, .07, 12), tint('#d9702b'), .98, -.365, -1.08); for (let k = 0; k < 6; k++) { const h = add(new THREE.SphereGeometry(.03, 8, 6), tint('#4f9a54'), .98 + Math.cos(k * 1.05) * .035, -.3 + (k % 2) * .025, -1.08 + Math.sin(k * 1.05) * .035); h.scale.set(.6, 1.5, .6); }
      const pelo = tint('#b98149'), cu = add(new THREE.SphereGeometry(.045, 12, 8), pelo, .68, -.37, -1.08); cu.scale.set(1, .8, 1.3); const H = new THREE.Group(); H.position.set(.68, -.335, -1.03); cab.add(H); mesh(new THREE.SphereGeometry(.033, 12, 8), pelo, 0, .025, .01, H); mesh(new THREE.SphereGeometry(.016, 8, 6), M.dark, 0, .015, .042, H); for (const q of [-1, 1]) { mesh(new THREE.SphereGeometry(.013, 8, 6), tint('#7a4c2a'), q * .032, .02, .005, H).scale.set(.6, 1.6, .8); mesh(new THREE.SphereGeometry(.005, 6, 6), M.dark, q * .013, .035, .038, H); }
      moving.push(s => { H.rotation.x = s.pitch * 6 + s.y * 5 + Math.sin(s.clock * 9) * Math.min(.12, s.kmh * .004); H.rotation.z = s.roll * 4; });
    }
    if (id === 'rural') {   // parabrisas partido, morro a la vista, palanca de cambios, radio y dados
      b(M.trim, mid, .1, -1.28, .06, 1.4, .06); const g0 = new THREE.CylinderGeometry(1, 1, 1.9, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2); const cap = add(g0, paintM, mid, -.83, -2.35); cap.scale.set(.82, .2, 1); b(paintM, mid, -1.05, -2.35, 1.64, .45, 1.9); b(M.steel, mid, -.625, -2.3, .03, .02, 1.85);
      for (const q of [-1, 1]) { const f = add(new THREE.SphereGeometry(.3, 14, 10), paintM, mid + q * 1.02, -.98, -2.7); f.scale.set(.75, .6, 1.5); } add(new THREE.ConeGeometry(.03, .15, 10), M.steel, mid, -.56, -3.2).rotation.x = -1.1; add(new THREE.SphereGeometry(.035, 10, 8), M.steel, mid, -.59, -3.14);
      const p = add(cyl(.011, .42, 8), M.steel, .36, -.66, -.7); p.rotation.x = .25; add(new THREE.SphereGeometry(.032, 12, 10), tint('#1c1512'), .36, -.455, -.645);
      b(tint('#2c211a'), .72, -.52, -.795, .34, .13, .02); b(glowMat('#ffca6a'), .72, -.5, -.782, .2, .04, .004); for (const q of [.585, .855]) add(cyl(.02, .03), M.trim, q, -.54, -.78).rotation.x = Math.PI / 2; for (const x of [1.2, 1.36, 1.52]) add(cyl(.016, .04), M.trim, x, -.52, -.785).rotation.x = Math.PI / 2;
      const D = new THREE.Group(); D.position.set(.3, .42, -1.08); cab.add(D); box(M.dark, 0, -.06, 0, .004, .13, .004, D); for (const [x, y, r] of [[-.022, -.145, .3], [.03, -.17, -.4]]) { const c = box(tint('#d92b34'), x, y, 0, .046, .046, .046, D, r, r); for (const [u, v] of [[-.25, -.25], [.25, .25], [0, 0]]) box(tint('#fff'), u, v, .5, .17, .17, .05, c); }
      let a = 0, v = 0; moving.push((s, dt) => { v += (-a * 38 - v * 2.2 + (s.lat || 0) * 2.4) * dt; a = Math.max(-.9, Math.min(.9, a + v * dt)); D.rotation.z = -a; D.rotation.x = s.pitch * 4; });
    }
    if (id === 'autocar') {   // piel, cortinilla, navegador, micrófono y café
      const piel = tint('#7a2f33'); b(piel, mid, -.405, -1.05, W, .025, .3, .12); for (let x = -.5; x < X; x += .16) add(cyl(.082, .16, 10), piel, x + .06, .5, -1.17); b(tint('#c9a14a'), mid, .425, -1.16, W, .02, .02); pantalla(.47, -.27, -1.0, .31, -.35);
      b(tint('#8a5a34'), mid, -.55, -.797, W, .07, .01); add(new THREE.CylinderGeometry(.036, .029, .1, 14), tint('#f4f1e8'), .86, -.355, -.93); add(cyl(.032, .004), tint('#3a2216'), .86, -.304, -.93); add(new THREE.TorusGeometry(.024, .006, 6, 12), tint('#f4f1e8'), .9, -.355, -.93);
      const t = add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.56, -.4, -1), new THREE.Vector3(-.52, -.12, -1), new THREE.Vector3(-.4, -.14, -.86)), 12, .006, 6), M.dark, 0, 0, 0); add(new THREE.SphereGeometry(.022, 10, 8), tint('#22282b'), -.4, -.14, -.86);
    }
    if (id === 'electrico') {   // tablero liso, gran pantalla y luz ambiental
      b(M.dark, mid, -.408, -1.08, W, .012, .4, .14); pantalla(.52, -.27, -.99, .4, -.35); for (const y of [-.47, -.69]) b(glowMat('#38e08a'), mid, y, -.797 + (y < -.6 ? .085 : 0), W, .009, .01); b(glowMat('#38e08a'), -.645, -.33, -.4, .01, .01, 1.8); b(glowMat('#f3fff9'), mid, .785, -.6, W - .5, .01, .05);
    }
    // Volante
    const aro = C.aro, thin = aro === 'fino', T = thin ? .0125 : TUBE; mesh(new THREE.TorusGeometry(R, T, 10, 56), M.rim, 0, 0, 0, rotor);
    const rayo = (a, m, w = .036) => { const s = new THREE.Group(); s.rotation.z = -a; rotor.add(s); box(m, 0, R * .55, -.012, w, R * .92, .014, s); };
    if (thin) { for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) for (const q of [-.09, .09]) rayo(a + q, M.steel, .008); mesh(new THREE.TorusGeometry(.13, .0045, 6, 40), M.steel, 0, 0, .004, rotor); } else for (const a of aro === 'plano' ? [Math.PI / 2 + .12, -Math.PI / 2 - .12] : aro === 'deportivo' ? [Math.PI / 2, -Math.PI / 2, Math.PI - .25, Math.PI + .25] : [Math.PI / 2, -Math.PI / 2, Math.PI]) rayo(a, aro === 'deportivo' ? M.steel : M.trim, aro === 'plano' ? .055 : aro === 'cuero' ? .046 : .03);
    if (aro === 'plano') box(M.dark, 0, 0, -.004, .17, .1, .03, rotor); else mesh(new THREE.CylinderGeometry(thin ? .045 : .062, thin ? .05 : .068, .032, 24).rotateX(Math.PI / 2), thin ? M.trim : M.dark, 0, 0, -.006, rotor);
    if (aro === 'cuero') for (let k = 0; k < 40; k++) { const a = k * Math.PI / 20, o = box(tint('#c9a14a'), Math.sin(a) * (R - .011), Math.cos(a) * (R - .011), .0125, .003, .009, .003, rotor); o.rotation.z = -a + .5; }
    mesh(new THREE.CylinderGeometry(.03, .03, .006, 20).rotateX(Math.PI / 2), aro === 'plano' ? glowMat('#38e08a') : aro === 'cuero' ? tint('#c9a14a') : M.red, 0, 0, .013, rotor); mesh(new THREE.TorusGeometry(R, TUBE + .001, 10, 6, .13).rotateZ(Math.PI / 2 - .065), M.sun, 0, 0, 0, rotor);   // marca que indica el centro
  }
  const LOOKS = { agujas: ['#0d1214', '#eef3f3', '#ff4b3e', '#ffd02e'], claro: ['#fff6e8', '#33271d', '#e2562b', '#c04a1e'], dorado: ['#121a30', '#f0d9a0', '#ff5a4d', '#f0d9a0'], clasico: ['#3a2a20', '#2c211a', '#c0392b', '#ffe2a8'], sport: ['#0b0b10', '#ffffff', '#ff3b2e', '#ffffff'] };
  function gauges(s) {
    const id = [s.kmh, Math.round(s.rpm * 40), s.gear, s.hand, s.pax, s.door, s.blink && s.on ? s.blink : '', s.rev, Math.round(s.gas * 10), s.hora].join(); if (id === seen) return; seen = id; const dig = C.look === 'digital', [bg, ink, red, num] = LOOKS[C.look] || LOOKS.agujas;
    const lamp = (x, y, on, c, t) => { g.fillStyle = on ? c : dig ? '#1c2b30' : C.look === 'claro' ? '#e0d3c0' : '#2b3437'; g.fillText(t, x, y); }; g.textAlign = 'center'; tex.needsUpdate = true;
    if (dig) {
      g.fillStyle = '#071013'; g.fillRect(0, 0, 512, 224); g.fillStyle = '#f2fffa'; g.font = `700 118px ${FONT}`; g.fillText(s.kmh, 256, 142); g.font = `600 22px ${FONT}`; g.fillStyle = '#8fb5ab'; g.fillText('km/h', 256, 170); g.fillText(s.hora, 256, 34);
      const f = Math.min(1, s.kmh / topK); g.lineWidth = 16; g.lineCap = 'round'; for (const [q, c] of [[1, '#16282a'], [f, '#38e08a']]) { g.strokeStyle = c; g.beginPath(); g.arc(256, 330, 300, -Math.PI * .73, -Math.PI * (.73 - .46 * q)); if (q) g.stroke(); }
      g.textAlign = 'left'; g.font = `700 30px ${FONT}`; g.fillStyle = s.rev ? '#ff5a4d' : '#38e08a'; g.fillText(s.rev ? 'R' : 'D', 52, 150); g.textAlign = 'right'; g.fillStyle = '#f2fffa'; g.fillText(s.bat + ' %', 474, 150); g.fillStyle = '#16282a'; g.fillRect(404, 162, 70, 12); g.fillStyle = '#38e08a'; g.fillRect(404, 162, 70 * s.bat / 100, 12); g.textAlign = 'center'; g.font = '700 38px Arial'; lamp(62, 206, s.blink === 'left' && s.on, '#3be07c', '◄'); lamp(450, 206, s.blink === 'right' && s.on, '#3be07c', '►'); g.font = `700 20px ${FONT}`; lamp(256, 206, s.free ? s.hand : s.door, '#ff5a4d', s.free ? 'FRENO' : 'PUERTAS'); return;
    }
    const cl = C.look === 'clasico'; g.fillStyle = bg; g.fillRect(0, 0, 512, 224);
    const dial = (x, r, v, max, step, unit) => {
      if (cl) { g.fillStyle = '#cfc4a4'; g.beginPath(); g.arc(x, 112, 108, 0, 7); g.fill(); g.fillStyle = '#f3ead0'; g.beginPath(); g.arc(x, 112, 100, 0, 7); g.fill(); } if (C.look === 'sport') { g.strokeStyle = '#ff3b2e'; g.lineWidth = 3; g.beginPath(); g.arc(x, 116, r + 5, Math.PI * .8, Math.PI * 2.2); g.stroke(); }
      const A = q => Math.PI * .8 + q / max * Math.PI * 1.4; g.strokeStyle = g.fillStyle = ink; g.font = `700 17px ${FONT}`;
      for (let q = 0; q <= max + .01; q += step) { const a = A(q); g.lineWidth = 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r, 116 + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r - 12), 116 + Math.sin(a) * (r - 12)); g.stroke(); if (unit === 'km/h') g.fillText(q, x + Math.cos(a) * (r - 27), 122 + Math.sin(a) * (r - 27)); }
      const a = A(Math.min(v, max)); g.strokeStyle = red; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 116); g.lineTo(x + Math.cos(a) * (r - 18), 116 + Math.sin(a) * (r - 18)); g.stroke(); g.beginPath(); g.arc(x, 116, 10, 0, 7); g.fillStyle = ink; g.fill(); g.fillText(unit, x, 192);
    };
    dial(110, cl ? 92 : 94, s.kmh, topK, 20, 'km/h'); dial(402, cl ? 92 : 94, s.rpm * 9, 10, 1, 'motor');
    g.font = `700 46px ${FONT}`; g.fillStyle = num; g.fillText(s.kmh, 256, 122); g.font = `700 22px ${FONT}`; g.fillStyle = s.rev ? '#ff4b3e' : cl ? '#ffe2a8' : ink; g.fillText(s.rev ? 'R' : 'D' + s.gear, 256, 156); g.font = `600 19px ${FONT}`; g.fillText(s.hora, 256, 216);
    g.font = '700 38px Arial'; lamp(222, 56, s.blink === 'left' && s.on, '#22b860', '◄'); lamp(290, 56, s.blink === 'right' && s.on, '#22b860', '►'); g.font = `700 18px ${FONT}`; lamp(256, 190, s.free ? s.hand : s.door, '#ff5a4d', s.free ? 'FRENO' : 'PUERTAS');
  }
  /* Segunda pantalla: navegador, energía, planta alta o ángulo del remolque, según el autobús */
  function screen(s) {
    if (!['articulado', 'doble', 'mini', 'autocar', 'electrico'].includes(cur)) return;
    const id = [s.hora, s.zona, Math.round(s.h * 12), Math.round((s.psi || 0) * 25), Math.round(s.gas * 6), Math.round(s.brk * 6), s.bat, s.kmh >> 1, Math.round(s.alt)].join(); if (id === seen2) return; seen2 = id; tex2.needsUpdate = true;
    const T = (t, x, y, size, c, al = 'left', w = 300) => { g2.font = `700 ${size}px ${FONT}`; g2.textAlign = al; g2.fillStyle = c; g2.fillText(t, x, y, w); }, fill = c => { g2.fillStyle = c; g2.fillRect(0, 0, 320, 200); };
    if (cur === 'articulado') {
      const p = s.psi || 0, al = Math.abs(p) > .62, c = al ? '#ff5a4d' : '#7fe0a8'; fill('#0c1518'); T('REMOLQUE', 16, 32, 22, '#8fa7ad'); T(Math.round(Math.abs(p) * 57.3) + '°', 304, 36, 32, c, 'right'); g2.save(); g2.translate(160, 100); g2.fillStyle = '#dfe7e8'; g2.fillRect(-15, -66, 30, 64); g2.rotate(-p); g2.fillStyle = c; g2.fillRect(-15, 4, 30, 58); g2.restore(); g2.fillStyle = '#ffd02e'; g2.beginPath(); g2.arc(160, 101, 6, 0, 7); g2.fill(); if (al) T('¡Abre el giro!', 160, 188, 20, '#ff5a4d', 'center');
    } else if (cur === 'doble') {
      fill('#24323a'); g2.fillStyle = '#5d6d73'; g2.beginPath(); g2.moveTo(0, 200); g2.lineTo(110, 70); g2.lineTo(210, 70); g2.lineTo(320, 200); g2.fill(); g2.fillStyle = '#9fc4d0'; g2.fillRect(112, 34, 96, 34);
      for (let k = 0; k < 4; k++) { const f = 1 + k * .75, y = 66 + k * 27; for (const q of [-1, 1]) for (const u of [34, 14]) { g2.fillStyle = k % 2 ? '#8f2f3a' : '#a53a46'; g2.fillRect(160 + q * u * f - (q < 0 ? 0 : 0) - 7 * f, y, 14 * f, 17 * f); } } T('PLANTA ALTA', 12, 24, 18, '#fff'); T(s.hora, 308, 24, 18, '#fff', 'right'); g2.fillStyle = '#ff3b2e'; g2.beginPath(); g2.arc(118, 18, 5, 0, 7); g2.fill();
    } else if (cur === 'electrico') {
      fill('#0a1417'); T(s.zona, 34, 36, 26, '#f2fffa', 'left', 176); T(s.hora, 302, 36, 26, '#8fb5ab', 'right'); const e = s.brk > .05 && s.kmh > 2 ? -s.brk : s.gas; T(e < 0 ? 'Recargando al frenar' : 'Potencia', 34, 78, 20, '#8fb5ab'); g2.fillStyle = '#16282a'; g2.fillRect(34, 90, 268, 18); g2.fillStyle = e < 0 ? '#4aa3e0' : '#38e08a'; g2.fillRect(34, 90, 268 * Math.min(1, Math.abs(e)), 18); T('Autonomía', 34, 146, 20, '#8fb5ab'); T(Math.round(s.bat * 3.2) + ' km', 34, 180, 32, '#f2fffa'); T('Altitud', 180, 146, 20, '#8fb5ab'); T(Math.round(s.alt) + ' m', 180, 180, 32, '#f2fffa');
    } else {
      const m = cur === 'mini'; fill(m ? '#f4efe4' : '#101a26'); const i = m ? '#33271d' : '#fff'; T(s.zona, 16, 34, 26, i, 'left', 200); T(s.hora, 304, 34, 26, i, 'right'); g2.save(); g2.translate(84, 118); g2.strokeStyle = m ? '#c9bda8' : '#3b4c60'; g2.lineWidth = 4; g2.beginPath(); g2.arc(0, 0, 60, 0, 7); g2.stroke(); g2.save(); g2.rotate(s.h - Math.PI); T('N', 0, -40, 22, '#ff5a4d', 'center'); g2.restore(); g2.fillStyle = m ? '#e2562b' : '#4aa3e0'; g2.beginPath(); g2.moveTo(0, -30); g2.lineTo(18, 22); g2.lineTo(0, 10); g2.lineTo(-18, 22); g2.fill(); g2.restore(); T('Altitud', 176, 82, 19, m ? '#8a7a66' : '#8fa7c0'); T(Math.round(s.alt) + ' m', 176, 112, 30, i); T('Recorrido', 176, 144, 19, m ? '#8a7a66' : '#8fa7c0'); T(s.km.toFixed(1).replace('.', ',') + ' km', 176, 174, 30, i);
    }
  }

  /* Retrovisores: cada uno muestra lo que ve una cámara real puesta fuera del autobús y mirando atrás */
  const MW = .31, MH = .44;
  const mirrors = [1, -1].map(left => {   // 1 = izquierdo, -1 = derecho (junto a las puertas)
    const target = new THREE.WebGLRenderTarget(224, 318, { type: THREE.HalfFloatType, samples: 4 }), cam = new THREE.PerspectiveCamera(46, MW / MH, .1, 900), G = new THREE.Group(); scene.add(G);
    box(M.dark, 0, 0, 0, MW + .035, MH + .035, .05, G); box(M.trim, 0, MH / 2 + .16, -.01, .035, .32, .035, G);
    const face = new THREE.PlaneGeometry(MW, MH), uv = face.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));   // un espejo invierte izquierda y derecha
    mesh(face, new THREE.MeshBasicMaterial({ map: target.texture }), 0, 0, .027, G); return { left, target, cam, G };
  });
  function aimMirror(m, bus) {
    const fx = Math.sin(bus.h), fz = Math.cos(bus.h), z = bus.spec.len / 2 - (bus.spec.nose || 0) - (bus.spec.rake || .12) - .12, x = m.left * 1.62;
    m.cam.position.set(bus.x + fx * z + fz * x, bus.gy + 2.35 + Math.sin(bus.up) * z + Math.sin(bus.side) * x, bus.z + fz * z - fx * x); m.cam.rotation.set(-.13 - bus.up, bus.h - m.left * .15, bus.side, 'YXZ');
  }
  function placeMirrors(W, H, cx, fov) {   // en el hueco libre de la pantalla, sin tapar mandos
    const f = H / 2 / Math.tan(fov * Math.PI / 360), at = (px, z) => (px - cx * W) / f * z, lim = (v, a, b) => Math.max(a, Math.min(b, v));
    mirrors[0].G.position.set(lim(at(62, 1.15), -.98, -.8), -.16, -1.15); mirrors[1].G.position.set(lim(at(Math.min(.7 * W, W - 236), 1.35), .55, 1.35), -.17, -1.35);
    mirrors.forEach(m => m.G.lookAt(0, m.G.position.y * .6, 0));
  }

  // Limpiaparabrisas
  const wipers = [-.25, .95].map(x => { const p = new THREE.Group(); p.position.set(x, -.41, -1.3); scene.add(p); box(M.dark, 0, .3, 0, .014, .6, .012, p); box(M.dark, 0, .42, -.004, .024, .5, .008, p); return p; });

  // Volante
  const sw = new THREE.Group(); sw.position.copy(CENTER); sw.rotation.x = -LEAN; scene.add(sw);
  sw.add(rotor);
  mesh(new THREE.CylinderGeometry(.045, .06, .4, 12).rotateX(Math.PI / 2), M.dark, 0, 0, -.22, sw);

  /* Manos. En cada una: x sigue el aro, y sale hacia fuera, z viene hacia el conductor */
  const HOME = 1.2, ball = new THREE.SphereGeometry(1, 14, 10);
  const hands = [-1, 1].map(side => {
    const up = -side, G = new THREE.Group(), H = new THREE.Group(); sw.add(G); G.add(H); H.rotation.x = .75;   // up: sentido del aro que va hacia arriba (el del pulgar). H gira la palma hacia el conductor
    const part = (m, x, y, z, a, b, c, p = H) => { const o = mesh(ball, m, x, y, z, p); o.scale.set(a, b, c); return o; };
    part(M.skin, 0, .035, .012, .045, .021, .033); part(M.skin, -up * .026, .037, .022, .03, .023, .027); part(M.skin, up * .02, .03, .026, .026, .018, .02);
    for (let k = 0; k < 4; k++) {   // cada dedo: nudillo, falange por fuera y curva alrededor del aro hasta la yema
      const x = up * (.034 - k * .0225), f = [.0112, .0118, .0113, .0098][k], r = .0285, a0 = 1.75, a1 = -2.2, q = [];
      for (let t = 0; t <= 8; t++) { const a = a0 + (a1 - a0) * t / 8, R1 = r + (t === 0 ? .009 : 0); q.push(new THREE.Vector3(x, Math.sin(a) * R1, -Math.cos(a) * R1)); }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 14, f, 8), M.skin, 0, 0, 0, H);
      const e = q[8]; part(M.skin, e.x, e.y, e.z, f, f, f); part(M.skin, x, .040, -.004, f * 1.15, f * 1.05, f * 1.35);
    }
    const line = [[.004, .03, .032], [.024, .016, .036], [.046, .006, .031], [.062, .003, .025]].map(p => new THREE.Vector3(up * p[0], p[1], p[2]));   // pulgar, tumbado sobre el aro
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 12, .0128, 8), M.skin, 0, 0, 0, H); part(M.skin, line[3].x, line[3].y, line[3].z, .0135, .0125, .0125); part(M.nail, up * .064, .006, .0355, .0085, .0068, .004);
    // Antebrazo: muñeca, puño y manga, orientados cada fotograma hacia el codo
    const arm = new THREE.Group(); scene.add(arm);
    mesh(new THREE.CylinderGeometry(.0255, .023, .07, 12).rotateX(Math.PI / 2), M.skin, 0, 0, .035, arm); mesh(new THREE.CylinderGeometry(.036, .033, .03, 14).rotateX(Math.PI / 2), M.cuff, 0, 0, .075, arm);
    const sl = mesh(new THREE.CylinderGeometry(.056, .036, .5, 14).rotateX(Math.PI / 2), M.shirt, 0, 0, .335, arm);
    if (side < 0) { mesh(new THREE.CylinderGeometry(.0275, .0275, .014, 14).rotateX(Math.PI / 2), M.dark, 0, 0, .04, arm); mesh(new THREE.CylinderGeometry(.015, .015, .008, 14), M.steel, 0, .028, .04, arm); }
    return { side, up, G, H, arm, sl, elbow: new THREE.Vector3(side * .3, -.62, -.1), o: 0, re: 0, from: 0, to: 0, idle: 0 };
  });
  const LIM = .85, w = new THREE.Vector3(); let last = 0;
  const regrip = (h, to) => { h.re = 1; h.from = h.o; h.to = to; h.idle = 0; };
  function moveHands(dt, angle) {
    const d = angle - last; last = angle; rotor.rotation.z = -angle;
    hands.forEach((h, k) => {
      const other = hands[1 - k]; let lift = 0;
      if (h.re > 0) { h.re = Math.max(0, h.re - dt / .24); const t = 1 - h.re, e = t * t * (3 - 2 * t); h.o = h.from + (h.to - h.from) * e; lift = Math.sin(Math.PI * t) * .045; }
      else {
        h.o = Math.max(-1.35, Math.min(1.35, h.o + d));
        // Al llegar al límite del brazo suelta, retrocede y vuelve a agarrar; las manos se turnan
        if (Math.abs(h.o) > LIM && (other.re <= 0 || Math.abs(h.o) > LIM * 1.4)) regrip(h, -Math.sign(h.o) * LIM * .55);
        else if (Math.abs(d) < .25 * dt + 1e-5 && Math.abs(h.o) > .15) { if ((h.idle += dt) > .5 && other.re <= 0) regrip(h, 0); } else h.idle = 0;
      }
      const a = h.side * HOME + h.o; h.G.position.set(Math.sin(a) * (R + lift * .5), Math.cos(a) * (R + lift * .5), lift); h.G.rotation.z = -a; h.G.updateWorldMatrix(true, true);
      w.set(-h.up * .043, .04, .03); h.H.localToWorld(w); h.arm.position.copy(w); h.arm.lookAt(h.elbow);
    });
  }
  /* Encuadre: el volante de la cabina queda en la fracción cx del ancho */
  function frame(cam, W, H, cx, fov) {
    for (const c of [cam, camera]) { c.fov = fov; c.aspect = W / H; c.setViewOffset(W, H, W * (.5 - cx), 0, W, H); }
    placeMirrors(W, H, cx, fov);
  }
  const nLow = new THREE.Color('#aebbe0'), nGr = new THREE.Color('#7a6a50');
  function setMood(m) { const d = m.dark; hemi.color.copy(m.low).lerp(nLow, d); hemi.groundColor.copy(m.ground).lerp(nGr, d); hemi.intensity = m.hemi * .95 * (1 - d) + 2.3 * d; sun.color.copy(m.sun); sun.intensity = m.si * (.8 - .25 * d); }
  let wipe = 0;
  function update(dt, s) {
    moveHands(dt, s.angle); gauges(s); screen(s); moving.forEach(f => f(s, dt)); camera.rotation.y = -s.look; camera.position.set(-s.roll * .45, -s.y * .25, -s.pitch * .8);   // la cabeza se balancea con las inercias
    const [x, y, z] = s.sunDir, c = Math.cos(s.h), q = Math.sin(s.h); sun.position.set(-x * c + z * q, y, -(x * q + z * c));   // sol visto desde el autobús
    wipe += s.rain > .06 ? dt * (2.6 + s.rain * 2.6) : (wipe % 6.2832 > .15 ? dt * 3 : 0); const a = (.5 - Math.cos(wipe) * .5) * 1.5; wipers.forEach(p => p.rotation.z = 1.5 - a);
  }
  return { scene, camera, mirrors, aimMirror, PITCH, frame, update, setMood, vestir, hands, reset: () => { last = 0; hands.forEach(h => Object.assign(h, { o: 0, re: 0, idle: 0 })); } };
})();
