import numpy as np
from math import sin,cos,pi
FL=[(150,34,52),(214,62,46),(246,118,48),(255,178,64),(255,226,120),(255,250,220)]
def flame(im,f,n,cx,by,h,w):
    H,W=im.shape[:2]; ph=2*pi*f/n
    def tongue(cx,h,w,p,lvl):
        for y in range(H):
            v=(by-y)/h
            if not -.08<=v<=1.25: continue
            sway=w*.26*v*v*sin(ph+v*4.6+p)+w*.13*v*sin(2*ph+1+v*8+p); wd=w*(max(0,1-v)**.70)*(.58+min(1,(v+.08)*3.4)*.62)*(1+.12*sin(3*ph+v*10+p)); tip=1+.10*sin(2*ph+2+p)
            if v>tip: continue
            for x in range(max(0,int(cx-w*2)),min(W,int(cx+w*2)+1)):
                u=abs(x+.5-cx-sway)
                if u<wd: q=1.08-u/max(wd,.01)*.95-v*.60+lvl; t=0 if q<.08 else 1 if q<.24 else 2 if q<.44 else 3 if q<.66 else 4 if q<.88 else 5; im[y,x]=(*FL[t],255)
    tongue(cx-w*.52,h*.62,w*.55,1.7,-.12); tongue(cx+w*.56,h*.54,w*.50,3.9,-.12); tongue(cx,h,w,0,0)
    for k in range(5):
        q=((f/n)+k*.21)%1; sx=int(cx+(-6+3*k)+3.0*sin(ph+k*2)); sy=int(by-h*(.70+.85*q))
        if q<.85 and 0<=sy<H-1 and 0<=sx<W-1: c=FL[4 if q<.35 else 3 if q<.6 else 1]; im[sy,sx]=(*c,255); 
        if q<.3 and 0<=sy<H-1 and 0<=sx<W-1: im[sy+1,sx]=(*FL[2],255)
