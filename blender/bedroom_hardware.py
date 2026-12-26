"""Model the 1996 bedroom's A/V gear. All authored dimensions in metres.
Run from project root with Blender in background. +Y is up, +Z faces the user
in the browser. Each device's root is centred on its foot print, at ground.
The glass itself is made from these same measurements at runtime.
"""
import bpy, math, os, json
from math import cos, sin, pi, sqrt, radians
from mathutils import Vector
from pathlib import Path
from collections import defaultdict
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public'/'bedroom'
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
mats={}
for name,rough,metal in [('Wood',.41,0),('ABS',.37,.015),('Bakelite',.22,.038),('Rubber',.68,0),('Brass',.3,.63),('Aluminium',.28,.73),('Enamel',.24,.14),('Paper',.89,0),('Nylon',.53,0),('Plastic',.3,.04)]:
    m=bpy.data.materials.new(name);m.use_nodes=True
    tree=m.node_tree
    p=tree.nodes.get('Principled BSDF')
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    attr=tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Pigment'
    tree.links.new(attr.outputs['Color'],p.inputs['Base Color'])
    mats[name]=m

# Sweep rounded, optionally tapered contours. Build continuous moulding returns,
# seams and inset escutcheons in profile, including the curved CRT cowl.
black=0x232121
jet=0x141316
graphite=0x3a3836
steel=0xbab7aa
brass=0xc2a071
wine=0x742e29
ivory=0xe7dbc1
amber=0xe88332
red=0xac2a1c
keys=[0x31908c,0xb13743,0xe49824,0x3a5697]
def srgb(c):
    return tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in [((c>>i)&255)/255 for i in (16,8,0)])+(1,)
def outline(w,h,r,n=5):
    r=min(r,w*.4999,h*.4999)
    if r<.0000005: return [(w/2,h/2),(-w/2,h/2),(-w/2,-h/2),(w/2,-h/2)]
    return [((w/2-r)*sx+r*cos((j+i/n)*pi/2),(h/2-r)*sy+r*sin((j+i/n)*pi/2))
      for j,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for i in range(n+1)]
# Keep the glass, decals and plug ends registered to the same measured
# envelope as the mouldings, including the 15 inch tube's swivel foot.
display=False
def metre(x,y,z):
    if device!='Desktop': return x,y,z
    if not display: return x*1.091,y*.9722,z*1.023
    pedestal=min(1,max(0,(y-.179)/.029))
    return x*1.011,.1575+(y-.162)*1.012+.0268*pedestal,z*.9884
def rings(contours,c,mat,cap=True):
    verts,faces,colors=parts[mat]
    k=len(verts);m=len(contours[0]);col=srgb(c)
    for ring in contours:
        assert len(ring)==m
        for point in ring:
            x,y,z=metre(*point)
            verts.append((x,-z,y));colors.append(col)
    for j in range(len(contours)-1):
        a=k+j*m
        for i in range(m):
            b=(i+1)%m;faces.append((a+i,a+b,a+b+m,a+i+m))
    if cap:
        a=k+(len(contours)-1)*m
        faces.append(tuple(range(k+m-1,k-1,-1)));faces.append(tuple(range(a,a+m)))
def tube(cx,cy,profile,c,mat='ABS',cap=False,n=6,orient='Z'):
    def plane(d,u,v):
        if orient=='Y':return cx+u,d,cy-v
        if orient=='X':return d,cy+v,cx-u
        return cx+u,cy+v,d
    rings([[plane(d,u,v) for u,v in outline(w,h,r,n)] for d,w,h,r in profile],c,mat,cap)
def box(x,y,z,w,h,d,c,r=.0,mat='ABS',n=3,orient='Z',lip=None):
    if orient=='Y':x,y,z,w,h,d=x,z,y,w,d,h
    if orient=='X':x,y,z,w,h,d=z,y,x,d,h,w
    r=min(w*.45,h*.45,r)
    b=min(r*.81,d*.45) if lip is None else min(r*.91,d*.45,lip)
    prof=[(z-d/2,w,h,r),(z+d/2,w,h,r)]
    if b>.00007:
        prof=[(z-d/2+b-b*cos(t*pi/2),w-2*b*(1-sin(t*pi/2)),h-2*b*(1-sin(t*pi/2)),r-b*(1-sin(t*pi/2))) for t in [0,.4,1]]
        prof+=[(2*z-k,a,b1,r1) for k,a,b1,r1 in reversed(prof)]
    tube(x,y,prof,c,mat,True,n,orient)
def rod(a,b,r,c,mat='Aluminium',n=14,r2=None):
    axis=(Vector(b)-Vector(a)).normalized()
    tangent=axis.orthogonal().normalized()
    normal=axis.cross(tangent)
    vs=[tangent*cos(i*pi*2/n)+normal*sin(i*pi*2/n) for i in range(n)]
    rings([[Vector(center)+v*size for v in vs] for center,size in [(a,r),(b,r if r2==None else r2)]],c,mat)
