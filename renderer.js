"use strict";

const TAU = Math.PI*2;
const STEEL = [.24,.25,.25];
const COAL = [.11,.12,.12];
const RUST = [.51,.24,.13];
const OCHRE = [.76,.48,.19];
const WOOD = [.32,.23,.16];
const ORANGE = [1,.49,.20];
const BLUE = [.26,.83,.88];
const BLACK = [.045,.038,.038];
const mul = (c,k) => [c[0]*k,c[1]*k,c[2]*k];
const mix = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

const SURFACE = {metal:0,concrete:1,floor:2,light:3,paint:4,wood:5,tile:6,fabric:7,effect:8,water:9,sky:10};
const UV_SCALE = [1.1,.51,.39,1,.69,1.25,.63,6.2,0,1,1];
const FORM_RIM=[[-.31,-.5],[.31,-.5],[.5,-.30],[.5,.30],[.31,.5],[-.31,.5],[-.5,.30],[-.5,-.30]];
const FORM_SHADE=[.88,1.03,1.09,.99,.77,.71,.75,.88];
const GUN_PROFILES={
  pistol:[.112,.079,.35], smg:[.146,.120,.52], rifle:[.138,.102,.62],
  shotgun:[.137,.111,.64], double:[.131,.091,.60], marksman:[.129,.118,.76],
  carbine:[.15,.102,.552], heavy:[.192,.14,.68], arc:[.175,.16,.55], emitter:[.182,.155,.58]
};
const LANDMARKS={
  pump:[[3.5,10.76,Math.PI,"pump"],[8.79,4.95,-Math.PI/2,"panel"],[12.4,3.24,0,"pump"],[8.5,18.78,Math.PI,"panel"]],
  foundry:[[9.36,8.77,Math.PI,"furnace"],[3.20,7.3,Math.PI/2,"pump"],[19.77,7.45,-Math.PI/2,"furnace"],[11.8,19.74,Math.PI,"furnace"]],
  relay:[[7.25,9.77,Math.PI,"panel"],[2.22,4.54,Math.PI/2,"panel"],[14.63,19.76,Math.PI,"panel"]],
  dock:[[3.34,10.72,Math.PI,"bulk"],[14.57,3.22,0,"bulk"],[12.64,17.75,Math.PI,"pump"],[21.77,17.3,-Math.PI/2,"bulk"]],
  rail:[[9.56,7.78,Math.PI,"arch"],[4.22,10.46,Math.PI/2,"arch"],[17.76,9.56,-Math.PI/2,"arch"],[6.47,18.76,Math.PI,"panel"]],
  lab:[[18.23,9.75,Math.PI,"tanks"],[3.24,5.33,Math.PI/2,"tanks"],[11.74,17.09,-Math.PI/2,"panel"],[20.76,16.42,-Math.PI/2,"tanks"]]
};
const PIPE_RINGS=new Map();
function pipeRing(segments){
  if(!PIPE_RINGS.has(segments)){
    PIPE_RINGS.set(segments,Array.from({length:segments},(_,i)=>{
      const angle=i*TAU/segments;
      return [Math.cos(angle),Math.sin(angle),.55+.63*Math.abs(Math.sin(angle+.35))];
    }));
  }
  return PIPE_RINGS.get(segments);
}
const VERTEX_SIZE = 9;
const STRIDE = VERTEX_SIZE*Float32Array.BYTES_PER_ELEMENT;

class Geometry {
  constructor(){
    this.values=new Float32Array(8192);
    this.illuminate=null;
    this.reset();
  }
  reset(){
    this.count=0;
    this.transform(0,0,0);
    return this;
  }
  transform(x,y,z,angle=0,pitch=0,roll=0){
    this.origin=[x,y,z];
    this.angle=angle;
    this.cos=Math.cos(angle);
    this.sin=Math.sin(angle);
    this.pitch=pitch;this.pitchCos=Math.cos(pitch);this.pitchSin=Math.sin(pitch);
    this.roll=roll;this.rollCos=Math.cos(roll);this.rollSin=Math.sin(roll);
    return this;
  }
  vertex(p,c,m,projection,alpha=0){
    let [x,y,z]=p;
    const u=projection===0?z:x,v=projection===1?z:-y;
    if(this.pitch){const oy=y;y=oy*this.pitchCos-z*this.pitchSin;z=z*this.pitchCos+oy*this.pitchSin;}
    if(this.roll){const ox=x;x=ox*this.rollCos-y*this.rollSin;y=y*this.rollCos+ox*this.rollSin;}
    if(this.angle){const ox=x;x=ox*this.cos+z*this.sin;z=z*this.cos-ox*this.sin;}
    const [a,b,d]=this.origin;
    x+=a;y+=b;z+=d;
    if(this.illuminate&&m!==SURFACE.light)c=this.illuminate(c,x,y,z);
    if(this.count+VERTEX_SIZE>this.values.length){
      const larger=new Float32Array(this.values.length*2);
      larger.set(this.values);
      this.values=larger;
    }
    const out=this.values,i=this.count,scale=UV_SCALE[m];
    out[i]=x;out[i+1]=y;out[i+2]=z;
    out[i+3]=c[0];out[i+4]=c[1];out[i+5]=c[2];
    out[i+6]=m;out[i+7]=m===SURFACE.effect?alpha:u*scale;out[i+8]=m===SURFACE.effect?0:v*scale;
    this.count+=VERTEX_SIZE;
  }
  face(a,b,c,d,color,material=0){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
    const nx=Math.abs(y*w-z*v),ny=Math.abs(z*u-x*w),nz=Math.abs(x*v-y*u);
    const plane=ny>=nx&&ny>=nz?1:nx>=nz?0:2;
    this.vertex(a,color,material,plane);this.vertex(b,color,material,plane);this.vertex(c,color,material,plane);
    if(d!==c&&d!==a){
      this.vertex(c,color,material,plane);this.vertex(d,color,material,plane);this.vertex(a,color,material,plane);
    }
  }
  translucent(a,b,c,color,aa,ab,ac){
    const material=SURFACE.effect;
    this.vertex(a,color,material,0,aa);
    this.vertex(b,color,material,0,ab);
    this.vertex(c,color,material,0,ac);
  }
  shadow(x,z,rx,rz,angle,opacity){
    this.transform(x,.009,z,angle);
    const rim=pipeRing(10);
    for(let i=0;i<rim.length;i++){
      const [ax,az]=rim[i],[bx,bz]=rim[(i+1)%rim.length];
      this.translucent([0,0,0],[rx*ax,0,rz*az],[rx*bx,0,rz*bz],BLACK,opacity,0,0);
    }
  }
  hollowTube(x,y,z,r,length,wall,color,sides=12){
    const rim=pipeRing(sides);
    const point=(i,radius,side)=>[x+rim[i][0]*radius,y+rim[i][1]*radius,z+side*length*.5];
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides,inner=r-wall,shade=rim[i][2];
      this.face(point(i,r,-1),point(j,r,-1),point(j,r,1),point(i,r,1),mul(color,shade),SURFACE.metal);
      this.face(point(i,inner,-1),point(j,inner,-1),point(j,inner,1),point(i,inner,1),BLACK,SURFACE.metal);
      for(const end of [-1,1]){
        this.face(point(i,r,end),point(j,r,end),point(j,inner,end),point(i,inner,end),mul(color,.90+shade*.23),SURFACE.metal);
      }
    }
  }
  limb(from,to,radius,taper,color,material,sides){
    const [x,y,z]=from;
    const dx=to[0]-x,dy=to[1]-y,dz=to[2]-z;
    const length=Math.hypot(dx,dy,dz);
    const yz=Math.hypot(dy,dz)/length;
    const ux=yz,uy=-dx*dy/(length*length*yz),uz=-dx*dz/(length*length*yz);
    const vy=dz/(length*yz),vz=-dy/(length*yz);
    const ring=pipeRing(sides);
    const near=[],far=[];
    for(const [cos,sin] of ring){
      const a=ux*cos*radius,b=(uy*cos+vy*sin)*radius,c=(uz*cos+vz*sin)*radius;
      near.push([x+a,y+b,z+c]);
      far.push([to[0]+a*taper,to[1]+b*taper,to[2]+c*taper]);
    }
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      this.face(near[i],near[j],far[j],far[i],mul(color,ring[i][2]),material);
    }
    for(let i=2;i<sides;i++){
      this.face(near[0],near[i-1],near[i],near[i],color,material);
      this.face(far[0],far[i],far[i-1],far[i-1],mul(color,.8),material);
    }
  }
  box(x,y,z,w,h,d,color,material=0) {
    const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2;
    const shades=material===SURFACE.light?[1,1,1,1,1,1]:[.92,.74,.80,1.05,1.16,.60];
    this.face([a,c,f],[b,c,f],[b,e,f],[a,e,f],mul(color,shades[0]),material);
    this.face([b,c,g],[a,c,g],[a,e,g],[b,e,g],mul(color,shades[1]),material);
    this.face([a,c,g],[a,c,f],[a,e,f],[a,e,g],mul(color,shades[2]),material);
    this.face([b,c,f],[b,c,g],[b,e,g],[b,e,f],mul(color,shades[3]),material);
    this.face([a,e,f],[b,e,f],[b,e,g],[a,e,g],mul(color,shades[4]),material);
    this.face([a,c,g],[b,c,g],[b,c,f],[a,c,f],mul(color,shades[5]),material);
  }
  form(x,y,z,w,h,d,color,material=0,taper=.84,slope=0){
    const ring=(offset,scale,lean)=>FORM_RIM.map(([a,b])=>[x+a*w*scale,y+offset,z+b*d*scale+lean]);
    const bottom=ring(-h*.5,taper,-slope*.5),top=ring(h*.5,1,slope*.5);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      const shade=FORM_SHADE[i];
      this.face(bottom[i],bottom[j],top[j],top[i],material===SURFACE.light?color:mul(color,shade),material);
    }
    for(let i=2;i<8;i++){
      this.face(top[0],top[i-1],top[i],top[i],mul(color,1.15),material);
      this.face(bottom[0],bottom[i],bottom[i-1],bottom[i-1],mul(color,.62),material);
    }
  }
  pipe(x,y,z,r,length,color,axis=2,material=0,n=8,capped=false){
    const ring=pipeRing(n);
    const at=(i,d)=>{
      const [cu,su]=ring[i];
      const u=cu*r,v=su*r;
      if(axis===0)return [x+d,y+u,z+v];
      if(axis===1)return [x+u,y+d,z+v];
      return [x+u,y+v,z+d];
    };
    for(let i=0;i<n;i++){
      const a=i,b=(i+1)%n,s=length/2;
      this.face(at(a,-s),at(b,-s),at(b,s),at(a,s),material===SURFACE.light?color:mul(color,ring[i][2]),material);
      if(capped&&i>0&&i<n-1){
        const lo=at(0,-s),hi=at(0,s);
        this.face(lo,at(a,-s),at(b,-s),lo,mul(color,.76),material);
        this.face(hi,at(b,s),at(a,s),hi,mul(color,1.05),material);
      }
    }
  }
}

function bladeMesh(g,height,length,color){
  const tip=[0,height+.016,length],baseL=[-.052,height,.09],baseR=[.045,height,.09];
  const spineL=[-.046,height+.038,.09],spineR=[.038,height+.034,.09];
  const frontL=[-.034,height,.75*length],frontR=[.019,height,.82*length];
  g.face(baseL,frontL,tip,baseL,mul(color,1.14),SURFACE.metal);
  g.face(baseL,tip,frontR,baseR,mul(color,.93),SURFACE.metal);
  g.face(spineL,spineR,tip,spineL,mul(color,1.20),SURFACE.metal);
  g.face(baseL,spineL,tip,frontL,mul(color,1.38),SURFACE.metal);
  g.face(spineR,baseR,frontR,tip,mul(color,1.07),SURFACE.metal);
  g.form(0,height+.006,-.012,.074,.068,.181,BLACK,SURFACE.fabric,.91);
  for(const z of [-.065,-.029,.007,.043]){
    g.box(0,height+.042,z,.056,.013,.015,mul(STEEL,.81),SURFACE.metal);
  }
  g.form(0,height+.013,.076,.142,.050,.046,STEEL,SURFACE.metal,.87);
}
function displayGun(g,id,y,depth,scale) {
  const def=WEAPONS[id];
  if(def.shape==="blade"){
    g.box(-.12,y,depth,.22,.09,.06,BLACK,SURFACE.fabric);
    const point=[.3,y+.038,depth+.075];
    g.face([-.025,y-.058,depth+.075],point,[.18,y-.052,depth+.075],[-.025,y+.052,depth+.075],def.color,SURFACE.metal);
    g.box(-.031,y,depth+.077,.035,.132,.044,STEEL,SURFACE.metal);
    return;
  }
  const [width,height,length]=GUN_PROFILES[def.shape];
  const l=length*1.26*scale,h=height*1.3*scale;
  const paint=mul(def.color,1.3);
  const body=mul(def.color,.88);
  g.box(-l*.08,y,depth,l*.65,h,width*.81,paint,SURFACE.metal);
  g.box(-l*.09,y+h*.51,depth,l*.51,.027,width*.58,STEEL,SURFACE.metal);
  g.pipe(l*.40,y+h*.17,depth,.023,l*.41,COAL,0,SURFACE.metal,8,true);
  g.pipe(l*.604,y+h*.17,depth,.035,.081,body,0,SURFACE.metal,8,true);
  g.form(-l*.19,y-h*.79,depth,.080,h*.91,width*.63,body,SURFACE.metal,.73);
  if(def.shape!=="pistol"){
    g.box(-l*.5,y-.016,depth,l*.30,h*.67,width*.63,body,SURFACE.paint);
    g.form(-l*.66,y-.016,depth,.052,h*.83,width*.77,COAL,SURFACE.metal,1);
  }
  if(["smg","rifle","carbine","heavy"].includes(def.shape)){
    g.form(-l*.015,y-h*.9,depth,.095,h*.95,width*.61,body,SURFACE.metal,.80);
  }
  if(def.shape==="marksman"||def.shape==="rifle"||def.shape==="carbine"||def.shape==="heavy"){
    g.pipe(-l*.10,y+h*.93,depth,.037,l*.38,COAL,0,SURFACE.metal,8,true);
  }else g.box(-l*.18,y+h*.75,depth,.074,.038,.047,mul(STEEL,.95),SURFACE.metal);
  if(def.shape==="double")g.pipe(l*.39,y+h*.44,depth,.021,l*.41,COAL,0,SURFACE.metal,8,true);
  if(def.splash)g.box(l*.022,y+h*.63,depth,.18,.025,.075,def.shape==="arc"?BLUE:ORANGE,SURFACE.light);
}

