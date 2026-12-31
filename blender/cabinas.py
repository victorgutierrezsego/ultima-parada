"""Puestos de conducción, uno por autobús, y sus volantes. Ejes de cabina.js: el ojo en el origen, x a la derecha, y arriba, -z hacia delante"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
BASE = dict(dash='#343d42', bajo='#4d565b', dark='#1d2326', trim='#566169', wall='#cfd3cf', rim='#1b2023', X=1.87, aro='normal', cost='#5d686d')
CABS = {
 'urbano': dict(), 'mini': dict(dash='#4f453d', bajo='#6d6156', trim='#c9632a', wall='#e8dccb', X=1.56, aro='deportivo', cost='#c9632a'),
 'doble': dict(dash='#2d3757', bajo='#3d486b', trim='#7d2430', wall='#e5d9bd', cost='#c9a14a'),
 'rural': dict(dash='#7a4c2a', bajo='#8a5a34', dark='#3a2a20', trim='#d8cba8', wall='#8fae98', rim='#efe6cf', aro='fino', cost='#d8cba8'),
 'autocar': dict(dash='#3d322f', bajo='#7a5236', trim='#332b28', wall='#b9a78e', rim='#33231d', X=2.02, aro='cuero', cost='#c9a14a'),
 'electrico': dict(dash='#dfe5e5', bajo='#c9d1d2', trim='#eef1f1', wall='#eef1f0', aro='plano', cost='#9aa6a9'),
 'articulado': dict(dash='#3b4249', bajo='#565e66', trim='#e2622b', wall='#d5d8da', cost='#e2622b'),
}
CR, NE = '#b9c2c5', '#15191b'
def rot(b, rx=0, ry=0, c=(0, 0, 0)):
    if rx: girar(b, 'X', rx, c)
    if ry: girar(b, 'Y', ry, c)
    return b
def lofteo(sec, n):   # secciones de n puntos
    b = malla([p for s in sec for p in s], [(i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k) for i in range(len(sec) - 1) for k in range(n - 1)]); return b
def mira(b, d):
    b.normal_update()
    if sum((f.normal * f.calc_area() for f in b.faces), Vector()).dot(Vector(d)) < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    return b
def curva(P, n=4):
    out = []; Q = [P[0]] + P + [P[-1]]
    for i in range(1, len(Q) - 2):
        for k in range(n): t = k / n; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(*Q[i - 1:i + 3])))
    return out + [P[-1]]
def cabina(i):
    C = {**BASE, **CABS[i]}; M = Modelo(); X = C['X']; mid = (X - .63) / 2; W2 = X + .75; S = lambda b, c, m='blando', sm=40, occ=True: M.add(b, m, c, occ, sm); cj = lambda x, y, z, w, h, d, r=.008, sg=2: caja(x, y, z, w, h, d, r, sg)
    old, ev = i == 'rural', i == 'electrico'; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))))
    # Salpicadero: perfil suave que se acerca al conductor a los lados
    top = [(-1.40, -.47), (-1.34, -.425), (-1.15, -.402), (-.98, -.402), (-.875, -.414), (-.822, -.445), (-.803, -.488)]; bajo = [(-.803, -.506), (-.80, -.56), (-.785, -.63), (-.75, -.70), (-.735, -.78), (-.735, -1.35)]
    if old: top = [(-1.40, -.44), (-1.3, -.412), (-1.0, -.408), (-.87, -.415), (-.815, -.43), (-.798, -.455), (-.798, -.49)]
    if ev: top = [(-1.40, -.46), (-1.3, -.42), (-1.1, -.405), (-.95, -.41), (-.87, -.425), (-.82, -.452), (-.803, -.488)]
    xs = [-.67 + (X + .72) * k / 34 for k in range(35)]; ade = lambda x: .055 * ss(.30, .58, x) * (1 - ss(.95, 1.35, x)) + .05 * ss(-.42, -.66, -(-x)) * 0 + (.05 * ss(.36, .62, -x))
    hoyo = lambda x, z: .046 * (1 - ss(.26, .35, abs(x))) * ss(-.99, -.90, z) * (1 - ss(-.835, -.803, z))   # hueco para ver entero el cuadro
    A = curva(top, 3); D = curva(bajo, 2); f = lambda x, z: z + ade(x) * ss(-1.3, -.85, z)
    S(mira(lofteo([[(x, y - hoyo(x, z), f(x, z)) for z, y in A] for x in xs], len(A)), (0, 1, .5)), C['dash'], sm=70); S(mira(lofteo([[(x, y, f(x, z)) for z, y in D] for x in xs], len(D)), (0, 0, 1)), C['bajo'], sm=70)
    S(mira(lofteo([[(x, y, f(x, -.803) + d) for y, d in ((-.486, -.004), (-.488, .004), (-.497, .0065), (-.506, .004), (-.508, -.004))] for x in xs], 5), (0, 0, 1)), C['cost'], 'brillo', 60)
    if not ev and not old:   # costura
        for k in range(int((X + .6) / .024)): x = -.63 + k * .024; S(cj(x, -.4275 - hoyo(x, -.845), f(x, -.845) + .002, .014, .0022, .003, 0), C['cost'], occ=False)
    fr = lambda x, y=-.56: f(x, -.80)
    # Visera y marco del cuadro
    n = Vector((0, math.sin(.32), math.cos(.32))); q = Vector((0, -.343, -.93)) - n * .0626; e = .25 if not ev else .262
    b = cj(0, 0, 0, 2 * e + .06, .278, .17, .05 if not ev else .022, 4); hu = cj(0, .0, .1, .474, .212, .076 * 2, .03 if not ev else .012, 3); b = restar(b, hu); mover(rot(b, -.32), *q); S(b, C['dark'] if not ev else '#23292c', sm=50)
    vw = e + .035; vis = [vw * math.sin(math.pi / 2 * k / 12) for k in range(-12, 13)]; caida = lambda x: -.226 - .075 * abs(x / vw) ** 5   # visera curva
    P = [(-1.05, -.030), (-1.0, .0), (-.90, .012), (-.845, .010), (-.828, .002), (-.836, -.007), (-.90, -.006), (-1.0, -.018)]; P = P + P[:1]
    S(mira(lofteo([[(x, caida(x) + y, z - .035 * abs(x / vw) ** 3) for z, y in P] for x in vis], len(P)), (0, 1, 0)), C['dash'] if not ev else '#23292c', sm=60)
    if not ev:
        ex = Vector((1, 0, 0)); ey = n.cross(ex) * 1
        for x, r in ((-.134, .0955), (.134, .0955)): a = torno([(r - .004, .0), (r - .003, .006), (r + .002, .007), (r + .004, .0)], 40, 'Y'); girar(a, 'X', math.pi / 2 - .32); mover(a, x, -.343, -.93); S(a, CR if i != 'doble' else '#c9a14a', 'brillo', 60)
    # Montantes, marco del parabrisas, techo, parasol
    pw = .15 if old else .085 if i in ('autocar', 'electrico') else .115
    def montante(x, s):
        w = pw / 2; P = [(-w, -.05), (-w * .7, .035), (0, .05), (w * .7, .035), (w, -.05)]; b = lofteo([[(x + a * (1 + .5 * abs(t - .45)) + s * .03 * (t - .5), -.62 + 1.55 * t, -1.27 + c + .10 * t) for a, c in P] for t in [k / 8 for k in range(9)]], 5); S(mira(b, (0, 0, 1)), C['wall'] if not old and not ev else C['trim'], sm=60)
        for a in (-w, w): S(tubo([(x + a * (1 + .5 * abs(t - .45)) + s * .03 * (t - .5), -.62 + 1.55 * t, -1.325 + .10 * t) for t in [k / 6 for k in range(7)]], .009, 6), NE, sm=70)
    montante(-.64, -1); montante(X + .01, 1); lo = .09 if i == 'doble' else .06 if old else 0
    H = curva([(-1.36, .555), (-1.29, .56), (-1.2, .585), (-1.05, .655), (-.8, .74), (-.45, .79), (.6, .80)], 3); S(mira(lofteo([[(x, y - lo, z) for z, y in H] for x in (-.72, mid, X + .1)], len(H)), (0, -1, 0)), C['wall'], sm=70); S(tubo([(x, .553 - lo, -1.345) for x in (-.7, mid, X + .08)], .012, 6), NE, sm=70)
    S(cj(.06, .475 - lo, -1.14, .98, .19, .008, .003, 1), '#20262a' if not old else '#4b3a2c', sm=30); S(tubo([(-.44, .575 - lo, -1.14), (.56, .575 - lo, -1.14)], .017, 10), C['dark'], sm=70); S(tubo([(-.43, .378 - lo, -1.138), (.55, .378 - lo, -1.138)], .007, 6), CR, 'brillo', 70)
    for x in (.95, 1.25) if X > 1.6 else (1.05,): S(rot(cj(x, .70 - lo, -.9, .2, .03, .13, .012, 2), .28, 0, (x, .70 - lo, -.9)), C['dark']); [S(rot(cj(x - .07 + k * .02, .684 - lo, -.9, .006, .006, .1, 0), .28, 0, (x, .70 - lo, -.9)), '#5d676b', occ=False) for k in range(8)]
    # Lado del conductor: puerta con reposabrazos, marco de ventanilla y botonera
    P = curva([(-1.3, -.70), (-.40, -.70), (-.375, -.672), (-.355, -.64), (-.345, -.655), (-.345, -.70)], 3); S(mira(lofteo([[(x, y, z) for y, x in P] for z in (-1.3, -.7, .5)], len(P)), (1, 1, 0)), C['bajo'], sm=60); S(cj(-.655, -.46, -.33, .09, .06, .5, .025, 3), C['dash'], sm=70); S(tubo([(-.66, -.352, z) for z in (-1.28, -.4, .5)], .012, 6), NE, sm=70)
    for z, w in ((-.33, .075), (-.93, .03)): S(cj(-.685, .2, z, .05, 1.15, w, .015, 2), C['wall'] if w > .05 else NE, sm=50); S(cj(-.655, .2, z + w / 2 + .005, .012, 1.15, .012, .004, 1), NE)
    if i != 'rural': S(cj(-.622, .1, -.33, .03, .05, .045, .01, 2), NE); S(tubo([(-.61, .08, -.325), (-.60, -.2, -.30), (-.585, -.6, -.1)], .013, 6), '#23292c', sm=80)
    # Lado de las puertas
    xr = X + .06; S(mira(lofteo([[(x, y, z) for y, x in [(-1.3, xr), (-.42, xr), (-.40, xr + .02), (-.40, xr + .06)]] for z in (-1.3, -.7)], 4), (-1, 1, 0)), C['bajo'], sm=40)
    for z, w in ((-.69, .07), (.10, .07)): S(cj(xr, .0, z, .06, 1.7, w, .015, 2), C['wall'], sm=50)
    for q, z in ((0, -.49), (1, -.10)):
        for zz in (z - .175, z + .175): S(cj(xr + .03, -.1, zz, .035, 1.7, .03, .006, 1), NE)
        for y in (.72, -.35): S(cj(xr + .03, y, z, .035, .04, .36, .006, 1), NE)
        S(tubo([(xr + .01, -.3, z + .165), (xr - .035, -.27, z + .165), (xr - .035, .22, z + .165), (xr + .01, .25, z + .165)], .011, 7), '#f0b429', 'brillo', 70)
    S(cj(mid, -1.33, -.35, W2, .04, 2.0, .004, 1), '#3a4145')   # suelo
    # Mandos
    def boton(x, y, z, c, w=.030, g=.024): b = cj(x, y, z, w, .012, g, .004, 2); return b, c
    if not old:   # consola izquierda inclinada, con teclas iluminadas, freno de estacionamiento
        o = (-.455, -.425, -.85); K = []; S(rot(cj(*o, .27, .045, .20, .015, 3), .30, 0, o), C['dark'], sm=50); cs = ['#38e08a', '#e9eef0', '#4aa3e0', '#e9eef0', '#e9eef0', '#38e08a', '#e9eef0', '#4aa3e0'] if ev else ['#ff4b3e', '#ffd02e', '#37d67a', '#e9eef0', '#4aa3e0', '#e9eef0', '#ffb02e', '#e9eef0']
        for k, c in enumerate(cs): x, z = o[0] - .054 + (k % 4) * .044, o[2] + .045 - (k // 4) * .05; S(rot(cj(x, o[1] + .027, z, .036, .012, .036, .004, 2), .30, 0, o), '#2f383c' if not ev else '#eef2f2', 'brillo'); S(rot(cj(x, o[1] + .0338, z - .006, .014, .0012, .009, 0), .30, 0, o), c, 'luz', occ=False)
        S(rot(cilindro(.007, .05, o[0] - .105, o[1] + .045, o[2] + .03, 'Y', 8), .30, 0, o), CR, 'brillo'); S(rot(esfera(.017, o[0] - .105, o[1] + .075, o[2] + .03), .30, 0, o), '#c42a2a', 'brillo', 80)
    def rejilla(x, y=-.555, w=.13, h=.075):
        z = fr(x) - .002; b = restar(cj(x, y, z, w, h, .03, .012, 3), cj(x, y, z + .015, w - .02, h - .02, .034, .006, 2)); S(b, C['dark'], sm=50); [S(rot(cj(x, y - h / 2 + .02 + k * .0125, z + .006, w - .018, .003, .018, 0), .5, 0, (x, y - h / 2 + .02 + k * .0125, z + .006)), '#3b4549' if not ev else '#aab4b6') for k in range(int((h - .024) / .0125))]; S(cj(x + .02, y, z + .017, .012, .012, .01, .003, 1), CR, 'brillo')
    if old:
        for x in (1.0, 1.55): rejilla(x, -.56, .12, .05)
    else:
        rejilla(-.3 if ev else .33, -.555); rejilla(.98 if i != 'mini' else 1.02); X > 1.6 and rejilla(1.62)
        z = fr(.6); S(cj(.63, -.565, z + .004, .24, .085, .02, .008, 2), C['dark'], sm=50); S(cj(.63, -.547, z + .0155, .13, .032, .002, .0008, 1), '#0a1214', 'brillo'); S(cj(.612, -.547, z + .0172, .07, .010, .0006, 0), '#8fd9c8', 'luz', occ=False); [S(cilindro(.013, .02, .63 + s * .092, -.555, z + .022, 'Z', 18, bisel=.003), CR, 'brillo') for s in (-1, 1)]; [S(cj(.572 + k * .023, -.588, z + .016, .018, .011, .006, .002, 1), '#4b565b') for k in range(6)]
        S(cj(1.32, -.56, fr(1.32) + .002, .34, .11, .012, .008, 2), C['dash'], sm=50); S(cj(1.32, -.52, fr(1.32) + .012, .05, .012, .012, .003, 1), C['dark'])   # guantera
    def expendedora():
        o = (.80, -.36, -.93); b = losa([(-.09, -.09), (.10, -.09), (.115, -.02), (.02, .115), (-.09, .115)], .25, 0, .014, 3); mover(b, *o); S(b, '#3a4448', sm=45); a = math.atan2(.135, .095); g = lambda b: mover(rot(b, -(math.pi / 2 - a)), .80, -.36 + .0475 + .002, -.93 + .0675 + .002)
        S(g(cj(0, .012, .001, .2, .115, .004, .002, 1)), '#0b1416', 'brillo'); S(g(cj(0, .035, .0035, .17, .026, .0008, 0)), '#8fd9c8', 'luz', occ=False); [S(g(cj(-.068 + (k % 5) * .034, -.004 - (k // 5) * .024, .0035, .027, .016, .0008, 0)), ['#4aa3e0', '#ffd02e', '#37d67a', '#e9eef0', '#ff8a4a'][k % 5], 'luz', occ=False) for k in range(10)]; S(cj(.80, -.425, -.812, .1, .012, .01, .002, 1), '#0a0d0e')
        S(cj(1.17, -.33, -.84, .115, .2, .075, .02, 3), '#f0b429', 'brillo', 60); S(cj(1.17, -.295, -.801, .082, .07, .003, .001, 1), '#0b1416', 'brillo'); S(cj(1.17, -.295, -.7985, .05, .012, .001, 0), '#37d67a', 'luz', occ=False); S(tubo([(1.17, -.42, -.86), (1.17, -.6, -.88)], .016, 8), CR, 'brillo', 70)
    barra = lambda x, c='#f0b429': (S(tubo([(x, -1.31, -.70), (x, -.36, -.70), (x, .35, -.71), (x + .02, .6, -.77), (x + .06, .8, -.88)], .0185, 12), c, 'brillo', 80), S(cilindro(.03, .05, x, -.44, -.70, 'Y', 14, bisel=.004), C['dark']))
    def pantalla(x, y, z, w, ry=-.25, rx=-.2):   # marco: el cristal lo pinta el juego
        h = w * .625; b = restar(cj(0, 0, -.012, w + .032, h + .032, .024, .010, 3), cj(0, 0, .008, w + .002, h + .002, .0165, 0)); L = [(b, C['dark'], 'brillo'), (cilindro(.014, .10, 0, -h / 2 - .03, -.03, 'Y', 10), C['dark'], 'blando')]
        for b, c, m in L: girar(b, 'X', rx); girar(b, 'Y', ry); S(mover(b, x, y, z), c, m, 50)
    if i == 'urbano': expendedora(); barra(1.5)
    if i == 'articulado': expendedora(); barra(1.5); pantalla(.43, -.3, -1.0, .27, -.35)
    if i == 'doble':
        pantalla(.45, -.29, -1.0, .29, -.35); expendedora(); la = '#c9a14a'
        for k in range(6): S(cj(X - .17, -.72 + k * .25, -.52 + k * .1, .36, .035, .21, .008, 2), C['trim']); S(cj(X - .17, -.70 + k * .25, -.42 + k * .1, .36, .012, .02, .003, 1), la, 'brillo')
        S(tubo([(X - .37, -.45, -.62), (X - .37, .1, -.40), (X - .37, .8, -.12)], .017, 10), la, 'brillo', 80)
        for z, y in ((-.735, -.74), (-.742, -.60)): S(mira(lofteo([[(x, y + a, f(x, z - (.05 if y > -.7 else 0)) + b + .004) for a, b in ((-.007, 0), (-.004, .005), (.004, .005), (.007, 0))] for x in xs], 4), (0, 0, 1)), la, 'brillo', 60)
    if i == 'mini':
        pantalla(.36, -.27, -.98, .2, -.3); barra(1.3, '#d8dde0'); S(torno([(0, 0), (.032, 0), (.044, .07), (.048, .072), (.048, .082), (.042, .082), (.040, .07), (0, .07)], 18, 'Y') and mover(torno([(0, 0), (.032, 0), (.044, .07), (.048, .072), (.048, .082), (.042, .082), (.040, .07), (0, .07)], 18, 'Y'), .98, -.408, -1.08), '#c9683a', sm=40)
        R = random.Random(1)
        for k in range(16):   # suculenta
            a = k * 2.4; t = k / 16; l = .055 - .03 * t; b = esfera(1, 0, 0, 0, 8, 6); escalar(b, .012, .006, l * .5); mover(b, 0, 0, l * .5); girar(b, 'X', -.25 - t * 1.0); girar(b, 'Y', a); S(mover(b, .98, -.328 + t * .012, -1.08), ['#6fae74', '#5a9a63', '#8cc489'][k % 3], sm=80)
    if old:
        S(cj(mid, .1, -1.30, .05, 1.35, .05, .014, 2), C['trim'], sm=50)
        K = 11; E = []   # capó visto desde dentro
        for z, w, h in ((-1.36, 1.0, -.47), (-1.8, .92, -.475), (-2.4, .82, -.51), (-3.0, .72, -.575), (-3.25, .66, -.64), (-3.32, .60, -.76)): P = [(w, h - .5)] + [(w - .3 + .3 * math.cos(math.pi / 2 * k / 6), h - .26 + .26 * math.sin(math.pi / 2 * k / 6)) for k in range(7)]; E.append([(mid + x, y, z) for x, y in P] + [(mid, h + .025, z)] + [(mid - x, y, z) for x, y in P[::-1]])
        S(mira(lofteo(E, len(E[0])), (0, 1, 0)), '#ffffff', 'paint', 60); S(tubo([(mid, -.442, -1.4), (mid, -.447, -1.8), (mid, -.482, -2.4), (mid, -.547, -3.0), (mid, -.612, -3.24)], .012, 8), CR, 'brillo', 80)
        for s in (-1, 1): b = esfera(1, 0, 0, 0, 22, 14); escalar(b, .27, .22, .62); S(mover(b, mid + s * 1.0, -.80, -2.7), '#ffffff', 'paint', 80); S(mover(esfera(.15, 0, 0, 0, 16, 10), mid + s * .86, -.70, -3.16), CR, 'brillo', 80)
        S(mover(cilindro(.022, .03, 0, 0, 0, 'Y', 14, r2=.012), mid, -.595, -3.24), CR, 'brillo'); b = esfera(1, 0, 0, 0, 12, 8); escalar(b, .014, .03, .06); S(mover(rot(b, .5), mid, -.545, -3.22), CR, 'brillo', 80)
        S(tubo([(.38, -1.2, -.80), (.38, -.8, -.77), (.365, -.6, -.70), (.36, -.47, -.655)], [.012, .011, .009, .008], 10), CR, 'brillo', 80); S(mover(esfera(.031, 0, 0, 0, 18, 12), .36, -.45, -.648), '#1c1512', 'brillo', 80); S(cilindro(.075, .05, .385, -.80, -.77, 'Y', 16, r2=.03), '#241b15', sm=60)
        z = fr(.72); S(cj(.72, -.565, z + .008, .33, .115, .03, .012, 3), '#2c211a', 'brillo', 50); S(cj(.72, -.545, z + .0235, .2, .042, .002, .0008, 1), '#ffca6a', 'luz'); S(cj(.75, -.545, z + .0255, .003, .036, .002, 0), '#c0392b', 'luz', occ=False); [S(cilindro(.019, .03, x, -.565, z + .03, 'Z', 20, bisel=.004), '#e8dcc0', 'brillo') for x in (.582, .858)]; [S(cj(.66 + k * .03, -.60, z + .024, .024, .012, .01, .002, 1), '#e8dcc0', 'brillo') for k in range(5)]
        for x in (1.16, 1.28, 1.40): S(cilindro(.014, .034, x, -.55, fr(x) + .014, 'Z', 16, bisel=.004), '#e8dcc0', 'brillo'); S(cilindro(.02, .006, x, -.55, fr(x), 'Z', 16), CR, 'brillo')
        for k in range(3): S(cilindro(.013, .03, -.5 + k * .07, -.55, fr(-.45) + .01, 'Z', 14, bisel=.003), ['#e8dcc0', '#c0392b', '#e8dcc0'][k], 'brillo')
    if i == 'autocar':
        pantalla(.47, -.27, -1.0, .31, -.35); V = []; m = 110   # cortinilla plisada
        for k in range(m + 1): x = -.6 + (X + .55) * k / m; d = .018 * math.sin(k * 1.05); V.append([(x, .60, -1.12 + d * .5), (x, .50, -1.13 + d), (x, .425 + .012 * abs(math.sin(k * .131)), -1.13 + d * 1.2)])
        b = mira(lofteo(V, 3), (0, 0, 1)); S(b, '#8a3338', sm=80); S(tubo([(V[k][2][0], V[k][2][1], V[k][2][2]) for k in range(0, m + 1)], .005, 4), '#c9a14a', sm=80)
        t = torno([(0, 0), (.028, 0), (.034, .02), (.036, .095), (.033, .095), (.031, .075), (0, .075)], 24, 'Y'); S(mover(t, .84, -.405, -.94), '#f4f1e8', 'brillo', 40); S(cilindro(.031, .002, .84, -.328, -.94, 'Y', 20), '#3a2216', 'brillo'); a = [(.875 + .022 * math.sin(q), -.355 + .024 * math.cos(q), -.94) for q in [math.pi * k / 8 for k in range(9)]]; S(tubo(a, .0055, 7), '#f4f1e8', 'brillo', 80)
        S(tubo(curva([(-.56, -.41, -.98), (-.55, -.25, -1.0), (-.49, -.15, -.97), (-.40, -.145, -.87)], 6), .0055, 7), '#22282b', sm=80); b = esfera(1, 0, 0, 0, 12, 8); escalar(b, .019, .019, .026); S(mover(b, -.395, -.145, -.862), '#14181a', sm=80)
    if ev:
        pantalla(.52, -.27, -.99, .4, -.35); L = '#38e08a'
        for y, z in ((-.52, -.803), (-.715, -.747)): S(mira(lofteo([[(x, y + a, f(x, z) + .006) for a in (-.0035, .0035)] for x in xs], 2), (0, 0, 1)), L, 'luz', occ=False)
        S(cj(-.638, -.335, -.4, .006, .007, 1.7, 0), L, 'luz', occ=False); S(cj(mid, .705, -.72, X - .4, .012, .05, .004, 1), '#f3fff9', 'luz', occ=False)
    return M
def volante(i):
    """En el plano xy, centrado; el conductor está en +z. La marca amarilla, arriba"""
    C = {**BASE, **CABS[i]}; M = Modelo(); a = C['aro']; R = .212; T = .0125 if a == 'fino' else .0155; S = lambda b, c, m='blando', sm=60: M.add(b, m, c, True, sm)
    V = []; n, m = 72, 12
    for k in range(n):
        q = 2 * math.pi * k / n
        for j in range(m):
            t = 2 * math.pi * j / m; r = T
            if a == 'fino': r += .0011 * math.sin(k * math.pi / 2) if 0 else (.0012 if (k % 3 == 0 and -1 < math.cos(t) < -.2) else 0) * -1
            d = R + r * math.cos(t); V.append((d * math.sin(q), d * math.cos(q), r * math.sin(t)))
    b = malla(V, [(k * m + j, k * m + (j + 1) % m, ((k + 1) % n) * m + (j + 1) % m, ((k + 1) % n) * m + j) for k in range(n) for j in range(m)]); bmesh.ops.recalc_face_normals(b, faces=b.faces); mk = lin('#ffd02e'); rc = lin(C['rim'])
    t = b.verts.layers.float_color.new('tinte')
    for v in b.verts: v[t] = (*rc, 1)
    S(b, C['rim'], 'brillo' if a == 'fino' else 'blando', 80)
    mk = tubo([((R) * math.sin(q), R * math.cos(q), 0) for q in [-.07 + .14 * k / 6 for k in range(7)]], T + .0012, 14); S(mk, '#ffd02e', 'blando', 50)
    if a in ('cuero', 'normal', 'deportivo'):   # costura por dentro del aro
        cs = {'cuero': '#c9a14a', 'normal': '#4b565b', 'deportivo': '#c9632a'}[a]
        for k in range(64):
            q = 2 * math.pi * (k + .5) / 64
            if math.cos(q) > .995: continue
            b = caja(0, 0, 0, .0022, .0085, .0022); girar(b, 'Z', .5); mover(b, 0, R - T * .93, T * .45); girar(b, 'Z', -q); S(b, cs, 'blando', 20)
        for k in ((math.pi / 2, -math.pi / 2, math.pi)): S(tubo([(R * math.sin(q), R * math.cos(q), 0) for q in (k - .15, k - .14, k + .14, k + .15)], [T, T + .001, T + .001, T], 12), C['dark'], 'blando', 50)
    met = '#aeb8bb'
    def radio(q, w0, w1, c, mt, gr=.012, z0=-.022, agu=False):
        P = [(-w0 / 2, .035), (w0 / 2, .035), (w1 / 2 * 1.0, R * .55), (w1 / 2 * 1.35, R - T * .5), (-w1 / 2 * 1.35, R - T * .5), (-w1 / 2, R * .55)]; b = malla([(x, y, z0 + (y / R) * .018 - gr / 2) for x, y in P] + [(x, y, z0 + (y / R) * .018 + gr / 2) for x, y in P], [(5, 4, 3, 2, 1, 0), (6, 7, 8, 9, 10, 11)] + [(k, (k + 1) % 6, 6 + (k + 1) % 6, 6 + k) for k in range(6)]); bmesh.ops.recalc_face_normals(b, faces=b.faces)
        if agu: b = restar(b, *[cilindro(.0085, .1, 0, y, 0, 'Z', 14) for y in (.095, .125, .155)])
        bmesh.ops.bevel(b, geom=[e for e in b.edges if e.calc_face_angle(0) > .6], offset=.0022, segments=2, profile=.5, affect='EDGES', clamp_overlap=True); S(girar(b, 'Z', -q), c, mt, 40)
    P2 = math.pi / 2
    if a == 'fino':
        for q in (P2, -P2, math.pi):
            for e in (-.09, .09): S(girar(tubo([(e * .3, .03, -.012), (e * .75, R * .5, -.006), (e * .95, R - .004, 0)], .0036, 8), 'Z', -q), CR, 'brillo', 80)
        S(torno([(.128, -.003), (.133, -.003), (.1335, .003), (.1275, .003)], 40, 'Y') and girar(torno([(.127, -.0035), (.1305, -.0045), (.134, -.0035), (.134, .0035), (.1305, .0045), (.127, .0035)], 44, 'Y'), 'X', P2), CR, 'brillo', 80)
    elif a == 'plano':
        for q in (P2 + .12, -P2 - .12): radio(q, .075, .05, '#d5dcdc', 'brillo')
        for q in (P2 + .12, -P2 - .12):
            for k in range(3): S(girar(caja(0, .108 + k * .022, .003, .026, .015, .006, .003, 2), 'Z', -q), '#2f383c', 'brillo', 40)
    elif a == 'deportivo':
        for q in (P2, -P2): radio(q, .05, .036, met, 'brillo', .007, agu=True)
        for q in (math.pi - .25, math.pi + .25): radio(q, .03, .02, met, 'brillo', .007)
    else:
        for q in (P2, -P2): radio(q, .07 if a == 'normal' else .075, .04, C['trim'] if a == 'normal' else '#3d2c25', 'blando', .02)
        radio(math.pi, .05, .034, C['trim'] if a == 'normal' else '#3d2c25', 'blando', .02)
        for q in (P2, -P2):
            for k in range(2): S(girar(caja(0, .092 + k * .024, .0035, .024, .016, .008, .003, 2), 'Z', -q), '#dfe4e5' if k else '#2a3236', 'brillo', 40)
    if a == 'plano': S(caja(0, 0, -.006, .19, .115, .04, .018, 4), '#e8eded', 'blando', 50); S(caja(0, 0, .0135, .05, .01, .003, .001, 1), '#38e08a', 'luz')
    else:
        r = .048 if a == 'fino' else .064; b = torno([(0, .016), (r * .55, .0145), (r * .85, .009), (r * .98, .0), (r, -.012), (r * .9, -.03), (0, -.03)], 36, 'Y'); girar(b, 'X', P2); S(b, C['trim'] if a == 'fino' else C['dark'], 'brillo' if a == 'fino' else 'blando', 60)
        c = torno([(0, .0215), (.02, .0205), (.026, .0175), (.028, .012)], 30, 'Y'); girar(c, 'X', P2); S(c, {'cuero': '#c9a14a'}.get(a, '#c62a30'), 'brillo', 70); c = torno([(.0275, .014), (.029, .0185), (.0315, .0175), (.033, .012)], 30, 'Y'); girar(c, 'X', P2); S(c, CR, 'brillo', 70)
    return M
def sueltas(A, kw):
    M = Modelo(); W, H = .31, .44   # retrovisor
    b = restar(caja(0, 0, -.012, W + .045, H + .045, .075, .032, 4), caja(0, 0, .04, W + .002, H + .002, .03)); M.add(b, 'blando', '#1b2023', smooth=50); M.add(tubo([(0, H / 2 + .0, -.03), (0, H / 2 + .10, -.045), (0, H / 2 + .4, -.03)], .017, 10), 'blando', '#1b2023', smooth=80); M.add(caja(0, H / 2 + .06, -.04, .06, .05, .05, .012, 2), 'blando', '#262d31'); A.put('retrovisor', exportar(M, **kw))
    M = Modelo(); M.add(tubo([(0, 0, 0), (0, .06, .006), (0, .42, .0)], [.011, .008, .006], 8), 'blando', NE, smooth=70); M.add(cilindro(.02, .025, 0, 0, 0, 'Z', 14, bisel=.004), 'blando', NE); M.add(caja(0, .40, -.006, .012, .5, .012, .003, 1), 'blando', '#22282b'); M.add(caja(0, .40, -.017, .004, .5, .012), 'blando', '#0c0f10'); M.add(caja(0, .41, .004, .02, .05, .014, .004, 1), 'blando', NE); A.put('escobilla', exportar(M, **kw))
    M = Modelo(); M.add(tubo([(0, 0, 0), (.09, .004, .004), (.15, .012, .012)], [.007, .0062, .0075], 10), 'blando', '#262d31', smooth=80); M.add(tubo([(.15, .012, .012), (.158, .0128, .0135), (.185, .0165, .018), (.19, .017, .019)], [.008, .0105, .0105, .006], 12), 'blando', '#1b2023', smooth=60); M.add(tubo([(.146, .0112, .0112), (.151, .0118, .0122)], .0092, 12), 'brillo', CR, smooth=60); A.put('palanca', exportar(M, **kw))
    M = Modelo(); b = torno([(.05, -.02), (.062, -.03), (.066, -.12), (.058, -.36), (.05, -.4)], 24, 'Y'); girar(b, 'X', math.pi / 2); M.add(b, 'blando', '#22292c', smooth=60); A.put('columna', exportar(M, **kw))
    def colgante(): 
        M = Modelo()
        for k, (x, y, r) in enumerate(((-.022, -.145, .3), (.03, -.17, -.4))):
            pz = [(caja(0, 0, 0, .046, .046, .046, .008, 3), '#d8262f')]; D = lambda u, v, ej: pz.append((girar(cilindro(.0046, .001, u, v, .0232, 'Z', 12), ej[0], ej[1]), '#ffffff'))
            for u, v in ((-.011, -.011), (.011, .011), (0, 0)): D(u, v, ('X', 0))
            for u, v in ((-.011, -.011), (.011, .011), (-.011, .011), (.011, -.011)): D(u, v, ('Y', math.pi / 2)); D(u, v, ('X', -math.pi / 2))
            for u in (-.011, .011): D(u, 0, ('Y', -math.pi / 2)); 
            for b, c in pz: girar(b, 'X', r); girar(b, 'Z', r); M.add(mover(b, x, y, 0), 'brillo', c, c != '#ffffff')
            M.add(tubo([(0, 0, 0), (x * .6, y * .5, 0), (x, y + .02, 0)], .0013, 5), 'blando', '#e8dcc0')
        return M
    A.put('dados', exportar(colgante(), **kw))
    M = Modelo(); p, o = '#b98149', '#8a5a34'; el = lambda sx, sy, sz, x, y, z, c, m='blando': M.add(mover(escalar(esfera(1, 0, 0, 0, 16, 11), sx, sy, sz), x, y, z), m, c, smooth=80)   # cabeza del perrito
    el(.031, .029, .030, 0, .026, .008, p); el(.016, .013, .019, 0, .017, .034, '#d9ab78'); el(.0062, .005, .005, 0, .024, .051, '#14100e', 'brillo')
    for q in (-1, 1): el(.0085, .023, .014, q * .031, .022, .004, o); el(.0048, .0052, .003, q * .0125, .034, .0345, '#120d0b', 'brillo'); el(.0013, .0013, .001, q * .0115, .036, .0374, '#ffffff', 'luz')
    A.put('perro_cabeza', exportar(M, **kw)); M = Modelo(); el(.040, .036, .056, 0, 0, -.01, p); el(.026, .03, .024, 0, .012, .03, p); [el(.011, .012, .020, q * .022, -.026, z, p) for q in (-1, 1) for z in (.035, -.035)]; el(.008, .008, .026, 0, .014, -.066, o); M.add(tubo([(.023 * math.sin(a), .030 + .0, .032 + .021 * math.cos(a)) for a in [6.2832 * k / 14 for k in range(15)]], .0042, 6), 'brillo', '#c62a30', smooth=80); A.put('perro', exportar(M, **kw))
if __name__ == '__main__':
    A = Archivo(); ids = sys.argv[1:] or list(CABS)
    for i in ids: A.put('cab_' + i, exportar(cabina(i), suelo=False, alcance=.35, fuerza=.75, sep=.004)); A.put('vol_' + i, exportar(volante(i), suelo=False, alcance=.05, fuerza=.7, sep=.0015))
    sueltas(A, dict(suelo=False, alcance=.05, fuerza=.7, sep=.0015)); A.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos-cabinas.js'), 'cabinas')
