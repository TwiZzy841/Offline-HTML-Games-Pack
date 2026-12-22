# These are original, standalone display models. All units relative to studio camera.
def table(name,colors,**kwargs):
    group(0,rot=(0,0,0))
    studio(name,colors,**kwargs)

def ballgame():
    reset()
    leather=mat('Pebbled leather','d0682a',.01,.57)
    t=leather.node_tree
    tex=t.nodes.new('ShaderNodeTexVoronoi');tex.inputs['Scale'].default_value=154
    bump=t.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.5;bump.inputs['Distance'].default_value=.009
    t.links.new(tex.outputs['Distance'],bump.inputs['Height']);t.links.new(bump.outputs['Normal'],t.nodes.get('Principled BSDF').inputs['Normal'])
    ball((0,0,1.3),(1.3,)*3,leather,steps=96)
    tor((0,0,1.3),1.292,.026,rubber,None,96)
    tor((0,0,1.3),1.292,.026,rubber,Y,96)
    for s in [-1,1]:
        pts=[]
        for i in range(96):
            a=TAU*i/96
            z=s*(.38+.72*sin(a)**2)
            rr=sqrt(1.293**2-z*z)
            pts.append((rr*sin(a),rr*cos(a),1.3+z))
        line(pts,.026,rubber,True)
    group(0,(0,0,1.3),(.11,.42,.55),move=(0,0,.2))
    studio('court','974529',angle=13,elev=12,field=7.6,height=1.5,off=.18,up=.058)

def deck():
    reset()
    sand=mat('Beech','d79757',0,.38)
    base=mat('Deck enamel','1a767c',.18,.27,.25)
    wheel=mat('Urethane','ffb837',.12,.28)
    def row(z,depth):
        w=.62 if abs(z)<1.725 else max(.003,sqrt(max(0,.62**2-(abs(z)-1.725)**2)))
        def p(x):return (x,depth-.16*(max(abs(z)-1.44,0)**1.4)+.036*x*x,z)
        return [p(w*j/8) for j in range(-8,9)]
    # Display underside toward camera. Kicktails turn away from the floor.
    for depth,m in [(0,base),(.025,sand),(.047,black),(.063,sand),(.08,carbon)]:
        rows=[row(-2.345+4.69*i/90,depth) for i in range(91)]
        surface(rows,m)
        line([p[0] for p in rows]+[p[-1] for p in rows[::-1]],.015,m,True)
    for s in [-1,1]:
        z=1.36*s
        cube((0,-.045,z),(.32,.08,.42),carbon,.03)
        cube((0,-.082,z),(.275,.06,.36),steel,.026)
        rod((0,-.12,z-s*.11),(0,-.265,z+s*.05),.074,chrome)
        rod((0,-.12,z+s*.12),(0,-.263,z+s*.035),.07,steel)
        cyl((0,-.267,z+s*.05),.07,.955,steel,.025,Y)
        for t in [-1,1]:
            x=t*.51
            for k in [-1,1]:cyl((t*.096,-.116,z+k*.135),.021,.03,chrome,.005,X,8)
            cyl((x,-.266,z+s*.05),.189,.213,wheel,.05,Y)
            cyl((t*.621,-.266,z+s*.05),.105,.016,ivory,.005,Y)
            cyl((t*.637,-.266,z+s*.05),.066,.018,black,.003,Y)
            cyl((t*.65,-.266,z+s*.05),.038,.033,chrome,.005,Y,6)
    for i in range(6):
        x=-.44+i*.173
        line([(x,-.01,-.87+i*.09),(x,-.01,-.44+i*.09),(x-.136,-.01,-.04+i*.09)],.036,wheel)
    cyl((.032,-.01,.509),.35,.014,ivory,.002,X)
    for k in range(3):cube((0,-.025,.35+k*.09),(.8,.014,.028),base,.003)
    group(0,rot=(.16,.83,.14),move=(0,0,2.13))
    studio('deck','347983',angle=29,elev=11,field=10.4,height=2.1,up=.057)

