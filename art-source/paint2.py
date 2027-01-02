from cast2 import *
W,H,AX,AY=92,96,46,76
EY={ # near eye / far eye, top-left offset from the anchor pixel; K ink, W glint, I iris, w white
'open':(('.KK.','KWWK','KWKK','KKKK','KIIK','.II.'),('KK','WK','WK','KK','KI','.I')),'blink':(('....','....','....','K..K','.KK.','....'),('..','..','..','K.','.K','..')),
'happy':(('.....','.KKK.','KK.KK','K...K','.....','.....'),('...','.KK','KK.','K..','...','...')),
'wide':(('.KKK.','KwwwK','wwKKw','wwKKw','wwwww','.www.'),('.KK','wwK','wKw','wKw','www','.w.')),'fear':(('.KKK.','KwwwK','wwwww','wwKww','wwwww','.www.'),('.KK','wwK','wwk','wKw','www','.w.')),
'strain':(('.....','KK...','..KK.','...KK','..KK.','KK...'),('...','..K','.K.','K..','.K.','..K')),'squint':(('.....','.....','.....','KKKKK','.WKK.','.....'),('...','...','...','KKK','WK.','...')),
'firm':(('.....','.KKK.','KWWKK','KWKKK','KKKKK','.III.'),('..','KK','WK','KK','KI','.I')),'up':(('.KK.','KWIK','KKIK','KWWK','KwwK','.KK.'),('KK','WK','KI','WK','wK','KK')),
'teary':(('.KKK.','KWWKK','KWWKK','KKKWK','KIIIK','TTTTT'),('.KK','KWW','KWK','KKK','KII','TTT')),'dead':(('.....','K...K','.K.K.','..K..','.K.K.','K...K'),('...','...','K.K','.K.','K.K','...')),'look':(('.KK.','KWWK','KWKK','KKKK','KIIK','.II.'),('KK','WK','WK','KK','KI','.I'))}
FLIP=('strain','happy','blink') # these turn with the head. The others keep their glint on the light's side
BR={ # eyebrows, from the row above the eye: near / far
'angry':(('KK....','.KKK..','...KKK'),('..KK','.KK.','KK..')),'worry':(('....K','..KK.','KK...'),('K..','.KK','...')),'high':(('.KKK..','K...K.'),('KKK.','...K')),'':((),())}
IRIS={'otter':(122,72,44),'cat':(120,176,96),'fox':(196,120,44),'bunny':(150,84,120)}
iris=lambda n:IRIS.get(n) or SPEC[n]['iris']
MO={ # L teeth, R inside, P tongue
'smile':('K...K','.KKK.'),'grin':('KKKKKK','KLLLLK','.KRPK.','..KK..'),'open':('.KKK.','KRRRK','KRPPK','.KKK.'),'yell':('.KKKK.','KRRRRK','KRRRRK','KRPPRK','.KKKK.'),'grit':('KKKKKKK','KLKLKLK','KLKLKLK','.KKKKK.'),'firm':('KKKK',),
'wavy':('.KK..K','K..KK.'),'puff':('.KK.','KRRK','.KK.'),'frown':('.KKK.','K...K'),'limp':('KKKKK','..KPP','...PP'),'':()}
SWEAT=('.T','TW','TT') # a bead that rolls down the temple; the frame says how far
def shade(o,order,V,body,fur=True):
    hit=o[...,0]>=0; tone=np.zeros(o.shape[:2]); mat=np.full(o.shape[:2],-1); grp=np.full(o.shape[:2],-1); ids=o[...,0].astype(int); n=o[...,4:7]; ao=o[...,7]; sh=o[...,8]
    lam=np.clip(n@LIGHT,0,1); hemi=.5+.5*n[...,2]; base=.10+.52*lam*(.25+.75*sh)+.36*hemi*ao+.06*ao; fres=np.clip(1-n@VIEW,0,1)**3
    base=base+.20*fres*np.clip(n[...,0]*.7+n[...,2]*.6,0,1)*ao           # cool sky rim on the far edge
    for j in np.unique(ids[hit]):
        s=hit&(ids==j); a=body.p[order[j]]; ty,m,g,k,A,B,r,R,bias,paint=a; q=(o[s][:,1:4]-V@A)@(V@R); t=base[s]; mm=np.full(len(t),m)
        if ty==1: ba=V@B-V@A; hh=np.clip(((o[s][:,1:4]-V@A)@ba)/(ba@ba+1e-9),0,1); arg=hh
        else: arg=q
        if paint is not None: mm,t=paint(arg,mm,t)
        if fur and m in FURRY and (ty==1 or (ty==0 and max(r)>3)):
            if ty==0: u_=np.arctan2(q[:,1],q[:,0])*max(r)*.95; v_=-q[:,2]
            else: L=np.linalg.norm(B-A); ax=np.cross(ba,(0,0,1.)); ax/=np.linalg.norm(ax)+1e-6; ay=np.cross(ba/np.linalg.norm(ba),ax); p=o[s][:,1:4]-V@A; u_=np.arctan2(p@ay,p@ax)*r[0]; v_=hh*L
            fz=np.isin(mm,list(FURRY)); t=t+.085*strokes(u_,v_,seed=j%7)*fz
        tone[s]=t; mat[s]=mm; grp[s]=g
    return hit,tone,mat,grp
