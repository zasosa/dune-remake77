// Orthographic mechanical sprite baker. Local -Y is the nose. Z is height.
const sharp=require('sharp');
const scale=4,S=128*scale,tau=Math.PI*2,PI=Math.PI;
let pix=Buffer.alloc(S*S*4),depth=new Float32Array(S*S),cs,sn,zoom,team,type,top,coat,trim,edge,shadow,glass,strong;
const rgb=s=>s.match(/../g).map(x=>parseInt(x,16)), tint=(v,k)=>v.map(x=>Math.max(0,Math.min(255,x*k)));
const iron=rgb('514c49'),brass=rgb('c18e54'),black=rgb('211e21'),rubber=rgb('343035'),steel=rgb('aaa096'),lite=rgb('ede4ce'),light=rgb('fffacc'),red=rgb('ff5234'),glow=rgb('ffa931');
function point([x,y,z]){
 let a=x*cs-y*sn,b=x*sn+y*cs;
 return [S/2+a*zoom,S/2+(b*.819-(z-7)*.574)*zoom, b*.574+z*.819]
}
function tri(a,b,c,color){
 const [x1,y1,z1]=a,[x2,y2,z2]=b,[x3,y3,z3]=c,dx=x2-x1,dy=y2-y1,ex=x3-x1,ey=y3-y1,det=dx*ey-ex*dy;
 if(Math.abs(det)<.001)return;
 const x0=Math.max(0,Math.ceil(Math.min(x1,x2,x3))),x4=Math.min(S-1,Math.max(x1,x2,x3)),y0=Math.max(0,Math.ceil(Math.min(y1,y2,y3))),y4=Math.min(S-1,Math.max(y1,y2,y3));
 for(let y=y0;y<=y4;y++)for(let x=x0;x<=x4;x++){
 let u=((x-x1)*ey-(y-y1)*ex)/det,v=((y-y1)*dx-(x-x1)*dy)/det;
 if(u<-.0001||v<-.0001||u+v>1.0001)continue;
 let z=z1+(z2-z1)*u+(z3-z1)*v,j=y*S+x;if(depth[j]>z)continue;depth[j]=z;let w=j*4;
 pix[w]=color[0];pix[w+1]=color[1];pix[w+2]=color[2];pix[w+3]=255;
 }}
