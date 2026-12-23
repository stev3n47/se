from paint2 import *
from fx2 import *
# extra materials for the world
def addm(n,s): MATS[n]=s; i=len(MID); MID[n]=i; RAMPS[i]=ramp(s,7)
addm('wood','2c1a26 58303a 8a523e b87c4e dca870 f4d8a0'); addm('woodd','24162a 442832 6a3e38 90603f b88858 dcb888'); addm('rock','1d1a30 35324f 55527a 7c78a2 a9a3c2 dcd6de'); addm('buoy','4a1230 88243c c4384a ec6458 fb9a80 ffd0bc')
addm('green','0c3440 14585c 22857a 4cb494 90dcb4 dcfad8'); addm('cork','3e2430 6e4438 a07048 cc9c64 ecc890 fff0c4'); addm('paper','7c5a58 b08e78 d8bc96 f2e0b8 fff6dc ffffff'); addm('iron','14141f 282a3c 444a60 6c758c a0aabc dce4ea'); addm('grass','102a34 1c463e 2f6a46 4c924c 78b850 b8de68')
addm('lamp','d88030 f8b848 ffd870 fff0a8 fffbe0 ffffff'); addm('sky','1c3a58 2c5a7c 4888a8 7cb8c8 bce4e4 f4ffff'); addm('star','6e2a40 a8463e e0703c fba050 ffd080 fff0c0'); addm('beak','8a3a24 c8602c f09838 ffc85c ffe89c fff8d0'); addm('coal','0c0a14 1c1826 322a3a 54424c 86625c b88c74')
M=MID
def draw(b,yaw,w,h,foot,ss=3,eyes=(),outline=True,ex=.86):
    ax,ay=foot; o,order,V,_=cast(b,yaw,w,h,ax,ay,ss); hit,tone,mat,grp=shade(o,order,V,b,False); tone=tone*ex; vis,m,t,gg,d,nn=compose(o,hit,tone,mat,grp,ss,w,h); im,nm=finish(vis,m,t,nn,outline=outline,W=w,H=h)
    for q,c in eyes:
        q=V@np.array(q,float); x=int(round(ax+SC*q[0]-.5)); y=int(round(ay+SC*(-q[2]+TILT*q[1])-.5))
        for dx,dy,k in c:
            if 0<=y+dy<h and 0<=x+dx<w and vis[y+dy,x+dx]: im[y+dy,x+dx,:3]=k
    return im,nm
grain=lambda ax:(lambda q,m,t:(m,t-.13*(np.abs(((q[:,ax]*.62+.5*np.sin(q[:,(ax+1)%3]*.55+q[:,ax]))%1)-.5)<.13)+.05*(np.abs(((q[:,ax]*.62+.3)%1)-.5)<.10)))
def campfire(lit,f=0,n=12):
    b=Body()
    for i in range(9):
        a=2*pi*i/9+.2; r=2.0+.55*((i*7)%3)/2; b.ell((7.4*cos(a),7.4*sin(a),1.0),(r,r*.95,r*.86),M['rock'],g=i+20,R=rotm(a))
    for i in range(5): a=2*pi*i/5+.5; b.cap((5.6*cos(a),5.6*sin(a),1.5),(-.7*cos(a),-.7*sin(a),6.4),1.5,1.15,M['wood' if i%2 else 'woodd'],g=i+1,paint=lambda h,m,t:(np.where(h>.58,M['coal'],m),t))
    b.ell((0,0,.6),(5.6,5.6,.9),M['coal'],g=9); w,h,ft=64,68,(32,56); im,nm=draw(b,0,w,h,ft)
    if lit:
        back=im.copy(); flame(im,f,n,ft[0],ft[1]-4,28,9.5); row=ft[1]+2; k=back[row:,:,3]>0; im[row:][k]=back[row:][k]
        for y in range(h):          # stones and logs catch the light
            for x in range(w):
                if back[y,x,3] and (im[y,x]==back[y,x]).all():
                    dd=np.hypot(x-ft[0],(y-ft[1]+3)*1.4)
                    if dd<15 and nm[y,x,2]>.35: im[y,x,:3]=np.clip(im[y,x,:3].astype(int)*[1.28,1.05,.80]+[26,8,0],0,255)
    return im,nm
