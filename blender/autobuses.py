import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
NEGRO, GOMA, PLATA, CROMO = '#101416', '#16181a', '#b9c1c4', '#dfe5e7'
W = 1.25
# Mismas medidas que BUSES en game.js
BUSES = {
 'urbano': dict(len=11, h=3, rake=.18, sill=1.36, ws=1.06, faros='par', seat='#2b5f8a'),
 'mini': dict(len=8, h=2.8, rake=.4, sill=1.36, ws=1.1, faros='gota', seat='#b9602a'),
 'doble': dict(len=10.6, h=4.3, rake=.12, sill=1.36, ws=1.06, faros='par', deck=1, seat='#7d2a34'),
 'rural': dict(len=9.6, h=2.95, rake=.1, sill=1.6, ws=1.62, nose=1.75, base=6.7, wr=.56, faros='', seat='#7a4f2e'),
 'autocar': dict(len=12, h=3.5, rake=.62, sill=1.85, ws=1.2, wr=.52, faros='gota', solid=1.5, seat='#3b3f6b'),
 'electrico': dict(len=12, h=3.05, rake=.42, sill=1.36, ws=.98, faros='led', seat='#2a7d6b'),
 'articulado': dict(len=10.4, h=3, rake=.2, sill=1.36, ws=1.06, faros='par', tail=7.1, axle=4.7, seat='#2b5f8a'),
}
def puerta_z(s, zf): return zf - .82 - max(0, s['rake'] - .2) * .6
def casco(s, zb, zf, ejes, front, rear):
    M = Modelo(); top = s['h'] + .3; sill = s['sill']; ws = s['ws']; rake = s['rake'] if front else 0; deck = s.get('deck'); wt = top - .3; wr = s.get('wr', .48); nose = s.get('nose', 0)
    zF = lambda y: zf - rake * max(0, (y - ws) / (top - ws)) ** (1.25 if rake > .3 else 1)
    zB = lambda y: zb + (.07 * max(0, (y - sill) / (top - sill)) if rear else 0)
    rF, rB, bF, bB = (.24, .2, .1, .05) if front and not nose else (.12, .2, .03, .05); 
    if not front: rF = .02; bF = 0
    if not rear: rB = .02; bB = 0
    Y = [(.34, .03), (.42, 0), (.72, 0)] + ([(ws, 0)] if ws < sill - .05 else []) + [(sill, 0)] + ([(2.36, .012), (2.78, .02)] if deck else []) + [(wt, .035), (top - .16, .05), (top - .06, .1), (top - .01, .2), (top + .03, .5)]
    ys = [y for y, _ in Y]; dz = [puerta_z(s, zf), -.2 if s.get('tail') else -.4]
    def tramos(a, b, paso=1.5):   # de delante (a) hacia atrás (b): ventana, montante, ventana...
        n = max(1, round((a - b) / paso)); out = []; w = (a - b + .09) / n
        for k in range(n): out += [(a - k * w - (w - .09), 'win')] + ([(a - (k + 1) * w, 'pil')] if k < n - 1 else [])
        return out
    a0 = zf - (rake if rake > .3 else rake * .8) - .36; fin = zb + (s.get('solid', .55) if rear else .12)
    izq = [(a0, '')] + tramos(a0, a0 - 1.25) + [(a0 - 1.34, 'pil')] + tramos(a0 - 1.34, fin) + [(zb + .32 if rear else zb + .06, 'fin')]
    if front:
        d1, d2 = min(a0 - .1, dz[0] - .6), dz[1]; der = [(a0, ''), (d1, 'door'), (d1 - .08, 'pil')] + tramos(d1 - .08, d2 + .68) + [(d2 + .6, 'pil'), (d2 - .6, 'door'), (d2 - .68, 'pil')] + tramos(d2 - .68, fin) + [(zb + .32 if rear else zb + .06, 'fin')]
    else:
        d2 = -1.5; der = [(a0, '')] + tramos(a0, d2 + .66, 1.1) + [(d2 + .6, 'pil'), (d2 - .6, 'door'), (d2 - .68, 'pil')] + tramos(d2 - .68, fin) + [(zb + .32, 'fin')]
    NC, NF = 6, 8
    def anillo(y, ins):
        w = W - ins; f, b = zF(y) - ins * .9, zB(y) + ins * .9; P = []; K = []
        fr = lambda x: f - bF * (abs(x) / w) ** 2.2; br = lambda x: b + bB * (abs(x) / w) ** 2.2
        P += [(w, z) for z, _ in izq]; K += ['L' + izq[i + 1][1] for i in range(len(izq) - 1)] + ['Lfin2']
        for k in range(NC + 1): a = math.pi / 2 * k / NC; x = w - rB + rB * math.cos(a); P.append((x, br(x) + rB - rB * math.sin(a))); K.append('Bc%d' % k if k < NC else 'B0')
        for k in range(1, NF): x = (w - rB) * (1 - 2 * k / NF); P.append((x, br(x))); K.append('B%d' % k)
        for k in range(NC + 1): a = math.pi / 2 * (1 - k / NC); x = -(w - rB + rB * math.cos(a)); P.append((x, br(x) + rB - rB * math.sin(a))); K.append('Bd%d' % k if k < NC else 'Rfin2')
        r = der[::-1]; P += [(-w, z) for z, _ in r]; K += ['R' + r[i][1] for i in range(len(r) - 1)] + ['Ra']
        for k in range(NC + 1): a = math.pi / 2 * k / NC; x = -(w - rF + rF * math.cos(a)); P.append((x, fr(x) - rF + rF * math.sin(a))); K.append('Fc%d' % k if k < NC else 'F0')
        for k in range(1, NF): x = -(w - rF) * (1 - 2 * k / NF); P.append((x, fr(x))); K.append('F%d' % k)
        for k in range(NC + 1): a = math.pi / 2 * (1 - k / NC); x = w - rF + rF * math.cos(a); P.append((x, fr(x) - rF + rF * math.sin(a))); K.append('Fd%d' % k if k < NC else 'La')
        return P, K
    V = []; n = 0
    for y, ins in Y:
        P, K = anillo(y, ins); n = len(P); V += [(x, y, z) for x, z in P]
    bm = malla(V, [tuple(range(n))[::-1], tuple((len(Y) - 1) * n + k for k in range(n))]); bm.verts.ensure_lookup_table(); cel = {}
    for j in range(len(Y) - 1):
        for k in range(n):
            q = [bm.verts[j * n + k], bm.verts[j * n + (k + 1) % n], bm.verts[(j + 1) * n + (k + 1) % n], bm.verts[(j + 1) * n + k]]
            if len({tuple(round(c, 5) for c in v.co) for v in q}) == 4: cel[(j, k)] = bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); J = lambda y: ys.index(y); grupos = []
    vent = [(J(sill), J(2.36)), (J(2.78), J(wt))] if deck else [(J(sill), J(wt))]; piezas = {}
    for a, b in vent:
        for j in range(a, b):
            for k in range(n):
                t = K[k]; f = cel.get((j, k))
                if f is None: continue
                if t[0] in 'LR':
                    if t[1:] == 'win': grupos.append([f])
                    elif t[1:] == 'pil': f.material_index = 2
                    elif t[1:] == 'a' and rake > .3: grupos.append([f])
                    elif t[1:] == 'door':
                        if a == vent[0][0]: f.material_index = 2
                        else: grupos.append([f])
    cols = lambda pre: [k for k in range(n) if K[k][0] == pre[0] and (K[k][1:].isdigit() or K[k][1] in 'cd' and pre[1] == 'c' and (K[k][1] == 'c' and int(K[k][2:]) >= (2 if pre[0] == 'F' else 4) or K[k][1] == 'd' and int(K[k][2:]) < (NC - 2 if pre[0] == 'F' else NC - 4)))]
    if front:
        A = J(ws) if ws in ys else J(sill)
        if deck: grupos += [[cel[(j, k)] for j in range(A, J(2.36)) for k in cols('Fc')], [cel[(j, k)] for j in range(J(2.78), J(wt)) for k in cols('Fc')]]
        elif nose:
            c = cols('Fx'); grupos += [[cel[(j, k)] for j in range(A, J(wt)) for k in c if int(K[k][1:]) < NF // 2], [cel[(j, k)] for j in range(A, J(wt)) for k in c if int(K[k][1:]) >= NF // 2]]
        else: grupos.append([cel[(j, k)] for j in range(A, J(wt)) for k in cols('Fc')])
    if rear:
        for a, b in vent: grupos.append([cel[(j, k)] for j in range(a, b) for k in cols('Bc')])
    for g in grupos:
        rr = bmesh.ops.inset_region(bm, faces=g, thickness=.04, depth=-.016, use_even_offset=True, use_boundary=True)
        for f in g: f.material_index = 1
        for f in rr['faces']: f.material_index = 2
    R = wr + .1; bm = restar(bm, *[cilindro(R, .62, q * (W - .2), wr, z, 'X', 30) for z in ejes for q in (-1, 1) if zb - 1 < z < zf + (0 if nose else 1)])
    P0, P1, P2 = (bm.copy() for _ in range(3))
    for b, k in ((P0, 0), (P1, 1), (P2, 2)): bmesh.ops.delete(b, geom=[f for f in b.faces if f.material_index != k], context='FACES')
    den = P0.copy(); dd = lambda f: f.calc_center_median().y < .345 or any((f.calc_center_median().z - z) ** 2 + (f.calc_center_median().y - wr) ** 2 < (R - .004) ** 2 for z in ejes) and abs(f.normal.x) < .9
    bmesh.ops.delete(den, geom=[f for f in den.faces if not dd(f)], context='FACES'); bmesh.ops.delete(P0, geom=[f for f in P0.faces if dd(f)], context='FACES')
    M.add(P0, 'paint', smooth=34); M.add(P1, 'glass', smooth=50, occ=False); M.add(P2, 'trim', NEGRO, smooth=34); M.add(den, 'trim', '#0b0d0e')
    B = arbol_bvh(unir(P0, P1, P2)); luz = {'head': '#ffffff', 'brake': '#ffffff', 'bl0': '#ffffff', 'bl1': '#ffffff'}
    PA = lambda c, e, q, m, col, off=.008, n=3: M.add(parche(B, c, e, q, off, n), m, col, False, 80)
    CI = lambda p, e, q, w, col, off=.004, paso=.25: M.add(cinta(B, p, e, q, w, off, paso), 'trim', col, False)
    red = lambda x0, x1, y0, y1, k=.03: [(x0 + k, y0), (x1 - k, y0), (x1, y0 + k), (x1, y1 - k), (x1 - k, y1), (x0 + k, y1), (x0, y1 - k), (x0, y0 + k)]
    def foco(x, y, r, m='head', q=1, aro=CROMO):
        h = B.ray_cast(Vector((x, y, 30 * q)), Vector((0, 0, -q))); z = h[0].z if h[0] else (zf if q > 0 else zb); a = torno([(r * 1.22, -.02), (r * 1.22, .02), (r * 1.05, .028), (r, .012)], 18, 'Y'); girar(a, 'X', math.pi / 2 * q); M.add(mover(a, x, y, z), 'trim', aro); d = cilindro(r, .02, 0, 0, 0, 'Z', 18); M.add(mover(d, x, y, z + .006 * q), m, '#ffffff', False)
    # Costados: juntas de los paneles, molduras, pilotos y tapas
    for q, L in ((1, izq), (-1, der)):
        for k, (z, t) in enumerate(L):
            if t == 'win' and k + 1 < len(L) and all(abs(z - e) > R + .06 for e in ejes): CI([(z - .045, .36), (z - .045, sill - .03)], 'x', q, .011, '#0d0f10', .006)
        lib = [zf - .5 - rake * .3] + [v for e in sorted(ejes, reverse=True) if e < zf - .3 for v in (e + R + .03, e - R - .03)] + [zb + .3 if rear else zb + .08]
        for a, b in zip(lib[::2], lib[1::2]):
            if a - b > .3: CI([(a, .74), (b, .74)], 'x', q, .035, '#22282b', .012); CI([(a, .39), (b, .39)], 'x', q, .075, '#14181a', .006)
        for e in ejes:
            if e < zf - .2: CI([(e + (R + .012) * math.cos(t), wr + (R + .012) * math.sin(t)) for t in [math.pi * (.0 + k / 18) for k in range(19)]], 'x', q, .05, '#111415', .012, 9)
        for z in [zf - 1.7 - k * 2.6 for k in range(int((zf - zb - 2) / 2.6) + 1)]:
            if all(abs(z - e) > R + .1 for e in ejes): PA(red(z - .06, z + .06, .54, .59, .01), 'x', q, 'bl0' if q > 0 else 'bl1', '#ffffff', .01, 1)
        if rear: PA(red(zb + .7, zb + 1.25, .85, 1.2, .02), 'x', q, 'trim', '#1a1f21', .006); [CI([(zb + .72, .89 + k * .055), (zb + 1.23, .89 + k * .055)], 'x', q, .02, '#3a4246', .012) for k in range(6)]
    if s.get('solid'):
        for q in (1, -1):
            for z in [ejes[0] + R + .15 + k * 1.15 for k in range(20)]:
                if z + 1.1 < ejes[-1] - R and (q > 0 or abs(z + .55 - dz[1]) > 1.2): CI([(z, .5), (z, 1.5), (z + 1.08, 1.5), (z + 1.08, .5), (z, .5)], 'x', q, .012, '#0d0f10', .006); PA(red(z + .44, z + .64, 1.3, 1.35, .01), 'x', q, 'trim', CROMO, .012, 1)
    # Frontal
    if front and not nose:
        f = s['faros']; ev = f == 'led'; yb = ws - .02
        if not ev: PA(red(-.98, .98, yb - .2, yb, .05), 'z', 1, 'trim', '#0f1315', .006, 5)
        PA(red(-.8, .8, .36, .56, .05), 'z', 1, 'trim', '#0f1315', .008, 5); [CI([(-.7, .4 + k * .045), (.7, .4 + k * .045)], 'z', 1, .012, '#4c565a', .014) for k in range(4)]
        PA(red(-.27, .27, .59, .71, .012), 'z', 1, 'trim', '#f4f4ee', .016, 2); CI([(-1.02, .735), (1.02, .735)], 'z', 1, .02, '#0d0f10', .006)
        for q in (-1, 1):
            c = lambda p: [(q * a, b) for a, b in p]
            if f == 'par':
                PA(c(red(.5, 1.1, .76, .98, .06)), 'z', 1, 'trim', '#0c0f11', .008); foco(q * .64, .87, .075); foco(q * .84, .87, .085); PA(c(red(.96, 1.07, .8, .94, .03)), 'z', 1, 'bl0' if q > 0 else 'bl1', '#ffffff', .018, 2)
            elif f == 'gota':
                PA(c([(.44, .76), (.98, .78), (1.13, .96), (1.12, 1.06), (.8, .97), (.5, .87)]), 'z', 1, 'trim', '#0c0f11', .008, 4); foco(q * .67, .845, .055); foco(q * .87, .885, .07); PA(c([(.96, .92), (1.05, .95), (1.09, 1.03), (.99, 1.0)]), 'z', 1, 'bl0' if q > 0 else 'bl1', '#ffffff', .018, 2); CI(c([(.5, .8), (.98, .8), (1.1, .94)]), 'z', 1, .018, '#e8f4ff', .02)
            else:
                PA(c([(.3, .8), (1.04, .8), (1.12, .97), (1.0, .95), (.3, .9)]), 'z', 1, 'trim', '#0b0e10', .008, 4); M.add(cinta(B, c([(.34, .87), (.98, .915), (1.08, .955)]), 'z', 1, .028, .02), 'head', '#ffffff', False)
                for k in range(4): PA(c(red(.52 + k * .12, .6 + k * .12, .815, .86, .01)), 'z', 1, 'head', '#ffffff', .02, 1)
                PA(c(red(.4, .49, .815, .86, .01)), 'z', 1, 'bl0' if q > 0 else 'bl1', '#ffffff', .02, 1)
            foco(q * .92, .46, .045)
        if ev: M.add(cinta(B, [(-.34, .87), (.34, .87)], 'z', 1, .02, .012), 'head', '#ffffff', False)
        a = torno([(.0, .0), (.075, .0), (.09, .008), (.1, 0)], 24, 'Y'); girar(a, 'X', math.pi / 2); h = B.ray_cast(Vector((0, yb - .1, 30)), Vector((0, 0, -1))); M.add(mover(a, 0, yb - .1, h[0].z + .012), 'trim', '#e0b23a')
    if front:   # limpiaparabrisas y retrovisores
        sf = ws if not nose else sill
        for x0, x1 in ((-.95, -.12), (.15, .98)) if not nose else ((-.85, -.15), (.15, .85)):
            pa = [(x0 + (x1 - x0) * t, sf + .07 + .1 * t) for t in (0, .5, 1)]; h = [B.ray_cast(Vector((a, b, 30)), Vector((0, 0, -1)))[0] for a, b in pa]; M.add(tubo([p + Vector((0, 0, .03)) for p in h], .009, 5), 'trim', NEGRO); M.add(tubo([h[1] + Vector((0, 0, .035)), Vector((h[1].x, sf - .03, zF(sf) + .02))], .014, 5), 'trim', NEGRO)
        for q in (-1, 1):
            if s.get('solid'):
                y = top - .55; M.add(tubo([(q * 1.12, top - .16, zF(top) - .1), (q * 1.3, top - .1, zF(top) + .25), (q * 1.4, top - .3, zF(top) + .42)], .035, 8), 'trim', NEGRO); M.add(caja(q * 1.42, top - .66, zF(top) + .42, .27, .62, .15, .05, 2), 'trim', NEGRO); M.add(caja(q * 1.42, top - .66, zF(top) + .342, .22, .55, .01, .004, 1), 'mirror', '#ffffff')
            else:
                y = (2.36 if deck else wt) - .12; z = zF(y) - .06; M.add(tubo([(q * 1.16, y, z - .05), (q * 1.36, y + .05, z + .08), (q * 1.5, y - .02, z + .12)], .022, 7), 'trim', NEGRO); M.add(caja(q * 1.52, y - .32, z + .12, .23, .58, .13, .045, 2), 'trim', NEGRO); M.add(caja(q * 1.52, y - .3, z + .052, .185, .5, .01, .004, 1), 'mirror', '#ffffff')
    if nose: morro(M, s, zf, ejes[-1], wr, luz)
    if rear:
        PA(red(-.72, .72, .74, sill - .12, .04), 'z', -1, 'trim', '#0f1315', .008, 5); [CI([(-.66, .8 + k * .055), (.66, .8 + k * .055)], 'z', -1, .022, '#363e42', .016) for k in range(int((sill - .98) / .055))]
        PA(red(-1.0, 1.0, .37, .5, .04), 'z', -1, 'trim', '#0f1315', .008, 5); PA(red(-.27, .27, .55, .67, .012), 'z', -1, 'trim', '#f4f4ee', .016, 2); M.add(cilindro(.05, .16, -.75, .33, zb + .02, 'Z', 12), 'trim', '#8a9296')
        for q in (-1, 1):
            PA([(q * a, b) for a, b in red(.84, 1.1, .7, sill - .06, .05)], 'z', -1, 'trim', '#0c0f11', .008)
            hh = sill - .06; foco(q * .97, hh - .13, .075, 'brake', -1, '#30383c'); foco(q * .97, hh - .32, .06, 'bl0' if q > 0 else 'bl1', -1, '#30383c'); PA([(q * a, b) for a, b in red(.9, 1.04, .72, .8, .01)], 'z', -1, 'trim', '#eef1f1', .016, 1)
            PA([(q * a, b) for a, b in red(.78, 1.0, top - .24, top - .19, .01)], 'z', -1, 'brake', '#ffffff', .012, 2)
    # Techo
    Zm = (zb + zf) / 2; L = zf - zb; i = s['id']
    def pod(z, w, h, l, col, m='paint', r=.07): M.add(caja(0, top + h / 2 - .02, z, w, h, l, r, 2), m, col)
    if i == 'electrico':
        pod(Zm - .5, 2.05, .3, L - 2.8, '#ffffff'); pod(Zm - .5, 1.6, .36, L - 3.6, '#262d31', 'trim', .03)
        for k in range(5): M.add(caja(0, top + .345, zb + 1.6 + k * (L - 4) / 4, 1.3, .02, .9, .008, 1), 'trim', '#39454b')
    elif i == 'rural':
        for q in (-1, 1): M.add(tubo([(q, top - .02, zf - .9), (q, top + .28, zf - 1.05), (q, top + .28, zb + .6), (q, top - .02, zb + .5)], .022, 7), 'trim', PLATA)
        for k in range(6): z = zb + .75 + k * (L - 1.9) / 5; M.add(tubo([(-1, top + .1, z), (1, top + .1, z)], .016, 6), 'trim', PLATA); [M.add(tubo([(q, top - .02, z), (q, top + .28, z)], .014, 5), 'trim', PLATA) for q in (-1, 1)]
        for x, z, w, h, d, c in ((-.42, 1.2, .85, .34, .55, '#7c4e2a'), (.45, .9, .75, .42, .5, '#355a50'), (-.35, .2, .95, .26, .7, '#a8804c'), (.45, -.3, .8, .46, .55, '#8f2f2f'), (-.4, -.8, .8, .34, .6, '#45606b'), (.4, -1.5, .7, .3, .6, '#6b4a2a')):
            M.add(caja(x, top + .12 + h / 2, Zm + z, w, h, d, .05, 2), 'trim', c); [M.add(caja(x + e * w * .28, top + .12 + h / 2, Zm + z, .045, h + .012, d + .012, .005, 1), 'trim', '#3a2616') for e in (-1, 1)]; M.add(tubo([(x - .08, top + .12 + h / 2, Zm + z + d / 2), (x - .06, top + .1 + h / 2, Zm + z + d / 2 + .05), (x + .06, top + .1 + h / 2, Zm + z + d / 2 + .05), (x + .08, top + .12 + h / 2, Zm + z + d / 2)], .012, 5), 'trim', '#2a1a10')
        t = torno([(.28, -.1), (.42, -.1), (.47, -.05), (.47, .05), (.42, .1), (.28, .1)], 24, 'Y'); girar(t, 'X', math.pi / 2); M.add(mover(t, -.5, 1.98, zb - .1), 'trim', GOMA); d = torno([(.29, .06), (.22, .09), (.08, .06), (0, .07)], 20, 'Y'); girar(d, 'X', -math.pi / 2); M.add(mover(d, -.5, 1.98, zb - .13), 'trim', CROMO)
        for x in (.52, .96): M.add(tubo([(x, .75, zb - .1), (x, top + .05, zb - .06), (x, top + .1, zb + .2)], .018, 6), 'trim', PLATA)
        for k in range(8): M.add(tubo([(.52, .9 + k * .3, zb - .1), (.96, .9 + k * .3, zb - .1)], .014, 6), 'trim', PLATA)
    elif not deck:
        l = min(2.8, L * .3); z = Zm - L * .18; pod(z, 1.75, .26, l, '#e9e8e2', 'trim'); [M.add(cilindro(.3, .02, x, top + .25, z + e * l * .24, 'Y', 20), 'trim', '#20262a') for x in (-.42, .42) for e in (-1, 1)]; [M.add(cilindro(.07, .035, x, top + .255, z + e * l * .24, 'Y', 12), 'trim', '#a0a8ab') for x in (-.42, .42) for e in (-1, 1)]
        if L > 7: pod(Zm + L * .24, .95, .1, .95, '#d6d8d5', 'trim', .04)
    M.add(tubo([(.5, top - .02, zF(top) - .7), (.5, top + .3, zF(top) - .9)], [.02, .005], 5), 'trim', NEGRO)
    interior(M, s, zb, zf, front, rear, wt, zF, top, dz)
    return M, top
def morro(M, s, zf, ej, wr, luz):
    """Morro clásico: capó por secciones, parrilla cromada, aletas y parachoques"""
    n = s['nose']; z1 = zf + n; E = []; K = 9
    for z, w, h, r in ((zf - .1, 1.02, 1.6, .3), (zf + .35, .94, 1.58, .32), (zf + 1.0, .84, 1.52, .34), (z1 - .22, .74, 1.44, .34), (z1 - .06, .68, 1.38, .32), (z1, .6, 1.28, .26)):
        P = [(w, .62)] + [(w - r + r * math.cos(math.pi / 2 * k / 5), h - r + r * math.sin(math.pi / 2 * k / 5)) for k in range(6)]; E.append([(x, y, z) for x, y in P] + [(0, h + .03, z)] + [(-x, y, z) for x, y in P[::-1]])
    m = len(E[0]); V = [p for e in E for p in e]; F = [(i * m + k, i * m + k + 1, (i + 1) * m + k + 1, (i + 1) * m + k) for i in range(len(E) - 1) for k in range(m - 1)] + [tuple((len(E) - 1) * m + k for k in range(m))]
    b = malla(V, F); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.normal_update(); 
    if sum(f.normal.y for f in b.faces) < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    M.add(b, 'paint', smooth=50); B = arbol_bvh(b)
    for q in (-1, 1):
        for k in range(5): M.add(cinta(B, [(zf + .45 + k * .13, 1.0), (zf + .5 + k * .13, 1.24)], 'x', q, .035, .006), 'trim', '#0e1113', False)
        M.add(cinta(B, [(zf - .02, 1.34), (z1 - .1, 1.24)], 'x', q, .022, .01), 'trim', CROMO, False)
        # Aleta redondeada sobre la rueda
        S = []; kk = 16
        for k in range(kk + 1):
            t = math.pi * (1.06 - 1.06 * k / kk); R = wr + .13; cz, cy = ej + R * math.cos(t), wr + R * math.sin(t); S.append([(q * x, cy + dy * math.sin(max(.12, t)) , cz + dy * math.cos(t)) for x, dy in ((.72, -.02), (.78, .06), (.92, .085), (1.08, .075), (1.19, .03), (1.22, -.05))])
        mm = 6; f = malla([p for e in S for p in e], [(i * mm + k, i * mm + k + 1, (i + 1) * mm + k + 1, (i + 1) * mm + k) for i in range(kk) for k in range(5)]); bmesh.ops.recalc_face_normals(f, faces=f.faces); f.normal_update()
        if sum(g.normal.y for g in f.faces) < 0: bmesh.ops.reverse_faces(f, faces=f.faces)
        d = f.copy(); bmesh.ops.reverse_faces(d, faces=d.faces); mover(d, 0, -.004); M.add(f, 'paint', smooth=60); M.add(d, 'trim', '#0b0d0e', False)
        c = torno([(0, -.17), (.09, -.15), (.15, -.08), (.175, .0), (.175, .05)], 20, 'Y'); girar(c, 'X', math.pi / 2); M.add(mover(c, q * .86, 1.12, z1 - .16), 'trim', CROMO); a = torno([(.19, 0), (.19, .02), (.16, .035)], 20, 'Y'); girar(a, 'X', math.pi / 2); M.add(mover(a, q * .86, 1.12, z1 - .11), 'trim', CROMO); l = esfera(.16, 0, 0, 0, 16, 10); escalar(l, 1, 1, .35); M.add(mover(l, q * .86, 1.12, z1 - .1), 'head', '#ffffff', False)
        l = esfera(.05, 0, 0, 0, 10, 7); escalar(l, 1, .8, 1.5); M.add(mover(l, q * 1.0, 1.26, ej + .1), 'bl0' if q > 0 else 'bl1', '#ffffff', False); M.add(tubo([(q * .5, .62, z1 + .04), (q * .5, .86, z1 + .12)], .03, 8), 'trim', CROMO)
        M.add(caja(q * 1.02, .52, zf - .05, .3, .05, 1.0, .02, 1), 'trim', '#22282b')
    M.add(caja(0, .95, z1 + .02, .98, .68, .07, .06, 3), 'trim', CROMO); M.add(caja(0, .95, z1 + .045, .86, .56, .05, .03, 2), 'trim', '#0b0d0e')
    for k in range(9): M.add(caja(-.36 + k * .09, .95, z1 + .068, .028, .54, .03, .01, 1), 'trim', CROMO)
    M.add(tubo([(-1.2, .5, z1 - .1), (-1.0, .5, z1 + .1), (-.4, .5, z1 + .16), (.4, .5, z1 + .16), (1.0, .5, z1 + .1), (1.2, .5, z1 - .1)], .085, 12), 'trim', CROMO); M.add(caja(0, .52, z1 + .255, .5, .11, .012, .004, 1), 'trim', '#f4f4ee'); M.add(cilindro(.02, .1, 0, 1.36, z1 + .0, 'Y', 8, .05), 'trim', '#d9a93a')
def interior(M, s, zb, zf, front, rear, wt, zF, top, dz):
    A = lambda b, c, sm=38: M.add(b, 'inside', c, True, sm); sill = s['sill']; piso = max(.62, sill - .62); deck = s.get('deck'); w = W - .08
    def sala(y0, y1, a, b, dz):   # suelo, paredes y techo vistos por dentro
        c = caja(0, (y0 + y1) / 2, (a + b) / 2, 2 * w, y1 - y0, a - b); bmesh.ops.reverse_faces(c, faces=c.faces); c.normal_update(); bmesh.ops.delete(c, geom=[f for f in c.faces if abs(f.normal.y) < .5], context='FACES'); A(c, '#59636a')
        for q in (-1, 1): A(caja(q * w, (y0 + min(y1, y0 + dz)) / 2, (a + b) / 2, .02, min(y1 - y0, dz), a - b), '#aeb6b6')
        A(caja(0, y1 - .02, (a + b) / 2, .3, .02, a - b - 1), '#fffbe8')
        for q in (-1, 1): A(caja(q * (w - .2), y1 - .1, (a + b) / 2, .34, .05, a - b - .6, .02, 1), '#d5dad8')
    col, col2 = s['seat'], '#%02x%02x%02x' % tuple(int(int(s['seat'][i:i + 2], 16) * .72) for i in (1, 3, 5))
    def asiento(x, y, z):
        c = caja(0, .42, .1, .43, .11, .42, .035, 1); r = caja(0, .74, -.12, .42, .6, .09, .035, 1); girar(r, 'X', -.13, (0, .44, -.12)); A(mover(c, x, y, z), col, 60); A(mover(r, x, y, z), col, 60); h = caja(0, 1.09, -.17, .27, .16, .075, .03, 1); A(mover(h, x, y, z), col2, 60); A(mover(caja(0, .2, .05, .06, .4, .28), x, y, z), '#3b4448')
    zz = zF(wt) - (2.4 if front else .5) - .1; b0 = zb + .15; f0 = zF(wt) - .1 if front else zf
    pisos = [(piso, 2.36 if deck else wt)] + ([(2.72, wt)] if deck else [])
    for i, (y, t) in enumerate(pisos):
        sala(y, t, f0, b0, sill - y if i == 0 else .1); lim = zz if i == 0 else f0 - .9; z = b0 + .5
        while z < lim:
            for x in (-.92, -.47, .47, .92):
                if i or x > 0 or abs(z - (dz[1] if front else -1.5)) > .85: asiento(x, y if i == 0 else y - .02, z)
            z += .86
        if s['id'] not in ('autocar', 'rural'):
            for z in [b0 + 1.4 + k * 1.72 for k in range(9)]:
                if z < lim: [A(tubo([(x, y, z), (x, t, z)], .018, 6), '#f0b429') for x in (-.24, .24)]
            for x in (-.24, .24): A(tubo([(x, t - .16, b0 + .6), (x, t - .16, lim)], .016, 6), '#f0b429')
    if front:   # conductor, volante y salpicadero
        z = zf - (1.15 + s['rake'] * .5); y = max(piso, sill - .5) + .1; asiento(.62, y - .1, z); pel = '#d9a077'; t = esfera(.2, 0, 0, 0, 12, 8); escalar(t, 1.05, 1.5, .75); A(mover(t, .62, y + .68, z + .02), '#2b4d86', 80); A(cilindro(.055, .12, .62, y + .98, z + .02, 'Y', 10), pel, 80); c = esfera(.115, 0, 0, 0, 14, 10); escalar(c, .88, 1.15, 1); A(mover(c, .62, y + 1.13, z + .04), pel, 80); g = esfera(.125, 0, 0, 0, 14, 8); escalar(g, .95, .75, 1.05); A(mover(g, .62, y + 1.2, z + .015), '#1f2c40', 80); A(caja(.62, y + 1.185, z + .16, .18, .015, .1, .006, 1), '#1f2c40')
        for q in (-1, 1): A(tubo([(.62 + q * .2, y + .85, z), (.62 + q * .27, y + .6, z + .15), (.62 + q * .17, y + .62, z + .42)], [.06, .05, .035], 8), '#2b4d86', 80); A(esfera(.045, .62 + q * .17, y + .63, z + .45, 8, 6), pel, 80); A(tubo([(.62 + q * .1, y + .36, z), (.62 + q * .11, y + .38, z + .42), (.62 + q * .11, y, z + .5)], [.085, .075, .05], 8), '#26303c', 80)
        v = torno([(.215 + .018 * math.cos(a), .018 * math.sin(a)) for a in [2 * math.pi * k / 6 for k in range(7)]], 22, 'Y'); girar(v, 'X', .7); A(mover(v, .62, y + .6, z + .5), '#15191b', 80); zz = zF(sill) - .42; A(caja(0, sill - .1 if not s.get('nose') else sill - .06, zz, 2 * w - .1, .24, .5, .08, 2), '#262d31')
def hoja(dh):
    M = Modelo(); w = .55; b = caja(0, 0, 0, .045, dh, w, .02, 1); M.add(b, 'trim', '#161b1e')
    for y0, y1, m in ((-dh / 2 + .42, dh / 2 - .07, 'glass'), (-dh / 2 + .06, -dh / 2 + .36, 'paint')): M.add(losa([(-w / 2 + .055, y0), (w / 2 - .055, y0), (w / 2 - .055, y1), (-w / 2 + .055, y1)], .012, -.026, .005, 1), m)
    M.add(tubo([(-.03, -dh * .12, w * .3), (-.07, -dh * .1, w * .3), (-.07, dh * .16, w * .3), (-.03, dh * .18, w * .3)], .011, 6), 'trim', '#f0b429'); return M
def rueda(tipo):
    """Radio 1 y ancho .3 reales: se escala en y, z"""
    M = Modelo(); t = [(.6, -.14), (.9, -.15), (.975, -.12), (1, -.08), (1, -.045), (.978, -.04), (.978, -.03), (1, -.025), (1, .025), (.978, .03), (.978, .04), (1, .045), (1, .08), (.975, .12), (.9, .15), (.78, .152), (.62, .14)]
    M.add(torno(t, 30), 'trim', GOMA, smooth=30); aro, fon, rad, cub = [('#b9c0c3', '#7f888c', '#c8ced1', '#dfe4e6'), ('#23282b', '#0c0f10', '#e4e9eb', '#c62832'), ('#c99a30', '#3a2a10', '#e6b94e', '#ffe29a'), ('#d5dbde', '#aeb6ba', '#eef2f3', '#8a9397')][tipo]
    for q in (1, -1):
        def ad(b, c, sm=38):
            if q < 0: girar(b, 'Y', math.pi)
            M.add(b, 'trim', c, True, sm)
        ad(torno([(.63, .13), (.655, .158), (.61, .16), (.585, .12), (.56, .02)], 30), aro)
        if tipo == 3: ad(torno([(.57, .1), (.5, .135), (.3, .15), (.27, .125), (.0, .13)], 30), rad, 60); ad(torno([(.42, .148), (.4, .156), (.38, .15)], 30), cub)
        else:
            ad(torno([(.58, .03), (.0, .03)], 24), fon); n = (10, 5, 12)[tipo]
            if tipo == 0:   # disco de acero con ventanas
                ad(torno([(.36, .115), (.3, .15), (.2, .17), (0, .175)], 24), rad, 50)
                for k in range(n): ad(girar(losa([(-.075, .34), (.075, .34), (.12, .585), (-.12, .585)], .03, .085, .01, 1), 'X', 2 * math.pi * k / n), rad)
            else:
                for k in range(n):
                    for e in ((-1, 1) if tipo == 1 else (0,)): b = losa([(-.045, .12), (.045, .12), (.05 if tipo == 1 else .032, .6), (-.05 if tipo == 1 else -.032, .6)], .055, .11, .012, 1); girar(b, 'X', e * .16); ad(girar(b, 'X', 2 * math.pi * k / n), rad)
        ad(cilindro(.15, .09, .165, 0, 0, 'X', 18, bisel=.015), cub)
        for k in range(10): a = 2 * math.pi * k / 10; ad(cilindro(.022, .035, .17 if tipo else .165, .235 * math.cos(a), .235 * math.sin(a), 'X', 6), '#8f999d')
    return M
if __name__ == '__main__':
    A = Archivo(); quiero = sys.argv[1:] or list(BUSES)
    for i in quiero:
        s = dict(BUSES[i], id=i); L = s['len']; wl = s.get('base', L * .54) / 2; zf = L / 2 - s.get('nose', 0)
        for suf, zb, z1, ej, fr, re in [('', -L / 2, zf, [-wl, wl], True, not s.get('tail'))] + ([('_cola', -s['tail'] - .25, -.25, [-s['axle']], False, True)] if s.get('tail') else []):
            M, top = casco(s, zb, z1, ej, fr, re)
            A.put('bus_' + i + suf, exportar(M, alcance=1.3, fuerza=.75))
        dy = 1.62 if s['sill'] > 1.5 else 1.5; A.put('hoja_' + i, exportar(hoja(min(2.1, top - 1.0)), suelo=False, ao=False))
    if len(quiero) == len(BUSES):
        for t in range(4): A.put('rueda_%d' % t, exportar(rueda(t), suelo=False, alcance=.5))
    A.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos-autobuses.js'), 'autobuses')
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos-autobuses.js'), 'a').write('Modelos.FORMA=%s;\n' % json.dumps({k: [v['ws'], v['rake'], v['sill']] for k, v in BUSES.items()}, separators=(',', ':')))