def island():
    reset()
    land=[mat('Loam'+str(i),c,0,.64) for i,c in enumerate(['624030','855139','a57349','865e3e','be8a56'])]
    greens=[mat('Moss'+str(i),c,.04,.48) for i,c in enumerate(['4b9d44','97cb3e','6eb52f','367139','a8d457'])]
    rock=[mat('Stone'+str(i),c) for i,c in enumerate(['879592','6f7776','48585b'])]
    def pixel(x,y,z,m,w=.395):cube((x*.4,y*.4,z*.4+.2),(w,)*3,m,.011)
    for x in range(-4,5):
        for y in range(-4,5):
            if x*x+y*y>18:continue
            bottom=int(max(abs(x),abs(y))*.51+random.random()*.7)
            h=2+int(y>0)+int(y>2 and x>=0)
            for z in range(bottom,h+1):
                pixel(x,y,z, random.choice(greens[:3]) if z==h else random.choice(land) if z==h-1 else random.choice(rock))
    for j in range(4,8):pixel(-1,1,j,land[1])
    for x in range(-3,2):
        for y in range(-1,4):
            for z in range(7,11):
                if (x+1)**2+(y-1)**2+(z-8.3)**2*1.35 < 6.7:
                    pixel(x,y,z,random.choice(greens))
    for x,y,z in [(3,-2,3),(2,0,3),(-2,-2,3),(1,-3,3),(3,2,4)]:
        cube((x*.4,y*.4,z*.4+.12),(.068,.068,.25),greens[3])
        cube((x*.4,y*.4,z*.4+.3),(.152,)*3,random.choice([red,ivory,orange]))
    for x,y,z in [(2.6,.5,2.8),(-2.44,-.4,1.22),(1.96,-1.34,.64)]:
        cube((x,y,z),(.315,)*3,greens[1],.012)
    studio('island','50887b',angle=37,elev=21,field=12.4,height=2.16,up=.057)

def puzzle():
    reset()
    mats=[ivory,blue,orange,mat("Lemon","ffd752"),mat("Turquoise","21c997"),red]
    for layer in [-1,0,1]:
        start=len(scene.objects)
        for x in range(-1,2):
            for y in range(-1,2):
                z=layer
                cube((x,y,z),(.989,)*3,black,.092)
                for s in [-1,1]:
                    if x==s:cube((s*1.502,y,z),(.046,.863,.863),mats[(s+1+int(y>0))%6],.022)
                    if y==s:cube((x,s*1.502,z),(.863,.046,.863),mats[(4+s+int(x*z==1))%6],.022)
                    if z==s:cube((x,y,s*1.502),(.863,.863,.046),mats[(s+2+int(x+y==0))%6],.022)
        group(start,rot=(0,0,.46*layer))
    group(0,rot=(.15,.34,.06),move=(0,0,2.53))
    studio('cube','575d87',angle=36,elev=21,field=11.9,height=2.53)

def headphones():
    reset()
    shell=mat("Champagne","d5c9b8",.73,.24)
    foam=mat("Cushions","30292c",.06,.7)
    a=[i*pi/58 for i in range(59)]
    for radius,t,m in [(1.55,.105,shell),(1.437,.082,foam)]:
        line([(radius*cos(t0),0,1.68+radius*sin(t0)) for t0 in a],t,m)
    for s in [-1,1]:
        for y in [-.132,.132]:
            rod((1.55*s,y,1.69),(1.55*s,y,1.05),.044,chrome)
        start=len(scene.objects)
        for x,r,d,m in [(1.28,.868,.38,shell),(1.06,.82,.16,black),(1.5,.74,.079,carbon),(1.55,.71,.065,shell),(.861,.75,.32,foam)]:
            cyl((x*s,0,1),r,d,m,min(.135,d*.4),Y,64)
        tor((1.586*s,0,1),.603,.013,chrome,Y)
        tor((.698*s,0,1),.557,.161,foam,Y)
        tor((1.06*s,0,1),.825,.014,chrome,Y)
        for a in range(8):
            cyl((1.591*s,.34*cos(.12*a+4.26),1+.34*sin(.12*a+4.26)),.014,.016,black,.002,Y,12)
        for y in [-.21,0,.21]:
            rod((1.59*s,y*.58,1-.197+abs(y)*.49),(1.59*s,y*.58,1+.197-abs(y)*.49),.029,carbon)
        group(start,(s*1.26,0,1),(.1,.2*s,.46*s))
    group(0,(0,0,1.7),(.17,.18,-.21),move=(0,0,.36))
    studio('audio','937664',angle=46,elev=14,field=10,height=2.05)

