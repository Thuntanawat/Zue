"""round 6 (25 Dec 2026): what stands under and behind the escalators of the head office - round hall with the picture wall, big columns, golden pyramid and two classic cars,
gallery with glass balustrade, rear atrium. Measured from eight photographs of the owner. Not taken over: people, royal portraits, number plates, brand marks and the painting itself (an own pattern stands in its place)."""
from k import *; import k, pr
from plan5 import *; from si import limb
import hq
P3=hq.P3; ang=lambda v:math.degrees(math.atan2(v[1],v[0])); FL=5.41; FB=3.42; CE=8.84
def arcp(r,d0,d1,n): return [PO(r,d) for d in np.linspace(d0,d1,n+1)]
def band(m,r,d0,d1,z0,z1,n=40,inw=True,U=False):
    X=arcp(r,d0,d1,n); q=[[P3(X[i],z0),P3(X[i+1],z0),P3(X[i+1],z1),P3(X[i],z1)] for i in range(n)]; q=np.array(q); u=[[[i/n,0],[(i+1)/n,0],[(i+1)/n,1],[i/n,1]] for i in range(n)]; u=np.array(u,float)
    Q(m,q[:,::-1] if inw else q,(u[:,::-1] if inw else u) if U else None)
def ring(m,r0,r1,d0,d1,z,down=False,n=40): flat(m,Polygon([tuple(p) for p in arcp(r1,d0,d1,n)]+[tuple(p) for p in arcp(r0,d1,d0,n)]).buffer(0),z,down)
def rail(X,z,h=.98,st=2,m='steel'):
    for p,q in zip(X[:-1],X[1:]): Q('glass_clear',[P3(p,z+.06),P3(q,z+.06),P3(q,z+h-.04),P3(p,z+h-.04)]); limb(m,P3(p,z+h),P3(q,z+h),.024,.024,6)
    for p in X[::st]: limb(m,P3(p,z),P3(p,z+h),.014,.014,5)
def turned(f,k_=1):
    """the same parts once more, turned by 120 degrees round the axis of the hall"""
    o=pr.grab(f); c,s=math.cos(k_*2*math.pi/3),math.sin(k_*2*math.pi/3)
    for (z,m),(A,U) in o.items():
        d=k.M.setdefault((k.Z[0],m),([],[]))
        for P,u in zip(A,U): x,y=P[...,0]-DRC[0],P[...,1]-DRC[1]; d[0].append(np.stack([c*x-s*y+DRC[0],s*x+c*y+DRC[1],P[...,2]],-1)); d[1].append(u)
def column(d):
    c=PO(RCOL,d); cyl('col_metal',P3(c,0),.66,CE,44); cyl('col_ring',P3(c,.62),.70,.06,44); cyl('col_metal',P3(c,0),.69,.62,44); v=vd(d); t=np.array([-v[1],v[0]])      # dark triangular collar with two lamps
    T=[c-v*1.0+t*2.05,c-v*1.0-t*2.05,c+v*2.1]; prism('soffit_navy',Polygon([tuple(p) for p in T]),CE-.16,CE,bot=True); [cyl('lamp_warm',P3(c-v*.55+t*s,CE-.17),.075,.03,12) for s in (-1.05,1.05)]
def corner(d,walls_=True):
    """dark ceiling under the corner of a tower between two beams that meet in an arc round the axis"""
    v=vd(d); e=[vd(d-30),vd(d+30)]; p=[PO(3.72,d-24),PO(3.72,d+24)]; far=[p[i]+e[i]*(15.6 if walls_ else 14.) for i in (0,1)]; arc=arcp(3.78,d-24,d+24,10); g=Polygon([tuple(x) for x in arc]+[tuple(far[1]),tuple(far[0])]).buffer(0); flat('soffit_navy',g,CE,True)
    inn=arcp(3.2,d-27,d+27,12); out=arcp(3.8,d-24,d+24,12); flat('lattice',Polygon([tuple(x) for x in inn]+[tuple(x) for x in out[::-1]]).buffer(0),CE-.20,True)
    for A,m,b in ((inn,'lattice',False),(out,'lattice',True)): 
        for a,b_ in zip(A[:-1],A[1:]): q=[P3(a,CE-.20),P3(b_,CE-.20),P3(b_,CE+.35),P3(a,CE+.35)]; Q(m,q if b else q[::-1])
    for i in (0,1):
        a=out[0] if i==0 else out[-1]; b=inn[0] if i==0 else inn[-1]; n=np.array([-e[i][1],e[i][0]])*(1 if i else -1); L=15. if walls_ else 13.4
        if not walls_: obox('lattice',P3(b,CE-.20),[*(e[i]*(L+.6)),0],[*(-n*.52),0],[0,0,.55])
        else: obox('lattice',P3(b,CE-.20),[*(e[i]*2.0),0],[*(-n*.5),0],[0,0,.55])
    r=np.random.default_rng(int(d)); 
    for i in range(1,6):
        for j in range(i+1):
            q=PO(3.4+2.35*i,d)+np.array([-v[1],v[0]])*((j-i/2)*2.25)
            if g.buffer(-.5).contains(Point(*q)) and np.linalg.norm(q-PO(RCOL,d))>2.2: cyl('lamp_warm',P3(q,CE-.02),.06,.025,10)
    return g
