"""Генератор современных машин (0.50). Без чужих моделей и марок.
Кузов: пересечение трёх проекций (бок, верх, сечение), сглаженное полем расстояний. Окна вырезаны насквозь,
фары, решётка, зазоры, ручки и накладки ложатся на поверхность лучом. Пишет m/cars8.js.
Оси: x вправо, y вверх, z вперёд, метры. Запуск из корня: python3 tools/car-gen.py [предпросмотр]"""
import numpy as np, json, base64, sys
from scipy.interpolate import RegularGridInterpolator
from skimage.measure import marching_cubes
import pyfqmr
STEP=.034
# материалы: цвет, шероховатость, металл
MT={'paint':((1,1,1),.24,.12),'black':((.018,.018,.02),.62,0),'gloss':((.008,.008,.010),.16,.1),'grille':((.006,.006,.007),.55,.2),'chrome':((.62,.64,.66),.20,.95),
    'gap':((.004,.004,.005),.9,0),'dark':((.022,.022,.025),.85,0),'seat':((.045,.04,.037),.8,0),'plate':((.72,.72,.70),.5,0),'rubber':((.013,.013,.014),.88,0),
    'alloy':((.58,.60,.62),.28,.75),'alloyd':((.05,.052,.056),.34,.75),'disc':((.28,.27,.26),.42,.8),'skin':((.42,.25,.17),.75,0),'cloth1':((.03,.05,.09),.9,0),'cloth2':((.20,.19,.17),.9,0),'hair':((.02,.014,.01),.8,0),'tail':((.085,.004,.004),.12,0),'orange':((.55,.16,.01),.3,0)}
def chaikin(p,n=3,keep=()):
    p=np.asarray(p,float)
    for _ in range(n):
        q=np.roll(p,-1,0);p=np.stack([p*.75+q*.25,p*.25+q*.75],1).reshape(-1,2)
    return p
def sdf2(poly,u,v):
    """знаковое расстояние до многоугольника в узлах сетки u×v"""
    U,V=np.meshgrid(u,v,indexing='ij');P=np.stack([U,V],-1).reshape(-1,2);d=np.full(len(P),1e9);ins=np.zeros(len(P),bool)
    for a,b in zip(poly,np.roll(poly,-1,0)):
        e=b-a;w=P-a;t=np.clip((w@e)/max(e@e,1e-12),0,1);d=np.minimum(d,((w-t[:,None]*e)**2).sum(1))
        c=(a[1]<=P[:,1])!=(b[1]<=P[:,1])
        if e[1]!=0:ins^=c&(P[:,0]<a[0]+(P[:,1]-a[1])*e[0]/e[1])
    return RegularGridInterpolator((u,v),(np.sqrt(d)*np.where(ins,-1,1)).reshape(len(u),len(v)),bounds_error=False,fill_value=None)
def smax(a,b,k):h=np.clip(.5+.5*(a-b)/k,0,1);return b+(a-b)*h+k*h*(1-h)
def smin(a,b,k):return -smax(-a,-b,k)
def mirror2(p):p=np.asarray(p,float);return np.concatenate([p,(p*[-1,1])[::-1]])

