import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
NEGRO, GOMA, PLATA = '#14181a', '#17191a', '#c4cacd'
def rueda(r, w=.2, rad=5):
    """Neumático y llanta; la cara vista mira a +x"""
    t = torno([(r * .62, -w / 2), (r * .93, -w / 2), (r, -w * .32), (r, w * .32), (r * .93, w / 2), (r * .66, w / 2 + .004), (r * .64, w * .36)], 18); m = []
    a = torno([(r * .64, w * .36), (r * .6, w * .3), (r * .55, w * .05), (0, w * .05)], 14); m.append((a, '#3a4044')); m.append((torno([(r * .67, w / 2 + .006), (r * .6, w / 2 - .004), (r * .585, w * .25)], 18), PLATA))
    for k in range(rad):
        for q in (-1, 1): b = losa([(-.022, r * .1), (.022, r * .1), (.017, r * .62), (-.017, r * .62)], .03, w * .36); girar(b, 'X', q * .13); girar(b, 'X', 2 * math.pi * k / rad); m.append((b, PLATA))
    m.append((cilindro(r * .17, .05, w * .36, 0, 0, 'X', 8), '#9aa2a6')); return t, m
def coche(c):
    M = Modelo(); zs, E, arcs = c['est'], [], c['ejes']; V = []; F = []; mats = []
    # Estación: z, alto del centro, medio ancho del techo, alto de la cintura, medio ancho máximo, bajo
    for z, yt, wt, yc, w, yb in zs:
        cab = yt - yc > .12; h = [(0, yt), (wt * .55, yt - .012), (wt * .9, yt - .035)]
        h += [(wt + (w * .93 - wt) * .12, yt - .1 if cab else yt - .045), (wt + (w * .93 - wt) * .62, yc + (yt - yc) * .42 if cab else yt - .06), (w * .945, yc)] ; h += [(w * .985, yc - .07), (w, (yc + yb) * .5 + .06), (w * .985, yb + .16), (w * .93, yb + .02), (w * .8, yb)]
        E.append([(x, y, z) for x, y in h[::-1]] + [(-x, y, z) for x, y in h[1:]])
    n = len(E[0]); V = [p for e in E for p in e]; m = len(E)
    F = [(i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k) for i in range(m - 1) for k in range(n - 1)] + [tuple(range(n))[::-1], tuple((m - 1) * n + k for k in range(n))] + [(i * n + n - 1, i * n, (i + 1) * n, (i + 1) * n + n - 1) for i in range(m - 1)]
    bm = malla(V, F); cr = bm.edges.layers.float.new('crease_edge'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.ensure_lookup_table(); bm.verts.index_update(); mid = n // 2; cell = {}
    for f in bm.faces:
        ids = [v.index for v in f.verts]
        if len(ids) == 4: i = min(q // n for q in ids); k = min(q % n for q in ids); cell[(i, k)] = f
    bm.faces.ensure_lookup_table(); fr, tr = c['parabrisas'], c['luneta']; G = []
    G.append([cell[(i, k)] for i in range(*fr) for k in range(mid - 2, mid + 2)]); G.append([cell[(i, k)] for i in range(*tr) for k in range(mid - 2, mid + 2)])
    for a, b in c['lados']:
        for ks in ((mid - 5, mid - 4), (mid + 3, mid + 4)): G.append([cell[(i, k)] for i in range(a, b) for k in ks if (i, k) in cell])
    for g in G:
        g = [f for f in g if f.is_valid]
        if not g: continue
        r = bmesh.ops.inset_region(bm, faces=g, thickness=.032, depth=-.008, use_even_offset=True, use_boundary=True)
        for f in g: f.material_index = 1
        for f in g:
            for e in f.edges:
                if any(q.material_index != 1 for q in e.link_faces): e[cr] = .75
        for f in r['faces']: f.material_index = 2
    bm.verts.index_update()
    for e in bm.edges:
        a, b = (v.index for v in e.verts)
        if a < m * n and b < m * n and a % n == b % n and a % n in (mid - 5, mid + 5, mid - 7, mid + 7): e[cr] = max(e[cr], .45)
        elif a < m * n and b < m * n and a // n == b // n and a // n in (0, m - 1): e[cr] = .3
    bm = subdividir(bm, 1); r = c['r']; cut = [cilindro(r + .055, .5, s * (c['w'] - .05), r, z, 'X', 26) for z in arcs for s in (-1, 1)]; bm = restar(bm, *cut)
    cuerpo = bm.copy(); vid = bm.copy(); jun = bm.copy()
    for b, k in ((cuerpo, 0), (vid, 1), (jun, 2)): bmesh.ops.delete(b, geom=[f for f in b.faces if f.material_index != k], context='FACES')
    # Dentro de los pasos de rueda y los bajos van en negro
    bajo = cuerpo.copy(); dentro = lambda f: any((f.calc_center_median().z - z) ** 2 + (f.calc_center_median().y - r) ** 2 < (r + .05) ** 2 for z in arcs) or f.calc_center_median().y < c['est'][3][5] + .03
    bmesh.ops.delete(bajo, geom=[f for f in bajo.faces if not dentro(f)], context='FACES'); bmesh.ops.delete(cuerpo, geom=[f for f in cuerpo.faces if dentro(f)], context='FACES')
    M.add(cuerpo, 'paint', smooth=32); M.add(vid, 'glass', '#ffffff', smooth=60); M.add(jun, 'trim', NEGRO); M.add(bajo, 'trim', '#0c0e0f'); B = arbol_bvh(unir(cuerpo, vid, jun)); z1, z0, W = zs[-1][0], zs[0][0], c['w']
    P = lambda cont, eje, s, mat, col, off=.006, n=3: M.add(parche(B, cont, eje, s, off, n), mat, col, False, 80)
    caj = lambda x0, x1, y0, y1, k=.03: [(x0 + k, y0), (x1 - k, y0), (x1, y0 + k), (x1, y1 - k), (x1 - k, y1), (x0 + k, y1), (x0, y1 - k), (x0, y0 + k)]
    yf, yr = c['faro'], c['piloto']
    for s in (-1, 1):
        q = lambda pts: [(s * a, b) for a, b in pts]; P(q([(W * .5, yf - .06), (W * .93, yf - .035), (W * .95, yf + .075), (W * .6, yf + .045)]), 'z', 1, 'trim', '#1c2124'); P(q([(W * .54, yf - .042), (W * .89, yf - .02), (W * .91, yf + .055), (W * .62, yf + .03)]), 'z', 1, 'head', '#fffbe8', .02)
        t = c.get('pil', 0)
        P(q([(W * (.72 if t else .48), yr - .05 - t), (W * .93, yr - .05 - t), (W * .95, yr + .07 + t), (W * (.72 if t else .52), yr + .05 + t)]), 'z', -1, 'brake', '#ff2018', .01); P(q([(W * .55, .36), (W * .8, .36), (W * .82, .42), (W * .55, .42)]), 'z', 1, 'head', '#fff4d8', .01)
        for pts in c['juntas']: M.add(cinta(B, pts, 'x', s, .013), 'trim', '#08090a', False)
        for z in c['manillas']: M.add(caja(s * (W * .965), c['cint'] - .1, z, .035, .028, .16, .01, 1), 'paint')
        e = c['espejo']; b = caja(s * (W + .09), e[1], e[0], .2, .13, .1, .035, 2); M.add(b, 'paint'); M.add(caja(s * (W + .09), e[1], e[0] - .048, .165, .1, .012, .004, 1), 'glass'); M.add(caja(s * (W - .02), e[1] - .05, e[0], .1, .035, .06, .01, 1), 'trim', NEGRO)
        M.add(cinta(B, [(arcs[0] + r + .08, .3), (arcs[1] - r - .08, .3)], 'x', s, .09, .004), 'trim', '#1b1f21', False)
        for z in arcs:
            t0, ms = rueda(r); ms = [(t0, GOMA)] + ms
            for b, col in ms:
                if s < 0: girar(b, 'Y', math.pi)
                mover(b, s * (W - .13), r, z); M.add(b, 'trim', col)
            ar = [(z + (r + .058) * math.cos(a), r + (r + .058) * math.sin(a)) for a in [math.pi * (.02 + .96 * k / 14) for k in range(15)]]; M.add(cinta(B, ar, 'x', s, .035, .008, 9), 'trim', '#16191b' if c.get('campo') else '#0c0e0f', False)
    P(caj(-W * .46, W * .46, yf - .1, yf + .035), 'z', 1, 'trim', '#0d1011'); P(caj(-W * .62, W * .62, .26, .4), 'z', 1, 'trim', '#101314'); P(caj(-.26, .26, .42, .53, .01), 'z', 1, 'trim', '#f2f2ec', .02, 2); P(caj(-.26, .26, yr - .22, yr - .11, .01), 'z', -1, 'trim', '#f2f2ec', .016, 2); P(caj(-W * .75, W * .75, .24, .38), 'z', -1, 'trim', '#15191b')
    for k in range(3): M.add(cinta(B, [(-W * .44, yf - .075 + k * .04), (W * .44, yf - .075 + k * .04)], 'z', 1, .01, .012), 'trim', '#9ca4a8', False)
    M.add(cinta(B, [(-W * .35, .29), (-W * .55, .29)], 'z', -1, .05, .02), 'trim', '#9aa2a6', False)
    if c.get('barras'):
        for s in (-1, 1): a, b = c['barras']; M.add(tubo([(s * .56, c['alto'] - .05, a), (s * .56, c['alto'] + .035, a + .1), (s * .56, c['alto'] + .035, b - .1), (s * .56, c['alto'] - .05, b)], .018, 6), 'trim', '#8d969a')
    if c.get('taxi'): M.add(caja(0, c['alto'] + .07, -.1, .5, .13, .2, .04), 'head', '#ffe9a8')
    M.add(tubo([(0, c['alto'] - .02, c['ant']), (0, c['alto'] + .08, c['ant'] - .12)], [.018, .006], 6), 'trim', NEGRO); return M
def lejos(M, c):
    """Versión ligera para los coches lejanos: carrocería simplificada, lunas, luces y ruedas lisas"""
    N = Modelo(); cu, vi, ju, ba = M.parts[:4]; q = lambda b: bmesh.ops.triangulate(b, faces=b.faces) and b
    N.add(reducir(q(cu[0]), .2), 'paint', smooth=60); N.add(reducir(q(vi[0]), .25), 'glass', smooth=60); N.add(reducir(q(ju[0]), .4), 'trim', NEGRO, smooth=60)
    for b, m, col, o, sm in M.parts[4:]:
        if m in ('head', 'brake'): N.parts.append([b, m, col, False, sm])
    for z in c['ejes']:
        for s in (-1, 1): N.add(cilindro(c['r'], .2, s * (c['w'] - .12), c['r'], z, 'X', 12), 'trim', GOMA); d = cilindro(c['r'] * .6, .02, s * (c['w'] - .015), c['r'], z, 'X', 10); N.add(d, 'trim', PLATA)
    N.add(caja(0, .32, 0, c['w'] * 1.5, .3, 3.6), 'trim', '#0c0e0f'); return N
J = lambda a, b, c0, y0, y1: [[(a, y1), (a - .02, y0), (b + .02, y0), (b, y1)], [(c0, y1), (c0 - .02, y0)]]
# z, alto centro, medio techo, cintura, medio ancho, bajo
COCHES = {
 'berlina': dict(w=.9, r=.33, ejes=(-1.36, 1.38), faro=.66, piloto=.82, cint=.9, alto=1.44, ant=-.75, espejo=(.62, 1.0), manillas=(-.02, -.98), parabrisas=(9, 12), luneta=(2, 4), lados=[(3, 7), (7, 11)],
   est=[(-2.3, .82, .62, .8, .8, .36), (-2.22, .98, .68, .87, .87, .26), (-1.75, 1.03, .66, .92, .9, .2), (-1.2, 1.3, .56, .94, .9, .18), (-.75, 1.43, .56, .94, .9, .18), (-.35, 1.45, .57, .93, .9, .18), (.0, 1.45, .58, .925, .9, .18), (.08, 1.45, .58, .92, .9, .18), (.42, 1.4, .57, .92, .9, .18), (.8, 1.2, .62, .92, .9, .18), (1.18, .99, .68, .9, .9, .18), (1.7, .88, .7, .8, .89, .2), (2.12, .77, .68, .7, .84, .24), (2.28, .62, .6, .58, .76, .32)], juntas=J(.98, -.02, 0, .32, .94) + [[(-.04, .32), (-.85, .32), (-1.0, .55), (-1.04, .94)]]),
 'compacto': dict(w=.87, r=.32, ejes=(-1.22, 1.24), faro=.7, piloto=.92, pil=.06, cint=.93, alto=1.5, ant=-1.35, espejo=(.62, 1.04), manillas=(-.08, -.95), parabrisas=(8, 11), luneta=(1, 3), lados=[(2, 6), (6, 10)],
   est=[(-1.96, .86, .6, .82, .78, .34), (-1.9, 1.06, .62, .94, .86, .24), (-1.76, 1.26, .58, .97, .87, .2), (-1.45, 1.46, .57, .96, .87, .18), (-.95, 1.5, .58, .95, .87, .18), (-.3, 1.51, .59, .94, .87, .18), (-.1, 1.51, .59, .935, .87, .18), (.4, 1.46, .58, .93, .87, .18), (.75, 1.26, .62, .93, .87, .18), (1.08, 1.05, .66, .92, .87, .18), (1.5, .94, .67, .84, .86, .2), (1.88, .81, .64, .72, .81, .25), (2.02, .64, .57, .6, .73, .33)], juntas=J(.88, -.1, 0, .32, .96) + [[(-.12, .32), (-.78, .32), (-.9, .5), (-1.02, .96)]]),
 'todocamino': dict(w=.95, r=.38, ejes=(-1.38, 1.4), faro=.86, piloto=1.0, pil=.05, cint=1.12, alto=1.71, ant=-1.5, campo=1, barras=(-1.55, .3), espejo=(.68, 1.23), manillas=(-.05, -1.02), parabrisas=(8, 11), luneta=(1, 3), lados=[(2, 6), (6, 10)],
   est=[(-2.26, 1.0, .68, .95, .86, .44), (-2.2, 1.24, .7, 1.12, .94, .34), (-2.02, 1.5, .64, 1.16, .95, .3), (-1.7, 1.68, .63, 1.15, .95, .28), (-1.0, 1.72, .64, 1.14, .95, .28), (-.3, 1.73, .65, 1.13, .95, .28), (-.1, 1.73, .65, 1.125, .95, .28), (.4, 1.67, .64, 1.12, .95, .28), (.78, 1.45, .68, 1.12, .95, .28), (1.12, 1.22, .74, 1.1, .95, .28), (1.65, 1.13, .76, 1.03, .94, .3), (2.14, 1.02, .73, .92, .89, .35), (2.3, .8, .66, .74, .82, .43)], juntas=J(.95, -.08, 0, .42, 1.14) + [[(-.1, .42), (-.86, .42), (-1.0, .6), (-1.12, 1.14)]]),
 'furgoneta': dict(w=.98, r=.35, ejes=(-1.55, 1.62), faro=.86, piloto=1.05, pil=.2, cint=1.22, alto=2.2, ant=.4, espejo=(1.42, 1.4), manillas=(.72, -.3), parabrisas=(7, 10), luneta=(0, 1), lados=[(5, 9)],
   est=[(-2.52, 2.02, .74, 1.2, .93, .36), (-2.46, 2.16, .78, 1.22, .97, .28), (-2.1, 2.2, .8, 1.22, .98, .25), (-1.0, 2.21, .8, 1.22, .98, .25), (.2, 2.21, .8, 1.22, .98, .25), (.62, 2.2, .8, 1.22, .98, .25), (.9, 2.17, .78, 1.22, .98, .25), (1.2, 2.06, .76, 1.21, .98, .25), (1.6, 1.68, .74, 1.2, .98, .25), (1.95, 1.26, .76, 1.12, .96, .27), (2.3, 1.12, .74, 1.0, .92, .3), (2.5, .92, .68, .85, .84, .38)], juntas=[[(1.35, 1.2), (1.33, .4), (.58, .4), (.56, 1.95)], [(.5, 1.95), (.5, .4), (-.75, .4), (-.75, 1.95), (.5, 1.95)]]),
}
if __name__ == '__main__':
    A = Archivo()
    for k, c in COCHES.items(): A.put('coche_' + k, exportar(coche(c), alcance=.9)); A.put('lejos_' + k, exportar(lejos(coche(c), c), alcance=.9))
    A.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos-coches.js'), 'coches')