function drawLandmark(g,type,spec,ceiling,detail){
  if(type==="observatory"){
    g.box(0,1.78,0,3.05,1.77,.21,[.32,.39,.49],SURFACE.metal);
    g.box(0,1.78,.131,2.79,1.52,.047,[.025,.044,.096],SURFACE.light);
    g.pipe(-.51,2.10,.176,.21,.018,[.20,.45,.80],2,SURFACE.light,16,true);
    g.pipe(-.58,2.16,.190,.088,.015,[.52,.73,.81],2,SURFACE.light,10,true);
    const peaks=[[-1.38,1.27],[-1.04,1.49],[-.75,1.34],[-.32,1.64],[.14,1.40],[.53,1.58],[.99,1.32],[1.37,1.47]];
    for(let i=1;i<peaks.length;i++){
      const [lx,ly]=peaks[i-1],[rx,ry]=peaks[i];
      g.face([lx,1.04,.167],[rx,1.04,.167],[rx,ry,.167],[lx,ly,.167],mul([.51,.57,.66],i%2?.9:1.08),SURFACE.light);
    }
    for(const [x,y] of [[-1.12,2.06],[-.88,2.36],[.19,2.21],[.60,1.93],[1.12,2.29]]){
      g.box(x,y,.17,.024,.024,.01,[.75,.87,1],SURFACE.light);
    }
    for(const x of [-1.31,1.31])g.box(x,1.75,.197,.10,1.50,.103,STEEL,SURFACE.metal);
    g.box(0,.87,.15,2.86,.12,.23,[.88,.56,.21],SURFACE.paint);
    return;
  }
  if(type==="receiver"){
    g.form(0,1.14,.04,1.54,2.12,.33,[.25,.29,.20],SURFACE.paint);
    for(const y of [.62,1.16,1.73]){
      g.box(0,y,.22,1.33,.38,.11,STEEL,SURFACE.metal);
      g.pipe(-.36,y,.30,.105,.09,[.77,.64,.34],2,SURFACE.light,10,true);
      g.box(.24,y,.302,.27,.145,.03,[.43,.54,.21],SURFACE.light);
      for(const x of [.02,.43,.56])g.pipe(x,y-.095,.30,.037,.082,COAL,2,SURFACE.metal,8,true);
    }
    g.pipe(.61,2.22,.082,.048,.41,STEEL,1,SURFACE.metal,8,true);
    return;
  }
  if(type==="porthole"){
    g.pipe(0,1.86,.030,.64,.18,STEEL,2,SURFACE.metal,16,true);
    g.pipe(0,1.86,.133,.534,.05,[.028,.043,.090],2,SURFACE.effect,18,true);
    g.pipe(-.08,1.9,.166,.233,.017,[.12,.41,.72],2,SURFACE.light,14,true);
    g.pipe(-.145,1.957,.180,.10,.012,[.30,.62,.68],2,SURFACE.light,10,true);
    for(const [x,y] of [[-.36,1.67],[.39,1.76],[.31,2.10],[-.25,2.2]]){
      g.box(x,y,.171,.021,.021,.011,[.83,.90,1],SURFACE.light);
    }
    for(const x of [-.47,.47])g.box(x,1.14,.11,.24,.039,.03,ORANGE,SURFACE.light);
    return;
  }
  if(type==="linen"){
    g.form(0,.08,.15,1.52,.15,.57,STEEL,SURFACE.metal);
    for(const x of [-.67,.67])g.box(x,.94,.12,.075,1.78,.5,STEEL,SURFACE.metal);
    for(const y of [.48,.91,1.35,1.76]){
      g.box(0,y,.13,1.48,.044,.55,mul(STEEL,1.14),SURFACE.metal);
      for(const x of [-.39,.25])g.form(x,y+.125,.16,.43,.22,.37,[.46,.57,.50],SURFACE.fabric,.92);
    }
    return;
  }
  if(type==="sluice"){
    g.form(0,1.13,.01,1.42,2.19,.23,mul(spec.stripe,.67),SURFACE.wood);
    for(let i=-3;i<=3;i++)g.box(i*.193,1.14,.153,.028,2.07,.02,COAL,SURFACE.wood);
    for(const y of [.32,1.46,1.84])g.box(0,y,.188,1.48,.080,.098,STEEL,SURFACE.metal);
    g.pipe(0,1.37,.30,.19,.096,RUST,2,SURFACE.metal,10,true);
    g.pipe(0,1.37,.356,.09,.043,STEEL,2,SURFACE.metal,10,true);
    return;
  }
  if(type==="press"){
    g.form(0,.62,.15,1.84,1.24,.72,COAL,SURFACE.metal);
    for(const x of [-.64,.64])g.form(x,1.91,.12,.29,2.49,.48,spec.stripe,SURFACE.paint);
    g.form(0,ceiling-.64,.09,1.7,.43,.66,spec.stripe,SURFACE.metal);
    g.pipe(0,2.29,.20,.225,1.05,STEEL,1,SURFACE.metal,12,true);
    g.form(0,1.72,.20,.89,.20,.58,STEEL,SURFACE.metal);
    g.box(0,1.267,.32,.70,.065,.39,[.87,.40,.16],SURFACE.light);
    for(const x of [-.54,.54])g.box(x,.87,.516,.075,.067,.025,ORANGE,SURFACE.light);
    return;
  }
  if(type==="pump"){
    for(const x of [-.42,.25]){
      const rust=x<0?RUST:mul(RUST,.67);
      g.pipe(x,ceiling*.55,0,.20,ceiling*.83,rust,1,SURFACE.paint,12);
      for(const y of [.38,1.35,ceiling-.44])g.pipe(x,y,0,.236,.087,STEEL,1,SURFACE.metal,12);
      g.pipe(x,.46,.16,.163,.33,rust,2,SURFACE.paint,10,true);
      g.pipe(x,.46,.345,.127,.069,STEEL,2,SURFACE.metal,10,true);
      g.pipe(x,1.76,.18,.075,.12,STEEL,2,SURFACE.metal,10,true);
      g.pipe(x,1.76,.249,.049,.026,[.42,.83,.74],2,SURFACE.light,10,true);
    }
    g.box(0,.071,.09,1.20,.142,.58,COAL,SURFACE.metal);
    return;
  }
  if(type==="tanks"){
    g.box(0,.15,.043,1.53,.30,.47,STEEL,SURFACE.paint);
    g.box(0,2.10,.043,1.53,.22,.47,STEEL,SURFACE.metal);
    for(const x of [-.49,0,.49]){
      g.pipe(x,1.17,.10,.201,1.63,[.18,.35,.39],1,SURFACE.paint,12);
      g.pipe(x,.41,.10,.224,.15,STEEL,1,SURFACE.metal,12);
      g.pipe(x,1.95,.10,.224,.14,STEEL,1,SURFACE.metal,12);
      g.box(x,1.20,.294,.094,.96,.025,[.34,.72,.77],SURFACE.light);
      if(detail>0)for(const y of [.64,1.65])g.box(x,y,.23,.21,.071,.11,COAL,SURFACE.metal);
    }
    return;
  }
  if(type==="panel"||type==="bulk"){
    const panel=type==="panel";
    const width=panel?1.34:1.81;
    g.form(0,panel?1.34:1.45,.015,width,panel?1.65:2.9,.24,panel?mul(spec.stripe,.63):STEEL,SURFACE.paint,1);
    for(const x of [-width*.48,width*.48])g.box(x,1.45,.16,.068,panel?1.7:2.87,.058,STEEL,SURFACE.metal);
    if(panel){
      for(const x of [-.42,0,.42]){
        g.box(x,1.58,.157,.29,.34,.045,COAL,SURFACE.metal);
        g.box(x,1.59,.184,.22,.245,.023,mul(spec.light,.57),SURFACE.light);
        for(let i=0;i<4;i++)g.box(x,1.53+i*.036,.199,.145,.009,.012,STEEL);
        g.box(x,1.161,.182,.076,.044,.043,ORANGE,SURFACE.light);
      }
      for(let i=0;i<6;i++)g.box(0,.81+i*.042,.159,1.09,.018,.048,COAL,SURFACE.metal);
    }else{
      for(let i=0;i<6;i++)g.box(0,.36+i*.4,.153,1.77,.065,.095,mul(STEEL,.86),SURFACE.metal);
      for(const x of [-.38,.38])g.box(x,1.3,.16,.052,2.51,.046,mul(spec.stripe,.74),SURFACE.paint);
      g.box(0,2.73,.169,.33,.048,.038,ORANGE,SURFACE.light);
    }
    return;
  }
  const hot=type==="furnace";
  const radius=hot?.61:.63, spring=hot?1.48:1.79;
  const inner=(angle)=>[Math.cos(angle)*radius,spring+Math.sin(angle)*radius,.175];
  const outer=(angle)=>[Math.cos(angle)*(radius+.21),spring+Math.sin(angle)*(radius+.21),.183];
  const shade=hot?mul(RUST,.91):mul(spec.stone,1.08),shadow=hot?[.64,.25,.09]:BLACK;
  if(hot){
    g.box(0,.83,.024,radius*2,1.5,.233,COAL,SURFACE.paint);
    g.box(0,1.01,.151,1.12,1.08,.041,shadow,SURFACE.light);
    for(let i=0;i<5;i++){
      const x=(i-2)*.21;
      g.box(x,1.07,.201,.103,1.11,.082,COAL,SURFACE.metal);
      g.box(x,.60,.205,.061,.16,.023,ORANGE,SURFACE.light);
    }
    g.box(0,.35,.135,1.37,.23,.25,mul(RUST,.9),SURFACE.paint);
  }else{
    g.box(0,.933,.05,radius*2,1.82,.161,BLACK,SURFACE.concrete);
    for(const x of [-.31,.31])g.box(x,.96,.145,.029,1.6,.026,mul(STEEL,.81),SURFACE.metal);
  }
  for(const x of [-radius-.095,radius+.095])g.box(x,spring*.5,.072,.205,spring,.218,shade,hot?SURFACE.paint:SURFACE.concrete);
  const segments=detail?12:8;
  for(let i=0;i<segments;i++){
    const a=i*Math.PI/segments,b=(i+1)*Math.PI/segments,ia=inner(a),ib=inner(b);
    g.face(ia,outer(a),outer(b),ib,mul(shade,.81+(i%3)*.09),hot?SURFACE.paint:SURFACE.concrete);
    const back=[0,spring-.018,.148];
    g.face(ia,ib,back,back,shadow,hot?SURFACE.paint:SURFACE.concrete);
  }
}

const COATS=Object.fromEntries(Object.entries(ENEMY_STATS).map(([kind,def])=>[kind,def.color]));
const TROUSERS=[.24,.26,.23];

function drawZombie(g,e,time,detail){
  const def=ENEMY_STATS[e.kind]||ENEMY_STATS.walker;
  const brute=e.kind==="brute"||e.kind==="warden", hunter=e.kind==="hunter"||e.kind==="crawler";
  const height=def.height??1;
  const width=def.width??(brute?1.19:hunter&&e.kind==="hunter"?.92:1);
  const sides=detail>=2?8:6;
  const pace=e.motion??0;
  const cycle=(e.gait||0)+e.phase;
  const stride=Math.sin(cycle)*pace;
  const hit=e.hit>time;
  const windup=clamp(e.attack/.89,0,1);
  const lunge=windup**3*.31+clamp((e.reachUntil-time)/.22||0,0,1)*.23;
  const lean=(hunter?.17:0)+lunge*.58;
  const hips=(.71-Math.abs(stride)*.032)*height;
  const coat=hit?[.62,.30,.22]:(COATS[e.kind]||COATS.walker);
  const skin=hit?[.66,.40,.32]:[.55,.48,.37];
  g.transform(e.x,0,e.z,e.yaw);

  // Each pair of limb segments shares a moving elbow or knee.
  for(const side of [-1,1]){
    const step=stride*side;
    const lift=Math.max(0,Math.cos(cycle)*side)*pace*.104*height;
    const ankle=[side*.113*width,.065+lift,step*.233];
    const knee=[side*.124*width,.37*height+lift*.48,ankle[2]*.57+.066];
    const hip=[side*.105*width,hips,0];
    g.limb(hip,knee,.101*width,.78,TROUSERS,SURFACE.fabric,sides);
    g.limb(knee,ankle,.076*width,.77,mul(TROUSERS,.87),SURFACE.fabric,sides);
    g.form(ankle[0],ankle[1],ankle[2]+.046,.157*width,.108,.245,COAL,SURFACE.fabric,.96);

    const swing=-step*.108;
    const shoulder=[side*.226*width,hips+.49*height,lean+.034];
    const elbow=[side*.277*width,hips+.237*height+lunge*.38,lean+.166+swing+lunge*.57];
    const wrist=[side*(.263-lunge*.13)*width,hips+.183*height+lunge*.57,lean+.351+swing*1.5+lunge];
    g.limb(shoulder,elbow,.091*width,.74,coat,SURFACE.fabric,sides);
    g.limb(elbow,wrist,.069*width,.66,mul(coat,.85),SURFACE.fabric,sides);
    const tips=[wrist[0]-side*.009,wrist[1]-.019,wrist[2]+.114];
    g.limb(wrist,tips,.043*width,.75,skin,SURFACE.concrete,6);
  }
  g.form(0,hips+.022,0,.35*width,.20*height,.25,TROUSERS,SURFACE.fabric,.95);
  g.form(0,hips+.32*height,lean*.49,.46*width,.55*height,.29,coat,SURFACE.fabric,.72,lean);
  // Clothing reads better with a belt, a collar, a hem and a shoulder line.
  g.form(0,hips+.115*height,lean*.12,.365*width,.062,.27,[.17,.15,.12],SURFACE.fabric,.98);
  g.box(0,hips+.115*height,.142,.062,.05,.028,[.44,.38,.24],SURFACE.metal);
  g.form(0,hips+.585*height,lean*.6,.30*width,.075,.235,mul(coat,.74),SURFACE.fabric,.92,lean*.6);
  g.form(0,hips+.055*height,0,.355*width,.05,.262,mul(coat,.8),SURFACE.fabric,.97);
  if(detail>0){
    for(const side of [-1,1]){
      // Lapel edges and a shoulder seam on each side of the chest.
      g.box(side*.135*width,hips+.42*height,.152+lean*.5,.026,.26*height,.022,mul(coat,.68),SURFACE.fabric);
      g.box(side*.185*width,hips+.545*height,.06+lean*.62,.115,.024,.235,mul(coat,.86),SURFACE.fabric);
      // Torn underarm and a dark wound patch on the ribs.
      g.box(side*.228*width,hips+.30*height,.05,.018,.16*height,.16,mix(coat,[.24,.11,.09],.55),SURFACE.fabric);
    }
    const wound=tileNoise(e.phase*97|0,e.kind.length);
    if(wound>.55){
      const wy=hips+(.24+wound*.24)*height,wz=.145+lean*.5;
      g.box(0,wy,wz,.10+wound*.07,.055,.018,[.30,.12,.10],SURFACE.concrete);
      g.box(0,wy,wz+.008,.05,.024,.012,[.42,.17,.13],SURFACE.light);
    }
  }
  if(brute)g.form(0,hips+.39*height,.17+lean,.35,.17,.08,STEEL,SURFACE.paint,.82);
  if(e.kind==="soldier"){
    g.form(0,hips+.37*height,lean*.49+.18,.44*width,.42*height,.07,STEEL,SURFACE.metal,.9);
    g.form(0,hips+.58*height,lean*.49+.16,.30*width,.14*height,.06,mul(STEEL,1.2),SURFACE.paint,.9);
    g.form(0,hips+.85*height,.045+lean,.30,.16,.26,mul(STEEL,.86),SURFACE.paint,.8,.05);
    g.box(0,hips+.87*height,.17+lean,.24,.028,.02,[.9,.62,.24],SURFACE.light);
  }
  if(e.kind==="screamer"){
    const swell=.5+.5*Math.sin(time*7+e.phase);
    g.form(0,hips+.40*height,lean*.49+.13,.47*width,.44*height,.19,mul(coat,.82),SURFACE.fabric,.6);
    g.box(0,hips+.42*height,.235+lean*.5,.19,.18,.035,mul([.72,.18,.24],.8+swell*.5),SURFACE.light);
    for(let i=0;i<3;i++)g.box((i-1)*.056,hips+.42*height,.253+lean*.5,.036,.13,.012,[.16,.06,.08],SURFACE.concrete);
  }
  if(e.kind==="bloater"){
    // A bloater is all swollen belly: slow green pulses under stretched cloth.
    const swell=.5+.5*Math.sin(time*3.4+e.phase);
    g.form(0,hips+.20*height,.06+lean*.4,.56*width,.50*height,.46,mul(coat,.86+.12*swell),SURFACE.fabric,.62);
    g.form(0,hips+.22*height,.25+lean*.4,.34*width,.30*height,.16,mul([.62,.76,.32],.8+swell*.35),SURFACE.light,.7);
    for(let i=0;i<3;i++)g.box((i-1)*.1*width,hips+.14*height,.31+lean*.4,.035,.16,.012,[.36,.2,.14],SURFACE.concrete);
  }
  if(e.kind==="mute"){
    // A mute wears a hanging grey veil and a ring of dead signal lamps where a crown would be.
    g.form(0,hips+.30*height,lean*.49,.50*width,.56*height,.31,[.15,.13,.18],SURFACE.fabric,.66,lean);
    g.form(0,hips+.13*height,lean*.1,.42*width,.30*height,.29,mul([.15,.13,.18],.82),SURFACE.fabric,.8);
    for(let i=0;i<4;i++)g.box((i-1.5)*.062*width,hips+.30*height,.175+lean*.5,.03,.30*height,.02,mul([.15,.13,.18],1.5),SURFACE.fabric);
  }
  if(e.kind==="matriarch"){
    // Pale gown, a ribbed bodice and a wide high collar of bone.
    g.form(0,hips-.05*height,0,.62*width,.42*height,.44,mul(coat,1.12),SURFACE.fabric,.74);
    g.form(0,hips+.30*height,lean*.49,.42*width,.56*height,.26,mul(coat,1.25),SURFACE.fabric,.7,lean);
    g.form(0,hips+.42*height,.15+lean*.5,.26,.30,.07,[.86,.82,.76],SURFACE.concrete,.8);
    for(let i=0;i<4;i++)g.box((i-1.5)*.055,hips+.42*height,.195+lean*.5,.024,.26,.016,mul([.86,.82,.76],.8),SURFACE.concrete);
    for(const side of [-1,1])g.form(side*.20*width,hips+.63*height,lean*.6-.02,.09,.24,.16,[.82,.78,.72],SURFACE.concrete,.8);
  }

  const headY=hips+.83*height,headZ=.067+lean+stride*.036;
  g.form(0,headY-.179*height,headZ-.025,.128,.16*height,.153,mul(skin,.75),SURFACE.concrete,1);
  g.form(0,headY,headZ,.235*width,.265*height,.217,skin,SURFACE.concrete,.83,.013);
  g.form(0,headY-.092*height,headZ+.031,.168*width,.124*height,.172,mul(skin,.83),SURFACE.concrete,.71);
  g.form(0,headY+.103*height,headZ-.013,.227*width,.066*height,.217,[.26,.29,.24],SURFACE.fabric,.98);
  for(const x of [-.057,.057]){
    g.box(x*width,headY+.019*height,headZ+.109,.051,.031,.025,BLACK);
    const eye=brute?BLUE:e.kind==="matriarch"?[.84,.72,.99]:e.kind==="mute"?[.90,.93,.88]:hunter?[.92,.31,.20]:[.92,.63,.32];
    g.box(x*width,headY+.021*height,headZ+.125,.025,.012,.01,eye,SURFACE.light);
  }
  if(e.kind==="mute"){
    // Halo of broken lamps floating round the head.
    for(let i=0;i<5;i++){
      const angle=i*TAU/5+time*.9+e.phase;
      g.box(Math.cos(angle)*.215,headY+.16*height+Math.sin(time*2.3+i)*.022,headZ+Math.sin(angle)*.205,.05,.07,.05,[.33,.3,.4],SURFACE.metal);
      g.box(Math.cos(angle)*.215,headY+.20*height+Math.sin(time*2.3+i)*.022,headZ+Math.sin(angle)*.205,.02,.02,.02,[.78,.7,.95],SURFACE.light);
    }
  }
  if(e.kind==="matriarch"){
    // Bone crown: five spikes fanning up and out.
    for(let i=0;i<5;i++){
      const t=(i-2)/2,leanX=t*.09;
      g.form(leanX,headY+(.155+Math.abs(t)*.025)*height,headZ-.01+Math.abs(t)*.02,.045,.15-.05*Math.abs(t),.045,[.88,.84,.78],SURFACE.concrete,.86);
    }
  }
  g.box(0,headY-.015*height,headZ+.119,.048,.046,.043,mul(skin,1.05),SURFACE.concrete);
  g.box(0,headY-.088*height,headZ+.119,.077,.017,.018,BLACK);
  if(detail>0){
    // Jaw, cheekbones and ears give the head a skull rather than a box.
    g.form(0,headY-.116*height,headZ+.083,.155*width,.062,.155,mul(skin,.79),SURFACE.concrete,.86);
    for(const side of [-1,1]){
      g.form(side*.108*width,headY-.022*height,headZ+.052,.032,.085,.058,mul(skin,.88),SURFACE.concrete,.9);
      g.form(side*.122*width,headY-.004*height,headZ-.006,.018,.062,.038,mul(skin,.72),SURFACE.concrete,.95);
      g.box(side*.062*width,headY+.043*height,headZ+.104,.062,.018,.022,mul(skin,.66),SURFACE.concrete);
    }
    // Sunken brow ridge and a hanging jaw for the open-mouthed kinds.
    if(!brute)g.box(0,headY+.066*height,headZ+.098,.215*width,.022,.03,mul(skin,.63),SURFACE.concrete);
  }
}

// A killed zombie leaves a body lying where it fell, rather than vanishing.
// Kept deliberately cheap: a slab torso, limbs and a blood pool.
function drawCorpse(g,c,time,detail){
  const def=ENEMY_STATS[c.kind]||ENEMY_STATS.walker;
  const brute=c.kind==="brute"||c.kind==="warden",hunter=c.kind==="hunter"||c.kind==="crawler";
  const height=def.height??1;
  const width=def.width??(brute?1.19:hunter&&c.kind==="hunter"?.92:1);
  const sides=detail>=2?7:5;
  const coat=COATS[c.kind]||COATS.walker;
  const skin=[.55,.48,.37],trouser=TROUSERS;
  const age=time-c.death;
  // Sink very slightly as the body settles.
  const sink=Math.min(.03,age*.004);
  g.transform(c.x,0,c.z,c.yaw);
  // Blood pool, spread along the facing axis.
  const pool=c.pool||.4;
  g.face([-.34*pool,.008,-.5*pool],[.30*pool,.008,-.42*pool],[.40*pool,.008,.62*pool],[-.26*pool,.008,.50*pool],[.26,.07,.06],SURFACE.water);
  g.face([.05*pool,.009,.02],[.44*pool,.009,.24],[.20*pool,.009,.66],[-.02*pool,.009,.30],[.20,.05,.05],SURFACE.water);
  // Torso and hips, lying flat.
  g.form(0,.115-sink,-.03,.37*width,.20,.32,trouser,SURFACE.fabric,.95);
  g.form(0,.125-sink,.20,.45*width,.22,.48,coat,SURFACE.fabric,.80);
  g.box(0,.125-sink,.005,.36*width,.045,.26,[.17,.15,.12],SURFACE.fabric);
  // Head turned to one side.
  g.form(.05*width,.13-sink,.50,.215*width,.20,.23,skin,SURFACE.concrete,.83);
  g.form(.05*width,.20-sink,.47,.225*width,.075,.20,[.24,.22,.18],SURFACE.fabric,.95);
  if(detail>0){
    // Slack arms and legs, splayed as they fell.
    for(const side of [-1,1]){
      g.limb([side*.17*width,.12-sink,.30],[side*.38*width,.07-sink,.16],.075,.62,coat,SURFACE.fabric,sides);
      g.limb([side*.42*width,.06-sink,.16],[side*.46*width,.05-sink,-.04],.055,.7,skin,SURFACE.concrete,sides);
      g.limb([side*.09*width,.10-sink,-.14],[side*.17*width,.075-sink,-.62*height],.085,.7,trouser,SURFACE.fabric,sides);
      g.limb([side*.17*width,.075-sink,-.60*height],[side*.21*width,.055-sink,-.96*height],.062,.75,mul(trouser,.88),SURFACE.fabric,sides);
      g.box(side*.21*width,.06-sink,-1.0*height,.12,.09,.20,[.16,.15,.13],SURFACE.fabric);
    }
    // Head wound and a torn shoulder.
    g.box(.06*width,.145-sink,.55,.09,.05,.06,[.28,.10,.08],SURFACE.concrete);
    g.box(-.16*width,.19-sink,.24,.10,.09,.13,mix(coat,[.22,.10,.08],.5),SURFACE.fabric);
  }
}

