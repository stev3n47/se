import json,base64,io,numpy as np; from PIL import Image
"""Puts the sprites and template.html together into ../../preview/index.html"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; O=HERE+'../../assets/'; sys.path.insert(0,HERE+'..')
u=lambda p:'data:image/png;base64,'+base64.b64encode(open(O+p,'rb').read()).decode()
import os
sh=json.load(open(O+'sheets.json')); img={}; sheets={}
for k,v in sh.items():
    d,n=k.split('/')
    if d in('props','effects') and n not in('lift_32','gull_fly_L','gull_peck_L','rope_slack','rope_tight','shadow_s','shadow_l'):
        img[n]=u(k+'.png'); sheets[n]=v
        if os.path.exists(O+k+'_n.png') and n not in('crate_spin','plank_crumble','starfish','buoy'): img[n+'_n']=u(k+'_n.png')
    if d=='buttons': img['b_'+n]=u(k+'.png')
for n,p in dict(ledges='tiles/ledges_grass',ledges_n='tiles/ledges_grass_n',inside='tiles/rock_inside',inside_n='tiles/rock_inside_n',net='tiles/net',sky='background/sky',sky_evening='background/sky_evening',clouds='background/clouds',clouds_evening='background/clouds_evening',far='background/stacks_far',near='background/stacks_near',far_evening='background/stacks_far_evening',near_evening='background/stacks_near_evening').items(): img[n]=u(p+'.png')
st=json.load(open(O+'stacks/stacks.json')); [img.__setitem__('s_'+n,u(f'stacks/{n}.png')) for n in st]; rope={}
for n in('otter','cat','fox','bunny'):
    j=json.load(open(O+f'climbers/{n}.json')); img['c_'+n]=u(f'climbers/{n}.png'); img['n_'+n]=u(f'climbers/{n}_n.png'); order=list(j['frames']); rope[n]=[j['meta']['ropePointFromFoot'][k] for k in order]
    img['old_'+n]='data:image/png;base64,'+base64.b64encode(open(HERE+f'first-version/{n}.png','rb').read()).decode()
from moves2 import MOVES
d=json.dumps(dict(img=img,sheets=sheets,stacks=st,order=order,rope=rope,moves={m:dict(n=v[1],fps=v[2],loop=v[3]) for m,v in MOVES.items()},outfits=json.load(open(O+'climbers/outfits/outfits.json'))),separators=(',',':'))
h=open(HERE+'template.html').read().replace('/*DATA*/null',d); open(HERE+'../../preview/index.html','w').write(h); print(len(h)//1024,'KB',len(img),'images')
