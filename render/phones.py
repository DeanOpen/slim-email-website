"""Renders the devices of the mobile section with Cycles.

blender -b --factory-startup -P render/phones.py -- <textures> <out> <scene> <light|dark> [--frames 0,10,35] [--width 1600] [--samples 96]

Scenes: pair (an iPhone Duo and a Galaxy Z Fold8 side by side, 48 frames from closed to open), half, phones, desk. Sizes are centimetres of the real devices.
"""
import bpy, math, sys, os
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index("--") + 1:]
TEX, OUT, SCENE, THEME = args[:4]
opt = {args[i][2:]: args[i + 1] for i in range(4, len(args), 2)}
FRAMES = 48
LIT = 0.97  # a display that is on

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection


def material(name, color=(0.8, 0.8, 0.8), metal=0.0, rough=0.4, coat=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Specular IOR Level"].default_value = spec
    return m


def display(name):
    """A lit panel under glass: the picture keeps its own colours, the glass adds a faint reflection."""
    m = material("screen-" + name, (0.0, 0.0, 0.0), rough=0.09, spec=0.35)
    t = m.node_tree
    img = t.nodes.new("ShaderNodeTexImage")
    img.image = bpy.data.images.load(os.path.join(TEX, f"{name}-{THEME}.png"))
    img.interpolation = "Cubic"
    img.extension = "EXTEND"
    p = t.nodes["Principled BSDF"]
    t.links.new(img.outputs["Color"], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = LIT
    return m


def folding_display(name, inner):
    """A display that goes out of focus and into shade towards its moving edge, by the values "blur" and "shade"."""
    m = display(name)
    t = m.node_tree
    p = t.nodes["Principled BSDF"]

    def math_node(op, a, b=0.0, clamp=False):
        n = t.nodes.new("ShaderNodeMath")
        n.operation, n.use_clamp = op, clamp
        for i, x in enumerate((a, b)):
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            else:
                t.links.new(x, n.inputs[i])
        return n.outputs[0]

    def value(label):
        n = t.nodes.new("ShaderNodeValue")
        n.name = label
        return n.outputs[0]

    def mix(f, a, b):
        n = t.nodes.new("ShaderNodeMix")
        n.data_type = "RGBA"
        for i, x in ((0, f), (6, a), (7, b)):
            t.links.new(x, n.inputs[i])
        return n.outputs[2]

    pictures = [next(n for n in t.nodes if n.type == "TEX_IMAGE").outputs[0]]
    for blur in (3, 9, 30):
        n = t.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(os.path.join(TEX, f"{name}-{THEME}-blur{blur}.png"))
        n.extension = "EXTEND"
        pictures.append(n.outputs[0])
    xyz = t.nodes.new("ShaderNodeSeparateXYZ")
    t.links.new(t.nodes.new("ShaderNodeTexCoord").outputs["UV"], xyz.inputs[0])
    u = xyz.outputs[0]
    # 0 at the fold, 1 at the edge that moves. The other half of the inner display stays at 0.
    away = math_node("SUBTRACT", 1.0, math_node("MULTIPLY", u, 2.0), True) if inner else u
    blur, shade = value("blur"), value("shade")
    level = math_node("MULTIPLY", blur, math_node("MULTIPLY", away, 4.0) if inner else math_node("ADD", math_node("MULTIPLY", away, 2.0), .5))
    picture = pictures[0]
    for i, softer in enumerate(pictures[1:]):
        picture = mix(math_node("SUBTRACT", math_node("MULTIPLY", level, 1.5), float(i), True), picture, softer)
    t.links.new(picture, p.inputs["Emission Color"])
    dark = math_node("MULTIPLY", shade, math_node("POWER", away, 1.4) if inner else math_node("ADD", math_node("MULTIPLY", away, .6), .4))
    t.links.new(math_node("MULTIPLY", math_node("POWER", math_node("SUBTRACT", 1.0, dark, True), 2.2), LIT), p.inputs["Emission Strength"])
    return m


def outline(w, h, radii, steps=18):
    """Rounded rectangle, centred. Radii: top left, top right, bottom right, bottom left."""
    pts = []
    corners = [(-w / 2, h / 2, 90, radii[0]), (w / 2, h / 2, 0, radii[1]), (w / 2, -h / 2, -90, radii[2]), (-w / 2, -h / 2, 180, radii[3])]
    order = [corners[0], corners[1], corners[2], corners[3]]
    for x, y, a0, r in order:
        sx, sy = (1 if x < 0 else -1), (1 if y < 0 else -1)
        cx, cy = x + sx * r, y + sy * r
        for i in range(steps + 1):
            a = math.radians(a0 + 90 - 90 * i / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def add(name, verts, faces, mats, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    for m in mats:
        me.materials.append(m)
    col.objects.link(ob)
    if smooth:
        for f in me.polygons:
            f.use_smooth = True
    return ob


def slab(name, w, h, t, radii, mat, bevel):
    """A body with softly rounded rails: front at z = 0, back at z = -t."""
    def ring(inset, z):
        rr = [max(0.02, r - inset) for r in radii]
        return [(x, y, z) for x, y in outline(w - 2 * inset, h - 2 * inset, rr)]
    rings, n = [], 8
    for i in range(n + 1):
        a = math.pi / 2 * i / n
        rings.append(ring(bevel * (1 - math.sin(a)), -bevel * (1 - math.cos(a))))
    for i in range(n + 1):
        a = math.pi / 2 * i / n
        rings.append(ring(bevel * (1 - math.cos(a)), -t + bevel * (1 - math.sin(a))))
    k = len(rings[0])
    verts = [v for r in rings for v in r]
    faces = [(j * k + i, (j + 1) * k + i, (j + 1) * k + (i + 1) % k, j * k + (i + 1) % k) for j in range(len(rings) - 1) for i in range(k)]
    faces += [tuple(range(k))[::-1], tuple(range((len(rings) - 1) * k, len(rings) * k))]
    ob = add(name, verts, faces, [mat])
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    ob.select_set(False)
    for f in ob.data.polygons[-2:]:
        f.use_smooth = False
    return ob


def plate(name, w, h, radii, mat, uv=(0, 1), z=0.0, flip=False, turn=False):
    """A flat rounded plate with the picture on it. uv: the stretch of its width it shows."""
    pts = outline(w, h, radii)
    ob = add(name, [(x, y, z) for x, y in pts], [tuple(range(len(pts)))[::-1]], [mat], smooth=False)
    layer = ob.data.uv_layers.new()
    for l in ob.data.loops:
        x, y = pts[l.vertex_index]
        u, v = x / w + .5, y / h + .5
        layer.data[l.index].uv = (uv[0] + (uv[1] - uv[0]) * u, v)
    if flip:
        ob.data.transform(Matrix.Rotation(math.pi, 4, "Y"))
    return ob


def button(parent, x, y, length, mat, t):
    b = slab("button", 0.16, length, 0.22, [0.07] * 4, mat, 0.05)
    b.matrix_world = Matrix.Translation((x, y, -t / 2 + .11))
    b.parent = parent


class Foldable:
    """Two bodies and one flexible display. Built open, facing +z, fold along y."""
    LENGTH = 0.34  # of display that bends

    def __init__(self, w, h, t, r, tone, inner, cover, turn=False):
        metal = material("metal", tone, metal=1, rough=.27)
        self.w, self.h, self.t, self.r, self.turn = w, h, t, r, turn
        self.root = bpy.data.objects.new("root", None)
        col.objects.link(self.root)
        body = w / 2 - self.LENGTH / 2
        rail = 0.13
        self.halves = []
        for side in (-1, 1):
            hold = bpy.data.objects.new("half", None)
            col.objects.link(hold)
            hold.parent = self.root
            radii = [r, .1, .1, r] if side < 0 else [.1, r, r, .1]
            s = slab("body", body, h, t, radii, metal, rail)
            s.parent = hold
            s.location = (side * body / 2, 0, 0)
            hold["side"] = side
            if side < 0 and cover:
                c = plate("cover", body - .16, h - .16, [.12, r - .08, r - .08, .12], cover, flip=True)
                c.data.transform(Matrix.Translation((0, 0, -t - .012)))
                c.parent = hold
                c.location = (side * body / 2, 0, 0)
            else:
                back = plate("back", body - .16, h - .16, [.12, r - .08, r - .08, .12] if side < 0 else [r - .08, .12, .12, r - .08], material("back", tuple(c * .8 for c in tone), rough=.32, coat=.4), flip=True)
                back.data.transform(Matrix.Translation((0, 0, -t - .008)))
                back.parent = hold
                back.location = (side * body / 2, 0, 0)
            if side > 0 and not turn:
                button(hold, body + .0, h * .2, 1.5, metal, t)
                button(hold, body + .0, h * .02, .9, metal, t)
            self.halves.append(hold)
        # The spine that shows when it is closed.
        self.spine = slab("spine", 2 * t + .1, h - .12, .2, [.09] * 4, material("spine", tuple(c * .8 for c in tone), metal=1, rough=.3), .09)
        self.spine.parent = self.root
        self.sheet_mat, self.cover_mat = inner, cover
        self.sheet = None

    def power(self, theta):
        """As on the real ones: the outer picture blurs and darkens while it turns away, the inner one is on from the
        start, and its moving half comes into focus as it lies down."""
        def ramp(a, b):
            p = min(1, max(0, (math.degrees(theta) - a) / (b - a)))
            return p * p * (3 - 2 * p)
        for m, blur, shade in ((self.cover_mat, ramp(178, 125), ramp(178, 100)), (self.sheet_mat, ramp(3, 48), .92 * ramp(3, 70))):
            m.node_tree.nodes["blur"].outputs[0].default_value = blur
            m.node_tree.nodes["shade"].outputs[0].default_value = shade

    def fold(self, theta):
        """theta: 0 flat, pi closed. The right half stays where it is; the left one turns over it."""
        L = self.LENGTH
        th = max(theta, 1e-4)
        R = L / th
        end = Vector((R * math.sin(th / 2), 0, R * (1 - math.cos(th / 2))))
        for hold in self.halves:
            s = hold["side"]
            hold.matrix_local = Matrix.Translation((s * end.x, 0, end.z)) @ Matrix.Rotation(-s * th / 2, 4, "Y")
        self.spine.matrix_local = Matrix.Translation((0, 0, .12 - self.t * math.cos(th / 2))) @ Matrix.Scale(.3 + .7 * math.sin(th / 2) ** 2, 4, (1, 0, 0))
        # The display, a hair above the bodies, bending only in the middle.
        if self.sheet:
            bpy.data.objects.remove(self.sheet)
        W, H, r = self.w - .2, self.h - .2, self.r - .1
        xs = sorted(set([-W / 2 + r * (1 - math.cos(math.pi / 2 * i / 16)) for i in range(17)] + [W / 2 - r * (1 - math.cos(math.pi / 2 * i / 16)) for i in range(17)]
                        + [L / 2 * i / 12 for i in range(-12, 13)]))
        lift = .012
        verts, uvs, faces = [], [], []
        for x in xs:
            edge = max(0.0, abs(x) - (W / 2 - r))
            half = H / 2 - (r - math.sqrt(max(0.0, r * r - edge * edge)))
            a = max(-L / 2, min(L / 2, x)) * th / L
            px, pz = R * math.sin(a), R * (1 - math.cos(a))
            rest = x - max(-L / 2, min(L / 2, x))
            px += rest * math.cos(a) - lift * math.sin(a)
            pz += rest * math.sin(a) + lift * math.cos(a)
            for y in (-half, half):
                verts.append((px, y, pz))
                u, v = x / W + .5, y / H + .5
                uvs.append((v, 1 - u) if self.turn else (u, v))
        for i in range(len(xs) - 1):
            faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        self.sheet = add("sheet", verts, faces, [self.sheet_mat])
        layer = self.sheet.data.uv_layers.new()
        for l in self.sheet.data.loops:
            layer.data[l.index].uv = uvs[l.vertex_index]
        self.sheet.parent = self.root


def slate(w, h, t, r, metal, screen, left=True):
    root = bpy.data.objects.new("phone", None)
    col.objects.link(root)
    slab("body", w, h, t, [r] * 4, metal, .17).parent = root
    p = plate("screen", w - .16, h - .16, [r - .08] * 4, screen, z=.012)
    p.parent = root
    for y, l in ((h * .2, 1.7),):
        button(root, w / 2, y, l, metal, t)
    for y, l in ((h * .27, .6), (h * .19, 1.1), (h * .1, 1.1)) if left else ():
        button(root, -w / 2, y, l, metal, t)
    return root


def area(loc, target, size, power, size_y=None, color=(1, 1, 1)):
    d = bpy.data.lights.new("area", "AREA")
    d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", size, size_y or size, power, color
    o = bpy.data.objects.new("area", d)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    col.objects.link(o)
    return o


def camera(loc, target, lens, shift=(0, 0)):
    c = bpy.data.cameras.new("cam")
    c.lens, c.shift_x, c.shift_y = lens, *shift
    c.clip_end = 2000
    o = bpy.data.objects.new("cam", c)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    col.objects.link(o)
    scene.camera = o


def floor():
    bpy.ops.mesh.primitive_plane_add(size=600)
    f = bpy.context.object
    f.is_shadow_catcher = True
    f.data.materials.append(material("floor", (.8, .8, .8), rough=.9))


STAND = Matrix.Rotation(math.pi / 2, 4, "X")  # from facing +z to standing and facing -y
SILVER, GRAPHITE, TITANIUM = (.62, .61, .59), (.16, .18, .23), (.40, .385, .37)
metal = material("metal", (.50, .47, .43), metal=1, rough=.27)

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = .3 if THEME == "light" else .13
floor()

W, H = 1600, 1000
frames = [0]
pose = None

if SCENE == "pair":
    W, H = 2000, 860
    frames = range(FRAMES)
    pair = [
        (Foldable(16.6, 11.9, .48, 1.05, SILVER, folding_display("duo-open", True), folding_display("duo-closed", False)), 16.6, 11.9, -9.9, 3),
        (Foldable(16.14, 12.39, .45, .85, GRAPHITE, folding_display("fold8-open", True), folding_display("fold8-closed", False)), 16.14, 12.39, 9.9, -3),
    ]

    def pose(i):
        for (f, w, h, x, face), late in zip(pair, (0, .14)):
            # The second one follows a moment later.
            p = min(1, max(0, (i / (FRAMES - 1) * (1 + .14) - late)))
            e = p * p * (3 - 2 * p)
            theta = math.radians(179.4 * (1 - e))
            f.fold(theta)
            f.power(theta)
            # The right half keeps facing us; the left one turns over towards us.
            yaw = theta / 2
            f.root.matrix_world = (Matrix.Translation((x, 0, 0)) @ Matrix.Rotation(math.radians(-9 * (1 - e) + face * e), 4, "Z")
                                   @ Matrix.Translation((-w / 4 * (1 - e), 0, h / 2)) @ STAND @ Matrix.Rotation(yaw, 4, "Y"))

    camera((0, -150, 15), (0, 0, 5.75), 130)
    light = THEME == "light"
    area((-34, -30, 44), (0, 0, 6), 26, 15000 if light else 8000)
    area((44, -8, 18), (0, 0, 6), 8, 5200, 34)
    area((-44, 6, 14), (0, 0, 6), 6, 3600, 30)
    area((0, 34, 40), (0, 0, 6), 60, 4200, 12)

elif SCENE == "half":
    h, w, t, r = 15.84, 14.32, .42, .75
    f = Foldable(w, h, t, r, TITANIUM, display("fold-half"), None, turn=True)
    f.fold(math.radians(72))
    # The left half stands, the right one lies on the table.
    f.root.matrix_world = Matrix.Rotation(math.radians(-24), 4, "Z") @ Matrix.Translation((0, 2, t + .05)) @ Matrix.Rotation(math.radians(-90), 4, "Z") @ Matrix.Rotation(math.radians(36), 4, "Y")
    W, H = 1500, 1040
    camera((0, -50, 34), (0, -.9, 2.6), 72)
    area((-24, -14, 36), (0, 0, 2), 26, 9000 if THEME == "light" else 5200)
    area((30, 4, 14), (0, 0, 2), 8, 3000, 26)
    area((-10, 30, 16), (0, 0, 2), 30, 2600, 10)

elif SCENE == "phones":
    W, H = 1300, 1200
    black = material("black", (.10, .11, .13), metal=1, rough=.3)
    a = slate(7.19, 15.0, .875, 1.25, metal, display("iphone-calendar"))
    a.matrix_world = Matrix.Translation((-4.9, 0, 7.5)) @ Matrix.Rotation(math.radians(17), 4, "Z") @ STAND
    b = slate(7.15, 16.2, .79, .95, black, display("ultra-closed"), left=False)
    b.matrix_world = Matrix.Translation((4.7, 1.2, 8.1)) @ Matrix.Rotation(math.radians(-17), 4, "Z") @ STAND
    camera((0, -84, 15), (0, 0, 7.6), 118)
    area((-28, -26, 38), (0, 0, 7), 28, 11000 if THEME == "light" else 6000)
    area((32, -4, 14), (0, 0, 7), 8, 4000, 30)
    area((-34, 8, 12), (0, 0, 7), 6, 2800, 28)
    area((0, 34, 34), (0, 0, 7), 44, 3600, 12)

elif SCENE == "desk":
    alu = material("alu", (.72, .72, .73), metal=1, rough=.34)
    m = slab("monitor", 60, 34.6, 1.1, [.7] * 4, alu, .3)
    m.matrix_world = Matrix.Translation((0, 9, 29.5)) @ STAND
    p = plate("panel", 59.4, 34.0, [.45] * 4, display("dex-reply"), z=.015)
    p.matrix_world = m.matrix_world.copy()
    neck = slab("neck", 7.5, 20, .8, [.4] * 4, alu, .2)
    neck.matrix_world = Matrix.Translation((0, 11.4, 10.2)) @ STAND
    foot = slab("foot", 24, 17, .6, [1.2] * 4, alu, .2)
    foot.matrix_world = Matrix.Translation((0, 8, .6))
    # Keyboard
    light = THEME == "light"
    deck = slab("deck", 29, 11.6, .9, [1.0] * 4, alu, .25)
    deck.matrix_world = Matrix.Translation((-1, -13, .95)) @ Matrix.Rotation(math.radians(3), 4, "X")
    cap = material("cap", (.86, .86, .87) if light else (.035, .035, .04), rough=.5)
    ink = material("ink", (.12, .12, .13) if light else (.8, .8, .82), rough=.6)
    rows = [["esc", *"1234567890", "del"], ["tab", *"QWERTYUIOP", "\\"], ["caps", *"ASDFGHJKL", "enter"], ["shift", *"ZXCVBNM", "?", "shift"], ["ctrl", "alt", "", "alt", "ctrl"]]
    wide = {"tab": 1.35, "caps": 1.6, "enter": 1.75, "shift": 2.15, "ctrl": 1.6, "alt": 1.6, "": 6.4, "del": 1.35, "esc": 1.0}
    for j, row in enumerate(rows):
        units = [wide.get(k, 1.0) for k in row]
        unit = (27.8 - .22 * (len(row) - 1)) / sum(units)
        x = -13.9
        for k, u in zip(row, units):
            kw = unit * u
            c = slab("key", kw, 1.88, .42, [.26] * 4, cap, .1)
            c.parent = deck
            c.location = (x + kw / 2, 4.3 - j * 2.12, .36)
            if k:
                tx = bpy.data.curves.new("t", "FONT")
                tx.body, tx.size, tx.align_x, tx.align_y = k, .72 if len(k) == 1 else .5, "CENTER", "CENTER"
                tx.materials.append(ink)
                o = bpy.data.objects.new("t", tx)
                col.objects.link(o)
                o.parent = deck
                o.location = (x + kw / 2, 4.3 - j * 2.12, .366)
            x += kw + .22
    # The phone it all runs on, closed, lying beside the keyboard with its cable.
    f = Foldable(14.32, 15.84, .42, .75, TITANIUM, display("ultra-open"), display("ultra-closed"))
    f.fold(math.radians(179))
    f.root.matrix_world = Matrix.Translation((20.6, -12, .5)) @ Matrix.Rotation(math.radians(-9), 4, "Z") @ Matrix.Translation((-3.6, 0, 0)) @ Matrix.Rotation(math.radians(89.5), 4, "Y")
    cu = bpy.data.curves.new("cable", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", .17, 6
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(2)
    for bp, (co, l, rr) in zip(sp.bezier_points, (((21.9, -3.9, .5), (21.3, -7, .5), (22.6, 0, .5)), ((16, 7, .2), (22, 5, .2), (11, 8.6, .2)), ((2, 13, 9), (6, 13, .2), (1, 13, 14)))):
        bp.co, bp.handle_left, bp.handle_right = co, l, rr
    cable = bpy.data.objects.new("cable", cu)
    cu.materials.append(material("rubber", (.9, .9, .9) if light else (.05, .05, .05), rough=.55))
    col.objects.link(cable)
    camera((0, -150, 58), (0, -1, 19.2), 68)
    area((-60, -40, 90), (0, 0, 15), 60, 70000 if light else 36000)
    area((75, -10, 40), (0, 0, 15), 20, 24000, 70)
    area((0, 70, 70), (0, 0, 20), 80, 16000, 20)
    H = 1160

scale = int(opt.get("width", W)) / W
r = scene.render
r.resolution_x, r.resolution_y, r.resolution_percentage = int(W * scale), int(H * scale), 100
r.engine = "CYCLES"
r.film_transparent = True
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
r.use_persistent_data = True
scene.view_settings.view_transform = "Standard"
c = scene.cycles
c.samples, c.use_denoising, c.max_bounces = int(opt.get("samples", 96)), True, 6
c.use_adaptive_sampling = True
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == "METAL"
c.device = "GPU"

if "frames" in opt:
    frames = [int(x) for x in opt["frames"].split(",")]
for i in frames:
    if pose:
        pose(i)
    r.filepath = os.path.join(OUT, f"{SCENE}-{THEME}-{i:02d}.png" if pose else f"{SCENE}-{THEME}.png")
    bpy.ops.render.render(write_still=True)
