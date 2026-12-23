"""Skies and distance layers for the later worlds. Same light, haze and size rules as bg2.py."""
from bg2 import *
SKY3=dict(wreck=ramp('0f2f44 17495e 22687a 388a92 5faaa8 90c6b8 c0dac2 e6ead0',26),town=ramp('241c52 40296e 6c3c88 a45490 d6748c f2987e ffc084 ffe2a8',26),glass=ramp('58a6a4 78c0b2 9ad4bc bae2c8 d4eed4 e8f5de f5faea fffdf2',22))
CLOUD3=dict(wreck=ramp('4e8c94 74aaa8 9cc2b8 c0d6c6 dce6d2 f4f4e2',7),town=ramp('6e3e80 94508c c06a8c e48e86 fab88c ffe0ac',7),glass=ramp('a8dcc4 c4e8d2 daf2de ecf8ea f8fdf4 ffffff',7))
addm('slate','2a1c44 4a3060 74507c a87894 d8a4a0 f8d0b0'); addm('roofs','4c1630 84242e b43c2e d85e36 f0884a ffb26c'); addm('hull','0a1626 1a3040 3a4448 6a5a4c 9c8058 d0b07c'); addm('sail','4c6064 7c9490 acbcac d4d8c0 f0ecd4 fffdf0'); addm('white','5c6288 8e98b6 bcc6d8 e0e7ec f8fafa ffffff') if 'white' not in MID else None
addm('leaf','08302a 104c36 1c7042 3c964a 78be58 b8e078'); addm('frame','5c8088 88aab0 b0cccc d0e4dc eaf6ee ffffff'); addm('petal','7a2458 c04880 f07ca0 ffb4b8 ffe6d8 fffaf0')
def layer(items,haze,pal,w=720,h=320,lvl=.6,low=.80,grow=.30):
    """items: (body, width, height, x). Drawn back to front, then faded into the sky colours"""
    im=np.zeros((h,w,4),np.uint8); hz=pal[int(len(pal)*lvl)].astype(float); hz2=pal[int(len(pal)*low)].astype(float)
    for b,W_,H_,cx in items:
        a,_=draw(b,0,W_,H_,(W_//2,H_-10),ex=.92,outline=False); v=a[...,3]>0; yy=np.arange(H_)[:,None]/H_; k=np.clip(haze+grow*np.floor(np.clip((yy-.45)/.55,0,1)*6)/6,0,.96)[...,None]
        c=a[...,:3]*(1-k)+(hz*(1-yy[...,None])+hz2*yy[...,None])*k; lm=(a[...,0]>235)&(a[...,1]>180)&(a[...,2]<190); c[lm]=a[lm][:,:3]*.8+hz2*.2; c=np.rint(c/4)*4
        for r in range(H_):
            y=h-H_+r+8
            if 0<=y<h: q=np.nonzero(v[r])[0]; im[y,(cx-W_//2+q)%w,:3]=np.clip(c[r,q],0,255); im[y,(cx-W_//2+q)%w,3]=255
    return im
def ship(seed,L,big=True):
    rng=np.random.RandomState(seed); b=Body(); n=int(L/5)
    for i in range(-n,n+1):                                      # the ribs of the hull, some broken
        u=i/n; w=13*(1-abs(u)**2.4)+2; z=30*(1-.35*abs(u))*(1 if rng.rand()>.28 else rng.uniform(.4,.75)); 
        for s in (-1,1): b.cap((u*L,s*w*.35,-4),(u*L,s*w,z*.55),1.7,1.5,M['hull'],g=i+n); b.cap((u*L,s*w,z*.55),(u*L,s*w*.9,z),1.5,1.0,M['hull'],g=i+n)
    for z in (3,10,17):
        for i in range(-n,n):
            if rng.rand()<.72: u0,u1=i/n,(i+1)/n; f=lambda u:(u*L,-(13*(1-abs(u)**2.4)+2)*(.5+z/34),z*(1+.1*abs(u))); b.cap(f(u0),f(u1),2.3,2.3,M['hull'],g=60+z)
    for x,h,t in ((-L*.42,78,.10),(L*.08,112,-.04),(L*.55,64,-.16)):
        top=(x+h*t,0,h); b.cap((x,0,0),top,2.4,1.3,M['hull'],g=90)
        for q,wd in ((.62,24),(.84,17)):
            c=(x+h*q*t,-1,h*q); b.cap((c[0]-wd,-1,c[2]-2),(c[0]+wd,-1,c[2]+2),1.2,1.0,M['hull'],g=91)
            if rng.rand()<.7: hh=h*.17; b.box((c[0]+wd*.1,-1.5,c[2]-hh*.62),(wd*.72,.8,hh*.55),.8,M['sail'],g=92,paint=lambda q_,m,tt:(m,tt-.10*np.sin(q_[:,0]*.35)))
    return b
def house(rng,w,h,tower=False):
    b=Body(); d=9; m=M['slate']; s=rng.uniform(0,9)
    def win(q,mm,t):
        gx,gz=(q[:,0]/5.2+50.5)%1,(q[:,2]/8.0+20.3)%1; on=h01(np.floor(q[:,0]/5.2+50.5).astype(int),np.floor(q[:,2]/8.0+20.3).astype(int),int(s*10))<.62; k=(np.abs(gx-.5)<.20)&(np.abs(gz-.5)<.26)&(q[:,1]<-d+1.2)&(np.abs(q[:,0])<w-1.6); return np.where(k,np.where(on,M['lamp'],mm),mm),np.where(k,np.where(on,.62,t*.45),t)
    b.box((0,0,h/2-4),(w,d,h/2+4),.3,m,g=1,paint=win)
    if tower:
        b.box((0,0,h+1),(w+1.4,d+1,1.2),.3,M['sail'],g=2)
        for k in range(20): r=(w+1)*(1-k/20); b.ell((0,0,h+2+k*1.05),(r,r*.9,1.5),M['roofs'],g=3)
    else:
        for s_ in (-1,1): b.box((s_*w*.52,0,h+w*.40),(w*.72,d+1.6,1.3),.3,M['roofs'],g=3,R=rotm(0,s_*.62),paint=lambda q,mm,t:(mm,t-.12*((q[:,0]*.4+9)%1<.2)))
        b.box((w*.45,2,h+w*.55),(1.7,1.7,4.5),.3,M['slate'],g=4)
    return b
def towns(seed,n,wmax,hmax,w=720):
    rng=np.random.RandomState(seed); L=[]; x=0
    while x<w:
        ww=rng.uniform(8,wmax); tw=rng.rand()<.16; h=rng.uniform(.45,1)*hmax*(1.35 if tw else 1)*(1+.35*sin(2*pi*x/w)); ww=ww*.7 if tw else ww; L.append((house(rng,ww,h,tw),int(ww*2*SC*1.35+26),int((h+ww*1.1+30)*SC),int(x+ww*SC))); x+=ww*2*SC*rng.uniform(.80,1.02)
    return L
def ribs(w=720,h=1080):
    """the glass roof high overhead: big iron arches, very pale"""
    im=np.zeros((h,w,4),np.uint8); y,x=np.mgrid[0:h,0:w].astype(float); F=np.zeros((h,w))
    for k in range(3):
        cx=120+k*240
        for R_,t in ((118,2.6),(108,1.0)):
            d=np.abs(((x-cx+w/2)%w)-w/2); a=np.where(y%360<150,np.abs(np.hypot(d,(150-y%360))-R_-0),np.abs(d-R_)); F=np.maximum(F,(a<t)*(1.0 if t>2 else .7))
    for yy in range(0,h,60): F=np.maximum(F,(np.abs(y-yy)<1)*.55)
    for xx in range(0,w,60): F=np.maximum(F,(np.abs(((x-xx+w/2)%w)-w/2)<1)*.4)
    im[...,:3]=np.array([246,255,250]); im[...,3]=(F*105).astype(np.uint8)//21*21; return im
def plant(seed,kind,s=1.0):
    rng=np.random.RandomState(seed); b=Body(); lf=lambda q,m,t:(m,t-.16*(np.abs(q[:,1])<.35)+.05*np.sin(q[:,0]*1.4))
    if kind=='palm':
        H_=62*s; pts=[(sin(i/5*1.2+seed)*3*s,0,H_*i/5) for i in range(6)]
        for i in range(5): b.cap(pts[i],pts[i+1],(3.0-.3*i)*s,(2.7-.3*i)*s,M['hull'],g=1)
        for i in range(11):
            a=2*pi*i/11+rng.uniform(-.2,.2); q=np.array(pts[-1]); 
            for j in range(5): p=q+np.array([cos(a)*6.4*s,sin(a)*3.6*s,(2.6-j*2.5)*s]); b.ell((q+p)/2,(4.6*s,(2.4-.25*j)*s,.9*s),M['leaf'],g=2+i,R=rotm(a,-(2.6-j*2.5)/7.0)); q=p
    elif kind=='flower':
        H_=46*s; b.cap((0,0,0),(5*s,0,H_*.55),1.8*s,1.6*s,M['leaf'],g=1); b.cap((5*s,0,H_*.55),(2*s,0,H_),1.6*s,1.4*s,M['leaf'],g=1); 
        for sg in (-1,1): b.ell((sg*11*s,-1,H_*(.36+.1*sg)),(10*s,4*s,1.6*s),M['leaf'],g=2,R=rotm(0,-sg*.5))
        for i in range(9): a=2*pi*i/9; b.ell((2*s+9*s*cos(a),-1.5*s,H_+4*s+9*s*sin(a)),(6.4*s,1.8*s,3.4*s),M['petal'],g=3+i%2,R=rotm(0,-a),paint=lambda q,m,t:(m,t-.2*(q[:,0]<-3.4*s)))
        b.ell((2*s,-3*s,H_+4*s),(5*s,2.6*s,5*s),M['yellow'],g=6)
    else:
        for i in range(9): a=(i-4)/4*1.25; L=rng.uniform(20,34)*s; b.ell((sin(a)*L*.55,rng.uniform(-3,3),cos(a)*L*.6),(2.4*s+abs(a),4.4*s,L*.62),M['leaf'],g=1+i,R=rotm(0,a),paint=lambda q,m,t:(m,t-.2*(np.abs(q[:,1])<.4)))
    return b
def scene(kind):
    pal=SKY3[kind]
    if kind=='wreck':
        F=[(stackrock(3,20,70),90,140,60),(ship(4,52),200,190,220),(stackrock(5,14,46),70,100,360),(ship(9,40),160,190,520),(stackrock(8,22,84,True),100,160,660)]; N=[(ship(21,86),330,196,170),(stackrock(29,34,58),130,120,430),(stackrock(31,22,92),100,170,610)]
        return layer(F,.62,pal,lvl=.55),layer(N,.38,pal,lvl=.45)
    if kind=='town': return layer(towns(3,9,15,50),.58,pal,lvl=.62,low=.84),layer(towns(8,7,21,62),.30,pal,lvl=.5,low=.8)
    F=[(plant(i,k,s),int(150*s),int(165*s),x) for i,(k,s,x) in enumerate((('palm',1.25,60),('fern',1.4,150),('palm',1.5,240),('flower',1.3,340),('fern',1.6,420),('palm',1.15,500),('flower',1.6,600),('fern',1.3,690)))]
    N=[(plant(i+20,k,s),int(160*s),int(175*s),x) for i,(k,s,x) in enumerate((('fern',1.9,30),('palm',1.8,150),('fern',1.7,280),('flower',1.9,400),('fern',2.0,520),('palm',1.6,650)))]
    return layer(F,.60,pal,lvl=.45,low=.7),layer(N,.34,pal,lvl=.40,low=.7)
if __name__=='__main__':
    import time; t=time.time(); out=[]
    for k in ('wreck','town','glass'):
        f,n=scene(k); s=sky(SKY3[k])[500:950]; s=np.hstack([s,s])[:,:720].copy(); c=clouds(CLOUD3[k]); wd.stamp(s,c,0,20) if False else None
        import world2 as wd; 
        if k=='glass': wd.stamp(s,ribs(),0,-200)
        wd.stamp(s,c,0,10); wd.stamp(s,f,0,450-320-34); wd.stamp(s,n,0,450-320-6); out.append(s); print(k,round(time.time()-t,1))
    cv2.imwrite('/tmp/sc.png',cv2.resize(np.vstack(out)[...,[2,1,0]],None,fx=1.4,fy=1.4,interpolation=cv2.INTER_AREA))