def pad():
    reset()
    # Split shell twin grip controller
    cube((0,0,.72),(3.68,1.55,.69),carbon,.327)
    cube((0,0,1.035),(3.47,1.45,.26),black,.13)
    for s in [-1,1]:
        x=s*1.487
        ball((x,-.367,.74),(.622,1.278,.51),ivory,(.173,0,.302*s))
        cyl((s*1.23,.145,1.036),.667,.38,ivory,.139)
        cube((s*1.23,.752,.82),(.847,.245,.47),black,.109)
        cyl((s*.668,-.564,1.163),.385,.127,carbon,.049)
        tor((s*.668,-.564,1.216),.32,.019,steel)
        cyl((s*.668,-.564,1.32),.157,.23,black)
        cyl((s*.668,-.564,1.461),.26,.146,rubber,.049)
        tor((s*.668,-.564,1.527),.217,.022,carbon)
        cube((s*.726,.424,1.201),(.095,.234,.064),steel,.027)
    cube((0,.236,1.168),(1.18,.844,.129),carbon,.063)
    cube((0,.236,1.227),(1.115,.788,.053),glass,.024)
    cyl((0,-.539,1.186),.129,.085,chrome,.021)
    for k in range(4):
        t=k*pi/2
        cube((-1.26+.236*cos(t),.133+.236*sin(t),1.256),(.32,.211,.116),carbon,.041,(0,0,t))
        x,y=1.266+.338*cos(t),.142+.338*sin(t)
        cyl((x,y,1.261),.151,.13,glass,.032)
        cyl((x,y,1.329),.054,.008,[red,blue,orange,ivory][k],.002)
    for k in range(-3,4):
        cyl((k*.066,-.298,1.18),.019,.043,black,.001,n=12)
    group(0,(0,0,.73),(rad(45),-.32,.17),move=(0,0,1.27))
    studio("pad","637b9a",angle=19,elev=20,field=9.55,height=1.84)


def headset():
    reset()
    enamel=mat('Papaya','ff5614',.36,.27,.68)
    tint=mat('Polarised','152338',.82,.12,.65)
    shell=[(0,.92,1.08,-.09),(.07,1.06,1.17,-.09),(.32,1.145,1.343,-.18),(.66,1.22,1.387,-.15),(.9,1.28,1.38,-.068),(1.4,1.32,1.427,-.024),(1.85,1.236,1.356,.026),(2.17,1.095,1.169,.059),(2.45,.835,.871,.08),(2.632,.497,.509,.086),(2.72,.05,.058,.086)]
    def at(t,z,d=0):
        w,l,offset=[blend(z,[(row[0],row[i]) for row in shell]) for i in [1,2,3]]
        return ((w+d)*sin(t),offset-(l+d)*cos(t),z)
    def ring(z,d=0):return [at(TAU*i/80,z,d) for i in range(80)]
    surface([ring(z) for z,*_ in shell],enamel,closed=True)
    for z in [.074,.112]:line(ring(z,.012),.025,rubber,True)
    line(ring(.34,.014),.018,ivory,True)
    for z in [.41,.46,.51]:line([at(t*.02,z,.014) for t in range(-27,-11)],.014,carbon)
    def visor(t,h):
        u=(abs(t)/1.55)**2
        a=.874+.477*u;b=2.057-.559*u
        return at(t,a+(b-a)*h,.072+.068*(1-u)*sin(h*pi))
    rows=[[visor(1.55*i/40,j/16) for i in range(-40,41)] for j in range(17)]
    surface(rows,tint)
    for row in rows[0],rows[-1]:
        line(row,.04,rubber)
    for h in [.86,.91]:line([visor(i*.036,h) for i in range(-38,39)],.009,steel)
    for s in [-1,1]:
        for dx,r,m in [(1.317,.291,rubber),(1.359,.226,carbon),(1.396,.123,steel),(1.433,.072,black)]:
            cyl((dx*s,-.165,1.421),r,.059,m,.012,Y,48)
        for k in range(3):line([at(s*(1.64+i*.017),.735+i*.014+k*.096,.018) for i in range(45)],.024,ivory)
    for i in range(-2,3):
        cube((i*.092,-1.551+.012*abs(i),.554),(.048,.046,.202),black,.015,(.02,.08*i,i*.08))
    group(0,(0,0,1.31),(.05,-.16,-.32),move=(0,0,.255))
    studio('helmet','a85c3e',angle=26,elev=9,field=7.65,height=1.54)