def bottle(f=0,n=16):
    b=Body(); b.cap((0,0,3.3),(0,0,8.2),3.4,3.35,M['green'],g=0,paint=lambda h,m,t:(m,t)); b.cap((0,0,9.6),(0,0,13.6),2.3,1.35,M['green'],g=0,k=1.8); b.tor((0,0,13.7),1.3,1.3,.5,M['green'],g=0); b.cap((0,0,14.4),(0,0,15.8),1.25,1.1,M['cork'],g=1)
    b.cap((1.9,0,3.4),(1.9,0,8.6),1.85,1.85,M['paper'],g=0,bias=.4,paint=lambda h,m,t:(np.where(np.abs(h-.5)<.09,M['red'],m),t+.10-.12*((h*9).astype(int)%2)*(np.abs(h-.5)>.16)))
    b.ell((-2.1,1.5,7.6),(1.5,.8,3.0),M['green'],g=0,bias=.12,paint=lambda q,m,t:(m,np.full(len(t),.93))); b.xf(rotm(0,.28),(0,0,0),(0,0,7)); return draw(b,2*pi*f/n,36,40,(18,34),ex=.95)
def crate(yaw=.42):
    b=Body(); e=7.4; b.box((0,0,7.4),(e-1.0,e-1.0,e-1.0),.2,M['woodd'],paint=lambda q,m,t:(m,t-.22*((q[:,2]*.42+10)%1<.12)-.05*((q[:,2]*.42+10).astype(int)%2)))
    for sx in (-1,1):
        for sy in (-1,1):
            b.box((sx*(e-1.1),sy*(e-1.1),7.4),(1.3,1.3,e),.3,M['wood'],g=1,paint=grain(0))
            for z in (1.2,13.6):
                b.box((0,sx*(e-1.1),z),(e,1.3,1.25),.3,M['wood'],g=2,paint=grain(2)); b.box((sx*(e-1.1),0,z),(1.3,e,1.25),.3,M['wood'],g=2,paint=grain(2))
        b.box((0,sx*(e-.9),7.4),(8.0,.75,1.15),.2,M['wood'],g=3,R=rotm(0,.78),paint=grain(2)); b.box((sx*(e-.9),0,7.4),(.75,8.0,1.15),.2,M['wood'],g=3,R=rotm(0,0,.78),paint=grain(2))
        for sy in (-1,1):
            for z in (1.2,13.6):
                b.ell((sx*(e-1.0),sy*(e+.2),z),(.42,.42,.42),M['iron'],g=4); b.ell((sx*(e+.2),sy*(e-1.0),z),(.42,.42,.42),M['iron'],g=4)
    return draw(b,yaw,44,46,(22,36))
def barrel():
    b=Body(); n=13
    for i in range(n):
        a=2*pi*i/n; 
        for z0,z1,r0,r1 in ((.8,8.4,5.0,6.0),(8.4,16,6.0,5.0)): b.cap((r0*cos(a),r0*sin(a),z0),(r1*cos(a),r1*sin(a),z1),1.62,1.62,M['wood' if i%3 else 'woodd'],g=0,k=.12)
    b.ell((0,0,15.4),(5.2,5.2,.8),M['woodd'],g=1,paint=lambda q,m,t:(m,t-.2*((q[:,0]*.4+9)%1<.14)))
    for z,r in ((3.2,5.85),(13.4,5.85),(6.2,6.7),(10.6,6.7)): b.tor((0,0,z),r+.75,r+.75,.75,M['iron'],g=2)
    return draw(b,.15,40,48,(20,38))
