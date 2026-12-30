# Draws the WiseSnack icon drafts: blender -b --factory-startup -P "WiseSnack.py" -- C:\full\path\out.png 1024 128 A   (last word: version A, B or C)
import bpy, sys
from math import sin, cos, pi, sqrt, radians, exp
from mathutils import Vector
out, size, samples = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
sc = bpy.context.scene

def lin(h):
    return [((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))] + [1]
def mat(name, col, rough=.45, coat=0, sss=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = .5 if coat else .28; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.3, .15, .05)
    return m
def mesh(name, v, f, m, solid=0, sub=2, offset=0, bevel=0):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o); me.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    if solid: s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = solid; s.offset = offset
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4; b.limit_method = 'ANGLE'; b.angle_limit = radians(50)
    if sub: s = o.modifiers.new('u', 'SUBSURF'); s.levels = s.render_levels = sub
    for p in me.polygons: p.use_smooth = True
    return o
def rings(name, rs, m, wrap=True, cap0=False, cap1=False, **k):
    n = len(rs[0]); v = [p for r in rs for p in r]; f = []
    for i in range(len(rs) - 1):
        for j in range(n if wrap else n - 1):
            a, b = i*n + j, i*n + (j+1) % n; f.append((a, b, b+n, a+n))
    if cap0: v.append(sum((Vector(p) for p in rs[0]), Vector()) / n); f += [(len(v)-1, (j+1) % n, j) for j in range(n)]
    if cap1: v.append(sum((Vector(p) for p in rs[-1]), Vector()) / n); q = (len(rs)-1)*n; f += [(len(v)-1, q+j, q+(j+1) % n) for j in range(n)]
    return mesh(name, v, f, m, **k)
def tube(name, pts, r, m, radii=None):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True; c.resolution_u = 16
    s = c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u = True; s.order_u = 4
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = radii[i] if radii else 1
    o = bpy.data.objects.new(name, c); sc.collection.objects.link(o); c.materials.append(m); return o
def ball(name, loc, scale, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, location=loc); o = bpy.context.object; o.name = name; o.scale = scale
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o

N = 128
def lathe(name, prof, m, axis='z', warp=None, **k):
    R = []
    for r, h in prof:
        row = []
        for j in range(N):
            t = 2*pi*j/N; p = (r*cos(t), r*sin(t), h) if axis == 'z' else (r*cos(t), h, r*sin(t))
            row.append(warp(*p) if warp else p)
        R.append(row)
    return rings(name, R, m, sub=2, **k)
def group(name, objs, loc, rot, scale=1):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = loc; e.rotation_euler = [radians(a) for a in rot]; e.scale = (scale,)*3
    for o in objs: o.parent = e
    return e
import os
import numpy as np
VAR = sys.argv[-1]
def slab(name, pts, y0, y1, m, bevel=.08, seg=6):      # polygon in the picture plane (x, z), thick along y, soft edges
    n = len(pts); v = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    f = [tuple(range(n)), tuple(range(2*n - 1, n - 1, -1))] + [(i, (i+1) % n, (i+1) % n + n, i + n) for i in range(n)]
    o = mesh(name, v, f, m, sub=0); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = radians(40); b.harden_normals = True
    return o
def rrect(w, h, r, cx=0, cz=0, k=10):                  # rounded rectangle
    P = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        P += [(cx + sx*(w/2 - r) + r*cos(radians(a0 + 90*i/k)), cz + sz*(h/2 - r) + r*sin(radians(a0 + 90*i/k))) for i in range(k + 1)]
    return P
