"""Ground for the later worlds, on the same tile system as world2.py: 24 x 42 sprites, row = neighbour mask, column = position in a 4 x 4 pattern.
Each block is a lit top (12 rows) and a front face (24 rows). Everything repeats every 96 px."""
import numpy as np, cv2
from math import sin,pi
from core import ramp
from cast2 import h01
T,TH,P=24,42,96
R=dict(
 wood=ramp('0a1626 12283a 26394a 4a4a4e 74604f a0825c ccae78 f0dca8',9),brass=ramp('3a2418 6e4422 a8742c dcae44 f8de7c fff6c8',9),kelp=ramp('06282c 0c443e 16664c 2c8c54 62b45c b0d870',9),shell=ramp('4a5a6c 8494a0 b8bcb8 e0dccc fbf6e4',9),
 plaster=ramp('4a2c48 7c4a58 ac7868 d4a07e ecc49a f8dcb4 fff0d4 fffaee',9),brick=ramp('3c1830 6e2838 9c4440 c4644c e08c64 f4b488',9),tile=ramp('4c1630 84242e b43c2e d85e36 f0884a ffb26c ffd89c fff0cc',9),shut=ramp('0e2c3e 154e58 1f7672 36a08e 6cc8ac b2ecd0',9),timber=ramp('1c1226 38222e 5a3634 82543c ac7c50 d4aa74',9),lit=ramp('7a3020 c45c28 f49a38 ffc85c ffe89c fffbe0',9),
 iron=ramp('2c4458 54768c 88a8b4 b8d0d0 dcece6 f8fff8 ffffff',9),glass=ramp('0a3038 104c4c 1a6c60 348c74 60b08c 98d0ac cceccc f0fff0',9),leaf=ramp('08302a 104c36 1c7042 3c964a 78be58 b8e078 e6f4a8',9),bloom=ramp('7a2458 c04880 f07ca0 ffb4b8 ffe6d8',9))