def compose(o,hit,tone,mat,grp,ss=3,W=W,H=H):
    B=lambda a:a.reshape(H,ss,W,ss,-1).transpose(0,2,1,3,4).reshape(H,W,ss*ss,-1)
    hb=B(hit)[...,0]; vis=hb.sum(-1)>=5; mb=B(mat)[...,0]; tb=B(tone)[...,0]; gb=B(grp)[...,0]; db=B(o[...,2])[...,0]; nb=B(o[...,4:7])
    best=np.full((H,W),-1); bc=np.zeros((H,W))
    for m in np.unique(mat[hit]):
        c=((mb==m)&hb).sum(-1); u=c>bc; best[u]=m; bc[u]=c[u]
    sel=(mb==best[...,None])&hb; w=np.maximum(sel.sum(-1),1); t=(tb*sel).sum(-1)/w; gg=np.take_along_axis(gb,sel.argmax(-1)[...,None],-1)[...,0]; d=np.where(vis,(db*sel).sum(-1)/w,-99); nn=(nb*sel[...,None]).sum(2)/w[...,None]; nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-6
    # a part in front casts a crisp line on the part behind it
    for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)):
        q=np.roll(vis,(dy,dx),(0,1)); e=vis&q&(np.roll(gg,(dy,dx),(0,1))!=gg)&(np.roll(d,(dy,dx),(0,1))-d>.7); t=np.where(e,t-.10,t)
    return vis,best,t,gg,d,nn
TH=np.array([.20,.33,.46,.59,.72,.86])
def tidy(tone,mat,vis,it=2):
    for _ in range(it):
        nb=[]
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)): ok=np.roll(vis,(dy,dx),(0,1))&(np.roll(mat,(dy,dx),(0,1))==mat); nb.append(np.where(ok,np.roll(tone,(dy,dx),(0,1)),-1))
        nb=np.stack(nb); lone=vis&(nb!=tone).all(0)&(nb>=0).any(0); cnt=np.stack([(nb==v).sum(0) for v in range(7)]); tone=np.where(lone,cnt.argmax(0),tone)
    return tone
def finish(vis,mat,t,nn,ramps=RAMPS,outline=True,W=W,H=H):
    tone=tidy(np.digitize(t,TH),mat,vis); im=np.zeros((H,W,4),np.uint8); nm=np.zeros((H,W,3)); nm[...]=(0,.9,.43)
    for m,r in ramps.items():
        s=vis&(mat==m)
        if s.any(): im[s,:3]=r[tone[s]]; im[s,3]=255
    nm[vis]=nn[vis]
    if outline:
        done=np.zeros_like(vis)
        for dy,dx,lit in ((1,0,0),(0,1,0),(0,-1,1),(-1,0,1)):      # below, right, left, above
            q=np.roll(vis,(dy,dx),(0,1))&~vis&~done; mm=np.roll(mat,(dy,dx),(0,1)); no=np.roll(nn,(dy,dx),(0,1))
            for m,r in ramps.items():
                s=q&(mm==m)
                if s.any(): im[s,:3]=(r[1]*.62+INK*.38 if lit else r[0]*.55+INK*.45).astype(np.uint8); im[s,3]=255; nm[s]=no[s]
            done|=q
    return im,nm