def stone(p,q,z0,z1,lamps=5,open_=None):
    """wall of grey stone panels with scallops of light; open_ = (from,to) a doorway in metres from p"""
    p,q=v2(p),v2(q); L=np.linalg.norm(q-p); d=(q-p)/L; n=np.array([d[1],-d[0]]); S=[(0,L)] if not open_ else [(0,open_[0]),(open_[1],L)]
    for a,b in S: Q('stone_grey',[P3(p+d*a,z0),P3(p+d*b,z0),P3(p+d*b,z1),P3(p+d*a,z1)][::-1],[[a,z0],[b,z0],[b,z1],[a,z1]][::-1])
    if open_: a,b=open_; Q('stone_grey',[P3(p+d*a,z0+3.),P3(p+d*b,z0+3.),P3(p+d*b,z1),P3(p+d*a,z1)][::-1],[[a,3],[b,3],[b,z1-z0],[a,z1-z0]][::-1])
    for i in range(lamps): c=p+d*(L*(i+.5)/lamps)+n*.42; cyl('lamp_warm',P3(c,z1-.03),.08,.03,12)
    return d,n
def wedge():
    """corner of the 37-storey tower: open under the lattice, stone wall with the way to the lifts"""
    for z0,z1 in ((0.,FB),(FL,CE)):
        stone(W60A,W60B,z0,z1,5,(5.6,8.0) if z0>1 else None); stone(LW(1,5,1.05),W60A,z0,z1,1); stone(W60B,LR(-1,5,1.05),z0,z1,1)
        for a in (LW(1,5,0),): Q('stone_grey',[P3(LW(1,5,0),z0),P3(LW(1,5,1.05),z0),P3(LW(1,5,1.05),z1),P3(LW(1,5,0),z1)]); Q('stone_grey',[P3(LR(-1,5,1.05),z0),P3(LR(-1,5,0),z0),P3(LR(-1,5,0),z1),P3(LR(-1,5,1.05),z1)])
    v=vd(60); d=(W60B-W60A)/np.linalg.norm(W60B-W60A); a,b=W60A+d*5.6,W60A+d*8.0; D=5.2       # golden lift lobby behind the doorway
    for p,q in ((a,a+v*D),(a+v*D,b+v*D),(b+v*D,b)): Q('gold_wall',[P3(p,FL),P3(q,FL),P3(q,FL+3.),P3(p,FL+3.)][::-1])
    g=Polygon([tuple(x) for x in (a,b,b+v*D,a+v*D)]); flat('granite_br',g,FL+.004); flat('ceil_glow',g,FL+2.98,True); [limb('lamp_white',P3(p+v*s,FL+1.5),P3(p+v*s,FL+2.4),.05,.05,8) for s in (1.2,3.2) for p in (a+d*.12,b-d*.12)]
    c=(a+b)/2+v*(D-.05); [hq.lift(c+d*s,-v,FL,2.25,.95) for s in (-.62,.62)]; sign('A',(*(W60A+d*9.2-v*.05),FL+1.65),tuple(-v),.5,.42,'#caa24a')
def picture():
    """curved wall for the big picture: 180 degrees round the axis, white ledge, black foot"""
    band('mural6',RM,150,330,.63,5.86,72,True,True); band('wall_white',RM+.22,150,330,5.86,5.9,72,True); ring('mural_edge',RM,RM+.24,150,330,5.88,False,72); band('mural_edge',RM+.24,150,330,FL-.1,5.88,72,False); band('stone_grey',RM+.24,150,330,0,FL-.1,72,False)
    ring('ledge',RM-.36,RM,150,330,.63,False,72); band('ledge',RM-.36,150,330,.47,.63,72,True); ring('black_gloss',RM-.42,RM-.3,150,330,.47,True,72); band('black_gloss',RM-.42,150,330,0,.47,72,True)
    for d in (150,330): p,q=PO(RM-.36,d),PO(RM+.24,d); t=vd(d+(90 if d==330 else -90)); Q('mural_edge',[P3(p,0),P3(q,0),P3(q,5.88),P3(p,5.88)] if d==330 else [P3(q,0),P3(p,0),P3(p,5.88),P3(q,5.88)])
