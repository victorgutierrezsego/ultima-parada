'use strict';
/* Modelos de los autobuses: carrocería con pasos de rueda, lunas transparentes, interior, faros, puertas y rotulación.
   Eje z hacia delante, x hacia la izquierda, y desde el suelo. Todo cabe en una pieza por material */
const crearAutobuses = ({ Merge, BALL, canvasTex }) => {
  const W = 2.5, SIDE = W / 2, B = .1;
  const phong = (color, o = {}) => new THREE.MeshPhongMaterial({ color, shininess: 40, specular: '#555', ...o });
  const trimMat = phong('#fff', { vertexColors: true, shininess: 25, specular: '#333' }), insideMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const shapeOf = pts => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath(); return s; };
  /* Perfil visto de lado (z, y) convertido en volumen de w metros de ancho con cantos suaves */
  const slab = (m, pts, w, col = '#fff', b = B) => m.add(new THREE.ExtrudeGeometry(shapeOf(pts), { depth: w - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 5 }).translate(0, 0, b - w / 2).rotateY(-Math.PI / 2), col);
  const plate = (m, pts, x, t = .03, col = '#fff') => m.add(new THREE.ExtrudeGeometry(shapeOf(pts), { depth: t, bevelEnabled: false }).translate(0, 0, -x - t / 2).rotateY(-Math.PI / 2), col);
  const cyl = (m, r, w, x, y, z, col, n = 16) => m.add(new THREE.CylinderGeometry(r, r, w, n).rotateZ(Math.PI / 2), col, x, y, z);
  const disc = (m, r, t, x, y, z, col, n = 16) => m.add(new THREE.CylinderGeometry(r, r, t, n).rotateX(Math.PI / 2), col, x, y, z);

  /* Llantas: 0 de serie, 1 deportivas, 2 doradas, 3 lenticulares cromadas */
  function wheelGeo(r, llanta = 0) {
    const m = new Merge(), [aro, fondo, radio, cubo] = [['#c9cfd2', '#8d979b', '#eef1f2', '#dfe3e4'], ['#23282b', '#0e1113', '#f2f5f6', '#d92b34'], ['#d9a93a', '#5a4215', '#f2cc66', '#ffe9a8'], ['#e6ebed', '#c6ced1', '#ffffff', '#7e898d']][llanta] || [];
    cyl(m, r, .3, 0, 0, 0, '#1a1d1f', 20); cyl(m, r * (llanta ? .7 : .64), .31, 0, 0, 0, aro, 20); if (llanta !== 3) cyl(m, r * (llanta ? .61 : .5), .32, 0, 0, 0, fondo, 16); cyl(m, r * .22, .37, 0, 0, 0, cubo, 10);
    if (llanta === 3) { cyl(m, r * .55, .335, 0, 0, 0, radio, 20); cyl(m, r * .42, .345, 0, 0, 0, fondo, 20); }
    else for (let k = 0, n = llanta === 1 ? 5 : llanta === 2 ? 12 : 8; k < n; k++) { const a = k * 2 * Math.PI / n; m.add(new THREE.BoxGeometry(.34, llanta === 1 ? r * .56 : .05, llanta === 1 ? .11 : llanta ? .03 : .05).translate(0, r * .37, 0).rotateX(a), radio); if (llanta === 2) m.add(new THREE.BoxGeometry(.34, r * .5, .03).translate(0, r * .36, 0).rotateX(a), radio); if (!llanta) m.add(new THREE.BoxGeometry(.315, .07, .07).translate(0, r * .56, 0).rotateX(a + .39), '#2b3033'); }
    return m.mesh(trimMat).geometry;
  }
  /* Un tramo de carrocería. o: { zb, zf, axles, sill, top, rake, wr, front, rear, spec, paint } */
  function shell(o) {
    const { zb, zf, axles, sill, top, rake, wr, spec, front, rear, accent } = o, P = { paint: new Merge(), trim: new Merge(), glass: new Merge(), inside: new Merge(), head: new Merge(), brake: new Merge(), bl0: new Merge(), bl1: new Merge() };
    const { paint, trim, glass, inside } = P, roof0 = top - .34, yb = .34 + B, L = zf - zb, deck = spec.deck, bonnet = front && spec.nose ? spec.nose : 0, winTop = front ? roof0 - .02 : roof0, zc = zf;   // zc: cara delantera de la cabina
    // Bajos con pasos de rueda
    const pts = [[zb + B, yb + (rear ? .14 : 0)], [zb + B + .5, yb]], r = wr + .1 + B, dip = Math.asin(Math.min(.9, (wr - yb) / r));
    for (const w of [...axles].sort((a, b) => a - b)) { if (w > zf) continue; for (let k = 0; k <= 12; k++) { const t = Math.PI + dip - (Math.PI + 2 * dip) * k / 12; pts.push([w + r * Math.cos(t), wr + r * Math.sin(t)]); } }
    pts.push([zf - B, yb], [zf - B, sill - B], [zb + B, sill - B]); slab(paint, pts, W);
    trim.box(0, .5, (zb + zf) / 2, 1.7, .5, L - .4, '#15191b'); inside.box(0, sill + .005, (zb + zf) / 2, W - .3, .03, L - .4, '#4c5458');
    // Techo redondeado, y entrepiso si es de dos pisos
    const zr = zf - rake; slab(paint, [[zb + .16, roof0 + .16], [zr - .16, roof0 + .16], [zr - .16, top - .2], [zr - .3, top - .16], [zb + .3, top - .16], [zb + .16, top - .2]], W, '#fff', .16);
    const bands = deck ? [[sill, 2.34], [2.8, roof0]] : [[sill, roof0]]; if (deck) slab(paint, [[zb + B, 2.34 + B], [zf - B, 2.34 + B], [zf - B, 2.8 - B], [zb + B, 2.8 - B]], W);
    // Lunas laterales, montantes y molduras
    bands.forEach(([y0, y1], n) => {
      const k = y => zf - rake * Math.max(0, (y - sill) / (roof0 - sill)) - .06, H = y1 - y0;
      for (const s of [-1, 1]) {
        plate(glass, [[zb + .1, y0 - .02], [k(y0), y0 - .02], [k(y1), y1 + .02], [zb + .1, y1 + .02]], s * 1.2);
        if (front) plate(paint, [[k(y0) - .16, y0 - .03], [k(y0) + .02, y0 - .03], [k(y1) + .02, y1 + .03], [k(y1) - .16, y1 + .03]], s * 1.21, .06);
        if (rear) plate(paint, [[zb + .06, y0 - .03], [zb + (n ? .5 : spec.solid || .75), y0 - .03], [zb + (n ? .3 : .45), y1 + .03], [zb + .06, y1 + .03]], s * 1.215, .06);
        const c = Math.max(2, Math.round(L / 1.55)); for (let q = 1; q < c; q++) trim.box(s * 1.205, y0 + H / 2, zb + .3 + q * (k(y1) - zb - .5) / c, .05, H, .07, '#14191c');
        trim.box(s * 1.215, y1 - .05, (zb + k(y1)) / 2, .03, .13, k(y1) - zb - .2, '#14191c'); trim.box(s * 1.215, y0 + .02, (zb + k(y0)) / 2, .035, .06, k(y0) - zb - .2, '#14191c');
        if (H > 1.1) for (let q = 0; q < c; q += 2) trim.box(s * 1.222, y1 - .38, zb + .3 + (q + .5) * (k(y1) - zb - .5) / c, .02, .025, (L - .5) / c - .12, '#59666c');   // ventanillas practicables
      }
      if (front) { const a = Math.atan((k(y0) - k(y1)) / H), l = H / Math.cos(a); glass.add(new THREE.BoxGeometry(W - .3, l, .03).rotateX(-a), '#fff', 0, (y0 + y1) / 2, (k(y0) + k(y1)) / 2 + .02); trim.add(new THREE.BoxGeometry(.05, l, .03).rotateX(-a), '#14191c', 0, (y0 + y1) / 2, (k(y0) + k(y1)) / 2 + .03); }
      if (rear) glass.box(0, (y0 + y1) / 2 + .04, zb + .09, W - .34, H - .1, .03, '#fff'); if (rear && !deck) paint.box(0, y0 + .12, zb + .09, W - .3, .26, .06, '#fff');
      // Interior: asientos, barras y luces
      const y = n ? 2.82 : sill, zz = front ? k(y0) - (n ? 1 : 2.5) : zf - .7, urban = !['autocar', 'rural'].includes(spec.id);
      for (let z = zb + .85; z < zz; z += .88) for (const x of [-.88, -.46, .46, .88]) { inside.box(x, y + .32, z, .38, .62, .1, spec.seat || '#2f6f9f'); inside.box(x, y + .7, z, .24, .16, .08, spec.seat2 || '#24587f'); }
      if (urban) for (let z = zb + 1.7; z < zz; z += 1.76) for (const x of [-.24, .24]) inside.box(x, (y0 + y1) / 2, z, .035, H, .035, '#f0b429');
      inside.box(0, y1 - .03, (zb + zz) / 2, .5, .03, L - 2, '#fff7da');
    });
    if (front) {   // conductor y volante
      const z = zf - 1.15, y = sill; inside.box(.62, y + .28, z, .46, .56, .28, '#2b4d86'); inside.add(BALL, '#d9a077', .62, y + .74, z + .02, 0, .15, .18, .16); inside.box(.62, y + .9, z, .32, .07, .34, '#1f3350'); inside.box(.62, y + .3, z - .22, .5, .9, .12, '#2a3135'); inside.add(new THREE.TorusGeometry(.24, .025, 6, 18).rotateX(-1.1), '#111', .62, y + .22, z + .5);
      inside.box(0, sill + .06, zf - .4, W - .4, .16, .4, '#20272a');
    }
    if (front && !bonnet) {
      const z = zf + .005, y = sill, ev = spec.id === 'electrico';
      trim.box(0, y - .16, z, W - .34, .3, .03, '#12171a'); trim.box(0, .5, z - .02, W - .16, .24, .12, '#1c2225'); trim.box(0, .66, z + .01, W - .5, .035, .07, '#aeb7bb');
      if (!ev) for (let q = 0; q < 3; q++) trim.box(0, .74 + q * .07, z + .005, .95, .03, .03, '#23292c');
      for (const s of [-1, 1]) { trim.box(s * .86, .86, z, .56, .26, .04, '#12171a'); if (ev) P.head.box(s * .8, .93, z + .02, .7, .045, .03, '#fff'); else disc(P.head, .095, .04, s * .98, .86, z + .02, '#fff'); disc(P.head, .08, .04, s * .75, .85, z + .02, '#fff'); if (!ev) P.head.box(s * .86, .985, z + .02, .54, .022, .02, '#fff'); (s > 0 ? P.bl0 : P.bl1).box(s * 1.1, .84, z, .07, .2, .05, '#fff'); disc(P.head, .055, .03, s * .9, .5, z + .045, '#fff'); }
      if (ev) P.head.box(0, .93, z + .02, .9, .03, .03, '#fff'); disc(trim, .13, .03, 0, y - .16, z + .03, '#f2c230'); disc(trim, .08, .035, 0, y - .16, z + .035, '#12171a');
      trim.box(0, .47, z + .05, .52, .12, .02, '#f7f7f2');
      for (const x of [-.55, .5]) trim.add(new THREE.BoxGeometry(.95, .03, .03).rotateZ(.12), '#0f1214', x, sill + .1, zf - .02);
    }
    if (bonnet) {   // morro clásico con parrilla y faros redondos
      const z = zf + bonnet, h = sill + .02; const q = [[zf - .3, .75], [axles[axles.length - 1] - r, .75]]; for (let k = 0; k <= 10; k++) { const t = Math.PI - Math.PI * k / 10; q.push([axles[axles.length - 1] + r * Math.cos(t), Math.max(.75, wr + r * Math.sin(t))]); } q.push([z - B, .75], [z - B, h - .42], [z - .3, h - .22], [zf - .3, h]);
      slab(paint, q.map(([a, b]) => [a, b]), 1.96, '#fff'); for (const s of [-1, 1]) { plate(paint, Array.from({ length: 11 }, (_, k) => { const t = Math.PI * k / 10; return [axles[axles.length - 1] + (r + .1) * Math.cos(t), wr + (r + .02) * Math.sin(t)]; }).concat(Array.from({ length: 11 }, (_, k) => { const t = Math.PI - Math.PI * k / 10; return [axles[axles.length - 1] + (r - .12) * Math.cos(t), wr + (r - .16) * Math.sin(t)]; })), s * 1.06, .4); disc(trim, .2, .12, s * .74, .98, z + .02, '#cfd5d7'); disc(P.head, .16, .05, s * .74, .98, z + .07, '#fff'); (s > 0 ? P.bl0 : P.bl1).box(s * .98, 1.2, z - .1, .14, .1, .1, '#fff'); trim.box(s * 1, h - .3, zf + bonnet * .5, .02, .16, .6, '#20262a'); }
      trim.box(0, .95, z + .02, .92, .6, .05, '#14191c'); for (let k = 0; k < 6; k++) trim.box(0, .73 + k * .09, z + .05, .9, .035, .03, '#cfd5d7'); trim.box(0, .52, z + .1, 2.3, .2, .14, '#c9cfd2'); for (const s of [-1, 1]) trim.box(s * .45, .82, z + .14, .07, .75, .07, '#c9cfd2'); trim.box(0, .52, z + .18, .5, .11, .02, '#f7f7f2');
    }
    if (rear) {
      const z = zb - .005; trim.box(0, .5, z + .02, W - .16, .24, .12, '#1c2225'); trim.box(0, .92, z, 1.35, .36, .03, '#12171a'); for (let q = 0; q < 5; q++) trim.box(0, .79 + q * .07, z - .012, 1.25, .03, .03, '#2f373b'); trim.box(0, .5, z - .05, .52, .12, .02, '#f7f7f2');
      for (const s of [-1, 1]) { trim.box(s * 1.02, 1, z, .24, .68, .03, '#12171a'); P.brake.box(s * 1.02, 1.14, z - .015, .17, .32, .03, '#fff'); (s > 0 ? P.bl0 : P.bl1).box(s * 1.02, .9, z - .015, .17, .13, .03, '#fff'); trim.box(s * 1.02, .75, z - .015, .17, .1, .03, '#e8ecec'); if (!deck) P.brake.box(s * .9, top - .12, z + .14, .2, .06, .05, '#fff'); }
    }
    // Remates del techo según el modelo
    const Z = (zb + zf) / 2, up = (z, w, h, l, c, m = paint) => m.box(0, top + h / 2 - .04, z, w, h, l, c);
    if (spec.id === 'electrico') { up(Z - .4, 2.1, .36, L - 2.6, '#fff'); up(Z - .4, 1.7, .4, L - 3.4, '#2b3438', trim); for (const s of [-1, 1]) trim.box(s * 1.258, sill - .06, Z, .012, .05, L - .3, '#38e08a'); }
    else if (spec.id === 'rural') { for (const s of [-1, 1]) { trim.box(s * 1, top + .3, Z - .3, .05, .05, L - 1.6, '#cfd5d7'); for (let k = -2; k <= 2; k++) trim.box(s * 1, top + .13, Z - .3 + k * (L - 1.7) / 4, .05, .36, .05, '#cfd5d7'); } for (let k = -2; k <= 2; k++) trim.box(0, top + .1, Z - .3 + k * (L - 1.7) / 4, 2, .05, .05, '#cfd5d7');
      [[-.4, 1.4, .9, .4, .9, '#8a5a34'], [.45, .7, .8, .5, .7, '#3f6f63'], [-.35, .1, .9, .3, 1, '#b98a54'], [.4, -.7, .9, .55, .9, '#a83a3a'], [-.4, -1.4, .8, .4, .8, '#51707d']].forEach(([x, z, w, h, d, c]) => trim.box(x, top + .13 + h / 2, Z - .3 + z, w, h, d, c)); if (rear) { disc(trim, .5, .2, -.55, 1.75, zb - .1, '#1a1d1f', 18); disc(trim, .28, .22, -.55, 1.75, zb - .11, '#c9cfd2'); for (let y = .9; y < top; y += .32) trim.box(.75, y, zb - .1, .45, .04, .04, '#cfd5d7'); for (const x of [.53, .97]) trim.box(x, (top + .8) / 2, zb - .1, .04, top - .7, .04, '#cfd5d7'); } }
    else if (!deck) { up(Z - L * .18, 1.75, .3, Math.min(2.9, L * .3), '#f1f0ea', trim); up(Z - L * .18, 1.4, .33, Math.min(2, L * .2), '#2b3438', trim); if (L > 7) up(Z + L * .25, 1.3, .2, 1.2, '#f1f0ea', trim); }
    if (spec.id === 'autocar') for (const s of [-1, 1]) for (let q = 0; q < 3; q++) { const z = -1.45 + q * 1.3; if (axles.some(w => Math.abs(w - z) < 1.3)) continue; trim.box(s * 1.252, .98, z, .012, .95, .025, '#22282b'); trim.box(s * 1.252, .98, z + 1.2, .012, .95, .025, '#22282b'); trim.box(s * 1.26, 1.25, z + .6, .02, .05, .22, '#cfd5d7'); }
    if (front) for (const s of [-1, 1]) {   // retrovisores
      if (spec.id === 'autocar') { trim.box(s * 1.18, top - .42, zr + .28, .08, .08, .62, '#14191c'); trim.box(s * 1.3, top - .78, zr + .56, .3, .72, .14, '#14191c'); } else { const y = (deck ? 2.34 : roof0) - .12; trim.box(s * 1.36, y, zf - (deck ? 0 : rake) + .06, .32, .06, .06, '#14191c'); trim.box(s * 1.52, y - .34, zf - (deck ? 0 : rake) + .1, .24, .62, .13, '#14191c'); }
    }
    return P;
  }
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
      g.fillStyle = s === 'recto' ? accent : accent; g.textAlign = 'center'; g.font = `800 italic ${Math.round(.3 * K)}px "Barlow Condensed","Arial Narrow",Arial`; const mid = axles.length < 2 ? axles[0] + 2.2 : side < 0 ? .16 + axles[1] / 2 - .35 : .4, wide = side < 0 ? 1.75 : 3.6;   // a la derecha, entre la puerta y la rueda
      if (s !== 'ola') g.fillText(spec.id === 'electrico' ? 'ÚLTIMA PARADA ELÉCTRICO' : 'ÚLTIMA PARADA', X(mid), sill > 1.7 ? Y(sill - .34) : Y(y0 + H * (s === 'recto' ? .38 : .32)), wide * K); else { g.fillStyle = accent; g.fillText('ÚLTIMA PARADA', X(mid), Y(sill - .32), Math.min(wide, 3) * K); }
      g.font = `700 ${Math.round(.17 * K)}px Arial`; g.fillText(spec.num || '101', X(zf - .5), Y(sill - .24));
      g.globalCompositeOperation = 'destination-out'; for (const a of axles) { g.beginPath(); g.arc(X(a), Y(wr), (wr + .105) * K, 0, 7); g.fill(); }
    }, false);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L - .24, H - .2), new THREE.MeshPhongMaterial({ map: t, transparent: true, depthWrite: false, shininess: 40, specular: '#444', polygonOffset: true, polygonOffsetFactor: -1 })); const fu = .12 / L, fv = .1 / H, uv = m.geometry.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, uv.getX(k) ? 1 - fu : fu, uv.getY(k) ? 1 - fv : fv);
    m.position.set(side * 1.2535, y0 + H / 2, (zb + zf) / 2); m.rotation.y = side * Math.PI / 2; m.receiveShadow = true; return m;
  }
  const MATS = { trim: trimMat, inside: insideMat };
  function assemble(P, mats, G) { for (const k in P) if (P[k].p.length) { const m = P[k].mesh(mats[k] || MATS[k], !['glass', 'inside', 'head', 'brake', 'bl0', 'bl1'].includes(k)); if (k === 'glass') m.renderOrder = 2; G.add(m); } }

  /* mats: paint, glass, head, brake, bl0, bl1. Devuelve piezas ya montadas */
  function make(spec, color, white, sign, mats) {
    const G = new THREE.Group(), wheels = [], doors = [], L = spec.len, wr = spec.wr || .48, wl = spec.base ? spec.base / 2 : L * .27, sill = spec.sill || 1.36, top = spec.h + .3, rake = spec.rake || .12;
    const c = new THREE.Color(color), accent = white ? '#d92b34' : '#fdf9ee', dark = white ? '#23323a' : '#' + c.clone().multiplyScalar(.42).getHexString(), o = { zb: -L / 2, zf: L / 2 - (spec.nose || 0), axles: [-wl, wl], sill, top, rake, wr, spec, front: true, rear: !spec.tail, accent, dark };
    assemble(shell(o), mats, G); for (const s of [-1, 1]) G.add(decal(o, s));
    // Letreros luminosos
    const signTex = canvasTex(512, 72, (g, w, h) => { g.fillStyle = '#0e1214'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb52e'; g.font = '700 54px "Barlow Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.fillText(sign, w / 2, 55, w - 24); }, false), sm = new THREE.MeshBasicMaterial({ map: signTex });
    const board = (P, w, y, z, back) => { const a = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .15), sm); a.position.set(0, y, z); if (back) a.rotation.y = Math.PI; P.add(a); };
    const zs = o.zf - (spec.deck ? 0 : rake) + .06; board(G, 2.05, spec.deck ? 2.57 : top - .5, zs + (spec.deck ? .02 : rake * .14), false);
    // Puertas en el lado derecho (-x)
    const dz = [o.zf - .82, spec.tail ? -.2 : -.4], doorY = sill > 1.5 ? 1.62 : 1.5, dh = Math.min(2.1, top - .5 - .5);
    const box = (P, mat, x, y, z, w, h, d) => { const m = new THREE.Mesh(BOXG, mat); m.position.set(x, y, z); m.scale.set(w, h, d); P.add(m); return m; }, dm = new THREE.MeshLambertMaterial({ color: '#12171a' });
    for (const z of dz) { box(G, dm, -1.255, doorY, z, .03, dh + .04, 1.16); for (const q of [-1, 1]) { const g = new THREE.Group(); g.position.set(-1.29, doorY, z + q * .285); box(g, dm, 0, 0, 0, .04, dh, .55); box(g, mats.paint, -.012, -dh / 2 + .16, 0, .035, .28, .5); const w = box(g, mats.glassy, -.014, .14, 0, .035, dh - .5, .44); w.userData.k = 1; G.add(g); doors.push({ g, z: z + q * .285, q }); } }
    const wg = wheelGeo(wr, spec.llanta), wheel = (P, x, z, front) => { const pivot = new THREE.Group(), spin = new THREE.Mesh(wg, trimMat); pivot.add(spin); pivot.position.set(x, wr, z); P.add(pivot); wheels.push({ pivot, spin, front, r: wr }); };
    let tail = null, rings = [];
    if (spec.tail) {   // segundo cuerpo, con el origen en la articulación, y fuelle
      tail = new THREE.Group(); const t = { ...o, zb: -spec.tail - .25, zf: -.25, axles: [-spec.axle], front: false, rear: true, rake: 0 }; assemble(shell(t), mats, tail); for (const s of [-1, 1]) tail.add(decal(t, s)); board(tail, 1.7, top - .52, t.zb + .06, true);
      { const z = -1.5; box(tail, dm, -1.255, doorY, z, .03, dh + .04, 1.16); for (const q of [-1, 1]) box(tail, mats.glassy, -1.275, doorY + .1, z + q * .285, .03, dh - .4, .46); }
      for (let k = 0; k < 7; k++) { const r = new THREE.Mesh(BOXG, k % 2 ? dm : new THREE.MeshLambertMaterial({ color: '#3a4348' })); r.scale.set(W - (k % 2 ? .24 : .12), top - .66, .1); r.position.y = (top + .4) / 2 - .04; rings.push(r); G.add(r); }
      for (const x of [-1.06, 1.06]) wheel(tail, x, -spec.axle, false);
    } else board(G, 1.7, spec.deck ? 2.57 : top - .54, -L / 2 + .06 - (spec.deck ? .075 : 0), true);
    return { G, tail, rings, wheels, doors, signTex, wl, wheel };
  }
  const BOXG = new THREE.BoxGeometry(1, 1, 1);
  return { make, BOXG };
};
