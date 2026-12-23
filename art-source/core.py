import numpy as np, ctypes, os
from math import sin,cos,pi
_L=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'march.so')); FP=ctypes.POINTER(ctypes.c_float)
TILT=0.5; SC=1.5; LIGHT=np.array([-0.40,0.58,0.71]); LIGHT=(LIGHT/np.linalg.norm(LIGHT)).astype(np.float32); VIEW=np.array([0,1,TILT])/np.hypot(1,TILT)
def hexs(s): return np.array([[int(h[i:i+2],16) for i in (0,2,4)] for h in s.split()],float)
def rotm(yaw=0,pitch=0,roll=0):
    cy,sy=cos(yaw),sin(yaw); cp,sp=cos(pitch),sin(pitch); cr,sr=cos(roll),sin(roll)
    return np.array([[cy,-sy,0],[sy,cy,0],[0,0,1]])@np.array([[cp,0,sp],[0,1,0],[-sp,0,cp]])@np.array([[1,0,0],[0,cr,-sr],[0,sr,cr]])
def ramp(s,n=7):
    c=hexs(s); t=np.linspace(0,len(c)-1,n); a=np.clip(t.astype(int),0,len(c)-2); f=(t-a)[:,None]; return np.rint(c[a]*(1-f)+c[a+1]*f).astype(np.uint8)
class Body:
    """shapes: ell(ipsoid) cap(sule) box tor(us). g = blend group: shapes in a group melt together by k."""
    def __init__(s): s.p=[]; s.pts={}; s.eyes=[]
    def _a(s,ty,m,g,k,a,b,r,R,bias,paint): s.p.append([ty,m,g,k,np.array(a,float),np.array(b,float),np.array(r,float),np.eye(3) if R is None else R,bias,paint]); return s
    def ell(s,c,r,m,g=0,k=0,R=None,bias=0,paint=None): return s._a(0,m,g,k,c,(0,0,0),r,R,bias,paint)
    def cap(s,a,b,ra,rb,m,g=0,k=0,bias=0,paint=None): return s._a(1,m,g,k,a,b,(ra,rb,0),None,bias,paint)
    def box(s,c,h,r,m,g=0,k=0,R=None,bias=0,paint=None): return s._a(2,m,g,k,c,(r,0,0),h,R,bias,paint)
    def tor(s,c,rx,ry,t,m,g=0,k=0,R=None,bias=0,paint=None): return s._a(3,m,g,k,c,(0,0,0),(rx,t,ry),R,bias,paint)
    def xf(s,R,t=(0,0,0),pv=(0,0,0)):
        pv=np.array(pv,float); t=np.array(t,float); f=lambda q:R@(q-pv)+pv+t
        for a in s.p:
            a[4]=f(a[4]); 
            if a[0]==1: a[5]=f(a[5])
            else: a[7]=R@a[7]
        s.pts={k:f(v) for k,v in s.pts.items()}; s.eyes=[(f(p),R@n,sd) for p,n,sd in s.eyes]; return s
    def join(s,o): s.p+=o.p; s.pts.update(o.pts); s.eyes+=o.eyes; return s
    def view(s,yaw):
        """turn into screen space: x right, y toward the viewer, z up"""
        c,q=cos(yaw),sin(yaw); return np.array([[c,q,0],[q,-c,0],[0,0,1]])
def pack(body,V):
    P=sorted(range(len(body.p)),key=lambda i:body.p[i][2]); A=np.zeros((len(P),24),np.float32); order=[]
    for j,i in enumerate(P):
        ty,m,g,k,a,b,r,R,bias,paint=body.p[i]; A[j,0:4]=ty,m,g,k; A[j,4:7]=V@a; A[j,7:10]=V@b if ty==1 else b; A[j,10:13]=r; A[j,13:22]=(V@R).ravel(); A[j,22]=bias; order.append(i)
    return A,order
def cast(body,yaw,W,H,ax,ay,ss=3,sc=None):
    V=body.view(yaw); A,order=pack(body,V); out=np.zeros((H*ss,W*ss,9),np.float32)
    A23=np.ascontiguousarray(A[:,:23]); _L.render(A23.ctypes.data_as(FP),len(A),W,H,ctypes.c_float(sc or SC),ctypes.c_float(ax),ctypes.c_float(ay),ss,ctypes.c_float(TILT),LIGHT.ctypes.data_as(FP),out.ctypes.data_as(FP))
    return out,order,V,A
