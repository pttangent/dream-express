#!/usr/bin/env python3
"""Paints every petal and leaf of carriage 01: colour + thickness, and relief + outline.
Nothing here is a photograph. Row 0 is where the petal is attached.
   python3 tools/flora-textures.py            -> public/flora/{skin,form}.webp  (8 x 5 cells)
skin: RGB colour, A how much light the tissue lets through
form: RG relief as a tangent-space normal, B signed distance to the outline"""
import os,sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
from scipy.interpolate import PchipInterpolator
S=512; Q=2; N=S*Q
v,u=np.mgrid[0:N,0:N]; u=(u+.5)/N*2-1; v=(v+.5)/N          # across, along
def rng(s): return np.random.default_rng(s)
def sm(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def noise(s,fx,fy,oct=4,gain=.5,x=None,y=None):
    """fractal value noise, -.5 to .5; fx, fy cells across the tile"""
    x=(u+1)/2 if x is None else x; y=v if y is None else y
    out=0; amp=1; tot=0
    for k in range(oct):
        g=rng(s*131+k).random((131,131))
        out=out+amp*map_coordinates(g,[(y*fy*2**k+7.3*k)%128,(x*fx*2**k+3.1*k)%128],order=3 if k<2 else 1,mode='wrap'); tot+=amp; amp*=gain
    return out/tot-.5
def cells(s,n,ax=1.,ay=1.,x=None,y=None):
    x=(u+1)/2 if x is None else x; y=v if y is None else y
    p=rng(s).random((int(n),2))*[1.2*ax,1.2*ay]-[.1*ax,.1*ay]
    d,_=cKDTree(p).query(np.stack([(x*ax).ravel(),(y*ay).ravel()],1),k=2)
    return (d[:,1]-d[:,0]).reshape(x.shape),d[:,0].reshape(x.shape)
def col(*c): return np.array(c,float)/255
def mix(a,b,t): t=np.asarray(t)[...,None]; return a*(1-t)+b*t
def flat(c): return np.ones((N,N,3))*c
def line(d,w): return np.exp(-(d/w)**2)
def veins(s,a,width,n,wob=.05,w=.0035,start=0.):
    """lines at constant a (0 middle, 1 edge) that converge at the base"""
    a=a+wob*noise(s,3,6,3)
    f=(a*n/2+.5+100)%1-.5
    gap=width*2/n                                            # spacing here, in tile halves
    return line(np.abs(f)*gap,w)*sm(gap,w*1.2,w*4)*sm(v,start,start+.18)
def pack(mask,rgb,thin,h,relief=1.):
    """h in tile widths"""
    inside=distance_transform_edt(mask); outside=distance_transform_edt(~mask)
    sd=(inside-outside)/N
    # keep the colour going outside, or edges pick up black
    idx=distance_transform_edt(~mask,return_distances=False,return_indices=True)
    rgb=rgb[idx[0],idx[1]]; thin=np.asarray(thin*np.ones((N,N)))[idx[0],idx[1]]; h=np.asarray(h*np.ones((N,N)))[idx[0],idx[1]]
    gy,gx=np.gradient(h*N*relief)
    k=1/np.sqrt(gx*gx+gy*gy+1); nx,ny=-gx*k,-gy*k
    def down(x): return x.reshape(S,Q,S,Q,-1).mean((1,3))
    skin=np.concatenate([down(np.clip(rgb,0,1)),down(np.clip(thin,.3,1))],2)
    form=down(np.stack([nx*.5+.5,ny*.5+.5,np.clip(.5+sd*8,0,1)],2))
    return skin,form

# ---- petals
def outline(points,s,amp=.02,fr=5):
    p=np.array(points); w=np.clip(PchipInterpolator(p[:,0],p[:,1])(v),.004,1)
    return w*(1+amp*noise(s,.01,fr,3)*2)
def daisy(s):
    w=outline([(0,.30),(.08,.36),(.3,.66),(.55,.84),(.78,.86),(.9,.74),(1,.5)],s,.05,3)
    a=u/w
    r=rng(s); deep=r.uniform(.025,.075,3); at=np.array([-.52,.02,.55])+r.uniform(-.07,.07,3)
    tip=.975-.17*np.abs(a)**3.2
    # three blunt teeth: the ligule is three petals grown together
    for d,c in zip(deep,[-.34,.34,0]): tip=tip-(d if c else 0)*np.exp(-((a-c)/.12)**2)
    mask=(np.abs(a)<1)&(v<tip)&(v>.004)
    g=sum(np.exp(-((a-c)/.13)**2) for c in (-.36,.35))       # the two grooves
    fine=noise(s+3,46,2.2,3)+.4*noise(s+5,90,5,2)
    vn=veins(s,a,w,9,.03,.006)
    rgb=flat(col(248,247,241))
    rgb=mix(rgb,flat(col(214,216,206)),.40*g*sm(v,.02,.3)*sm(1.02-v,0,.25))
    rgb=mix(rgb,flat(col(226,226,216)),.45*vn)
    rgb=mix(rgb,flat(col(222,226,170)),.8*(1-sm(v,.0,.16)))
    rgb=rgb*(1+.055*fine[...,None])
    edge=sm(np.abs(a),.86,1.)+sm(v-tip,-.05,0)
    rgb=mix(rgb,flat(col(238,230,208)),.35*np.clip(edge,0,1)*sm(noise(s+9,5,5),-.1,.3))
    h=-.022*g*sm(v,0,.2)+.0022*vn+.0034*fine+.010*noise(s+7,2,4,2)+.02*(1-a*a)*.5
    return pack(mask,rgb,.86-.22*vn-.10*g+.1*edge.clip(0,1),h)
def cosmos(s):
    w=outline([(0,.10),(.05,.15),(.25,.48),(.5,.76),(.74,.92),(.86,.95),(1,.80)],s,.03,4)
    a=u/w; r=rng(s)
    tip=.985-.13*np.abs(a)**4-.040*a*a
    for c in (-.38+r.uniform(-.06,.06),.36+r.uniform(-.06,.06)): tip-=r.uniform(.05,.085)*np.exp(-np.abs((a-c)/.10)**1.6)
    for c in r.uniform(-.9,.9,5): tip-=r.uniform(.004,.018)*np.exp(-((a-c)/.045)**2)
    mask=(np.abs(a)<1)&(v<tip)&(v>.003)
    main=veins(s,a,w,9,.035,.0052); sub=veins(s+1,a,w,18,.05,.0032,.3); thr=veins(s+2,a,w,37,.06,.0022,.5)
    pleat=np.cos(a*9*np.pi)                                    # broad folds between the main veins
    net,_=cells(s+4,2600,1,1.2); net=line(net,.0045)
    fine=noise(s+3,40,3,3)
    rgb=flat(col(252,250,251))
    shade=1-.17*main-.10*sub-.06*thr-.035*net+.05*fine+.015*pleat
    # deeper towards the eye, paler and a little burnt at the rim
    shade=shade*(1-.34*(1-sm(v,.0,.42)))*(1+.04*sm(v,.6,1.))
    rgb=rgb*shade[...,None]*np.array([1,.985,1])
    rgb=mix(rgb,flat(col(250,236,190))*shade[...,None],.55*(1-sm(v,.0,.10)))
    h=.0052*main+.0028*sub+.0014*thr+.0058*pleat*sm(v,.08,.4)*(1+1.6*noise(s+21,5,3,2))+.0016*fine+.0010*net+.018*noise(s+7,2,3,2)
    return pack(mask,rgb,.92-.26*main-.16*sub-.1*thr-.06*net+.05*fine,h)
def poppy(s):
    w=outline([(0,.16),(.06,.26),(.25,.62),(.5,.88),(.72,.965),(.88,.93),(1,.72)],s,.03,5)
    a=u/w
    ang=np.arctan2(u,v+.10); rad=np.hypot(u*.9,v+.10)
    tip=.985-.20*np.abs(a)**3.2+.022*noise(s,11,.01,4)*2+.03*noise(s+1,3,.01,2)
    mask=(np.abs(a)<1+.03*noise(s+2,.01,14,3))&(v<tip)&(v>.003)
    main=veins(s,a,w,15,.05,.0040); sub=veins(s+1,a,w,31,.08,.0026,.25); thr=veins(s+2,a,w,63,.1,.0018,.45)
    # crushed inside the bud: creases mostly along the rays, broken by cross folds
    x=ang/2.4+.5; warp=noise(s+11,4,4,3)
    cr=0
    for k,(fx,fy,am) in enumerate([(7,2.2,1.),(15,5,.62),(31,11,.36),(58,24,.19)]):
        n=noise(s+20+k,fx,fy,1,x=x+.05*warp,y=rad+.07*warp); cr=cr+am*(.5-np.abs(n)*2.2)
    cross=.5-np.abs(noise(s+31,5,13,2,x=x+.09*warp,y=rad+.05*warp))*2.4
    fine=noise(s+3,60,5,3,x=x,y=rad)
    shade=1-.10*main-.075*sub-.045*thr+.13*(cr-.35)*.6+.05*fine
    rgb=flat(col(253,250,244))*shade[...,None]
    rgb=mix(rgb,flat(col(222,226,130)),.85*(1-sm(v+.05*noise(s+5,9,2),.03,.22)))
    h=.0032*main+.0018*sub+.0010*thr+.0145*cr+.0060*cross+.0010*fine
    return pack(mask,rgb,.96-.24*main-.16*sub-.1*thr-.10*np.clip(cr-.3,0,1),h,1.15)
def cornflower(s):
    # one ray floret unrolled: a narrow tube that opens into six or seven points
    r=rng(s); k=6
    ang=np.arctan2(u*.82,v+.18); rad=np.hypot(u*.82,v+.18)
    half=.60; a=ang/half
    f=(a*k/2+k/2)%1-.5; lobe=np.floor(a*k/2+k/2)
    ln=np.array([.93,1.05,1.12,1.14,1.06,.92,.9])[np.clip(lobe,0,6).astype(int)]*(1+.05*np.sin(lobe*7.3+s))
    pt=np.clip((rad-.66)/(ln-.66),0,1)
    mask=(np.abs(a)<1)&(rad<ln)&((rad<.66)|(np.abs(f)<.5*(1-pt)**.62))&(rad>.16)
    tube=(np.abs(u)<.09)&(v<.2); mask|=tube
    vn=line(np.abs(f)*rad*half*2/k,.0045)+.7*line((np.abs(np.abs(f)-.27))*rad*half*2/k,.003)*sm(rad,.35,.6)
    fine=noise(s+3,50,4,3)
    shade=1+.10*fine+.10*noise(s+4,4,3)
    rgb=mix(flat(col(66,84,196)),flat(col(112,140,232)),sm(rad,.45,1.05))
    rgb=mix(rgb,flat(col(104,72,176)),.75*(1-sm(rad,.2,.6)))*shade[...,None]
    rgb=mix(rgb,flat(col(52,64,170)),.40*vn)
    fold=np.cos(f*2*np.pi)
    return pack(mask,rgb,.80-.2*vn,.014*fold*sm(rad,.3,.7)+.0035*vn+.002*fine)
def buttercup(s):
    w=outline([(0,.16),(.08,.28),(.3,.66),(.55,.92),(.75,.97),(.9,.82),(1,.55)],s,.02,3)
    a=u/w
    tip=.98-.24*np.abs(a)**2.8-.02*np.exp(-((a-.05)/.16)**2)+.008*noise(s,7,.01,3)*2
    mask=(np.abs(a)<1)&(v<tip)&(v>.003)
    main=veins(s,a,w,13,.05,.0042); sub=veins(s+1,a,w,27,.07,.0028,.35)
    fine=noise(s+3,30,3,3)
    rgb=flat(col(255,205,8))*(1+.035*fine-.05*main-.03*sub)[...,None]
    rgb=mix(rgb,flat(col(238,170,0)),.55*(1-sm(v,.12,.4)))
    rgb=mix(rgb,flat(col(206,196,40)),.7*(1-sm(v,.0,.1)))
    h=.0020*main+.0012*sub+.0006*fine+.010*noise(s+7,2,3,2)
    return pack(mask,rgb,.62-.14*main-.08*sub,h)
def delphinium(s):
    w=outline([(0,.16),(.08,.25),(.3,.66),(.52,.80),(.72,.70),(.88,.42),(1,.10)],s,.03,4)
    a=u/w; mask=(np.abs(a)<1)&(v<.985)&(v>.003)
    main=veins(s,a,w,7,.06,.0052); sub=veins(s+1,a,w,15,.09,.0032,.2)
    fine=noise(s+3,34,5,4); blot=noise(s+4,3,3,3)
    rgb=mix(flat(col(70,100,204)),flat(col(108,92,200)),sm(blot,-.12,.22))
    rgb=mix(rgb,flat(col(142,172,236)),.45*sm(v,.35,.8)*(1-np.abs(a)))
    rgb=rgb*(1+.10*fine-.14*main-.08*sub)[...,None]
    rgb=mix(rgb,flat(col(126,150,96)),.7*line(np.hypot(u,(v-.93)*1.3),.06))
    return pack(mask,rgb,.84-.25*main-.15*sub,.0045*main+.0024*sub+.012*noise(s+7,3,4,3)+.002*fine)
def lace_shape(X,Y,s,R=.92):
    """one flower of the umbel: five notched petals, uneven, on the outside larger"""
    ang=np.arctan2(X,Y); rad=np.hypot(X,Y)/R; r=rng(s); m=np.zeros(X.shape,bool); sh=np.ones(X.shape)
    for k in range(5):
        c=(k*2*np.pi/5+r.uniform(-.12,.12)); d=(ang-c+np.pi)%(2*np.pi)-np.pi; L=[1.,.88,.72,.70,.86][k]*r.uniform(.94,1.04)
        q=rad/L; hw=.62*np.sin(np.clip(q,0,1)*np.pi*.80)**.8
        notch=.20*np.exp(-(d/.13)**2)
        p=(np.abs(d)<hw)&(q<1-notch)
        sh=np.where(p,1-.18*np.exp(-(d/.05)**2)-.10*(1-q),sh); m|=p
    return m,sh,rad
def laceFloret(s):
    m,sh,rad=lace_shape(u,v*2-1,s)
    m|=rad<.16
    rgb=flat(col(250,250,243))*sh[...,None]
    rgb=mix(rgb,flat(col(206,216,140)),1-sm(rad,.10,.22))
    for k in range(5):
        c=k*2*np.pi/5+.63; x,y=.36*np.sin(c),.36*np.cos(c); d=np.hypot(u-x,(v*2-1)-y)
        rgb=mix(rgb,flat(col(236,232,206)),d<.055); m|=d<.055
    return pack(m,rgb,.86,.03*sh)
def scatter(points,s,size,paint,bed=None):
    # under the florets it is pale green, not black: light goes through all of it
    m=np.zeros((N,N),bool) if bed is None else bed; skin=mix(np.zeros((N,N,3)),flat(col(206,214,176)),m); z=np.zeros((N,N)); r=rng(s)
    for i,(x,y) in enumerate(points):
        t=r.uniform(0,6.28); X=(u-x)/size; Y=(v*2-1-y)/size
        c,q=np.cos(t),np.sin(t); f=np.hypot(X,Y)<1.05
        mm,sh,rad=paint(X*c-Y*q,X*q+Y*c,s*50+i%7)
        mm&=f; mm|=rad<.16; lift=r.uniform(.82,1.05)
        rgb=(flat(col(250,250,243))*(sh*lift)[...,None]); rgb=mix(rgb,flat(col(198,210,132)),1-sm(rad,.10,.26))
        z=np.where(mm,.02*lift+.02*sh,z); skin=np.where(mm[...,None],rgb,skin*(1-.13*(np.hypot(X,Y)<1.2))[...,None]); m|=mm
    return skin,m,z
def disk(n,R,j,s):
    k=np.arange(n)+.5; a=k*2.39996; q=R*np.sqrt(k/n); r=rng(s)
    p=np.stack([q*np.cos(a),q*np.sin(a)],1)+r.uniform(-j,j,(n,2)); return p[np.argsort(-np.hypot(p[:,0],p[:,1]))][::-1]
def umbellet(s):
    skin,m,z=scatter(disk(34,.80,.03,s),s,.235,lace_shape,np.hypot(u,v*2-1)<.70); return pack(m,skin,.8,z)
def umbel(s):
    r=rng(s); pts=[]; bed=np.zeros((N,N),bool)
    for i,(x,y) in enumerate(disk(26,.78,.03,s)):
        e=r.uniform(.14,.175)
        bed|=np.hypot(u-x,v*2-1-y)<e*.92
        for (a,b) in disk(20,e,.010,s+i): pts.append((x+a,y+b))
    skin,m,z=scatter(pts,s,.060,lace_shape,bed); return pack(m,skin,.8,z,.5)

# ---- leaves
def bones(segs,x,y):
    """distance to a set of tapering bones; nearest bone's own axis distance and its number"""
    best=np.full(x.shape,9.); axis=np.full(x.shape,9.); along=np.zeros(x.shape)
    for ax,ay,bx,by,ra,rb in segs:
        dx,dy=bx-ax,by-ay; L=dx*dx+dy*dy+1e-9
        t=np.clip(((x-ax)*dx+(y-ay)*dy)/L,0,1); d=np.hypot(x-ax-dx*t,y-ay-dy*t)
        e=d-(ra+(rb-ra)*t); k=np.clip(.5+.5*(best-e)/.012,0,1)
        best=best*(1-k)+e*k-.012*k*(1-k)*.8
        axis=np.minimum(axis,d+.004*t)
    return best,axis
GREEN=col(92,130,52); DARK=col(60,96,38); PALE=col(142,166,92)
def greens(s,base=GREEN,dark=DARK):
    n=noise(s,5,5,5); rgb=mix(flat(dark),flat(base),sm(n,-.28,.22))
    return mix(rgb,flat(col(120,132,52)),.35*sm(noise(s+1,3,3,3),.05,.3))
def leafy(s,mask,axis,vein_w,net_n,puff=.014,base=GREEN,dark=DARK,thin=.55,hair=0,extra=None):
    net,_=cells(s+4,net_n); nt=line(net,.0055); vein=line(axis,vein_w)
    if extra is not None: vein=np.maximum(vein,extra)
    fine=noise(s+6,90,90,2)
    rgb=greens(s,base,dark)*(1+.10*fine-.0*nt)[...,None]
    rgb=mix(rgb,flat(PALE),.55*vein+.12*nt)
    inside=distance_transform_edt(mask)/N
    rgb=mix(rgb,flat(col(150,134,64)),.32*(1-sm(inside,0,.008))*sm(noise(s+8,4,4),-.02,.25))
    # little accidents: a bite, a brown fleck
    fl=noise(s+12,16,16,2); rgb=mix(rgb,flat(col(108,86,40)),.55*sm(fl,.33,.38))
    h=-puff*vein-.0028*nt+.0012*fine+.012*noise(s+7,4,4,3)
    if hair: 
        hh=noise(s+13,150,40,1); rgb=mix(rgb,flat(col(190,200,160)),hair*sm(hh,.2,.4))
    return pack(mask,rgb,thin-.25*vein-.06*nt,h)
def leafDaisy(s):
    w=outline([(0,.14),(.06,.13),(.25,.20),(.5,.36),(.72,.48),(.88,.40),(1,.08)],s,.0,3)
    tooth=.07*(np.abs((v*7+.15*np.sign(u))%1-.5)*2)**.8*sm(v,.1,.4)
    a=u/w; mask=(np.abs(u)<w-tooth*1.2+.03)&(v<.985)&(v>.004)
    side=np.abs(((v-.42*np.abs(u))*7+.35)%1-.5)/7
    return leafy(s,mask,np.abs(u)*.5,.012,900,extra=.7*line(side,.0055)*sm(np.abs(u),.0,.06),base=col(94,134,56))
def pinnate(s,n,ln,ang,ra,rb,sub=0,jit=.06,taper=None,base=.12):
    r=rng(s); segs=[(0,0,0,.965,ra*1.1,rb*.8)]
    for i in range(n):
        for sd in (-1,1):
            y=base+(.90-base)*(i+.5*(sd>0)*.5)/n; f=(taper or (lambda q:np.sin(np.pi*min(1,.18+.82*q))**.7))(1-(y-base)/(.98-base)) if taper else np.sin(np.pi*(.16+.80*(y-base)/(.98-base)))**.75
            L=ln*f*r.uniform(1-jit*2,1+jit); a=ang+r.uniform(-jit,jit)*2-.35*(y-base)
            bx,by=sd*L*np.sin(a),y+L*np.cos(a)*.62; segs.append((0,y,bx,by,ra,rb))
            for j in range(sub):
                for q in (-1,1):
                    t=.35+.55*(j+.4*(q>0))/max(1,sub); l2=L*(.42 if sub<4 else .30)*(1.1-t*.6)*r.uniform(.8,1.1); b=a*sd+q*.62
                    x0,y0=bx*t,y+(by-y)*t; segs.append((x0,y0,x0+l2*np.sin(b),y0+l2*np.cos(b)*.62,ra*.8,rb))
    return segs
def leafCosmos(s):
    segs=pinnate(s,5,.86,.95,.0085,.006,sub=2,jit=.10,base=.14)
    d,ax=bones(segs,u,v); mask=(d<0)&(v>.003)
    return leafy(s,mask,ax,.004,300,.004,base=col(110,150,66),dark=col(76,118,46),thin=.62)
def leafLace(s):
    segs=pinnate(s,8,.88,1.02,.0085,.0055,sub=5,jit=.07,base=.16)
    d,ax=bones(segs,u,v); mask=(d<.0035)&(v>.003)
    return leafy(s,mask,ax,.004,400,.005,base=col(102,144,60),thin=.6)
def leafPoppy(s):
    segs=pinnate(s,4,.74,.98,.045,.026,sub=1,jit=.12,base=.26); segs[0]=(0,0,0,.95,.030,.05)
    d,ax=bones(segs,u,v); d=d+.016*noise(s+2,8,8,2); mask=(d<0)&(v>.003)
    return leafy(s,mask,ax,.007,1500,.012,base=col(120,148,88),dark=col(86,116,62),hair=.6,thin=.5)
def leafButtercup(s):
    r=rng(s); segs=[(0,0,0,.36,.014,.018)]
    for c,L in ((0,.60),(-.98,.64),(.98,.62),(-1.9,.42),(1.9,.40)):
        for k,(o,f) in enumerate(((0,1),(-.36,.74),(.36,.72),(-.18,.88),(.2,.84))):
            a=c+o*.75+r.uniform(-.05,.05); segs.append((0,.38,L*f*np.sin(a)*1.35,.38+L*f*np.cos(a)*.92,.012,.030 if abs(o)<.3 else .024))
    d,ax=bones(segs,u,v); mask=(d<.004)&(v>.003)
    return leafy(s,mask,ax,.007,1500,.012,base=col(92,134,54),hair=.25)
def leafBroad(s):
    w=outline([(0,.10),(.12,.09),(.24,.24),(.45,.56),(.62,.60),(.82,.38),(1,.03)],s,.05,4)
    a=u/w; mask=(np.abs(a)<1)&(v<.985)&(v>.003)
    ve=veins(s,a,w,6,.02,.0085)+.4*veins(s+1,a,w,13,.05,.004,.2)
    side=np.abs(((v-.5*np.abs(u))*11)%1-.5)/11
    return leafy(s,mask,np.abs(u)*.5,.014,1300,.016,extra=np.clip(ve+.25*line(side,.004),0,1)*.75,base=col(102,146,56),dark=col(70,112,40))
def leafClimb(s):
    w=outline([(0,.05),(.10,.05),(.16,.42),(.3,.70),(.48,.70),(.7,.44),(.88,.18),(1,.02)],s,.03,4)
    a=u/w; mask=(np.abs(a)<1+.03*np.sin(v*70))&(v<.985)&(v>.003)
    side=np.abs(((v-.55*np.abs(u)+.10*u*u)*7)%1-.5)/7
    return leafy(s,mask,np.abs(u)*.5,.012,1300,.016,extra=.8*line(side,.006)*sm(v,.12,.2),base=col(80,124,50),dark=col(48,90,34),thin=.5)
def leafClover(s):
    m=np.zeros((N,N),bool); ax=np.full((N,N),9.); chev=np.zeros((N,N))
    for c in (0,2.12,-2.12):
        x=u-0; y=v*2-1+.02; X=x*np.cos(c)-y*np.sin(c); Y=x*np.sin(c)+y*np.cos(c)
        hw=.36*np.sin(np.clip(Y/.92,0,1)**.8*np.pi)**.62; n_=.06*np.exp(-(X/.08)**2)
        q=(np.abs(X)<hw)&(Y>0)&(Y<.92-n_-.25*X*X); m|=q
        ax=np.where(q,np.minimum(np.abs(X)*.5,np.abs(((Y-.8*np.abs(X))*9)%1-.5)/9+.004),ax)
        chev=np.where(q,line(Y-.62+.9*np.abs(X),.055),chev)
    sk,fo=leafy(s,m,ax,.006,900,.008,base=col(96,146,60),dark=col(62,110,44))
    c=chev.reshape(S,Q,S,Q).mean((1,3))[...,None]; sk[...,:3]=sk[...,:3]*(1-.4*c)+col(170,190,140)*.4*c
    return sk,fo
def blade(s,dry):
    w=outline([(0,.60),(.2,.80),(.5,.78),(.8,.45),(1,.02)],s,.03,5); a=u/w
    mask=(np.abs(a)<1)&(v<.995)
    ribs=np.cos((u+1)*np.pi*13); mid=line(u*.5,.035); fine=noise(s,60,3,4)
    if dry: rgb=mix(flat(col(178,156,96)),flat(col(134,128,70)),sm(noise(s+1,3,5,4),-.15,.2))
    else: rgb=mix(flat(col(98,126,66)),flat(col(142,160,92)),sm(noise(s+1,2,4,4),-.2,.25)); rgb=mix(rgb,flat(col(172,158,92)),.75*sm(v+.25*noise(s+2,4,3),.86,1.))
    rgb=rgb*(1+.07*ribs+.12*fine)[...,None]; rgb=mix(rgb,flat(col(160,176,118)),.4*mid)
    return pack(mask,rgb,.72-.2*mid-.1*(ribs>0),.006*ribs-.03*mid,.8)
def stem(s,hairy):
    ribs=np.cos((u+1)*np.pi*(5 if hairy else 7)); fine=noise(s,40,3,4)
    rgb=mix(flat(col(118,150,68)),flat(col(148,174,88)),sm(noise(s+1,4,2,4),-.2,.2))*(1+.10*ribs+.14*fine)[...,None]
    rgb=mix(rgb,flat(col(140,96,66)),.18*sm(noise(s+4,3,2,3),.05,.3))
    if hairy: rgb=mix(rgb,flat(col(186,190,150)),.5*sm(noise(s+3,120,26,1),.22,.38))
    return pack(np.ones((N,N),bool),rgb,.42,.004*ribs+.003*fine)
def scales(s):
    # the knapweed's cup: bracts laid like tiles, each with a dark toothed hem
    rgb=flat(col(92,116,58)); z=np.zeros((N,N)); rows,cols=7,8
    for j in range(rows,-2,-1):
        y0=(j-.3)/rows; 
        X=((u+1)/2*cols+(.5 if j%2 else 0))%1-.5; Y=(v-y0)*rows/1.9
        hw=.60*np.sqrt(np.clip(1-Y,0,1))*np.clip(Y*6,0,1)**.5+.0; q=(np.abs(X)<hw)&(Y>0)&(Y<1)
        rim=1-sm(np.minimum(hw-np.abs(X),(1-Y)*.5),.0,.10)
        c=mix(flat(col(96,122,62)),flat(col(150,160,104)),line(X,.05)*.6)
        c=mix(c,flat(col(58,40,30)),rim*(.6+.4*(np.sin(Y*60)>0)))
        rgb=np.where(q[...,None],c*(.75+.35*Y[...,None]),rgb); z=np.where(q,.02+.02*(1-rim),z)
    return pack(np.ones((N,N),bool),rgb*(1+.1*noise(s,30,30,3))[...,None],.35,z)
def spiral(s,R,n,inner,outer,open_):
    """a head of florets seen from above, in two sets of spirals"""
    X,Y=u,v*2-1; rad=np.hypot(X,Y)/R; k=np.arange(n)+.5; a=k*2.399963; q=R*np.sqrt(k/n)
    p=np.stack([q*np.cos(a),q*np.sin(a)],1); d,i=cKDTree(p).query(np.stack([X.ravel(),Y.ravel()],1)); d=d.reshape(X.shape); i=i.reshape(X.shape)
    e=R/np.sqrt(n)*1.15; bump=np.clip(1-(d/e)**2,0,1); r=rng(s).random(n)[i]
    t=sm(rad+.10*(r-.5),open_-.08,open_+.08)
    rgb=mix(flat(inner),flat(outer),t)*(.42+.62*bump+.12*(r-.5))[...,None]
    hole=t*line(d,e*.30); rgb=mix(rgb,flat(outer*.45),.7*hole)
    return pack(rad<1.02,rgb,.45,.035*bump-.03*hole)
def solid(s):
    f=noise(s,20,20,4); return pack(np.ones((N,N),bool),flat(col(236,236,236))*(1+.12*f)[...,None],.6,.004*f)
def panicle(s):
    r=rng(s); segs=[(0,0,0,.97,.004,.003)]; seeds=[]
    for i in range(17):
        y=.22+.72*i/17; sd=1 if i%2 else -1; L=.52*(1-(i/17)**1.3)*r.uniform(.6,1.1)+.06; a=.62+r.uniform(-.15,.15)
        segs.append((0,y,sd*L*np.sin(a),y+L*np.cos(a)*.6,.003,.0022))
        for t in np.linspace(.35,1,max(2,int(L*11))): seeds.append((sd*L*t*np.sin(a),y+L*t*np.cos(a)*.6,a*sd+r.uniform(-.5,.5)))
    d,ax=bones(segs,u,v)
    for x,y,a in seeds: 
        e,_=bones([(x,y,x+.034*np.sin(a),y+.030*np.cos(a),.0085,.003)],u,v); d=np.minimum(d,e)
    rgb=mix(flat(col(164,148,96)),flat(col(126,104,88)),sm(noise(s,14,14,3),-.1,.2))
    return pack(d<0,rgb*(1+.25*noise(s+1,60,60,2))[...,None],.8,-d*.6)
def hairs(s):
    r=rng(s); m=np.zeros((N,N),bool); X=np.arange(N)
    for i in range(30):
        x0=r.random()*N; L=r.uniform(.45,.97)*N; k=r.uniform(-.25,.25); c=r.uniform(-.25,.25)
        y=np.arange(int(L)); t=y/L; x=x0+(k*t+c*t*t)*N*.35; w=np.maximum(.8,2.3*(1-t)**.7)
        for o in range(-5,6): 
            ok=np.abs(o)<=w; m[y[ok],((x+o)[ok]).astype(int)%N]=True
    return pack(m,flat(col(226,220,190)),.9,0.)
def rose(s):
    w=outline([(0,.22),(.08,.34),(.3,.72),(.55,.95),(.75,.97),(.9,.86),(1,.6)],s,.02,3)
    a=u/w; tip=.985-.20*np.abs(a)**3-.075*np.exp(-(a/.20)**2)+.012*noise(s,9,.01,3)*2
    mask=(np.abs(a)<1)&(v<tip)&(v>.003)
    main=veins(s,a,w,11,.07,.0046); sub=veins(s+1,a,w,23,.10,.0030,.3)
    fine=noise(s+3,26,9,4); soft=noise(s+9,3,3,3)
    rgb=flat(col(253,248,245))*(1+.05*fine-.045*main-.03*sub+.06*soft)[...,None]
    rgb=mix(rgb,flat(col(250,240,196)),.65*(1-sm(v,.02,.34)))
    rgb=mix(rgb,flat(col(250,214,214)),.30*sm(v+.2*soft,.72,1.))
    return pack(mask,rgb,.90-.16*main-.1*sub,.0018*main+.0010*sub+.016*noise(s+7,3,3,3)+.0012*fine)
def leafRose(s):
    w=outline([(0,.05),(.05,.06),(.12,.40),(.32,.70),(.55,.66),(.8,.36),(1,.02)],s,.02,3)
    a=u/w; tooth=np.abs(((v+.12*np.abs(u))*15)%1)*.055*sm(v,.1,.2); mask=(np.abs(u)<w-tooth)&(v<.985)&(v>.003)
    side=np.abs(((v-.50*np.abs(u)+.12*u*u)*8)%1-.5)/8
    return leafy(s,mask,np.abs(u)*.5,.011,1500,.018,extra=.75*line(side,.0055)*sm(v,.1,.2),base=col(96,140,64),dark=col(62,104,46),thin=.6)
LAYERS=[('daisyA',daisy,3),('daisyB',daisy,17),('cosmosA',cosmos,5),('cosmosB',cosmos,23),('poppyA',poppy,7),('poppyB',poppy,29),('cornflower',cornflower,11),('buttercup',buttercup,13),
 ('delphinium',delphinium,15),('laceFloret',laceFloret,2),('umbellet',umbellet,4),('umbel',umbel,6),('leafDaisy',leafDaisy,31),('leafCosmos',leafCosmos,33),('leafPoppy',leafPoppy,35),('leafButtercup',leafButtercup,37),
 ('leafBroad',leafBroad,39),('leafClover',leafClover,41),('leafLace',leafLace,43),('grass',lambda s:blade(s,0),45),('grassDry',lambda s:blade(s,1),47),('stem',lambda s:stem(s,0),49),('stemHairy',lambda s:stem(s,1),51),('scales',scales,53),
 ('discDaisy',lambda s:spiral(s,.97,420,col(250,190,20),col(255,204,40),.45),55),('discCosmos',lambda s:spiral(s,.97,150,col(236,150,20),col(250,190,30),.55),57),('solid',solid,59),('panicle',panicle,61),
 ('leafClimb',leafClimb,63),('hairs',hairs,65),('discPoppy',lambda s:spiral(s,.97,240,col(150,170,60),col(250,196,40),.34),67),('discCorn',lambda s:spiral(s,.97,90,col(60,40,120),col(70,50,170),.5),69),
 ('rose',rose,71),('leafRose',leafRose,73)]
def one(i): _,f,s=LAYERS[i]; return f(s)
if __name__=='__main__':
    # name some layers to repaint only those; the rest is kept in .work/flower/cells
    only=sys.argv[1:]; out='public/flora/'; os.makedirs('.work/flower/cells',exist_ok=True)
    f=lambda i:f'.work/flower/cells/{LAYERS[i][0]}.npz'
    ids=[i for i,l in enumerate(LAYERS) if not only or l[0] in only or not os.path.exists(f(i))]
    with ProcessPoolExecutor(4) as ex:
        for i,(a,b) in zip(ids,ex.map(one,ids)): np.savez(f(i),a=np.float32(a),b=np.float32(b))
    res=[(z['a'],z['b']) for z in (np.load(f(i)) for i in range(len(LAYERS)))]
    cols,rows=8,5
    A=np.zeros((rows*S,cols*S,4)); B=np.zeros((rows*S,cols*S,3))
    for k,(a,b) in enumerate(res):
        y,x=divmod(k,cols); A[y*S:y*S+S,x*S:x*S+S]=a; B[y*S:y*S+S,x*S:x*S+S]=b
    to=lambda q:Image.fromarray(np.uint8(np.round(np.clip(q,0,1)*255)))
    # thickness as a picture of its own: browsers spoil colours that carry alpha
    to(A[...,:3]).save(out+'skin.webp',quality=93,method=5); to(B).save(out+'form.webp',quality=95,method=5)
    to(A[...,3]).convert('RGB').resize((A.shape[1]//2,A.shape[0]//2)).save(out+'thin.webp',quality=90,method=5)
    # a sheet to look at
    g=np.array([.33,.36,.42]); m=(B[...,2:]>.5); to(np.where(m,A[...,:3],g)[::1]).resize((cols*S//2,rows*S//2)).save('.work/flower/sheet.jpg',quality=92)
    to(B).resize((cols*S//2,rows*S//2)).save('.work/flower/form.jpg',quality=92)
