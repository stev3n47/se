"""People who climb. The same skeleton as the animals in cast2.py, so every move, face and the hug work for them too.
A person is a line in PEOPLE: pick from the lists below. `python3 people.py` draws them all to /tmp/people.png, in a few seconds.

  skin    porcelain, light, warm, tan, brown, deep
  hair    black, umber, brown, auburn, blond, grey, or any colour from MATS (pink, teal, violet ...)
  style   buzz, short, swept, curly, afro, bob, long, ponytail, bun, bald
  fringe  none, side, full          parted hair over the forehead
  beard   none, stubble, short, full
  top     hoodie, tee, jacket       and its colour in `vest`, the trim in `trim`
  legs, shoes                       any colour from MATS
  extra   any of: glasses, sunnies, beanie, cap, earrings, freckles, headband
"""
from core import *
import numpy as np
SKINS={'porcelain':'7a4450 b47468 dca48e f2c8ae fde2cc fff4e6','light':'6e3c44 a8665a d2967a ecbc9a fad8b8 ffeed6','warm':'5e3038 965444 c08460 dea87c f2c89c ffe4c0','tan':'4c2832 80463a aa6c4c cc8e64 e4b084 f8d2a8',
 'brown':'341c28 5c3230 824c3a a66a4c c48a66 e0ae88','deep':'22141f 3e2228 5a3430 784a3c 986650 ba8a6c'}
HAIRS={'black':'0a0912 12111c 1c1b2a 2a2a3e 3e4058 626884','umber':'150d14 24161a 382420 4e342a 684838 8a6650','brown':'24141c 3c2224 58342a 744834 926244 b48660','auburn':'32141c 5a2224 86362a ae5434 d07a4c ecaa78','blond':'5a3a30 8e6238 be8c44 e0b45c f6d684 fff0b8','grey':'34384a 565c70 7e8698 a6aebc ccd4dc eef2f4'}
CLOTH={'denim':'141c38 22325a 34507e 4e74a2 7a9cc0 aec8dc','black_cloth':'0f0e1a 1a1a2a 2a2a3e 3e4058 5a5e7a 8288a4','green':'12301e 1e4c2c 306e3c 4c9450 7cb86c b4dc98','sand':'4a3434 78584a a4805e c8a67c e4c89e f8e6c4','sole':'5c6288 8e98b6 bcc6d8 e0e7ec f8fafa ffffff'}
NEW={**{'skin_'+k:v for k,v in SKINS.items()},**{'hair_'+k:v for k,v in HAIRS.items()},**CLOTH}
_=dict(skin='warm',hair='umber',style='short',fringe='side',beard='none',top='hoodie',vest='teal',trim='white',legs='denim',shoes='red',pack='canvas',iris=(96,62,44),extra=())
def who(**k): d=dict(_); d.update(k); return d
# Two blank climbers, made up, to show the range. The real ones go here too
PEOPLE={'robin':who(),'kit':who(skin='light',hair='auburn',style='long',fringe='full',top='jacket',vest='yellow',trim='cream',legs='black_cloth',shoes='white',pack='roll',iris=(78,124,92))}
def brow_of(s): # the colour of the eyebrows
    return tuple(int(NEW['hair_'+s['hair']].split()[1][i:i+2],16) for i in (0,2,4)) if 'hair_'+s['hair'] in NEW else (60,36,40)
# more, only for the picture that shows what the lists can do
SAMPLES={'a':who(skin='deep',hair='black',style='afro',fringe='none',vest='violet',top='tee',legs='sand',extra=('earrings',)),'b':who(skin='tan',hair='black',style='swept',beard='short',vest='red',top='jacket',extra=('glasses',)),
 'c':who(skin='brown',hair='umber',style='curly',fringe='full',vest='pink',top='hoodie',shoes='teal'),'d':who(skin='porcelain',hair='blond',style='ponytail',vest='green',top='tee',legs='denim',extra=('freckles',)),
 'e':who(skin='warm',hair='grey',style='buzz',fringe='none',beard='full',vest='sand',top='jacket',legs='black_cloth',extra=('beanie',)),'f':who(skin='light',hair='black',style='bun',fringe='side',vest='teal',top='hoodie',extra=('sunnies',))}