def gallery():
    """white ring with glass balustrade from 330 over 0 to 150 degrees"""
    band('wall_white',RG,-30,150,FL-.5,FL+.09,80,True); band('wall_white',RG+.07,-30,150,FB,FL-.5,80,True); ring('wall_white',RG,RG+.07,-30,150,FL-.5,True,80); ring('wall_white',RG,RG+.16,-30,150,FL+.09,False,80); rail(arcp(RG+.06,-30,150,60),FL+.03,1.0,3)
    f1=[(-39.6,2.55),(-42.4,2.55),(-42.4,7.15),tuple(LW(1,4.75,.0)),tuple(LW(1,5,0))]; front=Polygon([(a,-b) for a,b in f1[::-1]]+f1[::1]+[tuple(PO(3,40)),tuple(PO(3,-40))]).buffer(0); left=Polygon([tuple(p) for p in (LW(-1,5,0),LW(-1,5,1.05),LW(-1,.4,1.05),PO(9.6,-42),PO(7.0,-30),PO(3,-20))]).buffer(0)
    hole=Point(*DRC).buffer(RG,64); M=unary_union([front,left,WEDGE,REARF(RS)]).buffer(.03).buffer(-.03).difference(hole); M=max(M.geoms,key=lambda g:g.area) if hasattr(M,'geoms') else M; M=M.difference(Polygon([tuple(PO(0,0))]+[tuple(PO(30,d)) for d in range(151,330,8)]+[tuple(PO(30,329.9))])); M=max(M.geoms,key=lambda g:g.area) if hasattr(M,'geoms') else M
    globals()['GAL']=M; flat('granite_br',M,FL); flat('ceil_soft',M,FB,True); hq.down(M,FB,2.2,.06)
    # end of the floor over the planting of the rear atrium
    X=[LR(-1,RS)+(LR(1,RS)-LR(-1,RS))*t for t in np.linspace(0,1,19)]; [Q('wall_white',[P3(p,FB),P3(q,FB),P3(q,FL+.02),P3(p,FL+.02)][::-1]) for p,q in zip(X[:-1],X[1:])]; rail(X,FL,1.0,3)
    # white front beside the escalators, as before
    for p,q in (((-39.6,-2.55),(-39.6,2.55)),((-39.6,2.55),(-42.4,2.55)),((-42.4,-2.55),(-39.6,-2.55))): hq.panel('wall_white',p,q,3.98,5.5,.16)
    hq.panel('ceil_soft',(-39.9,-2.6),(-39.9,2.6),FB,3.98,.12); flat('ceil_soft',sbox(-39.95,-2.6,-39.55,2.6),3.98,True)
    for g in (1,-1):
        p,q=np.array([-42.4,6.55*g]),LW(g,4.9,-.02); hq.panel('wall_white',p,q,FB,5.5,.16); Q('glass_clear',[P3(p,5.5),P3(q,5.5),P3(q,6.45),P3(p,6.45)]); limb('steel',P3(p,6.45),P3(q,6.45),.025,.025,6); bx('wall_white',-42.5,-42.3,min(2.6*g,6.6*g),max(2.6*g,6.6*g),FB,5.38)
    for z0,z1 in ((0,FB),(FL,CE)): stone(PO(9.2,-37),LW(-1,5,1.05),z0,z1,5); stone(PO(RM+.2,-30),PO(9.2,-37),z0,z1,1)
    for s in (2.62,3.42,4.22): hq.lift(LW(-1,s,1.0),hq.IN(-1),0,2.3,1.05)
    sign('ลิฟต์ อาคาร 24 ชั้น',(*LW(-1,3.42,.97),2.92),tuple(hq.IN(-1)),3.2,.26,'#4a4036')
    a=-39.42; bx('frame_field',a-.02,a+.03,-3.3,3.3,3.9,7.95); [bx('gold_frame',a+.03,a+.36,*q) for q in ((-3.42,3.42,3.8,4.1),(-3.42,3.42,7.73,8.03),(-3.42,-3.12,4.1,7.73),(3.12,3.42,4.1,7.73))]; [bx('glow_warm',a+.04,a+.14,*q) for q in ((-3.11,3.11,4.11,4.15),(-3.11,3.11,7.68,7.72),(-3.11,-3.07,4.15,7.68),(3.07,3.11,4.15,7.68))]; [hq.panel('wall_white',(a-.1,b),(a-.1,b+.12),5.4,7.9,.1) for b in (-3.2,3.08)]
    def desk(c,d,w):
        """service counter: grey front, stone top, low white desk on the staff side ; d = direction the visitors come from"""
        c=v2(c); n=vd(d); t=np.array([-n[1],n[0]]); q=ang(n); cbox('desk_grey',P3(c,FL),[.12,w,1.02],q); cbox('stone_white',P3(c-n*.12,FL+1.02),[.46,w+.1,.05],q); cbox('stone_white',P3(c-n*.62,FL+.70),[.7,w,.04],q); cbox('steel',P3(c+n*.07,FL),[.02,w,.1],q)
        for s in (-1,1): cbox('desk_grey',P3(c-n*.45+t*s*(w/2-.03),FL),[.95,.06,1.02],q); cbox('black',P3(c-n*.6+t*s*w*.24,FL+.78),[.04,.5,.3],q); put('tchair',*(c-n*1.25+t*s*w*.24),FL,1,q,0)
    desk((-43.35,0),180,3.0); desk(PO(12.6,112),200,3.2)
    for p,s in ((PO(10.6,24),1.1),(PO(14.8,96),1.2),(PO(15.4,146),1.2),(PO(21.2,128),1.25)): hq.plantpot(p,int(s*10)%3,FL,s)
