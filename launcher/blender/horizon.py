"""Run from launcher/ with blender -b -P blender/horizon.py."""
import bpy as b, math, random, os
from math import sin, cos, pi, sqrt, exp
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(384)
r=random.uniform
scene=b.context.scene
verts, faces, colors=[],[],[]
def rgb(h):
    if not isinstance(h,str): return h
    return tuple((int(h[i:i+2],16)/255)**2.2 for i in [0,2,4])
def mix(a,c,t):
    return tuple(x+(y-x)*t for x,y in zip(rgb(a),rgb(c)))
def ramp(stops,t):
    for (a,c),(d,e) in zip(stops, stops[1:]):
        if t<=d:return mix(c,e,max(0,(t-a)/(d-a)))
    return rgb(stops[-1][1])
def poly(points,z,col):
    faces.append(tuple(range(len(verts),len(verts)+len(points))))
    verts.extend((x,y,z) for x,y in points)
    colors.extend([rgb(c) for c in col] if isinstance(col,list) else [rgb(col)]*len(points))
def line(a,b,w,z,c):
    x,y=a; u,v=b; k=w/2/math.hypot(u-x,v-y)
    dx,dy=(v-y)*k,(x-u)*k
    poly([(x+dx,y+dy),(u+dx,v+dy),(u-dx,v-dy),(x-dx,y-dy)],z,c)
def box(x,y,u,v,z,c):poly([(x,y),(u,y),(u,v),(x,v)],z,c)
def mesh(name):
    m=b.data.meshes.new(name)
    m.from_pydata(verts,[],faces)
    attr=m.color_attributes.new(name="Light",type='FLOAT_COLOR',domain='POINT')
    for el,c in zip(attr.data,colors):el.color=(*c,1)
    mat=b.data.materials.new(name)
    mat.use_nodes=True
    n=mat.node_tree
    e=n.nodes.new('ShaderNodeEmission')
    a=n.nodes.new('ShaderNodeVertexColor');a.layer_name='Light'
    n.links.new(a.outputs[0],e.inputs[0])
    n.links.new(e.outputs[0],n.nodes.get('Material Output').inputs[0])
    m.materials.append(mat)
    scene.collection.objects.link(b.data.objects.new(name,m))
    verts.clear();faces.clear();colors.clear()

cx=2.25; cy=.26; radius=2.55; horizon=-1.24
def sky(x,y):
    base=ramp([(-1.5,'ff8779'),(-.4,'f03a96'),(.7,'992bc7'),(2,'521bab'),(4,'251467'),(5.2,'120e41')],y)
    d=math.hypot(x-cx,y-cy)
    warm=ramp([(-2,'ff5880'),(0,'ff4283'),(2.4,'ff9066'),(5,'a130ab')],y)
    return mix(base,warm,min(.96,.85*exp(-.041*d*d)+.18*exp(-.18*(d-radius)**2)))
for i in range(-65,65):
    for j in range(-7,21):
        x=i/4;y=j/4
        p=[(x,y),(x+.25,y),(x+.25,y+.25),(x,y+.25)]
        poly(p,0,[sky(*point) for point in p])
for i in range(510):
    x=r(-13,16);y=r(.2,5)
    w=r(.003,.019)
    box(x-w,y-w,x+w,y+w,.1,mix(sky(x,y),'fff6ff',r(.12,.95)))
    if i%19==0:
        for a in range(4):
            u,v=cos(pi/2*a),sin(pi/2*a)
            poly([(x-v*w,y+u*w),(x+v*w,y-u*w),(x+u*w*7,y+v*w*7)],.12,'f1bcff')
for i in range(100):
    x=r(-11,16);y=r(-.4,1.8);w=r(.13,2.4)
    poly([(x-w,y),(x+w,y),(x+.15*w,y+r(.008,.04))],.15,mix(sky(x,y),'ff91b6',.3))
for i in range(480):
    y=i/240-1;v=y+1/240
    if y<.22 and (y+2)%0.106 < .017+(.22-y)*.036:continue
    a,bx=radius*sqrt(max(0,1-y*y)),radius*sqrt(max(0,1-v*v))
    c=ramp([(-1,'ff2977'),(-.3,'ff6160'),(.27,'ffb435'),(.91,'fff385')],y)
    poly([(cx-a,cy+radius*y),(cx+a,cy+radius*y),(cx+bx,cy+radius*v),(cx-bx,cy+radius*v)],.22,c)
