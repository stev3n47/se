"""Signature objects for the later worlds. Hanging things have their foot point at the top, where they hang from."""
from scenes2 import *
S1=lambda b,w,h,ft,yaw=0,**k: draw(b,yaw,w,h,ft,**k)
def lantern(f=0,n=8):
    a=.10*sin(2*pi*f/n); b=Body(); b.cap((0,0,0),(0,0,-9),.55,.55,M['iron']); b.tor((0,0,-9.6),1.6,1.6,.5,M['yellow'],g=1,R=rotm(0,0,pi/2)); b.ell((0,0,-12),(3.6,3.6,1.6),M['yellow'],g=2); b.cap((0,0,-14),(0,0,-20),2.9,2.9,M['lamp'],g=3,paint=lambda h,m,t:(m,t*0+.55+.2*(np.abs(h-.5)<.3)))
    for i in range(4): q=pi/2*i+.78; b.cap((3.3*cos(q),3.3*sin(q),-12.4),(3.3*cos(q),3.3*sin(q),-21.4),.6,.6,M['yellow'],g=4)
    b.ell((0,0,-22),(3.8,3.8,1.4),M['yellow'],g=2); b.ell((0,0,-23.6),(1,1,1),M['yellow'],g=2); b.xf(rotm(0,a)); return S1(b,30,46,(15,5))
def anchor():
    b=Body(); b.cap((0,0,3),(0,0,21),1.5,1.3,M['iron']); b.tor((0,0,24),2.6,2.6,.8,M['iron'],g=1,R=rotm(0,0,pi/2)); b.cap((-6,0,18.4),(6,0,18.4),1.1,1.1,M['woodd'],g=2)
    p=[(-10,0,9.5),(-8.6,0,5.2),(-4.8,0,2.2),(0,0,1.4),(4.8,0,2.2),(8.6,0,5.2),(10,0,9.5)]
    for u,v in zip(p,p[1:]): b.cap(u,v,1.5,1.5,M['iron'],g=0,k=.6)
    for s in (-1,1): b.box((s*9.6,0,9.0),(2.2,1,2.4),.5,M['iron'],g=3,R=rotm(0,s*.5))
    b.xf(rotm(.25,.30),(2,0,0),(0,0,2)); return S1(b,58,58,(28,48))
def chest(o=1):
    b=Body(); b.box((0,0,4.2),(9,6,4.2),.6,M['woodd'],paint=grain(2)); 
    for x in (-7.4,0,7.4): b.box((x,0,4.4),(1.1,6.4,4.6),.3,M['yellow'],g=1)
    L=Body(); L.cap((-8.4,0,0),(8.4,0,0),6.0,6.0,M['wood'],paint=lambda h,m,t:(np.where(np.abs(((h*17.4-8.7)/7.4+10.5)%1-.5)<.14,M['yellow'],m),t)); L.xf(rotm(0,0,-1.0),(0,6.2,10.5)); b.join(L) if o else None
    rng=np.random.RandomState(3)
    for i in range(16): b.ell((rng.uniform(-6.8,6.8),rng.uniform(-4.4,3),8.6+rng.uniform(0,1.8)),(1.7,1.7,.7),M['yellow'],g=5+i,R=rotm(rng.uniform(0,3),rng.uniform(-.5,.5)))
    b.ell((0,-6.6,6.4),(1.6,.7,1.8),M['iron'],g=2); return S1(b,58,50,(29,40),.18)
def coral(k=0):
    rng=np.random.RandomState(6+k); b=Body(); m=M['petal'] if k==0 else M['star']
    def go(p,a,L,r,d):
        q=(p[0]+sin(a)*L,p[1]+rng.uniform(-1.4,1.4),p[2]+cos(a)*L); b.cap(p,q,r,r*.8,m,g=1,k=1.2)
        if d: 
            for s in (-1,1): go(q,a+s*rng.uniform(.3,.7),L*.74,r*.78,d-1)
        else: b.ell(q,(r*1.25,)*3,M['white'],g=2)
    for a in (-.5,.05,.55): go((a*5,0,0),a,6.6,1.9,2)
    return S1(b,48,44,(24,37))