class Car:
    def __init__(s,S):
        s.S=S;s.name=S['name'];zs=np.arange(-3.1,3.1,.02);ys=np.arange(-.2,2.5,.02);xs=np.arange(-1.4,1.4,.02)
        s.sl=sdf2(chaikin(S['low'],2),zs,ys);s.sc=sdf2(chaikin(S['cab'],2),zs,ys)
        s.pl=sdf2(chaikin(mirror2(S['plan']),2),xs,zs);s.pc=sdf2(chaikin(mirror2(S['planc']),2),xs,zs)
        s.xl=sdf2(chaikin(mirror2(S['sec']),2),xs,ys);s.xc=sdf2(chaikin(mirror2(S['secc']),2),xs,ys)
        s.ax=S['axles'];s.rw=S['rw'];s.fl=S.get('flare',.03)
    def body(s,P,wells=True):
        x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]
        f=sum(np.exp(-((np.hypot(z-a,y-s.rw)-(s.rw+.10))/.12)**2)*(y>s.rw-.25) for a in s.ax)*s.fl
        xx=np.maximum(0,x-f*np.clip((x-.5)/.3,0,1))
        # складка по борту: чуть выше и ниже линии ручек поверхность уходит внутрь
        cr=s.S.get('crease');xx=xx+(.012*np.exp(-((y-cr+.055)/.045)**2) if cr else 0)*np.clip((x-.5)/.3,0,1)
        q=lambda F,a,b:F(np.stack([a,b],-1))
        k=s.S.get('k',.055);d=smax(smax(q(s.sl,z,y),q(s.pl,xx,z),k),q(s.xl,xx,y),k)
        c=smax(smax(q(s.sc,z,y),q(s.pc,x,z),s.S.get('kc',.07)),q(s.xc,x,y),s.S.get('kc',.07))
        d=smin(d,c,s.S.get('ku',.03))
        for b in s.S.get('cut',[]):   # кузов пикапа
            lo,hi=np.array(b[0]),np.array(b[1]);e=np.stack([x,y,z],-1);w=np.maximum(lo-e,e-hi).max(1);d=np.maximum(d,-w)
        if wells:
            for a in s.ax:
                w=np.maximum(np.hypot(z-a,y-s.rw)-(s.rw+s.S.get('gap',.055)),.56-x);d=np.maximum(d,-w)
        return d
    def grad(s,P,wells=True,e=.006):
        g=np.stack([s.body(P+d,wells)-s.body(P-d,wells) for d in np.eye(3)*e],-1);return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
    def hit(s,O,D,wells=False,far=3.2):
        """луч снаружи до кузова"""
        t=np.zeros(len(O));D=np.asarray(D,float)
        for _ in range(90):t+=np.clip(s.body(O+D*t[:,None],wells),-.05,.2)*.85
        P=O+D*t[:,None];ok=(t<far)&(np.abs(s.body(P,wells))<.01);return P,ok

def split(V,T,a,c,cand):
    """режет треугольники cand плоскостью a·p=c; новые вершины на ребрах"""
    d=V@a-c;d[np.abs(d)<1e-5]=0;out=[];new=[];V=list(V);cache={}
    def mid(i,j):
        k=(min(i,j),max(i,j))
        if k not in cache:t=d[i]/(d[i]-d[j]);cache[k]=len(V);V.append(V[i]+(V[j]-V[i])*t)
        return cache[k]
    flag=[]
    for n,(t,cn) in enumerate(zip(T,cand)):
        s=np.sign(d[t]) if cn else np.zeros(3)
        if not cn or s.max()<=0 or s.min()>=0:out.append(t);flag.append(n);continue
        i=[k for k in range(3) if s[k]!=0 and (s==s[k]).sum()==1]
        if (s==0).any():
            k=int(np.where(s==0)[0][0]);a0,b0,c0=t[k],t[(k+1)%3],t[(k+2)%3];m=mid(b0,c0);out+=[(a0,b0,m),(a0,m,c0)];flag+=[n,n];continue
        k=i[0];a0,b0,c0=t[k],t[(k+1)%3],t[(k+2)%3];m,q=mid(a0,b0),mid(a0,c0);out+=[(a0,m,q),(m,b0,c0),(m,c0,q)];flag+=[n]*3
    return np.array(V),np.array(out,int),np.array(flag)

class Out:
    def __init__(s):s.p=[];s.n=[];s.c=[];s.r=[]
    def tri(s,P,N,m):
        (c,ro,me)=MT[m];n=len(P);s.p.append(P);s.n.append(N);s.c.append(np.tile(c,(n,1)));s.r.append(np.tile([ro+(2 if m=='paint' else 0),me],(n,1)))
    def quad(s,g,m,cn=None,flip=False):
        """сетка точек g[i][j] → треугольники, гладкие нормали"""
        g=np.asarray(g,float);du=np.gradient(g,axis=0);dv=np.gradient(g,axis=1);N=np.cross(du,dv);N/=np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-9)
        if flip:N=-N
        a,b,c,d=(g[:-1,:-1],g[1:,:-1],g[1:,1:],g[:-1,1:]);na,nb,nc,nd=(N[:-1,:-1],N[1:,:-1],N[1:,1:],N[:-1,1:])
        o=[a,b,c,a,c,d] if not flip else [a,c,b,a,d,c];q=[na,nb,nc,na,nc,nd] if not flip else [na,nc,nb,na,nd,nc]
        s.tri(np.stack(o,2).reshape(-1,3),np.stack(q,2).reshape(-1,3),m)
    def mir(s):
        for k in range(len(s.p)):
            P=s.p[k]*[-1,1,1];N=s.n[k]*[-1,1,1];i=np.arange(len(P)).reshape(-1,3)[:,[0,2,1]].ravel();s.p.append(P[i]);s.n.append(N[i]);s.c.append(s.c[k]);s.r.append(s.r[k])
    def add(s,o):s.p+=o.p;s.n+=o.n;s.c+=o.c;s.r+=o.r
    def arr(s):return [np.concatenate(q) for q in (s.p,s.n,s.c,s.r)]