def film():
    reset()
    plum=mat("Plum","562c3d",.34,.33)
    cube((0,0,1.321),(3.41,1.04,2.38),carbon,.174)
    cube((0,-.415,1.29),(3.169,.319,1.844),rubber,.084)
    cube((0,-.02,2.364),(3.388,1.058,.291),steel,.081)
    for i in [-1,1]:
        cube((i*1.651,-.395,1.301),(.119,.471,1.709),plum,.046)
        cyl((i*1.2,0,2.604),.336,.193,black,.023)
        for j in range(26):
            a=TAU*j/26
            cyl((i*1.2+.33*cos(a),.33*sin(a),2.612),.015,.113,steel,.002,n=8)
        cyl((i*1.2,0,2.71),.243,.046,steel)
    cube((0,0,2.58),(1.161,1.039,.739),black,.148)
    cube((0,-.51,2.672),(.86,.119,.351),steel,.045)
    cube((0,-.58,2.672),(.763,.046,.244),glass,.021)
    for y,r,d,m in [(-.573,1.018,.195,black),(-.705,.92,.123,steel),(-.85,.89,.248,rubber),(-.992,.89,.057,red),(-1.21,.912,.392,carbon),(-1.44,.899,.079,black),(-1.476,.72,.041,steel),(-1.503,.69,.038,black)]:
        cyl((0,y,1.289),r,d,m,.015,X,64)
    for i in range(60):
        a=TAU*i/60
        rod((.907*cos(a),-1.065,1.289+.907*sin(a)),(.907*cos(a),-1.368,1.289+.907*sin(a)),.017,rubber,8)
    for radius in [.64,.565,.518]:tor((0,-1.53,1.289),radius,.018,carbon,X)
    ball((0,-1.518,1.289),(.491,.146,.491),glass)
    cyl((-1.29,-.579,1.906),.104,.063,red,.01,X)
    cube((1.215,-.596,1.916),(.524,.046,.19),ivory,.027)
    group(0,(0,0,1.3),(-.11,-.16,0),move=(0,0,.246))
    studio('camera','604152',angle=26,elev=16,field=9.19,height=1.56)

def joystick():
    reset()
    cube((0,0,.255),(3.69,2.37,.499),carbon,.189)
    cube((0,0,.543),(3.683,2.378,.354),ivory,.138)
    cube((0,0,.674),(3.508,2.196,.107),black,.045)
    for s in [-1,1]:
        for t in [-1,1]:
            cyl((1.594*s,.905*t,.735),.068,.021,chrome)
            cube((1.594*s,.905*t,.747),(.083,.012,.005),carbon,.002)
    for z,r,m in [(.731,.572,steel),(.754,.514,black),(.781,.353,carbon),(.834,.24,rubber)]:
        cyl((-.831,-.057,z),r,.071,m,.022)
    rod((-.831,-.057,.836),(-1.18,.075,1.956),.119,chrome)
    ball((-1.18,.075,1.956),(.483,)*3,red,steps=48)
    for i in range(3):
        for j in range(2):
            x=.205+i*.493;y=-.405+j*.596+i*.179
            cyl((x,y,.747),.243,.07,steel,.019)
            cyl((x,y,.831),.204,.133,[blue,orange,red][i] if j else ivory,.049)
    group(0,(0,0,.94),(.435,-.13,-.04),move=(0,0,.411))
    studio('stick','52678a',angle=22,elev=16,field=9.06,height=1.474)