def helm():
    b=Body(); R=rotm(0,0,pi/2); b.cap((0,1.5,0),(0,1.5,9),1.6,1.4,M['woodd'],g=0); b.tor((0,-1,17),8.4,8.4,1.3,M['wood'],g=1,R=R); b.tor((0,-1,17),3.4,3.4,.9,M['yellow'],g=2,R=R); b.ell((0,-1.6,17),(1.7,1.4,1.7),M['yellow'],g=3)
    for i in range(8): a=pi/4*i+.2; b.cap((1.5*cos(a),-1,17+1.5*sin(a)),(12.2*cos(a),-1,17+12.2*sin(a)),.95,1.1,M['wood'],g=4)
    return S1(b,48,58,(24,50))
def paper(c=0,f=0,n=8):
    a=.14*sin(2*pi*f/n+c*2); b=Body(); m=(M['star'],M['yellow'],M['petal'])[c]; b.cap((0,0,0),(0,0,-5),.4,.4,M['iron']); b.cap((0,0,-5.4),(0,0,-6.6),2.2,2.2,M['woodd'],g=1)
    b.ell((0,0,-13),(7.0,7.0,6.6),m,g=2,paint=lambda q,mm,t:(mm,np.clip(.62+.24*(1-(q[:,2]/6.6)**2)-.16*(np.abs((q[:,2]*.42+10)%1-.5)<.14)+(t-.5)*.45,0,1))); b.cap((0,0,-19.4),(0,0,-20.4),2.2,2.2,M['woodd'],g=1)
    for x in (-.9,.9): b.cap((x,0,-21),(x,0,-27),.5,.7,M['red'],g=3)
    b.xf(rotm(0,a)); return S1(b,32,52,(16,5))
def pot(kind=0):
    b=Body(); 
    for z,r0,r1 in ((0,3.6,5.0),): b.cap((0,0,2.4),(0,0,5.4),3.7,4.8,M['roofs'],g=0)
    b.tor((0,0,8.4),5.2,5.2,1.1,M['roofs'],g=1); rng=np.random.RandomState(4+kind)
    for i in range(22): a=rng.uniform(0,6.28); r=rng.uniform(0,6.2); b.ell((r*cos(a),r*sin(a)*.8,10.5+rng.uniform(0,5)*(1-r/9)),(2.8,2.3,1.7),M['leaf'],g=2+i%5,R=rotm(a,.4))
    for i in range(9): a=rng.uniform(0,6.28); r=rng.uniform(1,6); b.ell((r*cos(a),r*sin(a)*.8-1.2,13.6+rng.uniform(0,3.4)*(1-r/9)),(1.7,1.7,1.4),M['petal' if kind==0 else 'yellow'],g=9+i)
    return S1(b,36,42,(18,35))
def bell(f=0,n=8):
    a=.22*sin(2*pi*f/n); b=Body(); b.cap((0,0,0),(0,0,-3),.8,.8,M['iron']); b.ell((0,0,-6),(2.4,2.4,2.2),M['yellow'],g=0)
    for i in range(12): u=i/11; r=4.2+4.8*u**2.2+.9*sin(u*3); b.ell((0,0,-7-u*12.5),(r,r,1.5),M['yellow'],g=0,k=.8)
    b.tor((0,0,-20),9.0,9.0,1.1,M['yellow'],g=1); b.cap((0,0,-19),(0,-.5,-23.4),.7,.7,M['iron'],g=2); b.ell((0,-.5,-24),(1.9,1.9,1.9),M['iron'],g=2); b.xf(rotm(0,a)); return S1(b,44,50,(22,5))
