"""Paper that has really been folded. A sheet is reflected in one plane after another until it fits a fist: every
reflection keeps all lengths, so what is left is what a crushed sheet is made of, flat pieces between straight, sharp
creases. trauma_sew.py runs it and keeps the results."""
import numpy as np
def split(P,U,F,n,d):
    """cut the triangles along the plane n.p=d; U travels with P"""
    s=P@n-d;s[np.abs(s)<1e-7]=1e-7;c=s[F]>0;k=c.sum(1);keep=F[(k==0)|(k==3)];out=[keep];P=list(P);U=list(U);new={}
    def mid(a,b):
        q=(min(a,b),max(a,b))
        if q not in new:t=s[q[0]]/(s[q[0]]-s[q[1]]);new[q]=len(P);P.append(P[q[0]]+(P[q[1]]-P[q[0]])*t);U.append(U[q[0]]+(U[q[1]]-U[q[0]])*t)
        return new[q]
    add=[]
    for f,cc,kk in zip(F,c,k):
        if kk in(0,3):continue
        i=int(np.argmax(cc if kk==1 else ~cc));a,b,e=int(f[i]),int(f[(i+1)%3]),int(f[(i+2)%3]);x,y=mid(a,b),mid(a,e);add+=[(a,x,y),(x,b,e),(x,e,y)]
    return np.array(P),np.array(U),np.concatenate([keep,np.array(add,int).reshape(-1,3)]) if add else keep
def fold(seed,w=.15,h=.21,R=.034,steps=12):
    """-> P (crushed), U (flat, metres), F"""
    q=np.random.default_rng(seed);a,b=np.meshgrid(np.linspace(-.5,.5,3)*w,np.linspace(-.5,.5,4)*h,indexing='ij');U=np.stack([a.ravel(),b.ravel()],1);i,j=np.mgrid[:2,:3];v=(i*4+j).ravel();F=np.concatenate([np.stack([v,v+4,v+5],1),np.stack([v,v+5,v+1],1)])
    P=np.stack([U[:,0],0*U[:,0],U[:,1]],1)+q.normal(0,1e-5,(len(U),3))
    # first bends, small ones: the sheet stops being flat before the hand closes
    for k in range(steps):
        n=q.normal(size=3);n/=np.linalg.norm(n);c=P.mean(0);s=(P-c)@n;top=s.max();lim=R*q.uniform(.80,1.06)
        if top<=lim*1.02:continue
        d=max(lim,top*q.uniform(.42,.72));P,U,F=split(P,U,F,n,c@n+d);s=P@n-(c@n+d);t=np.where(s>0,2*s,0);P=P-t[:,None]*n
    # and closed: whatever still sticks out goes in
    for k in range(90):
        r=np.linalg.norm(P-P.mean(0),axis=1);i=int(r.argmax())
        if r[i]<R*1.16:break
        n=(P[i]-P.mean(0))/r[i];n=n+q.normal(0,.22,3);n/=np.linalg.norm(n);d=R*q.uniform(.84,1.05);c=P.mean(0);P,U,F=split(P,U,F,n,c@n+d);s=P@n-(c@n+d);P=P-np.where(s>0,2*s,0)[:,None]*n
    return P-P.mean(0),U,F
def outside(P,F,dirs=70,seed=1):
    """which triangles can be seen from anywhere, and from which side"""
    from mathutils.bvhtree import BVHTree
    t=BVHTree.FromPolygons(P.tolist(),F.tolist());q=np.random.default_rng(seed);D=q.normal(size=(dirs,3));D/=np.linalg.norm(D,axis=1,keepdims=True);T=P[F];N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);A=np.linalg.norm(N,axis=1);N/=np.maximum(A,1e-12)[:,None];see=np.zeros((len(F),2),int);W=[(1/3,1/3,1/3),(.7,.15,.15),(.15,.7,.15),(.15,.15,.7)]
    for w in W:
        C=np.einsum('i,nij->nj',np.array(w),T)
        for i in range(len(F)):
            if A[i]<1e-9:continue
            for d in D:
                s=d@N[i]
                if abs(s)<.08:continue
                if see[i].max()<9 and t.ray_cast((C[i]+d*2e-5).tolist(),d.tolist(),1.)[0] is None:see[i,0 if s>0 else 1]+=1
    return see
def ball(seed,**k):
    """-> corners [n,3,3], normals [n,3], flat uv [n,3,2]: only what the eye can reach"""
    P,U,F=fold(seed,**k);see=outside(P,F);on=see.sum(1)>2;F=F[on];see=see[on];T=P[F];N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);N/=np.linalg.norm(N,axis=1,keepdims=True);N*=np.where(see[:,:1]>=see[:,1:],1,-1);return T,N,U[F]
