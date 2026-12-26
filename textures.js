/* Surfaces. Every texture in the room is made here, in code: no photos, nothing downloaded.
   A recipe is a small GLSL function. p runs 0..1 over one repeat, x is the same point in metres. It sets
     a  colour (linear)      h  height in metres      r  roughness 0..1
     k  soak: 0 sealed .. 1 thirsty, how much rain darkens it. For metals k means "how much bare metal".
   Colours c0..c5 are given as normal #hex; numbers k_name can be changed for each material in materials.js. */

const NOISE = /* glsl */`
precision highp int;
#define TAU 6.2831853
uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 H(vec2 c, vec2 f, int s){ return vec3(pcg(uvec3(uvec2(mod(c,f)), uint(s))))/4294967295.; }
float G(vec2 i, vec2 u, vec2 f, int s){ return dot(normalize(H(i,f,s).xy*2.-1.+1e-4), u); }
float N(vec2 p, vec2 f, int s){ p*=f; vec2 i=floor(p), u=p-i, w=u*u*u*(u*(u*6.-15.)+10.);
  return 1.5*mix(mix(G(i,u,f,s),G(i+vec2(1,0),u-vec2(1,0),f,s),w.x),mix(G(i+vec2(0,1),u-vec2(0,1),f,s),G(i+1.,u-1.,f,s),w.x),w.y); }
float F(vec2 p, vec2 f, int o, int s){ float t=0.,b=.55; for(int i=0;i<o;i++){ t+=b*N(p,f,s+i*17); f*=2.; b*=.5; } return t; }
float R(vec2 p, vec2 f, int o, int s){ float t=0.,b=.55; for(int i=0;i<o;i++){ t+=b*(1.-2.*abs(N(p,f,s+i*17))); f*=2.; b*=.5; } return t; }
struct V { float d, e; vec3 r; vec2 o; };                       // cells: distance to centre, to edge, random numbers, way to the centre
V vor(vec2 p, vec2 f, float j, int s){ p*=f; vec2 n=floor(p), u=p-n, mr, mg; float md=9.; vec3 rr;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec3 h=H(n+g,f,s); vec2 r=g+.5+(h.xy-.5)*j-u; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; rr=h; } }
  float e=9.; for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 g=mg+vec2(x,y); vec2 r=g+.5+(H(n+g,f,s).xy-.5)*j-u; if(dot(mr-r,mr-r)>1e-5) e=min(e,dot(.5*(mr+r),normalize(r-mr))); }
  return V(sqrt(md),e,vec3(rr.z,fract(rr.x*7.31+rr.z*3.7),fract(rr.y*9.17+rr.z*5.1)),mr); }
V cel(vec2 p, vec2 f, int s){ p*=f; vec2 n=floor(p), u=p-n, mr; float md=9.; vec3 rr; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec3 h=H(n+g,f,s); vec2 r=g+h.xy-u; float d=dot(r,r); if(d<md){ md=d; mr=r; rr=h; } }
  return V(sqrt(md),0.,vec3(rr.z,fract(rr.x*7.31+rr.z*3.7),fract(rr.y*9.17+rr.z*5.1)),mr); }
float strand(vec2 p, float f, float len, float wid, float dens, float lean, int s, out vec3 q){   // straw, hair, scratches: cover 0..1 of the top one
  vec2 F2=vec2(f); p*=f; vec2 n=floor(p); float b=0.; q=vec3(0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=n+vec2(x,y); vec3 h=H(g,F2,s), z=H(g,F2,s+91); if(h.z>dens) continue;   // len must stay under 1 cell
    float A=(z.x-.5)*TAU*.5*lean, L=len*(.35+.65*z.y); vec2 d=vec2(cos(A),sin(A)), r=p-g-h.xy; float t=clamp(dot(r,d),-L,L); r-=d*t; r+=vec2(-d.y,d.x)*(z.z-.5)*.5*t*t/L;
    float v=length(r)/(wid*(.5+.5*z.z)), c=1.-smoothstep(.55,1.,v); if(c>b){ b=c; q=vec3(z.z,z.y,v); } }
  return b; }
float chip(vec2 p, float f, float fill, int s, out vec3 q){      // broken stone chips: >0 inside, with its random numbers
  vec2 F2=vec2(f); p*=f; vec2 n=floor(p); float b=-9.; q=vec3(0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=n+vec2(x,y); vec3 h=H(g,F2,s), z=H(g,F2,s+77); if(h.z>fill) continue;
    vec2 r=p-g-.5-(h.xy-.5)*.5; float R0=.24+.26*z.x, m=9.; for(int i=0;i<6;i++){ float A=(float(i)+z.y+.55*fract(z.z*float(i+1)*7.7))*TAU/6.; m=min(m,R0*(.62+.38*fract(z.x*float(i+2)*13.3))-dot(r,vec2(cos(A),sin(A)))); }
    if(m>b){ b=m; q=vec3(z.y,z.z,h.z/fill); } }
  return b/f; }
float bump(float d, float r0, float r1){ return 1.-smoothstep(r0,r1,d); }
`;

