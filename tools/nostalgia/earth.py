# The earth outside the window, made small. python tools/nostalgia/earth.py <folder with the originals> [out folder]
#   bm9.png, v9.png    NASA GIBS (WMS): BlueMarble_NextGeneration, September; VIIRS SNPP true colour, 7 September 2017; 4096 x 2048
#   water.png          NASA GIBS: MODIS_Water_Mask, 8192 x 4096
#   dem/4_x_y.png      Terrain Tiles on AWS, terrarium, zoom 4 (here from ETOPO1, GMTED2010 and SRTM)
#   BlackMarble_2016_A1_gray.jpg ...   NASA Earth Observatory, Black Marble 2016, 500 m
# out: earth-land.webp (colour of the land), earth-shore.webp (how far it is to the water), earth-height.webp, earth-cloud.webp,
#      earth-lights.bin (one lamp after another)
import sys,os,numpy as np,cv2
from PIL import Image
from scipy.ndimage import distance_transform_edt as far,gaussian_filter as soft,minimum_filter,map_coordinates
Image.MAX_IMAGE_PIXELS=None
src=sys.argv[1].rstrip('/')+'/';out=(sys.argv[2] if len(sys.argv)>2 else 'public/bedroom').rstrip('/')+'/'
only=sys.argv[3] if len(sys.argv)>3 else ''
rgb=lambda f:np.asarray(Image.open(src+f).convert('RGB')).astype(np.float32)/255
W,H=2048,1024;CW=int(os.environ.get('CW','1536'));CQ=int(os.environ.get('CQ','24'))
P=lambda la,lo:np.array([np.cos(np.radians(la))*np.cos(np.radians(lo)),np.cos(np.radians(la))*np.sin(np.radians(lo)),np.sin(np.radians(la))])
pole=np.cross(P(47,-93),P(58,-67));pole/=np.linalg.norm(pole)      # what one goes round; the ground more than 56 degrees from the way is never seen
half=lambda a,k:a.reshape(a.shape[0]//k,k,a.shape[1]//k,k,*a.shape[2:]).mean((1,3))

if only in('','maps'):
    # -- water, and how far it is to the shore, in texels of the small map
    big=np.asarray(Image.open(src+'water.png').convert('RGBA'))[...,3]>127
    n,lab,st,_=cv2.connectedComponentsWithStats(big.astype(np.uint8),connectivity=4);big=st[lab,4]>=24;big&=lab>0       # ponds go, lakes stay
    n,lab,st,_=cv2.connectedComponentsWithStats((~big).astype(np.uint8),connectivity=8);dry=(st[lab,4]>=3)&(lab>0);big=~dry
    pad=64;b=np.concatenate([big[:,-pad:],big,big[:,:pad]],1);sd=(far(~b)-far(b))[:,pad:-pad].astype(np.float32)/4   # + on land
    sd=np.where(sd>0,sd-.125,sd+.125);shore=np.clip(half(sd,4)/7*.5+.5,0,1)
    # -- height
    t=np.concatenate([np.concatenate([np.asarray(Image.open(f'{src}dem/4_{x}_{y}.png').convert('RGB')).astype(np.float32) for x in range(16)],1) for y in range(16)],0)
    z=t[...,0]*256+t[...,1]+t[...,2]/256-32768;la=np.radians(90-(np.arange(H)+.5)/H*180);yy=(1-np.log(np.tan(np.pi/4+np.clip(la,-1.48,1.48)/2))/np.pi)/2*4096
    height=map_coordinates(z,[np.repeat(yy[:,None],W,1),np.repeat((np.arange(W)[None]+.5)*2-.5,H,0)],order=1,mode='nearest');height=np.sqrt(np.clip(height,0,6400)/6400)
    # -- colour of the land; the sea takes the colour of the nearest shore, so that nothing blue leaks in
    bm=half(rgb('bm9.png'),2);land=shore>.56;_,ix=far(~land,return_indices=True);fill=bm[ix[0],ix[1]]
    d=far(~land);k=np.clip(d/10,0,1)[...,None];mean=np.array([.30,.27,.20],np.float32);flat=np.stack([soft(fill[...,c],[6,6],mode=['nearest','wrap']) for c in range(3)],-1)
    bm=np.where(land[...,None],bm,flat*(1-k)+mean*k)
    # -- cloud: what is whiter than the ground under it
    v=rgb('v9.png');g=rgb('bm9.png');vm=v.min(-1);gm=np.stack([soft(g[...,c],3,mode=['nearest','wrap']) for c in range(3)],-1).min(-1)
    sat=v.max(-1)-vm;c=(vm-gm*.9-.055)/(.97-gm*.9);c=np.clip(c,0,1.1)*np.clip(1.25-sat*3.2,0,1)
    lat=90-(np.arange(2048)+.5)/2048*180;L=lat[:,None]
    # the sun in the sea between two passes is not cloud: grey, even, and nothing white near it
    wrap=['nearest','wrap'];floor=soft(minimum_filter(c,size=(17,9),mode=wrap),[8,5],mode=wrap);solid=np.clip((soft(c,9,mode=wrap)-.42)/.2,0,1);trop=np.clip((36-np.abs(L-6))/8,0,1)
    c=np.clip(c-np.minimum(floor*1.15,.6)*trop*(1-solid),0,1.1)
    ice=soft((gm>.62).astype(np.float32),4,mode=wrap)
    # beyond the last pass, and over ice, the weather of the same ocean, turned over
    for s in(1,-1):
        edge=62 if s<0 else 72;row=np.arange(2048);m=np.where(s*lat>edge,(90-s*(2*edge-s*lat))/180*2048-.5,row);mm=map_coordinates(c,[np.repeat(m[:,None],4096,1),(np.arange(4096)[None]+900)%4096+np.zeros((2048,1))],order=1,mode='nearest')
        q=np.clip((s*L-edge+5)/10,0,1);c=c*(1-q)+mm*q
    c=np.clip(c*(1-.45*ice*np.clip((np.abs(L)-58)/6,0,1)),0,1)
    # a map like this has far more texels near the poles than anybody could see, and a part that never comes by
    def fair(a,k=.55):
        n=a.shape[0];la=np.radians(90-(np.arange(n)+.5)/n*180);o=a.copy()
        for y in range(n):
            s=k*(1/max(np.cos(la[y]),.03)-1)
            if s>.35:o[y]=soft(a[y],[s]+[0]*(a.ndim-2),mode='wrap')
        return o
    def seen(a,blank):
        n=a.shape[0];la=np.radians(90-(np.arange(n)+.5)/n*180)[:,None];lo=np.radians((np.arange(2*n)+.5)/n*180-180)[None];q=np.abs(np.cos(la)*np.cos(lo)*pole[0]+np.cos(la)*np.sin(lo)*pole[1]+np.sin(la)*pole[2])
        m=np.clip((np.sin(np.radians(60))-q)/.03,0,1).astype(np.float32);m=m if a.ndim==2 else m[...,None];return a*m+blank*(1-m)
    cloud=cv2.resize(c,(CW,CW//2),interpolation=cv2.INTER_AREA);cloud=seen(fair(np.clip(cloud,0,1)),.4);height=seen(fair(half(height,2)),.1);bm=seen(fair(bm),mean)
    webp=lambda a,n,q:Image.fromarray((np.clip(a,0,1)*255).round().astype(np.uint8)).save(out+n,quality=q,method=6)
    webp(bm,'earth-land.webp',55);webp(seen(shore,0),'earth-shore.webp',45);webp(height,'earth-height.webp',72);webp(cloud,'earth-cloud.webp',CQ)
    for n,x in(('cloud',cloud),):Image.fromarray((np.clip(x,0,1)*255).round().astype(np.uint8)).save(src+'../o-'+n+'.png')

if only in('','lights'):
    # -- lamps: only where it is night, and where one ever looks down
    import numba
    dark=P(38,-152)
    @numba.njit
    def spread(w,r):      # so many lamps that there is as much light as there was, where it was
        h,k=w.shape;o=np.zeros((h,k),np.bool_);e=w.copy()
        for y in range(h):
            for i in range(k):
                x=i if y%2==0 else k-1-i;s=1 if y%2==0 else -1;v=e[y,x]
                if v<=0:continue
                on=v>.5+.35*(r[(y*7919+x*104729)%r.size]-.5);o[y,x]=on;d=v-(1. if on else 0.)
                if 0<=x+s<k:e[y,x+s]+=d*7/16
                if y+1<h:
                    if 0<=x-s<k:e[y+1,x-s]+=d*3/16
                    e[y+1,x]+=d*5/16
                    if 0<=x+s<k:e[y+1,x+s]+=d/16
        return o
    rnd=np.random.default_rng(5).random(1<<20);K=float(os.environ.get('K','.0155'));pts=[]
    for name,la0,lo0 in(('A1',90,-180),('B1',90,-90),('A2',0,-180),('B2',0,-90),('D1',90,90),('D2',0,90)):
        g=np.asarray(Image.open(src+f'BlackMarble_2016_{name}_gray.jpg').convert('L')).astype(np.float32)/255
        base=cv2.blur(cv2.erode(cv2.resize(g,(2700,2700),interpolation=cv2.INTER_AREA),np.ones((9,9))),(15,15));g=np.clip(g-cv2.resize(base,(21600,21600))*.9-.05,0,1)
        F=g**2.;w=(K*F**.55).astype(np.float32);w[F<.0016]=0
        la=la0-(np.arange(21600)+.5)/240;w*=np.cos(np.radians(la))[:,None].astype(np.float32)
        o=spread(w,rnd);y,x=np.nonzero(o);b=cv2.blur(F,(3,3))[y,x];lat=la0-(y+rnd[(y*31+x*17)%rnd.size])/240;lon=lo0+(x+rnd[(y*13+x*57)%rnd.size])/240
        p=np.stack([np.cos(np.radians(lat))*np.cos(np.radians(lon)),np.cos(np.radians(lat))*np.sin(np.radians(lon)),np.sin(np.radians(lat))],-1)
        see=(p@dark>np.cos(np.radians(98)))&(np.abs(p@pole)<np.sin(np.radians(56)));pts.append(np.stack([lat[see],lon[see],b[see]],-1));print(name,see.sum())
    a=np.concatenate(pts);a=a[a[:,2]>.0009];iy=np.floor(90-a[:,0]).astype(int);ix=np.floor(a[:,1]+180).astype(int);key=iy*360+ix
    v=np.clip(np.round(np.clip(a[:,2],0,1)**.25*255),1,255).astype(np.uint8);fy=np.clip((90-a[:,0]-iy)*256,0,255).astype(np.uint8);fx=np.clip((a[:,1]+180-ix)*256,0,255).astype(np.uint8)
    order=np.lexsort((fx,fy,key));key,fy,fx,v=key[order],fy[order],fx[order],v[order];ks,n=np.unique(key,return_counts=True)
    # so many squares; which, and how many lamps in each; then down, across, how bright
    raw=b''.join([np.array([len(ks)],'<u2').tobytes(),ks.astype('<u2').tobytes(),n.astype('<u2').tobytes(),fy.tobytes(),fx.tobytes(),v.tobytes()])
    open(out+'earth-lights.bin','wb').write(raw);print(len(v),'lamps',len(raw),'bytes')
    S=np.zeros((1200,1800),np.float32);q=(a[:,0]>15)&(a[:,0]<55)&(a[:,1]>-125)&(a[:,1]<-65);np.add.at(S,(((55-a[q,0])*30).astype(int),((a[q,1]+125)*30).astype(int)),a[q,2]);Image.fromarray((np.clip(S*1.6,0,1)**.45*255).astype(np.uint8)).save(src+'../o-lights.png')
for f in('earth-land.webp','earth-shore.webp','earth-height.webp','earth-cloud.webp','earth-lights.bin'):
    if os.path.exists(out+f):print(f,os.path.getsize(out+f))
