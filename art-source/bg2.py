from props2 import *; import cv2
CL=ramp('8fb6cc b2d0dc cfe3e6 e6efe8 f8f6ea fffdf6',7); CLE=ramp('6e5486 94688e bc7c90 de9a92 f6bf9c ffe0b4',7)
SK=ramp('2562a0 3a80b8 58a0ca 7cbcd4 a0d2da c4e2da e4ecd6 f8e6c0',26); SKE=ramp('1d2550 33346e 543f82 7c4c8c a65d8c cc7688 e8997f f8c084 fde0a0',26)
def cloud(seed,big=1.0,pal=CL):
    rng=np.random.RandomState(seed); b=Body(); L=rng.uniform(17,27)*big; n=int(15*big+6); peak=rng.uniform(-.35,.35)
    for i in range(n):
        u=rng.uniform(-1,1); e=max(.12,1-abs(u-peak*.6)**1.6); r=rng.uniform(3.4,6.6)*big*(.45+.62*e); z=rng.uniform(0,1)**1.2*9.5*big*e; b.ell((u*L,rng.uniform(-4,4)*big,z+r*.35),(r*1.12,r,r*.92),0,g=0,k=1.1)
    for u in np.linspace(-.92,.92,7): b.ell((u*L,0,1.2),(5.4*big,3.6*big,2.0*big),0,g=0,k=1.6)
    w=int(L*2*SC+34*big); h=int(34*big*SC*.92+8); ft=(w//2,h-9); o,order,V,_=cast(b,0,w,h,*ft); hit=o[...,0]>=0; n_=o[...,4:7]; z=o[...,3]
    t=.10+.60*np.clip(n_@LIGHT,0,1)*(.35+.65*o[...,8])+.26*(.5+.5*n_[...,2])+.12*o[...,7]; t=t-.22*np.clip((2.2-z)/3.5,0,1)
    vis,m,tt,gg,d,nn=compose(o,hit,t,np.where(hit,0,-1),np.zeros(hit.shape,int),3,w,h); tone=tidy(np.digitize(tt,[.26,.40,.53,.66,.78,.90]),m,vis,3); im=np.zeros((h,w,4),np.uint8); im[vis,:3]=pal[tone[vis]]; im[vis,3]=255
    ys=np.nonzero(vis.any(1))[0]; xs=np.nonzero(vis.any(0))[0]; return im[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]
def clouds(pal=CL,w=720,h=150):
    im=np.zeros((h,w,4),np.uint8); L=[(1,1.15,40,20),(5,.62,190,78),(2,.85,300,8),(9,.50,415,70),(3,1.30,470,34),(7,.55,640,96),(12,.42,120,112),(14,.7,560,4)]
    for s,b,x,y in sorted(L,key=lambda q:q[1]):
        c=cloud(s,b,pal)
        for yy in range(c.shape[0]):
            if y+yy>=h: break
            k=np.nonzero(c[yy,:,3])[0]; im[y+yy,(x+k)%w]=c[yy,k]
    return im
def sky(pal=SK,w=480,h=1080):
    y,x=np.mgrid[0:h,0:w]; q=2*pi*x/w; n=len(pal); v=(y/h)*(n+.3)-.15+.16*np.sin(q+y*.012)+.10*np.sin(2*q-y*.02+1)+.06*np.sin(5*q+y*.05)
    # thin high cirrus: long whole-step streaks
    rng=np.random.RandomState(5)
    for i in range(46):
        cy=rng.uniform(.18,.86)*h; cx=rng.uniform(0,w); L=rng.uniform(40,150); t=rng.uniform(1.0,3.4); dx=((x-cx+w/2)%w)-w/2; yy=cy+5*np.sin(dx*.018+i)+dx*.03; v=np.where((np.abs(y-yy)<t*(1-(dx/L)**2))&(np.abs(dx)<L),v+1.0,v)
    im=np.zeros((h,w,4),np.uint8); im[...,:3]=pal[np.clip(np.floor(v).astype(int),0,n-1)]; im[...,3]=255; return im
def stackrock(seed,wid,hei,arch=False):
    rng=np.random.RandomState(seed); b=Body(); cw=3.5; nx=int(wid/cw); rows=3; gi=0; RT=rotm(pi/4)
    for j in range(rows):
        for i in range(-nx,nx+1):
            x=(i+(j%2)*.5)*cw; y=(j-1)*cw*.95; u=x/(wid+.1)
            if abs(u)>1: continue
            top=hei*(1-abs(u)**2.6*.72)*(1-.05*rng.randint(0,4))*(1-.03*j)-(rng.rand()<.12)*hei*.12; lo=-8
            if arch and abs(u-.28)<.26: lo=hei*(.50-.9*(abs(u-.28)/.26)**2*.5); lo=max(lo,-8)
            if top-lo<4: continue
            m=M['rock']; b.box((x,y,(top+lo)/2),(cw*.60,cw*.60,(top-lo)/2),.35,m,g=100+i+nx,R=RT,paint=lambda q,m,t,s=rng.uniform(0,9):(m,t-.12*(((q[:,2]*.085+s)%1)<.06)+.0)); b.box((x,y,top-.25),(cw*.66,cw*.66,.95),.4,M['grass'],g=100+i+nx,R=RT,bias=.6)
    return b
def far(items,haze,w=720,h=300,pal=SK,sc=1.5,lvl=.60):
    im=np.zeros((h,w,4),np.uint8); hz=pal[int(len(pal)*lvl)].astype(float); hz2=pal[int(len(pal)*.80)].astype(float)
    for seed,wid,hei,cx,arch in items:
        b=stackrock(seed,wid,hei,arch); W_=int(wid*2*SC+24); H_=int(hei*SC+26); a,_=draw(b,0,W_,H_,(W_//2,H_-10),ex=.90,outline=False); v=a[...,3]>0
        yy=np.arange(H_)[:,None]/H_; k=np.clip(haze+.30*np.floor(np.clip((yy-.45)/.55,0,1)*6)/6,0,.96)[...,None]; c=a[...,:3]*(1-k)+(hz*(1-yy[...,None])+hz2*yy[...,None])*k; c=np.rint(c/4)*4
        for r in range(H_):
            y=h-H_+r+8
            if 0<=y<h: q=np.nonzero(v[r])[0]; im[y,(cx-W_//2+q)%w,:3]=np.clip(c[r,q],0,255); im[y,(cx-W_//2+q)%w,3]=255
    return im
FAR=[(3,20,96,70,False),(5,13,60,150,False),(8,26,118,300,True),(4,15,74,400,False),(9,20,88,520,False),(12,12,52,610,False),(13,24,106,680,False)]; NEAR=[(21,34,150,120,True),(25,22,92,330,False),(29,38,132,560,False)]
SEA=ramp('0c2442 123a5c 1c5674 2c7890 4a9ca4 7cc2ba b8e2d2 f0fbee',9)
def sea(f,n=12,w=96,h=84):
    y,x=np.mgrid[0:h,0:w].astype(float); p=2*pi*f/n; q=2*pi*x/w; d=(y+3)/h; k=np.log(d*9+1)*9
    v=np.sin(2*q+k*2.1+p)+.8*np.sin(3*q-k*3.1-p+1)+.7*np.sin(q+k*4.4+2*p)+.45*np.sin(5*q+k*5.2-2*p+2); base=5.3-5.0*np.clip(d,0,1)**.55
    t=base+np.where(v>1.05,1,0)+np.where(v>1.75,1.3,0)+np.where(v>2.3,1.2,0)-np.where(v<-1.15,1,0)-np.where(v<-2.0,.6,0); t[0]=6; t[1]=np.where(v[1]>.2,6,5)
    im=np.zeros((h,w,4),np.uint8); im[...,:3]=SEA[np.clip(np.rint(t),0,8).astype(int)]; im[...,3]=255; return im
def wave(f,n=12,w=96,h=52):
    """the near water, with a foam crest; you see a little of the rock through it"""
    p=2*pi*f/n; im=np.zeros((h,w,4),np.uint8)
    for x in range(w):
        q=2*pi*x/w; top=5+2.0*sin(2*q+p)+1.2*sin(3*q-p+1); th=2.4+1.5*sin(4*q+p*2)+1.0*sin(7*q-p); 
        for y in range(h):
            r=y-top
            if r<0: continue
            v=sin(2*q+y*.33+p)+.8*sin(3*q-y*.22-p)+.6*sin(5*q+y*.5+2*p); t=8 if r<th*.55 else 6 if r<th else 4 if r<th+1.2 else 3.3-r*.055+(v>1.15)+(v>1.8)-(v<-1.3); im[y,x]=(*SEA[int(np.clip(round(t),0,8))],255 if r<th+1.2 else 226)
    return im
def splash(f,n=12,w=80,h=80):
    im=np.zeros((h,w,4),np.uint8); t=(f+.5)/n; rng=np.random.RandomState(4); base=h-14; F=np.zeros((h,w)); yy,xx=np.mgrid[0:h,0:w]+.5
    for i in range(54):
        a=rng.uniform(-1,1); v0=rng.uniform(.5,1.2)*(1-.35*abs(a)); x=w/2+a*34*t*(1.1-.2*t); y=base-(v0*150*t-165*t*t); r=(rng.uniform(1.2,3.6))*(1-t)**.55*(1.25-.35*abs(a))
        if y<base+1 and r>.45: F=np.maximum(F,1-np.hypot(xx-x,(yy-y)*.85)/r)
    if t<.60:
        H_=40*sin(min(1,t/.5)*pi*.62)*(1-.5*max(0,t-.35)/.25)
        for k in range(26): u=k/25; y=base-H_*u; r=(1-u)**.8*8.5*(1-.55*t)+1.1; F=np.maximum(F,1-np.hypot(xx-(w/2+1.4*sin(k*.8+f)),yy-y)/r)
    F=np.where(yy>base+2,0,F); v=F>0; up=np.roll(F,(2,1),(0,1)); tone=np.where(up<=0,8,np.where(F>.45,6,np.where(up>F+.18,7,5))); im[v,:3]=SEA[tone[v]]; im[v,3]=255
    for k in range(3):
        g=t*1.05-.12*k
        if g<=0 or g>1: continue
        rx=8+30*g**.75; ry=rx*.27; e=np.abs(np.hypot((xx-w/2)/rx,(yy-base-2)/ry)-1)*rx; br=np.sin(np.arctan2(yy-base-2,(xx-w/2)*.27)*9+k*2)>-.9+1.7*g; m=(e<1.7*(1-g)+.5)&br&~v; im[m,:3]=SEA[7 if k else 8]; im[m,3]=255
    return im
DU=ramp('6f6a88 9c97ac c6c2c8 e6e2da fbf8ea',5)
def dust(f,n=8,w=60,h=26):
    im=np.zeros((h,w,4),np.uint8); t=(f+.4)/n; rng=np.random.RandomState(2); F=np.zeros((h,w)); yy,xx=np.mgrid[0:h,0:w]+.5
    for i in range(16):
        s=-1 if i%2 else 1; x=w/2+s*(4+rng.uniform(5,20)*t**.6); y=h-5-rng.uniform(0,11)*t**.8; r=rng.uniform(2.4,4.8)*(1-t)**.7*min(1,.5+t*4); 
        if r>.6: F=np.maximum(F,1-np.hypot(xx-x,(yy-y)*1.1)/r)
    v=F>0; up=np.roll(F,(2,1),(0,1)); tone=np.where(up<=0,4,np.where(F>.4,3,2)); lo=np.roll(F,(-2,0),(0,1))<=0; tone=np.where(lo&(up>0),1,tone); im[v,:3]=DU[tone[v]]; im[v,3]=255; return im
def flash(f,n=6,w=36):
    im=np.zeros((w,w,4),np.uint8); t=f/(n-1)
    for i in range(10):
        a=2*pi*i/10+.15; r0=3+12*t; r1=r0+6*(1-t)+1
        for r in np.arange(r0,r1,.4):
            x,y=int(w/2+r*cos(a)),int(w/2+r*sin(a)); c=(255,255,255) if t<.35 else (255,238,170) if t<.75 else (226,180,110)
            for d in ((0,0),(1,0)) if i%2==0 and t<.6 else ((0,0),): im[y+d[1],x+d[0]]=(*c,255)
    return im
def sparkle(f,n=8):
    im=np.zeros((24,24,4),np.uint8); k=[2,4,7,9,8,5,3,1][f]
    for i in range(k+1):
        c=(255,255,246) if i<k*.6 else (255,226,120) if i<k else (246,168,64)
        for dx,dy in ((i,0),(-i,0),(0,i),(0,-i)): im[12+dy,12+dx]=(*c,255)
        if i<k*.42:
            for dx in(-1,1):
                for dy in(-1,1): im[12+dy*i,12+dx*i]=(*c,255)
    return im
RP=RAMPS[MID['rope']]
def net():
    out=[]
    for kind in range(3):
        im=np.zeros((T_,T_+8,4),np.uint8); ox=4
        def px(x,y,c):
            if 0<=x<T_+8 and 0<=y<T_: im[y,x]=(*c,255)
        for y in range(T_):
            for x in range(T_):
                a,b=(x+y)%12,(x-y)%12
                if a in(2,) or b in(10,): 
                    if im[y,x+ox,3]==0: px(x+ox,y,(26,24,48))
                if a in(0,1): px(x+ox,y,RP[4 if (x//2)%2 else 3] if a==0 else RP[2])
                if b in(0,11): px(x+ox,y,RP[5 if (y//2)%2 else 4] if b==0 else RP[2])
        for y in range(T_):
            for x in range(T_):
                if (x+y)%12==0 and (x-y)%12==0:
                    for dy in(-1,0,1):
                        for dx in(-1,0,1): px((x+dx)%T_+ox,(y+dy)%T_,RP[5 if dx+dy<0 else 4 if dx+dy==0 else 2])
        if kind:
            x0=0 if kind==1 else T_+4
            for y in range(T_):
                for i in range(4): q=(y+i)%6; px(x0+i,y,RP[1] if i==3 or q==0 else RP[5 if i==0 else 4 if q<4 else 3])
        out.append(im)
    return out
T_=24
def ropestrip(tight):
    im=np.zeros((6,12,4),np.uint8)
    for x in range(12):
        for y in range(6):
            q=(x+y*1)%6; im[y,x]=(*(INK if y in(0,5) else RP[(6 if tight else 5)-(y>2)-(q>3)*1-(q==5)]),255)
    return im
def shadow(w): im=np.zeros((w//3+1,w,4),np.uint8); y,x=np.mgrid[0:w//3+1,0:w]+.5; r=np.hypot((x-w/2)/(w/2),(y-(w//3+1)/2)/((w//3+1)/2)); im[r<=1]=(20,16,40,96); im[r<=.7]=(20,16,40,130); return im
def icon(k):
    m=np.zeros((26,26),np.uint8); P=lambda *p:cv2.fillPoly(m,[np.array(p,np.int32)],255)
    if k in('left','right'):
        P((3,12),(12,3),(12,8),(22,8),(22,17),(12,17),(12,22)); m[:]=m if k=='left' else m[:,::-1]
    if k=='jump': P((12,2),(22,12),(16,12),(16,18),(8,18),(8,12),(2,12)); P((7,21),(17,21),(17,23),(7,23))
    if k=='hold':
        for i,(x,t) in enumerate(((4,7),(9,4),(14,4),(19,7))): P((x,t),(x+3,t),(x+3,14),(x,14))
        P((4,13),(22,13),(22,18),(18,23),(8,23),(4,18)); P((1,12),(4,11),(7,16),(5,18)); m[12:13,8:9]=0
    if k=='pull': # a fist closed on a rope, and an arrow showing which way it comes
        for y in range(1,25,4): P((4,y+2),(8,y),(8,y+2),(4,y+4))
        P((2,9),(12,9),(12,17),(2,17)); m[11:12,3:11]=0; m[14:15,3:11]=0; P((18,3),(24,11),(20,11),(20,22),(16,22),(16,11),(12,11))
    if k=='pause': P((5,4),(10,4),(10,21),(5,21)); P((15,4),(20,4),(20,21),(15,21))
    if k=='note': P((2,5),(23,5),(23,20),(2,20)); [m.__setitem__((slice(7+i,9+i),slice(3+i,5+i)),0) for i in range(8)]; [m.__setitem__((slice(7+i,9+i),slice(21-i,23-i)),0) for i in range(8)]
    if k=='signal': P((2,4),(23,4),(23,17),(12,17),(7,22),(7,17),(2,17)); m[6:12,11:14]=0; m[13:16,11:14]=0
    if k=='count':
        for j,r in enumerate(('###.','...#','.##.','...#','###.')):
            for i,c in enumerate(r):
                if c=='#': m[2+j*4:6+j*4,5+i*4:9+i*4]=255
    return m>0
def button(k,down):
    w,h=60,58; im=np.zeros((h,w,4),np.uint8); pal=ramp({'jump':'4a1230 8c2440 cc3e50 f0685e ff9a80 ffd2b4','hold':'4a2a1c 8c5420 cc8628 f4b440 ffdc7c fff4c8','pull':'0e2c3e 154e58 1f7672 36a08e 6cc8ac b2ecd0'}.get(k,'0f2440 1c4468 2f6e92 4c9ab4 84c6cc c8ecdc'),7); y,x=np.mgrid[0:h,0:w]; L=2 if down else 8
    def rr(x0,y0,x1,y1,r): cx=np.clip(x,x0+r,x1-r); cy=np.clip(y,y0+r,y1-r); return np.hypot(x-cx,y-cy)<=r+.3
    out=rr(0,8-0 if down else 0+0,59,57,13) if not down else rr(0,6,59,57,13); im[out]=(*INK,255); side=rr(1,(7 if down else 1),58,56,12); im[side,:3]=pal[0]; band=side&(y>44); im[band,:3]=pal[1]
    y0=9-L+(1 if not down else 0); y1=y0+46-(0 if down else 1); lip=rr(1,y0-0,58,y1+1,12); im[lip&(y>y0+10)&~rr(1,y0-2,58,y1-1,12),:3]=INK
    face=rr(1,y0,58,y1-1,12); fr=(y-y0)/45; im[face,:3]=pal[np.clip((3.9-1.5*fr-(1 if down else 0)).round().astype(int),0,6)][face]; hi=face&~rr(1,y0+2,58,y1+2,12); im[hi,:3]=pal[5 if not down else 3]; gl=rr(6,y0+4,53,y0+13,5)&face; im[gl&((y-y0)<9),:3]=pal[4 if not down else 3]; lo=face&~rr(1,y0-3,58,y1-4,12); im[lo,:3]=pal[2 if not down else 1]
    m=icon(k); oy=y0+10; ox=17
    for dy,c in ((2,pal[0]),(0,np.array((255,251,238)))):
        yy,xx=np.nonzero(m); im[yy+oy+dy,xx+ox,:3]=c
    yy,xx=np.nonzero(m&~np.roll(m,-2,0)); im[yy+oy,xx+ox,:3]=pal[5]; return im
if __name__=='__main__':
    import time; from tp import lay; t=time.time(); W_,H_=560,390; o=np.zeros((H_,W_,3),np.uint8); s=sky(); o[:]=np.hstack([s,s])[560:560+H_,:W_,:3]
    def put(im,x,y):
        h=min(im.shape[0],H_-y); q=im[max(0,-y):h,:W_-x if x>0 else W_]; k=q[...,3]>0; o[max(y,0):max(y,0)+q.shape[0],max(x,0):max(x,0)+q.shape[1]][k]=q[...,:3][k]
    put(clouds(),0,20); put(far(FAR,.58,lvl=.55),0,30); put(far(NEAR,.34,h=330,lvl=.5),0,8); se=sea(2)
    for x in range(0,W_,96): put(se,x,318)
    cv2.imwrite('/tmp/g1.png',cv2.resize(o[...,::-1],None,fx=3,fy=3,interpolation=0)); print(time.time()-t)
    L=net()+[wave(3)]+[splash(i) for i in (0,2,4,6,8,10)]+[dust(i) for i in range(0,8,2)]+[flash(i) for i in (0,2,4)]+[sparkle(i) for i in (1,3,5)]+[ropestrip(0),ropestrip(1),shadow(30)]+[button(k,d) for k in ('left','right','jump','hold','count','signal','pause','note') for d in (0,1)]
    cv2.imwrite('/tmp/g2.png',cv2.resize(lay(L,420)[...,::-1],None,fx=4,fy=4,interpolation=0)); print(time.time()-t)