def fortress():
    reset()
    cream=mat("Sandstone","d3ae83",.1,.46)
    accent=mat("Roof","255277",.48,.21)
    cyl((0,0,.159),1.914,.318,carbon,.065,n=8)
    cyl((0,0,.319),1.879,.14,gold,.041,n=8)
    cyl((0,0,.49),1.819,.243,cream,.055,n=8)
    for x,y,z,r in [(0,.25,2.839,.593)]+[(s*.947,t*.878,1.812,.413) for s in [-1,1] for t in [-1,1]]:
        cyl((x,y,z/2+.24),r,z-.421,cream,.032,n=12)
        for a,bx in [(.68,1.057),(z-.06,1.09),(z-.17,1.068)]:cyl((x,y,a),r*bx,.093,gold,.014,n=12)
        for k in range(6):
            a=TAU*k/6
            cube((x+r*.976*sin(a),y-r*.976*cos(a),z-.48),(.148,.041,.33),black,.013,(0,0,a))
        op.mesh.primitive_cone_add(vertices=12,radius1=r*1.273,radius2=.035,depth=r*1.85,location=(x,y,z+r*.905))
        finish(C.object,accent,.014)
        ball((x,y,z+r*1.84),(.081,)*3,gold)
    for i in range(4):
        k=len(scene.objects)
        cube((0,-.921,1.006),(1.997,.252,.876),cream,.032)
        for j in range(5):cube((j*.288-.576,-.921,1.513),(.173,.252,.241),cream,.013)
        group(k,rot=(0,0,i*pi/2))
    cube((0,-1.057,.919),(.582,.051,.63),carbon,.024)
    cyl((0,-1.057,1.205),.293,.055,carbon,.014,X)
    rod((0,.25,3.98),(0,.25,4.693),.026,gold)
    plate([(0,.25,4.64),(.797,.25,4.45),(0,.25,4.243)],(0,.061,0),red)
    studio('castle','627481',angle=22,elev=18,field=13.7,height=2.18,up=.043)

def die():
    reset()
    for pos,col,spot,rot in [((-.735,-.526,1.33),ivory,black,(.26,-.32,.19)),((.857,.736,1.806),red,ivory,(.49,.12,-.337))]:
        k=len(scene.objects)
        cube((0,0,0),(1.798,)*3,col,.221)
        for i,count in enumerate([1,3,6,4,5,2]):
            nodes=[]
            if count%2:nodes.append((0,0))
            if count>1:nodes.extend([(-1,1),(1,-1)])
            if count>3:nodes.extend([(-1,-1),(1,1)])
            if count==6:nodes.extend([(-1,0),(1,0)])
            q=len(scene.objects)
            for x,y in nodes:cyl((.431*x,-.9,.431*y),.142,.022,spot,.01,X,20)
            group(q,rot=[(0,0,0),(0,0,pi/2),(-pi/2,0,0),(0,0,-pi/2),(pi/2,0,0),(0,0,pi)][i])
        group(k,rot=rot,move=pos)
    studio('dice','804653',angle=18,elev=22,field=9.31,height=1.57)