def middle():
    """white disc round the axis with a stepped round opening, lower ceiling of the 24-storey tower behind the picture wall"""
    D=Point(*DRC); flat('wall_white',D.buffer(7.65,48).difference(D.buffer(1.76,32)),CE+.10,True); band('wall_white',7.65,0,360,CE+.10,CE+.5,96,False); flat('wall_white',D.buffer(7.65,48).difference(D.buffer(5.3,32)),CE+.5)
    for r0,r1,z,m in ((1.76,1.62,.10,'col_metal'),(1.62,1.5,.26,'lattice'),(1.5,1.08,.42,'col_metal')): band(m,r0,0,360,CE+z,CE+z+.16,40,True); ring(m,r1,r0,0,359.99,CE+z+.16,True,40)
    band('steel_dark',1.08,0,360,CE+.58,CE+1.0,40,True); flat('navy_glass',D.buffer(1.08,24),CE+1.0,True)
    for i in range(12): q=PO(2.55,30*i+15); cyl('lamp_warm',P3(q,CE+.085),.07,.03,12)
    for d in (225,240,255): q=PO(5.3,d); cyl('lamp_warm',P3(q,CE+.085),.07,.03,12)
    # upper floor of the 24-storey tower behind the picture wall
    back=Polygon([tuple(PO(RM+.24,d)) for d in np.linspace(151,329,40)]+[tuple(PO(16.4,d)) for d in np.linspace(329,151,30)]); flat('granite_br',back,FL); flat('ceil_white',Polygon([tuple(PO(7.6,d)) for d in np.linspace(205,275,20)]+[tuple(PO(17,d)) for d in (285,240,195)]).buffer(.4),CE-.24,True); ring('shade_line',7.6,7.72,205,275,CE-.2,True,24)
    band('stone_grey',16.4,151,329,FL,CE,40,True); r=np.random.default_rng(3)
    for i in range(24): a_=212+56*r.random(); q=PO(8.6+6.6*r.random(),a_); cyl('lamp_warm',P3(q,CE-.27),.06,.025,10)
    for d in (224,256): c=PO(12.8,d); cbox('wood_light',P3(c,FL),[3.0,2.5,3.0],240); cyl('lamp_warm',P3(PO(11.1,d),CE-.27),.08,.03,12)
    cyl('col_metal',P3(PO(11.6,240),FL),.5,CE-.24-FL,36); q=PO(13.2,304); cbox('gold_wall',P3(q,FL),[2.6,.3,2.6],304)