function face(points,col){
 const p=points.map(point);for(let i=1;i+1<p.length;i++)tri(p[0],p[i],p[i+1],col)
}
function block(x,y,z,w,h,d,col,cham=0.2,bev=.34,n=0){
 let r=Math.min(cham,w*.49,h*.49),b=Math.min(bev,w*.26,h*.26,d*.55);
 function rim(t,k){
 let a=w/2-t,l=h/2-t,j=Math.max(.01,r-t*.55);
 return (n?Array.from({length:n},(_,i)=>[a*Math.cos(tau*i/n),l*Math.sin(tau*i/n)]):[[-a+j,-l],[a-j,-l],[a,-l+j],[a,l-j],[a-j,l],[-a+j,l],[-a,l-j],[-a,-l+j]]).map(([u,v])=>[x+u,y+v,k])
 }
 let bot=rim(0,z),mid=rim(0,z+d-b),cap=rim(b,z+d);
 face(cap,col);
 for(let i=0;i<cap.length;i++){
 let j=(i+1)%cap.length,dx=mid[j][0]-mid[i][0],dy=mid[j][1]-mid[i][1],m=Math.max(.01,Math.hypot(dx,dy));
 let sun=((dx*cs-dy*sn)*.77-(dx*sn+dy*cs)*.64)/m;
 face([bot[i],bot[j],mid[j],mid[i]],tint(col,.48+.36*sun+.12*Math.abs(sun)));
 if(b>0)face([mid[i],mid[j],cap[j],cap[i]],tint(col,.92+.53*sun+.14*Math.max(0,sun)**6))
 }
}
const disc=(x,y,z,r,h,c)=>block(x,y,z,2*r,2*r,h,c,0,.32,14);
function tube(x,y,z,r,l,c){
 let N=12,p=(i,Y)=>[x+Math.sin(tau*i/N)*r,Y,z+Math.cos(tau*i/N)*r],front=[];
 for(let i=0;i<N;i++){let t=tau*(i+.5)/N,lit=Math.cos(t)*.78-Math.sin(t)*(.7*cs+.4*sn);front.push(p(i,y-l/2));face([p(i,y-l/2),p(i+1,y-l/2),p(i+1,y+l/2),p(i,y+l/2)],tint(c,.47+.62*Math.max(0,lit)+.28*Math.max(0,lit)**9))}
 face(front,tint(c,.32))
}
function grate(x,y,z,w,h,n){
 block(x,y,z,w,h,.4,black,.35,.1);
 for(let i=0;i<n;i++)block(x,y-h/2+(i+.5)*h/n,z+.4,w-.5,h/n*.52,.5,iron,.08,.12)
}
function track(x,w,l){
 block(x,0,0,w,l,6,rubber,1.9,1);
 for(let y=-l/2+.55;y<l/2;y+=1.5){
 block(x,y,1,w+.2,1.12,5.5,iron,.16,.16);
 block(x,y,6.4,w-.46,.55,.28,steel,.1,.1)
 }
 for(let i=-2;i<=2;i++)disc(x,i*l/6,5,1.25,1.6,black);
}
function base(){
 const harvest=type===8,bug=type===7,heavy=type===19,truck=type===18;
 const w=harvest?28:heavy?31:bug?21:26,l=harvest?42:heavy?39:bug?32:36;
 block(0,0,2,w-6,l-3,5,iron,4,1);
 for(let s of [-1,1]){
  if(bug||truck&&team===3){
   for(let y of [-10,10]){
    block(s*(w/2-1),y,.4,5.8,11,7.5,black,1.35,.9);
    for(let j=-4;j<=4;j+=1.33)block(s*(w/2-1),y+j,2,6,1,6-.085*j*j,iron,.16,.12)
   }
  }else track(s*(w/2-2.1),6.5,l);
 }
 block(0,0,5,w-8,l-3,4,shadow,3,.7);
 block(0,-.3,6,w-9,l-4,4.3,coat,team===2?5:2.3,1.2);
 for(let s of [-1,1]){
  let x=s*(w/2-3.4);
  for(let j=0;j<3;j++)block(x,(j-1)*(l*.24),6.7,bug?2.3:5.6,l*.24-.32,2.6,j===1||team===1?trim:coat,1,.55);
  block(x,-l*.32,9.23,2.6,2,.35,black);
  block(x,-l*.33,9.6,1.8,1.1,.47,light);
  block(x,l*.34,9.1,2.6,1.1,.6,red);
  for(let j of [-1,1])disc(x,j*2.3,9.35,.41,.24,steel)
 }
 if(harvest){
  // Bolt-on plough, intake teeth, glazed cab, segmented tank, hoses.
  block(0,-20,2,32,4,5,iron,.5,.7);
  block(0,-22,4,33,4,5,edge,.4,.5);
  block(0,-23,6,31,1,3.7,brass,.1,.2);
  for(let i=-15;i<=15;i+=3)block(i,-24,4,1.6,4,3.5,steel,.2,.25);
  block(0,-12,9,17,12,6,coat,1.4,1);
  block(0,-15.1,14.8,14,4,1.27,black,.9,.45);
  for(let s of [-1,1]){block(s*3.35,-15,16.07,6,2.85,.22,glass,.4,.1);block(s*3.35,-15.85,16.3,5.8,.5,.1,steel)}
  block(0,-9.95,14.95,14,5,1.8,coat,.7,.4);
  for(let s of [-1,1]){
   tube(9*s,6,12,1.65,21,edge);disc(9*s,14,12,1.35,6,iron);disc(9*s,14,18,1.1,.24,black);
   disc(6*s,-8.6,16.65,.9,.8,glow)
  }
  if(team===0||team===3){
    tube(0,6,10,8.2,20,team===3?brass:coat);
    for(let j=-1;j<=1;j++)tube(0,6+j*7,10,8.55,j===0?5:1.5,j===0?trim:edge);
    block(0,5.5,18.24,6,6,.8,edge,1,.35);disc(0,5.5,19,2.1,.5,iron)
  }else{
    block(0,6,10,17,22,6,trim,team===2?4:1,1.3);
    block(0,6,16,13,17,1.1,team===2?coat:iron,1,.5);
    grate(0,7,17.15,9,11,6)
  }
 }else if(bug){
  block(0,-9,8,12,12,3,coat,4,1);block(0,-10,11,3,8,.4,trim);
  block(0,2,10,11,12,4,iron,2,.9);block(0,.5,14,9,8,1.6,glass,2,.65);grate(0,11,10.3,8,5,3);
  for(let s of [-1,1])block(5*s,4,14,1,11,1.5,trim)
 }else{
  for(let s of [-1,1]){
   grate(s*4.4,l*.32,10.3,7,6,4);block(6*s,-l*.29,10.3,2.1,6,.5,trim);
   disc(s*4.6,-l*.338,10.35,.8,.7,edge)
  }
  block(0,-l*.355,10.3,5,1.7,.8,glass);
  disc(0,0,10.23,9.4,1.8,iron);disc(0,0,12.05,8.5,.6,edge)
 }
}
function turret(){
 const heavy=type===19,bug=type===7;
 if(type===18){
  block(0,0,12,15,14,5,iron,2,1);grate(0,1,17,6,9,5);
  for(let s of [-1,1]){
   block(s*8,0,14,9,20,7,trim,1.5,.85);
   for(let j=-1;j<=1;j++){tube(s*8+2.7*j,-1,18,1.4,21,steel);tube(s*8+2.7*j,-11,18,1.1,3,red)}
   block(s*8,0,19.5,9,14,1.6,coat,1,.6);block(s*8,0,21,9,3,.47,trim)
  }return
 }
 let w=bug?10:heavy?21:17,h=bug?9:heavy?19:16,z=bug?16:12;
 for(let s of heavy?[-1,1]:[0]){
  let x=s*3.1,r=bug?.8:1.43;
  tube(x,-h*.89,z+3,r,h*1.46,steel);
  tube(x,-h*.66,z+3,r*1.56,h*.55,edge);
  tube(x,-h*1.49,z+3,r*1.18,h*.3,iron);
  tube(x,-h*1.6,z+3,r*1.3,h*.1,steel)
 }
 block(0,0,z,w,h,5.2,shadow,3,1);
 block(0,.3,z+1,w-.5,h-.9,5,coat,team===2?5:team===1?1.6:3.8,1.24,team===3?12:0);
 for(let s of [-1,1])block((w*.5-1.8)*s,.7,z+4,bug?1.5:3.6,h*.65,2,trim,1,.4);
 if(!bug){
  disc(-2.9,2,z+6,3.45,.45,iron);disc(-2.9,2,z+6.4,2.96,.8,edge);disc(-2.9,2,z+7.2,2.24,.26,coat);
  block(3,1,z+6,3.3,4,.6,iron);block(3,0,z+6.6,2.7,1.36,.27,glass);
  block(0,-h*.31,z+6,4.6,1.38,.36,trim);disc(4,h*.31,z+6,.7,3,steel)
 }else disc(0,0,z+6,2,.7,trim)
}
function frame(n){
 zoom=scale*(type===7?2.4:type===8?2.15:type===19?1.84:2.12);cs=Math.cos(tau*n/32);sn=Math.sin(tau*n/32);depth.fill(-1e4);pix.fill(0);
 top?turret():base();
 let buf=Buffer.alloc(128*128*4);
 for(let j=2;j<S-2;j++)for(let i=2;i<S-2;i++){
  let a=j*S+i,p=a*4,v=depth[a],sum=0;
  if(v< -999){if(Math.max(depth[a-3],depth[a+3],depth[a-3*S],depth[a+3*S])>-999)pix[p+3]=240;continue}
  let high=Math.max(depth[a-4],depth[a+4],depth[a-4*S],depth[a+4*S]);
  let k=high-v>1.65?.57:1;
  if(Math.min(depth[a-2],depth[a-S*2])<v-1.55)k+=.12;
  k*=.97+Math.random()*.06;for(let j=0;j<3;j++)pix[p+j]=Math.min(255,pix[p+j]*k)
 }
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  let i=4*(y*128+x),r=0,g=0,b=0,a=0;
  for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){let p=4*((y*4+dy)*S+x*4+dx);r+=pix[p];g+=pix[p+1];b+=pix[p+2];a+=pix[p+3]}
  if(a){buf[i]=Math.min(255,255*r/a);buf[i+1]=Math.min(255,255*g/a);buf[i+2]=Math.min(255,255*b/a);buf[i+3]=a/16}
 }return buf
}
(async()=>{
const rows=[6,7,8,18,19,6,7,18,19],W=32*128,H=36*128,atlas=Buffer.alloc(W*H*4);
for(team=0;team<4;team++){
 [coat,trim,edge,glass]=[['e9d7b7','784397','c49950','3c7795'],['706668','c3382a','988272','ed7127'],['b7c4c8','8ed134','808f94','45875c'],['d6ac77','22968e','ab794b','4ea7aa']][team].map(rgb);shadow=tint(coat,.5);
 for(let row=0;row<9;row++){type=rows[row];top=row>=5;
 for(let n=0;n<32;n++){
  let f=frame(n);for(let y=0;y<128;y++)f.copy(atlas,4*((y+(team*9+row)*128)*W+n*128),y*512,y*512+512)
 }}
}
let im=sharp(atlas,{raw:{width:W,height:H,channels:4}});
await im.webp({quality:93,alphaQuality:90}).toFile('dist/art/armor.webp')
})()