def dial(x,y,z,r,d,c=steel,mat='Aluminium',n=32):
    # Lathed vertical dial with an actual rolled bezel lip.
    lip=min(d*.3,r*.09)
    stages=[(z,r*.95),(z+lip,r),(z+d-lip,r),(z+d,r-lip)]
    rings([[(x+cos(2*pi*i/n)*s,y+sin(2*pi*i/n)*s,t) for i in range(n)] for t,s in stages],c,mat)
def knob(x,y,z,r,thickness=.02,theta=1.24,c=graphite):
    dial(x,y,z,r*1.12,.003,jet,'Rubber')
    dial(x,y,z+.003,r,thickness,steel)
    dial(x,y,z+.003+thickness,r*.855,.002,c,'Bakelite')
    for i in range(19):
        t=pi*(.75-i/12)
        u,v=cos(t),sin(t)
        rod((x+1.15*r*u,y+1.15*r*v,z+.001),(x+1.28*r*u,y+1.28*r*v,z+.001),.00055,black,'ABS',5)
    rod((x+r*.22*cos(theta),y+r*.22*sin(theta),z+.005+thickness),(x+r*.81*cos(theta),y+r*.81*sin(theta),z+.005+thickness),r*.044,ivory,'ABS',6)
def feet(w,d,y=.008):
    for x in [-w/2,w/2]:
        for z in [-d/2,d/2]:
            rod((x,0,z),(x,.002+y,z),.021,black,'Rubber',12,.025)
def vents(x,y,z,n,L,step,dy=.003,c=black):
    for j in range(n):
        box(x,y+(j-(n-1)/2)*step,z,.0025,dy,L,c,0,'Rubber')
def screw(x,y,z,r=.002):
    dial(x,y,z,r,.0012,0x857869,'Aluminium',10)
    box(x,y,z+.0012,r*1.39,r*.22,.0004,black)
    box(x,y,z+.0012,r*.22,r*1.39,.0004,black)
devices={}
layout=[]
def start(name):
    global parts,device
    device=name;parts=defaultdict(lambda:([],[],[]))
    devices[name]={'labels':[]}
def label(kind,x,y,z,w,h,orient='Z'):
    if device=='Desktop':
        w*=1.011 if display else 1.091
        h*=1.012 if display else .9722
    devices[device]['labels'].append([kind,*metre(x,y,z),w,h,orient])
def port(name,x,y,z,style='flex',direction=-1,col=graphite):
    # A physical connector with strain relief. Coordinates in the generated
    # JSON are where the cable exits the flexible boot, in local metres.
    back=direction
    wide={'vga':.034,'iec':.025,'ps2':.013,'rca':.012,'multi':.021,'din':.016}.get(style,.011)
    high={'vga':.015,'iec':.017,'multi':.012}.get(style,wide)
    length={'vga':.041,'iec':.039,'ps2':.024,'rca':.027,'multi':.031,'din':.027}.get(style,.012)
    box(x,y,z+back*.0015,wide+.005,high+.004,.003,jet,.0015,'Rubber')
    if style in ['vga','iec','multi']:
        box(x,y,z+back*length*.45,wide,high,length*.79,col,.003,'Bakelite',4)
        if style=='vga':
            for s in [-1,1]:
                rod((x+s*.013,y,z+back*.009),(x+s*.013,y,z+back*.042),.0028,steel,'Aluminium',8)
                rod((x+s*.013,y,z+back*.031),(x+s*.013,y,z+back*.044),.0034,col,'ABS',10)
    else:
        rod((x,y,z),(x,y,z+back*.008),wide*.41,steel,'Aluminium',20)
        rod((x,y,z+back*.006),(x,y,z+back*length),wide*.5,col,'Rubber',22)
    for j in range(4):
        t=length*.48+j*.00197
        rod((x,y,z+back*t),(x,y,z+back*(t+.0007)),min(wide*.565,.007),col,'Rubber',14)
    reach=length+.015
    rod((x,y,z+back*(length*.739)),(x,y,z+back*reach),.0057,col,'Rubber',20,.00354)
    devices[device].setdefault('ports',{})[name]=[*metre(x,y,z+back*reach),back]
def ventsRear(x,y,z,count,w,step=.006,h=.0022):
    for j in range(count):
        box(x,y+(j-(count-1)/2)*step,z,w,h,.0008,0x3b3532,.0004,'Rubber')
def end():
    root=bpy.data.objects.new(device,None)
    root.empty_display_size=.025;scene.collection.objects.link(root)
    for name,(v,f,col) in parts.items():
        mesh=bpy.data.meshes.new(device+' • '+name)
        mesh.from_pydata(v,[],f);mesh.update()
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=radians(46))
        rgba=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        rgba.data.foreach_set('color',[e for c in col for e in c])
        mesh.color_attributes.active_color=rgba
        ob=bpy.data.objects.new(mesh.name,mesh)
        ob.data.materials.append(mats[name]);ob.parent=root;scene.collection.objects.link(ob)
    layout.append(root)
    print(device,sum(len(p[0]) for p in parts.values()),'vertices')