def build(s,p,M,ik):
    """the same pose numbers as cast2.build: see P0 there. M: number of every colour by name"""
    sk=M['skin_'+s['skin']]; hc_=s['hair']; ha_=M['hair_'+hc_] if 'hair_'+hc_ in M else M[hc_]; ve=M[s['vest']]; tr=M[s['trim']]; lg=M[s['legs']]; sh_=M[s['shoes']]; pk=M[s['pack']]; top=s['top']; ex=s['extra']; st=s['style']
    b=Body(); u=Body(); sq=p['sq']; hip=7.0; tw=1+.08*sq; th=1-.10*sq; k_=lambda v:np.array(v,float)
    # ---- body: shirt, jacket or hoodie, and the climbing harness
    def torso(q,m,t):
        x,y,z=q.T; a=np.arctan2(y,x); front=x>0; ay=np.abs(y); m=np.where(z<-2.6,lg,ve)
        if top=='jacket': m=np.where((m==ve)&front&(ay<1.0+.34*(z+1))&(z>-.6),tr,m); t=t+np.where((m==ve)&front&(ay<1.45+.34*(z+1))&(z>-.9),-.16,0); t=t+np.where((m==ve)&front&(ay<.34)&(z<=-.6),-.24,0)
        elif top=='hoodie':
            pocket=(m==ve)&front&(ay<2.9-.35*(z+1.2))&(z<.5)&(z>-2.1); edge=pocket&((z>.16)|(ay>2.5-.35*(z+1.2))); t=t+np.where(edge,-.17,np.where(pocket,.03,0)); m=np.where((m==ve)&front&(np.abs(ay-1.15)<.26)&(z>1.2)&(z<3.6),tr,m)
        else: m=np.where((m==ve)&front&(z>3.5-.20*ay)&(ay<2.4),sk,m); m=np.where((m==ve)&(np.abs(z-.7)<.62),tr,m)
        belt=(z<-2.0)&(z>-3.4); m=np.where(belt,M['strap'],m); return m,t+np.where(belt&(z>-2.35),.14,0)
    u.ell((0,0,10.6-.5*sq),(4.3*tw,4.9*tw,5.5*th),ve,g=0,paint=torso)
    if top=='hoodie': u.tor((-.7,0,14.9-.7*sq),4.0,4.5,1.45,ve,g=0,k=.9,R=rotm(0,.34)); u.ell((-4.4,0,14.0-.6*sq),(2.0,3.6,2.1),ve,g=0,k=1.2)
    elif top=='jacket': u.tor((.1,0,14.7-.7*sq),3.5,3.9,1.05,ve,g=0,k=.5,R=rotm(0,.16))
    u.cap((.4,0,13.6-.6*sq),(.6,0,16.4-.8*sq),2.1,2.1,sk,g=0)
    dim=lambda q,m,t:(m,t*.80-.05); u.box((4.5*tw,0,7.9-.4*sq),(.6,.9,.75),.35,M['metal'],g=9,paint=dim); u.tor((5.2*tw,0,6.7-.4*sq),1.15,1.0,.40,M['metal'],g=9,R=rotm(0,pi/2-.15),paint=dim); u.pts['rope']=k_((6.1*tw,0,7.2-.4*sq))
    # ---- a smaller pack than the animals wear, so more of the person shows
    def flap(q,m,t): x,y,z=q.T; t=t+np.where(np.abs(z-.8)<.24,-.26,0); return np.where((np.abs(np.abs(y)-1.5)<.45)&(z<1.5),M['strap'],m),t
    u.box((-5.2*tw,0,11.0-.5*sq),(1.9,3.1,3.2),1.1,pk,g=2,paint=flap); u.cap((-5.5*tw,-2.9,15.2-.6*sq),(-5.5*tw,2.9,15.2-.6*sq),1.45,1.45,M['canvas'] if s['pack']=='roll' else M['roll'],g=2,paint=lambda h,m,t:(np.where(np.abs(np.abs(h-.5)-.24)<.055,M['strap'],m),t))
    for sd in (-1,1): u.cap((-2.4,sd*3.4,14.2-.6*sq),(2.0,sd*3.6,13.7-.6*sq),.58,.58,M['strap'],g=0,bias=.15); u.cap((2.0,sd*3.6,13.7-.6*sq),(3.1*tw,sd*3.2,9.0-.5*sq),.5,.5,M['strap'],g=0,bias=.15)
    # ---- head
    hc=k_((.8+p['hx'],0,20.6+p['hz']-1.0*sq)); h=Body(); G=1; hr=(6.7,7.1,6.9); beard=s['beard']; de=k_(p['de']); dt=k_(p['dt']); hat='beanie' in ex or 'cap' in ex
    def face(q,m,t):
        x,y,z=q.T; ay=np.abs(y); m=np.full(x.shape,sk); bl=(x>2.0)&(np.abs(ay-4.5)<1.25)&(np.abs(z+2.1)<.75); t=t+np.where(bl,-.02,0); m=np.where(bl&(beard!='full'),M['blush_'+s['skin']],m)
        if 'freckles' in ex: t=t-np.where((x>3)&(((np.abs(ay-3.6)<.30)&(np.abs(z+1.5)<.34))|((np.abs(ay-4.7)<.30)&(np.abs(z+1.1)<.34))|((np.abs(ay-2.6)<.3)&(np.abs(z+1.0)<.34))),.26,0)
        if st=='buzz': cut=(z>3.5-.9*(x<2)*(1-x/3))|((x<-1.2)&(z>-3.4)); m=np.where(cut,ha_,m); t=t+np.where(cut,.02,0)
        if beard!='none':
            jaw=(x>-1.4)&(z<-2.5-.10*x+np.where(ay>3.4,(ay-3.4)*.95,0)); lip=(x>4.6)&(ay<2.3)&(np.abs(z+2.45)<.42); gap_=(x>5.0)&(ay<1.5)&(np.abs(z+3.6)<.62)
            if beard=='stubble': t=t-np.where(jaw|lip,.15,0)
            else: m=np.where((jaw|lip)&~gap_,ha_,m)
        return m,t
    h.ell((0,0,0),hr,sk,g=G,paint=face); h.ell((2.2,0,-4.0),(3.9,4.2,2.7),sk,g=G,k=1.5,paint=(lambda q,m,t:(np.full(len(t),ha_) if beard in('short','full') else m,t-(.15 if beard=='stubble' else 0))) if beard!='none' else None)
    if beard=='full': h.ell((3.6,0,-6.0),(2.7,3.4,2.3),ha_,g=G,k=1.2)
    h.ell((6.7,0,-1.35),(1.05,.95,.85),sk,g=G,k=.25,bias=.10)
    for sd in (-1,1):
        if not(st in('long','bob') and not hat): h.ell((-.2,sd*7.3,-1.1),(1.6,1.25,2.05),sk,g=14,bias=.08,paint=lambda q,m,t:(m,t-np.where((np.abs(q[:,0]-.2)<.7)&(np.abs(q[:,2])<.95),.26,0)))
        if 'earrings' in ex: h.ell((-.1,sd*7.7,-3.1),(.75,.6,.85),M['gold'],g=12,bias=.22)
    # ---- hair. It is a cap that sits back on the head, so the face stays open, and then whatever the style adds
    H_=lambda c,r,k=1.0,g=G: h.ell(c,r,ha_,g=g,k=k); L_=lambda a,b,ra,rb,k=.9,g=G: h.cap(a,b,ra,rb,ha_,g=g,k=k); hg=11
    if st not in('bald','buzz'):
        H_((-1.35,0,1.75),(6.95,7.55,6.55),.2,hg)
        if s['fringe']=='side' and not hat: # parted on one side and combed over
            for i,(y0,y1,z1) in enumerate(((-2.2,-5.6,3.3),(-1.6,-1.8,4.1),(-1.3,1.6,4.3),(-.8,4.9,3.1))): L_((1.6,y0,7.3),(5.5-.11*y1*y1,y1,z1),1.75,1.0,.8,hg)
        elif s['fringe']=='full' and not hat:
            for y1 in (-5.2,-3.0,-.8,1.4,3.6,5.4): L_((1.8,y1*.55,7.0),(5.75-.10*y1*y1,y1,2.9+.10*abs(y1)),1.6,1.05,.7,hg)
    if st=='swept': # longer on top, pushed up and back
        for y1 in (-4.4,-2.2,0,2.2,4.4): a_=k_((5.1-.13*y1*y1,y1,4.7)); c_=k_((4.1-.10*y1*y1,y1*.95,7.9-.06*abs(y1))); L_(a_,c_,1.25,1.75,.7,hg); L_(c_,(-3.4,y1*.9,8.0-.16*abs(y1)),1.75,1.9,.9,hg)
    if st=='short' and not hat: L_((.5,-.8,7.2),(1.7,.5,9.3),1.1,.3,.8,hg); L_((-1.2,.8,7.4),(-1.0,2.0,9.2),1.1,.3,.8,hg)
    if st in('curly','afro'):
        big=st=='afro'; n=0; R0=(8.6,9.0,8.0) if big else (7.6,8.1,7.0); r0=2.5 if big else 2.0
        for zz in ((-.45,-.12,.22,.55,.85) if big else (-.30,.05,.40,.72,.95)):
            c=(1-zz*zz)**.5; m_=max(3,int(11*c))
            for i in range(m_):
                a=2*pi*(i+.5*(n%2))/m_; v=(cos(a)*c,sin(a)*c,zz);
                if v[0]>.40 and zz<(.50 if hat or s['fringe']!='full' else .34): continue
                H_((-1.2+v[0]*R0[0]*.86,v[1]*R0[1]*.90,1.4+v[2]*R0[2]),(r0,r0,r0*.95),.5,hg)
            n+=1
    if st in('bob','long'):
        low=-4.6 if st=='bob' else -10.2; w=de*(.5 if st=='bob' else 1.0)
        for sd in (-1,1):
            e_=k_((-.4,sd*7.3,low+1.4))+w; m_=k_((.5,sd*7.55,-2.2))+w*.35; L_((.3,sd*6.5,3.2),m_,2.1,1.9,.9,hg); L_(m_,e_,1.9,1.15 if st=='long' else 1.5,.9,hg)
        for y1 in (-4.6,-1.6,1.6,4.6): e_=k_((-5.4,y1*1.15,low))+w; m_=k_((-6.4,y1*1.1,-2.6))+w*.4; L_((-5.6,y1,2.6),m_,2.7,2.6,1.2,hg); L_(m_,e_,2.6,1.5,1.2,hg)
    if st=='ponytail': # it swings like the animals' tails do
        a0=k_((-7.3,0,4.4)); a1=k_((-10.8,p['tail']*.5,3.4))+dt*.30; a2=k_((-12.0,p['tail']*.9,-1.0))+dt*.65; a3=k_((-11.0,p['tail']*1.2,-5.6))+dt; h.ell(a0,(1.2,1.5,1.5),tr,g=12); L_(a0,a1,1.6,2.3,.9,hg); L_(a1,a2,2.3,2.0,.9,hg); L_(a2,a3,2.0,.5,.9,hg)
    if st=='bun': H_((-4.2,0,9.1),(3.3,3.4,3.0),.3,hg); h.tor((-3.5,0,7.1),2.0,2.1,.55,tr,g=12,R=rotm(0,-.5))
    # ---- hats, glasses
    if 'beanie' in ex: h.ell((-1.0,0,3.0),(7.4,7.9,7.0),M['red'] if s['vest']!='red' else M['teal'],g=13,paint=lambda q,m,t:(m,t+np.where((np.floor(np.arctan2(q[:,1],q[:,0])*6)%2)==0,.05,-.05)*(q[:,2]>-1))); h.tor((-.6,0,3.4),6.6,7.1,1.25,M['red'] if s['vest']!='red' else M['teal'],g=13,bias=.10); h.ell((-1.6,0,10.6),(2.0,2.0,1.9),M['white'],g=13,k=.2)
    if 'cap' in ex: h.ell((-1.1,0,2.9),(7.3,7.8,6.3),ve,g=13); h.ell((6.2,0,4.0),(4.6,4.9,.85),ve,g=13,k=.4,R=rotm(0,.12),bias=-.05); h.ell((-1.1,0,9.2),(.9,.9,.6),tr,g=13)
    if 'headband' in ex: h.tor((-.5,0,3.3),6.85,7.35,.85,tr,g=13,R=rotm(0,-.12))
    for sd in (-1,1):
        d=k_((.80,sd*.50,.06)); d/=np.linalg.norm(d); h.eyes.append((d*k_(hr),d,sd))
        if 'glasses' in ex or 'sunnies' in ex:
            c=d*k_(hr)*1.07; yaw=sd*.50; GR=rotm(yaw,0)@rotm(0,pi/2); h.tor(c,2.75,2.55,.30,M['dark'],g=10,R=GR,bias=.06); h.cap(c+k_((-.9,sd*1.9,.5)),(-.6,sd*7.5,.3),.34,.30,M['dark'],g=10,bias=.05)
            if 'sunnies' in ex: h.ell(c-d*.1,(.35,2.3,2.1),M['glass'],g=10,R=rotm(yaw,0),paint=lambda q,m,t:(np.full(len(t),M['dark']),np.where(q[:,2]+q[:,1]*.6>1.0,.62,.30)))
    if 'glasses' in ex or 'sunnies' in ex: h.cap((6.9,-1.0,.7),(6.9,1.0,.7),.32,.32,M['dark'],g=10,bias=.1)
    if p['puff']:
        near=-1 if p['hy']<=0 else 1
        for sd in (-1,1): a=p['puff']*(1 if sd==near else .35); h.ell((hr[0]*.60,sd*hr[1]*.60,-2.5),(1.7+.9*a,1.8+1.0*a,1.6+.7*a),sk,g=G,k=1.6,paint=lambda q,m,t,r=1.2+.6*a:(np.where((q[:,1]**2+(q[:,2]-.2)**2<r*r)&(beard!='full'),M['blush_'+s['skin']],m),t+.06))
    h.pts['mouth']=k_((6.6,0,-3.6)); h.pts['mouthR']=k_((6.5,-1.3,-3.6)); h.pts['mouthL']=k_((6.5,1.3,-3.6)); h.pts['templeR']=k_((hr[0]*.45,-hr[1]*.86,hr[2]*.42)); h.pts['templeL']=k_((hr[0]*.45,hr[1]*.86,hr[2]*.42))
    h.xf(rotm(p['hy'],p['hp']),hc); h.pts['headn']=rotm(p['hy'],p['hp'])@k_((1,0,0)); u.join(h)
    # ---- arms. Bare from the elbow in a tee
    for sd,key in ((-1,'hr'),(1,'hl')):
        g=3+(sd>0); sh=k_((.2,sd*4.5*tw,13.3-.8*sq)); ha=k_(p[key]); v=ha-sh; n=np.linalg.norm(v); mx=p['reach']
        if n>mx: ha=sh+v/n*mx; n=mx
        l=max(4.7,n*.505); el=ik(sh,ha,l,l,(-1.0,sd*.55,-.75)); u.cap(sh,el,1.95,1.75,ve,g=g,k=.3,paint=(lambda q,m,t:(np.where(q>.62,sk,m),t+np.where(np.abs(q-.60)<.05,-.14,0))) if top=='tee' else None); u.cap(el,ha,1.55,1.40,sk if top=='tee' else ve,g=g,k=.3,paint=None if top=='tee' else (lambda q,m,t:(np.where(q>.80,tr if top=='hoodie' else m,m),t+np.where((q>.74)&(q<.80),-.16,0)))); u.ell(ha,(1.75,1.7,1.75),sk,g=g,k=.35)
        w=(ha-el)/(np.linalg.norm(ha-el)+1e-6)
        for o in (-.7,0,.7): u.ell(ha+w*1.15+k_((0,o*.9,o*.25)),(.75,.65,.65),sk,g=g,k=.25)
        u.pts['hand'+('R' if sd<0 else 'L')]=ha.copy()
    LR=rotm(0,p['lean']); u.xf(LR,(p['x'],0,p['z']),(0,0,hip))
    # ---- legs in trousers, shoes with a pale sole
    for sd,key,pk2 in ((-1,'fr','frp'),(1,'fl','flp')):
        g=5+(sd>0); ft=k_(p[key]); hp=LR@k_((0,sd*2.5,0))+k_((p['x'],0,hip+p['z'])); FR=rotm(0,p[pk2]); an=ft+FR@k_((-.5,0,1.9)); n=np.linalg.norm(an-hp); l=max(3.2,n*.53); kn=ik(hp,an,l,l,(1,sd*.12,.25))
        b.cap(hp,kn,2.65,2.30,lg,g=g,k=.6,paint=lambda q,m,t:(np.where((q>.30)&(q<.58),M['strap'],m),t+np.where((q>.48)&(q<.58),-.10,0))); b.cap(kn,an,2.25,1.95,lg,g=g,k=.6,paint=lambda q,m,t:(m,t+np.where(q>.86,.10,0)))
        sole=lambda q,m,t:(np.where(q[:,2]<-.62,M['sole'],np.where((q[:,0]>.3)&(q[:,0]<2.0)&(np.abs(q[:,1])<.9)&(q[:,2]>.9),M['sole'],m)),t); b.ell(ft+FR@k_((1.3,0,1.55)),(3.7,2.20,1.75),sh_,g=g,k=.5,R=FR,paint=sole)
    b.join(u)
    if p['pitch']: b.xf(rotm(0,p['pitch']),(0,0,0),(0,0,p['pz']))
    return b
if __name__=='__main__':
    import sys; from paint2 import *; import moves2 as mv
    allp={**PEOPLE,**SAMPLES}
    for n in SAMPLES: register(n,SAMPLES[n])
    y=(38,142); show([[sprite(n,pose(**mv.idle(0)),np.radians(a) )[0][8:88,12:82] if a==38 else sprite(n,mirror(pose(**mv.idle(0))),np.radians(a))[0][8:88,12:82] for n in list(allp)[r:r+4] for a in y] for r in (0,4)],'/tmp/people.png',3)
