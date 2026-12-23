// Ray-marches a posed body made of rounded shapes. Same view as stacking slices: up 1 per layer, depth squashed by TILT.
#include <math.h>
#include <string.h>
typedef struct { float type,mat,grp,k; float a[3]; float b[3]; float r[3]; float R[9]; float bias; } Prim;   // 23 floats
#define MAXG 64
static const Prim*P; static int N; static int gs[MAXG],ge[MAXG],NG; static float gc[MAXG][3],gr[MAXG];
static inline float clampf(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float sd(const Prim*p,const float*q){
  float x=q[0]-p->a[0],y=q[1]-p->a[1],z=q[2]-p->a[2];
  if(p->type==1){ float bx=p->b[0]-p->a[0],by=p->b[1]-p->a[1],bz=p->b[2]-p->a[2]; float L=bx*bx+by*by+bz*bz+1e-9f; float h=clampf((x*bx+y*by+z*bz)/L,0,1); x-=h*bx;y-=h*by;z-=h*bz; return sqrtf(x*x+y*y+z*z)-(p->r[0]+(p->r[1]-p->r[0])*h); }
  const float*R=p->R; float u=x*R[0]+y*R[3]+z*R[6],v=x*R[1]+y*R[4]+z*R[7],w=x*R[2]+y*R[5]+z*R[8];
  if(p->type==0){ float a=u/p->r[0],b=v/p->r[1],c=w/p->r[2]; float k=sqrtf(a*a+b*b+c*c); a/=p->r[0];b/=p->r[1];c/=p->r[2]; float g=sqrtf(a*a+b*b+c*c)+1e-6f; return k*(k-1)/g; }
  if(p->type==2){ float r=p->b[0]; float a=fabsf(u)-(p->r[0]-r),b=fabsf(v)-(p->r[1]-r),c=fabsf(w)-(p->r[2]-r); float m=fmaxf(a,fmaxf(b,c)); a=fmaxf(a,0);b=fmaxf(b,0);c=fmaxf(c,0); return sqrtf(a*a+b*b+c*c)+fminf(m,0)-r; }
  // torus: r[0] ring radius (x), r[1] tube, r[2] ring radius (y)
  float e=p->r[2]/p->r[0]; float vv=v/e; float d=sqrtf(u*u+vv*vv)-p->r[0]; return sqrtf(d*d+w*w)-p->r[1];
}
static float map(const float*q,int*id){
  float D=1e9f; int I=-1;
  for(int g=0;g<NG;g++){
    float dx=q[0]-gc[g][0],dy=q[1]-gc[g][1],dz=q[2]-gc[g][2]; float lb=sqrtf(dx*dx+dy*dy+dz*dz)-gr[g]; if(lb>D) continue; if(lb>3){ if(lb<D){D=lb;I=gs[g];} continue; }
    float d=1e9f,best=1e9f; int bi=gs[g];
    for(int i=gs[g];i<ge[g];i++){ float e=sd(P+i,q); if(e-P[i].bias<best){best=e-P[i].bias;bi=i;} float k=P[i].k; if(d>1e8f) d=e; else if(k>0){ float h=clampf(.5f+.5f*(d-e)/k,0,1); d=d*(1-h)+e*h-k*h*(1-h);} else if(e<d) d=e; }
    if(d<D){D=d;I=bi;}
  }
  if(id)*id=I; return D;
}
static void bounds(void){
  NG=0; for(int i=0;i<N;i++){ if(i==0||P[i].grp!=P[i-1].grp){ gs[NG]=i; NG++; } ge[NG-1]=i+1; }
  for(int g=0;g<NG;g++){ float lo[3]={1e9,1e9,1e9},hi[3]={-1e9,-1e9,-1e9};
    for(int i=gs[g];i<ge[g];i++){ const Prim*p=P+i; float m=p->type==1?fmaxf(p->r[0],p->r[1]):p->type==3?fmaxf(p->r[0],p->r[2])+p->r[1]:p->type==0?fmaxf(p->r[0],fmaxf(p->r[1],p->r[2])):sqrtf(p->r[0]*p->r[0]+p->r[1]*p->r[1]+p->r[2]*p->r[2]); m+=p->k*.5f;
      for(int c=0;c<3;c++){ float a=p->a[c],b=p->type==1?p->b[c]:a; float l=fminf(a,b)-m,h=fmaxf(a,b)+m; if(l<lo[c])lo[c]=l; if(h>hi[c])hi[c]=h; } }
    float s=0; for(int c=0;c<3;c++){ gc[g][c]=(lo[c]+hi[c])/2; float e=(hi[c]-lo[c])/2; s+=e*e; } gr[g]=sqrtf(s); }
}
// out per sample: id, x,yf,z, nx,ny,nz, ao, shadow
void render(const float*prims,int n,int W,int H,float sc,float ax,float ay,int ss,float tilt,const float*L,float*out){
  P=(const Prim*)prims; N=n; bounds(); float dl=sqrtf(1+tilt*tilt); float dy=-1/dl,dz=-tilt/dl; const float Y0=34;
  for(int j=0;j<H*ss;j++)for(int i=0;i<W*ss;i++){
    float*o=out+9*(j*W*ss+i); o[0]=-1; float sx=((i+.5f)/ss-ax)/sc, sy=((j+.5f)/ss-ay)/sc; float q[3]={sx,Y0,-sy+tilt*Y0}; float t=0; int id=-1,hit=0;
    for(int s=0;s<90;s++){ float d=map(q,&id); if(d<.012f){hit=1;break;} d=fmaxf(d*.92f,.01f); t+=d; q[1]+=dy*d; q[2]+=dz*d; if(t>80)break; }
    if(!hit) continue;
    const float e=.09f; float n[3]; { float a[3],s1,s2,s3,s4; 
      a[0]=q[0]+e;a[1]=q[1]-e;a[2]=q[2]-e;s1=map(a,0); a[0]=q[0]-e;a[1]=q[1]-e;a[2]=q[2]+e;s2=map(a,0); a[0]=q[0]-e;a[1]=q[1]+e;a[2]=q[2]-e;s3=map(a,0); a[0]=q[0]+e;a[1]=q[1]+e;a[2]=q[2]+e;s4=map(a,0);
      n[0]=s1-s2-s3+s4;n[1]=-s1-s2+s3+s4;n[2]=-s1+s2-s3+s4; float l=sqrtf(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])+1e-9f; n[0]/=l;n[1]/=l;n[2]/=l; }
    float ao=0,w=1,ws=0; const float hs[4]={.6f,1.5f,3.0f,5.2f}; for(int k=0;k<4;k++){ float a[3]={q[0]+n[0]*hs[k],q[1]+n[1]*hs[k],q[2]+n[2]*hs[k]}; float d=map(a,0); ao+=w*clampf(d/hs[k],0,1); ws+=w; w*=.72f; } ao/=ws;
    float sh=1,tt=.35f; for(int k=0;k<34&&tt<26;k++){ float a[3]={q[0]+n[0]*.12f+L[0]*tt,q[1]+n[1]*.12f+L[1]*tt,q[2]+n[2]*.12f+L[2]*tt}; float d=map(a,0); if(d<.01f){sh=0;break;} sh=fminf(sh,7*d/tt); tt+=clampf(d,.15f,2.5f); }
    o[0]=id;o[1]=q[0];o[2]=q[1];o[3]=q[2];o[4]=n[0];o[5]=n[1];o[6]=n[2];o[7]=ao;o[8]=clampf(sh,0,1);
  }
}
// solid test for slicing: fills id where inside
void slice(const float*prims,int n,const float*pts,int m,float*out){ P=(const Prim*)prims;N=n;bounds(); for(int i=0;i<m;i++){ int id; float d=map(pts+3*i,&id); out[2*i]=d<0?id:-1; out[2*i+1]=d; } }
