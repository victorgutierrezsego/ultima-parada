"""Fachadas y escaparates modelados y renderizados de frente con Cycles. Tres imágenes por estilo: color, luces de noche y qué es cristal"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
import tempfile; from PIL import Image
def escena(w, h, ancho):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 14; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = 1.35; s.render.resolution_x = w; s.render.resolution_y = h
    W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[1].default_value = .62
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = ancho; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = (ancho / 2, ancho * h / w / 2, 20)
    l = bpy.data.lights.new('l', 'SUN'); l.energy = 1.35; l.angle = .5; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.rotation_euler = (-.75, .3, 0); return s
MAT = {}
def mat(col, tipo='', luz=None):
    k = (col, tipo, luz)
    if k in MAT: return MAT[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c = (*(lin(col) if isinstance(col, str) else col), 1); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = .75; b.inputs['Specular IOR Level'].default_value = .2; m['luz'] = luz or ''; m['cristal'] = tipo == 'cristal'; MAT[k] = m; return m
OBJ = {}
def meter(bm, m): OBJ.setdefault(m, []).append(bm)
def soltar():
    for m, L in OBJ.items():
        me = bpy.data.meshes.new('h'); b = unir(*L); b.to_mesh(me); me.materials.append(m); o = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(o)
    OBJ.clear()
def C(x0, x1, y0, y1, z0, z1, m, r=0): meter(caja((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, 1), m)
def foto(s, w=None, h=None, muestras=None):
    if w: s.render.resolution_x, s.render.resolution_y = w, h
    if muestras: s.cycles.samples = muestras
    s.render.filepath = tempfile.mktemp(suffix='.png'); bpy.ops.render.render(write_still=True); return Image.open(s.render.filepath).convert('RGB')
def pases(s, nombre, W, H):
    d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); soltar(); foto(s).save(os.path.join(d, nombre + '.webp'), quality=80, method=6)
    s.view_settings.exposure = 0; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0; s.cycles.use_denoising = False
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.data.energy = 0
    def emite(f):
        for m in MAT.values():
            t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); u = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], u.inputs[0]); c = f(m); e.inputs[0].default_value = (*c, 1)
    s.cycles.max_bounces = 0
    emite(lambda m: lin(m['luz']) if m['luz'] else (0, 0, 0)); n = foto(s, W // 2, H // 2, 8); emite(lambda m: (1, 1, 1) if m['cristal'] else (0, 0, 0)); g = foto(s, W // 2, H // 2, 8); n.save(os.path.join(d, nombre + '-luz.webp'), quality=70, method=6); g.save(os.path.join(d, nombre + '-cristal.webp'), quality=55, method=6); print(nombre, [os.path.getsize(os.path.join(d, nombre + q + '.webp')) >> 10 for q in ('', '-luz', '-cristal')], 'KB', flush=True)
def hueco(rnd, x0, x1, y0, y1, fondo=.22, hojas=2, marco='#f3f1ea', trav=0, prob=.42):
    """Ventana hundida: marco, cristal, visillos o persiana y, a veces, luz"""
    luz = rnd.choice(['#ffcf7a', '#ffe2a8', '#f0b860', '#ffd9a0', '#c4d8ff']) if rnd.random() < prob else None; z = -fondo; k = rnd.random(); base = rnd.choice(['#33474f', '#3b525a', '#2c3e46', '#42585f']); m = mat(marco); g = mat(base, 'cristal', luz)
    C(x0, x1, y0, y1, z - .03, z, g)
    if k < .4:   # visillos
        a = (x1 - x0) * rnd.choice((.22, .3, .5)); t = mat(rnd.choice(['#b9c2bf', '#c8c3b2', '#a9b8bd']), 'cristal', luz)
        for q in (0, 1):
            p = x0 if q == 0 else x1 - a; n = max(3, int(a / .1)); [C(p + a * i / n, p + a * (i + .55) / n, y0, y1, z, z + .012, t) for i in range(n)]
    elif k < .62: h = (y1 - y0) * rnd.choice((.25, .45, .7)); C(x0, x1, y1 - h, y1, z, z + .02, mat('#c9cac2', 'cristal', luz))
    f = .055; w = (x1 - x0) / hojas
    C(x0, x1, y0, y0 + f, z, z + .07, m); C(x0, x1, y1 - f, y1, z, z + .07, m); [C(x0 + w * i - f / 2 * (0 < i < hojas) - (f if i == hojas else 0), x0 + w * i + f / 2 * (0 < i < hojas) + (f if i == 0 else 0), y0, y1, z, z + .07, m) for i in range(hojas + 1)]
    for i in range(1, trav + 1): y = y0 + (y1 - y0) * i / (trav + 1); C(x0, x1, y - .02, y + .02, z, z + .06, m)
def pared(huecos, W, H, m, x0=0, y0=0):
    """Muro con huecos rectangulares (cuadrícula sin solapes por celda)"""
    for (cx, cy, cw, ch), (a, b, c, d) in huecos: C(cx, a, cy, cy + ch, -.5, 0, m); C(b, cx + cw, cy, cy + ch, -.5, 0, m); C(a, b, cy, c, -.5, 0, m); C(a, b, d, cy + ch, -.5, 0, m)
def estilo(n):
    rnd = random.Random(20 + n); T = 25.6; q = 3.2; s = escena(1024, 1024, T); muro = mat('#f2efe9'); mold = mat('#ffffff'); hier = mat('#30383c'); H = []
    for j in range(8):
        for i in range(-1, 9):
            x, y = i * q, j * q; R = random.Random(n * 1000 + (i % 8) * 10 + j)
            if n == 0:   # mediterránea: puertas de balcón y barandilla
                a, b, c, d = x + .95, x + 2.25, y + .12, y + 2.5; H.append(((x, y, q, q), (a, b, c, d))); hueco(R, a, b, c, d, trav=1, marco='#efe9dc'); [C(a - .13, a, c, d + .13, 0, .045, mold), C(b, b + .13, c, d + .13, 0, .045, mold), C(a, b, d, d + .13, 0, .045, mold), C(a - .22, b + .22, d + .13, d + .2, 0, .12, mold)]
                if (i + j * 3) % 8 in (0, 1, 3, 4, 6): C(x + .5, x + 2.7, y - .06, y + .08, 0, .85, mold); C(x + .52, x + 2.68, y + .96, y + 1.01, .78, .84, hier); [C(x + .53 + .1337 * k, x + .55 + .1337 * k, y + .08, y + .98, .8, .82, hier) for k in range(17)]
                else: [C(a + .1 * k, a + .02 + .1 * k, y + .1, y + 1.0, .06, .08, hier) for k in range(14)]; C(a - .05, b + .05, y + .98, y + 1.03, .04, .1, hier)
                if R.random() < .3: t = mat(R.choice(['#cf6a4a', '#5f8f7a', '#d9b15a', '#e9e2d0']), '', None); [C(a - .1 + (b - a + .2) * k / 7, a - .1 + (b - a + .2) * (k + 1) / 7, d - .55, d - .05, .1 + .0, .5, t if k % 2 else mold) for k in range(7)]
                elif R.random() < .4: v = mat('#5d8a48'); [meter(mover(esfera(R.uniform(.09, .16), 0, 0, 0, 7, 5), x + .7 + R.random() * 1.8, y + .3 + R.random() * .25, .6), v if k % 3 else mat(R.choice(['#d9546a', '#e8b84a']))) for k in range(9)]
            elif n == 1:   # clásica: contraventanas y alféizar
                a, b, c, d = x + 1.05, x + 2.15, y + .85, y + 2.55; H.append(((x, y, q, q), (a, b, c, d))); hueco(R, a, b, c, d, trav=2); v = mat(['#5c8576', '#5c8576'][0]); C(a - .1, b + .1, c - .11, c, 0, .17, mold, .02); C(a - .08, b + .08, d, d + .16, 0, .07, mold)
                cer = R.random() < .14
                for u0, u1 in (((a, (a + b) / 2), ((a + b) / 2, b)) if cer else ((a - .57, a - .02), (b + .02, b + .57))): z = -.1 if cer else .01; C(u0, u1, c, c + .06, z, z + .06, v); C(u0, u1, d - .06, d, z, z + .06, v); C(u0, u0 + .06, c, d, z, z + .06, v); C(u1 - .06, u1, c, d, z, z + .06, v); C(u0, u1, (c + d) / 2 - .03, (c + d) / 2 + .03, z, z + .06, v); [meter(girar(caja((u0 + u1) / 2, c + .1 + .075 * k, z + .02, u1 - u0 - .1, .07, .012), 'X', -.6, (0, c + .1 + .075 * k, z + .02)), v) for k in range(int((d - c - .15) / .075))]
                if R.random() < .16: C(x + .1, x + .75, y + .25, y + .7, .02, .38, mat('#d9dcd9'), .03); meter(cilindro(.16, .02, x + .33, y + .475, .39, 'Z', 14), mat('#6f787b'))
            else:   # moderna: banda acristalada corrida y paneles
                a, b, c, d = x + .06, x + q - .06, y + .75, y + 2.75; H.append(((x, y, q, q), (a, b, c, d))); hueco(R, a, b, c, d, .16, 2, '#4a555a', 0, .5); C(x, x + q, y + .64, y + .74, 0, .1, mold); C(x, x + q, y + 2.76, y + 2.9, 0, .28, mold); C(x - .035, x + .035, y, y + q, 0, .12, mat('#c6cac8')); [C(x, x + q, y + h, y + h + .012, 0, .006, mat('#a9adab')) for h in (.3,)]
        y = j * q; C(-q, T + q, y + (3.0 if n != 0 else 2.92), y + 3.12, 0, .07 if n != 1 else .1, mold)
    pared(H, T, T, muro)
    if n < 2:   # irregularidad suave del enlucido
        R = random.Random(5 + n)
        for k in range(60): x, y = R.random() * T, R.random() * T; C(x, x + R.uniform(.02, .05), y, y + R.uniform(.5, 1.6), 0, .003, mat('#dcd6cc'))
    pases(s, 'fachada%d' % n, 1024, 1024)
def tiendas():
    s = escena(2048, 197, 40); rnd = random.Random(9); muro = mat('#ded6ca'); osc = mat('#2b3338'); H = 3.84
    L = [('PANADERÍA', '#b5562c', 1), ('CAFÉ SOL', '#2f6b5a', 1), ('LIBROS', '#274d78', 0), ('FLORES', '#7d3a63', 1), ('MODA', '#23282b', 0), ('FRUTERÍA', '#3f7d3a', 1), ('FARMACIA', '#1f8a5a', 0), ('BICIS', '#c98a1e', 0)]
    for i, (t, col, toldo) in enumerate(L):
        x = i * 5; c = mat(col); C(x, x + .22, 0, H, -.6, .06, muro); C(x + 4.78, x + 5, 0, H, -.6, .06, muro); C(x, x + 5, 3.52, H, -.6, .05, muro); C(x + .22, x + 4.78, 2.86, 3.52, -.5, .1, c, .02); C(x + .22, x + 4.78, 0, .42, -.6, -.02, c); C(x + .22, x + 4.78, 2.78, 2.88, -.4, .14, osc)
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = t; cu.size = .5; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = .03; cu.offset = .012; o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); o.location = (x + 2.5, 3.18, .14); cu.materials.append(mat('#fdf6e4', '', '#ffe9b8'))
        luz = ['#ffd58c', '#ffcf80', '#ffe0a8', None, '#fff0d0', '#ffd58c', '#d8ffe8', None][i]; g = mat('#46606a', 'cristal', luz); C(x + .22, x + 4.78, .42, 2.8, -1.4, -1.3, mat('#8d8474', 'cristal', luz)); C(x + 3.5, x + 4.5, .02, 2.5, -.32, -.3, mat('#3b525b', 'cristal', luz)); f = mat('#d9dcd8') if i % 2 else osc
        C(x + .22, x + 4.78, .4, .48, -.3, -.1, f); C(x + .22, x + 4.78, 2.7, 2.8, -.3, -.1, f); [C(x + p, x + p + .07, .4 if p not in (3.45, 4.5) else 0, 2.8, -.3, -.1, f) for p in (.22, 1.85, 3.45, 4.5, 4.71)]; C(x + 4.35, x + 4.4, 1.0, 1.5, -.28, -.2, mat('#d8b45a'))
        for h in (.95, 1.55, 2.15):   # género en el escaparate
            C(x + .3, x + 3.4, h - .05, h, -1.2, -.6, mat('#a78a66', 'cristal'))
            for k in range(11): w = rnd.uniform(.1, .22); u = x + .36 + k * .275; hh = rnd.uniform(.16, .42); C(u, u + w, h, h + hh, -1.1, -.8, mat(rnd.choice({0: ['#c98a4a', '#e0b070', '#a5673a'], 1: ['#6b4a35', '#e8dcc4', '#2f6b5a'], 2: ['#b33a3a', '#2f5f8f', '#e0b84a', '#3f7d5a'], 3: ['#e05a7a', '#f0c84a', '#5d9a4a', '#f4f0ea'], 4: ['#d8cfc4', '#8a3a4a', '#3a4a6a'], 5: ['#d9542f', '#e8b030', '#6fa53a', '#b33a4a'], 6: ['#f4f8f6', '#4aa884', '#d8e8e0'], 7: ['#c23b31', '#2f6f9f', '#30383c']}[i]), 'cristal'), .02)
        if toldo:
            for k in range(14): u = x + .25 + k * 4.5 / 14; b = losa([(.0, 0), (.95, -.42), (.95, -.6), (.93, -.6), (.93, -.4), (0, .03)], 4.5 / 14, u + 4.5 / 28); meter(mover(b, 0, 2.86, .12), c if k % 2 else mat('#f4efe4'))
    pases(s, 'tiendas', 2048, 197)
if __name__ == '__main__': tiendas() if sys.argv[1] == 't' else estilo(int(sys.argv[1]))