function modelOptic(g,kind,y,z,aimed){
  const lens=[.15,.32,.32],trim=[.29,.34,.31];
  if(kind==="reflex"){
    g.form(0,y-.044,z,.101,.045,.143,COAL,SURFACE.metal,.92);
    g.hollowTube(0,y,z,.053,.053,.009,trim,12);
    if(!aimed)g.pipe(0,y,z-.022,.042,.007,lens,2,SURFACE.paint,12,true);
    return;
  }
  const long=kind==="precision";
  const length=long?.286:.217,radius=long?.055:.063;
  for(const dz of [-length*.27,length*.28]){
    g.form(0,y-.054,z+dz,.086,.064,.065,COAL,SURFACE.metal,1);
    g.pipe(0,y,z+dz,radius*.94,.022,trim,2,SURFACE.metal,12);
  }
  g.hollowTube(0,y,z,radius*.84,length,.014,STEEL,14);
  g.hollowTube(0,y,z-length*.46,radius,.048,.012,trim,14);
  g.hollowTube(0,y,z+length*.45,radius*1.08,.066,.009,COAL,14);
  g.pipe(0,y,z-length*.43,radius*.74,.012,lens,2,SURFACE.paint,14,true);
  g.pipe(0,y+.053,z+.009,.025,.049,COAL,1,SURFACE.metal,10,true);
  g.pipe(.056,y,z+.009,.017,.036,trim,0,SURFACE.metal,10,true);
}

const atlasImage = new Image();
atlasImage.src="environment.webp";

function compile(gl,type,source) {
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);
  gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
    const message=gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

class ImagePass {
  constructor(gl,multisample){
    this.gl=gl;
    this.multisample=multisample;
    this.program=gl.createProgram();
    gl.attachShader(this.program,compile(gl,gl.VERTEX_SHADER,`
      attribute vec2 corner;
      varying vec2 uv;
      void main(){uv=corner*.5+.5;gl_Position=vec4(corner,0.0,1.0);}
    `));
    gl.attachShader(this.program,compile(gl,gl.FRAGMENT_SHADER,`
      precision mediump float;
      varying vec2 uv;
      uniform sampler2D scene;
      uniform vec2 texel,resolveStep;
      uniform float antialias,resolveMode,sharp;
      float luminance(vec3 rgb){return dot(rgb,vec3(.299,.587,.114));}
      void main(){
        vec3 c=texture2D(scene,uv).rgb;
        if(antialias<.5&&resolveMode<.5&&sharp<.01){
          gl_FragColor=vec4(c,1.0);
          return;
        }
        vec3 n=texture2D(scene,uv+vec2(0.0,texel.y)).rgb;
        vec3 s=texture2D(scene,uv-vec2(0.0,texel.y)).rgb;
        vec3 w=texture2D(scene,uv-vec2(texel.x,0.0)).rgb;
        vec3 e=texture2D(scene,uv+vec2(texel.x,0.0)).rgb;
        float lc=luminance(c),ln=luminance(n),ls=luminance(s),lw=luminance(w),le=luminance(e);
        float minL=min(lc,min(min(ln,ls),min(lw,le)));
        float maxL=max(lc,max(max(ln,ls),max(lw,le)));
        float contrast=maxL-minL;
        bool horizontal=abs(ln+ls-2.0*lc)>abs(lw+le-2.0*lc);
        vec2 axis=horizontal?vec2(texel.x,0.0):vec2(0.0,texel.y);
        vec2 across=horizontal?vec2(0.0,texel.y):vec2(texel.x,0.0);
        vec3 average=(n+s+w+e)*.25;
        vec3 result=c;
        if(resolveMode>1.5){
          vec2 a=resolveMode>4.5?vec2(resolveStep.x*.42,resolveStep.y*.14):resolveStep*.25;
          vec2 b=resolveMode>4.5?vec2(-resolveStep.x*.14,resolveStep.y*.42):vec2(-a.x,a.y);
          result=(texture2D(scene,uv+a).rgb+texture2D(scene,uv-a).rgb)*.5;
          if(resolveMode>2.5){
            result=(result+(texture2D(scene,uv+b).rgb+texture2D(scene,uv-b).rgb)*.5)*.5;
          }
        }
        if(antialias>.5&&contrast>max(.033,maxL*.12)){
          vec3 edge=(texture2D(scene,uv+across*.46).rgb+texture2D(scene,uv-across*.46).rgb)*.5;
          float coverage=antialias>2.5?.31:antialias>1.5?.43:.58;
          if(antialias>2.5){
            vec3 shoulder=(texture2D(scene,uv+axis*.65).rgb+texture2D(scene,uv-axis*.65).rgb)*.5;
            edge=mix(edge,shoulder,.42);
          }
          result=mix(result,edge,coverage);
        }
        if(sharp>.01){
          vec3 low=min(c,min(min(n,s),min(w,e)));
          vec3 high=max(c,max(max(n,s),max(w,e)));
          result=clamp(result+(c-average)*sharp,low,high);
        }
        gl_FragColor=vec4(result,1.0);
      }
    `));
    gl.linkProgram(this.program);
    if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(this.program));
    this.corner=gl.getAttribLocation(this.program,"corner");
    this.texel=gl.getUniformLocation(this.program,"texel");
    this.antialias=gl.getUniformLocation(this.program,"antialias");
    this.scene=gl.getUniformLocation(this.program,"scene");
    this.sharp=gl.getUniformLocation(this.program,"sharp");
    this.resolveMode=gl.getUniformLocation(this.program,"resolveMode");
    this.resolveStep=gl.getUniformLocation(this.program,"resolveStep");
    this.quad=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    this.width=0;
    this.height=0;
    this.samples=0;
  }
  availableSamples(requested){
    if(!requested||!this.multisample)return 0;
    const gl=this.gl;
    if(!this.sampleCounts){
      const color=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA8,gl.SAMPLES));
      const depth=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,gl.SAMPLES));
      this.sampleCounts=color.filter(value=>value>1&&depth.includes(value));
    }
    let samples=0;
    for(const count of this.sampleCounts)if(count<=requested&&count>samples)samples=count;
    return samples;
  }
  drawTarget(){return this.samples?this.msTarget:this.target;}
  begin(width,height,samples=0){
    const gl=this.gl;
    if(this.width!==width||this.height!==height){
      this.target??=gl.createFramebuffer();
      this.color??=gl.createTexture();
      this.depth??=gl.createRenderbuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.target);
      gl.bindTexture(gl.TEXTURE_2D,this.color);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.color,0);
      gl.bindRenderbuffer(gl.RENDERBUFFER,this.depth);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,width,height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.depth);
      this.ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
      this.width=width;
      this.height=height;
    }
    if(samples&&(this.msSamples!==samples||this.msWidth!==width||this.msHeight!==height)){
      this.msTarget??=gl.createFramebuffer();
      this.msColor??=gl.createRenderbuffer();
      this.msDepth??=gl.createRenderbuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.msTarget);
      gl.bindRenderbuffer(gl.RENDERBUFFER,this.msColor);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA8,width,height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,this.msColor);
      gl.bindRenderbuffer(gl.RENDERBUFFER,this.msDepth);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.DEPTH_COMPONENT16,width,height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.msDepth);
      this.msReady=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
      this.msWidth=width;this.msHeight=height;this.msSamples=samples;
    }
    this.samples=samples;
    const ready=this.ready&&(!samples||this.msReady);
    gl.bindFramebuffer(gl.FRAMEBUFFER,ready?this.drawTarget():null);
    return ready;
  }
  releaseMultisample(){
    if(!this.msTarget)return;
    const gl=this.gl;
    gl.deleteFramebuffer(this.msTarget);
    gl.deleteRenderbuffer(this.msColor);
    gl.deleteRenderbuffer(this.msDepth);
    this.msTarget=this.msColor=this.msDepth=null;
    this.msSamples=this.samples=0;
  }
  releaseTargets(){
    this.releaseMultisample();
    if(!this.target)return;
    const gl=this.gl;
    gl.deleteFramebuffer(this.target);
    gl.deleteTexture(this.color);
    gl.deleteRenderbuffer(this.depth);
    this.target=this.color=this.depth=null;
    this.width=this.height=0;
  }
  resolve(){
    const gl=this.gl;
    if(this.samples){
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.msTarget);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.target);
      gl.blitFramebuffer(0,0,this.width,this.height,0,0,this.width,this.height,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    }
  }
  present(output,fsr){
    const {screenWidth:width,screenHeight:height,mode,sharpness}=output;
    const gl=this.gl;
    this.resolve();
    if(fsr){
      fsr.present(this.color,this.width,this.height,sharpness);
      return;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,width,height);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,this.color);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);
    gl.enableVertexAttribArray(this.corner);
    gl.vertexAttribPointer(this.corner,2,gl.FLOAT,false,0,0);
    gl.uniform1i(this.scene,0);
    gl.uniform2f(this.texel,1/this.width,1/this.height);
    gl.uniform2f(this.resolveStep,1/width,1/height);
    gl.uniform1f(this.antialias,mode.edge||0);
    gl.uniform1f(this.resolveMode,mode.resolve||0);
    gl.uniform1f(this.sharp,sharpness);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.DEPTH_TEST);
  }
}

function addArenaStructure(g,spec,tall){
  switch(spec.style){
    case "pump": {
      const copper=[.68,.28,.13],iron=[.29,.33,.32];
      for(const [x,z] of spec.equipment){
        g.form(x,.33,z,1.15,.68,1.16,iron,SURFACE.metal,1);
        g.pipe(x,2.78,z,.38,5.1,copper,1,SURFACE.paint,14,true);
        for(const y of [.71,1.95,3.39,4.7])g.pipe(x,y,z,.43,.13,mul(copper,.77),1,SURFACE.metal,12);
        g.pipe(x+.48,.74,z,.28,1.02,iron,0,SURFACE.metal,12,true);
        g.pipe(x+.97,.74,z,.20,.09,[.35,.68,.63],0,SURFACE.light,10,true);
        g.pipe(x+.63,5.23,z,.37,1.32,copper,0,SURFACE.paint,12,true);
      }
      for(const x of [4.42,5.50,6.58]){
        g.form(x,1.26,9.92,1.02,2.8,.23,[.31,.37,.36],SURFACE.concrete,1);
        g.face([x-.44,-.76,9.74],[x+.44,-.76,9.74],[x+.44,2.67,9.80],[x-.44,2.67,9.80],[.45,.69,.72],SURFACE.water);
        g.box(x,2.7,9.82,.99,.17,.36,iron,SURFACE.metal);
      }
      for(const x of [4.16,5.5,6.84])g.box(x,3.02,9.88,.065,.57,.08,iron,SURFACE.metal);
      g.box(5.50,3.27,9.88,2.76,.063,.065,[.87,.60,.19],SURFACE.paint);
      break;
    }
    case "foundry": {
      g.transform(9.75,0,19.76,Math.PI);
      drawLandmark(g,"furnace",spec,tall,1);
      g.pipe(0,1.18,.198,.44,.052,[.98,.41,.10],2,SURFACE.light,14,true);
      g.pipe(-.06,1.15,.231,.29,.028,[1,.68,.25],2,SURFACE.light,12,true);
      g.transform(0,0,0);
      g.box(10.5,4.54,15.1,7.1,.39,.40,[.62,.36,.18],SURFACE.paint);
      for(const x of [10.38,10.62]){
        g.pipe(x,3.5,15.1,.03,1.68,STEEL,1,SURFACE.metal,6);
        for(const y of [2.8,3.1,3.4,3.7,4.0])g.pipe(x,y,15.1,.06,.055,[.49,.46,.40],1,SURFACE.metal,6);
      }
      g.form(10.5,2.30,15.1,.83,.78,.77,[.44,.36,.27],SURFACE.concrete,.77);
      g.pipe(10.5,2.69,15.1,.44,.11,[.34,.34,.32],1,SURFACE.metal,12,true);
      for(const x of [9.40,11.76]){
        g.box(x,.012,16.9,.071,.019,4.5,[.60,.39,.21],SURFACE.metal);
      }
      break;
    }
    case "relay": {
      const facade=[.37,.46,.49];
      for(const [start,end] of [[9.1,11.82],[13.04,17.84]]){
        const width=end-start,x=(start+end)*.5;
        g.box(x,.86,10.5,width,1.72,.29,facade,SURFACE.concrete);
        g.box(x,2.57,10.48,width+.17,.35,1.20,facade,SURFACE.concrete);
        g.box(x,4.45,10.48,width+.22,.28,1.29,facade,SURFACE.concrete);
        for(let lx=start+.25;lx<end;lx+=.90){
          g.box(lx,3.48,10.70,.65,1.30,.07,[.14,.52,.59],SURFACE.light);
          g.box(lx-.365,3.48,10.79,.07,1.51,.14,STEEL,SURFACE.metal);
          g.box(lx,3.47,10.79,.68,.041,.12,[.27,.40,.43],SURFACE.metal);
        }
        g.box(x,2.34,10.98,width,.067,.15,[.39,.94,.99],SURFACE.light);
      }
      for(const dx of [-.72,.72])for(const dz of [-.65,.65]){
        g.limb([11+dx,-.52,21.3+dz],[11+dx*.30,7.8,21.3+dz*.30],.072,.77,STEEL,SURFACE.metal,7);
      }
      for(const y of [1.2,2.9,4.65,6.4]){
        const extent=1.55-y*.14;
        g.box(11,y,21.3,extent,.105,extent,[.32,.36,.38],SURFACE.metal);
      }
      g.pipe(11,8.1,21.3,.087,1.8,STEEL,1,SURFACE.metal,7);
      g.box(11,8.94,21.3,.15,.21,.15,[.92,.30,.23],SURFACE.light);
      break;
    }
    case "dock": {
      const ox=15.33,oz=4.08;
      g.form(ox,.15,oz,7.03,1.36,1.68,[.43,.21,.16],SURFACE.paint,1.13);
      g.form(ox,1.47,oz,7.13,1.38,2.03,[.27,.34,.35],SURFACE.metal,1.03);
      g.form(ox,2.21,oz,7.18,.16,2.09,[.55,.53,.42],SURFACE.metal,1);
      for(const side of [-1,1]){
        g.face([10.77,-.49,oz],[11.8,-.49,oz+side*.84],[11.8,.83,oz+side*.90],[10.12,.83,oz],[.43,.21,.16],SURFACE.paint);
        g.face([10.12,.83,oz],[11.8,.83,oz+side*.90],[11.8,2.23,oz+side*1.02],[9.93,2.23,oz],[.32,.41,.41],SURFACE.metal);
      }
      const tip=[9.93,2.23,oz],port=[11.8,2.23,oz-1.02],starboard=[11.8,2.23,oz+1.02];
      g.face(tip,port,starboard,starboard,[.55,.53,.42],SURFACE.metal);
      for(const x of [11.3,13.2,15.1,17.0]){
        g.pipe(x,1.81,5.14,.141,.08,[.42,.48,.43],2,SURFACE.metal,10,true);
        g.pipe(x,1.81,5.19,.085,.033,[.065,.12,.14],2,SURFACE.light,10,true);
      }
      for(const x of [10.85,18.4]){
        g.form(x,2.71,4.56,.26,.96,.24,[.82,.58,.22],SURFACE.paint,1);
      }
      g.box(14.63,3.15,4.56,7.8,.079,.09,[.87,.65,.25],SURFACE.paint);
      g.box(14.5,4.80,7.85,10.7,.45,.39,[.74,.48,.16],SURFACE.paint);
      g.box(14.5,5.08,7.85,10.7,.095,.60,STEEL,SURFACE.metal);
      g.pipe(16.3,4.11,7.85,.045,1.04,STEEL,1,SURFACE.metal,6);
      g.pipe(16.3,3.55,7.85,.19,.11,RUST,2,SURFACE.metal,10,true);
      for(const z of [6.42,9.28])g.box(14.4,.016,z,10.3,.026,.058,[.82,.64,.24],SURFACE.paint);
      break;
    }
    case "lunar":
      for(const z of [3.65,5.35,6.95]){
        g.pipe(10.3,.62,z,.05,2.0,[.51,.57,.68],1,SURFACE.metal,8);
        g.face([9.2,1.56,z-.5],[11.4,1.33,z-.5],[11.4,1.33,z+.5],[9.2,1.56,z+.5],[.17,.29,.59],SURFACE.metal);
      }
      for(const z of [9.1,10.8,12.55]){
        g.box(11.48,2.87,z,4.91,.26,.20,[.58,.65,.74],SURFACE.metal);
        g.box(11.48,2.72,z,3.50,.034,.083,[.66,.79,1],SURFACE.light);
      }
      break;
    case "redoubt":
      for(const z of [5.65,7.05,8.52]){
        g.form(7.5,tall-.19,z,8.8,.34,.46,[.48,.43,.30],SURFACE.concrete,1);
      }
      for(const x of [5.03,10.01]){
        g.pipe(x,2.47,6.33,.12,4.95,RUST,2,SURFACE.metal,8,true);
      }
      break;
    case "ward":
      for(const z of [4.65,6.5,8.6,10.2]){
        g.box(4.8,2.94,z,1.52,.12,.19,[.34,.46,.42],SURFACE.metal);
        g.box(4.8,2.865,z,1.38,.04,.12,[.76,1,.88],SURFACE.light);
      }
      break;
    case "marsh":
      for(const z of [3.8,4.7]){
        g.box(5.5,2.84,z,6.95,.22,.19,WOOD,SURFACE.wood);
      }
      for(const [x,z] of [[9.4,7.55],[10.9,9.95],[4.23,10.1],[11.7,13.2],[13.0,11.6],[7.55,20.4]]){
        g.limb([x,-.59,z],[x+.27,3.21,z-.07],.23,.72,[.18,.25,.17],SURFACE.wood,7);
        g.limb([x+.14,1.73,z],[x-.62,2.77,z+.23],.075,.38,[.22,.31,.18],SURFACE.wood,6);
        g.form(x+.26,3.14,z,1.45,.62,1.27,[.21,.37,.21],SURFACE.wood,.37,.20);
      }
      break;
    case "works":
      for(const x of [10.9,15.05]){
        g.box(x,.015,13.3,.12,.024,7.1,[.49,.54,.58],SURFACE.metal);
        g.box(x+.20,.014,13.3,.065,.021,7.1,[.91,.62,.17],SURFACE.paint);
      }
      for(const z of [11.75,14.8]){
        g.form(14.5,3.24,z,12.64,.36,.38,[.83,.53,.13],SURFACE.paint,1);
        g.box(14.5,3.42,z,12.64,.08,.54,STEEL,SURFACE.metal);
        g.box(14.5,3.01,z,4.1,.039,.17,[1,.65,.26],SURFACE.light);
      }
      g.pipe(14.45,2.68,14.8,.035,.70,STEEL,1,SURFACE.metal,8,true);
      g.pipe(14.45,2.23,14.8,.155,.12,RUST,2,SURFACE.metal,12,true);
      break;
  }
}

