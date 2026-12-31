"""Utilidades para modelar con Blender (bpy). Se trabaja en los ejes del juego: x izquierda, y arriba, z hacia delante, en metros."""
import bpy, bmesh, math, random, struct, base64, json
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

def lin(h):
    h = h.lstrip('#'); f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))

class Modelo:
    """Varias piezas; cada cara lleva material (pieza de salida) y color."""
    def __init__(s): s.parts = []          # (bmesh, material, color, ocluye, suave)
    def add(s, bm, mat, col='#ffffff', occ=True, smooth=38):
        s.parts.append([bm, mat, lin(col) if isinstance(col, str) else col, occ, smooth]); return bm

def malla(verts, faces):
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in verts]
    for f in faces:
        q = []
        for i in f:
            if vs[i] not in q: q.append(vs[i])
        if len(q) > 2:
            try: bm.faces.new(q)
            except ValueError: pass
    return bm
def mover(bm, x=0, y=0, z=0): bmesh.ops.translate(bm, verts=bm.verts, vec=(x, y, z)); return bm
def girar(bm, eje, a, c=(0, 0, 0)): bmesh.ops.rotate(bm, verts=bm.verts, cent=c, matrix=Matrix.Rotation(a, 3, eje)); return bm
def escalar(bm, x, y=None, z=None): bmesh.ops.scale(bm, verts=bm.verts, vec=(x, x if y is None else y, x if z is None else z)); return bm
def espejo(bm):
    b = bm.copy(); bmesh.ops.scale(b, verts=b.verts, vec=(-1, 1, 1)); bmesh.ops.reverse_faces(b, faces=b.faces); return b
def unir(*bs):
    out = bmesh.new()
    for b in bs:
        me = bpy.data.meshes.new('t'); b.to_mesh(me); out.from_mesh(me); bpy.data.meshes.remove(me)
    return out
def caja(x, y, z, w, h, d, r=0, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); escalar(bm, w, h, d)
    if r: bmesh.ops.bevel(bm, geom=list(bm.edges) + list(bm.verts), offset=min(r, w * .49, h * .49, d * .49), segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    return mover(bm, x, y, z)
def cilindro(r, h, x=0, y=0, z=0, eje='Y', n=16, r2=None, bisel=0, tapas=True):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=tapas, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if bisel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle() > 1], offset=bisel, segments=2, profile=.5, affect='EDGES')
    if eje == 'Y': girar(bm, 'X', -math.pi / 2)
    elif eje == 'X': girar(bm, 'Y', math.pi / 2)
    return mover(bm, x, y, z)
def esfera(r, x=0, y=0, z=0, u=14, v=9):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r); girar(bm, 'X', -math.pi / 2); return mover(bm, x, y, z)
def torno(perfil, n=24, eje='X'):
    """perfil: lista (radio, a lo largo del eje)"""
    V = []; F = []
    for k in range(n):
        a = 2 * math.pi * k / n
        for r, t in perfil: V.append((t, r * math.cos(a), r * math.sin(a)) if eje == 'X' else (r * math.sin(a), t, r * math.cos(a)))
    m = len(perfil)
    for k in range(n):
        for i in range(m - 1): F.append((k * m + i, k * m + i + 1, ((k + 1) % n) * m + i + 1, ((k + 1) % n) * m + i))
    bm = malla(V, F); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def tubo(pts, r, n=8, cerrado=False):
    """Tubo por una lista de puntos; r puede ser lista"""
    P = [Vector(p) for p in pts]; R = r if isinstance(r, (list, tuple)) else [r] * len(P); V = []; F = []; up = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        if up is None: up = Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))
        s = t.cross(up).normalized(); up = s.cross(t).normalized()
        for k in range(n): a = 2 * math.pi * k / n; V.append(p + (s * math.cos(a) + up * math.sin(a)) * R[i])
    for i in range(len(P) - 1):
        for k in range(n): F.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    F.append(tuple(range(n))); F.append(tuple((len(P) - 1) * n + k for k in range(n)))
    bm = malla(V, F); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def losa(pts, w, x=0, r=0, seg=2):
    """Perfil lateral (z, y) con grosor w en x"""
    n = len(pts); V = [(x - w / 2, y, z) for z, y in pts] + [(x + w / 2, y, z) for z, y in pts]
    F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    bm = malla(V, F); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if r: bmesh.ops.bevel(bm, geom=list(bm.edges) + list(bm.verts), offset=r, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    return bm

MATS = [bpy.data.materials.new('m%d' % k) for k in range(4)]
def _obj(bm):
    me = bpy.data.meshes.new('o'); bm.to_mesh(me)
    for k in range(4): me.materials.append(MATS[k])
    o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o); return o