def rbox(o,c,h,r,m,seg=2,rot=0):
    """скруглённый ящик: куб, надутый до радиуса r"""
    c,h=np.array(c,float),np.array(h,float);t=np.linspace(-1,1,seg*2+1);R=np.array([[1,0,0],[0,np.cos(rot),-np.sin(rot)],[0,np.sin(rot),np.cos(rot)]])
    for a in range(3):
        for sg in (-1,1):
            u,v=(a+1)%3,(a+2)%3;A,B=np.meshgrid(np.sign(t)*np.abs(t)**.6,np.sign(t)*np.abs(t)**.6,indexing='ij');Q=np.zeros(A.shape+(3,));Q[...,a]=sg;Q[...,u]=A;Q[...,v]=B
            I=Q*np.maximum(h-r,1e-4);E=Q*h;K=np.clip(E,-np.maximum(h-r,1e-4),np.maximum(h-r,1e-4));D=E-K;l=np.maximum(np.linalg.norm(D,axis=-1,keepdims=True),1e-9);P=K+D/l*r;N=D/l
            a0,b0,c0,d0=[(slice(None,-1),slice(None,-1)),(slice(1,None),slice(None,-1)),(slice(1,None),slice(1,None)),(slice(None,-1),slice(1,None))]
            o_=[a0,b0,c0,a0,c0,d0] if sg>0 else [a0,c0,b0,a0,d0,c0];o.tri(np.stack([P[q] for q in o_],2).reshape(-1,3)@R.T+c,np.stack([N[q] for q in o_],2).reshape(-1,3)@R.T,m)
def lathe(o,prof,m,x0,seg=28,axis='x',c=(0,0,0),flip=False):
    """профиль [(вдоль оси, радиус)]"""
    a=np.linspace(0,2*np.pi,seg+1);pr=np.array(prof,float);g=np.zeros((len(pr),seg+1,3));g[...,0]=pr[:,None,0]+x0;g[...,1]=pr[:,None,1]*np.sin(a);g[...,2]=pr[:,None,1]*np.cos(a);o.quad(g+np.array(c),m,flip=flip)
def wheel(rw,w,style,sg=1):
    """колесо наружу по +x"""
    o=Out();r=rw;h=w/2;ri=r*.70
    lathe(o,[(-h*.8,ri),(-h,ri+.02),(-h,r-.035),(-h*.82,r-.008),(-h*.5,r),(h*.5,r),(h*.82,r-.008),(h,r-.035),(h,ri+.02),(h*.86,ri)],'rubber',0,30,flip=True)
    for q in (-.045,0,.045):lathe(o,[(q-.006,r+.0012),(q+.006,r+.0012)],'gap',0,30,flip=True)
    rm='alloyd' if style in('steel','off','dark') else 'alloy'
    lathe(o,[(h*.86,ri+.004),(h*.93,ri-.006),(h*.80,ri-.022),(-h*.7,ri-.035)],rm,0,30,flip=True)
    lathe(o,[(-h*.15,ri-.03),(-h*.15,.0)],'gap',0,20,flip=True)
    lathe(o,[(h*.05,r*.44),(h*.09,r*.43),(h*.09,.05)],'disc',0,24,flip=True)
    n={'five':5,'multi':10,'off':6,'steel':8,'turb':14,'dark':7}[style];wd={'five':.082,'multi':.034,'off':.074,'steel':.066,'turb':.036,'dark':.05}[style]
    for k in range(n):
        a=k/n*2*np.pi;ca,sa=np.cos(a),np.sin(a);R=np.linspace(.03,ri-.012,6);T=np.array([-1,-.7,.7,1]);g=np.zeros((6,4,3));tw=.5 if style=='turb' else 0
        for i,rr in enumerate(R):
            q=rr/ri;ww=wd*(1.15-.35*q if style!='five' else 1.25-.45*q+.35*q*q);xo=h*(.62+.26*q*q)
            for j,t in enumerate(T):
                y=t*ww/2 if style!='five' else t*ww/2;b=tw*q*q*.12;yy=y+b;g[i,j]=(xo-(.028 if abs(t)==1 else 0),rr*sa+yy*ca,rr*ca-yy*sa)
        o.quad(g,rm,flip=True)
    lathe(o,[(h*.66,.052),(h*.72,.046),(h*.74,.0)],'gloss' if rm=='alloy' else 'alloy',0,14,flip=True)
    p,nn,c,rr=o.arr()
    if sg<0:
        i=np.arange(len(p)).reshape(-1,3)[:,[0,2,1]].ravel();p=(p*[-1,1,1])[i];nn=(nn*[-1,1,1])[i];c=c[i];rr=rr[i]
    return p,nn,c,rr

