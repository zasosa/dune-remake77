// Bake a 2D animation strip using the same orthographic depth buffer as armor.
const sharp=require('sharp');
const elite=process.argv.includes('--commandos');
const S=216,N=108,sc=4.55,tau=Math.PI*2,PI=Math.PI;
const pix=Buffer.alloc(S*S*4),depth=new Float32Array(S*S);
const rgb=s=>s.match(/../g).map(x=>parseInt(x,16));
const black=rgb('211d26'),iron=rgb('504951'),steel=rgb('958c81'),white=rgb('fff1dd'),boot=rgb('342933');
let team,coat,trim,edge,glass,shadow,cs,sn,fall,fx,fy;
const sun=[-.49,-.52,.70];
const shift=(a,b,t=1)=>a.map((x,i)=>x+t*b[i]),sub=(a,b)=>shift(a,b,-1),length=a=>Math.hypot(...a);
function proj([x,y,z]){
 if(fall){let c= Math.cos(fall),s=Math.sin(fall),h=z-12;y+=5*s;let yt=y*c+h*s;z=Math.max(1.6,12*c+2*s-y*s+h*c);y=yt}
 let u=x*cs-y*sn,v=x*sn+y*cs;
 return [u*sc+S*.5,(v*.683-(z-12)*.73)*sc+S*.5,v*.73+z*.683]
}
function rod(a,b,r,c,r2=r){
 const A=proj(a),B=proj(b);r*=sc;r2*=sc;
 let rad=Math.max(r,r2),x0=Math.max(1,Math.floor(Math.min(A[0],B[0])-rad)),x1=Math.min(S-2,Math.ceil(Math.max(A[0],B[0])+rad)),y0=Math.max(1,Math.floor(Math.min(A[1],B[1])-rad)),y1=Math.min(S-2,Math.ceil(Math.max(A[1],B[1])+rad));
 let dx=B[0]-A[0],dy=B[1]-A[1],dz=(B[2]-A[2])*sc,dr=r2-r,den=dx*dx+dy*dy,inv=1/Math.max(.0001,den),slope=dz/Math.sqrt(den+dz*dz+.00001);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  let u=x-A[0],v=y-A[1],t=(u*dx+v*dy)*inv,U=u-t*dx,V=v-t*dy;
  let R=r+dr*Math.min(1,Math.max(0,t)),w=R*R-U*U-V*V;if(w<0)continue;
  t=den<.01?(dz>0?1:0):Math.min(1,Math.max(0,t+slope*Math.sqrt(w*inv)));
  U=u-t*dx;V=v-t*dy;R=r+dr*t;w=R*R-U*U-V*V;if(w<=0)continue;
  let z=Math.sqrt(w),D=A[2]*sc+t*dz+z,i=y*S+x;
  if(depth[i]>=D)continue;
  let sun=(-.54*U-.72*V+.435*z)/R;
  let k=.46+.6*Math.max(0,sun)+.26*Math.max(0,sun)**7+.08*(sun>0)+.04*(sun>.48);
  depth[i]=D;let p=i*4;
  for(let j=0;j<3;j++)pix[p+j]=Math.min(255,c[j]*k);
  pix[p+3]=255
 }
}
const ball=(a,r,c)=>rod(a,a,r,c);
function knee(a,b,l,side){
 let v=sub(b,a),d=length(v),h=Math.sqrt(Math.max(.1,l*l-d*d*.25));
 return shift(shift(a,v,.5),[side*.17,v[2]/d,-v[1]/d],h)
}
function man(n,f){
 cs=Math.cos(tau*n/16);sn=Math.sin(tau*n/16);
 let run=f<16,aim=f>=20&&f<=24,relax=f>=16&&f<20,ph=f/16,w=run?Math.cos(tau*(ph-.18)):0;
 let kick=aim?[0,1,.68,.29,.08][f-20]:0,breath=relax?(f-17.5)*.18:0;
 let brace=aim?1:0;
 fall=f>=25?[.06,.16,.36,.72,1.21,1.47,1.56][f-25]:0;
 let sway=run?Math.sin(tau*(ph+.145))*.59:0;
 let hip=run?12.45-.96*Math.cos(tau*(ph-.14)*2):12.3-1.35*brace-.95*Math.sin(fall*2);
 for(let s of [-1,1]){
  let t=(ph+(s<0?.5:0))%1;
  // Fixed foot on the ground for 32 percent of a stride. Follow with a heel lift and forward swing.
  let u=Math.max(0,(t-.32)/.68),lift=Math.sin(PI*u),Y=run?(t<.32?(t-.16)*36:5.76*Math.cos(PI*u)+3.25*Math.sin(tau*u)):s*(1.55+2.1*brace);
  let X=s*(run?1.85:2.65+.48*brace),Z=1.12+(run?lift*(4.25+1.62*Math.cos(PI*u)):0);
  let A=[s*1.87+sway,1.08*w*s,hip],B=[X,Y,Z],K=knee(A,B,6.48,s);
  let toe=[X+s*.28,Y-2.18+.61*lift,Math.max(.96,Z-.24-1.46*lift)];
  rod(A,K,1.89,shadow,1.62);rod(K,B,1.56,team===3?coat:shadow,1.23);
  rod(B,toe,1.34,boot,1.19);rod(shift(B,[0,0,.2]),shift(B,sub(K,B),.54),1.40,team===3?edge:coat,1.55);
  rod(K,shift(K,[0,-.89,.03]),1.69,coat,1.53);
  rod(shift(K,[0,0,.68]),shift(K,[0,-1.54,.63]),1.19,team===3?edge:trim,1);
 }
 let offset=run?-1.45:.1-.8*brace+.62*kick,twist=run?.88*w:.55;
 function P(x,y,z){return [x+sway*.61,y+offset*(z/7)+x*twist*.19,hip+z+breath*z/7]}
 rod(P(-1.73,0,0),P(1.73,0,0),2.03,boot);
 rod(P(0,0,1.7),P(0,0,5.9),3.07,shadow,3.95);
 for(let s of [-1,1]){
  rod(P(s*1.42,-1.25,3.3),P(s*1.65,-1.45,6.18),1.89,coat,2.12);
  rod(P(s*2.95,-.86,.44),P(s*3.05,-.86,1.35),1.11,edge);
  rod(P(s*1.12,2.47,3),P(s*1.12,2.47,7.3),1.89,iron);
  rod(P(s*1.12,3.25,3.2),P(s*1.12,3.25,7.2),1.34,trim);
 }
 rod(P(-1.85,3.22,5.42),P(1.85,3.22,5.42),.55,edge);
 if(team!==3)rod(P(-2.13,2.8,6),P(-2.13,2.8,11.86),.29,black);
 rod(P(0,0,7.4),P(0,-.45,8.92),2.67,trim);
 if(team===3){
  let tail=P(-3.4,4.8,6.2+.6*w);rod(P(-1,0,8.5),tail,1.44,trim,1.41);rod(tail,P(-2.64-w,run?10.8:7.1,run?6.4+1.5*w:2.8+breath),1.12,trim,.44)
 }
 // Rifle goes from a low ready position into the shoulder. Both wrists follow the stock.
 let rx=aim?-.065:-.535-.089*w,ry=aim?-.998:-.833+.057*w,rz=aim?.026+kick*.075:-.28-.062*w;
 let shoulder=P(2.62,-2.03+kick*1.2,aim?7.41:5.5+.45*w);
 let R=(t,h=0)=>shift(shift(shoulder,[rx,ry,rz],t),[0,0,h]);
 let grip=R(3.42,-.82),front=R(7.77,-.42);
 for(let s of [-1,1]){
  let A=P(4.05*s,.04,6.56),B=s>0?grip:front,E=shift(A,sub(B,A),s>0?.45:.53);
  E[0]+=s*(s>0?2:2.26);E[2]-=s>0?3.58:2.87;
  rod(A,E,1.83,shadow,1.62);rod(E,B,1.54,coat,1.21);
  rod(A,shift(A,sub(E,A),.29),2.23,coat,2);
  rod(shift(A,[-.97,0,1.69]),shift(A,[.97,0,1.69]),.97,trim);
  rod(shift(B,sub(E,B),.24),B,1.37,boot,1.29)
 }
 rod(R(-.86),R(9.32),1.25,black,.97);rod(R(1),R(7.5),.98,iron);
 rod(R(4.85),R(5,-2.45),.88,black);rod(R(8.41),R(13.33),.58,steel);rod(R(12.45),R(14.1),.86,black);
 rod(R(2.13,1.07),R(5.26,1.08),.6,steel);rod(R(6.29,.12),R(8.82,.12),.8,edge);
 // Helmet, respirator and contrasting faction stripe.
 const H=(x,y,z)=>shift(P(0,-.89+kick*.21,10.52),[x,y,z]);
 ball(H(0,0,0),3.45,team===3?edge:coat);ball(H(0,-1.55,-.62),2.67,black);
 rod(H(-1.78,-2.61,-.05),H(1.78,-2.61,-.05),1.16,black);
 rod(H(-1.62,-3.13,.14),H(1.62,-3.13,.14),.77,glass);
 rod(H(-1.54,-3.73,.42),H(-.41,-3.73,.42),.23,white);
 if(team===3){
  rod(H(0,0,1.63),H(0,.86,1.03),2.67,coat);rod(H(-1.73,-2.28,1.32),H(1.73,-2.28,1.32),1.09,coat);
  rod(H(-1.61,-2.87,-1.61),H(1.61,-2.87,-1.61),1.12,trim)
 }else{
  rod(H(-1.84,-2.1,1.27),H(1.84,-2.1,1.27),.99,coat);
  rod(H(0,-1.93,2.04),H(0,0,2.58),1.12,trim);rod(H(0,0,2.58),H(0,2.43,1.48),1.1,trim);
  for(let s of [-1,1])ball(H(s*3.04,-.42,-.42),1.18,edge);
  ball(H(0,-3.31,-1.29),1,iron)
 }
 if(elite){
  // Field gear follows the same joint transforms as the regular soldiers.
  if(team===0){
   rod(P(0,3.8,2.4),P(0,3.8,7.9),3.23,coat);
   rod(P(-2.1,7,5.3),P(2.1,7,5.3),.72,trim);
   rod(P(0,7,3.2),P(0,7,7.4),.72,trim);
   rod(H(-2.83,-2.21,-.7),H(-2,-4.48,-1.66),.46,edge);
   ball(H(0,3.18,-1.4),1.88,rgb('472b29'))
  }else if(team===1){
   for(let j=-2;j<=2;j++)rod(H(j*1.12,-.38,2.3),H(j*1.1,1.46,4.48-.25*j*j),1.64,rgb('d6641f'),.77);
   for(let d of [-1,1]){
    const c=P(4.53*d,0,6.47);
    ball(c,2.93,trim);rod(shift(c,[-1,0,2.7]),shift(c,[1,0,2.7]),.48,edge);
    rod(P(d*2.38,4.54,2.21),P(d*2.38,4.54,8.77),1.52,trim);
    ball(H(d*1.4,-3.58,-1.37),1.34,trim)
   }
  }else if(team===2){
   rod(H(-2.6,-2.78,.45),H(2.6,-2.78,.45),1.09,glass);
   rod(H(0,-1.98,2.81),H(0,2.1,3.42),.85,edge);
   for(let d of [-1,1]){
    rod(P(d*2.42,3.28,5),P(d*5,4.1,13.1),.65,iron,.39);
    ball(P(d*5,4.1,13.1),.84,trim)
   }
   ball(P(0,5,6.68),2.8,edge);ball(P(0,7.45,6.68),1.42,trim)
  }else{
   rod(H(-2.57,-1.44,1.49),H(2.57,-1.44,1.49),1.61,trim);
   for(let d of [-1,1]){ball(H(d*1.3,-2.1,2.58),1.42,edge);ball(H(d*1.3,-2.9,3.28),.94,iron)}
   rod(P(3.16,4.1,.6),P(3.16,4.1,13.02),1.5,edge);
   for(let z of [3,10.4,13.3])ball(P(3.16,4.1,z),1.75,z===10.4?trim:rgb('e6a451'));
   let tip=P(-4.35-w,run?13.43:9,run?6.8+w:1+breath);
   rod(P(-2.1,2.2,8.4),P(-4,6.2,7.2),1.99,trim);rod(P(-4,6.2,7.2),tip,1.9,trim,1.06);
  }
 }
}
function paint(n,f){
 pix.fill(0);depth.fill(-9999);man(n,f);
 const cell=Buffer.alloc(N*N*4);
 for(let y=2;y<S-2;y++)for(let x=2;x<S-2;x++){
  let i=x+y*S,a=depth[i],b=Math.max(depth[i-2],depth[i+2],depth[i-2*S],depth[i+2*S]);
  if(a<-999){if(b>-999){pix[i*4+3]=233;pix[i*4]=22;pix[i*4+1]=16;pix[i*4+2]=23}continue}
  if(b>a+5)for(let k=0;k<3;k++)pix[i*4+k]*=.58
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let r=0,g=0,b=0,a=0;
  for(let yy=y*2;yy<y*2+2;yy++)for(let xx=x*2;xx<x*2+2;xx++){
   let p=(xx+yy*S)*4,k=pix[p+3];r+=pix[p]*k;g+=pix[p+1]*k;b+=pix[p+2]*k;a+=k
  }
  let i=(y*N+x)*4;if(a){cell[i]=r/a;cell[i+1]=g/a;cell[i+2]=b/a;cell[i+3]=a/4}
 }return cell
}
(async()=>{
const W=N*32,H=N*64,atlas=Buffer.alloc(W*H*4);
for(team=0;team<4;team++){
 [coat,trim,edge,glass,shadow]=[['ffefd4','8e40b3','f8b742','6cc6dc','6d4685'],['847b7a','e23a27','b69b79','ff722f','502d37'],['cad3dc','86e936','606b72','acfc3e','37424b'],['dab788','119f9f','92633e','ffd36e','9b704a']][team].map(rgb);
 for(let n=0;n<16;n++)for(let f=0;f<32;f++){
  let a=paint(n,f);for(let y=0;y<N;y++)a.copy(atlas,((y+(team*16+n)*N)*W+f*N)*4,y*N*4,(y+1)*N*4);
 }
}
// Discard the transparent margin to reduce decoded texture memory.
const tile=92,width=tile*32,height=tile*64,compact=Buffer.alloc(width*height*4);
for(let row=0;row<64;row++)for(let f=0;f<32;f++)for(let y=0;y<tile;y++){
 let a=4*((row*N+y+8)*W+f*N+8),b=4*((row*tile+y)*width+f*tile);
 atlas.copy(compact,b,a,a+tile*4)
}
await sharp(compact,{raw:{width,height,channels:4}}).webp({quality:94,alphaQuality:99,effort:4}).toFile(elite?'dist/art/commandos.webp':'dist/art/patrol.webp');
})()
