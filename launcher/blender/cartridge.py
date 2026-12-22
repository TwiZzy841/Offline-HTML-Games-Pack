"""Build the reusable cartridge in Blender. Run in launcher/."""
import bpy as b, os, math
from math import pi
b.ops.wm.read_factory_settings(use_empty=True)
def material(name,color,metal=0,rough=.39):
    m=b.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*( (int(color[i:i+2],16)/255)**2.2 for i in [0,2,4]),1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    m.diffuse_color=p.inputs['Base Color'].default_value
    return m
case=material("Graphite","494760",.26)
trim=material("Edge","87859c",.52)
groove=material("Groove","141220")
socket=material("Socket","292938")
gold=material("Copper","f7bd4c",.47)
ink=material("Ink","eeeaff")
led=material("Power","baff51")
label=material("Label","e6deea")
def finish(name,mat,bevel=0):
    o=b.context.object;o.name=name
    o.data.materials.append(mat)
    if bevel:
        m=o.modifiers.new('Radius','BEVEL');m.width=bevel;m.segments=4;m.harden_normals=True
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def part(x,y,z,w,h,d,m,bevel=.014,angle=0):
    b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    o=b.context.object;o.dimensions=(w,h,d)
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler.z=angle
    return finish(m.name,m,bevel)
def disk(x,y,z,rad,m):
    b.ops.mesh.primitive_cylinder_add(vertices=24,radius=rad,depth=.015,location=(x,y,z))
    return finish("Fastener",m,.004)

part(0,.075,0,3.04,3.22,.37,groove,.08)
for side in [-1,1]:
    part(0,.075,side*.116,3.08,3.27,.214,case,.095)
    part(0,-1.47,side*.106,2.77,.57,.204,socket,.05)
    for dx in [-1,1]:
        for j in range(6):
            part(dx*1.308,1.58-.066*j,side*.225,.369,.042,.034,socket,.014)
        for y in [-1.352,1.394]:
            disk(dx*1.35,y,side*.237,.074,groove)
            disk(dx*1.35,y,side*.249,.049,trim)
            part(dx*1.35,y,side*.26,.082,.014,.006,groove,.002,.68)
    part(0,1.407,side*.231,2.06,.345,.056,socket,.027)
    part(0,1.407,side*.253,2,.29,.037,case,.018)
    part(0,-1.618,side*.21,2.38,.26,.033,groove,.015)
    for j in range(27):
        part((j-13)*.083,-1.63,side*.232,.061,.192,.013,gold,.005)
    for j in [-1,1]:
        for k in range(8):
            part(j*(.44+k*.096),-1.355,side*.225,.05,.162,.024,socket,.012,-.34)
part(0,-.055,.231,2.54,2.51,.072,trim,.035)
part(0,-.055,.268,2.505,2.48,.06,groove,.03)
b.ops.mesh.primitive_plane_add(size=2.395,location=(0,-.055,.303))
finish("Cover",label)
disk(.793,1.409,.281,.073,groove)
disk(.793,1.409,.294,.046,led)
for j in range(3):part(-.83+j*.077,1.41,.277,.051,.157,.013,led,.004,-.33)
b.ops.object.text_add(location=(0,1.41,.278))
o=b.context.object;o.data.body='A R C A D E';o.data.size=.205;o.data.align_x='CENTER';o.data.align_y='CENTER'
o.data.shear=.19;o.data.extrude=.002;o.data.offset=.005
b.ops.object.convert(target='MESH')
finish("Wordmark",ink)
part(0,-.02,-.231,2.49,2.44,.05,socket,.025)
for i in range(11):
    part(0,-.72+i*.132,-.267,1.93,.076,.035,groove,.015)
# Apply the bevels, batch parts by material and orient the front toward -Y for glTF.
b.ops.object.select_all(action='SELECT')
b.ops.object.convert(target='MESH')
b.ops.object.select_all(action='DESELECT')
for m in list(b.data.materials):
    group=[o for o in b.context.scene.objects if o.active_material==m]
    if not group:continue
    for o in group:o.select_set(True)
    b.context.view_layer.objects.active=group[0]
    if len(group)>1:b.ops.object.join()
    b.ops.object.transform_apply(location=True,rotation=True,scale=True)
    group[0].rotation_euler.x=pi/2
    b.ops.object.select_all(action='DESELECT')
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('blender/cartridge.blend'),compress=True)
b.ops.export_scene.gltf(filepath=os.path.abspath('src/cart.glb'),export_format='GLB',export_yup=True)
