import numpy as np
from core import *
INK=np.array([26,20,36])
MATS={ # dark -> light; darks lean cool, lights lean warm
'otter':'2c1a2c 57303a 80493c a86c4a cb9466 ecc08c','cream':'6e4c56 a37a70 d0aa8a efd3aa fff0d2 fffaec','cat':'20243a 343c5c 4e5c80 7286a6 a0b3c8 d4e0e6','stripe':'181a2c 262c46 3a4364 55638a 7688a8 98abc2',
'white':'5c6288 8e98b6 bcc6d8 e0e7ec f8fafa ffffff','fox':'481828 86262c c04228 e86a30 fb9a48 ffcc80','bunny':'6a4e6c 9c7c8c c8a4a4 ead0c0 fbe9d6 fffaf0','pink':'7a3450 b05a6c dc8484 f4aaa0 ffcaba ffe4d4',
'dark':'14111f 221c30 352c46 4e4260 6c5e80 9486a4','yellow':'6a3020 a8561f de8c26 f8bc40 ffdf7a fff2b8','red':'4a1230 82203c b8324a e2525a f9857a ffb8a0','teal':'0e2c3e 154e58 1f7672 36a08e 6cc8ac b2ecd0','violet':'2a2048 473474 6a52a2 8e78cc b7a6ea dcd2fa',
'strap':'22161f 3f2630 633c40 8c5a52 b4806a d8ac8c','metal':'343c50 5c6880 8e9cb0 c0ccd6 e8f0f2 ffffff','canvas':'2e2430 54403c 7e6048 a8865c ccb07c ead6a8','roll':'24304a 38506c 56748e 7c9cb0 a8c4cc d4e6e4','rope':'44302e 74543e a88458 d4b478 f0d9a2 fff2cc',
'gold':'74402a b0702c e0a438 fad264 ffee9c fffbd4','glass':'123c50 1e6478 3a96a0 74c8c0 bcecdc f2fffa','mouth':'3a1026 5e1a34 8c2c44 b84a5a dc7078 f49c98'}
import people
MATS.update(people.NEW); MATS.update({'blush_'+k:' '.join(c if i not in(3,4) else ''.join(f'{int(int(c[j:j+2],16)*(1-w)+v*w):02x}' for j,v,w in ((0,236,.45),(2,104,.34),(4,96,.34))) for i,c in enumerate(v.split())) for k,v in people.SKINS.items()}) # a warm cheek for every skin
NAMES=list(MATS); MID={n:i for i,n in enumerate(NAMES)}; RAMPS={i:ramp(MATS[n],7) for n,i in MID.items()}
FURRY={MID[n] for n in ('otter','cat','fox','bunny','cream','white')}|{MID['hair_'+k] for k in people.HAIRS}
def h01(*a):
    v=np.zeros(np.shape(a[0]),np.uint32)+np.uint32(2166136261)
    for q in a: v=(v^np.asarray(q).astype(np.int64).astype(np.uint32))*np.uint32(16777619); v^=v>>np.uint32(13)
    v=v*np.uint32(0x5bd1e995); return ((v^(v>>np.uint32(15)))&np.uint32(0xffff))/65535.0
def strokes(u,v,w=2.6,h=3.4,seed=0):
    """short combed fur marks: +1 light, -1 dark, 0 plain"""
    r=np.floor(v/h); uu=u/w+(r%2)*.5+h01(r,r*0+seed)*.9; c=np.floor(uu); fu=uu-c-.5; fv=v/h-r; q=h01(c,r,c*0+seed+3)
    on=(np.abs(fu+.25*(fv-.5))<.27)&(fv>.12)&(fv<.86); return np.where(on&(q<.20),1.0,np.where(on&(q>.80),-1.0,0.0))
SPEC={'otter':dict(fur='otter',belly='cream',vest='yellow',pack='roll',paw='otter'),'cat':dict(fur='cat',belly='white',vest='red',pack='canvas',paw='white'),
 'fox':dict(fur='fox',belly='white',vest='teal',pack='canvas',paw='dark'),'bunny':dict(fur='bunny',belly='white',vest='violet',pack='roll',paw='bunny')}
