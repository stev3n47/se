from paint2 import *
S=lambda x:sin(2*pi*x); C=lambda x:cos(2*pi*x); lerp=lambda a,b,t:a+(b-a)*t
def ease(t): return t*t*(3-2*t)
def idle(i,n=16):
    t=i/n; b=S(t); return dict(sq=.42*b,hz=-.42*b,hp=.02*S(t+.1),tail=1.5*S(t),tz=.12*C(t),ear=.06*S(t+.2),eye='blink' if i in(11,) else 'open',hr=(1.2,-7.3,8.2-.35*b),hl=(1.2,7.3,8.2-.35*b))
def run(i,n=12):
    t=i/n
    def foot(p,y):
        p%=1
        if p<.42: k=p/.42; return (6.6-13.4*k,y,0.0),(-.28*(1-k/.25) if k<.25 else 0 if k<.62 else .85*(k-.62)/.38)
        k=(p-.42)/.58; return (-6.8+13.4*ease(k),y,6.6*sin(pi*k)**1.0+.6*sin(2*pi*k)),lerp(.85,-.28,ease(k))+.35*sin(pi*k)
    fr,a=foot(t,-2.6); fl,b=foot(t+.5,2.6); up=2.2*max(0,S(2*t+.60))**.9; arm=C(t-.02)
    return dict(z=up-.5,lean=.22+.03*C(2*t),hx=.9,hp=-.13+.05*S(2*t+.3),fr=fr,frp=a,fl=fl,flp=b,hr=(-5.4*arm+.6,-6.6,10.6+2.0*abs(arm)-.6*arm),hl=(5.4*arm+.6,6.6,10.6+2.0*abs(arm)+.6*arm),tail=1.7*S(t),tz=.40,ear=.40,sq=.55*C(2*t+.08),mouth='smile')
def rise(i,n=3): k=i/2; return dict(z=1,lean=.12,sq=-1.1+.3*k,reach=11.5,hr=(5.6,-8.8,17.4+k),hl=(8.2,7.2,19.4+k),fr=(-3.6,-2.8,-1.8+.6*k),fl=(2.6,2.8,2.0+.8*k),frp=.95,flp=.25,tz=-.2,ear=.45,hp=-.20,mouth='smile')
def apex(i,n=2): k=i; return dict(z=1,sq=.15,reach=10.5,hr=(-1.5,-11,15.4-.8*k),hl=(5.0,10.4,16.0-.8*k),fr=(3.2,-3.2,4.0-.6*k),fl=(-.4,3.2,2.6-.6*k),frp=.15,flp=.55,tz=.15+.1*k,ear=.05)
def fall(i,n=4): w=C(i/n); return dict(z=1,lean=-.10,sq=-.4,reach=12,hr=(-3.8,-10.8,19.4+1.5*w),hl=(7.2,9.0,20.8-1.5*w),fr=(3.0,-3.4,.9+.5*w),fl=(-2.0,3.4,-.5-.5*w),frp=-.25,flp=.45,tz=.55,tail=.8*S(i/n),ear=-.20,hp=.12,eye='wide',mouth='open')
def land(i,n=5):
    k=[1.0,.82,.42,-.18,0][i]; q=max(k,0); return dict(z=-3.0*q,sq=2.2*k,lean=.20*q,hz=-1.4*k,hr=(2.4,-8.4-.6*q,8.2-2.2*q),hl=(2.4,8.4+.6*q,8.2-2.2*q),fr=(1.6*q+.4,-3.1-1.1*q,0),fl=(.4-.6*q,3.1+1.1*q,0),tz=-.1*k,ear=.2*q,eye='blink' if i<2 else 'open')