def compass():
    reset()
    face=mat("Enamel","164650",.49,.28)
    for z,r,d,m in [(0,1.64,.42,gold),(.213,1.511,.086,carbon),(.26,1.427,.061,face)]:
        cyl((0,0,z),r,d,m,.03,n=80)
    for r,m in [(1.543,gold),(1.406,steel),(1.129,gold)]:tor((0,0,.316),r,.026,m)
    for i in range(60):
        t=i*TAU/60
        cube((1.268*sin(t),-1.268*cos(t),.322),(.026,.183 if i%5==0 else .094,.025),ivory,.003,(0,0,t))
    for k in range(8):
        t=k*pi/4
        for sign,m in [(-1,gold),(1,ivory)]:
            top=1.078 if k%2==0 else .703
            plate([(0,0,.351),(top*sin(t),-top*cos(t),.351),(.26*sin(t+sign*.395),-.26*cos(t+sign*.395),.351)],(0,0,.026),m)
    for s in [-1,1]:
        plate([(-.163,-.09,.418),(.163,.09,.418),(-s*.537,s*1.077,.418)],(0,0,.055),red if s==1 else chrome)
    cyl((0,0,.487),.18,.187,gold,.042)
    cyl((0,1.689,0),.202,.27,carbon,.035,X)
    tor((0,2.1,0),.32,.063,gold)
    group(0,rot=(1.03,-.103,-.261),move=(0,0,1.63))
    studio("north","2e615d",angle=19,elev=16,field=9.44,height=1.91)


def wings():
    reset()
    sky=mat('Ocean','3685a6',.4,.22,.35)
    cabin=mat('Canopy','182534',.61,.12,.6)
    # Pylon racer with a radial cowling, low wings and rounded tips.
    rows=[]
    for y,r,h in [(-1.85,.41,0),(-1.78,.52,0),(-1.66,.56,0),(-1,.58,0),(0,.5,0),(1.6,.24,.13),(2.6,.12,.19),(2.83,.04,.18)]:
        rows.append([(r*cos(i*pi/20),y,h-r*sin(i*pi/20)) for i in range(40)])
    surface(rows,sky,closed=True)
    ball((0,-.02,.37),(.38,.85,.53),cabin)
    for y in [-.46,.14]:
        scale=sqrt(1-((y+.02)/.85)**2)
        line([(.38*scale*cos(i*pi/30),y,.37+.53*scale*sin(i*pi/30)) for i in range(31)],.02,steel)
    for s in (-1,1):
        for span,f,z,y,m in [(3.14,1,0,-.48,ivory),(1.12,.52,.21,2.1,sky)]:
            rows=[]
            for x,ch in [(0,1),(.48,.88),(.85,.70),(.95,.60),(.985,.4),(1,.05)]:
                rows.append([(s*x*span,y+x*.34+cos(a*pi/16)*f*ch*.78,z+span*.033*x+s*sin(a*pi/16)*.132*ch*f) for a in range(32)])
            surface(rows,m,closed=True)
        for t in (2.24,2.44):
            line([(s*t,-.48+t*.108+cos(a*pi/16)*.596,.033*t+sin(a*pi/16)*.101) for a in range(32)],.039,orange,True)
        ball((3.11*s,-.14,.11),(.07,.18,.07),red if s<0 else lamp)
    plate([(-.055,y,z) for y,z in [(1.48,.21),(2.3,1.1),(2.66,1.12),(2.79,.16)]],(.11,0,0),orange,.05)
    for y,r,d,m in [(-1.8,.56,.27,orange),(-1.951,.48,.06,carbon),(-1.994,.37,.09,black),(-2.16,.124,.43,steel)]:
        cyl((0,y,0),r,d,m,.026,X,64)
    for j in range(3):
        start=len(scene.objects)
        ball((0,-2.16,.72),(.158,.045,.71),carbon,(0,0,.36))
        ball((0,-2.16,1.352),(.081,.037,.13),orange,(0,0,.36))
        group(start,rot=(0,j*TAU/3+.5,0))
    ball((0,-2.22,0),(.275,.35,.275),chrome)
    group(0,rot=(-.17,-.38,-.1),move=(0,0,2.05))
    studio('aero','47819b',angle=36,elev=16,field=11.2,height=2.21)