def buoy(f=0,n=12):
    t=2*pi*f/n; b=Body(); b.ell((0,0,5),(7.6,7.6,5.4),M['buoy'],paint=lambda q,m,t:(np.where(np.abs(q[:,2]-.4)<1.4,M['white'],m),t)); b.tor((0,0,9.6),3.0,3.0,.7,M['iron'],g=1)
    for i in range(4): a=pi/2*i+.6; b.cap((3.6*cos(a),3.6*sin(a),9.6),(1.4*cos(a),1.4*sin(a),17.6),.6,.55,M['iron'],g=1)
    b.tor((0,0,14),2.2,2.2,.45,M['iron'],g=1); b.box((0,0,17.6),(2.2,2.2,.6),.3,M['buoy'],g=2); b.cap((0,0,18.6),(0,0,20.2),1.75,1.75,M['lamp'],g=3,paint=lambda h,m,t:(m,t*0+(.72 if f%12<6 else .30))); b.ell((0,0,22.2),(2.2,2.2,.9),M['buoy'],g=2); b.ell((0,0,23.2),(.6,.6,.7),M['metal'],g=2)
    b.xf(rotm(0,.13*sin(t),.10*cos(t)),(0,0,-1.4+.9*sin(t+.8)),(0,0,2)); return draw(b,.2,44,56,(22,46))
