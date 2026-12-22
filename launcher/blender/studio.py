"""Launch from launcher/ with blender -b -P blender/studio.py -- car ..."""
import bpy as b, os, sys, math, random
from math import pi, sin, cos, sqrt, exp, radians as rad
from mathutils import Vector, Matrix
from pathlib import Path
C=b.context
op=b.ops
TAU=2*pi
root=Path(os.environ.get("OUT","src/gallery")).resolve()
root.mkdir(parents=True,exist_ok=True)
def rgb(code):
    if not isinstance(code,str):return code
    return tuple((int(code[i:i+2],16)/255)**2.2 for i in [0,2,4])
def mat(name,color,metal=0,rough=.32,coat=0,glow=0):
    m=b.data.materials.new(name);m.use_nodes=True
    v=(*rgb(color),1)
    p=m.node_tree.nodes.get('Principled BSDF')
    for n,val in [('Base Color',v),('Metallic',metal),('Roughness',rough),('Coat Weight',coat),('Emission Color',v),('Emission Strength',glow)]:p.inputs[n].default_value=val
    m.diffuse_color=v
    return m
def reset():
    global scene,black,carbon,rubber,steel,chrome,ivory,gold,orange,lamp,red,blue,glass
    op.wm.read_factory_settings(use_empty=True)
    random.seed(81)
    scene=C.scene
    black=mat("Obsidian","0e121b",.45,.22,.35)
    carbon=mat("Graphite","282c36",.67,.31)
    rubber=mat("Rubber","11131a",.12,.54)
    steel=mat("Machined alloy","a3b1c7",.86,.24)
    chrome=mat("Chrome","eaeff5",.96,.14)
    ivory=mat("Porcelain","f6f7fa",.08,.29,.26)
    gold=mat("Brass","ffb756",.84,.22)
    orange=mat("Ceramic","ff521a",.14,.28,.28)
    lamp=mat("LED","c5eaff",.05,.18,0,6)
    red=mat("Vermilion","d42d39",.28,.25,.23)
    blue=mat("Cobalt","2357bd",.24,.23,.22)
    glass=mat("Smoked glass","111c2c",.73,.085,.65)
def finish(o,m,bev=0,rot=None,smooth=False):
    if m:o.data.materials.append(m)
    if rot:o.rotation_euler=rot
    if smooth:
        for f in o.data.polygons:f.use_smooth=True
    if bev:
        mod=o.modifiers.new("Soft edge","BEVEL")
        mod.width=bev;mod.segments=3;mod.harden_normals=True
        mod=o.modifiers.new("Surface normals","WEIGHTED_NORMAL")
        mod.keep_sharp=True
    return o
def cube(pos,dims,m,bev=.01,rot=None):
    op.mesh.primitive_cube_add(size=1,location=pos)
    o=C.object
    for v in o.data.vertices:
        v.co=Vector(tuple(a*d for a,d in zip(v.co,dims)))
    return finish(o,m,bev,rot)
def ball(pos,dims,m,rot=None,steps=32):
    op.mesh.primitive_uv_sphere_add(radius=1,segments=steps,ring_count=steps//2,location=pos)
    o=C.object;o.scale=dims
    return finish(o,m,0,rot,True)
def cyl(pos,r,d,m,bev=.006,rot=None,n=40):
    op.mesh.primitive_cylinder_add(radius=r,depth=d,vertices=n,location=pos)
    return finish(C.object,m,bev,rot)
def tor(pos,r,t,m,rot=None,n=48,k=10):
    op.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=n,minor_segments=k,location=pos)
    return finish(C.object,m,0,rot,True)
def mesh(name,verts,faces,m,bev=0,smooth=False):
    data=b.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    obj=b.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    return finish(obj,m,bev,None,smooth)
def surface(rows,m,bev=0,smooth=True,closed=False):
    n=len(rows[0]);f=[]
    for i in range(len(rows)-1):
        for j in range(n if closed else n-1):
            a=i*n+j;b=i*n+(j+1)%n
            f.append((a,b,b+n,a+n))
    if closed:
        f+=[tuple(reversed(range(n))),tuple(range(n*(len(rows)-1),len(rows)*n))]
    return mesh(m.name,[v for row in rows for v in row],f,m,bev,smooth)
def plate(points,offset,m,bev=.004):
    return surface([points,[tuple(Vector(v)+Vector(offset)) for v in points]],m,bev,False,True)
def line(pts,t,m,closed=False,soft=False):
    data=b.data.curves.new('Profile','CURVE');data.dimensions='3D';data.bevel_depth=t;data.bevel_resolution=2;data.resolution_u=6;data.use_fill_caps=True
    s=data.splines.new('BEZIER' if soft else 'POLY')
    if soft:
        s.bezier_points.add(len(pts)-1)
        for p,v in zip(s.bezier_points,pts):p.co=v;p.handle_left_type=p.handle_right_type='AUTO'
    else:
        s.points.add(len(pts)-1)
        for p,v in zip(s.points,pts):p.co=(*v,1)
    s.use_cyclic_u=closed
    obj=b.data.objects.new("Detail",data);scene.collection.objects.link(obj)
    return finish(obj,m)