def limo(kind):
    """classic cream limousine, own shape without badge, mascot or plate (x forward). kind 0 round 1960s body, 1 straight 1980s body"""
    A=kind==0; L=3.0 if A else 2.95; W=.98 if A else .945
    def hull(m,S,n=9):      # S: x, half width, bottom, shoulder, crown height, roundness
        R=[]
        for x,w,z0,z1,h,e in S:
            t=np.linspace(0,math.pi,2*n+1); c,s=np.cos(t),np.sin(t); y=w*np.sign(c)*np.abs(c)**e; z=z1+h*np.abs(s)**e; u=min(.12,(z1-z0)*.5); R.append(np.array([[x,w*.93,z0],[x,w,z0+u]]+[[x,a,b] for a,b in zip(y,z)]+[[x,-w,z0+u],[x,-w*.93,z0]]))
        for a,b in zip(R[:-1],R[1:]): Q(m,np.stack([a[:-1],a[1:],b[1:],b[:-1]],1))
        for r_,f in ((R[0],1),(R[-1],-1)): c=r_.mean(0); TR(m,np.stack([np.repeat(c[None],len(r_)-1,0),r_[1:][::1] if f>0 else r_[:-1],r_[:-1] if f>0 else r_[1:]],1))
    if A:
        hull('car_cream',[(-3.0,.62,.42,.60,.10,.55),(-2.86,.80,.36,.70,.16,.6),(-2.4,.90,.34,.80,.20,.6),(-1.7,.95,.34,.88,.18,.55),(-1.0,.97,.34,.90,.14,.5),(.6,.97,.34,.92,.14,.5),(1.2,.90,.34,.94,.15,.5),(1.9,.72,.34,.96,.16,.5),(2.55,.52,.36,.94,.16,.5),(2.72,.44,.40,.92,.13,.5)])
        for s in (-1,1):      # front wings and rear wings
            for (x0,x1,yc,zc,ry,rz) in ((1.75,1.35,.74,.66,.25,.33),(-1.95,.95,.86,.62,.16,.30)): ball('car_cream',(x0,s*yc,zc),1.,(x1,ry,rz),20,10)
            cyl('head',(2.86,s*.74,.76),.115,.05,18,axis=(1,0,0)); cyl('chrome',(2.82,s*.74,.76),.15,.05,18,axis=(1,0,0)); cyl('lamp_amber',(2.92,s*.74,.56),.06,.03,12,axis=(1,0,0)); cbox('tail',(-2.93,s*.70,.62),[.05,.09,.2])
        cab=[(-1.95,.0),(-1.5,.60),(-.6,.70),(.35,.69),(.75,.62),(1.18,.0)]; zc=1.02; w0,w1=.86,.66; ws=[(-1.72,.12),(1.75,.0)]
    else:
        hull('car_cream',[(-2.95,.86,.36,.72,.10,.28),(-2.8,.92,.34,.80,.10,.25),(-1.6,.945,.33,.86,.08,.22),(1.0,.945,.33,.88,.08,.22),(2.6,.92,.34,.80,.08,.25),(2.86,.88,.36,.74,.08,.28)])
        for s in (-1,1): bx('head',2.86,2.9,min(s*.42,s*.86),max(s*.42,s*.86),.56,.76); bx('chrome',2.85,2.88,min(s*.40,s*.88),max(s*.40,s*.88),.54,.78); bx('lamp_amber',2.80,2.89,min(s*.865,s*.90),max(s*.865,s*.90),.56,.76); bx('tail',-2.985,-2.94,min(s*.45,s*.88),max(s*.45,s*.88),.58,.76)
        cab=[(-2.0,.0),(-1.55,.50),(-.7,.55),(.55,.54),(.85,.48),(1.42,.0)]; zc=.94; w0,w1=.86,.70; ws=[(-1.78,0),(1.72,0)]
    P=[np.array(p) for p in cab]; f=lambda h:w0+(w1-w0)*h/max(p[1] for p in cab)
    for s in (-1,1): t=tri2d(Polygon(P)); TR('car_glass',np.stack([t[...,0],np.vectorize(lambda h:s*f(h))(t[...,1]),t[...,1]+zc],-1))
    for i in range(len(P)-1): a,b=P[i],P[i+1]; mm='car_glass' if i in (0,len(P)-2) else 'car_cream'; Q(mm,[[a[0],-f(a[1]),a[1]+zc],[a[0],f(a[1]),a[1]+zc],[b[0],f(b[1]),b[1]+zc],[b[0],-f(b[1]),b[1]+zc]])
    hm=max(p[1] for p in cab); zt=zc+hm; hull('car_cream',[(P[1][0]-.30,f(hm)*.80,zt-.20,zt-.17,.03,.5),(P[1][0]-.05,f(hm)*.97,zt-.13,zt-.08,.05,.45),(P[1][0]+.35,f(hm)+.02,zt-.08,zt-.03,.06,.42),(0,f(hm)+.025,zt-.06,zt-.01,.065,.42),(P[-3][0]-.05,f(hm)+.02,zt-.08,zt-.03,.055,.42),(P[-2][0]-.05,f(hm)*.96,zt-.14,zt-.09,.035,.45),(P[-2][0]+.10,f(hm)*.88,zt-.19,zt-.165,.02,.5)],8)
    for s in (-1,1):      # closed rear quarter behind the last side window, base of the cabin
        g=[(cab[0][0]-.02,.0),(cab[1][0]-.03,cab[1][1]-.04),(cab[1][0]+.30,cab[1][1]+.02),(cab[1][0]+.42,.0)]; t=tri2d(Polygon(g)); V=np.stack([t[...,0],np.vectorize(lambda h:s*(f(h)+.012))(t[...,1]),t[...,1]+zc],-1); TR('car_cream',V if s<0 else V[:,::-1]); beam('car_cream',(cab[0][0]-.1,s*(w0-.02),zc-.02),(cab[-1][0]+.1,s*(w0-.02),zc-.02),.10,.06); beam('car_cream',(cab[0][0]+.06,s*(w0-.02),zc),(cab[1][0]+.02,s*(f(hm)-.05),zt-.14),.09,.10); beam('car_cream',(cab[-1][0]-.04,s*(w0-.03),zc),(cab[-2][0]+.02,s*(f(hm)-.05),zt-.15),.06,.07)
    for s in (-1,1):
        for x,w_ in ((-.42,.055),(.30,.055)): h=.52 if A else .43; Q('car_cream',[[x-w_/2,s*(w0+.006),zc],[x+w_/2,s*(w0+.006),zc],[x+w_/2,s*(f(h)+.006),zc+h],[x-w_/2,s*(f(h)+.006),zc+h]][::s])
        beam('chrome',(-2.3,s*(W+.004),.80 if A else .86),(2.3 if not A else 1.2,s*(W+.004),.88 if A else .87),.012,.03); beam('chrome',(-1.9,s*(w0+.01),zc+.01),(1.2,s*(w0+.01),zc+.01),.012,.025)
        for x in (-1.72,1.78): cyl('rubber',(x,s*(W-.17),.36),.36,.17*s,28,axis=(0,1,0)); cyl('chrome',(x,s*(W+.002),.36),.235,.02*s,24,axis=(0,1,0)); cyl('car_cream',(x,s*(W+.012),.36),.12,.02*s,16,axis=(0,1,0)); cyl('black',(x,s*(W-.06),.40),.43,.03*s,28,axis=(0,1,0))
    x=2.74 if A else 2.87; bx('chrome',x,x+.1,-.25,.25,.50,.98 if A else .84); [bx('steel_dark',x+.1,x+.112,y-.012,y+.012,.53,.95 if A else .81) for y in np.linspace(-.21,.21,11)]      # plain upright grille
    for x_,e in ((2.93 if A else 2.92,1),(-3.05 if A else -3.0,-1)): beam('chrome' if A else 'black',(x_,-.93,.40 if A else .46),(x_,.93,.40 if A else .46),.10,.13 if A else .2); beam('chrome',(x_+.05*e,-.93,.44 if A else .52),(x_+.05*e,.93,.44 if A else .52),.03,.05)
    if A: [ball('chrome',(x_,s*.44,.48),.1,(.7,.6,1.4),12,8) for x_ in (3.02,-3.12) for s in (-1,1)]
