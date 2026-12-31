"""Atlas de vegetación renderizado con Cycles: hojas.webp"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
import tempfile; from PIL import Image, ImageFilter
rnd = random.Random(3); R = lambda a, b: a + (b - a) * rnd.random(); N = 512
def nuevo(luz=1.0):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = False; s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.render.image_settings.color_mode = 'RGBA'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = luz
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = (0, 0, 10); return s, c
def mat(col):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*lin(col), 1); b.inputs['Roughness'].default_value = .55; return m
def meter(bm, m):
    me = bpy.data.meshes.new('h'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); me.materials.append(m); o = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(o)
def hoja(l, w, curva=.12):
    V = []; F = []; n = 7
    for i in range(n + 1): t = i / n; q = w * math.sin(math.pi * t ** .8) ** .8 if 0 < i < n else .004; z = -curva * t * t * l; V += [(-q, t * l, z + q * .35), (0, t * l, z), (q, t * l, z + q * .35)]
    return malla(V, [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(n) for j in (0, 1)])
def foto(s, w, h):
    s.render.resolution_x = w; s.render.resolution_y = h; s.render.filepath = tempfile.mktemp(suffix='.png'); bpy.ops.render.render(write_still=True); return Image.open(s.render.filepath).convert('RGBA')
def sol(): l = bpy.data.lights.new('l', 'SUN'); l.energy = 1.6; l.angle = .3; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.rotation_euler = (-.5, .4, 0)
def ramillete():
    s, c = nuevo(.75); c.ortho_scale = 1; sol(); G = [mat(x) for x in ('#5f8a3a', '#74a046', '#4d7834', '#88ad52')]; T = mat('#6b5238'); meter(tubo([(0, -.5, -.1), (.02, -.1, -.08), (0, .3, -.05)], [.012, .009, .004], 6), T)
    for k in range(6): a = R(-1.2, 1.2) + (k % 2) * .2; y = -.35 + k * .1; meter(tubo([(0, y, -.09), (math.sin(a) * .2, y + .14, -.06), (math.sin(a) * .36, y + .26, -.04)], [.007, .005, .002], 5), T)
    for k in range(135):
        a = R(0, 6.28); r = .36 * math.sqrt(R(0, 1)); x, y = math.cos(a) * r, math.sin(a) * r; b = hoja(R(.11, .17), R(.03, .042)); girar(b, 'X', R(-.6, .6)); girar(b, 'Y', R(-.6, .6)); girar(b, 'Z', math.atan2(-x, y + .25) + R(-.8, .8)); mover(b, x, y, R(-.05, .12) - r * .1); meter(b, rnd.choice(G))
    return foto(s, N, N)
def rama():
    s, c = nuevo(.75); c.ortho_scale = 1; sol(); G = [mat(x) for x in ('#3f6a40', '#4e7a48', '#355a3a')]; T = mat('#5c4635'); L = [((0, -.5), (0, .46))]
    for k in range(11): y = -.4 + k * .075; l = .44 * (1 - k / 13); [L.append(((0, y), (q * l, y + l * .62))) for q in (-1, 1)]
    for (x0, y0), (x1, y1) in L:
        meter(tubo([(x0, y0, 0), (x1, y1, 0)], [.008, .003], 5), T); l = math.hypot(x1 - x0, y1 - y0); n = int(l / .0085); A = math.atan2(y1 - y0, x1 - x0); V = []; F = []
        for i in range(n):
            t = i / n; px, py = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            for q in (-1, 1): a = A + q * R(.5, .95); h = R(.05, .075); w = .0042; i0 = len(V); z = R(-.02, .03); nx, ny = -math.sin(a) * w, math.cos(a) * w; V += [(px - nx, py - ny, 0), (px + nx, py + ny, 0), (px + math.cos(a) * h, py + math.sin(a) * h, z)]; F.append((i0, i0 + 1, i0 + 2))
        meter(malla(V, F), rnd.choice(G))
    return foto(s, N, N)
def palma():
    s, c = nuevo(.8); c.ortho_scale = 1; sol(); G = [mat(x) for x in ('#5d8a3c', '#6f9a45', '#4f7a36')]; meter(tubo([(0, -.5, .02), (0, .48, .02)], [.022, .005], 6), mat('#a9b56a'))
    for k in range(34):
        t = k / 34; y = -.46 + t * .9; l = .47 * math.sin(math.pi * min(1, t * .82 + .16)) ** .6
        for q in (-1, 1): b = hoja(l * R(.94, 1.02), .0105, .2); girar(b, 'Z', -q * (1.0 - .5 * t)); mover(b, 0, y, R(-.01, .01)); meter(b, rnd.choice(G))
    return foto(s, N, N)
def hierba():
    s, c = nuevo(.85); c.ortho_scale = 1; sol(); G = [mat(x) for x in ('#8a9a4a', '#a2a856', '#76893e')]
    for k in range(90): b = hoja(R(.2, .46), .009, .3); girar(b, 'Z', R(-.45, .45)); mover(b, R(-.42, .42), -.25, R(-.1, .1)); meter(b, rnd.choice(G))
    return foto(s, N, N // 2)
def corteza():
    im = Image.new('RGBA', (N, N // 2)); px = im.load(); f = [[R(0, 1) for _ in range(65)] for _ in range(33)]
    def n(x, y): i, j = int(x) % 64, int(y) % 32; u, v = x % 1, y % 1; a = f[j][i] * (1 - u) + f[j][(i + 1) % 64] * u; b = f[(j + 1) % 32][i] * (1 - u) + f[(j + 1) % 32][(i + 1) % 64] * u; return a * (1 - v) + b * v
    for y in range(N // 2):
        for x in range(N): k = .55 * n(x / 8, y / 32) + .3 * n(x / 4, y / 12) + .15 * n(x / 2, y / 2); c = int(150 + 105 * min(1, max(0, (k - .2) * 1.7))); px[x, y] = (c, c, c, 255)
    for y in range(N // 2 - 9, N // 2):   # banda blanca lisa
        for x in range(N): px[x, y] = (255, 255, 255, 255)
    return im
def sangrar(im):
    """Extiende el color bajo lo transparente para que los bordes no salgan oscuros"""
    a = im.getchannel('A'); base = im.copy(); out = Image.new('RGBA', im.size)
    for r in (48, 24, 12, 6, 3, 1.5):
        q = Image.merge('RGBa', im.convert('RGBa').split()).filter(ImageFilter.GaussianBlur(r)).convert('RGBA'); m = q.getchannel('A').point(lambda v: 255 if v > 6 else 0); q.putalpha(255); out.paste(q, (0, 0), m)
    out.paste(base.convert('RGB'), (0, 0), a.point(lambda v: 255 if v > 200 else 0)); out.putalpha(a); return out
if __name__ == '__main__':
    A = Image.new('RGBA', (2 * N, 2 * N))
    for f, x, y in ((ramillete, 0, 0), (rama, N, 0), (palma, 0, N), (hierba, N, N)): A.paste(sangrar(f()), (x, y))
    A.paste(corteza(), (N, N + N // 2)); d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'hojas.webp'); A.save(d, quality=82, alpha_quality=80, method=6, exact=True); print(os.path.getsize(d) >> 10, 'KB')