def crt(x,y,z,w,h,r,bulge,color=graphite,bezel=.026):
    # Surface is just inside the filleted return. Negative relief at the
    # edges hides the seam when the user looks at it from very oblique angles.
    B=bezel
    tube(x,y,[(z-B*1.22,w+2*B,h+2*B,r*.82),(z+.001,w+2*B,h+2*B,r*.82),
      (z+.003,w+1.82*B,h+1.82*B,r*.84),(z+.003,w+1.56*B,h+1.56*B,r*.85),
      (z+.001,w+B,h+B,r*.91),(z-B*.25,w+.01*B,h+.01*B,r),
      (z-B*.78,w-.04*B,h-.04*B,r),(z-B*1.35,w,h,r)],color,'Bakelite',False,10)
    devices[device]['glass']=[*metre(x,y,z-B*.34),(w+.003)*(1.011 if device=='Desktop' else 1),(h+.003)*(1.012 if device=='Desktop' else 1),r,bulge]
def tv():
    start('Stereo')
    feet(.621,.332,.012)
    # Integral injection-moulded load-bearing sole. The two rear feet are
    # underneath the sole instead of sitting free under the tapered tube.
    box(0,.029,-.012,.686,.032,.429,0x5c5145,.012,'Bakelite',5,'Y')
    box(0,.056,-.012,.663,.048,.418,0x726659,.016,'ABS',5,'Y')
    box(0,.102,-.149,.571,.111,.170,0x91836e,.031,'ABS',6)
    box(0,.024,.004,.681,.003,.394,0x34302c,.002,'Rubber')
    for s in [-1,1]:vents(s*.332,.057,-.139,3,.095,.008,.003,0x51483e)
    # Separate rear yoke enclosure, vented shell, seam and front casting.
    tube(0,.336,[(-.30,.47,.365,.063),(-.292,.51,.39,.070),(-.214,.56,.408,.066),
      (-.16,.71,.506,.072),(-.099,.867,.592,.042),(-.087,.877,.60,.042),(.154,.881,.615,.044)],0x91836e,cap=True,n=8)
    box(0,.336,.154,.878,.615,.009,graphite,.048,'Rubber',7)
    tube(0,.336,[(.156,.881,.618,.044),(.161,.89,.626,.046),(.248,.89,.626,.046),(.257,.887,.624,.044),(.267,.872,.613,.042)],0xc0b09a,cap=True,n=9)
    for s in [-1,1]:
        vents(.441*s,.378,.023,23,.200,.012,.006,0x4a4038)
        vents(.443*s,.132,.006,5,.152,.011,.004,0x4a4038)
        for y in [.057,.6]:
            for z in [-.056,.124]:rod((.438*s,y,z),(.442*s,y,z),.0037,black,'Rubber')
        x=.362*s
        box(x,.390,.27,.134,.458,.012,0x594c40,.009,'Rubber')
        box(x,.390,.275,.13,.454,.009,0xa7977e,.008)
        label('grille',x,.39,.2801,.123,.445)
        box(x,.102,.268,.127,.081,.011,0xb19d83,.009)
        for i in range(3):screw(x+(i-1)*.045,.068,.273)
    crt(0,.349,.308,.526,.423,.054,.033,0x433b38,.029)
    # Fine border mouldings to catch highlights along the tube edge.
    tube(0,.349,[(.266,.596,.496,.048),(.292,.596,.496,.049),(.306,.585,.482,.045),(.306,.566,.46,.046)],0xa29279,'ABS',False,10)
    for i in range(8):
        x=-.092+i*.0255
        box(x,.067,.269,.023,.013,.006,0x312d2c,.003)
        box(x,.067,.274,.02,.010,.005,0x71645c,.002)
    for x in [-.39,-.339]:knob(x,.111,.274,.014,.012,x*3)
    for x,c in zip([.337,.364,.391],[0xeba936,0xe0d8bf,0xc44b2f]):
        dial(x,.109,.274,.011,.004,graphite)
        dial(x,.109,.278,.008,.003,c,'ABS')
        dial(x,.109,.281,.004,.0008,jet,'Rubber',16)
    label('stereo',-.219,.067,.268,.129,.027)
    label('television',.212,.067,.268,.151,.027)
    box(.121,.067,.269,.0245,.012,.006,black,.002,'Rubber')
    for j in range(-15,16):box(j*.023,.6446,.005,.006,.002,.167,0x544d41,0,'Rubber')
    box(.003,.344,-.301,.262,.119,.003,0x463f37,.005)
    label('rating',.003,.344,-.303,.241,.106,'z')
    for k in range(5):ventsRear((k-2)*.071,.458,-.3002,8,.064,.0065,.0028)
    for k in [-1,1]:
        for i in range(6):
            box(k*(.168+i*.009),.347,-.3004,.004,.123,.001,0x484037,.0004,'Rubber')
        for y in [.233,.435]:
            rod((k*.221,y,-.298),(k*.221,y,-.303),.0046,black,'Rubber',12)
    box(-.106,.219,-.301,.176,.075,.006,0x594e43,.006,'Bakelite')
    for j,c in enumerate([0xe9b134,0xeadfcd,0xb8312a]):
        port('in'+str(j),-.151+j*.022,.222,-.304,'rca',-1,c)
        port('front'+str(j),.337+j*.027,.109,.281,'rca',1,c)
    rod((-.053,.221,-.304),(-.053,.221,-.325),.0059,steel)
    port('mains',.128,.207,-.30)
    end()