def _aplica(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me); return bm
def subdividir(bm, n=1):
    o = _obj(bm); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = n; b = _aplica(o); bpy.data.objects.remove(o); return b
def restar(bm, *cortes):
    o = _obj(bm); cs = []
    for c in cortes:
        q = _obj(c); cs.append(q); m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = q
    bpy.context.view_layer.update(); b = _aplica(o)
    for q in cs + [o]: bpy.data.objects.remove(q)
    return b
def fundir(bm, voxel, suave=4, caras=3000):
    """Funde piezas que se cruzan en una sola piel continua"""
    o = _obj(bm); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = suave
    b = _aplica(o); bpy.data.objects.remove(o); bmesh.ops.triangulate(b, faces=b.faces); return reducir(b, min(1, caras / len(b.faces)))
def reducir(bm, ratio):
    o = _obj(bm); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; b = _aplica(o); bpy.data.objects.remove(o); return b

def parche(bvh, cont, eje, signo, off=.006, n=1):
    """Proyecta un contorno convexo sobre la carrocería, en franjas para seguir la curva. eje 'z': cont en (x, y) visto de frente; eje 'x': cont en (z, y) visto de lado."""
    a0, a1 = min(p[0] for p in cont), max(p[0] for p in cont); k = max(2, int((a1 - a0) / .09) + 1); cs = sorted(set([p[0] for p in cont] + [a0 + (a1 - a0) * i / k for i in range(k + 1)])); d = Vector((0, 0, -signo)) if eje == 'z' else Vector((-signo, 0, 0)); V = []
    cs = [c for i, c in enumerate(cs) if i == 0 or c - cs[i - 1] > 1e-5]
    for a in cs:
        ys = []
        for p, q in zip(cont, cont[1:] + cont[:1]):
            if min(p[0], q[0]) - 1e-7 <= a <= max(p[0], q[0]) + 1e-7: ys += [p[1], q[1]] if abs(p[0] - q[0]) < 1e-7 else [p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0])]
        lo, hi = min(ys), max(ys)
        for b in (lo, (lo + hi) / 2, hi):
            o = Vector((a, b, 20 * signo)) if eje == 'z' else Vector((20 * signo, b, a)); h = bvh.ray_cast(o, d)
            if h[0] is None: h = bvh.find_nearest(o + d * 18)
            V.append(h[0] - d * off)
    bm = malla(V, [(i * 3 + r, i * 3 + r + 1, i * 3 + r + 4, i * 3 + r + 3) for i in range(len(cs) - 1) for r in (0, 1)]); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update()
    if sum((f.normal for f in bm.faces), Vector()).dot(-d) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm
def cinta(bvh, pts, eje, signo, w=.012, off=.003, paso=.12):
    """Línea fina pegada a la carrocería: juntas de puertas, molduras."""
    P = []
    for p, q in zip(pts, pts[1:]):
        n = max(1, int(math.dist(p, q) / paso)); P += [(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n) for k in range(n)]
    P.append(pts[-1]); d = Vector((0, 0, -signo)) if eje == 'z' else Vector((-signo, 0, 0)); V = []; F = []
    for i, p in enumerate(P):
        a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; t = (b[0] - a[0], b[1] - a[1]); l = math.hypot(*t) or 1; nx, ny = -t[1] / l * w / 2, t[0] / l * w / 2
        for s in (-1, 1):
            u, v = p[0] + nx * s, p[1] + ny * s; o = Vector((u, v, 20 * signo)) if eje == 'z' else Vector((20 * signo, v, u)); h = bvh.ray_cast(o, d)
            if h[0] is None: h = bvh.find_nearest(o + d * 18)
            V.append(h[0] - d * off)
        if i: F.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
    bm = malla(V, F); bm.normal_update()
    if sum((f.normal for f in bm.faces), Vector()).dot(-d) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm
def arbol_bvh(*bs):
    b = unir(*bs) if len(bs) > 1 else bs[0]; return BVHTree.FromBMesh(b)

random.seed(4)
RAYOS = []
for k in range(56):
    u = (k + .5) / 56; a = k * 2.399963; r = math.sqrt(u); RAYOS.append(Vector((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u))))