P0=dict(x=0,z=0,lean=0.,sq=0.,hx=0,hz=0,hp=0.,hy=0.,hr=(1.2,-7.2,8.2),hl=(1.2,7.2,8.2),fr=(.4,-3.1,0),fl=(.4,3.1,0),frp=0.,flp=0.,tail=0.,tz=0.,ear=0.,eye='open',brow='',mouth='',puff=0.,fx='',pitch=0.,pz=12.,reach=9.4,
 dt=(0,0,0),de=(0,0,0),ds=(0,0,0),lie=0.)
def pose(**k): d=dict(P0); d.update(k); return d
def mirror(p):
    q=dict(p); f=lambda v:(v[0],-v[1],v[2]); q.update(hr=f(p['hl']),hl=f(p['hr']),fr=f(p['fl']),fl=f(p['fr']),frp=p['flp'],flp=p['frp'],tail=-p['tail'],hy=-p['hy'],lie=-p['lie'],dt=f(p['dt']),de=f(p['de']),ds=f(p['ds'])); return q
def ik(a,b,l1,l2,bend):
    a=np.array(a,float); b=np.array(b,float); d=b-a; n=np.linalg.norm(d)+1e-6; n2=min(n,(l1+l2)*.999); u=d/n; k=(l1*l1-l2*l2+n2*n2)/(2*n2); h=max(0,l1*l1-k*k)**.5; bend=np.array(bend,float); bend-=u*(bend@u); bend/=np.linalg.norm(bend)+1e-6; return a+u*k*(n/n2)+bend*h
SPEC.update(people.PEOPLE)
def register(name,spec): # a person who isn't in the list yet
    SPEC[name]=spec