def portable():
    start('Portable')
    feet(.339,.192,.012)
    box(0,.183,-.058,.442,.342,.238,0xa6271d,.041,'Bakelite',7)
    box(0,.183,.046,.445,.345,.006,0x53211d,.041,'Rubber',6)
    box(0,.183,.094,.451,.347,.09,0xb12319,.044,'Bakelite',7,lip=.014)
    tube(-.039,.19,[(.123,.341,.308,.044),(.153,.341,.308,.046),(.167,.331,.296,.043),(.166,.305,.273,.045)],0xb69b7c,'Aluminium',False,9)
    crt(-.039,.19,.167,.290,.253,.052,.025,0x342a28,.016)
    for s in [-1,1]:vents(s*.2215,.17,-.054,20,.148,.0104,.004,0x522620)
    for y,t in [(.277,1.3),(.202,2.53)]:knob(.171,y,.140,.026,.021,t,0x4c3026)
    box(.171,.095,.141,.072,.109,.009,0x523934,.004,'Rubber')
    for j in range(20):box(.171,.05+j*.0049,.147,.067,.0019,.005,0xb59c82,0,'Aluminium')
    box(-.047,.027,.14,.073,.012,.003,0x362824,.001)
    label('portable',-.047,.027,.142,.071,.011)
    for s in [-1,1]:
        p=(.026*s,.371,-.06);tip=(s*.176,.641,-.101)
        rod((s*.026,.346,-.06),p,.018,graphite)
        rod(p,tip,.0039,steel,'Aluminium',14,.0023)
        rod(tip,(tip[0]+s*.005,.649,-.101),.0048,steel)
    for x in [-.103,.103]:
        box(x,.371,.058,.026,.035,.031,0x49322a,.006,'Bakelite')
    box(0,.389,.058,.229,.018,.032,0x4e3127,.006,'Bakelite')
    port('mains',.144,.094,-.177)
    ventsRear(0,.273,-.177,9,.253)
    end()
def recorder():
    start('RecordDeck')
    feet(.329,.209,.007)
    box(0,.062,.0,.435,.106,.307,0x292727,.006,'Enamel')
    box(0,.062,.154,.437,.111,.031,0x342e2b,.007,'ABS')
    box(0,.073,.169,.425,.071,.006,0x1d1c1d,.005,'Bakelite')
    box(-.067,.077,.172,.226,.041,.006,0x35302c,.002)
    box(-.067,.076,.175,.222,.034,.003,0x292427,.002)
    label('vhs',-.067,.076,.177,.180,.029)
    box(.133,.079,.173,.128,.033,.003,0x111417,.002,'Bakelite')
    label('time',.133,.079,.175,.092,.024)
    for i in range(7):
        x=-.110+i*.0255
        box(x,.025,.17,.023,.014,.006,0x625650,.002)
    for j in range(2):knob(.143+.041*j,.031,.170,.009,.007,.62*j)
    box(-.187,.027,.17,.032,.018,.006,0x47423e,.003)
    for j,c in enumerate([0x818d91,0xb32e27,0x697374]):dial(.071+j*.016,.027,.17,.005,.003,c,'Bakelite',16)
    for s in [-1,1]:
        vents(s*.218,.067,.012,6,.18,.007,.003)
        for j in range(14):box((.054+j*.009)*s,.115,0,.005,.0005,.161,jet)
    for i,c in enumerate([0xe9b134,0xeadfcd,0xb8312a]):
        port('out'+str(i),-.101+i*.021,.06,-.154,'rca',-1,c)
    port('mains',.16,.053,-.154)
    end()