def chimney():
    b=Body(); b.box((0,0,9),(5.4,5.0,9),.3,M['roofs'],paint=lambda q,m,t:(m,t-.22*(((q[:,2]*.36+9)%1<.16)|((q[:,0]*.28+.5*(np.floor(q[:,2]*.36+9)%2)+9)%1<.12)))); b.box((0,0,18.6),(6.6,6.0,1.3),.4,M['slate'],g=1); 
    for x in (-2.8,2.8): b.cap((x,0,20),(x,0,24),1.9,1.7,M['roofs'],g=2+(x>0))
    return S1(b,34,54,(17,44))
def washing(k,f=0,n=8):
    b=Body(); t=2*pi*f/n+k; wv=lambda q,m,tt:(m,tt-.15*np.sin(q[:,0]*.9+t)); m=(M['white'],M['red'],M['teal'],M['yellow'])[k]; sh=lambda z:1.2*sin(t+z*.25)
    if k in (0,3):                                                # shirt
        for i in range(5): z=-2-i*3; b.box((sh(z)*i*.2,sh(z)*.5,z),(5.4,.8,2.0),.7,m,g=0,k=1,paint=wv)
        for s in (-1,1): b.cap((s*4.8,0,-2.4),(s*9.2+sh(3)*.5,0,-7.4),2.1,2.0,m,g=1)
    elif k==1:                                                    # sock pair
        for s in (-1,1): b.cap((s*3.6,0,-1.4),(s*3.6+sh(2)*.4,0,-8.6),1.8,1.8,m,g=s+2,paint=lambda h,mm,tt:(np.where((h*5).astype(int)%2==0,M['white'],mm),tt)); b.cap((s*3.6+sh(2)*.4,0,-8.8),(s*3.6+3+sh(2)*.5,0,-10.2),1.8,1.7,m,g=s+2)
    else:                                                         # blanket
        for i in range(6): z=-1.6-i*2.8; b.box((sh(z)*i*.16,sh(z)*.6,z),(9.4,.8,1.9),.6,m if i%2 else M['white'],g=0,k=.6,paint=wv)
    for x in ((-4,4) if k!=2 else (-7,0,7)): b.box((x,-.8,.2),(.6,.6,1.5),.2,M['wood'],g=6)
    return S1(b,44,40,(22,6))
def fern(k=0,f=0,n=8):
    rng=np.random.RandomState(9+k); b=Body(); sw=.05*sin(2*pi*f/n)
    for i in range(9): a=(i-4)/4*1.3+sw; L=rng.uniform(10,16)*(1+.2*k); b.ell((sin(a)*L*.62,rng.uniform(-2.4,2.4),1+cos(a)*L*.62),(1.3+abs(a)*.5,2.6,L*.64),M['leaf'],g=1+i,R=rotm(0,a),paint=lambda q,m,t:(m,t-.22*(np.abs(q[:,1])<.35)+.12*(np.abs((q[:,2]*.5+20)%1-.5)<.2)))
    return S1(b,84,46,(42,40))
def tallflower(f=0,n=8,c=0):
    a=.07*sin(2*pi*f/n); b=Body(); m=(M['petal'],M['yellow'],M['violet'])[c]; b.cap((0,0,0),(1.6,0,13),1.0,.9,M['leaf']); b.cap((1.6,0,13),(0,0,22),.9,.8,M['leaf']); 
    for s in (-1,1): b.ell((s*4.6,-.6,7+s),(4.4,2.0,.9),M['leaf'],g=1,R=rotm(0,-s*.6))
    for i in range(8): q=2*pi*i/8; b.ell((5.2*cos(q),-1,24+5.2*sin(q)),(3.5,1.1,2.1),m,g=2+i%2,R=rotm(0,-q),paint=lambda p,mm,t:(mm,t-.18*(p[:,0]<-1.8)))
    b.ell((0,-2.0,24),(2.7,1.5,2.7),M['yellow'] if c!=1 else M['woodd'],g=5); b.xf(rotm(0,a)); return S1(b,34,60,(17,52))