const FLOOR_FINISH={
  concrete:[SURFACE.concrete,[.40,.41,.43]],
  deck:[SURFACE.metal,[.48,.57,.67]],
  ceramic:[SURFACE.tile,[.56,.64,.61]],
  wood:[SURFACE.wood,[.56,.36,.19]],
  boardwalk:[SURFACE.wood,[.58,.41,.24]],
  pavers:[SURFACE.concrete,[.54,.62,.52]],
  coastwalk:[SURFACE.concrete,[.40,.46,.48]],
  lunarDust:[SURFACE.concrete,[.66,.67,.70]],
  gravel:[SURFACE.concrete,[.53,.44,.33]],
  shallows:[SURFACE.water,[.16,.29,.20]]
};

// Deterministic per-tile jitter so wear never changes between frames.
function tileNoise(seed,salt){
  let n=(seed*2654435761+salt*40503)>>>0;
  n^=n>>>15;n=Math.imul(n,2246822519)>>>0;
  n^=n>>>13;return (n>>>0)/4294967296;
}

function addFloor(g,x,z,kind,spec,seed,detail=0){
  if(kind==="grate"){
    const steel=[.41,.47,.49];
    for(let i=0;i<6;i++){
      const px=x+.085+i*.166;
      g.face([px-.028,0,z],[px+.028,0,z],[px+.028,0,z+1],[px-.028,0,z+1],steel,SURFACE.metal);
    }
    for(const dz of [.04,.51,.96]){
      g.box(x+.5,-.035,z+dz,1,.069,.059,mul(steel,.8),SURFACE.metal);
    }
    // Cross-braces and bolt heads read as a fabricated walkway up close.
    if(detail>0){
      for(let i=0;i<3;i++){
        const px=x+.17+i*.33;
        g.face([px,0,z],[px+.016,0,z],[px+.016,0,z+1],[px,0,z+1],mul(steel,.72),SURFACE.metal);
      }
      for(const bx of [.06,.94])for(const bz of [.06,.94]){
        g.pipe(x+bx,.008,z+bz,.017,.012,mul(steel,1.2),1,SURFACE.metal,6,true);
      }
    }
    g.face([x,-.80,z],[x+1,-.80,z],[x+1,-.80,z+1],[x,-.80,z+1],[.13,.27,.25],SURFACE.water);
    return;
  }
  if(kind==="checker"){
    for(let row=0;row<2;row++)for(let col=0;col<2;col++){
      const px=x+col*.5,pz=z+row*.5;
      const hue=(row+col)%2?[.18,.26,.24]:[.72,.76,.69];
      g.face([px,0,pz],[px+.5,0,pz],[px+.5,0,pz+.5],[px,0,pz+.5],hue,SURFACE.tile);
      if(detail>0&&tileNoise(seed,row*2+col)>.74){
        // Scuffed or chipped square.
        const wear=tileNoise(seed,row*3+col+7)*.5+.2;
        g.face([px+.06,0,pz+.06],[px+.06+wear*.34,0,pz+.11],[px+.12+wear*.3,0,pz+.06+wear*.36],[px+.09,0,pz+.29],[.20,.22,.20],SURFACE.tile);
      }
    }
    return;
  }
  const [surface,color]=FLOOR_FINISH[kind]||[SURFACE.floor,spec.floor];
  const y=kind==="shallows"?.035:0;
  const base=mul(color,.91+seed*.014);
  g.face([x,y,z],[x+1,y,z],[x+1,y,z+1],[x,y,z+1],base,surface);
  if(kind==="boardwalk"){
    for(const dz of [.23,.49,.75])g.box(x+.5,.002,z+dz,.995,.008,.023,[.17,.13,.08],SURFACE.wood);
    if(detail>0){
      // Board end-joints and nail heads.
      for(const dz of [.36,.62])g.box(x+.5,.005,z+dz,.044,.006,.9,[.11,.085,.05],SURFACE.wood);
      for(const dz of [.12,.48,.84]){
        g.pipe(x+.12,.004,z+dz,.011,.008,[.30,.29,.26],1,SURFACE.metal,5,true);
        g.pipe(x+.88,.004,z+dz,.011,.008,[.30,.29,.26],1,SURFACE.metal,5,true);
      }
    }
    return;
  }
  if(detail>0){
    // Slab seams: a real floor is laid in panels, not one poured sheet.
    const seam=mul(base,.66),groove=.012;
    g.box(x+.5,y+.0015,z+groove,1,.003,groove*.9,seam,SURFACE.concrete);
    g.box(x+groove,y+.0015,z+.5,groove*.9,.003,1,seam,SURFACE.concrete);
    const panels=detail>1?2:1;
    if(panels>1){
      g.box(x+.5,y+.0015,z+.5,1,.0025,groove*.7,mul(base,.78),SURFACE.concrete);
      g.box(x+.5,y+.0015,z+.5,groove*.7,.0025,1,mul(base,.78),SURFACE.concrete);
    }
    // Grime and pitting in a stable spot per tile.
    for(let i=0;i<(detail>1?3:2);i++){
      const n1=tileNoise(seed,i*5+1),n2=tileNoise(seed,i*5+2),n3=tileNoise(seed,i*5+3);
      if(n1<.42)continue;
      const w=.09+n2*.24,h=.06+n3*.2;
      const px=x+.08+n2*.74,pz=z+.08+n3*.74;
      g.face([px,y+.0022,pz],[px+w,y+.0022,pz],[px+w,y+.0022,pz+h],[px,y+.0022,pz+h],mul(base,.72+n1*.1),SURFACE.floor);
    }
  }
  if(detail>1){
    // Small debris: bolts, glass, spent casing brass.
    const n=tileNoise(seed,41);
    if(n>.62){
      const px=x+.14+n*.6,pz=z+.2+tileNoise(seed,42)*.55;
      const metal=n>.86?[.62,.52,.29]:[.40,.41,.40];
      g.box(px,y+.004,pz,.055,.008,.031,metal,SURFACE.metal);
      g.box(px+.07,y+.003,pz+.05,.031,.006,.019,mul(metal,.8),SURFACE.metal);
    }
  }
  if(detail>2){
    // Ultra adds a bevelled edge to every slab and a scatter of fine rubble.
    // Cheap geometry, but it stops the floor reading as a single flat sheet.
    const bev=mul(base,1.13);
    const e=.014;
    g.face([x,y,z],[x+1,y,z],[x+1,y+e,z],[x,y+e,z],bev,surface);
    g.face([x,y+e,z+1],[x+1,y+e,z+1],[x+1,y,z+1],[x,y,z+1],mul(bev,.86),surface);
    for(let i=0;i<3;i++){
      const n1=tileNoise(seed,i+61),n2=tileNoise(seed,i+71);
      if(n1<.5)continue;
      const px=x+.06+n2*.84,pz=z+.06+tileNoise(seed,i+81)*.84;
      g.box(px,y+.006,pz,.022+n1*.03,.007,.017+n1*.024,mul(base,1.25),surface);
    }
  }
}

function addArenaHorizon(g,spec){
  if(!spec.horizon)return;
  const [low,high]=spec.horizon;
  const bottom=-16,top=30;
  const vertices=[[-26,-26],[-26,49],[49,49],[49,-26]];
  for(let face=0;face<4;face++){
    const [ax,az]=vertices[face],[bx,bz]=vertices[(face+1)%4];
    g.vertex([ax,bottom,az],low,SURFACE.sky,0);
    g.vertex([bx,bottom,bz],low,SURFACE.sky,0);
    g.vertex([bx,top,bz],high,SURFACE.sky,0);
    g.vertex([bx,top,bz],high,SURFACE.sky,0);
    g.vertex([ax,top,az],high,SURFACE.sky,0);
    g.vertex([ax,bottom,az],low,SURFACE.sky,0);
  }
  g.face([-26,top,-26],[-26,top,49],[49,top,49],[49,top,-26],high,SURFACE.sky);
  g.face([-26,bottom,-26],[-26,bottom,49],[49,bottom,49],[49,bottom,-26],low,SURFACE.sky);
  const marsh=spec.style==="marsh";
  const lunar=spec.style==="lunar";
  const ground=marsh?[.16,.31,.22]:lunar?[.37,.38,.41]:[.23,.23,.21];
  const sea=marsh||spec.style==="dock"||spec.style==="relay";
  const base=sea?-.60:-1.48;
  g.face([-26,base,-26],[49,base,-26],[49,base,49],[-26,base,49],ground,sea?SURFACE.water:SURFACE.concrete);
  for(let i=0;i<16;i++){
    const [ax,az]=vertices[i%4],[bx,bz]=vertices[(i%4+1)%4];
    const u=.14+(i>>2)*.23;
    const x=(ax+(bx-ax)*u)*.45+6,z=(az+(bz-az)*u)*.45+6;
    const height=(lunar?4.4:2.8)+(i%5)*.78;
    if(marsh){
      g.pipe(x,height*.35,z,.22,height*.80,[.16,.21,.15],1,SURFACE.wood,6);
      g.form(x,height*.80,z,3.1,height*.58,2.6,[.16,.31,.23],SURFACE.wood,.42);
    }else{
      g.form(x,height*.37-.52,z,6.1,height,6.5,mul(ground,.89+(i%4)*.14),SURFACE.concrete,.25);
    }
  }
  if(lunar){
    g.pipe(6,9,42,3.15,.14,[.36,.62,.88],2,SURFACE.sky,24,true);
    g.pipe(5.19,9.7,41.91,1.52,.08,[.51,.77,.74],2,SURFACE.sky,16,true);
    for(let i=0;i<25;i++){
      const x=-18+(i*89)%62,y=3.5+(i*13)%23;
      g.box(x,y,44,.065,.065,.055,[.65,.72,.84],SURFACE.sky);
    }
  }
}

function bakeBounce(map,level){
  const {size,cells,spec}=map,resolution=size*2;
  const field=new Float32Array(resolution*resolution);
  const open=(x,z)=>cells[Math.floor(z)*size+Math.floor(x)]>0;
  for(let j=0;j<resolution;j++)for(let i=0;i<resolution;i++){
    const x=(i+.5)*.5,z=(j+.5)*.5;
    if(!open(x,z))continue;
    let energy=0;
    for(const [lx,lz] of spec.lamps){
      const dx=lx-x,dz=lz-z,distance=dx*dx+dz*dz;
      if(distance>30)continue;
      const samples=Math.max(2,Math.ceil(Math.sqrt(distance)*3));
      let visible=true;
      for(let k=1;k<samples;k++){
        if(!open(x+dx*k/samples,z+dz*k/samples)){visible=false;break;}
      }
      if(visible)energy+=1/(3.5+distance*1.65);
    }
    field[j*resolution+i]=Math.min(.48,energy*(level==="high"?1.68:1.06));
  }
  return (x,z)=>{
    const u=clamp(x*2-.5,0,resolution-1.001),v=clamp(z*2-.5,0,resolution-1.001);
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    const row=j*resolution+i;
    return (field[row]*(1-a)+field[row+1]*a)*(1-b)+
      (field[row+resolution]*(1-a)+field[row+resolution+1]*a)*b;
  };
}

// The ray pass uses a conservative arena proxy. Walls and bulkheads come
// from the collision grid, while the texture also carries lamp irradiance.
function packRayGrid(map){
  const {size,cells,spec,doorsAt}=map;
  const pixels=new Uint8Array(size*size*4);
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    const cell=z*size+x,index=cell*4;
    pixels[index]=cells[cell]===0&&!map.voids.has(cell)?255:
      cells[cell]===2&&!doorsAt[cell]?.open?128:0;
    pixels[index+1]=TERRAIN[terrainAt(map,x+.5,z+.5)].outdoor?255:0;
    let light=0,emissive=0;
    for(const [lx,lz] of spec.lamps){
      const distance=(lx-x-.5)**2+(lz-z-.5)**2;
      light+=1/(1+distance*.55);
      if(Math.floor(lx)===x&&Math.floor(lz)===z)emissive=255;
    }
    pixels[index+2]=Math.round(Math.min(1,light*.65)*255);
    pixels[index+3]=emissive;
  }
  return pixels;
}

const RAY_RECONSTRUCTION = `
  uniform sampler2D rayGrid;
  uniform float rayGridSize,rayCeiling;
  uniform vec3 rayWall,raySky;
  uniform vec3 rayFixtures[16];
  uniform int rayFixtureCount;
  uniform float rayShadows;
  uniform vec2 atlasTexel;
  float fixtureVisibility(vec3 origin,vec3 target){
    vec3 delta=target-origin;
    vec2 cell=floor(origin.xz);
    vec2 stepDir=sign(delta.xz);
    vec2 travel=1.0/max(abs(delta.xz),vec2(.0001));
    vec2 side=mix(fract(origin.xz),1.0-fract(origin.xz),step(vec2(0.0),stepDir))*travel;
    for(int hop=0;hop<14;hop++){
      float edge=min(side.x,side.y);
      if(edge>=1.0)return 1.0;
      if(side.x<side.y){side.x+=travel.x;cell.x+=stepDir.x;}
      else{side.y+=travel.y;cell.y+=stepDir.y;}
      if(any(lessThan(cell,vec2(0.0)))||any(greaterThanEqual(cell,vec2(rayGridSize))))return 0.0;
      vec4 info=texture(rayGrid,(cell+.5)/rayGridSize);
      float height=origin.y+edge*delta.y;
      if(info.r>.25&&height>=0.0&&height<(info.r<.75?2.36:rayCeiling))return 0.0;
    }
    return 1.0;
  }
  vec3 fixtureLight(vec3 origin,vec3 normal,vec3 viewDir,float polish){
    float diffuse=0.0,specular=0.0,unoccluded=0.0;
    for(int i=0;i<16;i++){
      if(i>=rayFixtureCount)break;
      vec3 center=rayFixtures[i];
      vec3 delta=center-origin;
      float d2=dot(delta,delta);
      if(d2>58.0||d2<.005)continue;
      vec3 lightDir=delta*inversesqrt(d2);
      float cosine=max(dot(normal,lightDir),0.0);
      if(cosine<.005)continue;
      float fade=1.0-smoothstep(34.0,58.0,d2);
      float energy=fade/(1.0+d2*.36);
      float visibility=1.0;
      if(rayShadows>.5){
        // Two points across the fixture retain a penumbra with less ray work.
        vec3 span=vec3(.24,0.0,.06);
        visibility=(fixtureVisibility(origin,center-span)+fixtureVisibility(origin,center+span))*.5;
      }
      float lambert=energy*cosine;
      unoccluded+=lambert;
      diffuse+=lambert*visibility;
      vec3 bisector=lightDir+viewDir;
      float halfCos=max(dot(normal,bisector)*inversesqrt(max(dot(bisector,bisector),.001)),0.0);
      specular+=pow(halfCos,mix(12.0,42.0,polish))*energy*visibility*polish;
    }
    return vec3(diffuse,specular,unoccluded);
  }
  vec3 reliefNormal(vec3 n,vec2 at,vec2 lo,vec2 hi,float strength){
    vec2 dx=vec2(atlasTexel.x,0.0),dy=vec2(0.0,atlasTexel.y);
    vec3 lumaWeights=vec3(.299,.587,.114);
    float gx=dot(texture(atlas,clamp(at+dx,lo,hi)).rgb-texture(atlas,clamp(at-dx,lo,hi)).rgb,lumaWeights);
    float gy=dot(texture(atlas,clamp(at+dy,lo,hi)).rgb-texture(atlas,clamp(at-dy,lo,hi)).rgb,lumaWeights);
    vec3 a=abs(n);
    vec3 u=a.x>a.y&&a.x>a.z?vec3(0,0,1):vec3(1,0,0);
    vec3 v=a.y>=a.x&&a.y>=a.z?vec3(0,0,1):vec3(0,-1,0);
    vec3 slope=u*gx+v*gy;
    return normalize(n-strength*(slope-n*dot(slope,n)));
  }
  vec3 traceRadiance(vec3 origin,vec3 direction){
    vec2 stepDir=sign(direction.xz);
    vec2 cell=floor(origin.xz);
    vec2 travel=1.0/max(abs(direction.xz),vec2(.0001));
    vec2 side=(mix(fract(origin.xz),1.0-fract(origin.xz),step(vec2(0.0),stepDir)))*travel;
    float t=0.0;
    float floorHit=direction.y<-.0001?-origin.y/direction.y:10000.0;
    float ceilingHit=direction.y>.0001?(rayCeiling-origin.y)/direction.y:10000.0;
    vec4 previous=vec4(0.0);
    for(int hop=0;hop<14;hop++){
      if(any(lessThan(cell,vec2(0.0)))||any(greaterThanEqual(cell,vec2(rayGridSize))))break;
      vec4 info=texture(rayGrid,(cell+.5)/rayGridSize);
      float y=origin.y+direction.y*t;
      float wallHeight=info.r<.75?2.36:mix(rayCeiling,1.1,previous.g);
      if(hop>0&&info.r>.25&&y>=0.0&&y<wallHeight){
        vec3 wall=rayWall*(.25+previous.b*.68)*mix(vec3(.8),rayTint,.55);
        return mix(wall,raySky,clamp(t*.045,0.0,.76));
      }
      float edge=min(side.x,side.y);
      if(floorHit>t&&floorHit<=edge)
        return rayWall*(.20+info.b*.38);
      if(info.g<.5&&ceilingHit>t&&ceilingHit<=edge){
        vec2 local=fract(origin.xz+direction.xz*ceilingHit)-.5;
        float fixture=info.a*exp(-dot(local,local)*15.0);
        return rayWall*(.27+info.b*.42)+rayTint*fixture*1.3;
      }
      if(edge>10.0||y>rayCeiling+.1&&direction.y>0.0)break;
      previous=info;
      if(side.x<side.y){t=side.x;side.x+=travel.x;cell.x+=stepDir.x;}
      else{t=side.y;side.y+=travel.y;cell.y+=stepDir.y;}
    }
    return raySky;
  }
  vec3 reconstructedLight(vec3 normal,float roughness){
    vec3 incoming=normalize(worldPoint-rayEye);
    vec3 reflected=reflect(incoming,normal);
    vec3 axis=abs(reflected.y)>.9?vec3(1,0,0):vec3(0,1,0);
    vec3 tangent=normalize(cross(axis,reflected))*roughness;
    vec3 origin=worldPoint+normal*.024;
    // Spatially integrate a roughness cone. No previous-frame color is sampled.
    vec3 radiance=traceRadiance(origin,reflected)*.50;
    radiance+=traceRadiance(origin,normalize(reflected+tangent))*.25;
    radiance+=traceRadiance(origin,normalize(reflected-tangent))*.25;
    float grazing=pow(1.0-clamp(dot(-incoming,normal),0.0,1.0),4.0);
    return radiance*mix(.25,.85,grazing);
  }
`;

function animationProgress(time,started,duration,fallback=0){
  return started===undefined?fallback:clamp((time-started)/duration,0,1);
}