def boom():
    start('Boombox')
    feet(.451,.108,.009)
    box(0,.134,0,.554,.246,.161,0x766e62,.016,'ABS')
    box(0,.132,.077,.555,.241,.027,0x383634,.011,'Rubber')
    box(0,.133,.091,.552,.237,.023,0xc1b9aa,.011,'Aluminium')
    box(0,.214,.103,.414,.043,.005,0x393231,.002,'ABS')
    box(0,.214,.106,.407,.038,.003,0x221f1b,.002,'Bakelite')
    label('frequency',0,.214,.108,.403,.037)
    for s in [-1,1]:
        x=.178*s
        dial(x,.108,.103,.086,.006,0x413934,'Rubber',48)
        dial(x,.108,.109,.082,.005,0xcaba9d,'Aluminium',48)
        dial(x,.108,.114,.078,.004,0x2b2927,'Rubber',48)
        label('speaker',x,.108,.119,.154,.154)
        knob(.238*s,.214,.103,.018,.018,s*1.6,0x766e64)
        for a in [-.077,.077]:
            for b in [-.075,.075]:screw(x+a,.108+b,.103)
        for j in range(10):box(.278*s,.143+j*.007,-.008,.002,.003,.09,0x3e3831)
        # transport buttons
        for j in range(5):
            xx=s*(.014+j*.021)
            box(xx,.266,.041,.019,.024,.037,red if j==4 and s<0 else black,.002,'Bakelite')
        box(.215*s,.267,-.026,.028,.033,.045,graphite,.005)
        box(.215*s,.301,-.026,.012,.081,.018,steel,.005,'Aluminium')
    box(0,.338,-.026,.443,.016,.022,steel,.003,'Aluminium')
    box(0,.338,-.026,.374,.024,.029,0x3b3730,.005,'Bakelite')
    rod((-.23,.266,-.058),(.25,.266,-.058),.0047,steel)
    box(0,.112,.103,.167,.137,.008,0x393431,.004)
    box(0,.112,.109,.161,.128,.008,0x9d9383,.004,'Aluminium')
    box(0,.123,.114,.146,.08,.005,0x362e28,.005,'Bakelite')
    label('cassette',0,.123,.117,.142,.076)
    label('boombox',0,.064,.114,.151,.027)
    for i in range(7):box(-.062+i*.021,.028,.105,.019,.011,.009,0x625850,.001)
    for s in [-1,1]:
        dial(s*.036,.122,.117,.013,.002,0xd6b986,'Bakelite',18)
        dial(s*.036,.122,.119,.007,.001,0x453527,'Bakelite',12)
        for j in range(6):
            a=pi*j/3
            dial(s*.036+.008*cos(a),.122+.008*sin(a),.12,.0018,.001,0xe6d7b5,'ABS',7)
    end()
