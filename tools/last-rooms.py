# The second half of last-rooms.mjs: from what was scanned to the two pictures the last carriage reads
import sys,os,json,numpy as np;from PIL import Image
from scipy.ndimage import median_filter
O=sys.argv[1]
for k in map(int,sys.argv[2:]):
    j=json.load(open(f'.work/last-rooms/{k}.json'));N,H=j['N'],j['H'];c=np.fromfile(f'.work/last-rooms/{k}.col','u1').reshape(H,N,3);d=np.fromfile(f'.work/last-rooms/{k}.far','<f4').reshape(H,N)
    c=np.round(c.reshape(H//2,2,N//2,2,3).astype('f4').mean((1,3))).astype('u1');d=d.reshape(H//2,2,N//2,2).min((1,3));H//=2;N//=2
    Image.fromarray(c).save(O+f'room-{k}.webp',quality=80,method=6)
    t=(np.arange(H)+.5)/H*2*np.pi;w=np.abs(t-1.5*np.pi)<.30;far0=d.copy();d[w]=np.maximum(d[w],(1.5/np.abs(np.sin(t[w])))[:,None])   # nothing stands in his way
    # what is open to the sky: whatever is far away, and overhead the panes and the slit that let the day in
    o=(d>12).astype('f4')
    if k in(3,4,7):
        l=c.astype('f4')@np.array([.3,.59,.11]);up=(np.sin(t)>.60)[:,None];o=np.maximum(o,np.clip((l-(205 if k==3 else 190))/30,0,1)*up*(d>.9))
        if k==7:   # the balcony: the pale of the sky between the trees and the grass
            f=c.astype('f4');side=(np.abs(t-np.pi)<.95)[:,None]&(np.arange(N)>N*.71)[None,:];o=np.maximum(o,np.clip((l-150)/40,0,1)*side*(f[...,2]>=f[...,1]-4)*(d>2.2))
    M=N//2+1;half=lambda a,f:f(np.pad(a,((0,0),(0,2*M-N)),mode='edge').reshape(H//2,2,M,2),(1,3))
    o=np.round(half(o,np.mean)*255).astype('u1')&0xf8
    d=np.clip(d,.45,9.);d=half(d,np.min);q=np.round(np.log2(d/.45)/np.log2(20)*4095).astype('u2')
    a=np.stack([q>>4,(q&15)<<4,o],-1).astype('u1');Image.fromarray(a).save(O+f'room-{k}-far.webp',lossless=True,method=6)
    del c;os.remove(f'.work/last-rooms/{k}.col');os.remove(f'.work/last-rooms/{k}.far')   # a hundred megabytes each