def can():
    b=Body(); b.cap((0,0,3.6),(0,0,8.4),5.0,4.6,M['teal']); b.tor((0,0,12.2),4.0,4.0,.8,M['teal'],g=1); b.cap((4,0,4.4),(11.4,0,12.4),1.5,1.0,M['teal'],g=2); b.ell((12.4,0,13.4),(2.6,2.6,1.3),M['yellow'],g=3,R=rotm(0,-.8)); b.tor((-6.0,0,8.2),3.6,4.4,.8,M['yellow'],g=4,R=rotm(0,0,pi/2)); return S1(b,46,40,(20,33),.1)
def shroom(k=0):
    b=Body()
    for x,h,r in (((-4,9,5.2),(4.6,5.6,3.7),(.6,3,2.4)) if k==0 else ((0,12,6.0),(-6,5,3.2))): b.cap((x,0,0),(x*.92,0,h),r*.30,r*.24,M['cream'],g=0); b.ell((x*.92,0,h+.6),(r,r,r*.62),M['red'],g=int(x)+20,paint=lambda q,m,t,r=r:(np.where(((np.hypot(q[:,0]-r*.3,q[:,1]+r*.4)<r*.20)|(np.hypot(q[:,0]+r*.45,q[:,1]+r*.1)<r*.17))&(q[:,2]>0),M['white'],m),t+.1))
    return S1(b,36,38,(18,31))
def hangpot(f=0,n=8):
    a=.08*sin(2*pi*f/n); b=Body(); 
    for x in (-4.2,0,4.2): b.cap((0,0,0),(x,-2 if x else 3,-10.6),.35,.35,M['yellow'])
    b.ell((0,0,-12.6),(5.2,5.2,3.6),M['wood'],g=1); rng=np.random.RandomState(2)
    for i in range(16): q=rng.uniform(0,6.28); r=rng.uniform(2,6.4); b.ell((r*cos(q),r*sin(q)*.8,-10+rng.uniform(0,2)),(2.6,2.0,1.4),M['leaf'],g=2+i%4,R=rotm(q,.5))
    for i in range(6): x=-5.4+i*2.1; L=rng.uniform(5,13); b.cap((x,-4.4,-11),(x*1.15,-4.8,-11-L),.9,.7,M['leaf'],g=7+i); b.ell((x*1.15,-5,-11-L),(1.5,1.2,1.5),M['petal'],g=14+i)
    b.xf(rotm(0,a)); return S1(b,38,52,(19,5))
SETS=dict(wreck=dict(lantern=([lantern(i) for i in range(8)],(15,5),7),anchor=([anchor()],(28,48),0),chest=([chest()],(29,40),0),coral=([coral(0),coral(1)],(24,37),0),helm=([helm()],(24,50),0)) ,
 town=dict(paper_lantern=([paper(c,i) for c in range(3) for i in range(8)],(16,5),7),flower_pot=([pot(0),pot(1)],(18,35),0),bell=([bell(i) for i in range(8)],(22,5),8),chimney=([chimney()],(17,44),0),washing=([washing(k,i) for k in range(4) for i in range(8)],(22,6),7)),
 glass=dict(fern=([fern(k,i) for k in range(2) for i in range(8)],(42,40),6),tall_flower=([tallflower(i,8,c) for c in range(3) for i in range(8)],(17,52),6),watering_can=([can()],(20,33),0),mushroom=([shroom(0),shroom(1)],(18,31),0),hanging_pot=([hangpot(i) for i in range(8)],(19,5),6)))
if __name__=='__main__':
    rows=[]
    for k,bg in (('wreck',(96,170,168)),('town',(236,150,126)),('glass',(206,236,214))):
        im=np.zeros((66,460,4),np.uint8); im[:]=(*bg,255); x=6
        for n,(L,ft,fps) in SETS[k].items():
            for a,_ in (L if len(L)<4 else L[1::8] if len(L)>8 else L[:1]): wd=a.shape[1]; import world2; world2.stamp(im,a,x,4); x+=wd+2; 
        rows.append(im); print(k,x)
    cv2.imwrite('/tmp/p3.png',cv2.resize(np.vstack(rows)[...,[2,1,0]],None,fx=4,fy=4,interpolation=0))
