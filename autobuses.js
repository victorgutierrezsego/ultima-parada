'use strict';
/* Monta los autobuses con las piezas modeladas en Blender (blender/autobuses.py) y les añade rotulación, letreros, puertas y ruedas.
   Eje z hacia delante, x hacia la izquierda, y desde el suelo */
const crearAutobuses = ({ canvasTex }) => {
  const W = 2.5;
  const phong = (color, o = {}) => new THREE.MeshPhongMaterial({ color, shininess: 40, specular: '#555', ...o });
  const trimMat = Modelos.reflejo({ vertexColors: true, shininess: 40, specular: '#444' }, .015, .3), insideMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const espejo = Modelos.reflejo({ color: '#1c2224' }, .8, .2);
  /* Rotulación lateral: franjas, nombre y número. Se recortan los pasos de rueda */
  function decal(o, side) {
    const { zb, zf, axles, sill, wr, accent, dark, spec } = o, L = zf - zb, y0 = .34, H = sill - y0, K = 2048 / L;
    const t = canvasTex(2048, Math.round(H * K), (g, w, h) => {
      const X = z => side > 0 ? (zf - z) * K : (z - zb) * K, Y = y => (sill - y) * K, dir = side > 0 ? 1 : -1, q = f => X(zf - f * L);
      const wave = (a, b, c, th) => { g.beginPath(); g.moveTo(q(-.02), Y(a)); g.bezierCurveTo(q(.3), Y(a), q(.42), Y(b), q(.62), Y(b)); g.lineTo(q(1.02), Y(c)); g.lineTo(q(1.02), Y(c - th * 2.2)); g.bezierCurveTo(q(.7), Y(b - th), q(.5), Y(b - th * .8), q(-.02), Y(a - th)); g.closePath(); g.fill(); };
      const s = spec.style || 'ola';
      if (s === 'ola') { g.fillStyle = dark; wave(y0 + .28, y0 + H * .62, y0 + H, .3); g.fillStyle = accent; wave(y0 + .2, y0 + H * .5, y0 + H * .8, .16); }
      else if (s === 'recto') { g.fillStyle = accent; g.fillRect(0, Y(sill - .1), w, .16 * K); g.fillStyle = dark; g.fillRect(0, Y(sill - .32), w, .05 * K); g.fillRect(0, Y(y0 + .16), w, .3 * K); }
      else if (s === 'diagonal') { [[.5, .13, accent], [.66, .05, accent], [.74, .3, dark]].forEach(([f, d, c]) => { g.fillStyle = c; g.beginPath(); g.moveTo(q(f), 0); g.lineTo(q(f + d), 0); g.lineTo(q(f + d + .09), h); g.lineTo(q(f + .09), h); g.fill(); }); }
      g.fillStyle = s === 'recto' ? accent : accent; g.textAlign = 'center'; g.font = `800 italic ${Math.round(.3 * K)}px "Barlow Condensed","Arial Narrow",Arial`; const estrecho = s === 'diagonal' && side > 0 && axles.length > 1, mid = estrecho ? (axles[1] - wr + (zb + zf) / 2) / 2 : axles.length < 2 ? axles[0] + 2.2 : side < 0 ? .16 + axles[1] / 2 - .35 : .4, wide = side < 0 ? 1.75 : estrecho ? axles[1] - wr - (zb + zf) / 2 - .5 : 3.6;   // a la derecha, entre la puerta y la rueda
      if (s !== 'ola') g.fillText(spec.id === 'electrico' ? 'ÚLTIMA PARADA ELÉCTRICO' : 'ÚLTIMA PARADA', X(mid), sill > 1.7 ? Y(sill - .34) : Y(y0 + H * (s === 'recto' ? .38 : .32)), wide * K); else { g.fillStyle = accent; g.fillText('ÚLTIMA PARADA', X(mid), Y(sill - .32), Math.min(wide, 3) * K); }
      g.font = `700 ${Math.round(.17 * K)}px Arial`; g.fillText(spec.num || '101', X(zf - .5), Y(sill - .24));
      g.globalCompositeOperation = 'destination-out'; for (const a of axles) { g.beginPath(); g.arc(X(a), Y(wr), (wr + .112) * K, 0, 7); g.fill(); }
    }, false);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L - .24, H - .2), Modelos.reflejo({ map: t, transparent: true, depthWrite: false, shininess: 90, specular: '#666', polygonOffset: true, polygonOffsetFactor: -1 }, .05, .7)); const fu = .12 / L, fv = .1 / H, uv = m.geometry.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, uv.getX(k) ? 1 - fu : fu, uv.getY(k) ? 1 - fv : fv);
    m.position.set(side * 1.2525, y0 + H / 2, (zb + zf) / 2); m.rotation.y = side * Math.PI / 2; m.receiveShadow = true; return m;
  }
  const MATS = { trim: trimMat, inside: insideMat, mirror: espejo };
  function assemble(name, mats, G) { const P = Modelos.G[name]; for (const k in P) { const m = new THREE.Mesh(P[k], mats[k] || MATS[k]); m.castShadow = k === 'paint' || k === 'trim'; m.receiveShadow = m.castShadow || k === 'inside'; if (k === 'glass') m.renderOrder = 2; G.add(m); } }

  /* mats: paint, glass, head, brake, bl0, bl1. Devuelve piezas ya montadas */
  function make(spec, color, white, sign, mats) {
    const G = new THREE.Group(), wheels = [], doors = [], L = spec.len, wr = spec.wr || .48, wl = spec.base ? spec.base / 2 : L * .27, [ws, rake, sill] = Modelos.FORMA[spec.id], top = spec.h + .3;
    const c = new THREE.Color(color), accent = white ? '#d92b34' : '#fdf9ee', dark = white ? '#23323a' : '#' + c.clone().multiplyScalar(.42).getHexString(), o = { zb: -L / 2, zf: L / 2 - (spec.nose || 0), axles: [-wl, wl], sill, top, rake, wr, spec, front: true, rear: !spec.tail, accent, dark };
    assemble('bus_' + spec.id, mats, G); for (const s of [-1, 1]) G.add(decal(o, s));
    // Letreros luminosos
    const signTex = canvasTex(512, 72, (g, w, h) => { g.fillStyle = '#0e1214'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb52e'; g.font = '700 54px "Barlow Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.fillText(sign, w / 2, 55, w - 24); }, false), sm = new THREE.MeshBasicMaterial({ map: signTex });
    // Los letreros siguen la curva y la caída de la luna
    const board = (P, w, y, zb, back, abajo = sill) => { const a = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .15, 14, 1), sm), p = a.geometry.attributes.position, z0 = back ? zb : o.zf; for (let k = 0; k < p.count; k++) { const x = p.getX(k), Y = y + p.getY(k), c = (Math.abs(x) / 1.24) ** 2.2; p.setXYZ(k, back ? -x : x, Y, back ? z0 + .07 * Math.max(0, (Y - abajo) / (top - abajo)) + c * .05 - .012 : z0 - rake * Math.max(0, (Y - ws) / (top - ws)) ** (rake > .3 ? 1.25 : 1) - c * (spec.nose ? .03 : .1) + .012); } a.geometry.computeVertexNormals(); P.add(a); };
    board(G, 2, spec.deck ? 2.57 : top - .52, 0, false);
    // Puertas en el lado derecho (-x)
    const dz = [o.zf - .82, spec.tail ? -.2 : -.4], doorY = sill > 1.5 ? 1.62 : 1.5, dh = Math.min(2.1, top - .5 - .5);
    const box = (P, mat, x, y, z, w, h, d) => { const m = new THREE.Mesh(BOXG, mat); m.position.set(x, y, z); m.scale.set(w, h, d); P.add(m); return m; }, dm = new THREE.MeshLambertMaterial({ color: '#12171a' });
    for (const z of dz) { box(G, dm, -1.255, doorY, z, .03, dh + .04, 1.16); for (const q of [-1, 1]) { const g = new THREE.Group(); g.position.set(-1.29, doorY, z + q * .285); assemble('hoja_' + spec.id, { ...mats, glass: mats.glassy }, g); G.add(g); doors.push({ g, z: z + q * .285, q }); } }
    const wg = Modelos.G['rueda_' + (spec.llanta || 0)].trim, wheel = (P, x, z, front) => { const pivot = new THREE.Group(), spin = new THREE.Mesh(wg, trimMat); spin.scale.set(1, wr, wr); spin.castShadow = spin.receiveShadow = true; pivot.add(spin); pivot.position.set(x, wr, z); P.add(pivot); wheels.push({ pivot, spin, front, r: wr }); };
    let tail = null, rings = [];
    if (spec.tail) {   // segundo cuerpo, con el origen en la articulación, y fuelle
      tail = new THREE.Group(); const t = { ...o, zb: -spec.tail - .25, zf: -.25, axles: [-spec.axle], front: false, rear: true, rake: 0 }; assemble('bus_' + spec.id + '_cola', mats, tail); for (const s of [-1, 1]) tail.add(decal(t, s)); board(tail, 1.6, top - .5, t.zb, true);
      { const z = -1.5; box(tail, dm, -1.255, doorY, z, .03, dh + .04, 1.16); for (const q of [-1, 1]) box(tail, mats.glassy, -1.275, doorY + .1, z + q * .285, .03, dh - .4, .46); }
      for (let k = 0; k < 7; k++) { const r = new THREE.Mesh(BOXG, k % 2 ? dm : new THREE.MeshLambertMaterial({ color: '#3a4348' })); r.scale.set(W - (k % 2 ? .24 : .12), top - .66, .1); r.position.y = (top + .4) / 2 - .04; rings.push(r); G.add(r); }
      for (const x of [-1.06, 1.06]) wheel(tail, x, -spec.axle, false);
    } else board(G, 1.6, spec.deck ? 2.57 : top - .5, -L / 2, true);
    return { G, tail, rings, wheels, doors, signTex, wl, wheel };
  }
  const BOXG = new THREE.BoxGeometry(1, 1, 1);
  return { make, BOXG };
};
