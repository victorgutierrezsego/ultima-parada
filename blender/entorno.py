import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
# Atlas de hojas.webp (2x2): hojas arriba izda, pino arriba dcha, palma abajo izda; abajo dcha: hierba y corteza
CEL = {'hoja': (0, .5, .5, 1), 'pino': (.5, .5, 1, 1), 'palma': (0, 0, .5, .5), 'hierba': (.5, .25, 1, .5), 'corteza': (.52, .02, .98, .23)}
def liso(bm, col, corteza=True):
    """Pieza opaca dentro del atlas: UV en la zona de corteza"""
    uv = bm.loops.layers.uv.new('u'); a, b, c, d = CEL['corteza']; t = bm.verts.layers.float_color.new('tinte'); k = lin(col)
    for v in bm.verts: v[t] = (*k, 1)
    for f in bm.faces:
        for l in f.loops: p = l.vert.co; l[uv].uv = (a + (math.atan2(p.x, p.z) / 6.2832 + .5) * (c - a), b + (p.y * .31 % 1) * (d - b)) if corteza else ((a + c) / 2, b + .003)
    return bm
def carta(cel, centro, u, v, w, h, col, nor=None, doblez=0, pliegues=1):
    """Tarjeta con hojas: centro de la base, ejes u (ancho) y v (alto)"""
    a, b, c, d = CEL[cel]; V = []; U = []; F = []; u = Vector(u).normalized(); v = Vector(v).normalized(); n = u.cross(v).normalized(); o = Vector(centro)
    for i in range(pliegues + 1):
        t = i / pliegues; o2 = o + v * h * t - n * doblez * t * t
        for s in (-.5, .5): V.append(o2 + u * w * s); U.append((a + (c - a) * (s + .5), b + (d - b) * t))
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(pliegues)]; bm = malla(V, F); uv = bm.loops.layers.uv.new('u'); t = bm.verts.layers.float_color.new('tinte'); q = bm.verts.layers.float_vector.new('nor'); bm.verts.ensure_lookup_table(); bm.verts.index_update(); k = lin(col)
    for f in bm.faces:
        for l in f.loops: l[uv].uv = U[l.vert.index]
    for x in bm.verts: x[t] = (*k, 1); x[q] = Vector(nor(x.co) if nor else n).normalized()
    return bm
def fusion(L):
    """Une piezas conservando tinte y normal propia"""
    out = bmesh.new(); uv = out.loops.layers.uv.new('u'); t = out.verts.layers.float_color.new('tinte')
    for b in L:
        u0 = b.loops.layers.uv.get('u'); t0 = b.verts.layers.float_color.get('tinte'); m = {v: out.verts.new(v.co) for v in b.verts}
        for v in b.verts: m[v][t] = v[t0]
        for f in b.faces:
            g = out.faces.new([m[v] for v in f.verts])
            for l, k in zip(g.loops, f.loops): l[uv].uv = k[u0].uv
    return out
rnd = random.Random(11); R = lambda a, b: a + (b - a) * rnd.random()
def dirazar():
    z = R(-1, 1); a = R(0, 6.2832); r = math.sqrt(1 - z * z); return Vector((r * math.cos(a), z, r * math.sin(a)))
def copa(M, bolas, n, tam, cols, cel='hoja'):
    """Ramilletes repartidos sobre varias bolas; la luz entra como si la copa fuera redonda y por dentro es más oscura"""
    c0 = Vector(bolas[0][0])
    for k in range(n):
        c, r = bolas[k % len(bolas)]; c = Vector(c); d = dirazar(); d.y = d.y * .85 + .1; f = R(.55, 1); p = c + Vector((d.x * r[0], d.y * r[1], d.z * r[2])) * f
        if d.y < -.55: continue
        v = (d + dirazar() * .75 + Vector((0, .25, 0))).normalized(); u = v.cross(dirazar()).normalized(); s = tam * R(.8, 1.25); q = rnd.choice(cols); osc = .5 + .5 * f; osc *= .72 + .28 * min(1, max(0, (p.y - c.y) / r[1] * .5 + .6)); h = '#%02x%02x%02x' % tuple(int(int(q[i:i + 2], 16) * osc) for i in (1, 3, 5))
        M.add(carta(cel, p - v * s * .5, u, v, s, s, h, lambda x, c=c0: (x - c) + Vector((0, .5, 0))), 'hojas', occ=False)