const SURF = {
  // fired clay: folds from the mould, pits, sand, dark specks, optional salt bloom
  brick: { tile: .5, c: ['#a9664a', '#87493a', '#c68c6c', '#3b2b26', '#dccfbf'], k: { fold: .5, pit: .5, salt: 0, sand: 1, gloss: 0 }, gl: `
    vec2 o=p+.012*vec2(N(p,vec2(17),61),N(p,vec2(17),62)); float A=F(p,vec2(2,3),4,1), B=F(p,vec2(11),5,7), C=F(o,vec2(3,9),5,41), s1=N(p,vec2(430),3), s2=N(p,vec2(190),5), s3=N(p,vec2(80),6);
    a=mix(c0,c1,smoothstep(-.15,.55,A+B*.55)); a=mix(a,c2,.8*smoothstep(.0,.6,C*.9-A*.4)); a*=1.+.15*s1+.14*s2+.10*s3+.10*B;
    float f=smoothstep(.30,.85,R(o,vec2(4,15),4,21)); h=B*.0005+A*.0006+s3*.00022+k_sand*(s1*.00011+s2*.00016)-k_fold*f*.0016; a*=1.-k_fold*f*.34;
    V v=cel(p+.0035*vec2(N(p,vec2(110),63),N(p,vec2(110),64)),vec2(52),31), z=cel(p+.002*vec2(N(p,vec2(150),65),N(p,vec2(150),66)),vec2(120),32); float q=max(bump(v.d,.02,.06+.36*pow(v.r.x,5.))*step(.6,v.r.y),bump(z.d,.05,.10+.30*pow(z.r.x,4.))*step(.62,z.r.y)*.8)*min(1.,k_pit*1.5); h-=q*.0010; a*=1.-.42*q;
    V g=cel(p,vec2(140),33); float sp=bump(g.d,.08,.10+.30*g.r.z*g.r.z)*step(.90,g.r.x); a=mix(a,g.r.y>.62?c4:c3,sp*.55);
    float S=k_salt*smoothstep(.05,.6,F(p,vec2(3),5,51)+.15)*(.55+.45*s2); a=mix(a,c4,clamp(S,0.,.8));
    r=mix(.92-.05*s2,.34+.30*smoothstep(-.3,.5,A+.4*B)+.5*q,k_gloss); k=.85-.6*k_gloss;` },
  // sand and lime or cement
  mortar: { tile: .4, c: ['#b9afa0', '#8d8478', '#e4dccd'], k: { grain: 1, dirt: .3 }, gl: `
    float s1=N(p,vec2(330),3), s2=N(p,vec2(150),4), B=F(p,vec2(6),5,9); V v=cel(p,vec2(170),12);
    a=mix(c0,c1,smoothstep(-.2,.6,B)*(.35+k_dirt)); a=mix(a,v.r.x>.6?c2:c1,.45*bump(v.d,.25,.55)*step(.55,v.r.y)); a*=1.+.16*s1+.1*s2;
    h=k_grain*(s1*.00016+s2*.00022+bump(v.d,.1,.6)*.0003)+B*.0009; r=.95; k=.9;` },
  // clay and chopped straw, wiped by hand. crack 0..1, straw 0..1, layer = bands of rammed or coursed earth
  mud: { tile: .9, c: ['#b08a63', '#8f6b4a', '#c9a77f', '#e6cf9c', '#6b4f38'], k: { straw: .7, crack: .5, hand: 1, layer: 0 }, gl: `
    vec3 q,z,y; float A=F(p,vec2(2),4,1), B=F(p,vec2(9),5,3), s1=N(p,vec2(620),5), s2=N(p,vec2(260),6), s3=N(p,vec2(110),7);
    vec2 o=p+.03*vec2(N(p,vec2(3),71),N(p,vec2(3),72)); float arc=N(o,vec2(5,26),8)*.6+N(o,vec2(9,60),9)*.4;
    float L=k_layer*(.5+.5*sin(p.y*TAU*8.+1.4*N(p,vec2(6),15)));
    a=mix(c0,c1,smoothstep(-.3,.6,A+.5*B)); a=mix(a,c2,.7*smoothstep(-.1,.7,B-.4*A)); a=mix(a,c4,L*.35); a*=1.+.12*s1+.12*s2+.08*s3+.06*arc*k_hand;
    h=A*.0022*k_hand+B*.0013+arc*.0007*k_hand+s1*.00014+s2*.00026+s3*.0003-L*.0012;
    float t=strand(p,33.,.98,.037,k_straw,1.,41,q), u=strand(p,64.,.98,.048,k_straw*.95,1.,45,z), w=strand(p,130.,.95,.075,k_straw*.9,1.,48,y), hid=smoothstep(-.45,.35,N(p,vec2(23),47)+.3*s3);
    a=mix(a,mix(c3,c4,.8*step(.8,q.x))*(.85+.3*q.y),t*hid); h+=t*hid*.0007; a=mix(a,mix(c3,c4,.8*step(.72,z.x))*(.82+.35*z.y),u*(1.-t)*(1.-hid*.35)); h+=u*.0003; a=mix(a,mix(c3,c4,step(.6,y.x))*(.85+.3*y.y),w*(1.-t)*(1.-u)*.75);
    V v=vor(p+.022*vec2(F(p,vec2(12),3,61),F(p,vec2(12),3,62)),vec2(6),1.,63), v2=vor(p+.012*vec2(F(p,vec2(22),3,66),F(p,vec2(22),3,67)),vec2(15),1.,68); float m1=smoothstep(.62-.45*k_crack,.92-.45*k_crack,.5+F(p,vec2(5),3,65)), m2=smoothstep(.70-.45*k_crack,.95-.45*k_crack,.5+F(p,vec2(7),3,69));
    float c=step(.001,k_crack)*max(bump(v.e,.001,.004+.009*m1)*m1,.7*bump(v2.e,.002,.006+.012*m2)*m2); h-=c*.0016; a*=1.-.38*c; r=.97; k=1.;` },  // marble chips in cement, ground flat and polished
  terrazzo: { tile: .6, c: ['#d9d5ca', '#f3efe6', '#4a4641', '#a34f3c', '#c9a261', '#7d8c84'], k: { big: 1, polish: 1, dark: .3 }, gl: `
    vec3 q; float m=0.; vec3 col=c0*(1.+.05*F(p,vec2(5),4,2)+.06*N(p,vec2(500),3)); float inside=0.;
    for(int i=0;i<4;i++){ float f=float(i==0?26:i==1?44:i==2?82:150)/k_big; f=floor(f); float d=chip(p,f,i==0?.8:.9,11+i*5,q), g=.0009+.0003*float(3-i);
      if(inside<.5 && d*uT>.0001){ float t=q.x; vec3 cc=t<.42?c1:t<.42+k_dark*.5?c2:t<.74?c3:t<.88?c4:c5; float vein=R(p+q.xy,vec2(60),3,31+i); cc*=(.86+.28*q.y)*(1.-.10*N(p+q.yx,vec2(90),37))+.10*max(vein-.3,0.); col=mix(col,cc,smoothstep(0.,.00025,d*uT)); inside=smoothstep(0.,.0002,d*uT); }
      else if(inside<.5 && d*uT>-g) { inside=.6; } }
    float chipIn=step(.9,inside); V v=cel(p,vec2(150),71); float pin=bump(v.d,.05,.16)*step(.93,v.r.x)*(1.-chipIn);
    a=col*(1.-.4*pin); h=-pin*.0003+.00002*N(p,vec2(40),5)-(1.-chipIn)*.00002; r=mix(.55,mix(.30,.13,chipIn),k_polish)+.05*F(p,vec2(6),3,81); k=.12;` },
  // white slip, painted cobalt and turquoise, one thick glaze over all. The drawing comes from PATTERN below
  glaze: { tile: .2, c: ['#f1f1ea', '#1b3fa0', '#17a5ae', '#a65a3e', '#0a1c58', '#c9a24a'], k: { craze: .5, wear: .2, relief: 1, matt: 0, own: 0 }, gl: `
    vec2 w=p+.0022*vec2(N(p,vec2(9),1),N(p,vec2(9),2))+.0009*vec2(N(p,vec2(40),3),N(p,vec2(40),4)); vec4 t=texture2D(uPat,w), e=texture2D(uPat,w+vec2(.004,0.)), b=texture2D(uPat,w-vec2(.004,0.));
    float pool=F(p,vec2(7),4,5)*(1.-.8*k_matt), brush=N(p,vec2(18,70),6)*(1.-.9*k_matt);
    a=c0*(1.+.05*pool-.03*N(p,vec2(55),7)); vec3 blue=mix(c1,c4,smoothstep(-.3,.6,pool+.5*brush)); vec3 tq=c2*(1.+.22*pool+.16*brush);
    a=mix(a,tq,t.g*(.93+.07*brush)); a=mix(a,blue,t.b*(.94+.06*brush)); a=mix(a,c5,t.r); a=mix(a,blue*.55,.35*(abs(e.b-b.b)+abs(e.g-b.g)));
    vec3 body=c3; float rel=k_relief; if(k_own>.5){ a=pow(t.rgb,vec3(2.2))*(1.+.07*pool+(.05+.10*(1.-k_matt))*brush-.03*N(p,vec2(55),7)); body=mix(vec3(.40,.16,.08),c0*.62,k_matt); rel=0.; }
    V v=vor(p,vec2(17),1.,21), u=vor(p+.3,vec2(29),1.,22); float cz=k_craze*max(bump(v.e,.004,.014),.6*bump(u.e,.004,.012)); a*=1.-.28*cz;
    V g=cel(p,vec2(60),25); float ph=bump(g.d,.04,.12)*step(.9,g.r.x); a=mix(a,body*.7,ph*(1.-k_matt));
    float ch=k_wear*smoothstep(.60,.66,F(p,vec2(9),5,27)+.10*N(p,vec2(70),29)); a=mix(a,body*(1.+.2*N(p,vec2(120),28)),ch*(1.-.55*k_matt));
    h=rel*(max(t.b,t.g)*.00035)+pool*.00022-cz*.00004-ph*.0003-ch*.0009; r=mix(mix(.10,.58,k_matt)+.03*pool+.12*cz,.92,max(ch,ph)); k=mix(.03,.8,max(ch,k_matt*.5));` },
  // sawn, planed or split wood. The grain runs along y. grey = silver weathering, paint = opaque coat (c4), knot 0..1
  wood: { tile: .8, c: ['#b07a4f', '#7c4a2c', '#d2a273', '#8d8a84', '#7a1f16'], k: { ring: 1, wave: 1, fibre: 1, grey: 0, paint: 0, knot: .3, saw: 0, gloss: 0, matt: 0 }, gl: `
    float pw=0., bend=k_wave*(.035*N(p,vec2(3,2),1)+.012*N(p,vec2(8,4),2)); vec2 o=vec2(p.x+bend,p.y); float kn=0.;
    V v=cel(p*vec2(1.,1.)+vec2(.02*N(p,vec2(4),3),0.),vec2(4,3),5); vec2 kd=v.o*vec2(1.9,.75); float kr=length(kd), has=step(1.-k_knot*.45,v.r.x); kn=has*bump(kr,.035,.10); o.x+=has*.030*exp(-kr*kr*22.)*sign(v.o.x);
    float ringP=o.x*(20.*k_ring)+1.3*N(o,vec2(3,1),7)+k_ring*(1.5*N(vec2(o.x,.5),vec2(9,1),61)+.7*N(vec2(o.x,.5),vec2(31,1),62)); float R1=fract(ringP), late=smoothstep(.30,.95,R1)*(1.-smoothstep(.93,1.,R1))*(.25+.75*H(vec2(floor(ringP),3.),vec2(4096.),63).x);
    float fib=N(o,vec2(260,9),11)*.6+N(o,vec2(520,20),12)*.4, por=smoothstep(.35,.75,N(o,vec2(360,11),13)), tone=F(p,vec2(3,1),3,15);
    a=mix(c0,c1,late*.62); a=mix(a,c2,.5*smoothstep(-.1,.6,tone)); a*=1.+.16*fib*k_fibre+.10*tone; a*=1.-.30*por*k_fibre;
    a=mix(a,c1*.42*(1.+.3*sin(kr*170.)),kn); h=(fib*.00012-por*.00020)*k_fibre-late*-.00006;
    float g=k_grey*smoothstep(-.55,.35,F(p,vec2(4,2),4,17)+k_grey-.5); vec3 gy=c3*(1.+.28*fib-.35*por-.16*late); a=mix(a,gy,g*.92); h+=g*(late*.00035-por*.00045+fib*.0002);
    float ck=smoothstep(.62,.8,N(o,vec2(55,3),19))*g; h-=ck*.0011; a*=1.-.5*ck;
    float sw=N(p,vec2(6,170),21)*.5+N(p,vec2(14,90),22)*.5; h+=k_saw*sw*.00022; a*=1.+.08*k_saw*sw;
    if(k_paint>0.){ float w=k_paint*(1.-.55*smoothstep(.45,.62,F(p,vec2(9,3),5,23)+(1.-k_paint)*.8)); vec3 pt=c4*(1.+.10*tone+.10*fib-.10*late); a=mix(a,pt,w); pw=w; }
    r=mix(mix(.80,.26,k_gloss)+.06*fib+.08*g,mix(.44,.97,k_matt)+.05*fib,pw); k=mix(.55*(1.-.8*k_gloss),mix(.12,.5,k_matt),pw);` },
  // cut end of a timber: rings, rays and drying cracks
  endgrain: { tile: .3, c: ['#a9764b', '#6f4327', '#8d8a84'], k: { grey: .2 }, gl: `
    vec2 q=(p-.5)*uT-vec2(.05,-.16); float l=length(q)+.002*N(p,vec2(7),1), t=atan(q.y,q.x), R1=fract(l*260.), late=smoothstep(.4,.95,R1)*(1.-smoothstep(.95,1.,R1)), ray=N(vec2(t*4.,l*6.),vec2(400,6),3);
    a=mix(c0,c1,late*.6)*(1.+.12*ray+.1*N(p,vec2(300),4)); float ck=smoothstep(.72,.8,N(vec2(t*3.,l*1.5),vec2(64,4),7)); a*=1.-.7*ck; a=mix(a,c2*(1.-.3*late),k_grey); h=-late*.0001+.0001*N(p,vec2(300),4)-ck*.002; r=.92; k=.95;` },
  // roof tile and flower-pot clay, with lichen (moss) and soot
  clay: { tile: .5, c: ['#b9694a', '#d59a72', '#8d4630', '#b9b48f', '#3f3a35'], k: { moss: .5, soot: .4, sand: 1 }, gl: `
    float A=F(p,vec2(2),4,1), B=F(p,vec2(12),4,3), s1=N(p,vec2(430),5), s2=N(p,vec2(170),6), dr=N(p,vec2(60,3),8);
    a=mix(c0,c1,smoothstep(-.1,.6,A+.4*B)); a=mix(a,c2,.6*smoothstep(.05,.6,B-.5*A)); a*=1.+.10*s1+.08*s2+.05*dr; h=B*.00035+s1*.00008*k_sand+s2*.00010*k_sand+dr*.00012;
    a=mix(a,c4,k_soot*.75*smoothstep(-.05,.6,F(p,vec2(3,2),5,11)+.18*s2));
    V v=cel(p+.006*vec2(F(p,vec2(40),3,12),F(p,vec2(40),3,13)),vec2(19),15); float rad=.06+.60*pow(v.r.x,3.), L=step(1.-k_moss*.6,v.r.y)*bump(v.d+.10*s2,rad*.55,rad+.05)*(.55+.45*v.r.z); vec3 lc=mix(c3,v.r.z>.55?vec3(.55,.36,.06):vec3(.42,.43,.38),.6); a=mix(a,lc*(.8+.35*s2+.25*smoothstep(rad*.4,rad,v.d)),L*.85); h+=L*(.0003+.0002*s2);
    r=.88+.06*L; k=.8;` },
  // lime, cement or gypsum plaster. trowel = sweep marks, sand = grit, crack, stain
  plaster: { tile: 1, c: ['#ece7dc', '#cfc7b8', '#a79c8b'], k: { trowel: .6, sand: .5, crack: .1, stain: .3, gloss: 0, brush: 0 }, gl: `
    float A=F(p,vec2(2),4,1), B=F(p,vec2(10),5,3), s1=N(p,vec2(720),5), s2=N(p,vec2(330),6); vec2 o=p+.05*vec2(N(p,vec2(3),7),N(p,vec2(3),8)); float t=N(o,vec2(4,30),9)*.6+N(o+.3,vec2(21,5),10)*.4, br=N(o,vec2(7,210),12)*.6+N(o+.4,vec2(160,9),13)*.4;
    a=mix(c0,c1,smoothstep(-.1,.8,A+.4*B)*(.25+k_stain)); a=mix(a,c2,k_stain*.5*smoothstep(.15,.7,F(p,vec2(5,2),5,15))); a*=1.+.035*t*k_trowel+.05*s1*k_sand+.03*br*k_brush;
    h=A*.0009*k_trowel+B*.0005*k_trowel+t*.00035*k_trowel+k_sand*(s1*.00014+s2*.00018)+br*.00012*k_brush;
    V v=vor(p+.02*vec2(N(p,vec2(12),21),N(p,vec2(12),22)),vec2(5),1.,23); float c=bump(v.e,.0008,.0045)*smoothstep(.75-k_crack,1.-k_crack*.8,.5+N(p,vec2(3),24))*step(.001,k_crack); h-=c*.0007; a*=1.-.5*c;
    r=mix(.93,.16,k_gloss)+.05*t*k_gloss; k=.75*(1.-.85*k_gloss);` },
  // grey concrete: bug holes, board or ply marks, optional exposed grit
  concrete: { tile: 1, c: ['#a8a49c', '#8b877f', '#c4c0b6', '#6e6a63'], k: { hole: .6, board: 0, grit: 0, stain: .4, foam: 0 }, gl: `
    float A=F(p,vec2(2),5,1), B=F(p,vec2(13),5,3), s1=N(p,vec2(700),5), s2=N(p,vec2(240),6), s3=N(p,vec2(90),7);
    a=mix(c0,c1,smoothstep(-.2,.6,A+.3*B)); a=mix(a,c2,.6*smoothstep(-.05,.6,B-.3*A)); a*=1.+.07*s1+.07*s2+.05*s3; h=A*.0008+B*.0004+s1*.00007+s2*.0001+s3*.0001;
    float n=8., id=floor(p.x*n), e=abs(fract(p.x*n)-.5)*2., g=N(vec2(p.x*1.+id*.37,p.y),vec2(210,5),8); if(k_board>0.){ float s=H(vec2(id,0.),vec2(n),9).x; a*=1.+k_board*(.13*(s-.5)+.08*g); h+=k_board*(g*.00035+(s-.5)*.0016-.0018*smoothstep(.965,.995,e)); a*=1.-.35*k_board*smoothstep(.97,1.,e); }
    vec2 o=p+.0016*vec2(N(p,vec2(130),13),N(p,vec2(130),14)); V v=cel(o,vec2(70),11), w=cel(o,vec2(190),12); float q=max(bump(v.d,.03,.06+.34*pow(v.r.x,6.))*step(1.-k_hole*.45,v.r.y),.8*bump(w.d,.05,.08+.26*pow(w.r.x,3.))*step(1.-k_hole*.4,w.r.y)); h-=q*.0013; a*=1.-.30*q;
    vec3 z; float c=chip(p+.007*vec2(N(p,vec2(23),91),N(p,vec2(23),92)),90.,.95,31,z); if(k_grit>0.){ float i=smoothstep(0.,.0006,c); a=mix(a,mix(c3,c2,z.x)*(.8+.4*z.y),i*k_grit*.8); h+=i*k_grit*.0016*(.6+.4*z.x); }
    if(k_foam>0.){ V f=cel(p,vec2(190),41), g2=cel(p+.37,vec2(330),42); float b=max(bump(f.d,.10,.18+.30*f.r.x),.8*bump(g2.d,.1,.42)); h-=b*.0011*k_foam; a*=1.-.20*b*k_foam; }
    a=mix(a,a*.72,k_stain*smoothstep(.1,.7,F(p,vec2(7,1),5,15))); r=.88; k=.7;` },
  // cut or natural stone. bed = layers along y, vein, crystal (granite), cleave (slate)
  stone: { tile: .8, c: ['#b9a184', '#94795a', '#d6c4a8', '#8a5a3c', '#5b554c'], k: { bed: .5, vein: 0, crystal: 0, cleave: 0, rough: 1, iron: .3, gloss: 0, lichen: 0 }, gl: `
    vec2 o=p+.04*vec2(N(p,vec2(3),1),N(p,vec2(3),2)); float A=F(p,vec2(2),5,3), B=F(p,vec2(14),4,5), s1=N(p,vec2(560),7), s2=N(p,vec2(230),8), bd=F(o,vec2(2,26),4,9);
    a=mix(c0,c1,smoothstep(-.2,.6,A+B*.4)); a=mix(a,c2,.6*smoothstep(-.05,.6,B-A*.4)); a=mix(a,mix(c1,c2,step(0.,bd)),k_bed*min(1.,abs(bd)*1.3)); a*=1.+.10*s1+.07*s2;
    a=mix(a,c3,k_iron*.8*smoothstep(.1,.65,F(o,vec2(3,5),5,11)+.1*s2)); h=k_rough*(A*.0035+B*.0016+s1*.00012+s2*.0002)+k_bed*bd*.0012*k_rough;
    if(k_vein>0.){ vec2 w=p+.16*vec2(F(p,vec2(3),5,21),F(p,vec2(3),5,22)); float v1=1.-abs(N(w,vec2(3,2),23))*2., v2=1.-abs(N(w+.4,vec2(6,5),24))*2.; float vv=pow(max(v1,0.),9.)*.8+pow(max(v2,0.),16.)*.55; a=mix(a,c4,k_vein*vv*(.55+.45*N(p,vec2(7),25))); }
    if(k_crystal>0.){ V v=cel(p,vec2(150),31), w=cel(p+.21,vec2(260),32); vec3 cc=v.r.x<.42?c0:v.r.x<.68?c2:v.r.x<.86?c1:c4; cc=mix(cc,c4,step(.86,w.r.x)); a=mix(a,cc*(.9+.2*v.r.y),k_crystal); h+=k_crystal*(v.r.y-.5)*.00016*k_rough; }
    if(k_cleave>0.){ float t=0., lv=F(o,vec2(2,3),5,41)*4.; t=floor(lv)+smoothstep(.0,.12,fract(lv)); h+=k_cleave*(t*.00055+N(p,vec2(3,40),43)*.0002); a*=1.+k_cleave*.10*(fract(lv*.5)-.5); }
    if(k_lichen>0.){ V l=cel(p+.006*vec2(F(p,vec2(40),3,52),F(p,vec2(40),3,53)),vec2(15),55); float rd=.05+.6*pow(l.r.x,2.5), L=step(1.-k_lichen*.75,l.r.y)*bump(l.d+.10*s2,rd*.55,rd+.05)*(.5+.5*l.r.z); vec3 lc=l.r.z>.74?vec3(.50,.33,.08):l.r.z>.38?vec3(.46,.48,.40):vec3(.25,.28,.18); a=mix(a,lc*(.85+.35*s2),L*.8); h+=L*(.0003+.0002*s2); }
    r=mix(.9,.12,k_gloss)+.04*B; k=.6*(1.-.9*k_gloss);` },
  // ground around the plinth: beaten earth and small gravel
  earth: { tile: 2.4, c: ['#a99679', '#8a785f', '#c2b194', '#77705f'], k: { gravel: .6 }, gl: `
    vec3 q,z; float A=F(p,vec2(2),5,1), B=F(p,vec2(13),5,3), s1=N(p,vec2(900),5);
    a=mix(c0,c1,smoothstep(-.3,.5,A)); a=mix(a,c2,.6*smoothstep(-.1,.6,B)); a*=1.+.12*s1; h=A*.0010+B*.0012+s1*.0003;
    float d=chip(p,120.,k_gravel,11,q), e=chip(p,260.,k_gravel,15,z); float i=smoothstep(0.,.0012,d), j=smoothstep(0.,.0008,e)*(1.-i); a=mix(a,mix(c3,c2,q.x)*(.7+.5*q.y),i*.85); h+=i*.004*(.5+q.z); a=mix(a,mix(c3,c2,z.x)*(.7+.5*z.y),j*.8); h+=j*.0018; r=.96; k=.8;` },
  // sheet metal. k is bare metal: 1 shiny, 0 covered by paint, rust or patina. spangle = zinc flowers, rust = share of the surface that is rusty, paint = c0 is a coat of paint
  metal: { tile: 1, c: ['#c3c7c8', '#9aa3a5', '#8a4f2f'], k: { spangle: 0, rust: 0, paint: 0, dull: .4, dent: .3 }, metal: true, gl: `
    float A=F(p,vec2(2),4,1), B=F(p,vec2(12),4,3), br=N(p,vec2(8,300),4); V v=cel(p,vec2(60),5); a=c0*(1.+.10*k_spangle*(v.r.x-.5)*2.+.04*A); r=.24+.22*k_dull+.10*k_spangle*(v.r.y-.5)+.05*br*k_dull; k=1.-.55*k_dull; h=A*.0012*k_dent+B*.0002*k_dent;
    a=mix(a,mix(c0,c1,.4)*(1.+.12*B),k_dull*.5); if(k_paint>0.){ a=mix(a,c0*(1.+.05*A+.03*B),k_paint); k=mix(k,0.,k_paint); r=mix(r,.42,k_paint); }
    float ru=smoothstep(-.05,.05,F(p,vec2(5),6,11)-.115*log((1.-k_rust)/max(k_rust,.001)))*step(.001,k_rust); a=mix(a,c2*(.65+.55*(.5+N(p,vec2(150),13))),ru); k=mix(k,0.,ru); r=mix(r,.93,ru); h+=ru*(.0003+.0003*N(p,vec2(180),14));` },
  // one even colour with a little life in it. c1 and c2 are a darker and a lighter tone (left out: all the same)
  plain: { tile: 1, c: ['#888888', '', ''], k: { rough: .7, soak: .2, grain: .3 }, gl: `float B=F(p,vec2(8),5,3), C=F(p,vec2(90),3,7), s=N(p,vec2(600),5); a=mix(c0,c1,smoothstep(0.,.8,B+.7*C)); a=mix(a,c2,smoothstep(0.,.8,-B+.7*C)); a*=1.+.05*B+.08*s*k_grain; h=(s*.00012+C*.0004+B*.0002)*k_grain; r=k_rough+.04*B; k=k_soak;` },
  // straw, reed and grass, lying along y. ends 1 = you look at the cut ends, row 1 = split reeds tied side by side in a mat
  straw: { tile: .6, c: ['#b99a5e', '#7d6138', '#dcc58e'], k: { ends: 0, row: 0, rough: .82, soak: .45 }, gl: `
    vec2 o=p+vec2(.010*N(p,vec2(5,2),1)+.004*N(p,vec2(14,5),2),0.); float f1=N(o,vec2(150,4),3), f2=N(o,vec2(300,9),4), f3=N(o+.3,vec2(80,3),5), A=F(p,vec2(2,1),4,6), gap=smoothstep(.30,.75,-f1-.4*f2);
    a=mix(c0,c1,smoothstep(-.1,.7,f3+.3*f2)); a=mix(a,c2,.75*smoothstep(.05,.7,f1)); a*=(1.+.22*f2+.14*A)*(1.-.6*gap); h=f1*.0011+f3*.0014+f2*.0005-gap*.0012;
    if(k_ends>0.){ V v=cel(p,vec2(92),21); float rim=bump(v.d,.20,.46), hole=bump(v.d,.03,.15); vec3 e=mix(c1*.35,mix(c0,c2,v.r.x)*(.65+.5*v.r.y),rim)*(1.-.55*hole); a=mix(a,e*(1.+.14*A),k_ends); h=mix(h,rim*.0020*(.5+.5*v.r.z)-hole*.0012,k_ends); }
    if(k_row>0.){ float q=p.x*110., u=abs(fract(q)-.5)*2.; vec3 e=H(vec2(floor(q),7.),vec2(110.,9.),31); a=mix(mix(c0,c1,e.x*.6),c2,e.y*.6)*(1.+.2*f2+.1*A)*(1.-.7*smoothstep(.72,.97,u)); h=sqrt(max(0.,1.-u*u))*.0018; }
    r=k_rough; k=k_soak;` },
  // expanded cork board: dark, steamed granules pressed together
  cork: { tile: .4, c: ['#4e3424', '#2a1a11', '#74503a', '#9a7755'], k: { soak: .25 }, gl: `
    vec2 o=p+.004*vec2(N(p,vec2(60),1),N(p,vec2(60),2)); V v=vor(o,vec2(58),1.,3), w=vor(o+.31,vec2(116),1.,4); float s=N(p,vec2(520),5), B=F(p,vec2(4),4,6), big=step(.35,v.r.y), gap=bump(mix(w.e,v.e,big),.01,.10); vec3 q=mix(w.r,v.r,big);
    a=mix(c0,c2,q.x*.8); a=mix(a,c3,step(.90,q.y)*.8); a=mix(a,c1,step(.80,q.z)*.7); a*=(1.+.22*s+.15*B)*(1.-.75*gap); h=(q.x-.5)*.0012-gap*.0022+s*.0002; r=.95; k=k_soak;` },
  // window glass (c0 is its tint) and insect screen (k is where a wire is). See-through: surfaceMaterial below
  glass: { tile: 1, c: ['#7f918d'], k: { wavy: .25 }, gl: `a=c0; h=k_wavy*F(p,vec2(3),3,1)*.0016; r=.035; k=0.;` },
  mesh: { tile: .0282, c: ['#2c2f30'], k: { wire: .22 }, gl: `vec2 g=abs(fract(p*20.)-.5)*2.; vec2 w=smoothstep(1.-k_wire-.06,1.-k_wire+.06,g); a=c0; k=max(w.x,w.y); h=k*.0002; r=.6;` },
};

