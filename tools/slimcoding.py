"""The writing side of src/packed.js. Everything here is undone there to the last bit, except 'fixed'."""
import json,struct,zlib
import numpy as np

def deflated(b):return zlib.compress(bytes(b),9)

def _grid(v):
    """v: z,y,x of bytes. How far each point is from what the ones before it lead one to expect."""
    q=v.astype(np.int32);e=np.zeros_like(q);a=np.pad(q,((1,0),(1,0),(1,0)))
    x,y,z=a[1:,1:,:-1],a[1:,:-1,1:],a[:-1,1:,1:];xy,xz,yz,c=a[1:,:-1,:-1],a[:-1,1:,:-1],a[:-1,:-1,1:],a[:-1,:-1,:-1]
    flat=lambda l,u,b:np.clip(l+u-b,np.minimum(l,u),np.maximum(l,u))
    e[:]=np.clip(x+y+z-xy-xz-yz+c,np.minimum(np.minimum(x,y),z),np.maximum(np.maximum(x,y),z))
    e[0]=flat(x[0],y[0],xy[0]);e[:,0]=flat(x[:,0],z[:,0],xz[:,0]);e[0,0]=x[0,0]
    return ((q-e)&255).astype(np.uint8).tobytes()

def _apart(a):
    a=a.astype(np.int32).copy();g=a[...,1].copy();a[...,0]-=g-128;a[...,2]-=g-128;return (a&255).astype(np.uint8)

class Slim:
    """Parts are added in the order in which they lie in the file."""
    def __init__(s):s.parts=[];s.body=[];s.size=0
    def _add(s,part,body,size):s.parts.append(part);s.body.append(body);s.size+=size
    def raw(s,b):
        b=bytes(b)
        if b:s._add(['raw',len(b)],b,len(b))
    def list(s,a):
        """entries × bytes. Colours go in with or without green taken off, whichever is shorter."""
        a=np.frombuffer(np.ascontiguousarray(a).tobytes(),np.uint8).reshape(len(a),-1);n,w=a.shape
        code=lambda q:(np.diff(q.astype(np.int32),axis=0,prepend=0)&255).astype(np.uint8).T.tobytes()
        tries=[(code(a),0)]+([(code(_apart(a)),1)] if w==3 else []);b,g=min(tries,key=lambda t:len(deflated(t[0])))
        if len(deflated(a.tobytes()))<=len(deflated(b)):return s.raw(a.tobytes())
        s._add(['list',n,w]+([1] if g else []),b,a.size)
    def grid(s,a):
        """z,y,x,channels of bytes"""
        a=np.asarray(a,np.uint8);z,y,x,c=a.shape;code=lambda q:b''.join(_grid(q[...,k]) for k in range(c))
        tries=[(code(a),0)]+([(code(_apart(a)),1)] if c==3 else []);b,g=min(tries,key=lambda t:len(deflated(t[0])))
        s._add(['grid',x,y,z,c]+([1] if g else []),b,a.size)
    def fixed(s,a,step):
        """entries × numbers, as 32-bit floats when they come out again; step: how coarse, for each column"""
        a=np.asarray(a,np.float64);lo=a.min(0);step=np.maximum(np.asarray(step,float)*np.ones(a.shape[1]),(a.max(0)-lo)/65535);step=np.where(step>0,step,1)
        q=np.round((a-lo)/step).astype(np.int64);assert q.min()>=0 and q.max()<65536
        d=np.diff(q,axis=0,prepend=0)&65535;b=b''.join((d[:,k]&255).astype(np.uint8).tobytes()+(d[:,k]>>8).astype(np.uint8).tobytes() for k in range(a.shape[1]))
        s._add(['fixed',len(a),lo.tolist(),step.tolist()],b,4*a.size)
    def noise(s,x,y,z,cells,channel):s.parts.append(['noise',x,y,z,cells,channel])
    def bytes(s):
        head=json.dumps({'size':s.size,'parts':s.parts},separators=(',',':')).encode()
        return b'slim'+struct.pack('<I',len(head))+head+deflated(b''.join(s.body))