def arbol(var, L0=False):
    M = Modelo(); col = '#7a6250'; h = (2.3, 2.7)[var]; L = [liso(tubo([(0, -.4, 0), (.02, .25, 0), (.06, h * .6, .04), (0, h, 0), (.05, h + 1.3, .05)], [.26, .17, .14, .12, .05], 4 if L0 else 8), col)]; B = []
    for k in range(5):
        a = k * 1.2566 + .3; r = R(.9, 1.35); y = h + R(.5, 1.3); L0 or L.append(liso(tubo([(0, h - .25 + k * .06, 0), (math.cos(a) * r * .5, (h + y) / 2 + .2, math.sin(a) * r * .5), (math.cos(a) * r, y + .5, math.sin(a) * r)], [.085, .06, .025], 5), col)); B.append(((math.cos(a) * r * .85, y + .55, math.sin(a) * r * .85), (1.05, .9, 1.05)))
    B = [((0, h + 1.9, 0), (1.35, 1.15, 1.35) if not var else (1.2, 1.7, 1.2))] + B; M.add(fusion(L), 'hojas'); copa(M, B, 40 if L0 else 118, 1.95 if L0 else 1.15, ['#f4ffd8', '#e2f6c4', '#ffffe6', '#d2ecb8']); return M
def pino(L0=False):
    M = Modelo(); M.add(liso(tubo([(0, -.4, 0), (0, 2, 0), (.05, 5, 0), (0, 8.2, 0)], [.24, .19, .12, .03], 4 if L0 else 7), '#6a5444'), 'hojas'); k = 0; y = 1.6
    while y < 8:
        t = (y - 1.6) / 6.6; r = 2.15 * (1 - t) ** .8 + .25; n = 5 if L0 else max(4, int(10 - 5 * t))
        for i in range(n):
            a = 6.2832 * i / n + k * .7 + R(-.2, .2); d = Vector((math.cos(a), -.3 + t * .5 + R(-.12, .12), math.sin(a))); u = Vector((-math.sin(a), R(-.35, .35), math.cos(a))); q = .78 + .3 * t + R(-.08, .08); h = '#%02x%02x%02x' % tuple(max(0, min(255, int(c * q))) for c in (226, 250, 214)); M.add(carta('pino', (0, y, 0), u, d, r * (1.3 if L0 else .85), r * R(.9, 1.1), h, lambda x: (x.x, .9, x.z), r * .16, 1 if L0 else 2), 'hojas', occ=False)
        k += 1; y += (.54 - .2 * t) * (1.6 if L0 else 1)
    M.add(carta('pino', (0, 7.5, 0), (1, 0, 0), (0, 1, 0), .6, 1.2, '#b8d4ac', lambda x: (0, 1, .3)), 'hojas', occ=False); M.add(carta('pino', (0, 7.5, 0), (0, 0, 1), (0, 1, 0), .6, 1.2, '#b8d4ac', lambda x: (.3, 1, 0)), 'hojas', occ=False); return M
def palmera(L0=False):
    M = Modelo(); P = [(0, -.4, 0), (.05, .4, 0), (.14, 2.4, 0), (.2, 4.6, 0), (.12, 6.7, 0)]; L = [liso(tubo(P, [.3, .21, .17, .155, .17], 4 if L0 else 9), '#a08a70')]
    for k in range(0 if L0 else 13): y = .7 + k * .46; t = y / 6.7; x = .05 + .15 * min(1, y / 4.6); L.append(liso(mover(cilindro(.205 - .04 * t, .1, 0, 0, 0, 'Y', 9, r2=.18 - .04 * t, tapas=False), x, y), '#8a745c'))
    M.add(fusion(L), 'hojas'); c = Vector((.12, 6.75, 0))
    for k in range(10 if L0 else 17):
        a = k * 2.4; e = (.95, .5, .12, -.35)[k % 4] + R(-.1, .1); l = R(2.7, 3.2); V = []; U = []; ca, sa = math.cos(a), math.sin(a); p = c.copy(); ang = e; n = 3 if L0 else 6; a0, b0, c0, d0 = CEL['palma']
        for i in range(n + 1):
            t = i / n; w = (.66 if L0 else .5) * (.45 + .55 * math.sin(math.pi * min(1, t * 1.1 + .12)))
            for s, y in ((-1, -.2), (0, .0), (1, -.2)): V.append(p + Vector((-sa * s * w, y * w, ca * s * w))); U.append((a0 + (c0 - a0) * (s + 1) / 2, b0 + (d0 - b0) * (.02 + .96 * t)))
            p = p + Vector((ca * math.cos(ang), math.sin(ang), sa * math.cos(ang))) * (l / n); ang -= .68 if L0 else .34
        F = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(n) for j in (0, 1)]; b = malla(V, F); uv = b.loops.layers.uv.new('u'); t0 = b.verts.layers.float_color.new('tinte'); q = b.verts.layers.float_vector.new('nor'); b.verts.index_update(); s = (1, .92, .8, .66)[k % 4]
        for f in b.faces:
            for x in f.loops: x[uv].uv = U[x.vert.index]
        for v in b.verts: v[t0] = (*[z * s for z in lin('#f2f8d6')], 1); v[q] = (v.co - c + Vector((0, 1.6, 0))).normalized()
        M.add(b, 'hojas', occ=False)
    return M
