import numpy as np, cv2
np.seterr(over='ignore')
from core import ramp,TILT
from cast2 import h01
T=24; D=24; TH=42; TOP=12                     # tile 24 wide; sprite 42 tall, drawn 12 px above the grid line
RK=ramp('141226 26233e 3b385c 55517c 746f9a 9891b4 beb5c8 e4d8d0',8); GR=ramp('102a34 1c463e 2f6a46 4c924c 78b850 aed65e e2f08c',8)
PK=ramp('5e2448 a03c6c d86a90 f6a6b0 ffdcd4',8); LC=ramp('343c40 566258 7f8c68 aab582 d6dcaa',8); BK=ramp('0e0d1e 191832 262546 35345c 474674',8)
MATS={1:RK,2:GR,3:PK,4:LC,5:BK}
R=T/2/np.sqrt(3); RS=1.5*R; CWD=T/2; PER=4*T; NCOL=PER//(T//2)
def hexcell(x,y):
    best=None; al=[]
    r0=np.floor(y/RS).astype(int)
    for dr in (-1,0,1,2):
        r=r0+dr; ox=np.where(r%2==0,CWD/2,0.); c=np.floor((x-ox)/CWD+.5).astype(int); cx=c*CWD+ox; cy=r*RS; d=(x-cx)**2+(y-cy)**2
        for q in (-CWD,0,CWD): al.append((x-cx-q)**2+(y-cy)**2)
        if best is None: best=[d,c,r,cx,cy]
        else:
            m=d<best[0]
            for i,v in enumerate((d,c,r,cx,cy)): best[i]=np.where(m,v,best[i])
    a=np.sort(np.stack(al),0); return best[1:]+[(a[1]-a[0])/(2*CWD)]