def computer():
    global display
    display=False
    start('Desktop')
    feet(.293,.278,.0145)
    case=0xd7c9ac; trim=0xc4b699
    box(0,.089,0,.391,.146,.405,case,.007,'ABS')
    box(0,.088,.191,.394,.152,.048,trim,.009)
    box(0,.088,.209,.393,.148,.029,case,.008)
    box(-.02,.124,.224,.212,.048,.003,graphite,.002)
    box(-.020,.124,.226,.209,.046,.005,trim,.003)
    box(-.021,.129,.229,.198,.029,.002,case,.002)
    label('disc',-.021,.129,.2305,.162,.023)
    box(.053,.107,.229,.018,.006,.004,case,.001)
    box(-.096,.106,.229,.009,.002,.002,0x327653)
    box(-.049,.077,.224,.154,.034,.004,trim,.003)
    box(-.049,.078,.227,.137,.005,.002,0x372e23)
    box(.007,.066,.227,.017,.006,.003,case)
    knob(.135,.112,.224,.019,.006,2.25,0xd2c4aa)
    box(.137,.062,.224,.068,.022,.003,0x594f40,.002)
    label('turbo',.137,.062,.226,.059,.019)
    for i in range(20):box(-.163+i*.011,.036,.224,.003,.017,.001,0x786a57)
    for s in [-1,1]:vents(.196*s,.104,-.091,9,.163,.008,.003,0x706652)
    # Rear shield: power supply, serial mouse, keyboard, add-in VGA
    # board and sound card. The cables dock to the exported jack centres.
    box(0,.088,-.2025,.378,.13,.002,0x9c9684,.003,'Aluminium')
    for i in range(5):
        box(-.087,.041+i*.019,-.205,.151,.016,.004,0x827e72,.001,'Aluminium')
        for dx in [-.067,.067]:rod((-.087+dx,.041+i*.019,-.206),(-.087+dx,.041+i*.019,-.209),.0022,steel)
    port('vga',-.068,.079,-.207,'vga',-1,0x93866f)
    port('audio',-.118,.041,-.207,'flex',-1,0x363431)
    port('keyboard',-.029,.128,-.204,'din',-1,0xbfb398)
    port('mouse',.012,.058,-.204,'vga',-1,0xc4b795)
    port('mains',.151,.062,-.204,'iec')
    for k in range(12):
        x=.082+(k-5.5)*.0065
        h=math.sqrt(.041**2-(x-.082)**2)*2
        box(x,.093,-.204,.0036,h,.001,0x373633,.0005,'Rubber')
    # Swivel unit under a 368 x 373 x 384.5 mm enclosure.
    display=True
    rod((0,.162,0),(0,.177,0),.137,trim,'ABS',44,.138)
    rod((0,.177,0),(0,.192,0),.109,graphite,'Rubber',40,.108)
    rod((0,.185,0),(0,.212,0),.112,case,'ABS',44,.141)
    tube(0,.355,[(-.204,.184,.162,.037),(-.191,.213,.19,.04),(-.036,.348,.276,.032),(-.032,.352,.284,.032),(.117,.355,.285,.024)],trim,cap=True)
    box(0,.357,.121,.356,.288,.010,0x817967,.024)
    box(0,.355,.14,.364,.299,.042,case,.024)
    tube(0,.372,[(.155,.359,.262,.019),(.181,.355,.257,.019),(.185,.327,.239,.018),(.169,.282,.214,.017)],case,cap=False)
    crt(0,.372,.168,.271,.206,.017,.013,0x9d9178,.010)
    for i in range(5):box(.029+i*.021,.219,.163,.015,.008,.005,0xaa9d86,.002)
    box(.149,.224,.163,.021,.015,.009,trim,.004)
    dial(.123,.224,.161,.003,.002,0x74983d,'Bakelite',9)
    label('computer',-.109,.223,.162,.08,.019)
    for s in [-1,1]:
        vents(.1785*s,.411,.041,12,.107,.009,.004,0x776d5c)
        for j in range(14):box(s*(.017+j*.009),.498,.039,.004,.001,.096,0x736752)
    ventsRear(0,.371,-.2043,8,.143,.007,.0024)
    port('displayPower',.049,.314,-.204,'iec',-1,0x373532)
    port('video',-.061,.313,-.204,'flex',-1,0xa69e8b)
    display=False
    end()
    start('Keyboard')
    box(0,.013,0,.453,.025,.169,trim,.006)
    box(0,.024,0,.445,.007,.16,0x8f826d,.005)
    # 101-key US Enhanced layout. The matrix stands on a continuous key
    # well. Each print inherits its cap's real top plane, including the
    # double-height keypad keys. There are no Windows or Menu keys.
    devices[device]['keycaps']=[]
    pitch=.01835
    def cap(row,left,label,length=1,tall=1,mod=False):
        w=length*pitch-.00175
        d=tall*.0196-.0019
        x=left+length*pitch*.5
        z=.060-(row+.5*(tall-1))*.0196-(.013 if row==5 else 0)
        h=.0135+.00176*row
        box(x,.026+h*.5,z,w,h,d,0xb5ac98 if mod else case,.0024,'ABS',3,'Y',lip=.00135)
        devices[device]['keycaps'].append([label,x,.026+h+.00009,z,w,d])
    rows=[
        (['Ctrl','Alt','','Alt','Ctrl'],[1.5,1.5,7,1.5,1.5],[0,2.5,4,11,13.5]),
        (['Shift',*'ZXCVBNM,./','Shift'],[2.25]+[1]*10+[2.75],None),
        (['Caps Lock',*"ASDFGHJKL;'",'Enter'],[1.75]+[1]*11+[2.25],None),
        (['Tab',*'QWERTYUIOP[]',chr(92)],[1.5]+[1]*12+[1.5],None),
        ([*'`1234567890-=','Back'],[1]*13+[2],None),
        (['Esc']+['F'+str(j) for j in range(1,13)],[1]*13,[0]+[2+j+j//4*.5 for j in range(12)])
    ]
    for i,(letters,widths,offsets) in enumerate(rows):
        u=-.216
        for j,(letter,width) in enumerate(zip(letters,widths)):
            cap(i,-.216+pitch*offsets[j] if offsets else u,letter,width,mod=(width!=1 and letter!='') or (i==5 and j in (0,5,6,7,8)))
            u+=width*pitch
    for i,seq in enumerate([['←','↓','→'],[None,'↑'],[],['Del','End','PgDn'],['Ins','Home','PgUp'],['Print','Scroll','Pause']]):
        for j,letter in enumerate(seq):
            if letter:cap(i,.066+j*pitch,letter,mod=True)
    for i,seq in enumerate([['0',None,'.','Enter'],['1','2','3'],['4','5','6','+'],['7','8','9'],['Num','/','*','–']]):
        for j,letter in enumerate(seq):
            if letter:cap(i,.131+j*pitch,letter,2 if letter=='0' else 1,2 if letter in ('+','Enter') else 1,mod=(i==4 or j==3))
    assert len(devices[device]['keycaps'])==101
    for j in range(3):box(.14+j*.022,.028,-.052,.006,.001,.003,0x91b150 if j==0 else 0x424134)
    port('keyboard',.168,.014,-.085,'flex',-1,0xbaad94)
    end()
    start('Speaker')
    box(0,.091,0,.106,.18,.130,case,.011)
    box(0,.092,.062,.105,.173,.021,trim,.009)
    dial(0,.119,.072,.043,.004,0x897b63,'ABS',34)
    dial(0,.119,.076,.04,.004,graphite,'Rubber',34)
    label('speaker',0,.119,.081,.079,.079)
    knob(.01,.034,.074,.011,.007,1.5,0xbdb296)
    dial(-.024,.033,.074,.0027,.001,0x4c7434,'Bakelite',9)
    port('audio',0,.037,-.065)
    end()
def games():
    start('Console')
    port('video',-.064,.031,-.102,'multi')
    port('dc',.071,.031,-.102)
    feet(.169,.134,.006)
    ivory=0xded0ba; plum=0x635568
    box(0,.029,0,.268,.05,.205,0xaba096,.029,'ABS',6,'Y',lip=.009)
    box(0,.048,0,.266,.006,.202,0x6d6059,.029,'Rubber',6,'Y')
    box(0,.064,-.002,.269,.03,.206,ivory,.029,'ABS',6,'Y',lip=.010)
    box(0,.079,-.025,.169,.010,.142,0xc7bbac,.033,'ABS',6,'Y')
    box(0,.084,-.042,.156,.007,.037,graphite,.007,'ABS',4,'Y')
    box(0,.088,-.042,.141,.001,.022,jet,.004,'Rubber',4,'Y')
    for s in [-1,1]:
        box(.065*s,.082,.053,.051,.007,.027,0x9a8d85,.004,'ABS',3,'Y')
        box(.065*s,.087,.053,.044,.008,.022,plum,.003,'ABS',3,'Y')
        for j in range(6):box(.065*s,.091,.046+j*.0026,.038,.0006,.0008,0x4c4249)
        box(.056*s,.032,.103,.062,.026,.006,black,.004,'Rubber')
        box(.056*s,.032,.113,.045,.019,.023,0x39363e,.005,'Rubber')
        rod((s*.056,.032,.120),(s*.056,.032,.143),.0058,black,'Rubber',10,.0045)
        for j in range(4):rod((s*.056,.032,.124+j*.004),(s*.056,.032,.126+j*.004),.006,0x4c4346,'Rubber',10)
        for j in range(9):box(s*.1345,.025,-.063+j*.01,.0007,.022,.003,0x675b53)
    for j in range(16):box(-.043+j*.0056,.079,-.089,.002,.0006,.014,0x938276)
    label('console',0,.080,.081,.09,.019,'Y')
    box(-.103,.079,.069,.01,.004,.005,0xb32925,.001,'Bakelite')
    box(0,.084,.015,.057,.01,.028,0x8e8180,.004,'ABS',3,'Y')
    end()
    start('Cart')
    box(0,.038,0,.132,.076,.017,0x767074,.008)
    box(0,.041,.001,.131,.067,.019,0x908e8a,.008)
    box(0,.045,.010,.102,.049,.003,0x5d5552,.003)
    for s in [-1,1]:
        for j in range(6):box(.058*s,.027+j*.006,.010,.01,.002,.002,0x635f5e)
    label('flight',0,.045,.01185,.098,.045)
    end()
    # Rounded double-lobed controller. Swept outline through mould split.
    start('Controller')
    path=[]
    for j in range(25):
        t=-pi*.58+j*1.16*pi/24
        path.append((.0405+.0298*cos(t),.03*sin(t)))
    path+=[(.024,.025),(.012,.024),(0,.024),(-.012,.024),(-.024,.025)]
    path +=[(-u,v) for u,v in reversed(path[:25])]
    path += [(-.024,-.023),(-.012,-.021),(0,-.020),(.012,-.021),(.024,-.023)]
    def skin(seq,c):
        rings([[(u*s,y,-v*(s**1.55)) for u,v in path] for y,s in seq],c,'ABS',True)
    skin([(0,.86),(.001,.921),(.004,.971),(.007,1),(.009,1)],0xaa9d91)
    skin([(.009,.996),(.010,.996)],0x584e4b)
    skin([(.010,1),(.013,.995),(.018,.958),(.020,.927)],ivory)
    for i,x in enumerate([-.041,.041]):
        rod((x,.02,0),(x,.021,0),.0225,0xb1a89c,'ABS',32)
        if i==0:
            for w,d in [(.009,.032),(.032,.009)]:
                box(x,.023,0,w,.005+(d>.01)*.00012,d,0x3b3737,.0019,'ABS',3,'Y')
            rod((x,.024,0),(x,.0258,0),.0057,graphite,'ABS',16)
        else:
            for j in range(4):
                u=x+.0145*cos(pi*j*.5);v=.013*sin(pi*j*.5)
                rod((u,.021,v),(u,.022,v),.0068,graphite,'ABS',16)
                rod((u,.021,v),(u,.026,v),.00545,keys[j],'Bakelite',22,.005)
    for s in [-1,1]:
        rod((s*.008-.002,.021,.006),(s*.008+.002,.021,.002),.0022,graphite,'Rubber')
        box(s*.034,.012,-.026,.037,.006,.006,0x958680,.002,'ABS',2,'Y')
    rod((0,.011,-.021),(0,.011,-.037),.0034,black,'Rubber',10,.0026)
    label('pad',0,.0203,-.011,.031,.009,'Y')
    end()
    start('LCD')
    box(0,.013,0,.091,.026,.148,0xe1d5be,.014,'ABS',5,'Y')
    box(0,.016,0,.092,.002,.149,0x83756a,.014,'Rubber',5,'Y')
    box(0,.021,0,.093,.012,.151,ivory,.014,'ABS',5,'Y')
    box(0,.027,-.031,.077,.002,.067,0x555054,.007,'Bakelite',4,'Y')
    box(0,.028,-.030,.057,.001,.048,0x908b58,.002,'ABS',3,'Y')
    label('portablegame',0,.0286,-.030,.055,.046,'Y')
    label('lcd',0,.0273,.009,.066,.010,'Y')
    for s in [-1,1]:
        rod((.024+s*.008,.027,.032-.004*s),(.024+s*.008,.032,.032-.004*s),.0061,0x95253b,'Bakelite',20)
        box(s*.008,.028,.054,.011,.003,.003,graphite,.001)
    for w,d in [(.009,.029),(.029,.009)]:box(-.024,.029,.031,w,.004+(d>.01)*.00009,d,graphite,.001,'ABS',2,'Y')
    for j in range(5):box(.023+j*.004,.027,.058,.001,.0005,.014,0x7a6a5f)
    end()
def loft():
    # Hand-me-down VHF/UHF set, with the old rotary tuner and folded aerial.
    # A cheek wraps the wooden part of the case. The projecting rear shield
    # is narrower than the front, leaving space for heat and the mains lead.
    start('Loft')
    teak=0x915937;dark=0x472e21
    feet(.387,.201,.016)
    box(0,.039,.009,.448,.043,.265,dark,.008,'Wood',4)
    tube(0,.195,[(-.197,.28,.214,.027),(-.185,.306,.253,.034),(-.128,.342,.269,.028),(-.112,.464,.296,.011),(-.085,.473,.301,.01)],0x403832,'Bakelite',True)
    ventsRear(.016,.231,-.1972,9,.185,.008,.003)
    port('mains',-.098,.119,-.197)
    box(0,.198,.023,.498,.331,.265,teak,.009,'Wood')
    for s in [-1,1]:
        box(.245*s,.198,.027,.013,.33,.27,teak,.002,'Wood')
        box(.23*s,.189,-.11,.011,.282,.005,dark,.0015,'Wood')
        for y in [.056,.328]:
            rod((s*.251,y,-.086),(s*.253,y,-.086),.0031,brass)
    box(0,.198,.161,.502,.337,.023,0x95714c,.007,'Aluminium')
    box(0,.198,.172,.493,.33,.008,0x39251a,.005,'Bakelite')
    tube(-.05,.205,[(.172,.376,.311,.037),(.183,.371,.309,.033),(.187,.367,.301,.035),
        (.187,.359,.295,.036),(.177,.341,.274,.038)],0xbb9b70,'Aluminium',False,8)
    crt(-.05,.205,.182,.321,.254,.043,.024,0x2c2622,.015)
    # Twin tuning wheels. A smaller row of mechanical push buttons and
    # knurled tuning bars below, in front of a cloth acoustic baffle.
    box(.191,.2,.18,.091,.308,.018,0x78634d,.004,'Bakelite')
    box(.191,.251,.189,.084,.197,.006,0x332821,.003,'Bakelite')
    for i,y in enumerate([.305,.224]):
        dial(.19,y,.192,.036,.003,brass)
        knob(.19,y,.195,.0295,.018,.77+i*1.75,0x3d3026)
        bar=(.19-.018*cos(.77+i*1.75),y-.018*sin(.77+i*1.75))
        rod((*bar,.217),(.19,y,.217),.0019,brass)
    for i in range(4):box(.161+i*.02,.168,.196,.014,.013,.014,ivory if i!=3 else 0xa8412d,.002)
    box(.191,.098,.189,.083,.092,.006,0x241d17,.002,'Rubber')
    for i in range(16):box(.191,.057+i*.0053,.195,.08,.0027,.006,0x8d6745,.00075,'Wood',2)
    for x in [.151,.23]:
        for y in [.337,.059]:screw(x,y,.193,.0026)
    box(-.046,.0428,.178,.083,.015,.006,0x483022,.0016)
    label('loft',-.046,.043,.1811,.076,.013)
    for s in [-1,1]:
        rod((s*.135,.359,-.034),(s*.135,.371,-.034),.005,black,'Rubber')
        rod((s*.135,.37,-.034),(s*.007,.373,-.034),.0037,steel,'Aluminium')
        rod((s*.024,.372,-.034),(s*.005,.373,-.034),.0046,jet,'Bakelite')
    end()
tv();portable();recorder();boom();computer();games();loft()
(OUT/'hardware.json').write_text(json.dumps(devices,indent=1)+'\n')
# Export separable device hierarchies at the origin for placement and reuse.
bpy.ops.export_scene.gltf(filepath=str(OUT/'hardware.glb'),export_format='GLB',export_yup=True,
    export_normals=True,export_texcoords=False,export_materials='EXPORT',export_cameras=False,export_lights=False,export_animations=False)
# Lay the masters out on rows in the editable .blend, not stacked at origin.
for i,root in enumerate(layout):root.location=((i%3)*1.02,-(i//3)*.76,0)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'bedroom_hardware.blend'),compress=True)
