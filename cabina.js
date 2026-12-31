'use strict';
/* Puesto de conducción en primera persona. Tiene su propia escena, con el ojo del conductor en el origen:
   x a la derecha, y arriba, -z hacia delante. Se dibuja encima de la ciudad. */
const Cabina = (() => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 2, .05, 20);
  const PITCH = .245, R = .212, CENTER = new THREE.Vector3(0, -.325, -.62), LEAN = .7;
  camera.rotation.set(-PITCH, 0, 0, 'YXZ');
  const hemi = new THREE.HemisphereLight('#fff', '#665', 1.4), sun = new THREE.DirectionalLight('#fff', 2);
  scene.add(hemi, sun, sun.target);
  /* Materiales de los modelos: los colores van en los vértices. La camisa se tiñe según el autobús */
  const M = {
    blando: Modelos.reflejo({ vertexColors: true, shininess: 16, specular: '#1c1f20' }, 0, .07), brillo: Modelos.reflejo({ vertexColors: true, shininess: 85, specular: '#777' }, .09, .5), luz: new THREE.MeshBasicMaterial({ vertexColors: true }),
    paint: Modelos.reflejo({ vertexColors: true, shininess: 95, specular: '#777' }, .05, .75), piel: Modelos.reflejo({ vertexColors: true, shininess: 20, specular: '#2c1d17' }, 0, .09), manga: new THREE.MeshLambertMaterial({ vertexColors: true }),
  };
  M.puno = M.reloj = M.blando;
  const mesh = (g, m, x = 0, y = 0, z = 0, p = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
  const pon = (name, p, x = 0, y = 0, z = 0) => { const G = new THREE.Group(); G.position.set(x, y, z); p.add(G); for (const k in Modelos.G[name]) mesh(Modelos.G[name][k], M[k], 0, 0, 0, G); return G; };

  const rotor = new THREE.Group();
  /* Cada autobús tiene su puesto: el modelo sale de blender/cabinas.py; aquí, la camisa, el cuadro y la segunda pantalla [x, y, z, ancho, giro] */
  const BASE = { shirt: '#2f5f8f', look: 'agujas' };
  const CABS = {
    urbano: {}, mini: { shirt: '#3f7a5a', look: 'claro', pantalla: [.36, -.27, -.98, .2, -.3] }, doble: { shirt: '#7d2430', look: 'dorado', pantalla: [.45, -.29, -1, .29, -.35] }, rural: { shirt: '#a5482f', look: 'clasico' },
    autocar: { shirt: '#26324a', look: 'sport', pantalla: [.47, -.27, -1, .31, -.35] }, electrico: { shirt: '#1f7f74', look: 'digital', pantalla: [.52, -.27, -.99, .4, -.35] }, articulado: { shirt: '#454f8a', pantalla: [.43, -.3, -1, .27, -.35] },
  };
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 224; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const gMat = new THREE.MeshBasicMaterial({ map: tex });
  const cv2 = document.createElement('canvas'); cv2.width = 320; cv2.height = 200; const g2 = cv2.getContext('2d'), tex2 = new THREE.CanvasTexture(cv2); tex2.colorSpace = THREE.SRGBColorSpace; const sMat = new THREE.MeshBasicMaterial({ map: tex2 });
  const cab = new THREE.Group(); scene.add(cab);
  let C = BASE, seen = '', seen2 = '', moving = [], cur = '', topK = 100;
  const FONT = '"Barlow Condensed",Arial';
  function vestir(spec, paint) {
    C = { ...BASE, ...CABS[spec.id] }; seen = seen2 = ''; moving = []; topK = (spec.top || 25) * 3.6 > 104 ? 140 : 120; M.paint.color.set(paint); M.manga.color.set(C.shirt); const id = cur = spec.id;
    for (const G of [cab, rotor]) { G.traverse(o => o.geometry && o.geometry.dispose()); G.clear(); }
    pon('cab_' + id, cab); pon('vol_' + id, rotor); mesh(new THREE.PlaneGeometry(.474, .212), gMat, 0, -.343, -.93, cab).rotation.x = -.32;
    if (C.pantalla) { const [x, y, z, w, ry] = C.pantalla, p = mesh(new THREE.PlaneGeometry(w, w * .625), sMat, x, y, z, cab); p.rotation.set(-.2, ry, 0, 'YXZ'); }
    if (id === 'mini') {   // el perrito asiente con los baches
      pon('perro', cab, .68, -.37, -1.08); const H = pon('perro_cabeza', cab, .68, -.335, -1.03);
      moving.push(s => { H.rotation.x = s.pitch * 6 + s.y * 5 + Math.sin(s.clock * 9) * Math.min(.12, s.kmh * .004); H.rotation.z = s.roll * 4; });
    }
    if (id === 'rural') {   // dados colgados del parasol
      const D = pon('dados', cab, .3, .36, -1.10); let a = 0, v = 0;
      moving.push((s, dt) => { v += (-a * 38 - v * 2.2 + (s.lat || 0) * 2.4) * dt; a = Math.max(-.9, Math.min(.9, a + v * dt)); D.rotation.z = -a; D.rotation.x = s.pitch * 4; });
    }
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
    pon('retrovisor', G);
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
  const wipers = [-.25, .95].map(x => pon('escobilla', scene, x, -.41, -1.3));

  // Volante
  const sw = new THREE.Group(); sw.position.copy(CENTER); sw.rotation.x = -LEAN; scene.add(sw);
  sw.add(rotor); pon('columna', sw); const mando = [1, -1].map(q => { const p = pon('palanca', sw, q * .045, .01, -.085); p.rotation.z = q > 0 ? .12 : Math.PI - .12; return p; });   // la izquierda es la de los intermitentes

  /* Manos. En cada una: x sigue el aro, y sale hacia fuera, z viene hacia el conductor */
  const HOME = 1.2;
  const hands = [-1, 1].map(side => {
    const up = -side, G = new THREE.Group(), H = new THREE.Group(); sw.add(G); G.add(H); H.rotation.x = .75;   // up: sentido del aro que va hacia arriba (el del pulgar). H gira la palma hacia el conductor
    pon(side < 0 ? 'mano_izq' : 'mano_der', H); const arm = pon('brazo', scene); if (side < 0) pon('reloj', arm);   // el antebrazo se orienta cada fotograma hacia el codo
    return { side, up, G, H, arm, elbow: new THREE.Vector3(side * .34, -.52, 0), o: 0, re: 0, from: 0, to: 0, idle: 0 };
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
      w.set(-h.up * .046, .047, .062); h.H.localToWorld(w); h.arm.position.copy(w); h.arm.lookAt(h.elbow);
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
    mando[1].rotation.z += (Math.PI - .12 + (s.blink === 'left' ? .16 : s.blink === 'right' ? -.16 : 0) - mando[1].rotation.z) * Math.min(1, dt * 14);
    wipe += s.rain > .06 ? dt * (2.6 + s.rain * 2.6) : (wipe % 6.2832 > .15 ? dt * 3 : 0); const a = (.5 - Math.cos(wipe) * .5) * 1.5; wipers.forEach(p => p.rotation.z = 1.5 - a);
  }
  return { scene, camera, mirrors, aimMirror, PITCH, frame, update, setMood, vestir, hands, reset: () => { last = 0; hands.forEach(h => Object.assign(h, { o: 0, re: 0, idle: 0 })); } };
})();