def mata():
    M = Modelo(); copa(M, [((0, .35, 0), (.75, .5, .75)), ((.6, .25, .25), (.45, .35, .45))], 26, .8, ['#fff6c8', '#f0f0c0', '#fff0c4'])
    for k in range(5): a = k * 1.3; M.add(carta('hierba', (math.cos(a) * .5, -.05, math.sin(a) * .5), (math.cos(a + 1), 0, math.sin(a + 1)), (0, 1, 0), 1.2, .7, '#fff4c8', lambda x: (0, 1, 0)), 'hojas', occ=False)
    return M
def roca():
    M = Modelo()
    for x, z, s in ((0, 0, 1.45), (1.5, .5, .75), (-.9, 1.1, .5)):
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=3, radius=1)
        for v in b.verts:
            p = v.co; q = 1
            for f, g in ((1.3, .22), (2.9, .12), (6, .05)): q += g * math.sin(p.x * f + x * 3 + 1) * math.cos(p.y * f * 1.2 + s) * math.sin(p.z * f + 2.2)
            for d in (Vector((.6, .7, .3)), Vector((-.8, .3, .5)), Vector((.1, .5, -.86)), Vector((.9, .1, -.4))): h = p.normalized().dot(d.normalized()); q = min(q, .84 / h) if h > .6 else q
            v.co = p * q
        b = reducir(b, .3); escalar(b, s, s * .72, s * .85); M.add(liso(mover(b, x, s * .32, z), '#b39a7c', False), 'hojas', smooth=32)
    return M
def cactus():
    def brazo(pts, r):
        b = tubo(pts, r, 14); return b
    M = Modelo(); L = [brazo([(0, -.3, 0), (0, 1, 0), (0, 3.6, 0), (0, 4.05, 0), (0, 4.2, 0)], [.3, .35, .34, .24, .05]), brazo([(0, 1.7, 0), (.6, 1.75, 0), (.95, 2.05, 0), (1.0, 2.6, 0), (1.0, 3.2, 0), (1, 3.4, 0)], [.2, .21, .22, .22, .18, .04]), brazo([(0, 1.25, 0), (-.55, 1.3, .1), (-.85, 1.6, .12), (-.9, 2.1, .12), (-.9, 2.5, .12), (-.9, 2.66, .12)], [.18, .19, .2, .2, .16, .04])]
    for b in L:
        b.verts.ensure_lookup_table(); b.normal_update()
        for i, v in enumerate(b.verts):
            if i % 2: v.co -= v.normal * .045
        M.add(liso(b, '#7ba266', False), 'hojas', smooth=70)
    return M