def build(S,log=True):
    C=Car(S);G=[np.arange(-.035,1.25,STEP),np.arange(.0,S['H']+.12,STEP),np.arange(-S['L']/2-.12,S['L']/2+.12,STEP)]
    X=np.stack(np.meshgrid(*G,indexing='ij'),-1).reshape(-1,3);F=C.body(X).reshape([len(g) for g in G])
    V,T,_,_=marching_cubes(F,0,spacing=(STEP,)*3);V+=[g[0] for g in G];T=T[:,::-1] if np.einsum('ij,ij->i',np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),C.grad(V[T].mean(1))).mean()<0 else T
    for _ in range(4):V-=C.grad(V)*C.body(V)[:,None]*.9
    V,T,f=split(V,T,np.array([1.,0,0]),0,np.ones(len(T),bool));T=T[V[T].mean(1)[:,0]>1e-6]
    # окна
    lab=np.zeros(len(T),int)
    for poly,ax,flt in S['glass']:
        poly=np.array(poly,float);u,v={'side':(2,1),'front':(0,1),'rear':(0,1),'top':(0,2)}[ax];ctr=poly.mean(0)
        N=C.grad(V[T].mean(1),False);M=V[T].mean(1);cand={'side':(N[:,0]>.45),'front':(N[:,2]>.22)&(M[:,2]>-.5),'rear':(N[:,2]<-.18)&(M[:,2]<.3),'top':N[:,1]>.8}[ax]&(M[:,1]>S['belt']-.03)
        lo,hi=poly.min(0)-.05,poly.max(0)+.05;cand&=(M[:,u]>lo[0])&(M[:,u]<hi[0])&(M[:,v]>lo[1])&(M[:,v]<hi[1])
        for a,b in zip(poly,np.roll(poly,-1,0)):
            e=b-a;n2=np.array([e[1],-e[0]]);n2/=np.linalg.norm(n2);c=n2@a
            if n2@ctr>c:n2,c=-n2,-c
            n3=np.zeros(3);n3[u],n3[v]=n2;V,T,f=split(V,T,n3,c,cand);lab=lab[f];cand=cand[f]
        M=V[T].mean(1);ins=cand.copy()
        for a,b in zip(poly,np.roll(poly,-1,0)):
            e=b-a;n2=np.array([e[1],-e[0]]);n2/=np.linalg.norm(n2);c=n2@a;s=np.sign(n2@ctr-c);ins&=(M[:,[u,v]]@n2-c)*s>-1e-6
        lab[ins]=1
    body,glass,lw,lr=Out(),Out(),Out(),Out()
    for k,tgt in ((0,S.get('tris',1700)),(1,420)):
        t=T[lab==k];idx,inv=np.unique(t,return_inverse=True);v=V[idx];t=inv.reshape(-1,3)
        m=pyfqmr.Simplify();m.setMesh(v,t);m.simplify_mesh(target_count=tgt,aggressiveness=4,preserve_border=True,verbose=False);v,t,_=m.getMesh()
        fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);ar=np.linalg.norm(fn,axis=1);t=t[ar>1e-7];fn=fn[ar>1e-7]/ar[ar>1e-7,None]
        P=v[t].reshape(-1,3);N=C.grad(P);FN=np.repeat(fn,3,0);bad=(N*FN).sum(1)<.72;N[bad]=FN[bad]
        ce=v[t].mean(1);well=np.zeros(len(t),bool)
        for a in C.ax:well|=(np.hypot(ce[:,2]-a,ce[:,1]-C.rw)<C.rw+S.get('gap',.055)+.004)&(ce[:,0]<.98)&((np.abs(fn[:,0])<.5)|(ce[:,0]<.60))
        low=ce[:,1]<S.get('clad',.27);bed=np.zeros(len(t),bool)
        for b in S.get('cut',[]):bed|=(ce[:,0]<b[1][0]+.012)&(ce[:,1]>b[0][1]-.012)&(ce[:,2]>b[0][2]-.012)&(ce[:,2]<b[1][2]+.012)&(ce[:,1]<b[2])
        w3=np.repeat
        if k==1:glass.tri(P,N,'gloss');continue
        for mm,q in (('gap',well),('black',(low|bed)&~well),('paint',~(low|bed|well))):
            if q.any():body.tri(P[w3(q,3)],N[w3(q,3)],mm)
    # накладки по поверхности
    def proj(U,W,ax,off):
        U,W=np.asarray(U,float),np.asarray(W,float);W=np.maximum(W,S['low_y']+.075) if ax in('front','rear') else W;sh=U.shape;u,w=U.ravel(),W.ravel();z=np.zeros_like(u)
        O,D={'side':(np.stack([z+1.6,w,u],-1),(-1,0,0)),'front':(np.stack([u,w,z+3.2],-1),(0,0,-1)),'rear':(np.stack([u,w,z-3.2],-1),(0,0,1)),'top':(np.stack([u,z+2.6,w],-1),(0,-1,0))}[ax]
        P,ok=C.hit(O,np.array(D,float));P=P+C.grad(P,False)*off
        if not ok.all():
            k={'side':0,'front':2,'rear':2,'top':1}[ax];good=np.where(ok)[0]
            if not len(good):raise SystemExit('мимо кузова: %s %s'%(S['name'],ax))
            for i in np.where(~ok)[0]:j=good[np.argmin((u[good]-u[i])**2+(w[good]-w[i])**2)];P[i]=O[i];P[i,k]=P[j,k]
        return P.reshape(sh+(3,))
    def patch(o,poly,ax,m,off=.006,nu=7,nv=4,rim=True):
        """четырёхугольник (4 угла) → сетка на кузове с бортиком"""
        a,b,c,d=[np.array(q,float) for q in poly];s=np.linspace(0,1,nu)[:,None,None];t=np.linspace(0,1,nv)[None,:,None];Q=(a*(1-s)+b*s)*(1-t)+(d*(1-s)+c*s)*t;g=proj(Q[...,0],Q[...,1],ax,off)
        nn=C.grad(g.reshape(-1,3),False).mean(0);fl=np.cross(g[-1,0]-g[0,0],g[0,-1]-g[0,0])@nn<0;o.quad(g,m,flip=fl)
        if rim:
            lo=proj(Q[...,0],Q[...,1],ax,-.012)
            for e in ((slice(None),0),(slice(None),-1),(0,slice(None)),(-1,slice(None))):
                h=np.stack([g[e],lo[e]],1);mid=g.reshape(-1,3).mean(0);nv_=np.cross(h[-1,0]-h[0,0],h[0,1]-h[0,0]);o.quad(h,m,flip=nv_@(h.reshape(-1,3).mean(0)-mid)<0)
    def line(o,pts,ax,w,m,off=.0035,n=None):
        pts=np.array(pts,float);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))];n=n or max(3,int(L[-1]/.13));s=np.linspace(0,L[-1],n);s=np.unique(np.r_[s,L]);q=np.stack([np.interp(s,L,pts[:,k]) for k in (0,1)],-1);d=np.gradient(q,s,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True);nr=np.stack([-d[:,1],d[:,0]],-1)*w/2
        g=np.stack([q-nr,q+nr],1);P=proj(g[...,0],g[...,1],ax,off);nn=C.grad(P.reshape(-1,3),False).mean(0);fl=np.cross(P[-1,0]-P[0,0],P[0,1]-P[0,0])@nn<0;o.quad(P,m,flip=fl)
    for it in S['parts']:
        k=it[0]
        if k=='patch' and it[3] in('lw','lr'):
            q=[np.array(e,float) for e in it[1]];off,nu,nv=it[4:7];f=lambda s,t:(q[0]*(1-s)+q[1]*s)*(1-t)+(q[3]*(1-s)+q[2]*s)*t;sub=lambda a,b,c,d:[f(a,c),f(b,c),f(b,d),f(a,d)];o=lw if it[3]=='lw' else lr
            thin=np.linalg.norm(q[3]-q[0])<.06
            if thin:patch(o,q,it[2],'chrome',off,nu,2)
            else:
                patch(body,q,it[2],'gloss' if it[3]=='lw' else 'tail',off,nu,nv)
                if it[3]=='lw':
                    patch(o,sub(.04,.96,.76,.94),it[2],'chrome',off+.005,nu,2)
                    for a in ((.30,.45),(.58,.73)):patch(o,sub(*a,.22,.60),it[2],'chrome',off+.006,3,2)
                else:patch(o,sub(.05,.95,.34,.70) if np.ptp([e[0] for e in q])>np.ptp([e[1] for e in q]) else sub(.25,.62,.06,.94),it[2],'chrome',off+.005,nu,nv)
        elif k=='patch':patch(body,it[1],it[2],it[3],*(it[4:] or ()))
        elif k=='line':line(body,it[1],it[2],it[3],it[4],*(it[5:] or ()))
        elif k=='box':rbox({'lw':lw,'lr':lr}.get(it[4],body),it[1],it[2],it[3],'chrome' if it[4] in('lw','lr') else it[4],1,*(it[5] if len(it)>5 else ()))
    # чёрные стойки между боковыми окнами
    sg=[np.array(g[0]) for g in S['glass'] if g[1]=='side']
    for A,B in zip(sg[:-1],sg[1:]):
        lo=lambda q:q[q[:,1]<q[:,1].min()+.12];hi=lambda q:q[q[:,1]>q[:,1].max()-.13]
        a0,b0,a1,b1=lo(A)[lo(A)[:,0].argmin()],lo(B)[lo(B)[:,0].argmax()],hi(A)[hi(A)[:,0].argmin()],hi(B)[hi(B)[:,0].argmax()]
        if a1[0]>b1[0]:patch(body,[a0,b0,b1,a1],'side','gloss',.003,2,6,False)
    # арки
    for a in C.ax:
        if 1:
            lp=S.get('lip',.030);lm='black' if S.get('lip') else 'paint'
            an=np.linspace(-.12*np.pi if not S.get('lipfull') else -.05*np.pi,1.12*np.pi if not S.get('lipfull') else 1.05*np.pi,17);r0=C.rw+S.get('gap',.055)-.004;R=np.array([r0,r0+lp*.5,r0+lp]);U=a+R[None]*np.cos(an)[:,None];W=C.rw+R[None]*np.sin(an)[:,None];W=np.maximum(W,S['low_y']);g=proj(U,W,'side',.012 if S.get('lip') else .006);g[:,2,0]-=.008;g[:,0,0]-=0 if S.get('lip') else .010;body.quad(g,lm,flip=np.cross(g[8,0]-g[7,0],g[7,1]-g[7,0])[0]<0)
    # зеркало
    mz,my=S['mir'];rbox(body,(S['mirx'],my,mz),(.105,.068,.055),.035,'paint',2);rbox(body,(S['mirx']-.02,my,mz-.05),(.085,.052,.012),.01,'chrome',1);rbox(body,(S['mirx']-.13,my-.045,mz+.01),(.07,.018,.028),.012,'black',1)
    for o in (body,glass,lw,lr):o.mir()
    # салон: пол, панель, руль, кресла
    I=Out();st=S['seat'];fy=S.get('floor',.30);z0,z1=S['cabz']
    rbox(I,(0,fy,(z0+z1)/2),(.70,.02,(z1-z0)/2),.01,'dark',1);rbox(I,(0,S['belt']-.10,S['dash']),(.70,.09,.20),.06,'dark',2);rbox(I,(0,(fy+S['belt'])/2-.05,S['dash']+.14),(.70,(S['belt']-fy)/2,.05),.03,'dark',1);rbox(I,(0,fy+.16,st[0]+.1),(.10,.12,.45),.03,'dark',1)
    for zz in st:
        for sx in ((-.36,.36) if zz==st[0] or S.get('bench',0) else (-.36,.36)):
            rbox(I,(sx,fy+.24,zz+.05),(.23,.085,.26),.06,'seat',2);rbox(I,(sx,fy+.55,zz-.25),(.22,.32,.075),.06,'seat',2,-.22);rbox(I,(sx,fy+.93,zz-.34),(.12,.075,.045),.035,'seat',1,-.15)
    a=np.linspace(0,2*np.pi,17);b=np.linspace(0,2*np.pi,7);A,B=np.meshgrid(a,b,indexing='ij');R=.175+.016*np.cos(B);g=np.stack([R*np.cos(A),R*np.sin(A)*.93+.016*np.sin(B)*.35,.016*np.sin(B)-R*np.sin(A)*.36],-1)+[-.36,S['belt']-.03,S['dash']-.30];I.quad(g,'dark')
    rbox(I,(-.36,S['belt']-.05,S['dash']-.29),(.06,.045,.02),.015,'dark',1)
    body.add(I)
    # водитель для дальних машин
    k=.90;hx,hz=-.36,st[0];hy=min(fy+.20,S['H']-.085-.955*k);D=Out();E=Out()
    B_=lambda c,h,r,m,g=2,ro=0:rbox(E,c,h,r,m,g,ro)
    B_((0,.36,-.16),(.20,.29,.12),.11,'cloth1',2,-.24);B_((0,.80,-.18),(.076,.112,.094),.074,'skin');B_((0,.858,-.20),(.083,.078,.098),.073,'hair');B_((0,.66,-.19),(.05,.06,.05),.045,'skin',1);B_((0,.07,.12),(.17,.085,.26),.08,'dark',1)
    for sx in (-1,1):B_((sx*.20,.44,.02),(.05,.055,.18),.045,'cloth1',1,.30);B_((sx*.165,.43,.26),(.038,.04,.15),.036,'skin',1,-.08)
    for q in range(len(E.p)):D.p.append(E.p[q]*k+[hx,hy,hz]);D.n.append(E.n[q]);D.c.append(E.c[q]);D.r.append(E.r[q])
    P=body.arr()[0]
    if log:print(S['name'],'кузов',len(P)//3,'стекло',len(glass.arr()[0])//3,'фары',len(lw.arr()[0])//3,len(lr.arr()[0])//3,'габарит',(P.max(0)-P.min(0)).round(2))
    return dict(name=S['name'],body=body.arr(),glass=glass.arr(),lw=lw.arr(),lr=lr.arr(),driver=D.arr(),wheel=wheel(C.rw,S['ww'],S['rim']),axles=C.ax,rw=C.rw,track=S['track'],L=float(np.abs(P[:,2]).max()),W=float(S['halfw']),H=float(P[:,1].max()),seat=[hx,hy,hz],weight=S.get('weight',1))
if __name__=='__main__':
    sys.path.insert(0,'tools');from car_specs import SPECS
    only=[a for a in sys.argv[1:]];cars=[build(s) for s in SPECS if not only or s['name'] in only]
    blob=bytearray();J=[]
    def put(a):
        o=len(blob);blob.extend(a.tobytes());blob.extend(b'\0'*(-len(blob)%4));return o
    for c in cars:
        j={k:c[k] for k in('name','axles','rw','track','L','W','H','seat','weight')}
        for k in('body','glass','lw','lr','driver','wheel'):
            p,n,q,r=c[k];rr=r.copy();pf=rr[:,0]>1.5;rr[pf,0]-=2
            # одинаковые вершины один раз
            key=np.concatenate([np.round(p*8000),np.round(n*126),np.round(np.sqrt(q)*255),np.round(rr*254),pf[:,None]],1).astype(np.int32);uq,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True)
            j[k]=[len(ix),len(inv.ravel()),put(uq[:,:3].astype('<i2')),put(uq[:,3:6].astype('i1')),put(np.concatenate([uq[:,6:9],np.where(uq[:,11:12],255,0)],1).astype('u1')),put(uq[:,9:11].astype('u1')),put(inv.ravel().astype('<u2'))]
        J.append(j)
    open('m/cars8.js','w').write('window.CARS8='+json.dumps({'cars':J,'b64':base64.b64encode(bytes(blob)).decode()},separators=(',',':'))+';\n');print('байт',len(blob),'в js',len(blob)*4//3)