def lift(w=48):
    b=Body(); n=int(w//5.4); W_=w/n
    for i in range(n): j=h01(np.array([i]),np.array([7]))[0]; b.box((-w/2+W_*(i+.5),(j-.5)*.9,-1.9),(W_/2-.18,7.9+.5*j,1.65),.45,M['wood' if (i*5)%3 else 'woodd'],g=i%2+1,paint=grain(0)); [b.ell((-w/2+W_*(i+.5),y,-.15),(.42,.42,.3),M['iron'],g=6) for y in (-5.4,5.4)]
    for y in (-5.4,5.4): b.box((0,y,-4.6),(w/2-.6,1.3,1.25),.4,M['woodd'],g=3,paint=grain(2))
    for x in (-w/2+3.6,w/2-3.6):
        for y in (-6.0,6.0): b.tor((x,y,.3),1.7,1.7,.75,M['rope'],g=4,paint=lambda q,m,t:(m,t-.16*((np.arctan2(q[:,1],q[:,0])*2.2)%1<.35)))
        for y in (-7.2,7.2): b.cap((x,y,-.2),(x,y,-5.8),.8,.75,M['rope'],g=5,paint=lambda h,m,t:(m,t-.18*((h*4)%1<.35)))
    return draw(b,0,int(w*SC)+12,40,(int(w*SC)//2+6,16))
def plank(k):
    b=Body()
    for i in range(6):
        c=abs(i-2.5); dz=[0,-.2,-1.6,-6.5][k]*(1.3-c/2.5); an=[0,.03,.10,.42][k]*(1 if i<3 else -1); gp=[1,1.02,1.06,1.16][k]; j=h01(np.array([i]),np.array([3]))[0]
        b.box(((-13.2+i*5.3)*gp,(j-.5)*1.6,-1.9+dz-(j*1.5 if k>1 else 0)),(2.45,6.6+j,1.5),.5,M['woodd' if i%2 else 'wood'],g=i,R=rotm(0,an+(j-.5)*.14*k,(j-.5)*.22*k),paint=grain(0))
    for y in (-4.6,4.6):
        for i in range(5): z=lambda q:[-.1,-.3,-1.6,-5][k]*(1-(abs(q-2.5)/2.5)**2)+.1; b.cap((-14.5+i*5.8,y,z(i)),(-14.5+(i+1)*5.8,y,z(i+1)),.65,.65,M['rope'],g=8,paint=lambda h,m,t:(m,t-.18*((h*3)%1<.35)))
    return draw(b,0,68,54,(34,18))
def ring():
    b=Body(); b.box((0,-1.2,9),(3.6,1.3,4.0),.9,M['iron'])
    for sx in (-1,1):
        for sz in (-1,1): b.ell((sx*2.4,-2.4,9+sz*2.8),(.7,.5,.7),M['metal'],g=1)
    b.ell((0,-2.6,8.6),(1.3,1.3,1.2),M['metal'],g=2); b.tor((0,-3.6,5.0),3.6,3.9,.95,M['metal'],g=3,R=rotm(0,0,pi/2-.18)); return draw(b,0,28,36,(14,28))
VESTS=('yellow','red','teal','violet')
def tagring(k,col):
    """a ring that belongs to one player: k=1 has one long ribbon, k=2 has two short ones, in that player's vest colour"""
    b=Body(); b.box((0,-1.2,9),(3.6,1.3,4.0),.9,M['iron'])
    for sx in (-1,1):
        for sz in (-1,1): b.ell((sx*2.4,-2.4,9+sz*2.8),(.7,.5,.7),M['metal'],g=1)
    b.ell((0,-2.6,8.6),(1.3,1.3,1.2),M['metal'],g=2); b.tor((0,-3.6,5.0),3.6,3.9,.95,M['metal'],g=3,R=rotm(0,0,pi/2-.18)); im,nm=draw(b,0,28,50,(14,28)); r=RAMPS[M[col]]
    tail=(' oooooo ','o5543322o','o6554322o','oo55432oo',' o54432o ',' o65432o ',' o65432o ',' o55432o ',' o54432o ',' o65432o ',' o65432o ',' o55432o ',' o5oo32o ',' oo  oo  ') if k==1 else (' oooooo ','o5543322o','o6554322o','oo54432oo','o543oo32o','o654oo432o','o654 o432o','o543 o321o','o65o  o32o','ooo    ooo')
    for j,row in enumerate(tail):
        for i,c in enumerate(row):
            if c==' ': continue
            y,x=29+j,14-len(tail[1])//2+i; im[y,x,:3]=INK if c=='o' else r[int(c)]; im[y,x,3]=255; nm[y,x]=VIEW
    return im,nm
def coil():
    b=Body(); tw=lambda q,m,t:(m,t-.20*((np.arctan2(q[:,1],q[:,0])*3.4+q[:,2]*.6)%1<.34)+.05)
    for l in range(4): r=6.0-.35*l; b.tor((.25*(-1)**l,.2*(-1)**l,1.15+2.0*l),r,r,1.2,M['rope'],g=l,paint=tw)
    b.tor((0,0,7.8),4.0,4.0,1.1,M['rope'],g=5,paint=tw); b.cap((5.2,1.5,7.0),(8.6,-3.5,2.2),1.15,1.1,M['rope'],g=6,paint=lambda h,m,t:(m,t-.2*((h*4)%1<.35))); b.cap((8.6,-3.5,2.2),(10.5,-7.0,1.0),1.1,1.25,M['rope'],g=6,k=.4,paint=lambda h,m,t:(np.where(h>.7,M['red'],m),t-.2*((h*3)%1<.35))); return draw(b,.2,44,36,(21,26))
PEYE=[(0,0,INK),(1,0,INK),(0,1,INK),(1,1,INK),(0,0,(255,255,255))]
def gull(st,f=0,n=8,left=False):
    b=Body(); Wt,G,D=M['white'],M['rock'],M['dark']; t=2*pi*f/n; nod=0
    if st=='fly':
        a=sin(t); b.ell((0,0,9),(6.0,3.1,2.9),Wt); b.ell((5.6,0,10.8),(2.9,2.7,2.6),Wt,k=1.4); b.cap((8.2,0,10.4),(10.8,0,9.7),1.05,.55,M['beak'],g=1,paint=lambda h,m,t:(np.where((h>.55)&(h<.8),M['red'],m),t))
        for s in (-1,0,1): b.cap((-4.6,0,9),(-9.4,s*1.8,9.3),1.5,.9,Wt,g=0,k=.8)
        for s in (-1,1):
            e=np.array((-.4,s*6.2,10.2+4.2*a)); tip=np.array((-3.8,s*13.0,9.4+7.6*sin(t-.75)))
            for i,(o,r0,r1) in enumerate(((0,1.5,1.3),(-1.9,1.3,1.2),(-3.6,1.0,.9))): b.cap((1.0+o,s*1.8,10.2),e+np.array((o,0,0)),r0,r1,G if i==0 else M['white'],g=2,k=.5); b.cap(e+np.array((o,0,0)),tip+np.array((o*.6,-s*i*1.6,0)),r1,.6,G if i==0 else M['white'],g=2,k=.5,paint=lambda h,m,t:(np.where(h>.66,D,m),t))
        dz=-1.2*a; ez=11.6
    else:
        dz=0; nod=(0,-.4,-2.4,-4.6,-4.9,-4.4,-1.6,0)[f%8] if st=='peck' else 0; fx=-nod*.45; b.ell((-.5,0,6.6),(6.0,3.5,3.5),Wt); b.ell((-2.8,0,7.3),(5.4,3.9,2.9),G,g=1,paint=lambda q,m,t:(m,t-.14*((q[:,0]*.45+q[:,2]*.35+9)%1<.16)))
        for i in range(3): b.cap((-6,(i-1)*.9,7.4-.3*i),(-11.0,(i-1)*1.0,6.8-.5*i),1.2,.6,D if i!=1 else Wt,g=2)
        b.cap((3,0,7.8),(4.6+fx,0,12.4+nod),2.3,2.2,Wt,g=0,k=1.2); b.ell((5.0+fx,0,13.0+nod),(2.9,2.7,2.7),Wt,k=1.0); b.cap((7.4+fx,0,12.6+nod),(10.0+fx,0,11.6+nod*1.05),1.05,.55,M['beak'],g=3,paint=lambda h,m,t:(np.where((h>.55)&(h<.85),M['red'],m),t))
        for s in (-1,1): b.cap((.2,s*1.6,3.4),(.5,s*1.6,.7),.6,.6,M['beak'],g=4); b.ell((1.4,s*1.6,.5),(1.8,1.1,.5),M['beak'],g=4)
        ez=13.7+nod; dz=0
    ex=6.6 if st=='fly' else 6.0-nod*.45; b.xf(np.eye(3),(0,0,dz)); s=1 if left else -1; return draw(b,np.radians(150 if left else 30),64,50,(32,40),ex=.95,eyes=[((ex,s*2.2,ez+dz),PEYE)])
def starfish():
    b=Body()
    for i in range(5): a=2*pi*i/5+.3; b.cap((0,0,1.2),(5.6*cos(a),5.6*sin(a),.7),2.1,.95,M['star'],g=0,k=.8,paint=lambda h,m,t:(m,t+.16*((h*5)%1<.35)))
    return draw(b,0,26,20,(13,12))
def tuft(kind,f=0,n=8):
    b=Body(); rng=np.random.RandomState(11+kind); t=2*pi*f/n; N_=(13,9,8)[kind]
    for i in range(N_):
        a=rng.uniform(0,2*pi); q=rng.uniform(0,3.6); hh=rng.uniform(5.5,11.5)*(1,.72,.62)[kind]; l=rng.uniform(-3.4,3.4); s=1.3*sin(t+l*.7); x,y=q*cos(a),q*sin(a)*.8; mid=(x+l*.30+s*.3,y,hh*.55); b.cap((x,y,0),mid,1.0,.85,M['grass'],g=i,paint=lambda h,m,t:(m,t+.10*h-.08)); b.cap(mid,(x+l+s,y,hh),.85,.25,M['grass'],g=i,k=.2,paint=lambda h,m,t:(m,t+.12))
    if kind==2:
        for i in range(5):
            a=i*2.1+.4; hh=9.5+2.6*((i*3)%4)/3; x,y=3.8*cos(a),3.0*sin(a); s=1.2*sin(t+i*.8); b.cap((x*.4,y*.4,0),(x+s,y,hh-1),.45,.42,M['grass'],g=30+i)
            for j in range(6): c=2*pi*j/6; b.ell((x+s+1.35*cos(c),y+1.35*sin(c),hh+.2),(1.05,1.05,.95),M['pink'],g=40+i,k=.25,paint=lambda q,m,t:(m,t+.10))
            b.ell((x+s,y,hh+.9),(1.1,1.1,.8),M['pink'],g=40+i,k=.3,paint=lambda q,m,t:(m,t+.22))
    return draw(b,0,38,34,(19,27),ex=1.0)
def lighthouse():
    b=Body(); rng=np.random.RandomState(2)
    for i in range(16): a=2*pi*i/16+rng.uniform(-.1,.1); r=rng.uniform(4.2,6.8); q=17-r*.35; b.ell((q*cos(a),q*.88*sin(a),rng.uniform(.5,2.6)),(r,r*.9,r*.75),M['rock'],g=50+i,R=rotm(a))
    b.ell((0,0,1.4),(16.5,14.6,4.6),M['grass'],g=49)
    def wall(h,m,t): s=(h*5).astype(int)%2==1; return np.where(s,M['buoy'],m),t-.05*((h*30)%1<.10)
    b.cap((0,0,5),(0,0,63),12.2,8.0,M['white'],g=0,paint=wall); b.tor((0,0,6.2),12.6,12.6,1.3,M['rock'],g=1); b.ell((0,0,66),(11.8,11.8,1.6),M['iron'],g=2); b.tor((0,0,64),9.0,9.0,1.3,M['white'],g=2)
    for i in range(16): a=2*pi*i/16; b.cap((10.8*cos(a),10.8*sin(a),67),(10.8*cos(a),10.8*sin(a),71.6),.42,.42,M['iron'],g=3)
    for z in (69.4,71.8): b.tor((0,0,z),10.8,10.8,.5,M['iron'],g=3)
    b.cap((0,0,68),(0,0,77),5.7,5.7,M['lamp'],g=4,paint=lambda h,m,t:(m,np.clip(.55+.35*np.sin(h*3.1),0,.95)))
    for i in range(8): a=2*pi*i/8+.2; b.cap((5.9*cos(a),5.9*sin(a),67.5),(5.9*cos(a),5.9*sin(a),78),.5,.5,M['iron'],g=5)
    b.ell((0,0,80),(8.4,8.4,1.5),M['iron'],g=6); b.ell((0,0,82.6),(7.4,7.4,5.4),M['buoy'],g=7,paint=lambda q,m,t:(m,t-.14*((np.arctan2(q[:,1],q[:,0])*1.9)%1<.14))); b.ell((0,0,88.6),(1.7,1.7,1.7),M['metal'],g=8); b.cap((0,0,89),(0,0,94),.5,.35,M['metal'],g=8)
    b.box((0,-12.0,11.4),(3.7,1.6,6.4),1.5,M['wood'],g=9,paint=grain(0)); b.tor((0,-12.6,12.2),4.2,6.6,.9,M['rock'],g=10,R=rotm(0,0,pi/2)); b.ell((2.0,-13.8,11),(.65,.65,.65),M['gold'],g=11); b.box((0,-14.4,4.6),(5.2,3.0,1.1),.4,M['rock'],g=12)
    for z,y in ((33,-10.3),(50,-9.1)): b.ell((0,y,z),(2.3,1.2,3.0),M['lamp'],g=13,paint=lambda q,m,t:(np.where((np.abs(q[:,0])<.3)|(np.abs(q[:,2])<.3),M['iron'],m),t*0+.55)); b.tor((0,y-.5,z),2.5,3.2,.55,M['white'],g=14,R=rotm(0,0,pi/2))
    return draw(b,0,76,172,(38,150),ex=.93)
