import numpy as np
from math import cos,sin,radians
from PIL import Image
def H(s): return tuple(int(s[i:i+2],16) for i in(1,3,5))
# 色の並び: 輪郭, 影, 中, 明, ハイライト
R=dict(
 fire=['#4d1626','#b8303a','#e5533d','#ff8352','#ffb27a'],
 cream=['#8a4a3a','#eab07a','#ffdca6','#fff0cc','#fffbe8'],
 horn=['#5e4030','#c9a27a','#f2dcb4','#fff6dc','#ffffff'],
 flame=['#c2410f','#ff8a1f','#ffbe2e','#ffe566','#fffbd0'],
 wing=['#4d1626','#8f2440','#c23a48','#e5604f','#ff8a66'],
 water=['#14305c','#2c6fb8','#46a0e4','#7cccf4','#b9ecff'],
 ice=['#3a78ac','#b5dff2','#e0f5ff','#f6fdff','#ffffff'],
 fin=['#14305c','#2fa0b8','#58cfd2','#96ecdf','#d2fff0'],
 fur=['#43381f','#9c8b4c','#c6b56e','#e2d596','#f6efc6'],
 bud=['#8a2f52','#e0708f','#f79ab0','#ffc3cf','#ffe6ea'],
 milk=['#857540','#e6dba8','#fbf5d6','#fffaea','#ffffff'],
 leaf=['#1c4a2a','#37893f','#5fb34b','#97d863','#cdf296'],
 stone=['#3a2c2c','#6d5750','#97806f','#bda891','#ddcdb6'],
)
class C:
    def __init__(s,n,u=32):
        s.n=n;s.k=n/u;s.u=u;s.a=np.zeros((n,n,4),np.uint8)
        yy,xx=np.mgrid[0:n,0:n];s.x=(xx+.5)/s.k;s.y=(yy+.5)/s.k
    def _put(s,m,nx,ny,ramp,o,flat,t):
        r=[H(c) for c in R[ramp]] if isinstance(ramp,str) else [H(c) for c in ramp]
        if o:
            d=m.copy();d[1:]|=m[:-1];d[:-1]|=m[1:];d[:,1:]|=m[:,:-1];d[:,:-1]|=m[:,1:]
            s.a[d&~m]=(*r[0],255)
        l=-(nx*.38+ny*.82)
        tone=np.full(m.shape,2)
        if not flat:
            tone[l<t[0]]=1;tone[l>t[1]]=3;tone[l>t[2]]=4
        for i in(1,2,3,4): s.a[m&(tone==i)]=(*r[i],255)
    def ell(s,cx,cy,rx,ry,ramp,rot=0,o=1,flat=0,t=(-.38,.42,.8),clip=None,both=0):
        if both: s.ell(s.u-cx,cy,rx,ry,ramp,-rot,o,flat,t,clip)
        a=radians(rot);dx,dy=s.x-cx,s.y-cy
        u=(dx*cos(a)+dy*sin(a))/rx;v=(-dx*sin(a)+dy*cos(a))/ry
        m=u*u+v*v<=1
        if clip is not None:m&=clip
        s._put(m,dx/max(rx,ry),dy/max(rx,ry),ramp,o,flat,t);return m
    def poly(s,p,ramp,o=1,flat=0,t=(-.3,.3,.75),both=0,clip=None):
        if both: s.poly([(s.u-x,y) for x,y in p],ramp,o,flat,t,0,clip)
        m=np.zeros(s.x.shape,bool);j=len(p)-1
        for i in range(len(p)):
            (xi,yi),(xj,yj)=p[i],p[j]
            if yi!=yj: m^=((yi>s.y)!=(yj>s.y))&(s.x<(xj-xi)*(s.y-yi)/(yj-yi)+xi)
            j=i
        if clip is not None:m&=clip
        P=np.array(p);c=P.mean(0);h=(P.max(0)-P.min(0)).max()/2
        s._put(m,(s.x-c[0])/h,(s.y-c[1])/h,ramp,o,flat,t);return m
    def st(s,x,y,rows,pal,both=0,flip=0):
        """点描。x,y は実際のマス。both で左右対称の位置にも置く（絵は反転しない＝光の向きをそろえる）"""
        w=len(rows[0])
        for X in ([x]+([s.n-x-w] if both else [])):
            for j,r in enumerate(rows):
                rr=r[::-1] if (flip and X!=x) else r
                for i,ch in enumerate(rr):
                    if ch!='.' and 0<=X+i<s.n and 0<=y+j<s.n: s.a[y+j,X+i]=(*H(pal[ch]),255)
    def img(s): return Image.fromarray(s.a)
