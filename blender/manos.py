"""Manos del conductor agarradas al aro, brazos, y piezas sueltas de la cabina. Ejes de la mano: x sigue el aro, y sale hacia fuera, z viene hacia el conductor"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
ARO = .0155
def pinta(bm, f):
    t = bm.verts.layers.float_color.get('tinte') or bm.verts.layers.float_color.new('tinte')
    for v in bm.verts: v[t] = (*f(v.co, v.normal), 1)
    return bm
def suaviza(P, n=5):
    """Curva Catmull-Rom con radios"""
    out = []; Q = [P[0]] + P + [P[-1]]
    for i in range(1, len(Q) - 2):
        for k in range(n):
            t = k / n; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(*Q[i - 1:i + 3])))
    return out + [P[-1]]
def tira(P, n=12): C = suaviza(P); return [tubo([c[:3] for c in C], [max(.001, c[3]) for c in C], n), esfera(P[0][3], *P[0][:3], 12, 8), esfera(P[-1][3], *P[-1][:3], 12, 8)]
def mano():
    """Mano izquierda (el pulgar hacia +x). La derecha es su reflejo"""
    B = []; nud = []; pun = []; mu = Vector((-.046, .047, .062)); pl = lambda a, R, x: (x, math.sin(a) * R, -math.cos(a) * R)
    for k, (x, r, l) in enumerate(((.0325, .0088, 1.0), (.0125, .0092, 1.06), (-.0075, .0088, 1.0), (-.0262, .0077, .86))):
        R = ARO + r + .0008; a = [1.98, 1.25, .45, -.1, -.75, -1.35, -1.8 - .35 * l]; g = [1.18, 1.06, 1.12, 1.02, .98, .9, .8]; P = [pl(t, R + (.0085, .004, .0025, .0005, 0, 0, 0)[i], x + (-.003, -.001, 0, 0, 0, .001, .0015)[i] * (1 if k < 2 else -1) * .8) + (r * g[i],) for i, t in enumerate(a)]
        B += tira(P); nud.append(Vector(P[0][:3])); pun.append((Vector(P[-1][:3]), a[-1], r))
        w = mu + Vector((.012 - k * .007, .010 - k * .006, -.004 - k * .002)); m = Vector(P[0][:3]).lerp(w, .5) + Vector((0, .004, .002)); B += tira([P[0][:3] + (r * 1.22,), tuple(m) + (.0125,), tuple(w) + (.0135,)])
        m2 = Vector(P[0][:3]).lerp(w, .55) + Vector((0, -.008, .002)); B += tira([pl(2.1, ARO + .013, x * .9) + (.0095,), tuple(m2) + (.0125,), tuple(w) + (.012,)])
    TH = [(-.026, .038, .060, .0135), (-.002, .030, .052, .0150), (.022, .0215, .040, .0128), (.040, .0150, .0330, .0098), (.054, .0105, .0290, .0104), (.069, .0070, .0262, .0088), (.0765, .0052, .0252, .0066)]; B += tira(TH)
    B += tira([(.024, .027, .024, .0085), (.014, .031, .030, .012), (.0, .036, .040, .013)]); B += tira([(-.030, .029, .020, .010), (-.040, .033, .036, .0125), tuple(mu + Vector((-.006, -.006, -.002))) + (.013,)])   # membrana del pulgar y canto de la mano
    d = CODO; ant = [tuple(mu + d * t) for t in (-.004, .022, .055)]; q = d.cross(Vector((0, 1, 0))).normalized()
    for s in (-1, 1): B += tira([tuple(Vector(p) + q * s * .009) + (r,) for p, r in zip(ant, (.0165, .0158, .0165))])
    b = fundir(unir(*B), .0016, 5, 5200); b.normal_update(); base, rojo, clara = lin('#e2a67e'), lin('#c97a5c'), lin('#f0bd97')
    def piel(p, n):
        c = Vector(base); f = min((p - k).length for k in nud); c = c.lerp(Vector(rojo), max(0, 1 - f / .013) * .5); t = min([(p - k[0]).length for k in pun] + [(p - Vector(TH[-1][:3])).length]); c = c.lerp(Vector(rojo), max(0, 1 - t / .016) * .45)
        an = math.atan2(p.y, -p.z); fr = math.hypot(p.y, p.z)   # pliegues de las falanges
        if fr > ARO + .008 and p.x < .045:
            for a0 in (.45, -.75): c *= 1 - .22 * math.exp(-((an - a0) / .045) ** 2)
        for x0 in (.040, .0585): 
            if p.z > .024 and p.y < .03: c *= 1 - .16 * math.exp(-((p.x - x0) / .0013) ** 2)
        c = c.lerp(Vector(clara), max(0, n.y * .25)); return c
    pinta(b, piel); M = Modelo(); M.add(b, 'piel', smooth=80); u0 = '#f3c9ae'
    def una(p, sale, largo, r, m='piel'):
        z = sale.normalized(); y = (largo - z * largo.dot(z)).normalized(); x = y.cross(z); e = esfera(1, 0, 0, 0, 14, 9); bmesh.ops.transform(e, matrix=Matrix(((x.x * r * .74, y.x * r * .98, z.x * r * .3, 0), (x.y * r * .74, y.y * r * .98, z.y * r * .3, 0), (x.z * r * .74, y.z * r * .98, z.z * r * .3, 0), (0, 0, 0, 1))), verts=e.verts); mover(e, *(p + z * r * .74)); bmesh.ops.recalc_face_normals(e, faces=e.faces)
        pinta(e, lambda c, n: Vector(lin(u0)).lerp(Vector((.93, .74, .62)), max(0, min(1, ((c - p).dot(y) / r - .55) * 5)))); M.add(e, m, smooth=80)
    for p, a, r in pun: una(p, Vector((0, math.sin(a), -math.cos(a))), Vector((0, -math.cos(a), -math.sin(a))), r * .8)
    a, c = Vector(TH[-1][:3]), Vector(TH[-3][:3]); una(a.lerp(c, .2), Vector((0, .42, .9)), a - c, .0092); return M
def brazo():
    """Antebrazo hacia +z desde la muñeca: piel, puño y manga con arrugas; el reloj va aparte"""
    M = Modelo(); rnd = random.Random(2)
    def funda(P, n, arr=0, tapa=None):
        V = [];
        for i, (z, a, b) in enumerate(P):
            for k in range(n): t = 6.2832 * k / n; q = 1 + arr * (math.sin(z * 95 + 2.2 * math.sin(t + z * 9)) * .5 + math.sin(z * 170 - t * 2 + 1.3 * math.sin(3 * t)) * .32 + math.sin(t * 3 + z * 40) * .3) * min(1, i / 4); V.append((a * q * math.cos(t), b * q * math.sin(t), z))
        b = malla(V, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(P) - 1) for k in range(n)]); bmesh.ops.recalc_face_normals(b, faces=b.faces); return b
    M.add(funda([(-.004, .0245, .0160), (.02, .0245, .0162), (.05, .0262, .018), (.09, .029, .0205)], 18), 'piel', '#e2a67e', smooth=80)
    M.add(funda([(.066, .0275, .0205), (.0645, .0305, .0235), (.066, .0325, .0252), (.072, .0332, .0258), (.094, .0338, .0264), (.099, .0325, .0255), (.099, .03, .023)], 26), 'puno', '#f1f3f3', smooth=60); [M.add(cilindro(.0042, .002, .034 * math.cos(1.1), .0265 * math.sin(1.1) + .001, .084, 'Y', 10), 'puno', '#c9ced0')]
    L = [(.093, .032, .025), (.0915, .0355, .0285), (.094, .0375, .03)] + [(.1 + .47 * i / 34, .0375 + .026 * (i / 34) ** .8, .0305 + .026 * (i / 34) ** .8) for i in range(35)]; M.add(funda(L, 26, .034), 'manga', smooth=80); return M
def reloj():
    M = Modelo(); c = torno([(.0262, -.009), (.0275, -.0095), (.0282, 0), (.0275, .0095), (.0262, .009)], 26, 'X'); girar(c, 'Y', math.pi / 2); escalar(c, 1.0, .80, 1); M.add(mover(c, 0, 0, .042), 'reloj', '#22201f', smooth=60); M.add(cilindro(.0150, .007, 0, .0228, .042, 'Y', 26, bisel=.0018), 'reloj', '#c4cbce', smooth=35); M.add(cilindro(.0126, .0012, 0, .0262, .042, 'Y', 24), 'reloj', '#f4f3ea'); M.add(cilindro(.0022, .004, 0.0162, .0228, .042, 'X', 8), 'reloj', '#c4cbce')
    for k in range(12): a = k * math.pi / 6; M.add(girar(caja(0, .0269, .0315, .0008, .0004, .0024), 'Y', a, (0, 0, .042)), 'reloj', '#22201f', False)
    for a, l in ((.9, .0066), (-1.1, .0095)): M.add(girar(caja(0, .0271, .042 - l / 2, .0011, .0004, l), 'Y', a, (0, 0, .042)), 'reloj', '#111111', False)
    return M
def codo():
    """Hacia dónde sale el antebrazo, visto desde la mano izquierda en reposo (mismas cuentas que cabina.js)"""
    m = Matrix.Translation((0, -.325, -.62)) @ Matrix.Rotation(-.7, 4, 'X') @ Matrix.Translation((math.sin(-1.2) * .212, math.cos(-1.2) * .212, 0)) @ Matrix.Rotation(1.2, 4, 'Z') @ Matrix.Rotation(.75, 4, 'X'); e = m.inverted() @ Vector((-.34, -.52, 0)); return (e - Vector((-.046, .047, .062))).normalized()
CODO = codo()
if __name__ == '__main__':
    print('codo', CODO); A = Archivo(); aro = tubo([(-.12 + .24 * k / 12, -.004 * ((k - 6) / 3) ** 2 * .9, 0) for k in range(13)], ARO, 14); m = mano(); der = Modelo(); der.parts = [[espejo(b), t, c, o, s] for b, t, c, o, s in m.parts]
    kw = dict(suelo=False, alcance=.045, fuerza=.8, sep=.0012); A.put('mano_izq', exportar(m, extra=(aro,), **kw)); A.put('mano_der', exportar(der, extra=(espejo(aro),), **kw)); A.put('brazo', exportar(brazo(), **kw)); A.put('reloj', exportar(reloj(), **kw)); A.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos-manos.js'), 'manos')
