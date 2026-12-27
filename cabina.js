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

  // Salpicadero, marco del parabrisas y laterales
  box(M.dash, .62, -.56, -1.05, 2.5, .28, .5); box(M.dash, .62, -.435, -1.12, 2.5, .05, .42, scene, .14); box(M.dark, .62, -.41, -1.26, 2.5, .03, .06);
  box(M.dash, .62, -.95, -.92, 2.5, .6, .4);
  box(M.trim, -.63, .1, -1.28, .11, 1.5, .1, scene, 0, -.03); box(M.trim, 1.87, .1, -1.28, .11, 1.5, .1, scene, 0, .03);
  box(M.trim, .62, .66, -1.24, 2.6, .24, .16); box(M.dark, .1, .5, -1.16, .95, .16, .02, scene, .25);
  box(M.wall, -.68, -.72, -.4, .06, .7, 1.8); box(M.dark, -.66, -.355, -.4, .08, .04, 1.8); box(M.trim, -.68, .2, -.36, .06, 1.2, .07);
  box(M.wall, 1.92, -.85, -.4, .06, .7, 1.8); box(M.trim, 1.92, .1, -.66, .06, 1.6, .06); box(M.trim, 1.92, .1, .1, .06, 1.6, .06);
  box(M.wall, .62, .82, -.35, 2.7, .06, 2);
  // Expendedora de billetes y pasamanos amarillo junto a la puerta
  box(M.dark, .78, -.42, -.86, .24, .2, .16, scene, -.35); const tk = box(new THREE.MeshBasicMaterial({ color: '#8fd9c8' }), .78, -.385, -.782, .18, .1, .01, scene, -.35); tk.name = 'pantalla';
  box(M.sun, 1.2, -.5, -.72, .13, .24, .1); box(new THREE.MeshBasicMaterial({ color: '#37d67a' }), 1.2, -.42, -.667, .07, .03, .01);
  mesh(new THREE.CylinderGeometry(.02, .02, 2, 8), M.sun, 1.5, -.1, -.86);
  // Botonera a la izquierda del volante
  box(M.dark, -.42, -.44, -.86, .2, .03, .2, scene, .3); ['#d92b34', '#ffd02e', '#37d67a', '#e9eef0', '#4aa3e0', '#e9eef0'].forEach((c, k) => box(mat(c, { emissive: c, emissiveIntensity: .25 }), -.475 + (k % 3) * .055, -.418 - (k > 2 ? -.016 : 0), -.83 - (k > 2 ? .06 : 0), .032, .018, .032, scene, .3));

  // Cuadro de instrumentos
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 224; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  box(M.dark, 0, -.36, -.98, .5, .23, .1, scene, -.32); mesh(new THREE.PlaneGeometry(.47, .205), new THREE.MeshBasicMaterial({ map: tex }), 0, -.343, -.93).rotation.x = -.32; box(M.dark, 0, -.236, -.965, .52, .02, .16, scene, .1);
  let seen = '';
  function gauges(s) {
    const id = [s.kmh, Math.round(s.rpm * 40), s.gear, s.hand, s.pax, s.door, s.blink && s.on ? s.blink : '', s.rev, Math.round(s.gas * 10)].join(); if (id === seen) return; seen = id;
    g.fillStyle = '#0d1214'; g.fillRect(0, 0, 512, 224);
    const dial = (x, r, v, max, step, unit) => {
      const A = q => Math.PI * .8 + q / max * Math.PI * 1.4; g.strokeStyle = '#eef3f3'; g.fillStyle = '#eef3f3'; g.textAlign = 'center'; g.font = '700 17px "Barlow Condensed",Arial';
      for (let q = 0; q <= max + .01; q += step) { const a = A(q); g.lineWidth = 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r, 116 + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r - 12), 116 + Math.sin(a) * (r - 12)); g.stroke(); if (unit === 'km/h') g.fillText(q, x + Math.cos(a) * (r - 27), 122 + Math.sin(a) * (r - 27)); }
      const a = A(Math.min(v, max)); g.strokeStyle = '#ff4b3e'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 116); g.lineTo(x + Math.cos(a) * (r - 18), 116 + Math.sin(a) * (r - 18)); g.stroke(); g.beginPath(); g.arc(x, 116, 10, 0, 7); g.fill(); g.fillText(unit, x, 192);
    };
    dial(110, 94, s.kmh, 100, 10, 'km/h'); dial(402, 94, s.rpm * 9, 10, 1, 'motor');
    g.font = '700 46px "Barlow Condensed",Arial'; g.fillStyle = '#ffd02e'; g.fillText(s.kmh, 256, 122); g.font = '700 22px "Barlow Condensed",Arial'; g.fillStyle = s.rev ? '#ff4b3e' : '#eef3f3'; g.fillText(s.rev ? 'R' : 'D' + s.gear, 256, 156);
    const lamp = (x, y, on, c, t) => { g.fillStyle = on ? c : '#2b3437'; g.fillText(t, x, y); }; g.font = '700 38px Arial';
    lamp(222, 56, s.blink === 'left' && s.on, '#3be07c', '◄'); lamp(290, 56, s.blink === 'right' && s.on, '#3be07c', '►'); g.font = '700 18px "Barlow Condensed",Arial'; lamp(256, 190, s.free ? s.hand : s.door, '#ff5a4d', s.free ? 'FRENO' : 'PUERTAS');
    tex.needsUpdate = true;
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
    const fx = Math.sin(bus.h), fz = Math.cos(bus.h), z = bus.spec.len / 2, x = m.left * 1.62;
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
  const rotor = new THREE.Group(); sw.add(rotor);
  const TUBE = .0155; mesh(new THREE.TorusGeometry(R, TUBE, 10, 56), M.rim, 0, 0, 0, rotor);
  for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) { const s = new THREE.Group(); s.rotation.z = -a; rotor.add(s); box(M.trim, 0, R * .55, -.012, .036, R * .92, .014, s); }
  mesh(new THREE.CylinderGeometry(.062, .068, .032, 24).rotateX(Math.PI / 2), M.dark, 0, 0, -.006, rotor); mesh(new THREE.CylinderGeometry(.03, .03, .006, 20).rotateX(Math.PI / 2), M.red, 0, 0, .013, rotor);
  mesh(new THREE.TorusGeometry(R, TUBE + .001, 10, 6, .13).rotateZ(Math.PI / 2 - .065), M.sun, 0, 0, 0, rotor);   // marca que indica el centro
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
  function setMood(m) { hemi.color.set(m.night ? '#aebbe0' : m.low); hemi.groundColor.set(m.night ? '#7a6a50' : m.ground); hemi.intensity = m.night ? 2.3 : m.hemi * .95; sun.color.set(m.sun); sun.intensity = m.night ? .5 : m.si * .8; }
  function update(dt, s) {
    moveHands(dt, s.angle); gauges(s); camera.rotation.y = -s.look; camera.position.set(-s.roll * .45, -s.y * .25, -s.pitch * .8);   // la cabeza se balancea con las inercias
    const [x, y, z] = s.sunDir, c = Math.cos(s.h), q = Math.sin(s.h); sun.position.set(-x * c + z * q, y, -(x * q + z * c));   // sol visto desde el autobús
    const a = s.rain ? (Math.sin(s.clock * 3.4) * .5 + .5) * 1.5 : 0; wipers.forEach(p => p.rotation.z = 1.5 - a);
  }
  return { scene, camera, mirrors, aimMirror, PITCH, frame, update, setMood, hands, reset: () => { last = 0; hands.forEach(h => Object.assign(h, { o: 0, re: 0, idle: 0 })); } };
})();