def faces(im,vis,gg,b,V,p,name,ax=AX,G=1):
    """eyes, brows, mouth, sweat and tears, pixel by pixel. G: the blend group of this head"""
    pr=lambda q:(ax+SC*q[0],AY+SC*(-q[2]+TILT*q[1])); K=dict(K=INK,W=(255,255,255),w=(244,246,248),I=iris(name),R=(122,30,52),P=(240,120,128),L=(255,252,242),T=(150,214,244),t=(96,164,212),**({'B':people.brow_of(SPEC[name])} if 'skin' in SPEC[name] else {}))
    def put(rows,x,y,flip=False):
        for j,r in enumerate(rows):
            r=r[::-1] if flip else r
            for i,c in enumerate(r):
                if c in K and 0<=y+j<H and 0<=x+i<im.shape[1] and vis[y+j,x+i] and gg[y+j,x+i]==G: im[y+j,x+i,:3]=K[c]
    E=[(V@q,V@nq,sd) for q,nq,sd in b.eyes]; hn=V@b.pts['headn']; right=hn[0]>=0
    if p['mouth'] and hn@VIEW>-.25: # the mouth sits on the side of the snout that faces you
        x,y=pr(V@b.pts['mouthR' if right else 'mouthL']); r=MO[p['mouth']]; put(r,int(round(x-len(r[0])/2)),int(round(y-(len(r)-1)/2)),flip=not right)
    for q,nq,sd in E:
        f=nq@VIEW
        if f<.10: continue
        x,y=pr(q); edge=abs(nq[0])>.80; rows=EY[p['eye']][1 if edge else 0]; w=len(rows[0]); x0=int(round(x-w/2)); y0=int(round(y-3))
        if edge: # keep the far eye on the face
            row=np.nonzero(vis[np.clip(y0+2,0,H-1)]&(gg[np.clip(y0+2,0,H-1)]==G))[0]
            if len(row): x0=min(x0,row[-1]-w+1) if nq[0]>0 else max(x0,row[0])
        put(rows,x0,y0,flip=p['eye'] in FLIP and not right)
        br=BR[p['brow']][1 if edge else 0]
        if not br and 'skin' in SPEC[name] and p['eye'] in('open','blink','happy','teary','look','up'): put(('BB',) if edge else ('.BBB','B...'),x0,y0-(1 if edge else 2),flip=not right) # people have eyebrows, even at rest
        if br: put(br,x0+(0 if right or edge else w-len(br[0])),y0-(3 if p['brow']=='worry' and p['eye']!='squint' else 2 if p['eye'] in('wide','fear') else 0 if p['eye']=='squint' else 1),flip=not right)
    if p['fx']: # sweat or a tear: how far it has run, 0 to 1
        k,u=p['fx'].split(':'); u=float(u); x,y=pr(V@b.pts['templeR' if right else 'templeL'])
        if k=='sweat': put(SWEAT,int(round(x-1)),int(round(y-2+9*u)),flip=not right)
        else:
            q=max((e for e in E if abs(e[1][0])<=.80 or True),key=lambda e:e[1]@VIEW)[0]; x,y=pr(q); put(('T',)*int(1+3*u)+('W',),int(round(x-(1 if right else 0))),int(round(y+3)))
def sprite(name,p,yaw,ss=3,facefx=True):
    b=build(name,p); o,order,V,_=cast(b,yaw,W,H,AX,AY,ss); hit,tone,mat,grp=shade(o,order,V,b); vis,m,t,gg,d,nn=compose(o,hit,tone,mat,grp,ss); im,nm=finish(vis,m,t,nn)
    if facefx: faces(im,vis,gg,b,V,p,name)
    pr=lambda q:(AX+SC*q[0],AY+SC*(-q[2]+TILT*q[1]))
    pts={k:[int(round(v-c)) for v,c in zip(pr(V@q),(AX,AY))] for k,q in b.pts.items() if k in('rope','handR','handL')}
    return im,nm,pts
def pair_sprite(l,r,P,B,N,w,ss=3):
    """two climbers in one picture, and whose every pixel is. l, r: their names. N: how many shapes the left one has"""
    b=Body(); b.join(B[0]); b.join(B[1]); ax=(w-W)//2+AX; o,order,V,_=cast(b,0,w,H,ax,AY,ss); hit,tone,mat,grp=shade(o,order,V,b); vis,m,t,gg,d,nn=compose(o,hit,tone,mat,grp,ss,W=w); im,nm=finish(vis,m,t,nn,W=w)
    own=np.where(gg>=20,1,0); own=np.where(vis,own,-1)
    for dy,dx in ((1,0),(0,1),(0,-1),(-1,0)): q=np.roll(own,(dy,dx),(0,1)); own=np.where((own<0)&(im[...,3]>0)&(q>=0)&~vis,q,own) # the outline goes with the one it surrounds
    pts=[]
    for k,(name,p) in enumerate(zip((l,r),P)): faces(im,vis,gg,B[k],V,p,name,ax,20*k+1); pts.append({q:[int(round(v-c)) for v,c in zip((ax+SC*(V@z)[0],AY+SC*(-(V@z)[2]+TILT*(V@z)[1])),(ax+(k*2-1)*(w-W)/2,AY))] for q,z in B[k].pts.items() if q in('rope','handR','handL')})
    return im,nm,own,pts
def show(rows,path,s=4,bg=(150,184,196)):
    im=np.vstack([np.hstack(r) for r in rows]); import cv2; b=np.zeros(im.shape[:2]+(3,),np.uint8); b[:]=bg; m=im[...,3]>0; b[m]=im[...,:3][m]; cv2.imwrite(path,cv2.resize(b[...,::-1],None,fx=s,fy=s,interpolation=cv2.INTER_NEAREST if s==int(s) else cv2.INTER_LINEAR))
if __name__=='__main__':
    import time; t=time.time(); show([[sprite(n,pose(),np.radians(a))[0][8:88,14:80] for n in SPEC] for a in (38,142)],'/tmp/a1.png',6); print(time.time()-t)