# Soft distance fields for shapes that melt into each other
class Field:
    def __init__(s, lo=-2.4, hi=2.4, H=float(os.environ.get('GRID', '.03'))):
        s.lo, s.H = lo, H; a = lo + H*np.arange(int((hi - lo)/H)); s.X, s.Y, s.Z = np.meshgrid(a, a, a, indexing='ij'); s.d = None
    def ell(s, c, r, rot=(0, 0, 0)):
        from mathutils import Euler
        M = np.array(Euler([radians(a) for a in rot]).to_matrix()).T; q = [s.X - c[0], s.Y - c[1], s.Z - c[2]]
        x, y, z = [sum(M[i][j]*q[j] for j in range(3)) for i in range(3)]
        k0 = np.sqrt((x/r[0])**2 + (y/r[1])**2 + (z/r[2])**2); k1 = np.sqrt((x/r[0]**2)**2 + (y/r[1]**2)**2 + (z/r[2]**2)**2)
        return k0*(k0 - 1)/np.maximum(k1, 1e-6)
    def add(s, e, k=.2): s.d = e if s.d is None else s.join(s.d, e, k)
    def cut(s, e, k=.08): s.d = -s.join(-s.d, e, k)
    @staticmethod
    def join(a, b, k): h = np.clip(.5 + .5*(b - a)/k, 0, 1); return b*(1 - h) + a*h - k*h*(1 - h)
    def mesh(s, name, m):
        import openvdb
        g = openvdb.FloatGrid(1.0); g.copyFromArray(s.d.astype(np.float32)); v, q = g.convertToQuads(0.0)
        o = mesh(name, [tuple(p) for p in (v*s.H + s.lo).tolist()], [tuple(f) for f in q.tolist()], m, sub=0)
        k = o.modifiers.new('sm', 'SMOOTH'); k.factor = .5; k.iterations = int(.0072/s.H**2) + 2; return o
KEY, FILL, FRONT, WORLD, ROT, CAM = 950, 280, 0, .45, (0, 0, 0), 2.5       # light strengths, turn and camera height, set per icon below

# Fortune cookie: a round wafer folded over like a taco, then bent in the middle
CRUST, SLIP, RED = mat('crust', 'ffffff', .45), mat('slip', 'f6e8c6', .55), mat('red', 'd8262c', .5)
def cookie(s0=-1, s1=1, jag=None, amax=108, rho=.62, puff=.62, nS=97, nT=49):
    R = []; K = []
    for i in range(nS):
        row = []
        for j in range(nT):
            t = -1 + 2*j/(nT - 1); q0, q1 = s0, s1
            if jag: q0, q1 = (s0 + jag(t) if s0 > -1 else s0), (s1 + jag(t) if s1 < 1 else s1)
            s = q0 + (q1 - q0)*i/(nS - 1); s = max(-.995, min(.995, s)); H = (1 - s*s)**.5
            h = 1.75*H**.85*(1 - cos(pi*abs(t)))/2; wd = puff*H**.6*sin(pi*abs(t)**.8)**.8*(1 if t > 0 else -1) + .06*(1 if t > 0 else -1)*abs(t)
            if wd < 0: wd *= .75
            a = radians(amax)*s; r = rho + wd*1.0; row.append((1.5*r*sin(a), -1.5*r*cos(a), h - .5*abs(s)**1.5)); K.append(max(abs(t)**10, abs(s)**6))
        R.append(row)
    o = rings('cookie', R, CRUST, wrap=False, solid=.11, sub=1, offset=0); ca = o.data.color_attributes.new('toast', 'FLOAT_COLOR', 'POINT')
    for i, k in enumerate(K): ca.data[i].color = (k, k, k, 1)
    return o
nt = CRUST.node_tree; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'toast'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
mx.inputs[6].default_value = lin('f0ac4a'); mx.inputs[7].default_value = lin('b9681c'); nt.links.new(at.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[2], nt.nodes['Principled BSDF'].inputs['Base Color'])

def slip(pts, w, name='slip'):             # paper strip through the points, w = width direction
    c = Vector(w); R = []
    from mathutils.geometry import interpolate_bezier
    P = [Vector(p) for p in pts]; Q = []
    for i in range(len(P) - 1):
        a, b = P[i], P[i+1]; ta = (P[i+1] - P[max(i-1, 0)])/6; tb = (P[min(i+2, len(P)-1)] - P[i])/6; Q += interpolate_bezier(a, a + ta, b - tb, b, 12)[:-1]
    Q.append(P[-1]); return rings(name, [[tuple(q - c), tuple(q + c)] for q in Q], SLIP if name == 'slip' else RED, wrap=False, solid=.07, sub=0, offset=0, bevel=.02)