def medal():
    reset()
    bronze=mat("Polished copper","ce6b29",.84,.32)
    honey=mat("Gilt","f8bd5b",.73,.26)
    for x,y,z,n,rot in [(-1.15,.42,0,6,0),(.25,.87,0,9,0),(-.21,-.78,0,2,0),(.77,-.32,1.83,1,1.38)]:
        start=len(scene.objects)
        for i in range(n):
            pos=(0,0,.097+.196*i)
            cyl(pos,.815,.19,honey,.026,n=64)
            for s in (-1,1):tor((0,0,pos[2]+s*.061),.81,.015,gold)
            if i==n-1:
                for s in (-1,1):
                    face=pos[2]+s*.096
                    cyl((0,0,face),.675,.021,bronze,.01,n=64)
                    tor((0,0,face),.695,.022,gold)
                    plate([(.54*(1 if i%2==0 else .52)*sin(i*pi/5),.54*(1 if i%2==0 else .52)*cos(i*pi/5),face) for i in range(10)],(0,0,s*.081),honey,.025)
        group(start,rot=(rot,-rot*.4,rot*.24),move=(x,y,z),scale=1.48 if rot else 1)
    studio('coins','93634a',angle=12,elev=18,field=9.36,height=1.46,up=.021)

def aim():
    reset()
    aqua=mat('Seafoam','1ebaa4',.43,.2,.3)
    for i,(r,a,m) in enumerate([(1.9,-.24,ivory),(1.56,.53,steel),(1.29,1.14,aqua)]):
        start=len(scene.objects)
        tor((0,0,0),r,.114,m,X,96,16)
        tor((0,-.102,0),r,.018,chrome,X,96)
        for j in range(0,12,3):
            t=j*pi/6
            ball((r*cos(t),0,r*sin(t)),(.15,.15,.15),gold)
        group(start,rot=(.24,a*.9,a))
    ball((0,0,0),(.95,.95,.95),aqua,steps=64)
    for a in [-.3,-.08,.14]:tor((0,0,a),sqrt(.95**2-a*a),.03,ivory)
    group(0,rot=(-.25,.67,-.23),move=(0,0,2.28))
    studio('orbit','276b6a',angle=14,elev=19,field=10.4,height=2.4)


def guard():
    reset()
    enamel=mat('Royal blue','193a67',.52,.23,.5)
    pts=[(0,1.92),(-1.41,1.43),(-1.38,.13),(-1.17,-.59),(-.72,-1.31),(0,-1.87),(.72,-1.31),(1.17,-.59),(1.38,.13),(1.41,1.43)]
    for fac,y,m in [(1,.11,gold),(.93,-.016,enamel),(.83,-.105,gold),(.81,-.15,enamel)]:
        plate([(x*fac,y,z*fac) for x,z in pts],(0,-.116,0),m,.04)
    for x,z in pts:
        ball((x*.951,-.041,z*.957),(.05,.06,.05),chrome)
    for s in (-1,1):
        for i in range(3):
            plate([(s*x,-.283,z-i*.25) for x,z in [(.18,.37),(1.02-i*.14,.83-i*.05),(.91-i*.14,.58-i*.05),(.18,.115)]],(0,-.088,0),gold,.02)
        rod((s*.44,.2,-.54),(s*.44,.2,.54),.12,carbon)
    plate([(x,-.31,z) for x,z in [(0,1.32),(-.24,.39),(0,-1.21),(.24,.39)]],(0,-.12,0),ivory,.043)
    ball((0,-.45,.29),(.216,.084,.216),gold)
    ball((0,-.503,.29),(.157,.071,.157),red)
    group(0,rot=(-.22,.21,.03),move=(0,0,2.13))
    studio('crest','384867',angle=26,elev=13,field=9.19,height=2.19)