def rod(a,b,r,m,n=24):
    v=Vector(b)-Vector(a)
    return cyl((Vector(a)+Vector(b))*.5,r,v.length,m,min(.009,r*.25),v.to_track_quat('Z','Y').to_euler(),n)
def group(start,center=(0,0,0),rot=(0,0,0),move=(0,0,0),scale=1):
    C.view_layer.update()
    x=Matrix.Translation(Vector(center)+Vector(move))@Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X')@Matrix.Scale(scale,4)@Matrix.Translation(-Vector(center))
    for obj in list(scene.objects)[start:]:obj.matrix_world=x@obj.matrix_world
def blend(x,seq):
    for (x1,y1),(x2,y2) in zip(seq,seq[1:]):
        if x<=x2:return y1+(y2-y1)*max(0,(x-x1)/(x2-x1))
    return seq[-1][1]
def area(pos,target,size,power,col='ffffff',height=None):
    op.object.light_add(type='AREA',location=pos)
    l=C.object;l.data.energy=power;l.data.size=size;l.data.color=rgb(col)
    if height:l.data.shape='RECTANGLE';l.data.size_y=height
    l.rotation_euler=(Vector(target)-l.location).to_track_quat('-Z','Y').to_euler()
    return l
def studio(name,color='7999b4',angle=26,elev=12,field=8.7,height=1,off=.18,up=.062):
    # Keep only the real exhibit in GLB. The lighting rig and stage belong to the still.
    op.object.select_all(action='SELECT')
    C.view_layer.objects.active=next(iter(scene.objects))
    op.object.convert(target='MESH')
    if not os.getenv('DRAFT'):
        for obj in scene.objects:
            if obj.type=='MESH':
                for uv in list(obj.data.uv_layers):obj.data.uv_layers.remove(uv)
        op.object.join()
        op.export_scene.gltf(filepath=str(root/(name+'.glb')),export_format='GLB',export_yup=True,export_extras=False)
    if os.getenv("ONLY_MODEL"):return
    phi=rad(angle);theta=rad(elev)
    look=Vector((0,0,height));view=Vector((sin(phi),-cos(phi),0));side=Vector((cos(phi),sin(phi),0))
    def loc(x,y,z):return side*x-view*y+Vector((0,0,z))
    op.object.camera_add(location=look+(view*cos(theta)+Vector((0,0,sin(theta))))*field*1.65)
    cam=C.object;scene.camera=cam;cam.data.lens=59.4
    cam.rotation_euler=(look-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.shift_x=-off;cam.data.shift_y=up
    # Seamless sweep with a slightly satin undercoat.
    rows=[]
    for y,z in [(-38,-.012),(0,-.012),(2,-.012)]+[(3+4*sin(i*pi/40),3.988-4*cos(i*pi/40)) for i in range(21)]+[(7,25)]:
        rows.append([loc(x,y,z) for x in [-42,42]])
    stage=mat("Sweep",color,.34,.26)
    obj=surface(rows,stage)
    tree=stage.node_tree
    p=tree.nodes.get('Principled BSDF')
    tex=tree.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=175
    bump=tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.16;bump.inputs['Distance'].default_value=.004
    tree.links.new(tex.outputs['Fac'],bump.inputs['Height']);tree.links.new(bump.outputs['Normal'],p.inputs['Normal'])
    scene.world=b.data.worlds.new("Room")
    scene.world.color=rgb('889bbc')
    area(loc(2,-4,6),look,5.5,440,'fdfbff',1.25)
    area(loc(-4,1,6),look,5,700,'f2faff',2.4)
    area(loc(4,3,3.8),look,5,640,'d1eaff',.78)
    area(loc(-5,-1,1.9),look,3,220,'cce4ff',.6)
    area(loc(1,3,3),loc(1,6.8,1.7),3.5,520,'ccdeff',1.9)
    area(loc(5,-2,1.4),look,3,100,'f9f3ff',.34)
    scene.render.threads_mode="FIXED";scene.render.threads=2;scene.render.engine="CYCLES";scene.cycles.use_adaptive_sampling=False;scene.cycles.samples=int(os.getenv("SAMPLES",10))
    scene.cycles.use_denoising=not bool(os.getenv("RAW"));scene.cycles.max_bounces=4
    scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=3
    scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.resolution_x=int(os.getenv('WIDTH',1600))
    scene.render.resolution_y=int(scene.render.resolution_x*9/16)
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.image_settings.quality=93
    scene.render.filepath=str(root/(name+'.jpg'))
    if os.getenv('SAVE_BLEND'):op.wm.save_as_mainfile(filepath=str(root/(name+'.blend')),compress=True)
    op.render.render(write_still=True)
X=(pi/2,0,0)
Y=(0,pi/2,0)

exec(open('blender/velocity.py').read())
if Path('blender/objects.py').is_file():exec(open('blender/objects.py').read())
for name in sys.argv[sys.argv.index('--')+1:]:
    globals()[name]()