if VAR in 'AB':
    c = group('c', [cookie()], (0, 0, 0), (-32, 0, 180)); c.rotation_euler.y = 0
if VAR == 'A':       # cookie with its paper slip
    slip([(.75, -.3, .30), (1.12, -1.05, .28), (1.6, -1.5, .06), (2.1, -1.55, .02), (2.5, -1.5, .16)], (-.08, -.05, .42))
    slip([(1.45, -1.50, .10), (1.6, -1.56, .06), (2.1, -1.61, .02), (2.3, -1.6, .06)], (-.02, -.012, .10), 'line')
elif VAR == 'B':     # smart cookie with a graduation cap
    NAVY, GOLD = mat('navy', '1b2a5c', .5), mat('gold', 'f5b21a', .4)
    b = slab('board', rrect(2.3, 2.3, .12), -.09, .09, NAVY, .07); b.rotation_euler = (radians(90), 0, radians(38)); b.location = (0, 0, .52)
    g = [b, lathe('skullcap', [(.6, -.25), (.86, -.25), (.88, -.15), (.86, .45), (.5, .5)], NAVY, cap0=True, cap1=True), ball('button', (0, 0, .64), (.15, .15, .09), GOLD),
         tube('cord', [(0, 0, .67), (.6, -.4, .68), (1.12, -.76, .66), (1.22, -.84, .5), (1.22, -.84, .05)], .055, GOLD), lathe('tassel', [(.05, .12), (.13, .08), (.15, -.05), (.21, -.5), (.12, -.52)], GOLD, cap0=True, cap1=True)]
    g[-1].location = (1.22, -.84, .02); group('cap', g, (-.12, .1, 1.78), (14, -10, 0), 1.1)
else:                # cookie broken in two, the slip comes out
    J = lambda t: .045*sin(9*t + 1) + .02*sin(17*t)
    a = group('left', [cookie(-1, .0, J)], (0, 0, 0), (-32, 0, 180)); b = group('right', [cookie(.0, 1, J)], (0, 0, 0), (-32, 0, 180))
    group('l2', [a], (.34, 0, 0), (0, 14, 0)); group('r2', [b], (-.34, 0, 0), (0, -14, 0))
    slip([(-1.0, -.1, .5), (-.4, -.1, .55), (0, -.1, .62), (.4, -.1, .55), (1.0, -.1, .5)], (0, -.06, .42))
    slip([(-.42, -.2, .55), (0, -.2, .62), (.42, -.2, .55)], (0, -.012, .10), 'line')
ROT = (0, -8, 0)

# Camera and light
root = group('icon', [o for o in sc.objects if o.parent is None], (0, 0, 0), ROT)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
tgt = Vector((0, 0, 0)); cam.location = tgt + Vector((0, -20, CAM)); cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.sensor_width = 36; cam.data.lens = 36 * 20.1 / 4.95
def light(loc, e, s, col=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector((0, 0, -.2)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
light((-5, -7, 7), KEY, 5, (1, .97, .92)); light((5, -5, .5), FILL, 6); light((3, 5, 5), 300, 3); light((-5, 3, 1), 120, 3)
if FRONT: light((-1.5, -11, 2.2), FRONT, 3.5)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = WORLD
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(samples); sc.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
except Exception as e: print('CPU render:', e)
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
sc.render.resolution_x = sc.render.resolution_y = int(size); sc.render.image_settings.color_mode = 'RGBA'
# Fit the object to the frame
from bpy_extras.object_utils import world_to_camera_view as view
sc.render.resolution_percentage = 100; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []
for o in sc.objects:
    if o.type not in ('MESH', 'CURVE'): continue
    ev = o.evaluated_get(dg); me = ev.to_mesh(); P += [view(sc, cam, ev.matrix_world @ v.co) for v in me.vertices]; ev.to_mesh_clear()
x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P); z = .96 / max(x1 - x0, y1 - y0)
cam.data.lens *= z; cam.data.shift_x = ((x0 + x1)/2 - .5) * z; cam.data.shift_y = ((y0 + y1)/2 - .5) * z
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