def cafe():
    reset()
    mint=mat("Pistachio","71c4a9",.08,.38)
    nut=mat("Walnut","763f2a",.09,.45)
    cream=mat("Butter","ffd988",.03,.41)
    window=mat('Light','ffd4a2',0,.34,0,.7)
    cube((0,0,.15),(4.34,3.8,.31),ivory,.15)
    cube((0,.24,1.71),(3.62,2.58,2.81),mint,.09)
    cube((0,.24,3.13),(3.82,2.78,.26),nut,.06)
    cube((0,.24,3.282),(3.88,2.84,.155),cream,.042)
    for s in (-1,1):
        for y in [-.48,.29,1.06]:
            cube((s*1.82,y,1.68),(.07,.641,1.62),nut,.036)
            cube((s*1.866,y,1.68),(.05,.55,1.53),window,.03)
            cube((s*1.912,y,2.06),(.04,.63,.057),nut)
    cube((-.63,-1.07,1.64),(2.12,.09,1.45),nut,.025)
    cube((-.63,-1.14,1.64),(2,.09,1.33),window,.025)
    for i in [-1,0,1]:cube((-.63+i*.55,-1.198,1.64),(.049,.04,1.4),nut)
    cube((-.63,-1.3,.96),(2.31,.61,.126),cream,.032)
    cube((1.1,-1.086,1.343),(1.06,.08,2.1),nut,.031)
    cube((1.1,-1.149,1.631),(.84,.08,1.27),window,.022)
    ball((.77,-1.228,.827),(.074,.074,.074),gold)
    for i in range(-5,6):
        m=red if i%2==0 else ivory
        cube((i*.34,-1.442,2.668),(.34,.95,.158),m,.026,(.4,0,0))
        cube((i*.34,-1.858,2.38),(.34,.117,.26),m,.03)
        cyl((i*.34,-1.858,2.26),.17,.117,m,.011,X)
    cyl((0,0,3.74),.5,.76,ivory,.076)
    tor((.5,0,3.82),.24,.072,ivory,X)
    cyl((0,0,4.116),.442,.019,nut,.012)
    tor((0,0,4.11),.47,.038,ivory)
    studio('shop','a36a59',angle=24,elev=15,field=12.1,height=2.05,up=.035)

def rally():
    reset()
    wood=mat("Birch","ffba74",.12,.43)
    for sx in (-1,1):
        k=len(scene.objects)
        for y,r,t,m in [(0,1.05,.132,wood),(-.087,1.038,.052,red),(.087,1.038,.052,black)]:
            cyl((0,y,.628),r,t,m,.024,X,72)
        cube((0,0,-.91),(.36,.245,1.48),wood,.092)
        for s in (-1,1):
            cube((0,s*.14,-.94),(.31,.09,1.361),carbon,.033)
            cube((0,s*.19,-.94),(.068,.017,1.32),gold,.008)
        group(k,rot=(-.36,sx*.62,.32+int(sx>0)*pi),move=(sx*.732,sx*.4,2.03))
    ball((1.14,-1.1,.42),(.35,.35,.35),orange)
    studio('spin','305477',angle=17,elev=11,field=10.14,height=1.72,up=.036)

def sling():
    reset()
    wood=mat("Cedar","ba6e35",.06,.41,.19)
    for s in (-1,1):
        line([(0,0,-.35),(s*.48,0,.17),(s*.88,0,.67),(s*.95,0,1.39)],.19,wood,soft=True)
        for i in range(6):tor((s*.95,0,1.29-i*.075),.198,.046,red)
        ball((s*.95,0,1.36),(.193,.193,.193),wood)
        for i in (-1,1):
            line([(s*.95,.18,1.1+i*.074),(s*.24,.74,.48+i*.13)],.044,black)
    ball((0,.61,.55),(.41,.41,.41),red)
    ball((0,.84,.48),(.34,.18,.27),carbon)
    cyl((0,0,-.93),.28,1.66,wood,.109)
    for i in range(14):tor((0,0,-.6-i*.07),.275,.042,carbon)
    for z in (-1.6,-.49):cyl((0,0,z),.294,.096,gold,.021)
    group(0,rot=(-.21,-.51,0),move=(0,0,2.08))
    studio('sling','468c93',angle=35,elev=13,field=9.5,height=1.99,up=.044)