def brace(i,n=6): t=i/n; q=S(t); return dict(x=-2.1+.35*q,z=-2.2+.25*q,sq=.8+.2*q,lean=-.32+.035*q,hr=(6.8+.2*q,-1.9,9.0),hl=(8.2+.2*q,1.9,9.6),fr=(5.4,-3.8,0),fl=(-4.4,3.8,0),frp=-.24,flp=.12,tz=-.1,tail=1.1*q,ear=.20,hp=.32,eye='effort',mouth='grit')
def grip(i,n=6): t=i/n; q=S(t); return dict(x=-.5,z=1.0+.35*q,sq=.25+.3*q,lean=.02,reach=12.5,hr=(9.4,-8.0,17.6),hl=(9.8,3.6,22.4),fr=(5.6,-3.5,4.0),fl=(5.2,3.3,.8),frp=-.75,flp=-.75,tz=-.2,tail=2.0*q,ear=.24,hp=-.20-.03*q,eye='look')
def hang(i,n=8): t=i/n; q=S(t); return dict(lean=-.42+.03*q,z=1.5,sq=-.2,reach=11,hr=(9.0,-2.1,13.4),hl=(9.2,.9,17.6),fr=(4.2+2.4*q,-3.0,1.6+.9*C(t)),fl=(4.2-2.4*q,3.0,1.3-.9*C(t)),frp=.35+.2*q,flp=.35-.2*q,tz=-.35,tail=1.8*q,ear=.28,hp=.20,eye='look')
def swing(i,n=9):
    a=(i-4)/4; return dict(lean=-.42,z=1.5,sq=-.45,reach=11,hr=(9.0,-2.1,13.4),hl=(9.2,.9,17.6),fr=(5.2+3.2*a,-3.0,1.8+1.6*abs(a)),fl=(3.8+3.2*a,3.0,1.2+1.4*abs(a)),frp=.4-.55*a,flp=.4-.55*a,tz=-.2-.25*a,ear=.3,hp=.22,pitch=-.66*a,pz=14,eye='open',mouth='open' if abs(a)>.6 else 'smile',wind=a)
def haul(i,n=8): t=i/n; return dict(x=-1.6-1.0*S(t),z=-1.7+.2*C(2*t),sq=.7+.25*C(2*t),lean=-.28-.12*S(t),hr=(6.4+2.6*C(t),-2.0,9.8+1.3*S(t)),hl=(6.4-2.6*C(t),2.0,9.8-1.3*S(t)),fr=(5.0,-3.8,0),fl=(-4.6,3.8,0),frp=-.22,flp=.12,tz=0,tail=1.3*S(t),ear=.22,hp=.26,eye='effort' if S(t)>-.2 else 'open',mouth='grit')
def tumble(i,n=12): return dict(sq=.6,z=7,lean=.28,hr=(4.8,-5.0,8.6),hl=(4.8,5.0,8.6),fr=(4.6,-2.9,4.2),fl=(4.6,2.9,4.2),frp=.4,flp=.4,tz=.2,ear=.5,eye='blink',pitch=2*pi*i/n,pz=18.5)
def signal(i,n=8): w=S(i/n); return dict(reach=13,hr=(-1.0+3.0*w,-12.2,22.0-.9*abs(w)),hl=(1.2,7.3,8.2),sq=-.3+.15*C(2*i/n),hp=-.10,hy=-.04*w,tail=1.6*w,tz=.1,ear=-.05,mouth='open' if i<4 else 'smile')
def cheer(i,n=10):
    t=i/n; s=S(t); h=max(0,s)**.8*6.0; k=max(0,-s-.35)*1.5; up=h>1; return dict(z=h-2.0*k,sq=(-.8 if up else 1.3*k),reach=13,hr=(-.5,-11.4,22.6-5*k),hl=(1.5,11.4,22.6-5*k),fr=(.2 if up else .4,-3.4,h),fl=(.8,3.4,h+(.9 if up else 0)),frp=.45*up,flp=.25*up,tz=.1,ear=.05,eye='happy',mouth='open')