H=lambda *a:float(h01(*[np.int64(v) for v in a]))
def wob(x,z,s): return sin(2*pi*(x*2+z)/P+s)+.8*sin(2*pi*(x-z*3)/P+s*2.1)+.6*sin(2*pi*(x*4+z*2)/P+s*.7)+.5*sin(2*pi*(x*3-z*5)/P+s*1.7)
def wreck_front(x,z):
    p=z//8; zz=z%8; off=int(H(p,1,40)*96); b=((x+off)%P)//48; bx=(x+off)%48; t=4.0+(H(p,b,41)-.5)*1.9; m='wood'
    g=H((x+off)//(5+p%3),z,42); t+=.7 if g>.80 else -.7 if g<.22 else 0
    if zz==7: t+=1.2
    if zz==0: t=.6
    if zz==1: t-=.8
    if bx==0: t-=1.8
    if bx==1 and zz>0: t+=.6
    if bx in (3,45) and zz in (3,4): return 'brass',(5 if zz==4 else 2)
    w=wob(x,z,1.3)
    if w>1.55: t-=.9
    if w<-1.95:                                                  # barnacles, in small round clumps
        a,c=x%4,z%4
        if H(x//4,z//4,44)<.62: return ('shell',2.2 if (a,c)==(1,1) else 6.4 if c>=2 and a<3 else 4.4) if a<3 and c>0 else ('wood',1.4)
    if H(x//9,z,45)<.045 and zz>2: t+=1.3                         # wet shine
    return m,t
def wreck_top(x,y):
    b=x//8; bx=x%8; t=5.4+(H(b,3,46)-.5)*1.6+(.6 if H(x,y//3,47)>.8 else 0)-(.6 if H(x//2,y,48)<.2 else 0)
    if bx==0: t-=2.4
    if bx==1: t+=.7
    if bx in (3,4) and y in (3,): return 'brass',5
    if y>=10: t=6.8 if y==10 else 4.6
    if y<2: t-=.8
    return 'wood',t
def town_front(x,z):
    w=wob(x,z,.4)+.5*sin(2*pi*x*7/P+z*.5)
    if w>1.75 and not (w<1.9 and H(x,z,50)<.5):
        r=z//4; bx=(x+(r%2)*4)%8; t=4.4+(H((x+(r%2)*4)//8%12,r,51)-.5)*2.6
        if z%4==0 or bx==0: return 'brick',1.6
        return 'brick',t+(.8 if z%4==3 else 0)
    t=5.3+.5*sin(2*pi*x/P*2+z*.13)+(-.9 if H(x//3,z//2,52)<.10 else .5 if H(x//4,z//2,53)>.9 else 0)
    if 1.6<w<=1.75: t-=1.1
    if w<-2.1: t-=.6
    return 'plaster',t
def scallop(x,y,wd=8,ht=6):
    r=y//ht; xx=(x+(r%2)*wd//2)%wd; yy=y%ht; u=(xx-wd/2+.5)/(wd/2); lim=ht-1-1.8*u*u*1.3; return r,xx,yy,u,yy>lim
def roof(x,y):
    r,xx,yy,u,gap=scallop(x,y); c=((x+(r%2)*4)//8)%12
    if gap: r2=r+1; return 'tile',1.0
    t=4.8+(H(c,r,54)-.5)*2.0-u*1.3-(.9 if yy==0 else 0)+(.9 if yy==4 and abs(u)<.6 else 0)
    if xx==0: t-=1.2
    if H(c,r,55)<.06: t-=1.6
    return 'tile',t
def pane(x,z):
    """glass in a white iron frame, with plants pressed against the inside"""
    fx,fz=x%24,z%32
    if fz in (0,1) or fx in (0,1): 
        e=(fz==1 or fx==0); return 'iron',(6.2 if e else 3.2)-(1.4 if (fx in (0,1) and fz in (0,1)) else 0)
    if fz==16: return 'iron',3.6
    a=(z*.9+x)%P; w=wob(x,z,2.2)+.4*sin(2*pi*x*9/P)*sin(2*pi*z*8/P); t=2.7+(fz/32)*1.7
    if w>.55: 
        q=wob(x+1,z+1,2.2)+.4*sin(2*pi*(x+1)*9/P)*sin(2*pi*(z+1)*8/P); return 'leaf',(3.4 if q<=.62 else 2.0 if w<1.3 else 1.4)+(1 if H(x//2,z//2,60)>.86 else 0)
    if 20<a<27 or 30<a<32: t+=2.4
    if fz==31 or fx==2: t-=.8
    return 'glass',t
def bed(x,y):
    q=H(x//2,y//2,61); t=5.0+(1 if q>.8 else -1.2 if q<.2 else 0)+(.6 if H(x//6,y//4,62)>.7 else 0)-(1 if y<2 else 0)
    if H(x//3,y//3,63)<.05: return 'bloom',5+(x+y)%2
    if y>=10: return 'iron',7 if y==10 else 4.6
    return 'leaf',t
def fringe(kind,x):
    """what hangs over the front edge, in px"""
    if kind=='wreck':
        k=sin(2*pi*x*2/P+.7)+.7*sin(2*pi*x*3/P+2)
        return int(4+9*H(x//3,1,64)+(3 if x%3==1 else 0)) if k>.75 and H(x//3,2,64)<.8 else 0
    if kind=='glass':
        k=sin(2*pi*x*3/P+1)+.6*sin(2*pi*x*5/P)
        return int(3+10*H(x//2,1,65)) if k>-.2 and H(x//2,2,65)<.7 else 0
    return 0
def tile(kind,mask,px,pz,deep=False):
    up,rt,dn,lf=[bool(mask&b) for b in (1,2,4,8)]; im=np.zeros((TH,T,4),np.uint8); nm=np.zeros((TH,T,3)); nm[...]=(0,.9,.43)
    def put(r,i,m,t,n=(0,.9,.43)):
        if 0<=r<TH: im[r,i,:3]=R[m][int(np.clip(round(t),0,8))]; im[r,i,3]=255; nm[r,i]=n
    F=dict(wreck=wreck_front,town=town_front,glass=pane)[kind]; win=kind=='town' and up and dn and lf and rt and (px,pz) in ((1,1),(3,1),(0,3),(2,3))
    for i in range(T):
        x=(px*T+i)%P; edgeL,edgeR=(not lf and i<4),(not rt and i>=T-4)
        jag=0
        if not dn:
            if kind=='wreck': jag=int(H(x//4,pz,66)*7)
            elif kind=='glass': jag=0 if (x%8) in (3,4) else 2 if (x%8) in (2,5) else 4
            else: jag=0
        for k in range(T):                                         # k counts down from the top of the front face
            r=18+k; z=(pz*T+T-1-k)%P
            if k>=T-jag: continue
            m,t=F(x,z)
            if deep: t=t-(.25 if kind=='town' else .55)
            if kind=='town':
                if not up and k<13: t-=1.6 if k>9 else 2.6
                if not dn and k>=T-5: m,t='timber',(5.4 if k==T-5 else 3.6 if k<T-1 else 1.4)+(.8 if H(x//4,k,67)>.8 else 0)
                elif edgeL: m,t='plaster',(6.8 if (z//6)%2 else 5.6)-(2 if z%6==0 else 0)
                elif edgeR: t-=1.5
                if win:
                    a,b=i-5,k-3
                    if 0<=a<14 and 0<=b<18:
                        if a in (0,13) or b in (0,17): m,t='timber',4 if b!=0 else 5
                        elif a in (6,7) or b==8: m,t='timber',3
                        else: m,t='lit',6.6-b*.16-abs(a-6.5)*.12
                    elif 0<=b<18 and a in (-4,-3,-2,-1,14,15,16,17) and pz==1: m,t='shut',(5.4 if b%3 else 3)-(1.6 if a in (-1,17) else 0)+(.8 if a in (-4,14) else 0)
                    elif b in (18,19) and -2<=a<16: m,t=('timber',5.6-b%2*2) if pz==1 else (('bloom',5+(a*3+b)%3) if (a*7+b*5)%5<2 else ('leaf',4+(a+b)%2))
                    elif b==20 and -1<=a<15: m,t=('plaster',3) if pz==1 else ('timber',4)
            elif kind=='wreck':
                if edgeL: m,t='wood',(6.6 if i==0 else 5.2 if i<3 else 1.4)-(1.6 if z%24==0 else 0)
                if edgeR: m,t='wood',(1.2 if i==T-4 else 3.4 if i<T-1 else 2.0)-(1 if z%24==0 else 0)
                if not dn and k>=T-jag-2: t=min(t,1.6)
                if not up and k<4: t-=1.6
            else:
                if edgeL: m,t='iron',7.4 if i==0 else 6 if i<3 else 3
                if edgeR: m,t='iron',3 if i==T-4 else 4.6 if i<T-1 else 2.6
                if not dn and k>=T-7: m,t='iron',(7 if k==T-7 else 5.2 if k<T-jag-1 else 1.6)
                if not up and k<4: t-=1.4
            put(r,i,m,t)
    if not up:
        topf=dict(wreck=wreck_top,town=roof,glass=bed)[kind]
        for i in range(T):
            x=(px*T+i)%P; cut=0
            for y in range(12):
                if (not lf and i<(1 if y in (0,11) else 0)) or (not rt and i>=T-(1 if y in (0,11) else 0)): continue
                m,t=topf(x,y); t+=.8 if (not lf and i<1) else 0; t-=1.2 if (not rt and i>=T-1) else 0; put(6+y,i,m,t,(0,.25,.97))
            if kind=='town':                                       # eaves hang over the wall
                for y in range(12,21):
                    r_,xx,yy,u,gap=scallop(x,y)
                    if y>=18: break
                    m,t=roof(x,y)
                    if y//6==2 and gap: continue
                    put(6+y,i,m,t-.3,(0,.7,.6))
            n=fringe(kind,x)
            for k in range(n): put(17+k,i,'kelp' if kind=='wreck' else 'leaf',(6 if k==0 else 5-(k/n)*3.4)-(1 if x%2 else 0)+(1 if k==n-1 else 0),(0,.85,.5))
        if kind=='glass':                                          # leaves and stems stand up along the back
            for i in range(T):
                x=(px*T+i)%P; n=int(H(x//2,5,68)*7) if H(x//7,6,68)<.75 else 0
                for k in range(n-(x%2)):
                    if im[5-k,i,3]==0: put(5-k,i,'leaf',5-(k<1)*2+(k>=n-2)*1.5,(0,.6,.7))
        if kind=='wreck' :
            for i in range(T):
                x=(px*T+i)%P
                if H(x//2,9,69)<.09:
                    for k in range(2+int(4*H(x//2,8,69))-(x%2)): put(5-k,i,'kelp',5-(k<1)*2+(k%2),(0,.6,.7))
    return im,nm
def landset(kind):
    A=np.zeros((16*TH,16*T,4),np.uint8); B=np.zeros((16*TH,16*T,3)); B[...]=(0,.9,.43)
    for m in range(16):
        for k in range(16): a,b=tile(kind,m,k%4,k//4); A[m*TH:m*TH+TH,k*T:k*T+T]=a; B[m*TH:m*TH+TH,k*T:k*T+T]=b
    C=np.zeros((TH,16*T,4),np.uint8); E=np.zeros((TH,16*T,3))
    for k in range(16): a,b=tile(kind,15,k%4,k//4,True); C[:,k*T:k*T+T]=a; E[:,k*T:k*T+T]=b
    return A,B,C,E
if __name__=='__main__':
    import sys,time; from world2 import drawmap; t=time.time()
    mp=["...............",".####..........","...........###.","...............","......###......","#.............#","##...........##","####.......####","######...######","###############","###############"]
    out=[]
    for k,bg in (('wreck',(120,176,176)),('town',(240,176,140)),('glass',(206,236,214))):
        A,B,C,E=landset(k); o=np.zeros((11*T+8,15*T,4),np.uint8); o[:]=(*bg,255); drawmap(o,mp,A,C); out.append(o); print(k,round(time.time()-t,1))
    a=np.hstack(out); cv2.imwrite('/tmp/lands.png',cv2.resize(a[...,[2,1,0]],None,fx=2,fy=2,interpolation=0)); cv2.imwrite('/tmp/lz.png',cv2.resize(np.vstack([o[120:240,60:300] for o in out])[...,[2,1,0]],None,fx=4,fy=4,interpolation=0))