def steps(c,h,w,l,m='platform',z=.30):
    """platform with stepped corners round the car: c centre, h heading, w half width, l half length"""
    x,y=vd(h),vd(h+90); s=.19; Pn=[(l,w-3*s),(l-s,w-3*s),(l-s,w-2*s),(l-2*s,w-2*s),(l-2*s,w-s),(l-3*s,w-s),(l-3*s,w)]; O=Pn+[(-a,b) for a,b in Pn[::-1]]+[(-a,-b) for a,b in Pn]+[(a,-b) for a,b in Pn[::-1]]; g=Polygon([tuple(v2(c)+x*a+y*b) for a,b in O]).buffer(0)
    prism(m,g,z-.14,z); flat(m,g,z-.14,True); prism('copper',g.buffer(-.28,join_style=2),.03,z-.14,False); e=list(g.buffer(.13,join_style=2).exterior.coords); [beam('strip',P3(p,.012),P3(q,.012),.022,.012) for p,q in zip(e[:-1],e[1:]) if np.hypot(p[0]-q[0],p[1]-q[1])>.05 and max(np.linalg.norm(np.array(p)-DRC),np.linalg.norm(np.array(q)-DRC))<RM-.70]; return g
def candle(p,z,h):
    cyl('glass_clear',P3(p,z),.055,.30,12,cap=False); cyl('rose',P3(p,z),.03,h,10); cyl('lamp_white',P3(p,z+h),.008,.02,6); ball('flame',P3(p,z+h+.06),.026,(1,1,1.9),8,6)
