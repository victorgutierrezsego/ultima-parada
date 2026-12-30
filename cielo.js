'use strict';
/* Cielo vivo: la hora avanza (un día dura 12 minutos), el sol y la luna cruzan el cielo y el tiempo cambia poco a poco */
const crearCielo = ({ scene, sun, hemi, sky, skyGeo, clouds, sea, rain, rainMax, facadeMats, glow, groundMat, clamp, lerp, calm, trueno }) => {
  const P = (h, top, low, luz, si, he, suelo, mar, nube, fach, dark, near, far) => ({ h, dark, si, he, near, far, c: [top, low, luz, suelo, mar, nube, fach].map(q => new THREE.Color(q)) });
  const noche = ['#0b1430', '#2b3a5c', '#8fa8e8', .9, 1.25, '#33415c', '#122a48', '#26324f', '#ffffff', 1, 70, 340], dia = ['#3f9fd8', '#cdeaf0', '#fff3d6', 2.9, 1.7, '#b9ab94', '#2b9fc0', '#ffffff', '#000000', 0, 120, 560];
  const KEYS = [P(0, ...noche), P(4.8, ...noche),
    P(5.7, '#27356b', '#8d7f9f', '#ffb890', 0, 1.25, '#5d5a70', '#2f4a78', '#8c7898', '#a59a88', .6, 80, 380),
    P(6.7, '#6f95d0', '#ffd3b4', '#ffc596', 1.9, 1.6, '#a08c86', '#6f94b8', '#ffe2cf', '#4a3d30', .12, 90, 460),
    P(8.6, ...dia), P(16.6, ...dia),
    P(18.8, '#5a6fb0', '#ffc39a', '#ffb070', 2.7, 1.65, '#a0807c', '#6d86ac', '#ffd9bd', '#554433', .05, 100, 480),
    P(20.3, '#2f3a78', '#d58a86', '#ff9a78', 0, 1.25, '#6d5a70', '#454f80', '#a87a90', '#c0b098', .55, 85, 420),
    P(21.4, ...noche), P(24, ...noche)];
  const CLIMAS = { despejado: [.1, 0, 0], nublado: [.85, 0, .1], lluvia: [1, .65, .18], tormenta: [1, 1, .28], niebla: [.55, 0, 1] };
  const FIJO = { sol: 'despejado', lluvia: 'lluvia', niebla: 'niebla' };
  const M = { c: Array.from({ length: 7 }, () => new THREE.Color()), dir: [0, 1, 0], horaH: 12, nubes: .1, lluvia: 0, niebla: 0, wet: 0, dark: 0, luces: 0, night: false, clima: 'despejado', flash: 0 };
  [M.top, M.low, M.sun, M.ground, M.mar, M.nube, M.fach] = M.c;
  const tmp = new THREE.Color(), gris = new THREE.Color(), blanco = new THREE.Color('#fff'); let left = 60, bolt = 0;
  // Sol, luna y estrellas, pegados a la bóveda
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.17, 'rgba(255,255,255,1)'); r.addColorStop(.21, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const astro = (size, color, map) => { const m = new THREE.Mesh(map ? new THREE.PlaneGeometry(size, size) : new THREE.CircleGeometry(size, 24), new THREE.MeshBasicMaterial({ color, map: map || null, transparent: true, fog: false, depthWrite: false })); m.renderOrder = -1; sky.add(m); return m; };
  const solM = astro(190, '#fff', halo), luna = astro(17, '#eef2ff');
  const sg = new THREE.BufferGeometry(), sp = []; for (let k = 0; k < 320; k++) { const a = Math.random() * 6.2832, y = .05 + .95 * Math.random(), r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 575, y * 575, Math.sin(a) * r * 575); } sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#dfe8ff', size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); stars.frustumCulled = false; stars.renderOrder = -1; sky.add(stars);
  const arco = t => { const a = Math.PI * t; return [Math.cos(a) * 82, Math.sin(a) * 76, lerp(-42, 36, t)]; };

  function aplicar() {
    const H = M.horaH; let k = 1; while (KEYS[k].h < H) k++; const A = KEYS[k - 1], B = KEYS[k], t = (H - A.h) / (B.h - A.h);
    A.c.forEach((c, i) => M.c[i].lerpColors(c, B.c[i], t)); M.dark = lerp(A.dark, B.dark, t); let near = lerp(A.near, B.near, t), far = lerp(A.far, B.far, t), si = lerp(A.si, B.si, t), he = lerp(A.he, B.he, t);
    // Nubes: apagan el sol y lo vuelven todo gris. Niebla: el cielo se funde con el horizonte
    const n = clamp((M.nubes - .2) / .8, 0, 1), f = M.niebla; const l = M.low.r * .3 + M.low.g * .55 + M.low.b * .15; gris.setRGB(l * .86, l * .92, l); M.low.lerp(gris, .78 * Math.max(n, f)); M.top.lerp(tmp.copy(gris).multiplyScalar(.62), .88 * n); M.top.lerp(M.low, .9 * f);
    M.nube.lerp(tmp.copy(gris).multiplyScalar(.78), .85 * n); M.mar.lerp(tmp.copy(gris).multiplyScalar(.5), .6 * n); M.sun.lerp(blanco, .5 * n);
    M.si = si * (1 - .74 * n) * (1 - .55 * f); M.hemi = he * (1 - .1 * n) * (1 - .22 * M.lluvia); far *= 1 - .3 * M.lluvia; near = lerp(near, 4, f); far = lerp(far, 150, f);
    M.luces = clamp(Math.max(M.dark * 1.5 - .2, M.lluvia * .8, f * .9), 0, 1); M.night = M.dark > .5; M.fog = [near, far];
    const de = H > 5.7 && H < 20.3, q = arco(de ? (H - 5.7) / 14.6 : ((H + 24 - 20.3) % 24) / 9.4); M.dir[0] = q[0]; M.dir[1] = Math.max(q[1], 30); M.dir[2] = q[2];
    const len = Math.hypot(...q); for (const [m, on] of [[solM, de], [luna, !de]]) { m.visible = on && n < .97; if (on) { m.position.set(q[0], q[1], q[2]).multiplyScalar(560 / len); m.lookAt(sky.getWorldPosition(new THREE.Vector3())); m.material.opacity = (1 - n) * (1 - f * .8); } } solM.material.color.copy(M.sun).lerp(blanco, .35);
    stars.material.opacity = clamp(M.dark * 1.6 - .6, 0, 1) * (1 - n) * (1 - f); stars.visible = stars.material.opacity > .02;
    const p = skyGeo.attributes.position, col = skyGeo.attributes.color; for (let i = 0; i < p.count; i++) { tmp.lerpColors(M.low, M.top, clamp(p.getY(i) / 330, 0, 1)); col.setXYZ(i, tmp.r, tmp.g, tmp.b); } col.needsUpdate = true;
    scene.fog.color.copy(M.low); scene.fog.near = near; scene.fog.far = far; hemi.color.copy(M.low).lerp(blanco, .4); hemi.groundColor.copy(M.ground); sun.color.copy(M.sun); sun.intensity = M.si;
    tmp.copy(M.fach).lerp(blanco, .5 * Math.max(n * .5, f * .6) * (1 - M.dark)); facadeMats.forEach(m => m.emissive.copy(tmp)); clouds.userData.m.color.copy(M.nube); clouds.userData.m.opacity = .85 * (1 - f * .7); sea.material.color.copy(M.mar);
    glow.visible = M.luces > .05; glow.children[0].material.opacity = M.luces; groundMat.color.setScalar(1 - .3 * M.wet); groundMat.specular.setScalar(.3 * M.wet);
    rain.visible = M.lluvia > .02; rain.geometry.setDrawRange(0, 2 * Math.round(rainMax * clamp(M.lluvia, 0, 1))); rain.material.opacity = lerp(.62, .42, M.dark); luzRayo();
  }
  const luzRayo = () => { hemi.intensity = M.hemi + M.flash * 1.5; };
  function siguiente() {
    const r = Math.random(), a = M.clima; M.clima = a === 'despejado' ? r < .4 ? 'nublado' : r < .78 ? 'lluvia' : 'niebla' : a === 'nublado' ? r < .4 ? 'despejado' : r < .72 ? 'lluvia' : 'tormenta' : a === 'lluvia' ? r < .3 ? 'tormenta' : r < .6 ? 'nublado' : 'despejado' : r < .65 ? 'despejado' : 'nublado';
    left = M.clima === 'despejado' ? 80 + Math.random() * 90 : 50 + Math.random() * 50; return M.clima;
  }
  /* Avanza el tiempo. Devuelve el nombre del clima cuando cambia */
  function paso(dt, avanza, modo) {
    if (avanza) M.horaH = (M.horaH + dt / 30) % 24; let nuevo = null;
    if (FIJO[modo]) { if (M.clima !== FIJO[modo]) nuevo = M.clima = FIJO[modo]; } else if ((left -= dt) < 0) nuevo = siguiente();
    const T = CLIMAS[M.clima], v = dt / 13, ir = (a, b) => a + clamp(b - a, -v, v); M.nubes = ir(M.nubes, T[0]); M.lluvia = ir(M.lluvia, M.nubes > .6 || T[1] < M.lluvia ? T[1] : M.lluvia); M.niebla = ir(M.niebla, T[2]);
    M.wet = clamp(M.wet + (M.lluvia > .15 ? M.lluvia * dt / 9 : -dt / 45), 0, 1);
    if (M.lluvia > .85 && Math.random() < dt / 11 && bolt <= 0) { bolt = 5; M.flash = calm ? 0 : 1; trueno(.5 + Math.random() * 1.8); } bolt -= dt; if (M.flash > 0) { M.flash = Math.max(0, M.flash - dt * 3); luzRayo(); }
    return nuevo;
  }
  function poner(hora, clima) { M.horaH = hora; M.clima = clima || 'despejado'; [M.nubes, M.lluvia, M.niebla] = CLIMAS[M.clima]; M.wet = M.lluvia ? 1 : 0; M.flash = 0; left = 55 + Math.random() * 50; aplicar(); }
  return { M, FIJO, paso, poner, aplicar };
};
