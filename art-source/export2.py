import os,sys,json,shutil,time,subprocess,cv2,numpy as np
from PIL import Image
from multiprocessing import Pool
from bg2 import *; import world2 as wd; from moves2 import *
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.environ.get('SPRITES_OUT',os.path.join(HERE,'..','assets')); NAMES4=('otter','cat','fox','bunny')
SNAP=os.environ.get('PIXEL_SNAPPER','spritefusion-pixel-snapper')
def save(p,im):
    p=f'{OUT}/{p}'; os.makedirs(os.path.dirname(p),exist_ok=True); im=im.copy(); im[im[...,3]==0]=0; u,inv=np.unique(im.reshape(-1,4),axis=0,return_inverse=True)
    if len(u)<=256:
        q=Image.fromarray(inv.reshape(im.shape[:2]).astype(np.uint8),'P'); q.putpalette(u[:,:3].astype(np.uint8).tobytes()); q.save(p,transparency=bytes(u[:,3].astype(np.uint8).tolist()),compress_level=9)
    else: Image.fromarray(im).save(p,compress_level=9)
    return len(u)
U_=np.array([0,-TILT,1])/np.hypot(1,TILT)
def nenc(nm,alpha):
    """normals as the lights see them: red = right, green = up, blue = toward you; few directions, so light falls in clean steps"""
    n=np.stack([nm[...,0],nm@U_,nm@VIEW],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-6; n=np.rint(n*4)/4; n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-6; o=np.zeros(nm.shape[:2]+(4,),np.uint8); o[...,:3]=np.rint((n*.5+.5)*255); o[...,3]=np.where(alpha>0,255,0); return o
def job(a):
    im,nm,pt=make(a); e=im[...,3]; return im,nenc(nm,e),pt,int(e[0].any()or e[-1].any()or e[:,0].any()or e[:,-1].any())
def climbers(pool,names=NAMES4):
    for n in names:
        jobs=[];nms=[]
        for m,(f,nf,fps,lp,yw) in MOVES.items():
            for d in ((0,) if m=='turn' else (0,1)):
                for i in range(nf): jobs.append((n,m,i,d)); nms.append(f"{m}_{'RL'[d]}_{i}" if m!='turn' else f'turn_{i}')
        res=pool.map(job,jobs,chunksize=6); cols=16; rows=-(-len(res)//cols); A=np.zeros((rows*H,cols*W,4),np.uint8); B=A.copy(); fr={}; R={}; HD={}
        for k,((im,nn,pt,ed),nm) in enumerate(zip(res,nms)):
            if ed: print('edge',n,nm)
            x,y=k%cols*W,k//cols*H; A[y:y+H,x:x+W]=im; B[y:y+H,x:x+W]=nn; fr[nm]=dict(frame=dict(x=x,y=y,w=W,h=H),rotated=False,trimmed=False,spriteSourceSize=dict(x=0,y=0,w=W,h=H),sourceSize=dict(w=W,h=H),pivot=dict(x=AX/W,y=AY/H)); R[nm]=pt['rope']; HD[nm]=[pt['handR'],pt['handL']]
        an=[]
        for m,(f,nf,fps,lp,yw) in MOVES.items():
            for d in ('',) if m=='turn' else ('R','L'): pre=f'{m}_{d}_' if d else 'turn_'; an.append(dict(key=f'{n}_{pre[:-1]}',frameRate=fps or 1,repeat=-1 if lp else 0,frames=[pre+str(i) for i in range(nf)]))
        c=save(f'climbers/{n}.png',A); save(f'climbers/{n}_n.png',B); json.dump(dict(frames=fr,meta=dict(image=f'{n}.png',format='RGBA8888',size=dict(w=A.shape[1],h=A.shape[0]),scale='1',footPoint=[AX,AY],ropePointFromFoot=R,handPointsFromFoot=HD,animations=an)),open(f'{OUT}/climbers/{n}.json','w'),separators=(',',':')); print(n,len(res),'frames',c,'colors')
man={}
def strip(n,L,foot=None,fps=0,normals=True):
    L=[x if isinstance(x,tuple) else (x,None) for x in L]; save(n+'.png',np.hstack([a for a,_ in L])); f=L[0][0].shape; man[n]=dict(frame=[f[1],f[0]],frames=len(L),fps=fps,**({'foot':list(foot)} if foot else {}))
    if normals and L[0][1] is not None: save(n+'_n.png',np.hstack([nenc(b,a[...,3]) for a,b in L])); man[n]['normals']=True
def snapcolors(im,k):
    """palette-lock with Sprite Fusion Pixel Snapper: same pixels, fewer colours"""
    h,w=im.shape[:2]; P_=8; q=np.zeros((h+2*P_,w+2*P_,4),np.uint8); q[P_:-P_,P_:-P_]=im; q[q[...,3]==0]=0; cv2.imwrite('/tmp/_i.png',cv2.resize(q[...,[2,1,0,3]],None,fx=4,fy=4,interpolation=0)); subprocess.run([SNAP,'/tmp/_i.png','/tmp/_o.png',str(k),'--pixel-size','4'],check=True,capture_output=True); o=cv2.imread('/tmp/_o.png',-1)[...,[2,1,0,3]]
    best=max(((dy,dx) for dy in range(o.shape[0]-q.shape[0]+1) for dx in range(o.shape[1]-q.shape[1]+1)),key=lambda d:((o[d[0]:d[0]+q.shape[0],d[1]:d[1]+q.shape[1],3]>0)==(q[...,3]>0)).mean()); o=o[best[0]:best[0]+q.shape[0],best[1]:best[1]+q.shape[1]]; ok=((o[...,3]>0)==(q[...,3]>0)).mean(); print('pixel-snapper: outline kept',round(ok*100,3),'%'); assert ok>.9999; return o[P_:-P_,P_:-P_]
def slices(b,cell,zmax,yaw=0.0):
    """raw layers for live turning: light depends only on height and slope, never on direction"""
    V=b.view(yaw); A,order=pack(b,V); n=cell; g=(np.arange(n)-n/2+.5)/SC; z=(np.arange(zmax)+.5)/SC; Xx,Yy,Zz=np.meshgrid(g,g,z,indexing='ij'); P=np.ascontiguousarray(np.stack([Xx,Yy,Zz],-1).reshape(-1,3).astype(np.float32)); out=np.zeros((len(P),2),np.float32); A23=np.ascontiguousarray(A[:,:23])
    import core; core._L.slice(A23.ctypes.data_as(core.FP),len(A),P.ctypes.data_as(core.FP),len(P),out.ctypes.data_as(core.FP)); ids=out[:,0].astype(int); D=out[:,1].reshape(n,n,zmax); gr=np.stack(np.gradient(D),-1); up=(gr[...,2]/(np.linalg.norm(gr,axis=-1)+1e-6)).ravel(); t=.50+.30*up; mat=np.full(len(P),-1); 
    for j in np.unique(ids[ids>=0]):
        s=ids==j; ty,m,gg,k,a,bb,r,R,bias,paint=b.p[order[j]]; tt=t[s]; mm=np.full(s.sum(),m); q=(P[s]-V@a)@(V@R)
        if ty==1: ba=V@bb-V@a; q=np.clip(((P[s]-V@a)@ba)/(ba@ba+1e-9),0,1)
        if paint is not None: mm,tt=paint(q,mm,tt)
        t[s]=tt; mat[s]=mm
    tone=np.digitize(t,TH); im=np.zeros((len(P),4),np.uint8)
    for m,rp in RAMPS.items(): s=mat==m; im[s,:3]=rp[tone[s]]; im[s,3]=255
    for p,nq,sd in b.eyes:
        q=V@p; d=np.abs(P-q); s=(ids>=0)&(d[:,0]<1.0)&(d[:,1]<1.0)&(d[:,2]<1.75); im[s,:3]=INK; g_=s&(P[:,2]-q[2]>.55); im[g_,:3]=255
    im=im.reshape(n,n,zmax,4).transpose(2,1,0,3); top=np.nonzero(im[...,3].any((1,2)))[0][-1]+1; return [im[k] for k in range(top)]
def grab(f):
    import props2; keep=props2.draw; box=[]
    def d(b,yaw,*a,**k): box.append(b); return keep(b,yaw,*a,**k)
    props2.draw=d
    try: f()
    finally: props2.draw=keep
    return box[0]
def stacks():
    st={}
    def put(n,b,cell,zm): L=slices(b,cell,zm); save(f'stacks/{n}.png',np.hstack(L)); st[n]=dict(slice=[cell,cell],layers=len(L),order='left to right = bottom to top')
    for n in NAMES4: put(n,build(n,frames('idle')[0]),52,72)
    for n,f,c,z in (('crate',crate,34,30),('barrel',barrel,28,30),('bottle',lambda:bottle(0),20,30),('buoy',lambda:buoy(0),30,44),('coil',coil,34,20),('starfish',starfish,24,8),('campfire',lambda:campfire(0),36,16),('lighthouse',lighthouse,76,150)): put(n,grab(f),c,z)
    json.dump(st,open(f'{OUT}/stacks/stacks.json','w'),indent=1); return st
def world():
    for n,t in (('ledges_grass',True),('ledges_bare',False)): a,b=wd.tileset(t); save(f'tiles/{n}.png',a); save(f'tiles/{n}_n.png',nenc(b,a[...,3]))
    a,b=wd.deepset(); save('tiles/rock_inside.png',a); save('tiles/rock_inside_n.png',nenc(b,a[...,3])); strip('tiles/net',net())
    S=strip; S('props/campfire_out',[campfire(0)],(32,56)); S('props/campfire_lit',[campfire(1,i) for i in range(12)],(32,56),14,False); S('props/bottle_spin',[bottle(i) for i in range(16)],(18,34),12); S('props/crate',[crate()],(22,36)); S('props/crate_spin',[crate(pi/2*i/16+.42) for i in range(16)],(22,36),14); S('props/barrel',[barrel()],(20,38)); S('props/buoy',[buoy(i) for i in range(12)],(22,46),7); S('props/mooring_ring',[ring()],(14,28)); S('props/ring_one',[tagring(1,c) for c in VESTS],(14,28)); S('props/ring_two',[tagring(2,c) for c in VESTS],(14,28)); S('props/rope_coil',[coil()],(21,26)); S('props/starfish',[starfish()],(13,12))
    for k,n in enumerate(('grass_a','grass_b','sea_pinks')): S(f'props/{n}',[tuft(k,i) for i in range(8)],(19,27),7)
    S('props/lift_48',[lift(48)],(42,16)); S('props/lift_32',[lift(32)],(30,16)); S('props/plank_crumble',[plank(i) for i in range(4)],(34,18))
    for d in (0,1): S('props/gull_fly_'+'RL'[d],[gull('fly',i,8,bool(d)) for i in range(8)],(32,40),12); S('props/gull_peck_'+'RL'[d],[gull('peck',i,8,bool(d)) for i in range(8)],(32,40),8)
    S('props/lighthouse',[lighthouse()],(38,150))
    S('effects/sea',[sea(i) for i in range(12)],None,9); S('effects/wave_front',[wave(i) for i in range(12)],None,9); S('effects/splash',[splash(i) for i in range(12)],(40,66),18); S('effects/dust',[dust(i) for i in range(8)],(30,21),20); S('effects/rope_tight_flash',[flash(i) for i in range(6)],(18,18),24); S('effects/sparkle',[sparkle(i) for i in range(8)],(12,12),14); S('effects/rope_slack',[ropestrip(0)]); S('effects/rope_tight',[ropestrip(1)])
    for n,w in (('s',22),('m',30),('l',38)): S(f'effects/shadow_{n}',[shadow(w)])
    for k in ('left','right','jump','hold','pull','count','signal','pause','note'): S(f'buttons/{k}',[button(k,0),button(k,1)])
    save('background/sky.png',sky()); save('background/sky_evening.png',sky(SKE)); save('background/clouds.png',clouds()); save('background/clouds_evening.png',clouds(CLE))
    for tag,pal in (('',SK),('_evening',SKE)): print('far colors',save(f'background/stacks_far{tag}.png',snapcolors(far(FAR,.60,pal=pal,lvl=.55 if not tag else .60),40)),save(f'background/stacks_near{tag}.png',snapcolors(far(NEAR,.36,h=330,pal=pal,lvl=.5 if not tag else .45),48)))
    json.dump(man,open(f'{OUT}/sheets.json','w'),indent=1)
def lands():
    """ground, sky, distance and signature objects for the later worlds"""
    import lands2,scenes2,props3; info={}
    for k in ('wreck','town','glass'):
        a,b,c,d=lands2.landset(k); save(f'lands/{k}/ground.png',a); save(f'lands/{k}/ground_n.png',nenc(b,a[...,3])); save(f'lands/{k}/inside.png',c); save(f'lands/{k}/inside_n.png',nenc(d,c[...,3]))
        save(f'lands/{k}/sky.png',sky(scenes2.SKY3[k])); save(f'lands/{k}/clouds.png',clouds(scenes2.CLOUD3[k])); f,n=scenes2.scene(k); save(f'lands/{k}/far.png',f); save(f'lands/{k}/near.png',n)
        if k=='glass': save('lands/glass/roof.png',scenes2.ribs())
        for n,(L,ft,fps) in props3.SETS[k].items(): strip(f'lands/{k}/{n}',L,ft,fps)
    for n in [m for m in man if m.startswith('lands/')]: info[n]=man.pop(n)
    json.dump(info,open(f'{OUT}/lands/lands.json','w'),indent=1); print('lands',len(info))
def outfits():
    """vest colours: an exact swap of one set of colours for another"""
    hx=lambda c:'#%02x%02x%02x'%tuple(int(v) for v in c); allv={}
    def cols(n): r=RAMPS[MID[n]]; return [hx(c) for c in r]+[hx((r[1]*.62+INK*.38).astype(np.uint8)),hx((r[0]*.55+INK*.45).astype(np.uint8))]
    num=lambda a:(a[...,0].astype(np.uint32)<<16)|(a[...,1].astype(np.uint32)<<8)|a[...,2]
    for n in NAMES4:
        own=SPEC[n]['vest']; im=np.array(Image.open(f'{OUT}/climbers/{n}.png').convert('RGBA')); key=num(im)
        for o in ('yellow','red','teal','violet'):
            if o==own: continue
            mp={a:b for a,b in zip(cols(own),cols(o)) if a!=b}; q=im.copy()
            for a,b in mp.items(): q[(key==int(a[1:],16))&(im[...,3]>0),:3]=[int(b[k:k+2],16) for k in (1,3,5)]
            save(f'climbers/outfits/{n}_{o}.png',q); allv[f'{n}_{o}']=mp
    json.dump(allv,open(f'{OUT}/climbers/outfits/outfits.json','w'),indent=1); print(len(allv),'outfits')
if __name__=='__main__':
    if sys.argv[1:2]==['people']: # the people in people.py, or only the ones you name
        with Pool() as p: climbers(p,sys.argv[2:] or list(people.PEOPLE))
        sys.exit()
    if sys.argv[1:]==['climbers']: # only the climbers and their outfits, about half a minute
        with Pool() as p: climbers(p)
        outfits(); sys.exit()
    for d in ('climbers','stacks','tiles','props','effects','buttons','background','lands'): shutil.rmtree(os.path.join(OUT,d),ignore_errors=True)
    t=time.time()
    with Pool(2) as p: climbers(p,(*NAMES4,*people.PEOPLE))
    print(round(time.time()-t)); print({k:v['layers'] for k,v in stacks().items()},round(time.time()-t)); world(); lands(); outfits(); print(len(man),round(time.time()-t))