/* Drawings for painted and patterned surfaces. Red, green and blue are not colours here but masks:
   blue = c1 (cobalt), green = c2 (turquoise), red = c5. Drawn with periodic edges so they repeat. */
// Drawn from 0 to 1 across and down, on black. Without c: blue = the glaze's c1, green = c2, red = c5.
// With c (three arguments) a drawing paints in the material's own six colours
const pen = g => { const P = {
  at(x, y, r, f, s = 1) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); f(); g.restore(); },
  petal(l, w, c) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -l * .3, w * 1.1, -l * .75, 0, -l); g.bezierCurveTo(-w * 1.1, -l * .75, -w, -l * .3, 0, 0); g.fillStyle = c; g.fill(); },
  line(w, c, f) { g.beginPath(); f(g); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); },
  disc(x, y, r, c) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); },
  box(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); },
  poly(q, c) { g.beginPath(); q.forEach((a, i) => i ? g.lineTo(...a) : g.moveTo(...a)); g.fillStyle = c; g.fill(); },
  round(n, f, a = 0) { for (let i = 0; i < n; i++) { g.save(); g.rotate(a + i * Math.PI * 2 / n); f(i); g.restore(); } },
}; return P; };
const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 1]], SIDES = [[.5, 0], [1, .5], [.5, 1], [0, .5]];
const PATTERN = {
  // one Multani kashi tile: eight-petalled flower, leaves, quarter flowers at the corners
  kashi(g, { at, petal, line, disc, round }) {
    const B = '#00f', T = '#0f0', flower = (x, y, R) => at(x, y, 0, () => { round(8, i => { petal(R, R * .36, B); petal(R * .86, R * .25, '#000'); petal(R * .66, R * .15, i % 2 ? T : B); }); disc(0, 0, R * .24, B); disc(0, 0, R * .16, '#000'); disc(0, 0, R * .10, T); });
    for (const [x, y] of CORNERS) flower(x, y, .23); flower(.5, .5, .285);
    for (let i = 0; i < 4; i++) at(.5, .5, i * Math.PI / 2, () => {
      line(.012, B, () => { g.moveTo(0, -.29); g.bezierCurveTo(.02, -.36, .02, -.42, 0, -.5); });
      for (const s of [-1, 1]) { line(.010, B, () => { g.moveTo(0, -.36); g.bezierCurveTo(s * .06, -.40, s * .15, -.38, s * .19, -.31); }); at(s * .19, -.31, s * 2.5, () => { petal(.10, .032, B); g.scale(.6, .6); petal(.09, .028, T); });
        at(s * .085, -.392, s * .9, () => petal(.075, .026, T)); disc(s * .245, -.245, .012, B); } });
  },
  // border strip: cobalt diamonds between turquoise stripes, one repeat = one tile long
  kashiBorder(g, { box, poly, disc }) {
    const dia = (x, r, c) => poly([[x - r * .62, .5], [x, .5 - r], [x + r * .62, .5], [x, .5 + r]], c);
    box(0, .02, 1, .13, '#0f0'); box(0, .85, 1, .13, '#0f0'); box(0, .185, 1, .018, '#00f'); box(0, .797, 1, .018, '#00f');
    for (let i = 0; i < 4; i++) { const x = (i + .5) / 4; dia(x, .24, '#00f'); dia(x, .165, '#000'); dia(x, .10, i % 2 ? '#0f0' : '#00f'); for (const e of [-.125, .125]) for (const y of [.33, .67]) disc(x + e, y, .022, '#00f'); }
  },
  // cobalt on the left half, turquoise on the right: pieces are cut from either
  plainblue(g, { box }) { box(0, 0, .5, 1, '#00f'); box(.5, 0, .5, 1, '#0f0'); },
  // cement floor tile: star and flower in the middle, quarter rings at the corners
  cementflower(g, { at, petal, disc, box, poly, round }, c) {
    box(0, 0, 1, 1, c[0]); for (const [x, y] of SIDES) at(x, y, 0, () => { poly([[-.17, 0], [0, -.17], [.17, 0], [0, .17]], c[2]); poly([[-.10, 0], [0, -.10], [.10, 0], [0, .10]], c[1]); disc(0, 0, .035, c[0]); });
    for (const [x, y] of CORNERS) at(x, y, 0, () => { disc(0, 0, .335, c[1]); disc(0, 0, .285, c[0]); disc(0, 0, .245, c[3]); round(8, () => petal(.215, .058, c[0]), Math.PI / 8); disc(0, 0, .07, c[4]); });
    at(.5, .5, 0, () => { const sq = (r, q) => round(2, () => poly([[-r, -r], [r, -r], [r, r], [-r, r]], q), Math.PI / 8); round(8, () => { petal(.345, .085, c[1]); }, Math.PI / 8); sq(.200, c[1]); sq(.180, c[5]); round(8, i => petal(.205, .062, i % 2 ? c[4] : c[1])); disc(0, 0, .055, c[0]); disc(0, 0, .034, c[2]); });
  },
  // its border tile: a vine between two lines, the wall is at the bottom of the drawing
  cementborder(g, { at, petal, line, disc, box }, c) {
    box(0, 0, 1, 1, c[0]); box(0, .84, 1, .16, c[1]); box(0, .765, 1, .035, c[4]); box(0, .05, 1, .10, c[1]); box(0, .185, 1, .022, c[4]);
    line(.034, c[1], () => { g.moveTo(-.1, .48 - .12 * Math.sin(-.2 * Math.PI)); for (let x = -.1; x <= 1.1; x += .02) g.lineTo(x, .48 - .12 * Math.sin(x * 2 * Math.PI)); });
    for (const [x, y, s] of [[.25, .36, 1], [.75, .60, -1]]) for (const X of [x - 1, x, x + 1]) at(X, y, s > 0 ? Math.PI : 0, () => { for (const r of [-.95, 0, .95]) at(0, .04, r, () => petal(.20, .062, r ? c[3] : c[4])); disc(0, .03, .035, c[2]); });
    for (const x of [0, .5, 1]) for (const s of [-1, 1]) at(x, .48, (x === .5 ? 1 : -1) * s * .5 + (s < 0 ? Math.PI : 0), () => petal(.15, .045, c[2]));
  },
  // Portuguese carpet of the 17th century: two by two tiles make one repeat
  azulejo(g, { at, petal, line, disc, box, round }, c) {
    box(0, 0, 1, 1, c[0]); const ring = (r, w, q) => line(w, q, () => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.moveTo(Math.cos(a - 1.95) * r + Math.cos(a) * r * .72, Math.sin(a - 1.95) * r + Math.sin(a) * r * .72); g.arc(Math.cos(a) * r * .72, Math.sin(a) * r * .72, r, a - 1.95, a + 1.95); } });
    for (const [x, y] of [[.5, .5], ...CORNERS]) at(x, y, x === .5 ? 0 : Math.PI / 4, () => {
      const m = x === .5, R = m ? .185 : .150; ring(R, .030, c[1]); ring(R, .014, m ? c[2] : c[5]);
      round(4, () => { petal(R * 1.42, R * .42, c[1]); petal(R * 1.30, R * .31, m ? c[3] : c[2]); line(.007, c[1], () => { g.moveTo(0, -R * .35); g.lineTo(0, -R * 1.12); }); }, m ? Math.PI / 4 : 0);
      round(4, () => { petal(R * 1.02, R * .30, c[1]); petal(R * .92, R * .20, m ? c[2] : c[5]); }, m ? 0 : Math.PI / 4); disc(0, 0, R * .30, c[1]); disc(0, 0, R * .22, m ? c[0] : c[2]); disc(0, 0, R * .10, c[1]); });
    for (const [x, y] of SIDES) for (let i = 0; i < 4; i++) at(x, y, i * Math.PI / 2 + Math.PI / 4, () => { line(.012, c[1], () => { g.moveTo(0, 0); g.bezierCurveTo(.02, -.05, .05, -.07, .03, -.12); }); petal(.105, .034, c[3]); }), disc(x, y, .024, c[2]);
  },
  // its frame: a scroll between two dark lines, one tile long
  azulejoBorder(g, { at, petal, line, disc, box }, c) {
    box(0, 0, 1, 1, c[0]); for (const y of [.04, .84]) { box(0, y, 1, .12, c[1]); box(0, y + .045, 1, .030, c[2]); }
    line(.050, c[1], () => { for (let x = -.1; x <= 1.12; x += .02) g.lineTo(x, .5 - .13 * Math.sin(x * 2 * Math.PI)); }); line(.018, c[5], () => { for (let x = -.1; x <= 1.12; x += .02) g.lineTo(x, .5 - .13 * Math.sin(x * 2 * Math.PI)); });
    for (const [x, y, s] of [[.25, .56, 1], [.75, .44, 0]]) at(x, y, s * Math.PI, () => { for (const r of [-1.1, 0, 1.1]) at(0, 0, r, () => { petal(.23, .075, c[1]); petal(.19, .050, r ? c[3] : c[2]); }); disc(0, 0, .045, c[1]); disc(0, 0, .026, c[2]); });
  },
  // one painted ceiling panel: a flower in the middle, vines to the corners, a gold line round it
  naqqashi(g, { at, petal, line, disc, box, round }, c) {
    box(0, 0, 1, 1, c[4]); box(.045, .045, .91, .91, c[0]); for (const [q, w, l] of [[.070, .016, c[4]], [.105, .008, c[1]]]) { g.strokeStyle = l; g.lineWidth = w; g.strokeRect(q, q, 1 - 2 * q, 1 - 2 * q); }
    const bloom = (R, a, b) => { round(8, () => { petal(R, R * .40, c[1]); petal(R * .86, R * .30, a); petal(R * .5, R * .14, b); }); disc(0, 0, R * .26, c[4]); disc(0, 0, R * .13, c[3]); };
    for (let i = 0; i < 4; i++) at(.5, .5, i * Math.PI / 2, () => {
      line(.012, c[5], () => { g.moveTo(.09, -.09); g.bezierCurveTo(.12, -.24, .30, -.16, .285, -.285); g.moveTo(.16, -.20); g.bezierCurveTo(.10, -.30, .02, -.26, 0, -.335); g.moveTo(.20, -.16); g.bezierCurveTo(.30, -.10, .26, -.02, .335, 0); });
      for (const [x, y, r, l, q] of [[.135, -.215, -.7, .085, c[5]], [.215, -.135, 2.2, .085, c[5]], [.09, -.285, .5, .075, c[2]], [.285, -.09, 1.1, .075, c[2]], [.235, -.235, -.5, .07, c[5]], [.235, -.235, 2.1, .07, c[5]], [.045, -.29, -1.2, .06, c[5]], [.29, -.045, 2.8, .06, c[5]]]) at(x, y, r, () => petal(l, l * .36, q));
      at(.285, -.285, 0, () => bloom(.082, c[3], c[1])); at(0, -.335, 0, () => bloom(.052, c[2], c[1])); });
    at(.5, .5, 0, () => { bloom(.185, c[3], c[4]); round(8, () => at(0, -.185, 0, () => disc(0, 0, .013, c[4])), Math.PI / 8); });
  },
};