mesh("Sunset")
for layer,(top,light,dark,peaks) in enumerate([
    ('f544a1','aa36c7','7825a4',[(-16,1),(-7,1),(-3,1.5),(1,-.38),(3,-.74),(6,.8),(10,.25),(14,1.4),(16,.4)]),
    ('d83bde','6222b5','381c83',[(-16,0),(-9,2),(-5,1.32),(-3,.26),(-1,.54),(1.6,-.93),(3,-.98),(6,.21),(9,1.9),(12,.11),(15,1.42),(16,.23)]),
    ('9f2cf4','391786','190e4f',[(-16,.6),(-10,1.3),(-7,1),(-3,-.4),(-2,-.25),(1.6,-1.23),(5,-1.1),(8,.16),(12,-.64),(15.2,.81),(16,.42)])]):
    z=.3+.1*layer
    ridge=[]
    for (x,y),(u,v) in zip(peaks,peaks[1:]):
        n=math.ceil((u-x)/.31)
        for i in range(n):
            t=i/n
            ridge.append((x+t*(u-x),y+t*(v-y)+r(-.2,.17)))
    ridge.append(peaks[-1])
    last=(ridge[0][0],-1.6)
    for i,(a,d) in enumerate(zip(ridge,ridge[1:])):
        p=(d[0]+(cx-d[0])*.13 if i<len(ridge)-2 else 16.3,-1.65)
        c=mix(dark,light,r(.12,.4) if (a[1]-d[1])*(cx-a[0])<0 else r(.5,1))
        poly([a,d,p],z,[c,c,dark])
        poly([last,a,p],z,[dark,mix(c,dark,.57),dark])
        if r(0,1)>.38:
            t=r(.06,.43)
            poly([a,d,(a[0]*(1-t)+p[0]*t,a[1]*(1-t)+p[1]*t)],z+.01,[mix(top,c,.4),c,c])
        line(a,d,.019,z+.015,top)
        last=p
mesh("Violet ridges")
box(-17,-5.2,17,horizon,.65,['110831','140c38','501c93','571782'])
for i in range(-36,37):
    line((cx,horizon),(cx+i*2.52,-5.2),.017,.66,'aa36e5')
for i in range(18):
    y=horizon-3.5/(1+i*.36)
    line((-17,y),(17,y),.014,.68,'ba46fa')
line((-17,horizon),(17,horizon),.036,.69,'ff76cd')
for i in range(80):
    x=r(-9,16);y=r(-4.9,-1.3)
    if abs(cx-x)<2.5:
        line((x,y),(x+r(.1,.6),y),.014,.695,'fb67c8')
mesh("Light grid")
def palm(x,y,h,lean,z):
    def trunk(t):return x+lean*t*t,y+t*h
    col='100b2e'
    for i in range(22):
        a,bx=trunk(i/22),trunk((i+1)/22)
        line(a,bx,h*(.044-i*.00105),z,col)
        line((a[0]-.014*h,a[1]),a,.017*h,z,col)
    u,v=trunk(1)
    for direction in [-1,1]:
        for j in range(7):
            l=h*direction*r(.32,.54)*(1-.11*j)
            slope=h*(j*.074-.24+r(-.06,.07))
            bend=h*r(.3,.57)
            def frond(t):return (u+l*t,v+slope*t+bend*t*(1-t))
            for i in range(26):
                t=i/26
                a,d=frond(t),frond(t+1/26)
                w=(1-t)*h*r(.04,.115)
                line(a,d,max(.005,h*.019*(1-t)),z+.01,col)
                poly([a,d,(a[0]+l*.09,a[1]-w)],z+.01,col)
for side in [-1,1]:
    for j in range(9):
        x=cx+side*(4+j*.98)
        y=horizon-.25-.06*j**1.5
        poly([(x-2,y+.15),(x+side*.7,y+r(.22,.6)),(x+2,y),(x,y-.16)],.72,'1a0e44')
        if j in [1,3,5,7]:palm(x,y+.22,1.08+j*.37,-side*.37,.74)
palm(15.1,-3.3,6.35,-.84,.77)
palm(-6,-3.23,5.93,.74,.77)
mesh("Palms")
b.ops.object.camera_add(location=(0,0,10))
scene.camera=b.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=32
scene.render.engine='CYCLES'
scene.cycles.samples=4
scene.cycles.use_denoising=False
scene.view_settings.view_transform='Standard'
scene.render.resolution_x=2304
scene.render.resolution_y=720
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG'
scene.render.image_settings.quality=96
scene.render.filepath=os.path.abspath('src/horizon.jpg')
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('blender/horizon.blend'),compress=True)
b.ops.render.render(write_still=True)
