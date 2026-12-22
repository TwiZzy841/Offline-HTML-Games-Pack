"""Render the console backdrop in Blender from launcher/."""
exec(open("blender/horizon.py").read().split("cx=2.25")[0])
cx,cy=4.9,1.3
def space(x,y):
    base=ramp([(-5,'040e22'),(-2,'638ed9'),(-.2,'254d9a'),(3,'102855'),(9,'040a1a')],y)
    d=math.hypot((x-6)*.68,y+1)
    return mix(base,'82f1ff',.85*exp(-.10*d*d))
for i in range(-65,65):
 for j in range(-37,37):
    x=i/4;y=j/4
    p=[(x,y),(x+.25,y),(x+.25,y+.25),(x,y+.25)]
    poly(p,0,[space(*point) for point in p])
for i in range(1900):
 x=r(-16,16);y=r(-3,9);w=r(.003,.017)
 box(x-w,y-w,x+w,y+w,.08,mix(space(x,y),'c4faff',r(.06,.95)))
 if i%90==0:
  for a in range(4):
   u,v=cos(pi/2*a),sin(pi/2*a)
   poly([(x-v*w,y+u*w),(x+v*w,y-u*w),(x+u*w*8,y+v*w*8)],.12,'ceeeff')
mesh("Star field")
def point(i,t):
 a=2*pi*i/280
 x=cx+cos(a)*t*5.45;y=cy+sin(a)*t*5.45
 f=(1-sin(a+.57))/2
 edge=t**12
 if t<=1:
  col=mix('07142e','227cc3',edge*f**2+.09*t)
  col=mix(col,'b9fcff',t**110*(.06+.94*f))
 else:col=mix(space(x,y),'56d9ff',.68*exp(-13*(t-1))*f)
 return (x,y),col
steps=[.001,.4,.65,.8,.86,.92,.95,.97,.98,.99,.995,1,1.001,1.02,1.05,1.1,1.2,1.4,1.56]
for i in range(280):
 for t,k in zip(steps,steps[1:]):
  p,c=zip(point(i,t),point(i+1,t),point(i+1,k),point(i,k))
  poly(p,.2,list(c))
mesh('Atmosphere')
for j in range(210):
 t=r(8.7,11.8)
 if 9.55<t<10.15:continue
 a=r(2.94,3.8);end=r(5.3,6.45);n=65
 def path(angle):
  x=cos(angle)*t;y=sin(angle)*t*.19
  return cx+x*.93-y*.367,cy+x*.367+y*.93
 color=mix('124079','83caff',r(.04,.8)**3)
 for i in range(n):
  line(path(a+(end-a)*i/n),path(a+(end-a)*(i+1)/n),r(.005,.02),.3+j*.0001,color)
mesh("Orbital dust")
for j in range(4):
 z=.4+j*.1
 prev=(-17,-10)
 points=[]
 for i in range(121):
  x=-18+i*.3
  y=-2.05-j*1.14+abs(x-5)*.24+sin(x*1.4+j)*.31+sin(x*.7+j)*.5+r(-.26,.24)
  points.append((x,y))
 dark=['244f96','102f60','081b39','040c1f'][j]
 light=['89deff','3d92dd','1c518f','113362'][j]
 for a,d in zip(points,points[1:]):
  p=(d[0]*.85,-10)
  c=mix(dark,light,r(.12,.96) if (a[1]-d[1])*(5-a[0])>0 else r(.02,.21))
  poly([a,d,p],z,[c,c,dark])
  poly([prev,a,p],z,[dark,mix(c,dark,.72),dark])
  line(a,d,.018,z+.01,light)
  prev=p
mesh("Glacial peaks")
b.ops.object.camera_add(location=(0,0,10))
scene.camera=b.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=32
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.use_denoising=False
scene.view_settings.view_transform='Standard'
scene.render.resolution_x=2304
scene.render.resolution_y=1296
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG'
scene.render.image_settings.quality=95
scene.render.filepath=os.path.abspath('src/orbit.jpg')
b.ops.render.render(write_still=True)