class Renderer {
  constructor(canvas) {
    this.canvas=canvas;
    const contextOptions={antialias:false,alpha:false,depth:true,powerPreference:desktopBuild?"high-performance":"low-power"};
    const modern=canvas.getContext("webgl2",contextOptions);
    const gl=modern||canvas.getContext("webgl",contextOptions);
    if(!gl) throw new Error("WebGL is unavailable");
    this.gl=gl;
    const viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
    this.targetLimit=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),
      gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),viewport[0],viewport[1]);
    this.webgl2=Boolean(modern);
    this.multisample=Boolean(modern&&typeof gl.renderbufferStorageMultisample==="function");
    const vertexSource=`
      attribute vec3 position;
      attribute vec3 color;
      attribute float material;
      attribute vec2 texCoord;
      uniform vec3 camera, right, up, forward;
      uniform vec2 zoom;
      varying vec3 shade, viewPosition, worldPoint;
      varying vec2 uv;
      varying float mat;
      void main(){
        vec3 diff=position-camera;
        vec3 rel=vec3(dot(diff,right),dot(diff,up),dot(diff,forward));
        // Keep the whole outdoor enclosure within the ~113 unit far clip.
        gl_Position=vec4(rel.xy*zoom,rel.z*1.00075-.085,rel.z);
        shade=color;mat=material;viewPosition=rel;uv=texCoord;worldPoint=position;
      }`;
    const fragmentSource=`
      precision mediump float;
      varying vec3 shade, viewPosition, worldPoint;
      varying vec2 uv;
      varying float mat;
      uniform sampler2D atlas;
      uniform vec3 fog;
      uniform float flash, lamp, materialDetail, wetHighlights, rayMode, waterTime;
      uniform vec3 rayEye, rayLampA, rayLampB, rayTint;
      float reflection(vec3 ray,vec3 source){
        vec3 delta=source-worldPoint;
        float lobe=max(dot(ray,normalize(delta)),0.0);
        return pow(lobe,32.0)/(1.0+dot(delta,delta)*.08);
      }
      #ifdef RECONSTRUCT_RAYS
      ${RAY_RECONSTRUCTION}
      #endif
      void main() {
        float tile=floor(mat+.1);
        #ifdef RECONSTRUCT_RAYS
        // Take derivatives before any per-material branch so tile edges get valid normals.
        vec3 faceNormal=cross(dFdx(worldPoint),dFdy(worldPoint));
        #endif
        if(tile==10.0){
          gl_FragColor=vec4(shade,1.0);
          return;
        }
        if(tile==9.0){
          vec2 p=worldPoint.xz+vec2(0.0,worldPoint.y);
          float a=sin(p.x*12.0+p.y*4.2-waterTime*2.1);
          float b=sin(p.y*16.0-p.x*3.4+waterTime*1.4);
          float ripple=a*.5+b*.5;
          float reflection=pow(max(0.0,ripple),6.0)*.16;
          float mist=1.0-exp(-max(viewPosition.z,0.0)*.033);
          vec3 water=shade*(.94+.16*ripple)+vec3(.45,.58,.59)*reflection;
          #ifdef RECONSTRUCT_RAYS
          if(rayMode>.5&&viewPosition.z<13.0){
            vec3 waterNormal=normalize(vec3(.10*cos(p.x*12.0+p.y*4.2-waterTime*2.1),1.0,.082*cos(p.y*16.0-p.x*3.4+waterTime*1.4)));
            vec3 viewDir=normalize(rayEye-worldPoint);
            vec3 light=fixtureLight(worldPoint+vec3(0,.035,0),waterNormal,viewDir,.74);
            float weight=1.0-smoothstep(9.0,13.0,viewPosition.z);
            float blocked=max(0.0,light.z-light.x);
            water=mix(water,water*(1.0-min(blocked*.85,.38))+
              reconstructedLight(waterNormal,.18)*.58+rayTint*light.y*.72,weight);
          }
          #endif
          gl_FragColor=vec4(mix(water,fog,mist),1.0);
          return;
        }
        if(tile==8.0){
          gl_FragColor=vec4(shade,uv.x);
          return;
        }
        vec2 tileOrigin=vec2(mod(tile,4.0),floor(tile*.25));
        vec2 at=(tileOrigin+.004+fract(uv)*.992)*vec2(.25,.5);
        vec3 tex=texture2D(atlas,at).rgb;
        float depth=max(viewPosition.z,.02);
        float haze=1.0-exp(-depth*.039);
        vec2 beam=viewPosition.xy/max(.7,depth);
        beam.y+=.06;
        float cone=max(0.0,1.0-dot(beam,beam)*6.0);
        float spill=lamp*cone*cone/(1.0+depth*depth*.072);
        float muzzle=flash/(1.0+depth*depth*.27);
        vec3 surface=shade*mix(vec3(.96),tex*1.39,materialDetail);
        vec3 base=surface*(1.0+spill*.74+muzzle*.8)+vec3(.013,.014,.016)*spill;
        if(tile==2.0&&wetHighlights>.5){
          float grazing=1.0-min(1.0,abs(viewPosition.y)/depth*3.0);
          float wet=max(tex.r-.49,0.0)*grazing*(.11+spill*.27);
          base+=wet*vec3(.93,.87,.75);
        }
        #ifdef RECONSTRUCT_RAYS
        if(rayMode>.5&&depth<13.0&&tile!=3.0&&dot(faceNormal,faceNormal)>1e-14){
          vec3 normal=normalize(faceNormal);
          vec3 viewDir=normalize(rayEye-worldPoint);
          if(dot(normal,viewDir)<0.0)normal=-normal;
          bool reflective=tile==0.0||tile==2.0||tile==6.0;
          float polish=tile==0.0?.68:(tile==6.0?.50:(tile==2.0?mix(.16,.47,smoothstep(.34,.73,tex.r)):.10));
          float detail=1.0-smoothstep(5.0,14.0,depth);
          vec2 tileSize=vec2(.25,.5);
          vec2 lo=(tileOrigin+.004)*tileSize,hi=(tileOrigin+.996)*tileSize;
          vec3 relief=reliefNormal(normal,at,lo,hi,detail*(reflective?1.10:1.5));
          vec3 light=fixtureLight(worldPoint+normal*.035,relief,viewDir,polish);
          float blocked=max(0.0,light.z-light.x);
          vec3 shaded=base*(1.0-min(blocked*1.22,.52));
          shaded+=surface*rayTint*min(light.x*.95,.95);
          shaded+=rayTint*min(light.y*.76,.55);
          if(reflective)shaded+=reconstructedLight(relief,mix(.30,.077,polish))*polish*.76;
          // Retain bright highlights without clipping their color channels.
          vec3 excess=max(shaded-vec3(.72),vec3(0.0));
          shaded=min(shaded,vec3(.72))+excess/(1.0+excess*2.4);
          base=mix(base,shaded,1.0-smoothstep(9.0,13.0,depth));
        }
        #else
        if(tile==2.0&&rayMode>.5){
          vec3 viewRay=normalize(worldPoint-rayEye);
          vec3 bounce=reflect(viewRay,vec3(0.0,1.0,0.0));
          float glint=reflection(bounce,rayLampA)+reflection(bounce,rayLampB);
          base+=rayTint*glint*mix(.07,.38,smoothstep(.34,.73,tex.r));
        }
        #endif
        if(tile==3.0)base=shade;
        gl_FragColor=vec4(mix(base,fog,haze),1.0);
      }`;
    const linkScene=(reconstruction)=>{
      const vertex=reconstruction?"#version 300 es\n"+vertexSource.replace(/attribute/g,"in").replace(/varying/g,"out"):vertexSource;
      const fragment=reconstruction?"#version 300 es\n#define RECONSTRUCT_RAYS\n"+
        fragmentSource.replace("precision mediump float;","precision highp float; out vec4 outColor;")
          .replace(/varying/g,"in").replace(/texture2D/g,"texture").replace(/gl_FragColor/g,"outColor"):fragmentSource.replace(RAY_RECONSTRUCTION,"");
      const program=gl.createProgram();
      const v=compile(gl,gl.VERTEX_SHADER,vertex),f=compile(gl,gl.FRAGMENT_SHADER,fragment);
      gl.attachShader(program,v);gl.attachShader(program,f);
      const attributes=["position","color","material","texCoord"];
      attributes.forEach((key,i)=>gl.bindAttribLocation(program,i,key));
      gl.linkProgram(program);
      gl.deleteShader(v);gl.deleteShader(f);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
        const message=gl.getProgramInfoLog(program);
        gl.deleteProgram(program);
        throw new Error(message);
      }
      const uniform={};
      const names=["camera","right","up","forward","zoom","fog","flash","atlas","lamp","materialDetail",
        "wetHighlights","rayMode","rayEye","rayLampA","rayLampB","rayTint","waterTime","rayGrid","rayGridSize","rayCeiling","rayWall","raySky","rayShadows","atlasTexel","rayFixtureCount","rayFixtures[0]"];
      for(const key of names)uniform[key]=gl.getUniformLocation(program,key);
      return {program,uniform};
    };
    this.baseScene=linkScene(false);
    this.linkRayScene=()=>linkScene(true);
    this.attr={position:0,color:1,material:2,texCoord:3};
    Object.values(this.attr).forEach(index=>gl.enableVertexAttribArray(index));
    this.useScene(false);
    this.atlas=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.atlas);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([183,183,183,255]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.uniform1i(this.uniform.atlas,0);
    this.atlasFilter=gl.getExtension("EXT_texture_filter_anisotropic")||gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
    this.atlasMip=false;
    this.atlasUploaded=false;
    gl.enable(gl.DEPTH_TEST);
    this.staticBuffer=gl.createBuffer();
    this.dynamicBuffer=gl.createBuffer();
    this.gunBuffer=gl.createBuffer();
    this.shadowBuffer=gl.createBuffer();
    this.propShadowBuffer=gl.createBuffer();
    this.glassBuffer=gl.createBuffer();
    this.beamBuffers=[gl.createBuffer(),gl.createBuffer()];
    this.effectGeometry=new Geometry();
    this.staticCount=0;
    this.actorGeometry=new Geometry();
    this.gunGeometry=new Geometry();
  }
  useScene(reconstruct){
    if(reconstruct&&this.webgl2&&!this.rayUnavailable&&!this.rayScene){
      try{this.rayScene=this.linkRayScene();}
      catch(error){
        this.rayUnavailable=true;
        console.warn("Ray reconstruction unavailable; using the standard reflections",error);
      }
    }
    const scene=reconstruct&&this.rayScene?this.rayScene:this.baseScene;
    this.gl.useProgram(scene.program);
    this.program=scene.program;this.uniform=scene.uniform;
    return scene===this.rayScene;
  }
  bindRayGrid(map){
    const gl=this.gl,u=this.uniform;
    gl.activeTexture(gl.TEXTURE2);
    this.rayGrid??=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.rayGrid);
    if(this.rayGridSource!==map||map.doors.some((door,index)=>this.rayDoorState[index]!==door.open)){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,map.size,map.size,0,gl.RGBA,gl.UNSIGNED_BYTE,packRayGrid(map));
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      this.rayGridSource=map;
      this.rayFixtureCount=Math.min(16,map.spec.lamps.length);
      this.rayFixtures=new Float32Array(this.rayFixtureCount*3);
      for(let i=0;i<this.rayFixtureCount;i++){
        const [x,z]=map.spec.lamps[i];
        const y=TERRAIN[terrainAt(map,x,z)].outdoor?2.035:this.ceiling-.26;
        this.rayFixtures.set([x,y,z],i*3);
      }
      this.rayDoorState=map.doors.map(door=>door.open);
    }
    gl.uniform1i(u.rayGrid,2);
    gl.uniform1i(u.rayFixtureCount,this.rayFixtureCount);
    if(this.rayFixtureCount)gl.uniform3fv(u["rayFixtures[0]"],this.rayFixtures);
    gl.uniform2f(u.atlasTexel,1/(atlasImage.naturalWidth||1),1/(atlasImage.naturalHeight||1));
    gl.uniform1f(u.rayGridSize,map.size);
    gl.uniform1f(u.rayCeiling,this.ceiling);
    gl.uniform3f(u.rayWall,...map.spec.stone);
    gl.uniform3f(u.raySky,...(map.spec.horizon?.[0]||map.spec.fog));
    gl.activeTexture(gl.TEXTURE0);
  }
  supportsFrameFence(){
    return this.webgl2&&!this.frameFenceFailed;
  }
  previousFrameReady(){
    if(!this.frameFence)return true;
    const gl=this.gl;
    const status=gl.clientWaitSync(this.frameFence,0,0);
    if(status===gl.TIMEOUT_EXPIRED)return false;
    gl.deleteSync(this.frameFence);
    this.frameFence=null;
    if(status===gl.WAIT_FAILED)this.frameFenceFailed=true;
    return true;
  }
  markFrameSubmitted(){
    const gl=this.gl;
    if(!this.supportsFrameFence()){
      // WebGL 1 has no fence. Drain submitted work before the next uncapped frame.
      gl.finish();
      return;
    }
    this.frameFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(this.frameFence)gl.flush();
    else{this.frameFenceFailed=true;gl.finish();}
  }
  fsrSupported(){return this.webgl2&&!this.fsrUnavailable&&!this.postUnavailable;}
  disableFsr(error){
    this.fsr?.release();
    this.fsr=null;
    this.fsrUnavailable=true;
    console.warn("FSR 1 unavailable; using the standard renderer",error);
  }
  resize(quality,adaptiveScale,options){
    const canvas=this.canvas,preset=GRAPHICS[quality],gl=this.gl;
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const base=Math.min(preset.scale,preset.width/w,Math.sqrt(preset.pixelLimit/(w*h)),this.targetLimit/Math.max(w,h));
    const profile=FSR1_PRESETS[options.fsrPreset]||FSR1_PRESETS.off;
    const fsr=profile!==FSR1_PRESETS.off&&this.fsrSupported();
    let mode=AA_MODES[options.aa]||AA_MODES.off;
    const sharpness={off:0,soft:.25,strong:.54}[options.sharpness]||0;
    // FSR handles sharpening. Hardware MSAA can still resolve before EASU.
    if(fsr)mode=mode.samples?{samples:mode.samples}:AA_MODES.off;
    const needsPost=fsr||mode!==AA_MODES.off||sharpness;
    const factor=base*(fsr?1:adaptiveScale);
    const screenWidth=Math.max(2,Math.round(w*factor)),screenHeight=Math.max(2,Math.round(h*factor));
    const inputScale=fsr?profile.scale*adaptiveScale:1;
    let sceneWidth=Math.max(2,Math.round(screenWidth*inputScale));
    let sceneHeight=Math.max(2,Math.round(screenHeight*inputScale));
    if(fsr){
      try{
        this.fsr??=new Fsr1Pass(gl);
        this.fsr.prepare(screenWidth,screenHeight);
      }catch(error){
        this.disableFsr(error);
        return this.resize(quality,adaptiveScale,options);
      }
    }else this.fsr?.releaseTarget();
    let usePost=false;
    if(needsPost&&!this.postUnavailable){
      try{
        this.post??=new ImagePass(gl,this.multisample);
        const samples=this.post.availableSamples(mode.samples);
        if(!samples)this.post.releaseMultisample();
        if(!fsr&&mode.samples&&!samples){
          const fallback=mode.samples>2?AA_MODES.ssaa4:AA_MODES.ssaa2;
          mode={...fallback,edge:mode.edge};
        }
        const pixelBudget=samples?Math.min(3300000,11000000/samples):3300000;
        const multiplier=mode.scale||samples?Math.min(mode.scale||1,Math.sqrt(pixelBudget/(sceneWidth*sceneHeight)),Math.min(2300,this.targetLimit)/Math.max(sceneWidth,sceneHeight)):1;
        sceneWidth=Math.max(2,Math.round(sceneWidth*multiplier));
        sceneHeight=Math.max(2,Math.round(sceneHeight*multiplier));
        usePost=this.post.begin(sceneWidth,sceneHeight,samples);
        if(!usePost&&samples&&fsr)usePost=this.post.begin(sceneWidth,sceneHeight);
        if(!usePost&&samples&&!fsr){
          // Keep the single-sample target size stable when the MSAA allocation fails.
          mode=AA_MODES.fxaa;
          usePost=this.post.begin(sceneWidth,sceneHeight);
        }
      }catch(err){
        this.postUnavailable=true;
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        console.warn("Graphics post-processing unavailable",err);
      }
    }
    if(fsr&&!usePost){
      this.disableFsr(new Error("FSR 1 input framebuffer is unavailable"));
      return this.resize(quality,adaptiveScale,options);
    }
    if(!usePost){
      this.post?.releaseTargets();
      sceneWidth=screenWidth;sceneHeight=screenHeight;
    }
    if(canvas.width!==screenWidth||canvas.height!==screenHeight){
      canvas.width=screenWidth;
      canvas.height=screenHeight;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,usePost?this.post.drawTarget():null);
    gl.viewport(0,0,sceneWidth,sceneHeight);
    this.aspect=sceneWidth/sceneHeight;
    return usePost?{screenWidth,screenHeight,sceneWidth,sceneHeight,mode,sharpness,fsr}:null;
  }
  upload(buffer,geo,usage){
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER,buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER,geo.values.subarray(0,geo.count),usage);
    return geo.count/VERTEX_SIZE;
  }
  draw(buffer,count){
    if(!count)return;
    const gl=this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.vertexAttribPointer(this.attr.position,3,gl.FLOAT,false,STRIDE,0);
    gl.vertexAttribPointer(this.attr.color,3,gl.FLOAT,false,STRIDE,12);
    gl.vertexAttribPointer(this.attr.material,1,gl.FLOAT,false,STRIDE,24);
    gl.vertexAttribPointer(this.attr.texCoord,2,gl.FLOAT,false,STRIDE,28);
    gl.drawArrays(gl.TRIANGLES,0,count);
  }
  build(map,quality="low",options=EFFECT_PRESETS[quality]){
    const {size,cells,spec}=map;
    const g=new Geometry();
    const detail=this.detail=GRAPHICS[quality].details;
    const style=spec.style;
    const tall=style==="pump"?5.9:style==="works"?5.35:style==="ward"?4.40:style==="dock"?6.25:style==="foundry"?5.3:style==="redoubt"?2.74:3.12;
    const tileWall=style==="lab"||style==="rail"||style==="ward";
    const features=spec.landmarks||LANDMARKS[style];
    addArenaHorizon(g,spec);
    for(const index of map.voids){
      const x=index%size,z=Math.floor(index/size),depth=style==="works"||style==="foundry"||style==="dock"||style==="pump"?-1.06:-.54;
      const color=style==="foundry"?[1,.35,.055]:style==="works"||style==="pump"?[.20,.38,.37]:style==="ward"?[.25,.41,.21]:[.33,.31,.24];
      g.face([x,depth,z],[x+1,depth,z],[x+1,depth,z+1],[x,depth,z+1],color,style==="foundry"?SURFACE.light:style==="works"||style==="pump"?SURFACE.water:SURFACE.concrete);
      if(style==="ward")g.form(x+.53,-.14,z+.45,.68,.79,.72,[.34,.47,.19],SURFACE.wood,.45);
    }
    addArenaStructure(g,spec,tall);
    this.ceiling=tall;
    const rayLight=options.rt&&options.rt!=="off"?bakeBounce(map,options.rt):null;
    const lighting=options.lighting||"balanced";
    const lampGain=lighting==="cinematic"?1.36:lighting==="soft"?.88:1.12;
    const walls=new Map(map.windows.map(w=>[w.cellX+":"+w.cellZ+":"+w.wallX+":"+w.wallZ,w]));
    g.illuminate=(color,x,y,z)=>{
      if(TERRAIN[terrainAt(map,x+.002,z+.002)].outdoor){
        return mul(color,spec.style==="lunar"?.90:1.14);
      }
      let diffuse=0;
      for(const [lx,lz] of spec.lamps){
        const dx=lx-x,dz=lz-z,dy=(tall-.34-y)*.67;
        const energy=1/(1+(dx*dx+dz*dz+dy*dy)*.64);
        diffuse=Math.max(diffuse,energy);
      }
      let bounce=0;
      for(const [fx,fz,,type] of features){
        const dx=fx-x,dz=fz-z,distance=dx*dx+dz*dz+(y-.94)**2;
        if(distance<9)bounce=Math.max(bounce,(1-distance/9)*(type==="furnace"?.28:.12));
      }
      const base=(lighting==="cinematic"?.36:lighting==="soft"?.47:.42)+clamp(y*.144,0,.22);
      const reflected=rayLight?rayLight(x,z)*(.84+clamp(y*.08,0,.12)):0;
      let occlusion=1;
      if(options.ao&&y<.95){
        const nearFloor=1-y/.95;
        const hasWall=(px,pz)=>!cells[Math.floor(pz)*size+Math.floor(px)];
        const edges=Number(hasWall(x-.095,z))+Number(hasWall(x+.095,z))+
          Number(hasWall(x,z-.095))+Number(hasWall(x,z+.095));
        occlusion-=Math.min(edges,2)*nearFloor*.14;
        for(const prop of map.obstacles){
          const distance=(x-prop.x)**2+(z-prop.z)**2;
          if(distance<.58)occlusion-=.25*(1-distance/.58)*nearFloor;
        }
      }
      return color.map((channel,i)=>channel*(base+diffuse*spec.light[i]*lampGain+bounce*spec.light[i]+reflected*(spec.light[i]*.77+.18))*Math.max(.49,occlusion));
    };
    for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){
      if(!cells[z*size+x])continue;
      const seed=(x*71+z*29)%19;
      const terrain=terrainAt(map,x,z);
      const outdoor=Boolean(TERRAIN[terrain].outdoor);
      addFloor(g,x,z,terrain,spec,seed,detail);
      if(!outdoor)g.face([x,tall,z],[x,tall,z+1],[x+1,tall,z+1],[x+1,tall,z],mul(spec.stone,.57),SURFACE.concrete);

      const wall=(ax,az,bx,bz,nx,nz,shade)=>{
        const mx=(ax+bx)*.5,mz=(az+bz)*.5;
        const dx=bx-ax,dz=bz-az;
        const opening=walls.get(x+":"+z+":"+nx+":"+nz);
        function plane(a,b,bottom,top,color,material){
          g.face([ax+dx*a,bottom,az+dz*a],[ax+dx*b,bottom,az+dz*b],[ax+dx*b,top,az+dz*b],[ax+dx*a,top,az+dz*a],color,material);
        }
        const stone=mul(spec.stone,shade);
        const finish=tileWall?SURFACE.tile:SURFACE.concrete;
        const pit=map.voids.has(nz*size+nx);
        if(pit){
          plane(0,1,style==="ward"||style==="redoubt"?-.54:-1.06,0,mul(stone,.56),SURFACE.concrete);
        }
        if(outdoor||pit){
          const railing=terrain==="boardwalk"||terrain==="coastwalk"||terrain==="shallows"||pit;
          const material=style==="marsh"?SURFACE.wood:SURFACE.metal;
          const bottom=opening?.46:.24;
          plane(0,1,0,bottom,mul(stone,.9),SURFACE.concrete);
          if(railing||opening){
            plane(0,1,.82,.93,style==="works"?spec.stripe:mul(stone,1.48),material);
            plane(.04,.13,bottom,.94,mul(stone,1.27),material);
          }
          return;
        }
        const upper=detail>0?mul(stone,.90+tileNoise(seed,1)*.16):stone;
        if(opening){
          const lintel=mul(stone,.86);
          plane(0,1,0,.53,mul(stone,.83),finish);
          plane(0,1,1.96,tall,upper,finish);
          plane(0,.105,.53,1.96,lintel,finish);
          plane(.895,1,.53,1.96,lintel,finish);
        }else{
          plane(0,1,0,1.04,mul(stone,tileWall?.91:.69),tileWall?finish:SURFACE.paint);
          plane(0,1,1.04,tall,upper,finish);
        }
        // Surface improvement: skirting, panel courses, weathering and damage.
        // All of it is carried on the same wall plane, so no new collision.
        if(detail>0){
          const skirt=detail>1?.14:.10;
          if(!opening){
            plane(0,1,0,skirt,mul(stone,.58),finish);
            g.box(mx,.145,mz,Math.max(.03,Math.abs(dx)),.026,Math.max(.03,Math.abs(dz)),mul(spec.stripe,.72),SURFACE.paint);
          }
          // Horizontal construction courses in the upper wall.
          const courses=detail>1?3:2;
          for(let i=1;i<=courses;i++){
            const level=1.04+(tall-1.04)*i/(courses+1);
            plane(0,1,level,level+.018,mul(upper,.84),finish);
          }
          // Damp streaks: vertical darkening from the floor upward.
          for(let i=0;i<2;i++){
            const n=tileNoise(seed,i+11);
            if(n<.45)continue;
            const a=.14+n*.4,w=.045+n*.075;
            plane(a,Math.min(.995,a+w),0,.42+n*.62,mul(upper,.79),finish);
          }
          if(detail>1){
            // Exposed panel edge and a chipped corner.
            const n=tileNoise(seed,23);
            if(n>.55&&!opening){
              const a=.18+(n-.55)*1.2;
              plane(a,Math.min(.98,a+.035),1.04,1.04+ (tall-1.04)*.52,mul(upper,.68),finish);
            }
            if(tileNoise(seed,29)>.72&&!opening){
              const cx=.10+tileNoise(seed,31)*.62,cy=.30+tileNoise(seed,37)*.52;
              plane(cx,Math.min(.96,cx+.12),cy,cy+.09,mul(spec.floor,.9),SURFACE.concrete);
            }
          }
        }
        g.box(mx,.13,mz,Math.max(.045,Math.abs(dx)),.18,Math.max(.045,Math.abs(dz)),mul(spec.stone,.62),SURFACE.concrete);
        if(!opening)g.box(mx,1.04,mz,Math.max(.032,Math.abs(dx)),.067,Math.max(.032,Math.abs(dz)),mul(spec.stripe,.93),SURFACE.paint);
        if(style==="dock"||style==="pump"||detail>0){
          const insetX=(x+.5-mx)*.16,insetZ=(z+.5-mz)*.16;
          const axis=dx?0:2;
          g.pipe(mx+insetX,tall-.39,mz+insetZ,.057,1.02,mul(spec.stripe,.71),axis,SURFACE.paint,6);
          if(seed%3===1)g.pipe(mx+insetX,tall-.39,mz+insetZ,.081,.10,STEEL,axis,SURFACE.metal,6);
        }
        if(seed===11&&!opening){
          const insetX=(x+.5-mx)*.072,insetZ=(z+.5-mz)*.072;
          const w=dx?.48:.048,d=dx?.048:.48;
          g.box(mx+insetX,2.05,mz+insetZ,w,.31,d,STEEL,SURFACE.metal);
          const slottedX=insetX*1.7,slottedZ=insetZ*1.7;
          for(let i=0;i<4;i++)g.box(mx+slottedX,1.96+i*.055,mz+slottedZ,w*.77,.018,d*.77,BLACK);
        }
      };
      if(!cells[z*size+x-1])wall(x,z,x,z+1,x-1,z,.90);
      if(!cells[z*size+x+1])wall(x+1,z+1,x+1,z,x+1,z,1);
      if(!cells[(z-1)*size+x])wall(x+1,z,x,z,x,z-1,.84);
      if(!cells[(z+1)*size+x])wall(x,z+1,x+1,z+1,x,z+1,1.07);
      if(!outdoor&&spec.horizon){
        for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
          if(!cells[(z+dz)*size+x+dx]||!TERRAIN[terrainAt(map,x+dx,z+dz)].outdoor)continue;
          const mx=x+.5+dx*.5,mz=z+.5+dz*.5,deep=dx!==0;
          const height=tall-2.48;
          if(height>0)g.box(mx,2.48+height*.5,mz,deep?.12:1.01,height,deep?1.01:.12,mul(spec.stone,1.13),style==="marsh"?SURFACE.wood:SURFACE.concrete);
          g.box(mx,2.47,mz,deep?.24:1.02,.13,deep?1.02:.24,mul(spec.stripe,1.18),SURFACE.paint);
        }
      }

      if(cells[z*size+x]===2){
        g.box(x+.5,.006,z+.5,.83,.014,.83,mul(spec.stripe,.78),SURFACE.metal);
      }else if(style==="rail"&&z===10){
        for(const line of [.20,.79]){
          g.box(x+.5,.016,z+line,.998,.032,.061,mul(STEEL,1.31),SURFACE.metal);
          g.box(x+.5,.032,z+line,.998,.012,.026,mul(STEEL,1.48),SURFACE.metal);
        }
        for(const tie of [.23,.74])g.box(x+tie,.006,z+.5,.126,.014,.81,WOOD,SURFACE.wood);
      }else if(terrain==="standard"&&(seed===4||seed===12)&&detail>0){
        g.box(x+.46,.004,z+.58,.55,.012,.37,COAL,SURFACE.metal);
        for(let i=0;i<5;i++)g.box(x+.267+i*.094,.014,z+.58,.034,.008,.32,STEEL,SURFACE.metal);
      }
      if(!outdoor&&z%4===1&&cells[z*size+x]===1){
        g.box(x+.5,tall-.15,z+.46,1,.25,.16,STEEL,SURFACE.paint);
        g.box(x+.5,tall-.29,z+.46,1,.036,.28,mul(STEEL,.79),SURFACE.metal);
      }
    }

    for(const [x,z] of spec.pillars){
      const outdoors=TERRAIN[terrainAt(map,x,z)].outdoor;
      if(outdoors&&style==="lunar"){
        g.form(x,.32,z,.73,.66,.57,[.33,.37,.43],SURFACE.concrete,.51,-.22);
        g.form(x+.105,.15,z+.19,.44,.29,.37,[.52,.54,.60],SURFACE.concrete,.65,.19);
      }else if(style==="marsh"){
        const height=outdoors?1.01:tall;
        g.pipe(x,height*.5-.12,z,.195,height+.24,WOOD,1,SURFACE.wood,9,true);
        g.pipe(x,height*.71,z,.21,.12,[.46,.37,.22],1,SURFACE.fabric,9,true);
      }else if(outdoors&&style==="ward"){
        g.form(x,.34,z,.60,.68,.60,[.36,.49,.35],SURFACE.tile,.91);
        g.form(x,.83,z,.62,.44,.59,[.19,.42,.24],SURFACE.wood,.53,.11);
      }else if(style==="relay"||style==="lab"){
        g.pipe(x,tall*.5,z,.22,tall,STEEL,1,SURFACE.paint,10);
        for(const y of [.18,1.2,tall-.21])g.pipe(x,y,z,.253,.12,y===1.2?spec.stripe:STEEL,1,SURFACE.metal,10);
      }else{
        g.form(x,tall*.5,z,.47,tall,.47,mul(spec.stone,.97),SURFACE.concrete,1);
        g.form(x,.15,z,.57,.30,.57,STEEL,SURFACE.metal,1);
        g.box(x,1.19,z,.48,.058,.48,spec.stripe,SURFACE.paint);
        g.box(x,tall-.25,z,.48,.12,.48,RUST,SURFACE.paint);
      }
    }
    for(const [x,z] of spec.crates){
      const isTank=style==="lab"||style==="foundry"&&(Math.floor(x)+Math.floor(z))%2===0;
      if(isTank){
        g.pipe(x,.47,z,.27,.94,mul(spec.stripe,.84),1,SURFACE.paint,10,true);
        for(const y of [.13,.42,.82])g.pipe(x,y,z,.282,.082,STEEL,1,SURFACE.metal,10);
        g.pipe(x+.07,.96,z-.045,.079,.065,COAL,1,SURFACE.metal,8,true);
      }else{
        g.form(x,.29,z,.60,.58,.55,style==="dock"?mul(spec.stripe,.78):WOOD,style==="dock"?SURFACE.paint:SURFACE.wood,.93);
        for(const dx of [-.205,.205])g.box(x+dx,.28,z,.047,.55,.561,STEEL,SURFACE.metal);
        g.box(x,.59,z,.59,.032,.55,mul(STEEL,1.08),SURFACE.paint);
      }
    }
    spec.lamps.forEach(([x,z],i)=>{
      if(TERRAIN[terrainAt(map,x,z)].outdoor){
        g.pipe(x,1.04,z,.053,2.04,STEEL,1,SURFACE.metal,8,true);
        g.box(x,2.12,z,.32,.14,.28,COAL,SURFACE.metal);
        g.box(x,2.035,z,.22,.038,.18,spec.light,SURFACE.light);
        return;
      }
      const fluorescent=style==="rail"||style==="lab"||style==="relay"||style==="ward"||style==="lunar";
      const y=tall-.24;
      g.box(x,y+.09,z,fluorescent?1.35:.88,.18,.28,COAL,SURFACE.metal);
      g.box(x,y-.02,z,fluorescent?1.22:.68,.037,.15,spec.light,SURFACE.light);
      g.box(x,y-.015,z-.10,fluorescent?1.29:.79,.058,.048,STEEL,SURFACE.metal);
      const pipe=style==="dock"||style==="pump"?.17:.10;
      g.pipe(x,y-.025,z+.52,pipe,fluorescent?2.3:2.72,RUST,0,SURFACE.paint,detail>1?10:8,true);
      for(const dx of [-.64,.64])g.pipe(x+dx,y-.025,z+.52,pipe+.038,.115,STEEL,0,SURFACE.metal,8);
      if(i%3===0){
        g.pipe(x+1.13,y-.31,z+.52,pipe,.54,mul(spec.stripe,.85),1,SURFACE.paint,8,true);
        g.pipe(x+1.13,y-.54,z+.545,pipe*1.01,.08,STEEL,2,SURFACE.metal,8,true);
      }
    });
    for(const w of map.windows){
      const inwardX=w.cellX+.5-w.x,inwardZ=w.cellZ+.5-w.z;
      g.transform(w.x-inwardX*.16,0,w.z-inwardZ*.16,w.axis===0?Math.PI/2:0);
      if(!TERRAIN[terrainAt(map,w.cellX,w.cellZ)].outdoor)g.box(0,1.20,0,.87,1.45,.035,BLACK,SURFACE.concrete);
      g.transform(w.x,0,w.z,w.axis===0?Math.PI/2:0);
      for(const x of [-.42,.42])g.box(x,1.24,0,.092,1.54,.15,STEEL,SURFACE.paint);
      g.box(0,.52,0,.91,.09,.21,STEEL,SURFACE.metal);
      g.box(0,1.98,0,.91,.10,.16,STEEL,SURFACE.paint);
      g.box(0,2.08,0,.18,.032,.15,ORANGE,SURFACE.light);
      if(detail>0)for(const x of [-.31,.31])g.box(x,1.23,0,.021,1.33,.09,COAL,SURFACE.metal);
    }
    for(const d of map.doors){
      g.transform(d.x,0,d.z,d.axis===0?Math.PI/2:0);
      for(const x of [-.455,.455])g.box(x,1.30,0,.075,2.60,.22,mul(spec.stripe,.92),SURFACE.paint);
      g.box(0,2.53,0,.98,.20,.255,STEEL,SURFACE.metal);
      g.box(0,2.52,-.137,.31,.027,.024,ORANGE,SURFACE.light);
    }
    for(const [x,z,angle,type] of features){
      g.transform(x,0,z,angle);
      drawLandmark(g,type,spec,tall,detail);
    }
    const glass=new Geometry();
    for(const station of map.stations){
      const {type,id}=station;
      g.transform(station.x,0,station.z,station.angle);
      if(type==="wall"){
        if(TERRAIN[terrainAt(map,station.x,station.z)].outdoor){
          for(const x of [-.41,.41])g.box(x,.70,.077,.069,1.40,.088,STEEL,SURFACE.metal);
        }
        g.form(0,1.31,-.029,1.08,.57,.072,mul(COAL,1.6),SURFACE.paint,1);
        g.box(0,1.57,.019,1.00,.024,.031,mul(OCHRE,.73),SURFACE.metal);
        g.box(0,1.063,.025,.89,.028,.022,mul(STEEL,1.54),SURFACE.metal);
        for(const x of [-.46,.46])g.box(x,1.31,.022,.024,.46,.028,mul(OCHRE,.72),SURFACE.metal);
        displayGun(g,id,1.32,.073,1);
        g.box(-.37,1.11,.047,.119,.023,.021,ORANGE,SURFACE.light);
      }
      if(type==="trap"){
        g.form(0,.048,.08,1.14,.094,.89,COAL,SURFACE.metal,1);
        for(let i=0;i<5;i++)g.box((i-2)*.18,.1,.08,.048,.021,.71,mul(STEEL,1.25),SURFACE.metal);
        for(const x of [-.45,.45])g.box(x,.111,.08,.038,.016,.82,OCHRE,SURFACE.paint);
      }
      if(type==="power"||type==="perk"||type==="upgrade"){
        const color=type==="perk"?PERKS[id].color:type==="power"?RUST:[.22,.48,.52];
        g.form(0,.65,0,.60,1.3,.53,STEEL,SURFACE.paint,.87);
        g.form(0,1.1,0,.61,.38,.55,color,SURFACE.paint,1);
        g.box(0,1.12,-.283,.31,.16,.03,COAL,SURFACE.metal);
        g.box(0,1.12,-.301,.25,.107,.020,mul(color,1.35),SURFACE.light);
        g.box(0,1.12,.283,.28,.076,.02,mul(color,1.2),SURFACE.light);
        for(let i=0;i<3;i++)g.box(0,.37+i*.062,-.270,.32,.024,.025,COAL,SURFACE.metal);
        if(type==="power"){
          g.box(-.14,.86,-.291,.093,.16,.058,COAL);

        }
      }
      if(type==="gum"){
        const enamel=[.22,.51,.41], brass=[.68,.44,.23], chrome=[.56,.63,.61];
        g.form(0,.45,0,.65,.90,.58,enamel,SURFACE.paint,.88);
        g.form(0,.91,0,.63,.10,.56,brass,SURFACE.metal,.94);
        g.form(0,1.47,0,.63,.10,.56,enamel,SURFACE.paint,.94);
        g.form(0,1.53,0,.46,.06,.40,brass,SURFACE.metal,.82);
        for(const x of [-.275,.275])for(const z of [-.24,.24]){
          g.box(x,1.19,z,.027,.47,.027,chrome,SURFACE.metal);
        }
        for(const side of [-1,1]){
          g.box(0,.62,side*.285,.29,.23,.033,brass,SURFACE.metal);
          g.box(0,.58,side*.307,.19,.098,.025,COAL,SURFACE.paint);

        }
        const candy=[[.94,.24,.33],[.98,.69,.23],[.41,.84,.55],[.42,.66,.96],[.86,.59,.94]];
        const rim=pipeRing(10);
        for(let layer=0;layer<3;layer++){
          for(let n=0;n<(layer===2?5:9);n++){
            const radius=.061, cx=(n%3-1)*.146+(layer===1?.035:0);
            const cz=(Math.floor(n/3)-1)*.142+(layer===2?.037:0);
            const cy=1.012+layer*.117+(n%3)*.008;
            const color=candy[(n+layer*2)%candy.length];
            const point=(ring,j)=>{
              const lat=ring*Math.PI/6;
              const [x,z]=rim[j%rim.length];
              return [cx+radius*Math.sin(lat)*x,cy+radius*Math.cos(lat),cz+radius*Math.sin(lat)*z];
            };
            for(let ring=0;ring<6;ring++)for(let j=0;j<rim.length;j++){
              const a=point(ring,j),b=point(ring+1,j),c=point(ring+1,j+1),d=point(ring,j+1);
              const shine=.59+(6-ring)*.062+Math.max(0,rim[j][0])*.17;
              g.face(a,b,c,d,mul(color,shine),SURFACE.light);
            }
          }
        }
        glass.transform(station.x,0,station.z,station.angle);
        const corners=[[-.273,-.238],[.273,-.238],[.273,.238],[-.273,.238]];
        const glaze=[.64,.85,.88],reflection=[.87,.97,1];
        for(let i=0;i<corners.length;i++){
          const [ax,az]=corners[i],[bx,bz]=corners[(i+1)%corners.length];
          const a=[ax,.957,az],b=[bx,.957,bz],c=[bx,1.423,bz],d=[ax,1.423,az];
          glass.translucent(a,b,c,glaze,.105,.085,.045);
          glass.translucent(a,c,d,glaze,.105,.045,.095);
          const edge=(u,y)=>[ax+(bx-ax)*u,y,az+(bz-az)*u];
          const p=edge(.12,1.02),q=edge(.174,1.14),r=edge(.31,1.405),t=edge(.258,1.405);
          glass.translucent(p,q,r,reflection,.025,.085,.17);
          glass.translucent(p,r,t,reflection,.025,.17,.15);
        }
      }
      if(type==="box")g.form(0,.046,0,1.06,.092,.77,STEEL,SURFACE.metal,1);
    }
    this.staticCount=this.upload(this.staticBuffer,g,this.gl.STATIC_DRAW);
    this.uploadChunks(g);
    this.glassCount=this.upload(this.glassBuffer,glass,this.gl.STATIC_DRAW);
    // Bigger arenas get a wider view, but never more geometry than the fog hides.
    this.drawDistance=clamp(map.size*1.55,26,52);
    this.buildEffects(map,tall);
  }
  // Split the finished world mesh into spatial chunks so the camera only
  // submits what it can see. Large maps then cost roughly the same per frame
  // as small ones: a 35-tile arena still draws a handful of 9-unit chunks.
  uploadChunks(g,chunkSize=9){
    const gl=this.gl,values=g.values,total=g.count,stride=VERTEX_SIZE,tri=stride*3;
    this.releaseChunks();
    if(!total||!gl)return;
    const buckets=new Map();
    for(let i=0;i+tri<=total;i+=tri){
      const mx=(values[i]+values[i+stride]+values[i+stride*2])/3;
      const mz=(values[i+2]+values[i+stride+2]+values[i+stride*2+2])/3;
      const key=Math.floor(mx/chunkSize)*4096+Math.floor(mz/chunkSize);
      let bucket=buckets.get(key);
      if(!bucket){bucket={length:0,minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity,y:0};buckets.set(key,bucket);}
      bucket.length+=tri;
      if(mx<bucket.minX)bucket.minX=mx;
      if(mx>bucket.maxX)bucket.maxX=mx;
      if(mz<bucket.minZ)bucket.minZ=mz;
      if(mz>bucket.maxZ)bucket.maxZ=mz;
    }
    const offsets=new Map();
    for(const [key,bucket] of buckets)offsets.set(key,new Float32Array(bucket.length));
    const fills=new Map();
    for(let i=0;i+tri<=total;i+=tri){
      const mx=(values[i]+values[i+stride]+values[i+stride*2])/3;
      const mz=(values[i+2]+values[i+stride+2]+values[i+stride*2+2])/3;
      const key=Math.floor(mx/chunkSize)*4096+Math.floor(mz/chunkSize);
      const data=offsets.get(key);
      let at=fills.get(key)||0;
      data.set(values.subarray(i,i+tri),at);
      fills.set(key,at+tri);
    }
    this.chunks=[];
    for(const [key,data] of offsets){
      const bucket=buckets.get(key);
      const buffer=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      this.chunks.push({
        buffer,count:data.length/stride,
        x:(bucket.minX+bucket.maxX)*.5,z:(bucket.minZ+bucket.maxZ)*.5,
        radius:Math.hypot(bucket.maxX-bucket.minX,bucket.maxZ-bucket.minZ)*.5
      });
    }
    this.chunkSize=chunkSize;
  }
  releaseChunks(){
    if(!this.chunks)return;
    for(const chunk of this.chunks)this.gl.deleteBuffer(chunk.buffer);
    this.chunks=null;
  }
  drawChunks(player,fov,aspect){
    const chunks=this.chunks;
    if(!chunks){this.draw(this.staticBuffer,this.staticCount);return;}
    const fx=Math.sin(player.yaw),fz=Math.cos(player.yaw);
    // A little wider than the real frustum so walls never pop in at the edge.
    const half=Math.tan(fov*.5)*Math.max(1,aspect)*1.22;
    // Distance cap sits inside the fog, so culled chunks are already invisible.
    const limit=this.drawDistance||42;
    for(const chunk of chunks){
      const dx=chunk.x-player.x,dz=chunk.z-player.z;
      if(dx*dx+dz*dz>(limit+chunk.radius)**2)continue;
      const forward=dx*fx+dz*fz;
      if(forward<-chunk.radius)continue;
      const side=dx*fz-dz*fx;
      if(Math.abs(side)>Math.max(0,forward)*half+chunk.radius)continue;
      this.draw(chunk.buffer,chunk.count);
    }
  }
  buildEffects(map,tall){
    const geometry=new Geometry(),gl=this.gl;
    for(const p of map.obstacles)geometry.shadow(p.x,p.z,p.r+.34,p.r+.34,0,.44);
    this.propShadowCount=this.upload(this.propShadowBuffer,geometry,gl.STATIC_DRAW);
    this.beamCounts=this.beamBuffers.map((buffer,level)=>{
      geometry.reset();
      for(const [x,z] of map.spec.lamps){
        geometry.transform(x,0,z);
        const light=mul(map.spec.light,1.05);
        const top=[0,tall-.27,0],end=[0,.19,0],mid=[0,tall*.52,0];
        const planes=level?3:2;
        for(let i=0;i<planes;i++){
          const angle=i*Math.PI/planes+.3;
          const rim=[Math.cos(angle)*.83,.19,Math.sin(angle)*.83];
          const edge=[rim[0]*.53,tall*.52,rim[2]*.53];
          for(const sign of [-1,1]){
            const m=[edge[0]*sign,edge[1],edge[2]*sign];
            const b=[rim[0]*sign,rim[1],rim[2]*sign];
            geometry.translucent(top,m,mid,light,.12,0,.07);
            geometry.translucent(mid,m,b,light,.07,0,0);
            geometry.translucent(mid,b,end,light,.07,0,0);
          }
        }
      }
      return this.upload(buffer,geometry,gl.STATIC_DRAW);
    });
  }
  drawEffects(state,options){
    if(options.shadows==="off"&&!options.ao&&options.volumetric==="off")return;
    const gl=this.gl;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    if(options.ao)this.draw(this.propShadowBuffer,this.propShadowCount);
    const g=this.effectGeometry.reset();
    if(options.shadows!=="off"){
      for(const enemy of state.enemies){
        if(gap(enemy,state.player)>16)continue;
        const radius=enemy.boss?.46:enemy.kind==="brute"?.37:.25;
        if(options.shadows==="projected"){
          let nearest=Infinity,lx=enemy.x,lz=enemy.z;
          for(const [x,z] of state.map.spec.lamps){
            const distance=(x-enemy.x)**2+(z-enemy.z)**2;
            if(distance<nearest){nearest=distance;lx=x;lz=z;}
          }
          const dx=enemy.x-lx,dz=enemy.z-lz;
          g.shadow(enemy.x+dx*.18,enemy.z+dz*.18,radius,.55,Math.atan2(dx,dz),.39);
        }
        g.shadow(enemy.x,enemy.z,radius,radius*1.35,enemy.yaw,.48);
      }
    }
    if(options.ao)for(const enemy of state.enemies){
      if(gap(enemy,state.player)<10)g.shadow(enemy.x,enemy.z,.15,.18,enemy.yaw,.30);
    }
    if(g.count)this.draw(this.shadowBuffer,this.upload(this.shadowBuffer,g,gl.DYNAMIC_DRAW));
    if(options.volumetric!=="off"){
      const level=Number(options.volumetric==="high");
      this.draw(this.beamBuffers[level],this.beamCounts[level]);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  actors(state,eye,fov){
    const g=this.actorGeometry.reset(),{map,player}=state;
    const forwardX=Math.sin(player.yaw),forwardZ=Math.cos(player.yaw);
    const inView=(x,z)=>((x-player.x)*forwardX+(z-player.z)*forwardZ)>-1.5;
    for(const d of map.doors){
      if(d.open||!inView(d.x,d.z))continue;
      const t=animationProgress(state.time,d.openingAt,DOOR_OPEN_TIME);
      const offset=t*t*(3-2*t);
      const axis=d.axis===0?Math.PI/2:0;
      g.transform(d.x+Math.cos(axis)*offset,0,d.z-Math.sin(axis)*offset,axis);
      g.box(0,1.18,0,.83,2.36,.13,mul(map.spec.stripe,.69),SURFACE.paint);
      for(const y of [.34,1.15,2.18])g.box(0,y,0,.86,.078,.182,STEEL,SURFACE.metal);
      g.box(0,1.09,0,.055,2.17,.145,COAL,SURFACE.metal);
      g.box(.23,1.21,0,.15,.14,.205,OCHRE,SURFACE.paint);
    }
    for(const w of map.windows){
      if(!inView(w.x,w.z))continue;
      const angle=w.axis===0?Math.PI/2:0;
      const broken=state.time-w.brokenAt<.46;
      for(let i=0;i<w.boards+Number(broken);i++){
        const falling=i===w.boards;
        const t=falling?animationProgress(state.time,w.brokenAt,.46):
          animationProgress(state.time,w.repairedAt?.[i],BOARD_PLACE_TIME,1);
        const entry=(1-t)**2;
        const side=Math.sign((player.x-w.x)*Math.sin(angle)+(player.z-w.z)*Math.cos(angle))||1;
        const depth=falling?t*.55:entry*.48*side;
        const y=.72+i*.361+(falling?-1.05*t*t:-.48*entry);
        const end=y+(i%2===0?.041:-.034);
        g.transform(w.x+Math.sin(angle)*depth,0,w.z+Math.cos(angle)*depth,
          angle,falling?t*.85:0,falling?t*.82:-entry*.6);
        const color=mul(WOOD,.92+i*.13);
        for(const dz of [-.092,.092])g.face([-.437,y-.088,dz],[.437,end-.073,dz],[.438,end+.069,dz],[-.436,end+.081,dz],color,SURFACE.wood);
        g.box(0,y+.075,0,.87,.034,.183,mul(WOOD,1.07),SURFACE.wood);
        for(const x of [-.33,.33])g.box(x,y,0,.024,.03,.19,STEEL,SURFACE.metal);
      }
    }
    for(const station of map.stations||[]){
      if(!inView(station.x,station.z)||gap(station,player)>16)continue;
      const {x,z}=station;
      if(station.type==="gum"){
        const t=animationProgress(state.time,station.dispensedAt,GUM_DISPENSE_TIME,1);
        for(const side of [-1,1]){
          g.transform(x+.17,.74,z+side*.30,0,0,Math.PI*Math.sin(Math.PI*t)*side);
          g.box(0,0,0,.075,.052,.045,STEEL,SURFACE.metal);
        }
        if(t<1){
          const fall=clamp((t-.20)/.50,0,1);
          g.transform(x,.55+.56*(1-fall)**2,z+(player.z>=z?1:-1)*(.04+.28*fall));
          g.form(0,0,0,.11,.11,.11,GUM_COLORS[station.dispensedId],SURFACE.light,.87);
        }
      }else if(station.type==="power"){
        const t=state.power?animationProgress(state.time,station.usedAt,.35,1):0;
        g.transform(x-.15,.86,z-.32,0,0,t*1.55);
        g.box(0,.048,0,.061,.122,.078,ORANGE,SURFACE.paint);
      }
      const pulse=1-animationProgress(state.time,station.usedAt,.85,1);
      if(pulse>0){
        g.transform(x,1.21,z);
        g.box(0,0,-.32,.26,.05+.08*pulse,.022,mul(BLUE,1+pulse),SURFACE.light);
      }
    }
    const box=map.boxes[state.box.slot];
    if(box&&inView(box.x,box.z)){
      const opening=state.box.until>state.time;
      g.transform(box.x,0,box.z);
      const pulse=.71+Math.sin(state.time*3.6)*.21;
      g.form(0,.34,0,1.08,.47,.71,WOOD,SURFACE.wood,1);
      g.box(0,.37,-.368,.5,.15,.027,STEEL,SURFACE.paint);
      g.box(0,.37,.368,.5,.15,.027,STEEL,SURFACE.paint);

      for(const x of [-.36,.36])g.box(x,.34,0,.071,.48,.68,STEEL,SURFACE.metal);
      g.box(0,.39,-.388,.34,.034,.023,mul(BLUE,pulse),SURFACE.light);
      g.box(0,.39,.388,.34,.034,.023,mul(BLUE,pulse),SURFACE.light);
      if(opening){
        const id=state.box.prize||BOX_POOL[Math.floor(state.time*12)%BOX_POOL.length];
        const rise=animationProgress(state.time,state.box.openedAt,BOX_LID_TIME,1);
        const bob=.07*Math.sin(state.time*4)*rise;
        displayGun(g,id,.61+.36*rise+bob,.02,.64+.29*rise);
        g.box(0,.654,.05,.33,.025,.25,mul(BLUE,pulse),SURFACE.light);
      }else{
        g.box(0,.685,0,.25,.018,.044,BLUE,SURFACE.light);
        g.box(0,.685,0,.049,.018,.19,BLUE,SURFACE.light);
      }
      const lift=opening?animationProgress(state.time,state.box.openedAt,BOX_LID_TIME,1):
        1-animationProgress(state.time,state.box.closedAt,BOX_LID_TIME,1);
      g.transform(box.x,.61,box.z+.325,0,lift*1.32);
      g.form(0,0,-.325,1.01,.13,.68,RUST,SURFACE.paint,.97);
    }
    for(const trap of map.traps){
      if(trap.activeUntil<=state.time||!inView(trap.x,trap.z))continue;
      g.transform(trap.x,0,trap.z);
      const ramp=Math.min(animationProgress(state.time,trap.activeUntil-15,.45),clamp((trap.activeUntil-state.time)/.6,0,1));
      const glow=(.57+Math.sin(state.time*23)*.18)*ramp;
      for(let i=0;i<5;i++){
        const x=(i-2)*.18;
        g.box(x,.033,.13,.044,.021,.88,mul(BLUE,glow),SURFACE.light);
        if(this.detail>0)g.box(x,.12+Math.sin(state.time*18+i)*.09,.18,.039,.042,.062,BLUE,SURFACE.light);
      }
    }
    // Scorestreak hardware: drop crate, sentry post and thrown tacticals.
    const streaks=this.detail===0?{}:(state.streaks||{});
    if(streaks.package&&streaks.package.until>state.time&&inView(streaks.package.x,streaks.package.z)){
      const pack=streaks.package,drop=animationProgress(state.time,pack.start,1.1,1);
      const y=.02+(1-drop)*(1-drop)*2.4;
      g.transform(pack.x,y,pack.z,state.time*.35);
      g.form(0,.42,0,.92,.8,.72,[.36,.38,.28],SURFACE.paint,.94);
      for(const x of [-.34,.34])for(const z of [-.25,.25])g.box(x,.42,z,.09,.72,.09,mul(STEEL,.9),SURFACE.metal);
      g.box(0,.86,0,.96,.07,.78,[.95,.72,.28],SURFACE.light);
      g.box(0,.5,.37,.3,.19,.026,BLUE,SURFACE.light);
      g.box(0,.5,-.37,.3,.19,.026,BLUE,SURFACE.light);
      const canopy=[.62,.68,.58];
      for(const [ax,az,bx,bz] of [[-.46,-.34,.46,-.34],[.46,-.34,.46,.34],[.46,.34,-.46,.34],[-.46,.34,-.46,-.34]]){
        g.face([ax,1.02,az],[bx,1.02,bz],[bx,1.62,0],[ax,1.62,0],canopy,SURFACE.fabric);
      }
      g.box(0,1.64,0,.14,.05,.14,mul(BLUE,1.2),SURFACE.light);
      for(let i=0;i<4;i++){
        const a=(i/.4)+state.time*.8;
        g.box(Math.cos(a)*.42,1.06,Math.sin(a)*.42,.02,.9,.02,mul(BLUE,.9),SURFACE.light);
      }
    }
    if(streaks.turret&&streaks.turret.until>state.time&&inView(streaks.turret.x,streaks.turret.z)){
      const t=streaks.turret;
      g.transform(t.x,0,t.z,t.angle);
      for(let i=0;i<3;i++)g.form(0,.09+i*.02,0,.52-i*.06,.07,.42,COAL,SURFACE.metal,.9);
      g.form(0,.32,0,.34,.5,.36,STEEL,SURFACE.paint,.84);
      g.form(0,.24,.30,.26,.30,.34,mul(STEEL,1.12),SURFACE.paint,.8);
      g.pipe(0,.24,.44,.075,.56,COAL,2,SURFACE.metal,8,true);
      g.pipe(0,.24,.72,.042,.06,BLUE,2,SURFACE.light,8,true);
      g.box(0,.17,-.19,.05,.11,.05,t.flash>state.time?[1,.82,.4]:BLUE,SURFACE.light);
      g.box(0,.24,-.20,.05,.06,.05,gap(t,player)<10?[.55,.95,.62]:[.35,.6,.4],SURFACE.light);
      g.pipe(0,.50,0,.026,.34,BLUE,1,SURFACE.light,6,true);
    }
    for(const fx of state.tacticalFx||[]){
      if(!inView(fx.x,fx.z))continue;
      const age=state.time-fx.start,life=fx.until-state.time;
      if(fx.id==="flash"){
        const burst=Math.max(0,1-age/.35);
        if(burst>0){
          g.transform(fx.x,.55,fx.z);
          g.box(0,0,0,.2+burst*.5,.2+burst*.5,.2+burst*.5,mul(fx.radius?[1,.97,.7]:[1,.9,.6],1+burst),SURFACE.light);
        }
        g.box(fx.x,.12,fx.z,.16,.16,.16,[.93,.9,.68],SURFACE.light);
      }else{
        const spread=Math.min(1,age/1.2),fade=Math.min(1,life/1.4);
        const snare=fx.id==="snare";
        const count=this.detail>1?11:this.detail>0?7:4;
        for(let i=0;i<count;i++){
          const angle=i*TAU/count+age*.2;
          const radius=spread*(.5+i%3*.3)*(snare?1.25:1);
          const lift=snare?.09:.2;
          g.transform(fx.x+Math.cos(angle)*radius,lift+Math.sin(state.time*1.3+i)*fade,snare?fx.z+Math.sin(angle)*radius:.1+Math.sin(angle)*radius);
          g.box(0,0,0,snare?.36:.46,snare?.14:.2,snare?.36:.46,snare?[.50,.34,.76]:[.55,.6,.6],SURFACE.light);
        }
      }
    }
    const horizontal=Math.tan(fov*.5)*this.aspect;
    const vertical=Math.tan(fov*.5);
    const pitchCos=Math.cos(player.pitch),pitchSin=Math.sin(player.pitch);
    // Bound the animated limbs as well as the body before tessellating a zombie.
    const radius=1.6;
    const horizontalMargin=radius*Math.hypot(1,horizontal);
    const verticalMargin=radius*Math.hypot(1,vertical);
    for(const body of state.corpses||[]){
      if(!inView(body.x,body.z))continue;
      drawCorpse(g,body,state.time,this.detail);
    }
    for(const enemy of state.enemies){
      const dx=enemy.x-player.x,dz=enemy.z-player.z,dy=1.05-eye;
      if(dx*dx+dz*dz>32*32)continue;
      const forward=dx*forwardX+dz*forwardZ;
      const depth=forward*pitchCos+dy*pitchSin;
      if(depth < -radius)continue;
      const side=dx*forwardZ-dz*forwardX;
      const up=dy*pitchCos-forward*pitchSin;
      if(Math.abs(side)>depth*horizontal+horizontalMargin||Math.abs(up)>depth*vertical+verticalMargin)continue;
      drawZombie(g,enemy,state.time,this.detail);
    }
    for(const item of state.drops){
      if(!inView(item.x,item.z))continue;
      g.transform(item.x,.29+Math.sin(state.time*4+item.x)*.09,item.z,state.time*2);
      const c=DROP_COLORS[item.kind]||BLUE;
      g.form(0,0,0,.22,.21,.18,mul(c,.66),SURFACE.paint,.86);
      g.box(0,0,0,.262,.039,.238,c,SURFACE.light);
    }
    // Player-built barricades: two posts, cross planks and a warning lamp.
    for(const build of state.builds||[]){
      if(build.hp<=0||!inView(build.x,build.z))continue;
      const tough=clamp(build.hp/build.max,0,1);
      const wood=[.62,.45,.26],plank=mul(wood,.72+tough*.26);
      g.transform(build.x,0,build.z,build.yaw||0);
      for(const side of [-1,1])g.box(side*.62,.62,0,.115,1.24,.115,mul(wood,.62+tough*.2),SURFACE.wood);
      for(const y of [.28,.60,.92])g.box(0,y,0,1.36,.19,.07,plank,SURFACE.wood);
      g.form(0,.60,.075,.075,1.16,.05,mul(plank,.86),SURFACE.wood,.9);
      g.form(0,.60,-.075,.075,1.16,.05,mul(plank,.8),SURFACE.wood,.9);
      for(const side of [-1,1])g.box(side*.62,1.275,0,.19,.055,.15,[1,.52,.24],SURFACE.light);
    }
    // Unlogged intel caches: a small sealed case with a tall beacon so they can be spotted.
    for(const spot of map.intel||[]){
      if(spot.taken||!inView(spot.x,spot.z))continue;
      const pulse=.72+.28*Math.sin(state.time*3.1+spot.index*2.1);
      g.transform(spot.x,0,spot.z,state.time*.6+spot.index);
      g.form(0,.11,0,.34,.22,.26,[.2,.32,.34],SURFACE.metal,.85);
      g.box(0,.232,0,.36,.045,.28,mul([.55,.9,.86],.75+pulse*.35),SURFACE.light);
      g.box(0,.52,0,.035,.48*pulse+.2,.035,[.6,.95,.9],SURFACE.light);
    }
    for(const item of state.throws||[]){
      const def=THROWABLES[item.id];
      const t=clamp((state.time-item.start)/(item.land-item.start),0,1);
      g.transform(item.fromX+(item.x-item.fromX)*t, item.fromY*(1-t)+Math.sin(t*Math.PI)*.85+.10,
        item.fromZ+(item.z-item.fromZ)*t, t*4);
      if(t<1)g.form(0,0,0,.125,.22,.125,def.color,SURFACE.paint,.86);
      else for(let i=0;i<7;i++){
        const angle=i*TAU/7, r=def.radius*.66;
        g.form(Math.cos(angle)*r,.12,Math.sin(angle)*r,.16,.24,.16,def.color,SURFACE.light,.82);
      }
    }
    for(const particle of state.particles){
      if(!inView(particle.x,particle.z))continue;
      g.transform(particle.x,particle.y,particle.z);
      g.box(0,0,0,particle.size,particle.size,particle.size,particle.color,SURFACE.light);
    }
    if(this.detail>1){
      const count=this.detail===3?12:6;
      for(const [x,z] of map.spec.lamps){
        if(!inView(x,z)||Math.hypot(player.x-x,player.z-z)>7.5)continue;
        for(let i=0;i<count;i++){
          const t=state.time*.22+i*2.37+x;
          const px=x+Math.sin(t)*(.41+i*.029);
          const py=1.2+(i*.319+state.time*.073)%1.5;
          const pz=z+Math.cos(t*1.18)*.46;
          g.box(px,py,pz,.006,.007,.006,mul(map.spec.light,.39),SURFACE.light);
        }
      }
    }
    return g;
  }
  view(camera,yaw,pitch,fov,fog,flash) {
    const gl=this.gl,u=this.uniform;
    const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const z=1/Math.tan(fov*.5);
    gl.uniform3f(u.camera,...camera);
    gl.uniform3f(u.right,c,0,-s);
    gl.uniform3f(u.up,-s*sp,cp,-c*sp);
    gl.uniform3f(u.forward,s*cp,sp,c*cp);
    gl.uniform2f(u.zoom,z/this.aspect,z);
    gl.uniform3f(u.fog,...fog);
    gl.uniform1f(u.flash,flash);
  }
  playerLegs(g,p){
    const slide=p.slideAmount||0;
    const stride=p.stride||0,run=p.runBlend||0,gait=p.gait||0;
    const airborne=p.height>0;
    const height=p.height||0;
    const pants=mul(OPERATOR.coat,.83);
    g.transform(p.x,height,p.z,p.yaw);
    for(const side of [-1,1]){
      const phase=gait+(side===1?Math.PI:0);
      const swing=Math.sin(phase)*stride*(.26+run*.15);
      const rise=Math.max(0,Math.cos(phase));
      const stepLift=stride*(.12*rise*(1-run)+.105*rise*rise*run);
      const hip=[side*.17,.84-slide*.36,-.13];
      const knee=[side*.19,.46+slide*.045+(1-slide)*stepLift*.45,.18+slide*.50+(1-slide)*swing*.53];
      const footZ=(.25+swing+(airborne?.1:0))*(1-slide)+(.96+side*.12)*slide;
      const footY=.075+(1-slide)*(airborne?.09:stepLift)+slide*.045;
      const ankle=[side*.22,footY+.025,footZ];
      g.limb(hip,knee,.115,.83,pants,SURFACE.fabric,7);
      g.limb(knee,ankle,.091,.78,pants,SURFACE.fabric,7);
      g.form(side*.19,knee[1],knee[2]+.058,.18,.17,.13,OPERATOR.glove,SURFACE.fabric,.84);
      g.form(side*.22,footY,footZ+.087,.157,.145,.29,OPERATOR.glove,SURFACE.fabric,.87);
      g.box(side*.22,footY-.045,footZ+.09,.159,.036,.29,COAL,SURFACE.metal);
    }
  }
  weapon(state,gun=state.player.loadout[state.player.slot]){
    const g=this.gunGeometry.reset(),p=state.player;
    const def=WEAPONS[gun.id];
    const stride=p.stride||0,run=(p.runBlend||0)*stride;
    const gait=p.gait||0,sliding=p.slideAmount||0;
    const swing=Math.sin(gait)*(.018+run*.012)*stride;
    const repair=Math.sin(Math.PI*animationProgress(state.time,p.repairBegan,BOARD_PLACE_TIME,1));
    const bounce=(1-Math.cos(gait*2))*.5*(.018-run*.009)*stride+.14*repair;
    if(def.shape==="blade"){
      const attacking=p.slashEnd>state.time;
      const elapsed=MELEE_DURATION-(p.slashEnd-state.time);
      const reach=attacking?clamp(Math.min(elapsed/MELEE_CONTACT,(MELEE_DURATION-elapsed)/(MELEE_DURATION-MELEE_CONTACT)),0,1):0;
      const thrust=reach*reach*(3-2*reach);
      if(attacking){
        g.transform((.25-.18*thrust)*Math.min(1,this.aspect),-.37+.22*thrust,
          .43+.29*thrust,-.25+.23*thrust,.21-.19*thrust,-.2+.18*thrust);
      }else{
        g.transform((.205+swing+sliding*.06)*Math.min(1,this.aspect),
          -.19-bounce-sliding*.085,.48,-.43+run*.25,.14*run+.18*sliding,-.13*sliding);
      }
      g.form(.072,-.111,-.127,.155,.145,.234,OPERATOR.coat,SURFACE.fabric,1.13);
      g.form(.016,-.038,-.066,.134,.133,.178,OPERATOR.glove,SURFACE.fabric,.94);
      const camo=state.camos&&CAMOS[state.camos[gun.id]];
      const baseColor=gun.level?mul(def.color,1+gun.level*.12):def.color;
      const color=camo?camo.mult.map((m,i)=>Math.min(1,baseColor[i]*m)):baseColor;
      bladeMesh(g,0,gun.id==="breach"?.438:.343,color);
      return g;
    }
    const sight=weaponOptic(gun),aimed=activeOptic(state)==="reflex";
    const reload=p.reload>state.time?animationProgress(state.time,p.reloadBegan,p.reload-p.reloadBegan,1):1;
    const dip=Math.sin(reload*Math.PI)*.24;
    const kick=Math.max(0,p.flash-state.time)*1.3;
    const [w,h,l]=def.compact?[.099,.086,.306]:GUN_PROFILES[def.shape],opticY=h*.61+.063;
    g.transform((aimed?0:.194+swing+sliding*.06)*Math.min(1,this.aspect),
      aimed?-opticY:-.223-bounce-dip-sliding*.085-run*.065,.50-kick*.49,
      aimed?0:-.143+run*.29-sliding*.12,aimed?0:run*.21+sliding*.17,
      aimed?0:swing*.95-sliding*.20);
    const camo=state.camos&&CAMOS[state.camos[gun.id]];
    const baseColor=gun.level?def.color.map((v,i)=>Math.min(1,v+(i===0?.19:.07))):def.color;
    const color=camo?camo.mult.map((m,i)=>Math.min(1,baseColor[i]*m)):baseColor;
    const slide=mul(color,.97),receiver=mul(color,.61),edge=mul(color,1.19);
    const sidearm=def.shape==="pistol";
    const forearm=Math.min(.19,l*.30);
    g.form(.087,-.18,-.142,.149,.139,.29,OPERATOR.coat,SURFACE.fabric,1.21,-.104);
    g.form(.038,-.115,-.085,.126,.110,.177,OPERATOR.glove,SURFACE.fabric,.76,-.028);
    g.form(-.108,-.137,forearm,.144,.143,.244,OPERATOR.coat,SURFACE.fabric,.88,.121);
    g.form(-.055,-.081,forearm+.039,.112,.088,.149,OPERATOR.glove,SURFACE.fabric,.87,.033);
    for(let i=0;i<3;i++){
      g.form(-.024,-.058,forearm+i*.026,.057,.050,.028,mul(OPERATOR.glove,1.32),SURFACE.fabric,.88);
    }
    g.box(-.087,-.118,forearm+.032,.065,.049,.075,OPERATOR.trim,SURFACE.fabric);
    g.form(0,-.061,-.069,.092,.151,.121,receiver,SURFACE.fabric,.76,.102);
    g.form(0,-.018,.039,w*.83,h*.71,l*.83,receiver,SURFACE.metal,.91,.035);
    g.form(0,h*.29,.066,w,h*.63,l*.90,slide,SURFACE.metal,.99,.016);
    g.form(0,h*.61,.055,w*.63,.014,l*.75,edge,SURFACE.metal,.95);
    g.hollowTube(0,h*.24,l*.59,.027,l*.24,.008,receiver,12);
    g.hollowTube(0,h*.24,l*.73,.034,.059,.008,color,12);
    for(const sign of [-1,1]){
      g.box(sign*w*.499,h*.252,.069,.007,.034,l*.355,mul(slide,.55),SURFACE.metal);
      for(let i=0;i<5;i++)g.box(sign*w*.48,h*.24,-.115+i*.022,.011,.039,.009,mul(color,.49),SURFACE.metal);
      for(const z of [-.095,.18])g.pipe(sign*w*.5,h*.22,z,.007,.012,mul(edge,.84),0,SURFACE.metal,8,true);
    }
    if(!sidearm){
      g.form(0,-.105,.084,.089,.174,.146,COAL,SURFACE.metal,.76,.032);
      g.form(0,-.048,l*.40,w*.77,.059,l*.335,mul(color,.52),SURFACE.paint,.85);
      for(let i=0;i<5;i++)g.box(0,-.047,l*.30+i*.023,w*.8,.019,.006,mul(COAL,1.3),SURFACE.metal);
      g.form(0,-.042,-l*.25,w*.66,.071,.163,mul(color,.66),SURFACE.fabric,.76,.049);
    }
    modelOptic(g,sight,opticY,sidearm?-.047:-.004,aimed);
    if(def.shape==="shotgun")g.pipe(0,-.025,.28,.058,.185,mul(WOOD,1.03),2,SURFACE.wood,8,true);
    if(def.shape==="arc"||def.shape==="emitter"){
      const glow=def.shape==="arc"?BLUE:ORANGE;
      g.box(0,.09,.146,.187,.028,.156,glow,SURFACE.light);
      g.pipe(0,h*.26,.188,.077,.055,glow,2,SURFACE.light,10);
    }
    if(def.shape==="double"){
      for(const x of [-.03,.03])g.pipe(x,.035,l*.56,.032,.31,receiver,2,SURFACE.metal,8,true);
    }
    if(def.shape==="heavy")g.form(-.105,-.073,.124,.155,.111,.232,OCHRE,SURFACE.paint,1);
    if(kick>0){
      g.form(0,.04,l*.79,.102+kick,.09+kick,.32,def.splash?BLUE:ORANGE,SURFACE.light,.64);
      g.box(0,.04,l*.90,.06,.057+kick,.11,[1,.81,.5],SURFACE.light);
    }
    return g;
  }
  drawWeapon(state,optic){
    if(state.player.lethalEquipped&&!(state.player.slashEnd>state.time)){
      const id=state.player.lethalIndex;
      const throwProgress=animationProgress(state.time,state.player.thrownAt,.42,1);
      const sweep=Math.sin(Math.PI*throwProgress);
      const pose=throwProgress===1?"lethal/"+id+"/"+Boolean(state.player.lethals[id]):"";
      if(!pose||this.cachedWeaponPose!==pose){
        const geo=this.gunGeometry.reset();
        geo.transform(.20-.10*sweep,-.24+.16*sweep,.59+.21*sweep,-.21-.37*sweep,.18+.7*sweep);
        geo.form(.025,-.09,-.08,.22,.18,.28,OPERATOR.glove,SURFACE.fabric,.84);
        if(throwProgress>.82&&state.player.lethals[id]){
          geo.form(0,.01,0,.15,.24,.14,THROWABLES[id].color,SURFACE.paint,.85);
          geo.box(0,.145,0,.075,.065,.075,STEEL,SURFACE.metal);
        }
        this.weaponCount=this.upload(this.gunBuffer,geo,this.gl.DYNAMIC_DRAW);
        this.cachedWeaponPose=pose;
      }
      this.draw(this.gunBuffer,this.weaponCount);
      return;
    }
    const p=state.player,slashing=p.slashEnd>state.time;
    if(!slashing&&optic&&optic!=="reflex")return;
    const gun=slashing?p.loadout[SLOTS.knife]:p.loadout[p.slot];
    const moving=p.stride>.001||p.slideAmount>.001||p.runBlend>.001||p.reload>state.time||p.flash>state.time||slashing||state.time-p.repairBegan<BOARD_PLACE_TIME;
    const pose=moving?"":[gun.id,gun.level,optic,this.aspect].join("/");
    if(!pose||pose!==this.cachedWeaponPose){
      this.weaponCount=this.upload(this.gunBuffer,this.weapon(state,gun),this.gl.DYNAMIC_DRAW);
      this.cachedWeaponPose=pose;
    }
    this.draw(this.gunBuffer,this.weaponCount);
  }
  rayReflections(state,active,reconstructed,shadows){
    const gl=this.gl,u=this.uniform,p=state.player;
    gl.uniform1f(u.rayMode,Number(active));
    if(!active)return;
    gl.uniform3f(u.rayEye,p.x,playerEyeHeight(p),p.z);
    gl.uniform3f(u.rayTint,...state.map.spec.light);
    if(reconstructed){
      this.bindRayGrid(state.map);
      gl.uniform1f(u.rayShadows,Number(shadows!=="off"));
      return;
    }
    let first=null,second=null,a=Infinity,b=Infinity;
    for(const point of state.map.spec.lamps){
      const distance=(point[0]-p.x)**2+(point[1]-p.z)**2;
      if(distance<a){second=first;b=a;first=point;a=distance;}
      else if(distance<b){second=point;b=distance;}
    }
    if(!first){gl.uniform1f(u.rayMode,0);return;}
    second??=first;
    gl.uniform3f(u.rayLampA,first[0],this.ceiling-.26,first[1]);
    gl.uniform3f(u.rayLampB,second[0],this.ceiling-.26,second[1]);
  }
  render(state,quality,adaptiveScale=1,options=EFFECT_PRESETS[quality]) {
    const gl=this.gl,p=state.player;
    const output=this.resize(quality,adaptiveScale,options);
    const highRays=options.rt==="high";
    const reconstructed=this.useScene(highRays);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,this.atlas);
    if(!this.atlasUploaded&&atlasImage.complete&&atlasImage.naturalWidth){
      gl.bindTexture(gl.TEXTURE_2D,this.atlas);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlasImage);
      // Mipmaps plus anisotropic filtering keep grazing walls and floors from
      // shimmering or turning into speckle at distance. One-time upload cost.
      const powerOfTwo=(atlasImage.naturalWidth&(atlasImage.naturalWidth-1))===0&&(atlasImage.naturalHeight&(atlasImage.naturalHeight-1))===0;
      try{
        if(!powerOfTwo)throw new Error("atlas is not power-of-two");
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        this.atlasMip=true;
        if(this.atlasFilter){
          const max=gl.getParameter(this.atlasFilter.MAX_TEXTURE_MAX_ANISOTROPY_EXT)||1;
          gl.texParameterf(gl.TEXTURE_2D,this.atlasFilter.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,max));
        }
      }catch(error){
        this.atlasMip=false;
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      }
      this.atlasUploaded=true;
    }
    const fog=state.map.spec.fog;
    gl.clearColor(...fog,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const flash=p.flash>state.time?1:0;
    const optic=activeOptic(state);
    gl.uniform1f(this.uniform.waterTime,state.time%(TAU*10));
    gl.uniform1f(this.uniform.wetHighlights,Number(options.reflections));
    gl.uniform1f(this.uniform.materialDetail,[.84,.95,1,1.09][this.detail]);
    const fov=worldFov(state);
    const eye=playerEyeHeight(p);
    this.view([p.x,eye,p.z],p.yaw,p.pitch,fov,fog,flash);
    this.rayReflections(state,highRays,reconstructed,options.shadows);
    gl.uniform1f(this.uniform.lamp,this.detail>0?1:.75);
    this.drawChunks(p,fov,this.aspect);
    const actors=this.actors(state,eye,fov);
    if(!optic&&(p.pitch<-.34||p.slideAmount>.20))this.playerLegs(actors,p);
    this.draw(this.dynamicBuffer,this.upload(this.dynamicBuffer,actors,gl.DYNAMIC_DRAW));
    this.drawEffects(state,options);
    if(this.glassCount){
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      this.draw(this.glassBuffer,this.glassCount);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(this.uniform.rayMode,0);
    this.view([0,0,0],0,0,1.26,[.07,.065,.058],flash);
    gl.uniform1f(this.uniform.lamp,.48);
    this.drawWeapon(state,optic);
    if(output)this.post.present(output,output.fsr?this.fsr:null);
  }
}