def build(name,p):
    if 'skin' in SPEC[name]: return people.build(SPEC[name],p,MID,ik)
    s=SPEC[name]; M=MID; f,be,ve,pk,pw=M[s['fur']],M[s['belly']],M[s['vest']],M[s['pack']],M[s['paw']]; b=Body(); u=Body(); sq=p['sq']; hip=7.0; tw=1+.09*sq; th=1-.10*sq; k_=lambda v:np.array(v,float)
    # ---- torso: fur body, vest with zip, pocket and piping, harness belt
    def torso(q,m,t):
        x,y,z=q.T; a=np.arctan2(y,x); m=np.where(z<-2.2,f,ve); front=(x>0)
        t=t+np.where((m==ve)&front&(np.abs(y)<.34)&(z<2.6),-.24,0); t=t+np.where((m==ve)&(np.abs(np.abs(a)-1.15)<.07),-.10,0)
        pocket=(m==ve)&front&(np.abs(np.abs(y)-2.7)<1.15)&(np.abs(z+.2)<.95); t=t+np.where(pocket&(z>.45),-.20,np.where(pocket,.05,0))
        m=np.where((m==ve)&(z>2.7)&(np.abs(a)<.62),be,m); t=t+np.where((m==ve)&(z<-1.45),-.14,0)
        belt=(z<-2.0)&(z>-3.5); m=np.where(belt,M['strap'],m); t=t+np.where(belt&(z>-2.35),.14,0); return m,t
    u.ell((0,0,10.6-.5*sq),(4.9*tw,5.3*tw,5.6*th),f,g=0,paint=torso)
    u.tor((.2,0,14.4-.7*sq),3.7,3.9,.95,ve,g=0,k=.5,R=rotm(0,.12))
    dim=lambda q,m,t:(m,t*.80-.05); u.box((5.0*tw,0,7.9-.4*sq),(.6,.9,.75),.35,M['metal'],g=9,paint=dim); u.tor((5.7*tw,0,6.7-.4*sq),1.15,1.0,.40,M['metal'],g=9,R=rotm(0,pi/2-.15),paint=dim)
    u.pts['rope']=k_((6.6*tw,0,7.2-.4*sq))
    # ---- backpack with a bedroll and a coil of rope
    def flap(q,m,t):
        x,y,z=q.T; t=t+np.where(np.abs(z-.9)<.24,-.26,0)+np.where((np.abs(np.abs(y)-1.7)<.42)&(z<1.0),0,0); m=np.where((np.abs(np.abs(y)-1.7)<.45)&(z<1.6),M['strap'],m); return m,t
    u.box((-5.7*tw,0,11.4-.5*sq),(2.3,3.5,3.7),1.2,pk,g=2,paint=flap); 
    u.cap((-6.0*tw,-3.3,16.2-.6*sq),(-6.0*tw,3.3,16.2-.6*sq),1.7,1.7,M['canvas'] if s['pack']=='roll' else M['roll'],g=2,paint=lambda h,m,t:(np.where(np.abs(np.abs(h-.5)-.24)<.055,M['strap'],m),t))
    for sd in (-1,1):
        u.cap((-2.6,sd*3.6,14.4-.6*sq),(2.2,sd*3.9,14.0-.6*sq),.62,.62,M['strap'],g=0,bias=.15); u.cap((2.2,sd*3.9,14.0-.6*sq),(3.4*tw,sd*3.5,9.0-.5*sq),.55,.55,M['strap'],g=0,bias=.15)
    # ---- head
    hc=k_((1.0+p['hx'],0,20.2+p['hz']-1.0*sq)); h=Body(); G=1; hr={'otter':(7.5,8.2,6.5),'cat':(7.2,8.1,6.6),'fox':(7.1,7.8,6.6),'bunny':(7.0,7.6,6.7)}[name]
    def face(q,m,t):
        x,y,z=q.T; ay=np.abs(y); a=np.arctan2(y,x); m=np.full(x.shape,f)
        if name=='otter':
            m=np.where((z<-.3-.14*ay+.10*np.maximum(x,0))&(x>-1.5),be,m); band=(np.abs(z-3.1-.12*x)<.62); m=np.where(band,M['dark'],m); t=t+np.where(band&(z>3.3+.12*x),.12,0)
        elif name=='cat':
            m=np.where((x>3.2)&(ay<1.15-.12*(z-1))&(z>-.5),be,m); st=((ay>1.7)&(ay<2.5)&(z>3.4)&(x>-2))|((ay<.55)&(z>4.6)&(x<4))|((np.abs(z-.4+.35*(4.6-x))<.55)&(ay>5.6))|((np.abs(z+1.9+.35*(4.6-x))<.5)&(ay>5.9)); m=np.where(st,M['stripe'],m); m=np.where((z<-2.7)&(x>0),be,m)
        elif name=='fox':
            m=np.where((x>-.4)&(z<.5+.10*x-.02*ay)&(ay>1.7),be,m); m=np.where((x>0)&(z<-2.9),be,m); m=np.where((x>4.4)&(np.abs(ay-3.1)<.62)&(np.abs(z-3.7)<.5),be,m)
        else:
            m=np.where((x>2.4)&(z<-2.4+.10*ay),be,m); m=np.where((x>4.6)&(ay<.9)&(z>2.2),be,m)
        bl=(x>2.2)&(np.abs(ay-5.0)<1.25)&(np.abs(z+1.75)<.72); m=np.where(bl,M['pink'],m); t=t+np.where(bl,.10,0); return m,t
    h.ell((0,0,0),hr,f,g=G,paint=face)
    if name=='otter':
        h.ell((5.5,0,-2.3),(3.6,4.8,2.9),be,g=G,k=1.6); h.ell((9.0,0,-.7),(1.35,2.05,1.25),M['dark'],g=G,bias=.1)
        for sd in (-1,1): h.ell((-.6,sd*7.2,3.4),(1.5,2.1,2.1),f,g=G,k=.6); h.ell((.8,sd*7.5,3.5),(.7,1.15,1.15),M['pink'],g=G,bias=.12); GR=rotm(sd*.42,pi/2-.95); h.tor((4.9,sd*2.7,5.0),1.75,1.95,.62,M['gold'],g=G,R=GR,bias=.05,paint=lambda q,m,t:(m,t*.82-.04)); h.ell((4.85,sd*2.7,4.95),(1.55,1.75,.75),M['glass'],g=G,R=GR,bias=.1,paint=lambda q,m,t:(m,np.where((q[:,0]*.6-q[:,1]*.5>.35),.80,.42)))
        for sd in (-1,1): h.cap((.5,sd*6.6,-3.4),(-1.6,sd*8.6,-4.6),1.6,.5,be,g=G,k=1.2)
    elif name=='fox':
        h.ell((6.8,0,-2.6),(4.3,2.9,2.35),be,g=G,k=1.8); h.cap((4.5,0,-.6),(9.4,0,-1.2),1.9,1.1,f,g=G,k=.8); h.ell((10.7,0,-1.5),(1.2,1.35,1.1),M['dark'],g=G,bias=.1)
        for sd in (-1,1): 
            for i,(dx,dz,l) in enumerate(((1.6,-1.2,3.2),(.2,-2.8,3.4),(1.0,-4.2,2.4))): h.cap((dx,sd*6.2,dz),(dx-l*.8,sd*(7.4+l*.55),dz-l*.55),1.9,.35,be,g=G,k=1.0)
    else:
        h.ell((5.9,0,-2.5),(2.7,3.4,2.2),be,g=G,k=1.5); h.ell((8.5,0,-1.5),(.95,1.25,.85),M['pink'],g=G,bias=.12)
        for sd in (-1,1): h.cap((1.4,sd*6.3,-2.6),(-.8,sd*8.3,-4.4),1.7,.4,f if name=='cat' else be,g=G,k=1.0)
    if p['puff']:
        near=-1 if p['hy']<=0 else 1
        for sd in (-1,1): a=p['puff']*(1 if sd==near else .35); h.ell((hr[0]*.60,sd*hr[1]*.60,-2.5),(1.9+1.0*a,2.0+1.2*a,1.8+.8*a),be if name in('otter','fox') else f,g=G,k=1.6,paint=lambda q,m,t,r=1.3+.7*a:(np.where((q[:,1]**2+(q[:,2]-.2)**2<r*r),MID['pink'],m),t+.10))
    h.cap((1.8,-.8,5.6),(3.2,.4,8.0),1.2,.3,f,g=G,k=.9); h.cap((.4,.7,5.8),(.2,1.7,8.0),1.2,.3,f,g=G,k=.9)     # a little cowlick
    e=p['ear']; de=k_(p['de'])
    for sd in (-1,1):
        D=de*(1.0 if sd<0 else .9)
        if name=='cat':
            tip=k_((-1.0-2.2*e,sd*6.2,12.0-.9*abs(e)))+D; h.cap((-.6,sd*4.9,4.4),tip,3.1,.55,f,g=G,k=.9); h.cap((1.4,sd*5.0,5.2),tip*.86+k_((1.3,0,.6)),1.65,.35,M['pink'],g=G,bias=.25); h.cap((1.6,sd*3.9,5.4),(1.7,sd*4.7,8.4),.8,.2,M['white'],g=G,bias=.3)
        elif name=='fox':
            tip=k_((-1.4-2.6*e,sd*7.0,13.6-.9*abs(e)))+D; h.cap((-.6,sd*4.9,4.2),tip,3.5,.5,f,g=G,k=.9,paint=lambda q,m,t:(np.where(q>.60,MID['dark'],m),t)); h.cap((1.6,sd*5.1,5.0),tip*.80+k_((1.5,0,1.0)),1.9,.35,M['white'],g=G,bias=.25); h.cap((1.9,sd*5.6,5.6),tip*.68+k_((1.7,sd*.6,1.4)),.8,.25,M['strap'],g=G,bias=.4)
        elif name=='bunny':
            fl=1.0 if sd>0 else 0; mid=k_((-.8-1.6*e,sd*3.9,11.2))+D*.35; tip=k_((-1.6-5.2*e+3.0*fl,sd*(5.0+1.6*fl),17.6-1.8*abs(e)-4.6*fl))+D; h.cap((-.5,sd*3.3,4.6),mid,2.1,2.45,f,g=G,k=.9); h.cap(mid,tip,2.45,1.35,f,g=G,k=.5); h.cap((1.3,sd*3.5,7.0),mid+k_((1.5,0,.2)),1.15,1.35,M['pink'],g=G,bias=.25); h.cap(mid+k_((1.5,0,.2)),tip*.93+k_((1.3,0,.4)),1.35,.6,M['pink'],g=G,bias=.25)
    if name=='bunny':
        c0=k_((3.4,-5.2,5.0)); 
        for i in range(5): a=2*pi*i/5; h.ell(c0+k_((.3*cos(a),1.35*cos(a),1.35*sin(a))),(.8,.95,.95),M['red'],g=10,paint=None)
        h.ell(c0+k_((.8,-.1,0)),(.7,.7,.7),M['gold'],g=10,bias=.2)
    for sd in (-1,1): d=k_((.80,sd*.50,.14)); d/=np.linalg.norm(d); h.eyes.append((d*k_(hr),d,sd))
    mx={'otter':(8.4,-3.7),'fox':(9.3,-3.7),'cat':(8.0,-3.1),'bunny':(8.0,-3.1)}[name]; h.pts['mouth']=k_((mx[0],0,mx[1]))
    ms={'otter':(7.9,2.5,-3.0),'fox':(8.3,2.2,-2.9),'cat':(7.2,2.3,-3.0),'bunny':(7.2,2.3,-3.0)}[name]; h.pts['mouthR']=k_((ms[0],-ms[1],ms[2])); h.pts['mouthL']=k_(ms); h.pts['templeR']=k_((hr[0]*.45,-hr[1]*.86,hr[2]*.42)); h.pts['templeL']=k_((hr[0]*.45,hr[1]*.86,hr[2]*.42))
    h.xf(rotm(p['hy'],p['hp']),hc); h.pts['headn']=rotm(p['hy'],p['hp'])@k_((1,0,0)); u.join(h)
    # ---- scarf / bandana at the neck, with loose ends that follow
    ds=k_(p['ds']); sc={'fox':'gold','cat':'red','otter':None,'bunny':None}[name]
    if sc:
        c=M[sc]; u.tor((.7,0,15.0-.8*sq),4.5,4.8,1.35,c,g=8,R=rotm(0,.16),paint=lambda q,m,t:(m,t+np.where((np.floor(np.arctan2(q[:,1],q[:,0])*3.2)%2)==0,.05,-.05)))
        kn=k_((-3.6,2.2,15.4-.8*sq)); L=(5.2,4.0) if sc=='gold' else (3.0,2.4); u.ell(kn,(1.3,1.3,1.2),c,g=8,k=.4)
        for i,l in enumerate(L):
            a=kn+k_((-l*.62,1.0*i-.2,-l*.55))+ds*.45; e2=kn+k_((-l*1.2,2.0*i-.5,-l*1.25))+ds; u.cap(kn,a,.95,1.05,c,g=8,k=.5); u.cap(a,e2,1.05,1.25,c,g=8,k=.5,paint=(lambda q,m,t:(np.where(q>.62,MID['white'],m),t)) if sc=='gold' else None)
        if sc=='red': u.cap((4.2,0,14.4-.8*sq),(5.7*tw,0,11.6-.6*sq),1.9,.5,c,g=8,k=.8,paint=lambda q,m,t:(m,t+np.where(np.abs((q*4)%1-.5)<.16,.10,0)))
    # ---- tail
    t0=k_((-4.2,0,7.0)); a=p['tail']; tz=p['tz']; dt=k_(p['dt'])
    def chain(pts,rr,m,g=7,k=.8,paints=None):
        if p['lie']: # flat on your back: the tail lies on the ground beside the legs
            w=abs(p['lie']); sd_=np.sign(p['lie']); flat=[t0,k_((-5.8,.8*sd_,3.4)),k_((-5.4,1.6*sd_,-.8)),k_((-5.0,2.0*sd_,-5.2)),k_((-4.4,1.8*sd_,-9.2))]; pts=[a_*(1-w)+b_*w for a_,b_ in zip(pts,flat)]
        for i in range(len(pts)-1): u.cap(pts[i],pts[i+1],rr[i],rr[i+1],m,g=g,k=k,paint=paints(i) if paints else None)
    if name=='cat':
        P=[t0,k_((-7.8,a*1.6,6.6+tz*2))+dt*.2,k_((-10.9,a*3.4,8.8+tz*4))+dt*.5,k_((-12.2,a*5.0,12.4+tz*6))+dt*.8,k_((-11.4,a*6.2,16.0+tz*7))+dt]; chain(P,[1.8,1.75,1.7,1.65,1.5],f,paints=lambda i:(lambda q,m,t,i=i:(np.where((q>.55)&(q<.85),MID['stripe'],m) if i<3 else np.where(q>.35,be,m),t)))
    elif name=='otter':
        P=[t0,k_((-7.6,a*1.5,5.2+tz*2))+dt*.2,k_((-11.2,a*3.2,3.9+tz*4))+dt*.55,k_((-15.0,a*5.0,3.6+tz*7))+dt]; chain(P,[3.4,2.9,2.2,1.0],f)
    elif name=='fox':
        P=[t0,k_((-7.4,a*1.6,7.6+tz*2))+dt*.2,k_((-10.6,a*3.4,10.4+tz*4))+dt*.5,k_((-12.6,a*5.0,14.4+tz*6))+dt*.85,k_((-12.4,a*5.8,18.0+tz*7))+dt]; chain(P,[1.8,3.3,4.0,3.0,.6],f,k=1.2,paints=lambda i:(lambda q,m,t,i=i:(np.where((i>=3)|((i==2)&(q+.16*np.sin(q*9)>.62)),be,m),t)))
        for i,(q,o) in enumerate(((2,(-2.8,1.6,-1.8)),(2,(-2.2,-2.4,-1.2)),(3,(-2.6,.6,-.6)))): u.cap(P[q],P[q]+k_(o)*1.35,2.2,.4,f if i<2 else be,g=7,k=1.2) if not p['lie'] else None
    else:
        for i in range(6): an=i*1.05; u.ell(k_((-5.6,a+1.3*cos(an),8.0+1.3*sin(an)))+dt*.3,(1.9,1.8,1.8),be,g=7,k=.5)
    # ---- arms: sleeve, fur forearm, paw with toes
    for sd,key in ((-1,'hr'),(1,'hl')):
        g=3+(sd>0); sh=k_((.2,sd*4.9*tw,13.3-.8*sq)); ha=k_(p[key]); v=ha-sh; n=np.linalg.norm(v); mx=p['reach']
        if n>mx: ha=sh+v/n*mx; n=mx
        l=max(4.7,n*.505); el=ik(sh,ha,l,l,(-1.0,sd*.55,-.75)); u.cap(sh,el,2.15,1.95,ve,g=g,k=.3,paint=lambda q,m,t:(m,t+np.where(q>.80,-.16,0))); u.cap(el,ha,1.75,1.65,pw if name=='fox' else f,g=g,k=.3); u.ell(ha,(2.15,2.1,2.1),pw,g=g,k=.5)
        w=(ha-el)/(np.linalg.norm(ha-el)+1e-6); 
        for o in (-.9,0,.9): u.ell(ha+w*1.35+k_((0,o*.9,o*.25)),(.85,.8,.8),pw,g=g,k=.25)
        u.pts['hand'+('R' if sd<0 else 'L')]=ha.copy()
    LR=rotm(0,p['lean']); u.xf(LR,(p['x'],0,p['z']),(0,0,hip))
    # ---- legs with knees; harness loops on the thighs; feet with toes
    for sd,key,pk2 in ((-1,'fr','frp'),(1,'fl','flp')):
        g=5+(sd>0); ft=k_(p[key]); hp=LR@k_((0,sd*2.8,0))+k_((p['x'],0,hip+p['z'])); FR=rotm(0,p[pk2]); an=ft+FR@k_((-.5,0,1.9)); n=np.linalg.norm(an-hp); l=max(3.2,n*.53); kn=ik(hp,an,l,l,(1,sd*.12,.25))
        b.cap(hp,kn,2.85,2.45,f,g=g,k=.6,paint=lambda q,m,t:(np.where((q>.30)&(q<.62),MID['strap'],m),t+np.where((q>.52)&(q<.62),-.10,0))); b.cap(kn,an,2.35,1.9,f,g=g,k=.6)
        b.ell(ft+FR@k_((1.0,0,1.5)),(3.3,2.35,1.65),pw,g=g,k=.7,R=FR)
        for o in (-1,0,1): b.ell(ft+FR@k_((3.7-.35*abs(o),o*1.25,1.15)),(1.15,.85,.95),pw,g=g,k=.3,R=FR)
    b.join(u)
    if p['pitch']: b.xf(rotm(0,p['pitch']),(0,0,0),(0,0,p['pz']))
    return b