def show():
    """two cars on lit platforms, rows of candle lamps, the golden pyramid between them, red ropes"""
    H=lambda x,y:DRC+vd(60)*x+vd(150)*y
    for kind,(x,y),h in ((0,(-2.75,-2.12),-19.),(1,(-2.62,2.72),21.)):
        c=H(x,y); hd=60+h; steps(c,hd,1.36,3.42); k_=pr.grab(lambda:limo(kind)); t=math.radians(hd); q,s=math.cos(t),math.sin(t)
        for (z_,m),(A,U) in k_.items():
            d=k.M.setdefault((k.Z[0],m),([],[]))
            for P,u in zip(A,U): d[0].append(np.stack([c[0]+q*P[...,0]-s*P[...,1],c[1]+s*P[...,0]+q*P[...,1],P[...,2]+.30],-1)); d[1].append(u)
        e=vd(hd); o=vd(hd+90); r=np.random.default_rng(kind)
        for sd,w_ in ((-1,1.0) if kind==0 else (1,1.0),(1,.62) if kind==0 else (-1,.62)):      # copper steps with candle lamps on both sides
            a=c+o*sd*(1.52+w_/2); L=2.6 if w_>.8 else 1.9; g=Polygon([tuple(a+e*x_+o*y_) for x_,y_ in ((-L,-w_/2),(L-.4,-w_/2),(L-.4,-w_/4),(L,-w_/4),(L,w_/4),(L-.4,w_/4),(L-.4,w_/2),(-L,w_/2))]); 
            if any(Point(*PO(RCOL,d)).buffer(.8).intersects(g) for d in (180,300)): g=g.difference(unary_union([Point(*PO(RCOL,d)).buffer(.85) for d in (180,300)]))
            g=g.intersection(Point(*DRC).buffer(RM-.6)); prism('copper',g,.02,.17)
            for i in range(26 if w_>.8 else 16):
                p=a+e*(-L+.2+(2*L-.5)*((i*.618)%1))+o*(w_-.24)*((i*.382+.1)%1-.5)
                if g.buffer(-.07).contains(Point(*p)): candle(p,.17,.05+.13*r.random())
        for i in range(3):      # mirror blades with white lit tops
            p=c+o*(-1 if kind==0 else 1)*2.75+e*(-1.3+1.15*i)
            if np.linalg.norm(p-DRC)<RM-.75 and min(np.linalg.norm(p-PO(RCOL,d)) for d in (180,300))>1.: cbox('mirror',P3(p,.02),[.07,.42,1.0],hd+90+(35 if kind else -35)); cbox('strip',P3(p,1.02),[.07,.42,.05],hd+90+(35 if kind else -35))
    c=H(-.22,-.03); oc=Polygon([tuple(c+.93*vd(22.5+45*i)) for i in range(8)]); prism('black_gloss',oc,.0,.12); prism('black_gloss',Polygon([tuple(c+.86*vd(22.5+45*i)) for i in range(8)]),.12,.93); cyl('gold_leaf',P3(c,.93),.80,.05,40)
    z=.98; n=9
    for i in range(n):      # tiers of small golden bowls
        r_=.70-.070*i; m=max(1,round(2*math.pi*r_/.158)) if i<n-1 else 1; cyl('gold_leaf',P3(c,z),max(r_-.03,.02),.135,24,max(r_-.09,.01))
        for j in range(m): t=2*math.pi*(j+.5*(i%2))/m; q=c+(r_ if m>1 else 0)*np.array([math.cos(t),math.sin(t)]); ball('gold_leaf',P3(q,z+.066),.071,(1,1,.95),10,7); cyl('gold_leaf',P3(q,z+.118),.045,.02,10)
        z+=.137
    ball('gold_leaf',P3(c,z+.05),.05,(1,1,1.5),10,8); limb('gold_leaf',P3(c,z+.1),P3(c,z+.2),.018,.004,8)
    for x,y,h in ((.95,-1.55,-8.),(.92,1.28,10.)):      # two reading stands with lit edges
        p=H(x,y); d=60+h; cbox('platform',P3(p,.0),[.5,.62,.09],d); cbox('strip',P3(p,.0),[.56,.68,.02],d); cbox('glass_frost',P3(p,.09),[.05,.34,1.0],d); [cbox('strip',P3(p+vd(d+90)*s*.175,.09),[.05,.015,1.18],d) for s in (-1,1)]; cbox('paper',P3(p+vd(d)*.04,1.0),[.03,.34,.26],d)
    R=[(.72,-4.31),(1.36,-3.14),(1.63,-1.76),(1.32,-.54),(1.74,1.06),(2.11,2.31),(1.87,3.61),(1.23,4.76),(.41,5.6)]; R=[H(x+.25,y) for x,y in R]
    for p in R: cyl('wood_dark',P3(p,0),.15,.05,18,.12); cyl('wood_dark',P3(p,.05),.042,.82,12); ball('gold',P3(p,.93),.055,(1,1,1.2),10,8); limb('gold',P3(p,.97),P3(p,1.04),.02,.004,8)
    for p,q in zip(R[:-1],R[1:]):
        L=np.linalg.norm(q-p); X=[P3(p+(q-p)*t,.80-.62*(1-(2*t-1)**2)*min(1.,L/1.9)*.52) for t in np.linspace(0,1,9)]; [limb('rope_red',a,b,.021,.021,7) for a,b in zip(X[:-1],X[1:])]