# ---------- Gente: torso y brazos, piel, pelo y una pierna que se repite ----------
def persona():
    M = Modelo(); el = lambda r, sx, sy, sz, x, y, z, u=12, v=8: mover(escalar(esfera(r, 0, 0, 0, u, v), sx, sy, sz), x, y, z)
    E = [(.84, .178, .125), (.93, .176, .124), (1.0, .172, .12), (1.12, .155, .108), (1.27, .185, .12), (1.38, .2, .115), (1.45, .165, .095), (1.5, .075, .07)]; n = 14; V = [(w * math.cos(6.2832 * k / n), y, d * math.sin(6.2832 * k / n)) for y, w, d in E for k in range(n)]
    b = malla(V, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(E) - 1) for k in range(n)] + [tuple(range(n)), tuple((len(E) - 1) * n + k for k in range(n))]); bmesh.ops.recalc_face_normals(b, faces=b.faces); M.add(b, 'ropa', smooth=70)
    for q in (-1, 1): M.add(tubo([(q * .15, 1.42, 0), (q * .215, 1.38, 0), (q * .25, 1.2, -.02), (q * .262, 1.08, 0), (q * .262, .92, .06)], [.05, .062, .05, .045, .036], 8), 'ropa', smooth=70); M.add(el(.045, .8, 1.35, 1, q * .262, .86, .08, 8, 6), 'piel', smooth=80)
    M.add(cilindro(.05, .12, 0, 1.53, .005, 'Y', 10), 'piel', smooth=80); M.add(el(.115, .86, 1.12, 1, 0, 1.69, .015, 14, 10), 'piel', smooth=80); M.add(el(.02, .8, 1.1, 1, 0, 1.68, .13, 6, 4), 'piel', smooth=80)
    for q in (-1, 1): M.add(caja(q * .038, 1.71, .117, .026, .014, .012), 'piel', '#1c1614', False)
    M.add(caja(0, 1.635, .112, .05, .009, .012), 'piel', '#a85a4a', False)
    c = el(.124, .9, 1.08, 1.02, 0, 1.71, 0, 14, 10); bmesh.ops.delete(c, geom=[f for f in c.faces if f.calc_center_median().z > .03 and f.calc_center_median().y < 1.765 or f.calc_center_median().y < 1.63], context='FACES'); M.add(c, 'pelo', smooth=80)
    m = el(.13, .92, 1.5, .8, 0, 1.63, -.035, 14, 10); bmesh.ops.delete(m, geom=[f for f in m.faces if f.calc_center_median().z > .02 and f.calc_center_median().y < 1.78], context='FACES'); M.add(m, 'melena', smooth=80); return M
def pierna():   # origen en la cadera
    M = Modelo(); M.add(tubo([(0, .06, 0), (0, -.12, 0), (0, -.45, .015), (0, -.87, -.01)], [.092, .086, .064, .056], 9), 'pierna', smooth=70); s = caja(0, -.885, .045, .095, .09, .25, .035, 2); M.add(s, 'pierna', '#2a2624'); return M

# ---------- Mobiliario urbano ----------
def farola():
    M = Modelo(); g = '#3b474c'; M.add(torno([(.0, 0), (.17, 0), (.17, .08), (.12, .14), (.1, .8), (.075, .86), (.06, 1.0)], 10, 'Y'), 'todo', g, smooth=30); M.add(tubo([(0, .9, 0), (0, 5.6, 0), (0, 6.25, .12), (0, 6.6, .6), (0, 6.68, 1.25)], [.062, .05, .045, .04, .035], 7), 'todo', g, smooth=60); M.add(caja(0, 6.7, 1.62, .3, .09, .85, .035, 1), 'todo', g); M.add(caja(0, 6.645, 1.66, .22, .02, .6), 'todo', '#fff8dc', False); return M
def banco():
    M = Modelo(); 
    for q in (-1, 1): M.add(tubo([(q * .75, 0, .26), (q * .75, .42, .2), (q * .75, .42, -.2), (q * .75, .92, -.36)], .028, 6), 'todo', '#2c3438'); M.add(tubo([(q * .75, 0, -.28), (q * .75, .42, -.2)], .028, 6), 'todo', '#2c3438')
    for z in (-.14, .02, .18): M.add(caja(0, .46, z, 1.8, .035, .13, .012, 1), 'todo', '#a5703f')
    for y, z in ((.62, -.265), (.8, -.325)): M.add(girar(caja(0, y, z, 1.8, .13, .035, .012, 1), 'X', -.3, (0, y, z)), 'todo', '#a5703f')
    return M
def papelera():
    M = Modelo(); M.add(torno([(0, .06), (.2, .06), (.24, .8), (.26, .82), (.26, .87), (.22, .87), (.2, .6), (0, .6)], 14, 'Y'), 'todo', '#3f6f57', smooth=35); M.add(torno([(.22, .3), (.245, .3), (.25, .36), (.225, .36)], 14, 'Y'), 'todo', '#d8dcd6'); M.add(cilindro(.05, .1, 0, .03, 0, 'Y', 8), 'todo', '#2c3438'); return M