/* ---- baking: a recipe becomes two textures that stay on the graphics card ----
   A = square root of the colour + soak,  N = surface direction (xy) + roughness + small-scale shade */
const lin = hex => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };

function Baker(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(); quad.frustumCulled = false; scene.add(quad);
  const vs = 'varying vec2 vP; void main(){ vP=uv; gl_Position=vec4(position.xy,0.,1.); }', shaders = {}, kept = new Map(), drawings = {};
  const run = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(scene, cam); renderer.setRenderTarget(null); };
  const target = (px, mip) => new THREE.WebGLRenderTarget(px, px, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter, magFilter: mip ? THREE.LinearFilter : THREE.NearestFilter, anisotropy: mip ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1 });
  const shade = new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { tH: { value: null }, uM: { value: 1 }, uPx: { value: 1 } }, fragmentShader: `uniform sampler2D tH; uniform float uM; uniform int uPx;
    vec4 T(ivec2 c){ return texelFetch(tH,(c%uPx+uPx)%uPx,0); }  float Hh(ivec2 c){ vec4 t=T(c); return (t.r*255.*256.+t.g*255.)/65535.*.016; }
    void main(){ ivec2 c=ivec2(gl_FragCoord.xy); float h=Hh(c), dx=Hh(c+ivec2(1,0))-Hh(c-ivec2(1,0)), dy=Hh(c+ivec2(0,1))-Hh(c-ivec2(0,1)); vec2 n=normalize(vec3(-dx,-dy,2.*uM)).xy;
      float o=0.; for(int i=0;i<12;i++){ float a=float(i)*.5236+.3; vec2 d=vec2(cos(a),sin(a)); for(int j=0;j<4;j++){ float q=float(j==0?2:j==1?6:j==2?15:34)*float(uPx)/2048.+1.; o+=clamp((Hh(c+ivec2(d*q))-h)/(q*uM)-.06,0.,1.); } }
      gl_FragColor=vec4(n*.5+.5,T(c).b,1.-clamp(o/48.*1.9,0.,.92)); }` });
  return {
    get(spec, px) {
      const key = JSON.stringify(spec) + px; let e = kept.get(key); if (e) { e.uses++; return e; }
      const R = SURF[spec.s], tile = spec.tile || R.tile, K = Object.keys(R.k), sh = shaders[spec.s] ??= new THREE.ShaderMaterial({ vertexShader: vs, uniforms: Object.fromEntries([['uT', { value: 1 }], ['uPass', { value: 0 }], ['uPat', { value: null }], ...[0, 1, 2, 3, 4, 5].map(i => ['c' + i, { value: new THREE.Vector3() }]), ...K.map(n => ['k_' + n, { value: 0 }])]),
        fragmentShader: `uniform float uT; uniform int uPass; uniform sampler2D uPat; varying vec2 vP; uniform vec3 c0,c1,c2,c3,c4,c5; ${K.length ? 'uniform float ' + K.map(n => 'k_' + n).join(',') + ';' : ''}\n${NOISE}
        void main(){ vec2 p=vP, x=vP*uT; vec3 a=c0; float h=0., r=.8, k=.5; ${R.gl}
          if(uPass==0) gl_FragColor=vec4(sqrt(clamp(a,0.,1.)),clamp(k,0.,1.)); else { float q=clamp((h+.008)/.016,0.,1.)*65535., hi=floor(q/256.); gl_FragColor=vec4(hi/255.,(q-hi*256.)/255.,clamp(r,.03,1.),1.); } }` });
      const u = sh.uniforms; u.uT.value = tile; R.c.forEach((c, i) => u['c' + i].value.copy(lin(spec.c?.[i] || c || spec.c?.[0] || R.c[0]))); K.forEach(n => u['k_' + n].value = spec.k?.[n] ?? R.k[n]);
      if (spec.pat) { u.k_own.value = PATTERN[spec.pat].length > 2 ? 1 : 0; u.uPat.value = drawings[spec.pat + spec.c] ??= (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 1024; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.scale(1024, 1024); PATTERN[spec.pat](g, pen(g), R.c.map((q, i) => spec.c?.[i] || q)); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })(); }
      const A = target(px, true), Hm = target(px, false), Nm = target(px, true);
      u.uPass.value = 0; run(sh, A); u.uPass.value = 1; run(sh, Hm); shade.uniforms.tH.value = Hm.texture; shade.uniforms.uM.value = tile / px; shade.uniforms.uPx.value = px; run(shade, Nm); Hm.dispose();
      e = { key, uses: 1, tile, bytes: px * px * 4 * 2 * 1.33, material: surfaceMaterial(A.texture, Nm.texture, tile, spec, !!R.metal), free() { if (--e.uses <= 0) { A.dispose(); Nm.dispose(); e.material.dispose(); kept.delete(key); } } };
      kept.set(key, e); return e;
    },
    bytes: () => [...kept.values()].reduce((s, e) => s + e.bytes, 0),
  };
}