def sit(i,n=8): b=S(i/n); return dict(z=-5.0,x=-1.5,lean=-.13,sq=.3+.4*b,hz=-.35*b,hr=(-2.4,-7.4,3.6),hl=(-2.4,7.4,3.6),fr=(7.2,-3.8,.3),fl=(7.2,3.8,.3),frp=-.9,flp=-.9,tail=1.5*b,tz=-.18,ear=.08*b,eye='happy' if i not in(5,) else 'blink',hp=-.05,mouth='smile')
# a partner who fell too far: comic, not gory. Flat on their back with crosses for eyes
LIMP=dict(lie=1.,pitch=-1.42,pz=8.0,x=0,z=-1.2,lean=-.06,hp=.10,sq=.2,reach=10.5,hr=(-1.0,-13.0,10.0),hl=(2.6,12.6,13.0),fr=(1.2,-4.6,-1.4),fl=(2.2,4.4,-1.2),frp=.5,flp=.7,tz=-.3,ear=.45,eye='dead',mouth='limp')
def limp(i,n=1): return dict(LIMP)
def dragged(i,n=6): t=i/n; q=S(t); p=dict(LIMP); p.update(pitch=-1.42+.05*q,hp=.10+.10*C(t),hr=(-1.0+1.6*q,-12.6,12.5+1.2*C(t)),hl=(2.6-1.6*q,12.2,14.0-1.2*C(t)),fr=(1.2+1.2*q,-4.6,-1.4),fl=(2.2-1.2*q,4.4,-1.2),ear=.45+.12*q); return p
def ko(i,n=9): # lands hard, rocks, and tips over backwards
    if i==0: return dict(z=-3.4,sq=2.8,lean=.25,hz=-1.6,hr=(3.4,-9.6,5.4),hl=(3.4,9.6,5.4),fr=(2.2,-3.6,1.2),fl=(-.4,3.8,.6),ear=.3,eye='effort',mouth='grit')
    if i==1: return dict(z=-1.6,sq=.4,lean=.10,hr=(1.0,-10.6,9.0),hl=(1.0,10.6,9.0),fr=(1.4,-3.8,0),fl=(-.2,3.8,0),ear=0,eye='wide',mouth='open')
    k=ease(min(1,(i-1)/5)); b=(0,0,0,0,0,0,0,.10,.03)[i]; p=dict(LIMP); g=lambda a,c:tuple(lerp(x,y,k) for x,y in zip(a,c)); p.update(lie=k,pitch=lerp(0,-1.42,k)+b,pz=8.0,z=lerp(-.6,-1.2,k),lean=lerp(.05,-.06,k),hr=g((0,-10.8,11),LIMP['hr']),hl=g((0,10.8,11),LIMP['hl']),fr=g((1.2,-3.6,0),LIMP['fr']),fl=g((0,3.6,0),LIMP['fl']),frp=.5*k,flp=.7*k,hp=.1*k,ear=.45*k); return p
def dangle(i,n=9): # hangs from the harness, all loose. One frame per swing angle, like swing
    a=(i-4)/4; return dict(lean=.62,z=2.0,sq=-.3,hp=-.12,reach=11,hr=(8.6-1.6*a,-6.4,.6+.4*abs(a)),hl=(7.4-1.6*a,6.8,1.4+.4*abs(a)),fr=(-2.6-2.0*a,-3.2,-1.6+.5*abs(a)),fl=(-1.2-2.4*a,3.2,-2.2+.6*abs(a)),frp=.9,flp=.7,tz=-.45,tail=.6*a,ear=.30,eye='dead',mouth='limp',pitch=-.66*a,pz=14,wind=a)
MOVES={'idle':(idle,16,8,1,38),'run':(run,12,20,1,34),'rise':(rise,3,14,0,36),'apex':(apex,2,10,0,38),'fall':(fall,4,14,1,40),'land':(land,5,20,0,38),'brace':(brace,6,8,1,36),'grip':(grip,6,7,1,12),'hang':(hang,8,8,1,36),
 'swing':(swing,9,0,0,36),'haul':(haul,8,11,1,36),'tumble':(tumble,12,24,1,30),'turn':(None,7,30,0,0),'signal':(signal,8,12,1,60),'cheer':(cheer,10,15,1,62),'sit':(sit,8,6,1,52),'ko':(ko,9,16,0,34),'limp':(limp,1,1,0,34),'dragged':(dragged,6,10,1,34),'dangle':(dangle,9,0,0,36)}