def exportar(mod, suelo=True, alcance=1.4, fuerza=.8, uv=None, ao=True, sep=.012, extra=()):
    """Triangula, calcula normales y oclusión ambiental por vértice y agrupa por material."""
    V = []; T = []
    for bm, mat, col, occ, sm in mod.parts:
        if not occ: continue
        o = len(V); bm.verts.ensure_lookup_table(); bm.verts.index_update(); V += [v.co.copy() for v in bm.verts]; T += [tuple(o + v.index for v in f.verts) for f in bm.faces]
    for bm in extra: o = len(V); bm.verts.ensure_lookup_table(); bm.verts.index_update(); V += [v.co.copy() for v in bm.verts]; T += [tuple(o + v.index for v in f.verts) for f in bm.faces]
    if suelo: o = len(V); V += [Vector(p) for p in ((-30, 0, -30), (30, 0, -30), (30, 0, 30), (-30, 0, 30))]; T.append((o, o + 1, o + 2, o + 3))
    bvh = BVHTree.FromPolygons(V, T) if ao and T else None; out = {}
    capa = {}
    for bm, mat, col, occ, sm in mod.parts:
        bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update(); lim = math.radians(sm)
        for f in bm.faces: f.smooth = True
        for e in bm.edges: e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(9) < lim
        me = bpy.data.meshes.new('x'); bm.to_mesh(me); cn = me.corner_normals; P = out.setdefault(mat, dict(p=[], n=[], c=[], u=[], i=[], k={})); luv = me.uv_layers.active; tinte = bm.verts.layers.float_color.get('tinte'); prop = bm.verts.layers.float_vector.get('nor')
        bm.verts.ensure_lookup_table()
        for poly in me.polygons:
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index; p = me.vertices[vi].co; n = Vector(cn[li].vector)
                if n.length < .5: n = Vector(poly.normal)
                if prop: n = Vector(bm.verts[vi][prop]).normalized()
                key = (round(p.x, 4), round(p.y, 4), round(p.z, 4), round(n.x, 1), round(n.y, 1), round(n.z, 1)); a = capa.get(key)
                if a is None:
                    a = 1
                    if bvh and occ:
                        z = n; x = z.orthogonal().normalized(); y = z.cross(x); s = 0; org = p + n * sep
                        for r in RAYOS:
                            h = bvh.ray_cast(org, x * r.x + y * r.y + z * r.z, alcance)
                            if h[0] is not None: s += 1 - (h[3] / alcance) ** .7 * .85
                        a = max(0, 1 - s / len(RAYOS) * fuerza)
                    capa[key] = a
                c = tinte and bm.verts[vi][tinte] or col; c = [min(1, max(0, q)) * a for q in c[:3]]; w = (uv(mat, p, n) if uv else None) or (tuple(luv.data[li].uv) if luv else (0, 0))
                kk = (round(p.x, 4), round(p.y, 4), round(p.z, 4), round(n.x, 2), round(n.y, 2), round(n.z, 2), round(c[0], 2), round(c[1], 2), round(c[2], 2), round(w[0], 4), round(w[1], 4)); i = P['k'].get(kk)
                if i is None: i = P['k'][kk] = len(P['p']); P['p'].append(tuple(p)); P['n'].append(tuple(n)); P['c'].append(c); P['u'].append(w)
                P['i'].append(i)
        bpy.data.meshes.remove(me)
    return out
class Archivo:
    """Formato compacto: posiciones de 16 bits, normales de 8, colores de 8 (raíz cuadrada del lineal) y UV de 16"""
    def __init__(s): s.b = bytearray(); s.h = {}
    def put(s, name, parts, uvs=()):
        info = {}
        for m, P in parts.items():
            lo = [min(p[k] for p in P['p']) for k in range(3)]; hi = [max(p[k] for p in P['p']) for k in range(3)]; sc = [max(1e-6, hi[k] - lo[k]) for k in range(3)]; n = len(P['p']); u = m in uvs
            while len(s.b) % 4: s.b.append(0)
            at = len(s.b); big = n > 65535
            for k in range(3): s.b += struct.pack('<%dH' % n, *[round((p[k] - lo[k]) / sc[k] * 65535) for p in P['p']])
            for k in range(3): s.b += struct.pack('<%db' % n, *[max(-127, min(127, round(q[k] * 127))) for q in P['n']])
            for k in range(3): s.b += struct.pack('<%dB' % n, *[round(min(1, q[k]) ** .5 * 255) for q in P['c']])
            if u:
                for k in range(2): s.b += struct.pack('<%dH' % n, *[round(max(0, min(1, (q[k] + 1) / 4)) * 65535) for q in P['u']])
            while len(s.b) % 4: s.b.append(0)
            s.b += struct.pack('<%d%s' % (len(P['i']), 'I' if big else 'H'), *P['i'])
            info[m] = [at, n, len(P['i']), [round(q, 5) for q in lo], [round(q, 5) for q in sc], 1 if u else 0, 1 if big else 0]
        s.h[name] = info; print(name, {m: (v[1], v[2] // 3) for m, v in info.items()}, flush=True)
    def save(s, path, var):
        open(path, 'w').write("'use strict';\n/* Generado con Blender: ver la carpeta blender/ */\nModelos.cargar(%s,'%s');\n" % (json.dumps(s.h, separators=(',', ':')), base64.b64encode(bytes(s.b)).decode())); print(path, len(s.b) >> 10, 'KB', flush=True)