/* The standard three.js material, taught four things: our two textures, baked shade (aVis), large soft colour changes, and rain. */
const WEATHER = { uWet: { value: 0 }, uTime: { value: 0 }, uFar: { value: new THREE.Vector3() } };
function surfaceMaterial(A, N, tile, spec, metal) {
  const see = spec.see ?? ({ glass: .42, mesh: 2 }[spec.s] || 0), m = new THREE.MeshStandardMaterial({ vertexColors: true, side: spec.thin || see ? THREE.DoubleSide : THREE.FrontSide, transparent: !!see, depthWrite: !see });
  const U = { tA: { value: A }, tN: { value: N }, uTile: { value: tile }, uBump: { value: spec.bump ?? 1 }, uMetal: { value: metal ? 1 : 0 }, uMacro: { value: spec.macro ?? .16 }, uFilm: { value: spec.film ?? 1 }, uSee: { value: see }, ...WEATHER };
  m.onBeforeCompile = patch(U); m.customProgramCacheKey = () => 'surface'; return m;
}
const patch = U => s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aVis; varying vec2 vVis, vM; varying vec3 vW;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvVis=aVis; vM=uv; vW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    uniform sampler2D tA,tN; uniform float uTile,uBump,uMetal,uMacro,uFilm,uSee,uWet,uTime; uniform vec3 uFar; varying vec2 vVis,vM; varying vec3 vW; float gAO=1.;
    float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y); }
    vec2 drops(vec2 p){ vec2 s=vec2(0.); for(int i=0;i<3;i++){ vec2 q=p*(9.+3.*float(i))+float(i)*17.3,g=floor(q); float T=uTime*1.3+hh(g)*9.; vec2 c=vec2(hh(g+floor(T)*.71+1.7),hh(g-floor(T)*.53+4.1))*.5+.25,r=q-g-c; float d=length(r),t=fract(T); s+=r/(d+.001)*sin(46.*(d-t*.5))*smoothstep(.09,0.,abs(d-t*.5))*(1.-t); } return s; }`)
    .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 irradiance = dotNL * directLight.color * clamp( dotNL + 2. * gAO * gAO - 1., 0., 1. );'))
    .replace('#include <fog_fragment>', '').replace('#include <opaque_fragment>', 'if(uSee>0.&&uSee<1.){ vec3 sp=reflectedLight.directSpecular+reflectedLight.indirectSpecular; diffuseColor.a=clamp(uSee+max(sp.r,max(sp.g,sp.b))*.8,0.,1.); }\n#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uFar,smoothstep(fogNear,fogFar,vFogDepth));')   // haze belongs in the scene, before the camera curve
    .replace('#include <map_fragment>', `vec2 uvm=vM/uTile; vec4 tx=texture2D(tA,uvm), nx=texture2D(tN,uvm); vec3 alb=tx.rgb*tx.rgb; float soak=tx.a*(1.-uMetal), met=tx.a*uMetal, ruf=nx.b, film=0.; gAO=nx.a;
      vec3 wN=inverseTransformDirection(normalize(vNormal)*(gl_FrontFacing?1.:-1.),viewMatrix); float mac=vn(vW.xz*2.3+vW.y*1.9)*.6+vn(vW.zx*7.+vW.y*6.1)*.4; alb*=1.+uMacro*(mac-.5);
      if(uWet>0.){ float up=smoothstep(.6,.97,wN.y), wet=uWet*smoothstep(.03,.30,vVis.y)*mix(.75+.5*vn(vec2(vW.x*9.+vW.z*9.,vW.y*.7)),1.,up); wet=min(wet,1.); film=wet*up*uFilm*smoothstep(.66-.24*uFilm,.86-.2*uFilm,vn(vW.xz*3.3)*.8+.25*(1.-gAO)+.12*(1.-soak)+.08);
        alb*=mix(1.,mix(.94,.52,soak),wet); ruf=mix(ruf,mix(.10,.40,soak),wet*.9); ruf=mix(ruf,.05,film); met*=1.-.3*film; gAO=mix(gAO,1.,film*.8); }
      diffuseColor.rgb*=alb; if(uSee>1.) diffuseColor.a=tx.a;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ruf;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;')
    .replace('#include <normal_fragment_maps>', `{ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vM), s1=dFdy(vM); vec3 a1=cross(q1,normal), a0=cross(normal,q0), T=a1*s0.x+a0*s1.x, B=a1*s0.y+a0*s1.y; float dt=max(dot(T,T),dot(B,B)), sc=dt==0.?0.:faceDirection*inversesqrt(dt); vec2 n2=(nx.xy*2.-1.)*uBump*(1.-.85*film);
      normal=normalize(T*(n2.x*sc)+B*(n2.y*sc)+normal*sqrt(max(.05,1.-dot(n2,n2)))); if(film>.01){ vec2 d=drops(vW.xz)*.10*film; normal=normalize(normal+(viewMatrix*vec4(d.x,0.,d.y,0.)).xyz); } }`)
    .replace('#include <aomap_fragment>', `float ao=vVis.x*mix(1.,gAO,.85); vec3 dc=diffuseColor.rgb*(1.-metalnessFactor)+.05; reflectedLight.indirectDiffuse*=max(vec3(ao),((ao*(2.0404*dc-.3324)-(4.7951*dc-.6417))*ao+(2.7552*dc+.6903))*ao);
      reflectedLight.indirectSpecular*=computeSpecularOcclusion(saturate(dot(geometryNormal,geometryViewDir)),ao,material.roughness);`);
};
