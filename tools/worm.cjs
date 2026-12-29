// Offline mesh baker. Run from the project root with node and sharp.
const sharp=require('sharp'),fs=require('fs');
const {min,max,sin,cos,pow,PI,hypot,abs,floor,ceil}=Math;
const TAU=2*PI,W=320,H=352,aa=2,w=W*aa,h=H*aa,S=1.52*aa;
const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]),sub=(a,b)=>add(a,b,-1);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=([x,y,z],[X,Y,Z])=>[y*Z-z*Y,z*X-x*Z,x*Y-y*X];
const norm=a=>a.map(x=>x/(hypot(...a)||1));
const sat=x=>min(1,max(0,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
const mul=(rgb,s)=>rgb.map(v=>v*s),mix=(a,b,s)=>add(a,sub(b,a),s);
const camera=[0,.742,.67],sun=norm([-.64,-.27,.93]);
const project=p=>[164*aa+S*p[0],268*aa+S*(.67*p[1]-.742*p[2]),S*dot(p,camera),p[2]];
const depth=new Float32Array(w*h),pixels=Buffer.alloc(w*h*4);
function vtx(p){return {p,s:project(p)}}
function tri(a,b,c,shade){
 const [x,y,z,g]=a.s,[x1,y1,z1,g1]=b.s,[x2,y2,z2,g2]=c.s;
 if(max(g,g1,g2)<0)return;
 const i0=max(0,ceil(min(x,x1,x2))),i1=min(w-1,floor(max(x,x1,x2)));
 const j0=max(0,ceil(min(y,y1,y2))),j1=min(h-1,floor(max(y,y1,y2)));
 const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-dy*ex;
 if(abs(det)<.0001)return;
 let normal=norm(cross(sub(b.p,a.p),sub(c.p,a.p)));
 if(dot(normal,camera)<0)normal=mul(normal,-1);
 const diffuse=dot(normal,sun),rim=pow(1-dot(normal,camera),3);
 const light=.76+.36*diffuse+.13*rim;
 const r=shade[0]*light+13*rim,G=shade[1]*light+7*rim,B=shade[2]*(light*.9+.08)+4*rim;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
  let u=((i-x)*ey-(j-y)*ex)/det,v=((j-y)*dx-(i-x)*dy)/det;
  if(u<-.00001||v<-.00001||u+v>1.00001||g+(g1-g)*u+(g2-g)*v<0)continue;
  const D=z+(z1-z)*u+(z2-z)*v,k=j*w+i;
  if(D<=depth[k])continue;
  depth[k]=D;let m=k*4;
  pixels[m]=min(255,r);pixels[m+1]=min(255,G);pixels[m+2]=min(255,B);pixels[m+3]=255;
 }
}
function strip(a,b,color){
 for(let i=0;i<a.length;i++){
  let j=(i+1)%a.length,rgb=typeof color==='function'?color(i):color;
  tri(a[i],a[j],b[i],rgb);tri(b[i],a[j],b[j],rgb)
 }
}
function ink(){
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let i=x+y*w;if(depth[i]<-1e5)continue;
  if(x===0||y===0||x===w-1||y===h-1)throw Error('clipped sprite');
  let d=depth[i]-min(depth[i-w],depth[i+w],depth[i-1],depth[i+1]);
  let e=depth[i]-min(depth[i-w*2],depth[i+w*2],depth[i-2],depth[i+2]);
  let k=d>1e5?.95:d>S*7?.65:e>1e5?.68:e>S*11?.33:0;
  for(let c=0;c<3;c++)pixels[i*4+c]=pixels[i*4+c]*(1-k)+(26-c*7)*k;
 }
}
// Sweep a segmented hide along the neck. Its bottom continues through
// the sand plane, which clips the mesh during emergence and withdrawal.
function render(t){
 depth.fill(-1e6);pixels.fill(0);
 const ramp=(a,b)=>smooth((t-a)/(b-a));
 const strike=ramp(.12,.63),roar=ramp(.69,1.07),dive=ramp(1.25,2.22);
 const gape=(.89+.11*strike-.84*ramp(.39,.59)+.84*roar-.89*ramp(1.26,1.79));
 const z=-36+186*(1-pow(1-sat((t+.08)/1.13),1.55))-14*ramp(.40,.66)+16*roar-193*dive;
 const theta=.23+.68*strike+.32*roar-.98*dive+.08*sin(6*t);
 const yaw=-.5-.14*strike+.29*dive+.13*sin(t*4);
 const D=[sin(yaw),cos(yaw),0],B=[cos(yaw),-sin(yaw),0];
 const tangent=a=>[sin(a)*D[0],sin(a)*D[1],cos(a)];
 const A=tangent(theta),N=cross(A,B);
 const pos=[-2-(14*strike+9*roar)*(1-dive)+8*dive,1+(14*strike+13*roar)*(1-dive),z];
 const V=(phi,T=N)=>add(mul(B,cos(phi)),T,sin(phi));
 const point=(phi,rad,forward)=>add(add(pos,V(phi),rad),A,forward);
 const n=144,arr=f=>Array.from({length:n},(_,i)=>f(i*TAU/n,i));
 function flare(p){return pow(.5+.5*cos(4*p+.75+.16*sin(3*p)),3.6)}
 const face=(p,rad,f)=>vtx(point(p,rad,f));
 const noise=(p,u)=>.61*sin(7*p+u*.27)+.48*cos(13*p-u*.09)+.35*sin(28*p+.18*u);
 const mouth=(p)=>27*gape+4+(gape*15+6)*flare(p)+1.6*sin(2*p)*gape;
 const base=(p)=>40+flare(p)*10*gape+noise(p,0);
 const lip=p=>7+(15+4*gape)*flare(p)+sin(p*7)+10*(1-gape);
 let first=arr(p=>face(p,base(p),-5));
 let prev=first,axis=add(pos,A,-5),oldAngle=theta;
 for(let u=1;u<=272;u++){
  let angle=theta*(1-smooth(u/106))-.33*smooth((u-74)/56)+.09*sin(t*4+u*.055);
  axis=add(axis,tangent((angle+oldAngle)*.5),-1);oldAngle=angle;
  if(axis[2]<-55)break;
  const T=cross(tangent(angle),B);
  let colors=[];
  const ring=arr(p=>{
   let s=u+smooth(u/20)*(1.7*cos(p*3+1)+1.3*sin(6*p-.05*u)+.64*sin(9*p+.1*u)),r=s%18,belt=floor(s/18);
   let seam=pow(.5+.5*cos(5*p+.55*sin(u*.05)+1.3),26);
   const edge=smooth(r/3)*(1-smooth((r-15)/3)),shine=pow(sin(PI*r/18),.4);
   let rad=40+3.8*sin(u*.042)+2.8*cos(u*.074)+noise(p,u)*.68+3*shine+.1*r-1.3*seam;
   rad=base(p)+(rad-base(p))*smooth(u/15);
   let color=mix([115,74,51],[204,151,97],.53+.35*sin(p)+.11*sin(9*belt+2));
   color=mul(color,(.3+.54*edge+.16*shine+.19*pow(max(0,1-abs(r-4)/3),2))*(1-.32*seam)*(.99+.045*noise(p,u)+.036*cos(57*p+sin(u*.6))));
   if(sin(38*p+u*.1)+cos(u*1.65+4*p)>1.93)color=mul(color,1.29);
   colors.push(color);
   return vtx(add(axis,V(p,T),rad))
  });
  strip(prev,ring,i=>colors[i]);prev=ring
 }
 // Four mobile mandibles with a bevel over the softer inner lip.
 prev=first;
 for(let j=1;j<=18;j++){
  let k=j/18;
  let ring=arr(p=>face(p,base(p)*(1-k)+mouth(p)*k+3.6*sin(k*PI),-5+(lip(p)+5)*smooth(k)+1.35*sin(k*PI)));
  strip(prev,ring,i=>{
   let p=i*TAU/n;
   return mul(mix([137,84,55],[244,190,122],smooth(k*1.5)),(.69+.30*smooth(j/4))*(1-.47*smooth((j-15)/3))*(.95+.09*noise(p,j)+.04*sin(17*p+j*.16)-.46*pow(.5-.5*cos(4*p+.75+.12*sin(3*p)),10)-.07*cos(24*p+sin(k*7))))
  });prev=ring
 }
 for(let j=1;j<=38;j++){
  let k=j/38;
  let ring=arr(p=>face(p,(mouth(p)-1.4*sin(PI*k*5))*(1-k),lip(p)*(1-smooth(k*2))-34*k));
  strip(prev,ring,i=>{
   let p=i*TAU/n;
   return mul(mix([179,73,65],[27,8,14],smooth(k*1.53)),.85+.19*cos(19*p+sin(k*4)*.45)+.17*sin(k*42)+(j===3?.35:0))
  });prev=ring
 }
 for(let row=0;row<2;row++){
  let count=row?20:26;
  for(let i=0;i<count;i++){
   let p=(i+.5*row+.086*cos(7*i))*TAU/count;
   let radius=mouth(p)*(row?.68:.9),length=(row?6:10)*(.64+.34*gape)*(.89+.2*sin(i*7.39));
   let start=lip(p)*(row?.23:.88)-(row?10:2),thick=min(2.65,radius*2.8/count)*(row?.84:1);
   let lateral=V(p+PI/2),radial=V(p);
   let last;
   for(let j=0;j<=6;j++){
    let k=j/6,c=point(p,radius-length*k,start+sin(k*1.85)*5.7);
    let ring=Array.from({length:8},(_,r)=>{
     let q=r*TAU/8;
     return vtx(add(add(c,lateral,cos(q)*thick*(1-k*k)),add(A,radial,k*.7),sin(q)*thick*(1-k*k)))
    });
    if(last)strip(last,ring,mul(mix([142,85,55],[255,241,192],smooth(k*2.5)),row?.7:1.16));
    last=ring
   }
  }
 }
 ink();
 const q=project(point(0,0,5));
 return [Math.round(q[0]/aa-164),Math.round(q[1]/aa-268)]
}
(async()=>{
 let frames=[],mouths=[];
 for(let i=0;i<80;i++){
  mouths.push(render((i-3)*.03));
  let input=await sharp(pixels,{raw:{width:w,height:h,channels:4}}).resize(W,H).png().toBuffer();
  frames.push({input,left:i%8*W,top:floor(i/8)*H})
 }
 await sharp({create:{width:8*W,height:10*H,channels:4,background:'#00000000'}}).composite(frames).webp({quality:93,alphaQuality:96,effort:5}).toFile('dist/art/breach.webp');
 let src=fs.readFileSync('dist/game.js','utf8');
 if(src.includes('const mawPath='))fs.writeFileSync('dist/game.js',src.replace(/const mawPath=.*?;/,'const mawPath='+JSON.stringify(mouths)+';'));
 console.log(JSON.stringify(mouths));
})().catch(e=>{console.error(e);process.exitCode=1});

