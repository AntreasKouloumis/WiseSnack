# Draws the WiseSnack icon: blender -b --factory-startup -P WiseSnack.py -- out.png 1024 128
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
# A fortune cookie that sticks out its slip like a tongue. The dough is the same shape as in app.js.
from math import tanh
DOUGH = mat('dough', 'ffc56a', .5, sss=.25); SLIP = mat('slip', 'fbeccb', .5); INK = mat('ink', 'd8342a', .5)
BEND = .80
def lean(s): return BEND * tanh(s / .24)
FOLD = [(0, 0)]
for i in range(400): a = lean((i + .5) / 400); FOLD.append((FOLD[-1][0] + cos(a)/400, FOLD[-1][1] - sin(a)/400))
def fold(s): k = min(399.99, abs(s)*400); i = int(k); f = k - i; a, b = FOLD[i], FOLD[i+1]; return ((1 if s > 0 else -1)*(a[0] + (b[0]-a[0])*f), a[1] + (b[1]-a[1])*f)
def dough(s, w):
    t = abs(w); rim = sqrt(max(0, 1 - s*s)); cr = exp(-(s/.20)**2); h = .64 * rim**.8 * t**.72 * (1 - .62*t**3) * ((1 - .16*cr) if w > 0 else -(1 - .62*cr)); f = lean(s); x, y = fold(s)
    return ((x + h*sin(f))*1.12, -((t*t*.3 + t*.7)*rim*1.16 - .52 + .16*cr*(1 - t)), (y + h*cos(f))*1.12 + .22)
NU, NV = 120, 90; R = [[dough(-.995 + 1.99*i/NU, -1 + 2*j/NV) for j in range(NV + 1)] for i in range(NU + 1)]
cookie = rings('cookie', R, DOUGH, wrap=False, solid=.07, sub=1, offset=0); cookie.modifiers['s'].use_rim = True
ca = cookie.data.color_attributes.new('brown', 'FLOAT_COLOR', 'POINT')
for i in range(NU + 1):
    for j in range(NV + 1): s, t = abs(-.995 + 1.99*i/NU), abs(-1 + 2*j/NV); k = min(1, .9*t**10 + .5*s**8); ca.data[i*(NV+1) + j].color = (k, k, k, 1)
nt = DOUGH.node_tree; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'brown'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
mx.inputs[6].default_value = lin('ffc56a'); mx.inputs[7].default_value = lin('d07a2c'); nt.links.new(at.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[2], nt.nodes['Principled BSDF'].inputs['Base Color'])
# The slip comes out of the crease and hangs down
def strip(name, w, d, m, a=0, b=1, th=.05):
    P = [(.34, .10, .26), (.40, -.30, .20), (.47, -.70, .06), (.54, -.96, -.20), (.60, -1.00, -.50), (.65, -.98, -.68), (.71, -1.06, -.82)]; Q = []
    for i in range(41):
        k = (a + (b - a)*i/40)*(len(P) - 1.0001); n = int(k); f = k - n; p0, p1, p2, p3 = P[max(0, n-1)], P[n], P[n+1], P[min(len(P)-1, n+2)]
        Q.append(Vector([.5*(2*p1[c] + (p2[c]-p0[c])*f + (2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*f*f + (3*p1[c]-p0[c]-3*p2[c]+p3[c])*f**3) for c in range(3)]))
    side = Vector((.94, 0, .30)); rows = []
    for i, p in enumerate(Q): t = (Q[min(40, i+1)] - Q[max(0, i-1)]).normalized(); s = (side - t*side.dot(t)).normalized(); n = s.cross(t); n = n if n.y < 0 else -n; rows.append([tuple(p + s*w*(j/8 - .5) + n*d) for j in range(9)])
    return rings(name, rows, m, wrap=False, solid=th, sub=1, offset=0, bevel=.012)
group('all', [cookie, strip('slip', .46, 0, SLIP, th=.07), strip('line1', .27, .045, INK, .60, .67, .03), strip('line2', .27, .045, INK, .75, .82, .03)], (0, 0, 0), (-36, -8, 18), 1.6)

# Camera and light
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
tgt = Vector((0, 0, -.02)); cam.location = tgt + Vector((0, -20, 2.5)); cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.sensor_width = 36; cam.data.lens = 36 * 20.1 / 4.87
# The object is measured from the camera, then centred so that its longest side almost touches the edge
from bpy_extras.object_utils import world_to_camera_view as seen
sc.render.resolution_x = sc.render.resolution_y = 1000; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []
for o in sc.objects:
    if o.type in ('MESH', 'CURVE'):
        e = o.evaluated_get(dg); me = e.to_mesh(); P += [seen(sc, cam, o.matrix_world @ v.co) for v in me.vertices]; e.to_mesh_clear()
x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P); k = max(x1 - x0, y1 - y0) / .97
cam.data.lens /= k; cam.data.shift_x = ((x0 + x1) / 2 - .5) / k; cam.data.shift_y = ((y0 + y1) / 2 - .5) / k
def light(loc, e, s, col=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector((0, 0, -.2)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
light((-5, -6, 8), 760, 4, (1, .97, .92)); light((5, -5, .5), 210, 6); light((3, 5, 5), 300, 3); light((-5, 3, 1), 120, 3)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(samples); sc.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
except Exception as e: print('CPU render:', e)
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
sc.render.resolution_x = sc.render.resolution_y = int(size); sc.render.image_settings.color_mode = 'RGBA'
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