CUT=np.array([5,4,3,2,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,2,3,3,4])
def voxtile(mask,px,pz,moss=True,deep=False,seed=3):
    up,rt,dn,lf=[bool(mask&b) for b in (1,2,4,8)]; h=lambda *a:h01(*np.broadcast_arrays(*a,0)[:-1])
    ix=np.arange(T); jy=np.arange(D); X,Y=np.meshgrid(px*T+ix,jy-D//2,indexing='ij'); c,r,cx,cy,eg=hexcell(X+.5,Y+.5+1.0); cm=c%NCOL; dx=X+.5-cx; dy=Y+.5+1-cy
    lz=np.arange(T); E=lambda a:a[...,None]; Z=pz*T+lz[None,None,:]; zt=T-1-lz[None,None,:]; zb=lz[None,None,:]
    pick=h(cm,r,seed+1); LN=np.where(pick<.35,16,np.where(pick<.7,24,12)); off=(h(cm,r,seed+2)*24).astype(int); zz=(Z+E(off))%PER; seg=zz//E(LN); zs=zz%E(LN)
    tint=np.where(h(cm,r,seed+3)<.24,1,0)-np.where(h(cm,r,seed+4)<.28,1,0); stint=np.where(h(E(cm),E(r),seg,seed+5)<.22,1,0)-np.where(h(E(cm),E(r),seg,seed+6)<.18,1,0)
    left=E(dx<0); u=np.where(dx<0,dx+CWD/2,CWD/2-dx)          # 0 at the column's side seams
    t=np.where(left,4.05,2.45)+E(tint)*.62+stint*.55-np.clip((zt-10)*.018,0,.4)
    t=t-np.where(E((u<1)&(dx>0)),.9,0)+np.where(E((u<1)&(dx<0)),.7,0)
    # joints between blocks: dark line, lit lip under it, chipped corners
    ch=h(E(cm),E(r),seg,seed+7); t=t-np.where(zs==0,1.8,0); t=t+np.where((zs==E(LN)-1)&left,1.1,np.where(zs==E(LN)-1,.6,0))
    chip=(ch<.30)&(zs<3)&(E(np.abs(dx-3.2))<(3-zs)*1.0); chip2=(ch>.74)&(zs>E(LN)-4)&(E(np.abs(dx+3.4))<(zs-E(LN)+4)*.9); t=t-np.where(chip,1.5,0)-np.where(chip2,1.2,0)
    ck=h(E(cm),E(r),seg,seed+8); cz=3+(ck*97%1)*(E(LN)-7); sl=np.where(ck<.07,.8,-.6); line=np.floor((E(dx)+1.0)*sl)+cz; crack=(ck<.15)&(np.abs(zs-line)<.6)&(E(np.abs(dx))<4.4); under=(ck<.15)&(np.abs(zs-line+1)<.6)&(E(np.abs(dx))<4.4); t=t-np.where(crack,1.7,0)+np.where(under,.6,0)
    M=np.ones((T,D,T),int); solid=np.ones((T,D,T),bool); NR=np.zeros((T,D,T,3)); NR[...,0]=np.where(left,-.5,.5); NR[...,1]=.866
    lx=ix[:,None]; cut=CUT[None,:]
    if not lf: ex=(h(E(cm*0+7),E(r*0),(Z//7),seed+9)<.4)*1; solid&=~(E(lx)<E(cut)+ex); t=t+np.where(E(lx<4),1.0,0)
    if not rt: ex=(h(E(cm*0+9),E(r*0),(Z//7),seed+10)<.4)*1; solid&=~(E(lx)>=T-E(cut)-ex); t=t-np.where(E(lx>=T-5),1.1,0)
    if not dn:
        hang=np.clip(h(cm,r,seed+11)*12+np.where(dx<0,-dx,dx)*(.25+.5*h(cm,r,seed+23))+np.where(h(cm,r,seed+24)<.4,(h(X//2,r,seed+25)*3),0)-1.5,0,16).astype(int); solid&=zb>=E(hang); t=np.where(zb<E(hang)+9,np.minimum(t,3.4)-np.where(zb<E(hang)+4,1.3,.4),t)
    drop=np.where(r>=1,(h(cm,r,seed+12)*3.4).astype(int),(h(cm,r,seed+13)*1.6).astype(int))
    if not up:
        solid&=zt>=E(drop); cap=zt==E(drop); tt=np.where(E(eg)>.42,5.2+E((h(cm,r,seed+14)<.5)*.8),3.0)+np.where(E((dx<-2)&(eg>.5)&(dy<2)),.9,0)-E((h(X//2,Y//2,seed+15)<.10)*1.2)
        t=np.where(cap,tt,t); NR[cap]=(0,.25,.97); t=t-np.where((zt>E(drop))&(zt<E(drop)+4),.8,0)
        lic=E(h((X%PER)//5,(Y//4),seed+16)<.06)&cap&E(h(X//2,Y//2,seed+17)<.6); M=np.where(lic,4,M); t=np.where(lic,4+E(h(X//2,Y//2,3)*2),t)
    if deep: t=np.minimum(t*.80-.35,3.2)
    qx,qz=(X%PER),(Z%PER); a_,b_=qx//16,qz//16; has=h(E(a_),E(r*0),b_,seed+18)<.16; px_=a_*16+4+h(a_,r*0,seed+20)[...]*8 if False else E(a_*16+8)+h(E(a_),E(r*0),b_,seed+20)*6-3; pz_=b_*16+8+h(E(a_),E(r*0),b_,seed+21)*6-3; rr_=1.6+2.6*h(E(a_),E(r*0),b_,seed+22); dd=np.hypot(E(qx)-px_,(qz-pz_)*1.15)+1.5*h(E(qx//2),E(r*0),qz//2,seed+19); lic=has&(dd<rr_+.9)&(not deep)&(zt>8); M=np.where(lic,4,M); t=np.where(lic,np.where(left,4.0,2.5)+np.where(dd<rr_-.8,.9,0),t)
    tone=np.clip(np.rint(t),0,7).astype(int); vox=(M,tone,solid,NR); extra=[]
    if not up and moss:
        gx=X%PER; g=(np.sin(2*np.pi*gx/PER*2+1.1)+.8*np.sin(2*np.pi*gx/PER*5+Y*.22)+.5*np.sin(2*np.pi*gx/PER*3-Y*.31+2))>-.95
        ok=np.ones((T,D),bool)
        if not lf: ok&=lx>=cut
        if not rt: ok&=lx<T-cut
        g=g&ok; q=h(gx//2,(Y+40)//2,seed+30); q2=h(gx//6,(Y+42)//5,seed+31); gt=4+np.where(q2<.30,1,0)-np.where(q2>.74,1,0)+np.where(q<.22,1,0)-np.where(q>.84,1,0)-(Y<-8)*1; fl=(h(gx//3,(Y+40)//4,seed+33)<.020)&(gx%3<2)&((Y+40)%4<3)
        for i in range(T):
            for j in range(D):
                if not g[i,j]: continue
                z0=T-1-drop[i,j]
                for z in range(z0,T): solid[i,j,z]=True; M[i,j,z]=2; tone[i,j,z]=gt[i,j]; NR[i,j,z]=(.18*(q[i,j]-.5),.30,.93)
                if fl[i,j]: M[i,j,T-1]=3; tone[i,j,T-1]=5+(Y[i,j]%2)
        # blades over the front lip, and standing up along the back
        for i in range(T):
            xx=int(gx[i,0]); fj=[j for j in range(D) if g[i,j]]
            if not fj: continue
            jf=max(fj); b=xx//2; hb=float(h01(b,0,seed+34)); ln=int(3+hb*6+(4 if h01(b,1,seed+35)<.16 else 0))-(1 if xx%2 else 0)
            for k in range(ln): z=T-1-k; solid[i,jf,z]=True; M[i,jf,z]=2; tone[i,jf,z]=max(0,(5 if k==0 else 4 if k<ln*.45 else 3 if k<ln-1 else 1)-(1 if h01(b,2,seed+36)<.35 and k>0 else 0)); NR[i,jf,z]=(0,.85,.5)
            jb=min(fj); hb=float(h01(b,3,seed+37)); up_=int(1+hb*4.5) if h01(xx//5,4,seed+38)<.62 else 0
            for k in range(up_-(xx%2)): extra.append((i,jb+1,T+k,2,max(1,4-(k<1)+(k>=up_-2)),(0,.6,.7)))
    return vox,extra
def drawtile(mask,px,pz,moss=True,deep=False):
    (M,N,S,NR),extra=voxtile(mask,px,pz,moss,deep); im=np.zeros((TH,T,4),np.uint8); nm=np.zeros((TH,T,3)); nm[...]=(0,.9,.43); sy=np.floor((np.arange(D)-D//2+.5)*TILT).astype(int); base=TOP+T-1; pal=np.stack([MATS[k] for k in range(1,6)])
    for k in range(T):
        for j in range(D):
            s=S[:,j,k]
            if s.any(): r=base-k+sy[j]; im[r,s,:3]=pal[M[s,j,k]-1,N[s,j,k]]; im[r,s,3]=255; nm[r,s]=NR[s,j,k]
    for i,j,z,m,t,n in extra:
        r=base-z+sy[j]
        if 0<=r<TH and im[r,i,3]==0: im[r,i]=(*MATS[m][min(7,t)],255); nm[r,i]=n
    return im,nm
def tileset(moss=True):
    A=np.zeros((16*TH,16*T,4),np.uint8); B=np.zeros((16*TH,16*T,3)); B[...]=(0,.9,.43)
    for m in range(16):
        for k in range(16): a,b=drawtile(m,k%4,k//4,moss); A[m*TH:m*TH+TH,k*T:k*T+T]=a; B[m*TH:m*TH+TH,k*T:k*T+T]=b
    return A,B
def deepset():
    A=np.zeros((TH,16*T,4),np.uint8); B=np.zeros((TH,16*T,3))
    for k in range(16): a,b=drawtile(15,k%4,k//4,False,True); A[:,k*T:k*T+T]=a; B[:,k*T:k*T+T]=b
    return A,B
def stamp(o,im,x,y):
    H,W=o.shape[:2]; h,w=im.shape[:2]; x0,y0=max(0,x),max(0,y); x1,y1=min(W,x+w),min(H,y+h)
    if x1<=x0 or y1<=y0: return
    s=im[y0-y:y1-y,x0-x:x1-x]; a=s[...,3:].astype(int); d=o[y0:y1,x0:x1]; d[...,:3]=(s[...,:3]*a+d[...,:3]*(255-a)+127)//255
    if d.shape[-1]==4: d[...,3]=np.maximum(d[...,3],s[...,3])
def drawmap(o,mp,ts,deep,ox=0,oy=0):
    H=len(mp); W=len(mp[0]); g=lambda x,y:mp[min(max(y,0),H-1)][min(max(x,0),W-1)]=='#' if y>=0 else False
    for y in range(H-1,-1,-1):
        for x in range(W):
            if not g(x,y): continue
            m=(1 if g(x,y-1) else 0)|(2 if g(x+1,y) else 0)|(4 if g(x,y+1) else 0)|(8 if g(x-1,y) else 0); k=(x%4)+((H-1-y)%4)*4; in_=m==15 and all(g(x+a,y+b) for a in(-1,0,1) for b in(-1,0,1))
            stamp(o,deep[:,k*T:k*T+T] if in_ else ts[m*TH:m*TH+TH,k*T:k*T+T],x*T+ox,y*T-TOP+oy)
if __name__=='__main__':
    import time; t=time.time(); ts,_=tileset(); dp,_=deepset(); np.save('/tmp/ts.npy',ts); np.save('/tmp/dp.npy',dp); print(time.time()-t)
    mp=[".........","..###....",".........","#........","##....###","###...###"]
    o=np.zeros((6*T+8,9*T,4),np.uint8); o[:]=(168,206,214,255); drawmap(o,mp,ts,dp); cv2.imwrite('/tmp/w1.png',cv2.resize(o[...,[2,1,0]],None,fx=7,fy=7,interpolation=0))