def semaforo():   # luces a 5.2, 4.6 y 4.0 en el origen; mira hacia +z
    M = Modelo(); g = '#2e383d'; M.add(torno([(0, 0), (.16, 0), (.16, .1), (.085, .2), (.07, .9)], 10, 'Y'), 'todo', g, smooth=30); M.add(cilindro(.06, 4.6, 0, 2.5, -.3, 'Y', 9), 'todo', g, smooth=60); [mover(M.parts[k][0], 0, 0, -.3 if k == 0 else 0) for k in (0,)]; M.add(caja(0, 4.6, -.15, .56, 1.95, .34, .08, 2), 'todo', '#1a2023'); M.add(caja(0, 4.6, -.16, .8, 2.2, .03, .012, 1), 'todo', '#14181a')
    for y in (5.2, 4.6, 4.0):
        v = cilindro(.27, .3, 0, 0, 0, 'Z', 14, tapas=False); bmesh.ops.delete(v, geom=[f for f in v.faces if f.calc_center_median().y < -.1], context='FACES'); w = v.copy(); bmesh.ops.reverse_faces(w, faces=w.faces); M.add(mover(v, 0, y, .14), 'todo', '#14181a', smooth=60); M.add(mover(w, 0, y, .14), 'todo', '#0c0f10', smooth=60)
    return M
def marquesina():   # x a lo largo de la calle, -z hacia la calzada
    M = Modelo(); g = '#39454a'; t = losa([(-1.05, 2.62), (.75, 2.5), (.75, 2.56), (-1.05, 2.74)], 6, 0, .015, 1); M.add(t, 'color'); M.add(caja(0, 2.68, -1.07, 6.05, .17, .06, .02, 1), 'todo', '#e9ecea'); M.add(caja(0, 2.555, -.2, 5.4, .02, .18), 'todo', '#fffbe6', False)
    for x in (-2.85, -.95, .95, 2.85): M.add(caja(x, 1.27, .7, .07, 2.5, .07, .015, 1), 'todo', g)
    for q in (-1, 1): M.add(caja(q * 2.85, 1.27, -.45, .06, 2.55, .06, .015, 1), 'todo', g); M.add(caja(q * 2.85, .35, .13, .04, .05, 1.1), 'todo', g); M.add(caja(q * 2.85, 1.35, .13, .015, 1.95, 1.08), 'cristal', occ=False)
    M.add(caja(0, .33, .7, 5.7, .06, .05), 'todo', g)
    for x in (-1.9, 0, 1.9): M.add(caja(x, 1.4, .7, 1.8, 2.05, .015), 'cristal', occ=False)
    M.add(caja(-.4, .5, .42, 3.4, .06, .36, .02, 1), 'todo', '#a5703f'); M.add(caja(-.4, .85, .6, 3.4, .16, .04, .015, 1), 'todo', '#a5703f'); [M.add(caja(x, .25, .45, .05, .5, .3), 'todo', g) for x in (-1.8, 1.0)]
    M.add(caja(2.1, 1.35, .62, .95, 1.5, .07, .02, 1), 'todo', '#2c3438'); M.add(caja(2.1, 1.35, .575, .84, 1.38, .015), 'todo', '#f3f0e4'); M.add(caja(2.1, 1.75, .565, .74, .42, .01), 'todo', '#cfe0e6'); [M.add(caja(2.1, 1.42 - k * .11, .565, .7, .03, .01), 'todo', '#8b9599') for k in range(6)]; return M
if __name__ == '__main__':
    A = Archivo(); f = 0.0
    for k, m in (('arbol', arbol(0)), ('arbol2', arbol(1)), ('pino', pino()), ('palmera', palmera()), ('mata', mata()), ('roca', roca()), ('cactus', cactus()), ('arbol_l', arbol(0, True)), ('arbol2_l', arbol(1, True)), ('pino_l', pino(True)), ('palmera_l', palmera(True))): A.put(k, exportar(m, alcance=1.2), ('hojas',))
    A.put('persona', exportar(persona(), suelo=False, alcance=.4)); A.put('pierna', exportar(pierna(), suelo=False, ao=False))
    for k, m in (('farola', farola()), ('banco', banco()), ('papelera', papelera()), ('semaforo', semaforo()), ('marquesina', marquesina())): A.put(k, exportar(m, alcance=1))
    A.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos-entorno.js'), 'entorno')
