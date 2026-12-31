'use strict';
/* Modelos hechos en Blender (modelos-*.js, ver la carpeta blender/) y materiales: reflejos del cielo, follaje, fachadas y grano del suelo */
const Modelos = (() => {
  const G = {};
  /* Cada modelo se descomprime la primera vez que se usa */
  function leer(buf, [at0, n, ni, lo, sc, uv, big]) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), N = new Float32Array(n * 3), c = new Float32Array(n * 3), t = new Float32Array(n * 2); let at = at0;
    const P = new Uint16Array(buf, at, n * 3); at += n * 6; const Q = new Int8Array(buf, at, n * 3); at += n * 3; const C = new Uint8Array(buf, at, n * 3); at += n * 3;
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { p[i * 3 + k] = lo[k] + P[k * n + i] / 65535 * sc[k]; N[i * 3 + k] = Q[k * n + i] / 127; c[i * 3 + k] = (C[k * n + i] / 255) ** 2; }
    if (uv) { const V = new DataView(buf, at, n * 4); for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) t[i * 2 + k] = V.getUint16((k * n + i) * 2, true) / 65535 * 4 - 1; at += n * 4; } at = at + 3 & ~3;
    const I = big ? new Uint32Array(buf, at, ni) : new Uint16Array(buf, at, ni), F = (a, k) => new THREE.BufferAttribute(a, k);
    g.setAttribute('position', F(p, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('color', F(c, 3)); g.setAttribute('uv', F(t, 2)); g.setIndex(F(I.slice(), 1)); return g;
  }
  function cargar(head, b64) {
    let buf = null; const datos = () => { if (!buf) { const s = atob(b64), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); buf = u8.buffer; b64 = null; } return buf; };
    for (const name in head) { G[name] = {}; for (const mat in head[name]) { let g = null; Object.defineProperty(G[name], mat, { enumerable: true, get: () => g || (g = leer(datos(), head[name][mat])) }); } }
  }
  const blanco = () => { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = '#999'; g.fillRect(0, 0, 1, 1); return c; };
  function imagen(src, color = true, repetir = true, ini = blanco()) {
    const t = new THREE.Texture(ini); if (color) t.colorSpace = THREE.SRGBColorSpace; if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true;
    const im = new Image(); im.onload = () => { t.dispose(); t.image = im; t.needsUpdate = true; }; im.src = src; return t;
  }

  /* Reflejos: un cubo pequeño que se repinta cara a cara con el cielo de cada momento */
  const cubo = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), env = cubo.texture;
  function entorno(renderer, skyGeo, skyMat, fog) {
    const S = new THREE.Scene(), m = new THREE.MeshBasicMaterial({ fog: false }), s = new THREE.MeshBasicMaterial({ fog: false }), cam = new THREE.CubeCamera(1, 900, cubo); let k = 0;
    S.add(new THREE.Mesh(skyGeo, skyMat)); const g = new THREE.Mesh(new THREE.CircleGeometry(590, 20).rotateX(-Math.PI / 2), s); g.position.y = -3; S.add(g);
    for (let i = 0; i < 16; i++) { const a = i * .3927 + (i % 3) * .08, b = new THREE.Mesh(new THREE.BoxGeometry(24 + i % 4 * 9, 14 + i * 7 % 5 * 8, 20), m); b.position.set(Math.cos(a) * 100, 3, Math.sin(a) * 100); b.rotation.y = -a; S.add(b); }
    const cara = q => { m.color.copy(fog.color).multiplyScalar(.5); s.color.copy(fog.color).multiplyScalar(.3); env.generateMipmaps = q === 5; const t = renderer.getRenderTarget(), au = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(cubo, q); renderer.render(S, cam.children[q]); renderer.setRenderTarget(t); renderer.autoClear = au; };
    cam.coordinateSystem = renderer.coordinateSystem; cam.updateCoordinateSystem(); cam.updateMatrixWorld(true);
    return todo => { if (todo) for (let q = 0; q < 6; q++) cara(q); else if (++k % 5 === 0) cara(k / 5 % 6); };
  }
  const FRES = 'clamp( FR.x + FR.y * pow( 1.0 - saturate( dot( normalize( vViewPosition ), normal ) ), 3.5 ), 0.0, 1.0 )', conFres = v => THREE.ShaderChunk.envmap_fragment.replace(/specularStrength \* reflectivity/g, 'specularStrength * ' + FRES.replace(/FR/g, v));
  /* Material con brillo de Fresnel: de frente refleja poco y de refilón mucho */
  function reflejo(o, base = .06, filo = .9, borroso = 0) {   // borroso: reflejo difuminado, como el del asfalto mojado
    const m = new THREE.MeshPhongMaterial({ envMap: env, combine: THREE.MixOperation, reflectivity: 1, ...o }); m.userData.fres = { value: new THREE.Vector2(base, filo) };
    m.onBeforeCompile = s => { s.uniforms.fres = m.userData.fres; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 fres;').replace('#include <envmap_fragment>', conFres('fres').replace(/textureCube\( envMap, ([^;]+) \);/, (_, v) => `textureCube( envMap, ${v}, ${borroso.toFixed(1)} );`)); }; m.customProgramCacheKey = () => 'fres' + borroso; return m;
  }
  /* Une las piezas de un modelo en una sola malla. pz: cuánto se tiñe, brillo de frente, brillo de refilón y luz propia */
  const PZ = { paint: [1, .05, .7, 0], glass: [0, .2, .8, 0], trim: [0, .0, .12, 0], head: [0, 0, 0, 1], brake: [0, 0, 0, 1], ropa: [1, 0, 0, 0] };
  function unida(name) {
    const L = Object.keys(G[name]).map(k => [k, G[name][k]]), n = L.reduce((a, [, g]) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry(), I = []; let at = 0;
    const A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3) }, pz = new Float32Array(n * 4);
    for (const [k, g] of L) { const q = g.attributes.position.count; for (const a in A) A[a].set(g.attributes[a].array, at * 3); if (k === 'glass') A.color.fill(.012, at * 3, (at + q) * 3); for (let i = 0; i < q; i++) pz.set(PZ[k], (at + i) * 4); for (const i of g.index.array) I.push(i + at); at += q; }
    for (const a in A) out.setAttribute(a, new THREE.BufferAttribute(A[a], 3)); out.setAttribute('pz', new THREE.BufferAttribute(pz, 4)); out.setIndex(I); return out;
  }
  const piezas = new THREE.MeshPhongMaterial({ vertexColors: true, envMap: env, combine: THREE.MixOperation, shininess: 80, specular: '#555' });
  piezas.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 pz; varying vec4 vPz;').replace('#include <color_vertex>', 'vPz = pz; vColor = color;\n#ifdef USE_INSTANCING_COLOR\nvColor *= mix( vec3( 1.0 ), instanceColor, pz.x );\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPz;').replace('#include <envmap_fragment>', conFres('vPz.yz') + '\noutgoingLight = mix( outgoingLight, diffuseColor.rgb, vPz.w );');
  };

  /* Follaje: recorte por transparencia; la luz usa la normal del modelo por las dos caras y las hojas dejan pasar algo de sol */
  const follaje = new THREE.MeshLambertMaterial({ map: imagen('hojas.webp', true, false), vertexColors: true, alphaTest: .38, side: THREE.DoubleSide });
  follaje.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
  /* Fachadas: color, luces de noche y reflejo solo en los cristales */
  function fachadas() {
    const negro = () => { const c = blanco(); c.getContext('2d').fillStyle = '#000'; c.getContext('2d').fillRect(0, 0, 1, 1); return c; };
    return ['fachada0', 'fachada1', 'fachada2', 'tiendas'].map((f, k) => new THREE.MeshLambertMaterial({ map: imagen(f + '.webp'), emissiveMap: imagen(f + '-luz.webp', true, true, negro()), specularMap: imagen(f + '-cristal.webp', false, true, negro()), emissive: '#000', envMap: env, reflectivity: k === 3 ? .16 : .42, combine: THREE.MixOperation, vertexColors: k < 3 }));
  }
  /* Grano del suelo: rompe los colores lisos con ruido a dos escalas según la posición en el mundo */
  let ruido = null;
  function grano(m, fuerza = 1, fino = .42) {
    if (!ruido) {
      const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n), capa = q => { const v = Float32Array.from({ length: q * q }, Math.random); return (x, y) => { const a = x / n * q, b = y / n * q, i = a | 0, j = b | 0, f = t => t * t * (3 - 2 * t), u = f(a - i), w = f(b - j), V = (i, j) => v[(j % q) * q + i % q]; return (V(i, j) * (1 - u) + V(i + 1, j) * u) * (1 - w) + (V(i, j + 1) * (1 - u) + V(i + 1, j + 1) * u) * w; }; }, L = [4, 8, 16, 32, 64].map(capa);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4, a = L[0](x, y) * .4 + L[1](x, y) * .3 + L[2](x, y) * .2 + L[3](x, y) * .1; d.data[k] = 255 * (Math.random() * .6 + L[4](x, y) * .25 + L[3](x, y) * .15); d.data[k + 1] = 255 * Math.min(1, Math.max(0, (a - .5) * 1.9 + .5)); d.data[k + 2] = 0; d.data[k + 3] = 255; }
      g.putImageData(d, 0, 0); ruido = new THREE.CanvasTexture(c); ruido.wrapS = ruido.wrapT = THREE.RepeatWrapping; ruido.anisotropy = 4;
    }
    const antes = m.onBeforeCompile, clave = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => {
      antes.call(m, s, r); s.uniforms.ruido = { value: ruido };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGr;').replace('#include <project_vertex>', '#include <project_vertex>\nvGr = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGr; uniform sampler2D ruido;').replace('#include <color_fragment>', `#include <color_fragment>\n{ float a = texture2D( ruido, vGr * ${fino.toFixed(3)} ).r, b = texture2D( ruido, vGr * .027 ).g, c = texture2D( ruido, vGr.yx * .11 ).g; diffuseColor.rgb *= 1.0 + ${fuerza.toFixed(2)} * ( ( a - .5 ) * .55 + ( b - .5 ) * .34 + ( c - .5 ) * .24 ); }`);
    }; m.customProgramCacheKey = () => clave + 'grano' + fuerza + fino; return m;
  }
  /* Reparte modelos repetidos: una malla por especie y cuadrante */
  function siembra({ scene, FARS, solido }) {
    const S = 160, bags = new Map(), H = new Set(['arbol', 'arbol2', 'pino', 'palmera', 'mata', 'roca', 'cactus']);
    return {
      put(kind, x, y, z, ry = 0, s = 1) { const k = kind + Math.floor(x / S) + ',' + Math.floor(z / S); if (!bags.has(k)) bags.set(k, { kind, l: [] }); bags.get(k).l.push([x, y, z, ry, s]); },
      fin() {
        const Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4();
        for (const { kind, l } of bags.values()) {   // árboles: modelo completo hasta 120 m y ligero más allá
          const h = H.has(kind), lig = G[kind + '_l'], mat = h ? follaje : solido, m = new THREE.InstancedMesh(h ? G[kind].hojas : G[kind].todo, mat, l.length); let cx = 0, cz = 0, R = 0;
          l.forEach(([x, y, z, ry, s], i) => { cx += x / l.length; cz += z / l.length; m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(U, ry), W.set(s, s, s))); }); for (const [x, , z] of l) R = Math.max(R, Math.hypot(x - cx, z - cz));
          m.castShadow = kind !== 'mata'; m.receiveShadow = !h; m.computeBoundingSphere(); scene.add(m); const corte = 75 + R; FARS.push([m, cx, cz, lig ? corte : kind === 'mata' ? 210 : h ? 430 : 260]);
          if (lig) { const q = new THREE.InstancedMesh(lig.hojas, mat, l.length); q.instanceMatrix = m.instanceMatrix; q.computeBoundingSphere(); scene.add(q); FARS.push([q, cx, cz, 430, corte]); }
        }
        bags.clear();
      },
    };
  }
  return { G, cargar, cubo, env, entorno, reflejo, unida, piezas, follaje, fachadas, grano, siembra, imagen };
})();