WIND={'run':((-1.0,0,2.2),(-2.6,0,-.6),(-3.4,0,5.6)),'rise':((.4,0,-4.2),(-1.6,0,-2.4),(-1.0,0,-2.4)),'apex':((0,0,1.0),(0,0,.4),(-1,0,2.4)),'fall':((1.0,0,4.4),(.4,0,1.6),(.6,0,9.0)),'tumble':((-2,0,2),(-2,0,0),(-2,0,3))}
FLAP={'run':(2,1.7),'fall':(1,1.8),'tumble':(1,1.2)}
def frames(m):
    """poses for a whole move, with ears, tail and scarf ends trailing on springs"""
    f,n,fps,loop,yaw=MOVES[m]; P=[f(i) for i in range(n)]; w=[float(p.pop('wind',0)) for p in P]; F=[pose(**p) for p in P]; fps_=fps or 12
    def at(p,hd): L=p['lean']; h=(13.0 if hd else 0); return np.array([p['x']+sin(L)*h+(p['hx'] if hd else -4),0,p['z']+cos(L)*h+(p['hz']-p['sq'] if hd else 0)+(0 if hd else 2*L)])
    sub=10; dt=1/fps_/sub
    for ch,hd,om,ze,mx,amp in (('dt',0,10,.34,4.2,1.5),('de',1,21,.36,2.6,1.25),('ds',1,13,.30,4.5,1.5)):
        T=[at(p,hd) for p in F]; s=T[0].copy(); v=np.zeros(3); out=[None]*n
        for c in range(4 if loop else 1):
            for i in range(n):
                j=(i+1)%n if loop else min(i+1,n-1); lag=s-T[i]; out[i]=lag.copy()
                for q in range(sub): g=T[i]+(T[j]-T[i])*(q/sub); a=om*om*(g-s)-2*ze*om*v; v+=a*dt; s+=v*dt
        W=np.array(WIND.get(m,((0,0,0),)*3)[('dt','de','ds').index(ch)],float)
        for i,p in enumerate(F):
            l=out[i]*amp; k=np.linalg.norm(l); l=l*(mx/k if k>mx else 1)+W
            if m in FLAP and ch!='de': c,am=FLAP[m]; ph=2*pi*c*i/n; l=l+np.array([0,am*sin(ph),am*.7*cos(ph+.7)])*(1 if ch=='ds' else .4)
            if m in('swing','dangle'): l=l+np.array([-3.0*w[i],0,abs(w[i])*1.6-.6])*(.6 if ch=='de' else 1)
            if p['lie']: l=l*(1-p['lie'])+p['lie']*np.array({'dt':(0,0,0),'de':(-1.0,0,-.6),'ds':(3.4,3.0,1.0)}[ch])
            p[ch]=tuple(l)
    return F
def yawof(m,i,left):
    if m=='turn': return np.radians(38+104*ease(i/6))
    y=MOVES[m][4]; return np.radians(180-y if left else y)
def make(a):
    n,m,i,left=a; F=frames('idle') if m=='turn' else frames(m); p=F[0 if m=='turn' else i]; p=mirror(p) if left else p; return sprite(n,p,yawof(m,i,left))
if __name__=='__main__':
    import sys; from multiprocessing import Pool; import time; t=time.time()
    n=sys.argv[1]; left=int(sys.argv[2]) if len(sys.argv)>2 else 0
    with Pool(2) as p:
        R=[]
        for m in MOVES: k=MOVES[m][1]; r=[x[0] for x in p.map(make,[(n,m,i,left) for i in range(k)])]; R.append(r)
    flat=[]; Z=np.zeros((H,W,4),np.uint8)
    rows=[]; cur=[]
    for r in R:
        if len(cur)+len(r)>16: rows.append(cur+[Z]*(16-len(cur))); cur=[]
        cur=cur+r
    rows.append(cur+[Z]*(16-len(cur))); print(len(rows),time.time()-t)
    h=(len(rows)+1)//2; show(rows[:h],'/tmp/b1.png',1.35); show(rows[h:],'/tmp/b2.png',1.35)