def rear():
    """atrium between the two towers behind the hall: the same lattice walls and glass roof as in front, planting at the foot of the glass"""
    turned(lambda:[hq.lattice(g) for g in (1,-1)]); turned(hq.roof)
    for g in (1,-1):
        a,b=LR(g,5,1.05),LR(g,SF-.1,1.05); P=[P3(a,0),P3(b,0),P3(b,CE),P3(a,CE)]; L=np.linalg.norm(b-a); U=[[0,0],[L,0],[L,CE],[0,CE]]; Q('stone_grey',P if g<0 else P[::-1],U if g<0 else U[::-1]); flat('soffit_navy',Polygon([tuple(p) for p in (LR(g,5,.4),LR(g,SF-.1,.4),LR(g,SF-.1,1.05),LR(g,5,1.05))]).buffer(0),CE+.02,True)
        for s in range(5,18): p=LR(g,s+.5,.78); cyl('lamp_warm',P3(p,CE-.02),.075,.06,12)
    a,b=LR(-1,SF),LR(1,SF); Q('stone_grey',[P3(a,0),P3(b,0),P3(b,4.2),P3(a,4.2)][::-1])
    e_=PO(RM+.24,150); stone(e_,LR(1,5,0),0.,FB,3); Q('stone_grey',[P3(LR(1,5,0),0),P3(LR(1,5,1.05),0),P3(LR(1,5,1.05),FB),P3(LR(1,5,0),FB)]); Q('stone_grey',[P3(LR(1,5,1.05),0),P3(LR(1,5,0),0),P3(LR(1,5,0),FB),P3(LR(1,5,1.05),FB)])      # behind the picture wall the tower is closed
    g=Polygon([tuple(p) for p in (LR(-1,RS+.7,-.6),LR(-1,SF-.4,-.6),LR(1,SF-.4,-.6),LR(1,RS+.7,-.6))]).buffer(0); prism('granite_dark',g.difference(g.buffer(-.25)),0,.5); flat('soil',g.buffer(-.25),.42); r=np.random.default_rng(6); x0,y0,x1,y1=g.bounds; n=0
    while n<46:
        q=np.array([x0+(x1-x0)*r.random(),y0+(y1-y0)*r.random()])
        if g.buffer(-.9).contains(Point(*q)): (put('ficus',*q,.42,.75+.35*r.random(),360*r.random(),n%5) if n%4==0 else ball('leaf_e',P3(q,.8),.55+.3*r.random(),(1.2,1.2,.8),12,8,j=.4,seed=n)); n+=1
    put('ficus',*PO(12.4,101),.35,.78,20,2); cyl('pot',P3(PO(12.4,101),0),1.1,.42,30,1.2); c=PO(13.2,131); cyl('col_metal',P3(c,0),.36,FB,28); hq.plantpot(PO(17.,140),1,0,1.2)
def light():
    for d in range(0,360,45): glim((*PO(4.6,d+22),8.6),150,.8)
    glim((*PO(0,0),8.5),260,1.2)
    for d in range(-20,150,24): glim((*PO(9.4,d),3.3),36,.7); glim((*PO(10.2,d),8.5),90,.9)
    for d in range(162,330,21): p=PO(5.7,d); glim((*p,8.4),60,.5)
    for s in (2,4): glim((*LW(-1,s,.6),3.3),30,.6)
    for g in (1,-1):
        for s in (7,10): glim((*LR(g,s,-3.),8.),160,1.2,(1,.92,.82))
    for a in (-19,-25,-31,-37): [glim((a,b,8.6),110,1.4,(1,.93,.84)) for b in (-4.5,4.5)]
def build6():
    light();     picture(); gallery(); middle(); wedge(); corner(60); corner(180,False); corner(300,False); [column(d) for d in (60,180,300)]; show(); rear()
