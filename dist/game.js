'use strict';
const $=s=>document.querySelector(s), game=$('#game'),ctx=game.getContext('2d'),mini=$('#mini'),mc=mini.getContext('2d'),modal=$('#modal');
const paths={
map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
gem:'M2 9l5-6h10l5 6-10 12zM2 9h20M7 3l1 6 4 12 4-12 1-6M8 9l4-6 4 6',
bolt:'M14 2L4 14h7l-1 8 10-13h-7z',target:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M12 1v6m0 10v6M1 12h6m10 0h6M10 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0',pause:'M7 5h3v14H7zM14 5h3v14h-3z',mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',audio:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',home:'M3 11l9-8 9 8v10h-6v-7H9v7H3z',plus:'M4 12h16M12 4v16',minus:'M4 12h16',radar:'M12 12l8-8M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5',factory:'M3 21V10l7-4v5l6-4v4l2-8h3v18zM7 16h1m4 0h1m4 0h1',help:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0M9 9a3 3 0 1 1 4 3l-1 2M12 17h.1',move:'M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3',hold:'M12 2l9 4v6q0 6-9 10-9-4-9-10V6zM9 12h6',repair:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'};
const pixels={
gem:['....ffffff....','..ffppppppff..','.fppllllllppf.','fpllpwwppplllf','flpppwwppppllf','.fdpppppppllf.','..fddppppllf..','...fddppplf...','....fddplf....','.....fdlf.....','......ff......'],
bolt:['......yyyo...','.....yyyo....','....yyyo.....','...yyyo......','..yyyyyyyyyo.','.oooooyyyyo..','.....yyyo....','....yyyo.....','...yyo.......','..yo.........']};
const pixelIcon=k=>{let rows=pixels[k],pal={f:'#180836',l:'#ffe995',w:'#ffffff',d:'#ba4808',p:'#ffac31',y:'#ffed44',o:'#ef7817'};return '<svg style="stroke:none" viewBox="0 0 14 12">'+rows.flatMap((r,y)=>[...r].map((c,x)=>c==='.'?'':'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+pal[c]+'"/>')).join('')+'</svg>'};
const icon=k=>pixels[k]?pixelIcon(k):'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(n=>{n.innerHTML=icon(n.dataset.icon);if(n.tagName==='SPAN')n.style.display='flex'});

const {chassis}=SunriftArt;
const eliteStrip=new Image(),officerSheet=new Image();eliteStrip.src='art/commandos.webp';officerSheet.src='art/officers.webp';
const patrol=new Image();patrol.src='art/patrol.webp';
const armor=new Image();armor.src='art/armor.webp';
const harvesterSheets=SunriftArt.harvester.src.map(src=>{const img=new Image();img.src=src;return img});
const pavementSheet=new Image();pavementSheet.src=SunriftArt.paving.src;
const atlases=[...SunriftArt.atlases,'art/shared.webp','art/silos.webp','art/gem-sunrift-reserve.webp','art/gem-fremen-reserve.webp'].map(src=>{let img=new Image();img.src=src;return img});
const W=6144,H=4608,clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rnd=n=>Math.random()*n;
const stats=[
// name, size, health, price, speed, range, damage, cooldown, power
['Command HQ',131,1300,0,0,0,0,0,-80],['Refinery',123,720,450,0,0,0,0,30],['War factory',126,820,650,0,0,0,0,45],['Reactor',103,550,300,0,0,0,0,-100],['Gun turret',66,510,350,0,224,31,1.05,30],['Radar',91,410,250,0,0,0,0,15],['Siege tank',50,330,400,69,163,36,1.25,0],['Sand scout',37,145,180,118,123,12,.56,0],['Harvester',69,310,320,63,0,0,0,0],['Rifleman',25,78,75,62,120,9,.63,0]];
stats[15]=['Sietch',148,1500,0,0,0,0,0,-120];
stats[16]=['Missile tower',79,520,600,0,296,51,1.72,45];
stats[17]=['Barracks',104,640,280,0,0,0,0,15];
stats[18]=['Launcher',56,200,520,56,310,61,2.55,0];
stats[19]=['Heavy tank',66,510,680,47,181,35,1.57,0];
stats[20]=['Strike jet',90,170,760,164,189,27,1.04,0];
stats[22]=['Fremen ranger',29,110,85,86,155,18,.84,0];
stats[23]=['Spice silo',80,480,180,0,0,0,0,5];
stats[24]=['Commando',39,385,900,98,186,32,.51,0];
const houseNames=['Atreides','Harkonnen','Ordos','Fremen'],houseColors=['#dc97ff','#ff7059','#b0ee6a','#51e4cf'];
let options={faction:3,map:1,spawn:0,difficulty:1,credits:2100,fog:true,zoom:4,worms:true},draft={...options},inMenu=true;
const names=[...houseNames],colors=[...houseColors],corners=['Southeast','Northwest','Northeast','Southwest'];
const houseAt=(t,f)=>t===0?f:t===f?0:t,skin=t=>houseAt(t,options.faction);
const sizeFor=(i,t=0)=>stats[i][1]*(!stats[i][4]&&skin(t)===3?1.30:1);
const pace=()=>[1.55,1,.72][options.difficulty];
let construction=null,previousPower=true;
const NAV=24,TILE=2*NAV,NX=W/NAV,NY=H/NAV,cells=new Uint8Array(NX*NY);
const sight=cells.slice(),explored=cells.slice();
let fogUpdate=0,veil,shade;
function visible(p){return !options.fog||!!sight[cell(p.x,p.y)]}
function seenByUs(p){return !p.team||visible(p)}
function survey(reset=false){
 if(reset){sight.fill(0);explored.fill(0);fogUpdate=0}
 if(!options.fog||elapsed<fogUpdate)return;
 fogUpdate=elapsed+.09;sight.fill(0);
 for(let p of bodies)if(!p.team&&alive(p)){
  const radius=(p.i===5&&power().ok?805:p.i===7||air(p)?615:base(p)?535:Math.max(p.range+128,p.speed?330:365))/NAV;
  let u=p.x/NAV-.5,v=p.y/NAV-.5;
  for(let y=Math.max(0,Math.ceil(v-radius));y<=Math.min(NY-1,v+radius);y++){
   let dx=Math.sqrt(Math.max(0,radius*radius-(y-v)**2));
   for(let x=Math.max(0,Math.ceil(u-dx));x<=Math.min(NX-1,u+dx);x++){
    const k=y*NX+x,m=Math.min(255,Math.ceil((radius-Math.hypot(x-u,y-v))*72));
    if(m>sight[k])sight[k]=m;
    if(m>explored[k])explored[k]=m
   }
  }
 }
 if(!veil){veil=canvas(NX,NY);shade=veil.getContext('2d').createImageData(NX,NY)}
 const rgba=shade.data;
 for(let i=0;i<sight.length;i++){
  rgba[4*i]=explored[i]?25:0;rgba[4*i+1]=explored[i]?12:0;rgba[4*i+2]=explored[i]?8:0;
  rgba[4*i+3]=Math.round((255-explored[i]*.49)*(1-sight[i]/255))
 }
 veil.getContext('2d').putImageData(shade,0,0)
}
function paintFog(g){
 if(!options.fog)return;
 g.save();g.imageSmoothingEnabled=true;g.drawImage(veil,0,0,W,H);g.restore()
}
const foot=p=>p.i===9||p.i===22||p.i===24,air=p=>p.i===20,base=p=>p.i===0||p.i===15;
const teamUnits=(t,i)=>bodies.filter(p=>p.team===t&&p.i===i&&alive(p));
let sides,started,rockMask,worm,caches,alertAt,refresh,statsLog,network=true;

let sprites;const canvas=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
const land=canvas(2048,1536),radarGround=canvas(165,105);
// Display modes share one simulation. The low-resolution atlases stay available for classic mode.
const classicSprites=[[],[],[],[]],hdSprites=[[],[],[],[]],mips=new WeakMap();
let hd=true,density=1,sceneKey='',dpr=0;
const surface=$('#surface'),ground=surface.getContext('2d',{alpha:false});
let hdMap;
function texturePyramid(base){
 let chain=[base],prev=base;
 while(Math.max(prev.width,prev.height)>54){
  const next=canvas(Math.round(prev.width/2),Math.round(prev.height/2)),g=next.getContext('2d');
  g.imageSmoothingQuality='high';g.drawImage(prev,0,0,next.width,next.height);
  chain.push(next);prev=next
 }
 mips.set(base,chain)
}
function level(base,target){
 if(!hd)return base;
 let chain=mips.get(base),best=base;
 if(chain)for(let x of chain)if(Math.max(x.width,x.height)>=target*.94)best=x;
 return best
}
function raster(c,w,h,k){
 const width=Math.max(1,Math.round(w*k)),height=Math.max(1,Math.round(h*k));
 if(c.width!==width)c.width=width;if(c.height!==height)c.height=height
}
function initRadar(){
 let w=hd?660:165,h=hd?420:105;
 raster(radarGround,w,h,1);
 const g=radarGround.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(hd?hdMap:land,0,0,w,h);
 let im=g.getImageData(0,0,w,h),px=im.data;
 for(let j=0;j<px.length;j+=4){
  const l=px[j+1];
  if(hd){px[j]=l*.54+8;px[j+1]=l*.406+6;px[j+2]=l*.235+14}
  else px.set(l<70?[22,14,28]:l<128?[63,38,53]:l<175?[86,55,43]:[128,103,71],j)
 }
 g.putImageData(im,0,0);g.fillStyle=hd?'#dfc99e33':'#56d8cc25';const space=w/11;
 for(let x=0;x<w;x+=space)g.fillRect(x,0,1,h);for(let y=0;y<h;y+=space)g.fillRect(0,y,w,1);
}
function displayMode(value){
 hd=value;sprites=hd?hdSprites:classicSprites;
 document.body.classList.toggle('hd',hd);
 let btn=$('#quality');btn.textContent=hd?'HD':'SD';btn.title=hd?'Use classic graphics (G)':'Use HD graphics (G)';btn.setAttribute('aria-pressed',String(hd));btn.setAttribute('aria-label',btn.title);
 initRadar();shadowStamp();sceneKey='';
 if(unlocked){resize();shop(tab);if(selected[0])portrait($('#portrait'),selected[0].i,selected[0].team);draw()}
}
function resize(){
 sw=Math.max(1,game.clientWidth);sh=Math.max(1,game.clientHeight);dpr=window.devicePixelRatio||1;
 // Supersample standard displays and cap large backing stores near 4K.
 density=hd?Math.min(Math.max(1.5,dpr),3,Math.sqrt(9e6/(sw*sh)),6000/Math.max(sw,sh)):1;
 for(let c of [game,surface]){
  raster(c,sw,sh,density);const g=c===game?ctx:ground;
  g.setTransform(c.width/sw,0,0,c.height/sh,0,0);g.imageSmoothingEnabled=hd;
  if(hd)g.imageSmoothingQuality='medium';
 }
 raster(mini,hd?660:165,hd?420:105,1);mc.imageSmoothingEnabled=hd;
 sceneKey='';camera();
 if(modal.open||book.open)draw();
}
function seeded(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function groundGrain(){
 // Seamless fine sand grain, sunlit gravel and flecks only used in the HD renderer.
 let tile=canvas(768,768),g=tile.getContext('2d'),src=g.createImageData(768,768),data=src.data,random=seeded(9128);
 for(let j=0;j<data.length;j+=4){let l=random()+random()-1;data[j]=data[j+1]=data[j+2]=l>0?255:0;data[j+3]=Math.abs(l)*26}
 g.putImageData(src,0,0);
 for(let i=0;i<165;i++){
  let x=random()*768,y=random()*768,r=random()**3*3.1+.45;
  g.fillStyle='#77462a47';g.beginPath();g.ellipse(x+r*.7,y+r*.48,r*1.25,r*.73,.3,0,Math.PI*2);g.fill();
  g.fillStyle='#fff0c869';g.beginPath();g.ellipse(x,y,r,r*.59,.3,0,Math.PI*2);g.fill()
 }
 return tile
}
const grain=groundGrain();
// A single worn surface per footprint avoids hairline gaps between tiles at
// fractional zoom. The terrain supplies the aggregate colour through its alpha.
const pads=new Map();
function padMaterial(data,n,tile,house,variant){
 const rand=seeded(737+variant*3051+n*1357),side=n*tile;
 const palettes=[[192,171,146],[184,158,135],[189,172,149]];
 const [r,g,b]=palettes[house];
 const field=Float32Array.from({length:128*128},()=>rand()-.5);
 function noise(x,y,p){
  let a=x/p,b=y/p,u=a|0,v=b|0;
  a-=u;b-=v;a*=a*(3-2*a);b*=b*(3-2*b);
  const j=u+128*v;
  return ((1-a)*field[j]+a*field[j+1])*(1-b)+((1-a)*field[j+128]+a*field[j+129])*b
 }
 const tones=Array.from({length:n*n},()=>rand()*11-5.5);
 const k=48/tile;
 for(let y=0,d=0;y<side;y++)for(let x=0;x<side;x++){
  const u=(x+.5)*k,v=(y+.5)*k,col=x%tile,row=y%tile;
  const edge=Math.min(x,y,side-x-1,side-y-1)*k;
  const joint=Math.min(col,row,tile-1-col,tile-1-row)*k;
  const cloud=noise(u,v,12),grit=noise(u,v,2.1),sand=noise(u,v,5.7);
  const grain=rand()+rand()-1;
  // Sand eats into the outer edge unevenly. Internal joints retain a small
  // sun-facing lip and a dark hairline. No perimeter frame or drop shadow.
  const wear=clamp((edge+4*sand+1.9*grit+grain*.65)/5.6,0,1);
  const seam=clamp(1-joint/.63,0,1);
  const lip=clamp(1-Math.abs(Math.min(col,row)*k-.76)/.58,0,1);
  const dust=clamp(.54*cloud+.37*sand+.14*grain+.12,0,.62);
  const light=tones[Math.floor(y/tile)*n+Math.floor(x/tile)]+cloud*20+grit*19+grain*18+
   (lip*33-seam*103)*(1-dust)+(grain>.76?25:0);
  // Retain the supplied stone aggregate and the fine fittings on each slab.
  const coat=.42;
  data[d]=(1-coat)*r+coat*data[d]+light-8*dust;d++;
  data[d]=(1-coat)*g+coat*data[d]+light-20*dust;d++;
  data[d]=(1-coat)*b+coat*data[d]+light-32*dust;d++;
  data[d++]=255*clamp((.85+grit*.14+grain*.075-dust*.42+seam*.25+lip*.12)*(.37+.63*wear),.04,.93)
 }
}
function pavement(n,house,variant){
 const key=house+':'+n+':'+variant;
 if(!pads.has(key)){
  const tile=TILE*4,side=tile*n,c=canvas(side,side),g=c.getContext('2d');
  const ref=SunriftArt.paving,[x,y,s]=ref.rect[n];
  const sx=pavementSheet.naturalWidth/ref.width,sy=pavementSheet.naturalHeight/ref.height;
  g.drawImage(pavementSheet,x*sx,(y+(house===1?ref.darkRow:0))*sy,s*sx,s*sy,0,0,side,side);
  const im=g.getImageData(0,0,side,side);
  padMaterial(im.data,n,tile,house,variant);g.putImageData(im,0,0);
  texturePyramid(c);pads.set(key,c)
 }
 return pads.get(key)
}
function hdOre(o){
 const size=o.r*2+40,N=1.25,can=canvas(Math.round(size*N),Math.round(size*N)),g=can.getContext('2d'),random=seeded((o.x*935+o.y*277)|0);
 let ns=Float32Array.from({length:16384},()=>random()-.5),w=can.width;
 function wave(x,y,t){
  x=x/t+43;y=y/t+49;let a=x|0,b=y|0,u=x-a,v=y-b;a+=b*128;
  u*=u*(3-2*u);v*=v*(3-2*v);
  return (ns[a]*(1-u)+ns[a+1]*u)*(1-v)+(ns[a+128]*(1-u)+ns[a+129]*u)*v
 }
 const im=g.createImageData(w,w),px=im.data;
 let tilt=random()*.58-.29;
 for(let i=0;i<w*w;i++){
  let x=(i%w-w*.5)/N,y=((i/w|0)-w*.5)/N+tilt*x;
  let d=(x*x+1.58*y*y)/(o.r*o.r);
  if(d>1.19)continue;
  let v=wave(x,y,38),s=wave(x,y*1.8,13),n=wave(x,y,5.5),speck=random();
  let a=clamp(1.45-d*1.9+v*1.27+s*.74+n*.45+(speck-.5)*.39,0,1);
  if(!a)continue;
  let vein=Math.sin(.075*x+.25*y+v*9+n*.91)*7;
  let k=36*s+29*n+18*v+vein+speck*49;
  px[i*4]=178+k;px[i*4+1]=55+k;px[i*4+2]=8+k*.36;px[i*4+3]=a*(146+speck*75)
 }
 g.putImageData(im,0,0);
 for(let i=0;i<w*w*.041;i++){
  let x=random()*w|0,y=random()*w|0;
  if(px[(y*w+x)*4+3]<98*random()+33)continue;
  let s=.48+random()**4*2.64;
  g.fillStyle='#873210be';g.fillRect(x+.46*s,y+.44*s,1.05*s,s*.78);
  g.fillStyle=random()<.63?'#f38112':'#ffb52d';g.fillRect(x,y,s*1.21,s*.82);
  if(s>1.89){g.fillStyle='#ffe895';g.fillRect(x,y,.68*s,.29*s)}
 }
 return can
}
// A yard fills the walkable spaces between nearby occupied slabs. These
// tiles are scenery only. No new navigation cells or construction rights.
function yardPlan(buildings){
 const core=new Set(),points=new Map(),result=new Map(),stride=W/TILE;
 const rear=Math.min(...buildings.map(p=>(p.y-p.pad.half)/TILE));
 for(const p of buildings){
  if(!p.pad.concrete)continue;
  const {n,half}=p.pad,x0=(p.x-half)/TILE,y0=(p.y-half)/TILE;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)core.add(x0+i+(y0+j)*stride);
  for(let y=y0-3;y<y0+n+3;y++)for(let x=x0-3;x<x0+n+3;x++){
   if(x<0||x>=stride||y<rear||y>=H/TILE)continue;
   const dx=Math.max(x0-x,x-x0-n+1,0),dy=Math.max(y0-y,y-y0-n+1,0);
   const d=Math.hypot(dx,dy);
   if(!d||d>3.65)continue;
   const key=y*stride+x;
   let v=points.get(key);
   if(!v){v={x,y,sum:0,count:0,apron:false,minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};points.set(key,v)}
   v.minX=Math.min(v.minX,x0);v.maxX=Math.max(v.maxX,x0+n-1);
   v.minY=Math.min(v.minY,y0);v.maxY=Math.max(v.maxY,y0+n-1);
   v.sum+=Math.max(0,1.25-.295*d);v.count++;
   if(p.pad.exit&&dy===1&&y>y0&&dx===0)v.apron=true
  }
 }
 for(const [key,v] of points){
  const {x,y}=v;
  // Fill spans between parallel building faces, even when the only
  // neighbours are four slabs apart and there is a bay on one side.
  const bridge=(x>0&&x+1<stride&&[1,2,3,4].some(i=>x>=i&&core.has(key-i))&&
   [1,2,3,4].some(i=>x+i<stride&&core.has(key+i)));
  const enclosed=x>=v.minX&&x<=v.maxX&&y>=v.minY&&y<=v.maxY;
  if(core.has(key)||(!bridge&&!v.apron&&(v.count<2||v.sum<(enclosed?.58:1.64))))continue;
  if(!supported({x:(v.x+.5)*TILE,y:(v.y+.5)*TILE},{half:TILE/2}))continue;
  result.set(key,v)
 }
 for(const [key,v] of result){
  const open=(x,y)=>x<0||x>=stride||!result.has(y*stride+x)&&!core.has(y*stride+x);
  const {x,y}=v;
  v.edges=[open(x-1,y),open(x+1,y),open(x,y-1),open(x,y+1)]
 }
 return result
}
// Wind streaks span slab joints. Keep the field fixed to world coordinates
// as pads are added, removed, or rediscovered under the fog.
const yardField=Float32Array.from({length:65536},seeded(5315));
function yardNoise(x,y,w){
 const u=x/w,v=y/w,i=Math.floor(u),j=Math.floor(v);
 let a=u-i,b=v-j;
 a*=a*(3-2*a);b*=b*(3-2*b);
 const f=yardField,k=(j&255)<<8,m=((j+1)&255)<<8,l=i&255,r=(i+1)&255;
 return (f[k+l]*(1-a)+f[k+r]*a)*(1-b)+(f[m+l]*(1-a)+f[m+r]*a)*b-.5
}
function apronTile(v,house){
 const {x,y,edges:[left,right,up,down]}=v;
 const N=TILE*2,c=canvas(N,N),g=c.getContext('2d');
 const rand=seeded((x*350911^y*652517)>>>0),worn=(left||right||up||down);
 const damaged=rand()<(worn?.46:.085);
 const ref=SunriftArt.paving,[sx,sy,size]=damaged?ref.cracked:ref.rect[1];
 const k=pavementSheet.naturalWidth/ref.width,h=pavementSheet.naturalHeight/ref.height;
 g.drawImage(pavementSheet,sx*k,(sy+(house===1?ref.darkRow:0))*h,size*k,size*h,0,0,N,N);
 const im=g.getImageData(0,0,N,N),data=im.data;
 padMaterial(data,1,N,house,(x*13+y*7)%23);
 const tone=rand()*11-5.5,wind=rand()*11;
 for(let j=0,d=0;j<N;j++)for(let i=0;i<N;i++,d+=4){
  const u=i*.5,v=j*.5,px=x*TILE+u,py=y*TILE+v;
  const dist=Math.min(left?u:48,right?47.5-u:48,up?v:48,down?47.5-v:48);
  const cloud=yardNoise(px,py,34),fine=yardNoise(px,py,4),speck=rand()-.5;
  const wave=yardNoise(px*.39,py+px*.47+cloud*9,12);
  const cut=dist+23*cloud+10*fine+5*speck-4-(damaged?wind*.9:0);
  const windrow=yardNoise(px*.32,py+.46*px+cloud*7,27);
  const dust=clamp(.075+cloud*.56+wave*.98+windrow*.92+.18*fine+.10*speck+
   1.05*clamp((29-cut)/26,0,1),0,1);
  const opacity=clamp((cut+2.5)/4,0,1);
  const seam=Math.min(u,v,47.5-u,47.5-v);
  const tint=tone+12*cloud+6*speck+clamp(1-seam/1.05,0,1)*43*(1-dust);
  data[d]+=(240-data[d])*dust+tint;
  data[d+1]+=(185-data[d+1])*dust+tint;
  data[d+2]+=(117-data[d+2])*dust+tint;
  data[d+3]=Math.min(231,Math.max(172,data[d+3]+28))*(1-.31*dust)*opacity
 }
 g.putImageData(im,0,0);return c
}
// Draw in small, contiguous atlas chunks, avoiding dark cracks between
// adjacent tiles under fractional camera zoom. Only visible teams contribute.
const yardCache=new Map();
function drawYards(g,visibleBuildings){
 const width=8*TILE;
 for(let t=0;t<4;t++){
  const group=visibleBuildings.filter(p=>p.team===t&&p.pad.concrete);
  if(!group.length){yardCache.delete(t);continue}
  const house=skin(t),key=group.map(p=>[p.x,p.y,p.i].join(':')).join(',');
  let yard=yardCache.get(t);
  if(!yard||yard.key!==key||yard.house!==house||yard.map!==options.map){
   const chunks=new Map(),tiles=new Map();
   for(const [pos,v] of yardPlan(group)){
    const x=Math.floor(v.x/8)*width,y=Math.floor(v.y/8)*width,id=y*W+x;
    if(!chunks.has(id))chunks.set(id,{x,y,c:canvas(width*2,width*2)});
    const chunk=chunks.get(id),mask=v.edges.join('');
    const old=yard?.house===house&&yard.tiles.get(pos);
    const c=old&&old.mask===mask?old.c:apronTile(v,house);
    tiles.set(pos,{c,mask});
    chunk.c.getContext('2d').drawImage(c,(v.x*TILE-x)*2,(v.y*TILE-y)*2)
   }
   yard={key,house,map:options.map,chunks,tiles};yardCache.set(t,yard)
  }
  for(const {x,y,c} of yard.chunks.values())g.drawImage(c,x,y,width,width)
 }
 // Concrete and traffic wear lie beneath all sprites and moving shadows.
 for(const p of visibleBuildings){
  if(!p.pad.concrete)continue;
  g.save();g.translate(p.x,p.y);
  paintFoundation(g,p.pad,skin(p.team),scale*density,(p.x-p.pad.half)/TILE,(p.y-p.pad.half)/TILE);
  g.restore()
 }
 for(const p of visibleBuildings)if((p.i===1||p.i===2)&&Math.abs(p.x-cam.x)<sw/(2*scale)+385&&Math.abs(p.y-cam.y)<sh/(2*scale)+268)trafficWear(g,p)
}
function trafficWear(g,p){
 const {lip,slope}=door(p),miner=p.i===1;
 const rand=seeded(p.x*761+p.y*193),hand=slope<0?-1:1;
 const reach=miner?276:192;
 // Old shoe marks curve out from the actual bay, fading into open ground.
 const lateral=miner?(p.x<W/2?1:-1)*1.18:-.82;
 const track=u=>{
  const t=u*u*(1.46-.46*u);
  return {x:lip.x+reach*(slope*u*(1-u)*(1-u)+lateral*t),
   y:lip.y+(miner?176:108)*Math.sin(1.8*u)+hand*11*u*u}
 };
 const spread=miner?15:11;
 let gap=0;
 g.save();g.lineCap='round';
 for(let j=1;j<=240;j++){
  const a=track((j-1)/240),b=track(j/240),length=dist(a,b);
  if(cliff(b)||structures.some(other=>other!==p&&seenByUs(other)&&touchesPad(b,other,spread)))break;
  gap+=length;
  const stamp=gap>=3.2;if(stamp)gap-=3.2;
  g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  g.globalAlpha=clamp(1-j/240,0,1)**.58*(.6+rand()*.4);
  for(const sign of [-1,1]){
   const y=sign*spread;
   g.fillStyle='#61331425';g.fillRect(-.25,y-3.5,length+.38,7);
   g.fillStyle='#fee2a628';g.fillRect(-.25,y+3.4,length+.38,1.1);
   if(stamp){
    g.fillStyle='#4c250e49';g.fillRect(-.4,y-3.2,1,6.4)
   }
  }
  g.restore()
 }
 g.restore()
}
function drawSurface(){
 const known=bodies.filter(p=>!p.speed&&seenByUs(p)&&alive(p));
 const key=[hd,cam.x,cam.y,scale,sw,sh,mapRevision,...known.map(p=>p.x*H+p.y)].join('|');if(sceneKey===key)return;
 let g=ground;g.save();g.fillStyle="#191419";g.fillRect(0,0,sw,sh);g.translate(sw/2-cam.x*scale,sh/2-cam.y*scale);g.scale(scale,scale);
 g.imageSmoothingQuality='high';g.drawImage(hd?hdMap:land,0,0,W,H);
 if(hd){g.save();g.scale(1/3,1/3);g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(0,0,W*3,H*3);g.restore()}
 for(let o of ore){let w=o.r*2+40;if(Math.abs(o.x-cam.x)>sw/(2*scale)+w/2||Math.abs(o.y-cam.y)>sh/(2*scale)+w/2)continue;if(hd&&!o.fine)o.fine=hdOre(o);g.drawImage(hd?o.fine:o.rocks,o.x-w/2,o.y-w/2,w,w)}
 drawYards(g,known);
 g.restore();sceneKey=key
}
function halo(g,x,y,r,center,edge){
 const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,center);grad.addColorStop(1,edge);g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
}

// The atlas position is the same for each faction, with the sietch and ranger
// taking the command and infantry slots in the Fremen roster.
const roster=[0,1,2,3,4,5,16,17,23,6,7,8,9,18,19,20];
const spriteId=(team,i)=>team===3&&i===0?15:team===3&&i===9?22:i;
function atlasCell(src,idx,cols=4,registered=false){
 if(!Number.isInteger(idx)||idx<0||idx>=cols*cols)throw Error('Invalid atlas slot '+idx);
 const a=src.width/cols,c=canvas(a,a),g=c.getContext('2d');
 // The portrait sheet has an asymmetric gutter. Crop each cell at its true seam.
 if(cols===2){
  const seam=600,x=idx%2?seam:0,w=idx%2?src.width-seam:seam;
  const k=Math.min(1,a/w);
  g.drawImage(src,x,(idx>>1)*a,w,a,0,0,w*k,a*k)
 }else g.drawImage(src,(idx%cols)*a,Math.floor(idx/cols)*a,a,a,0,0,a,a);
 if(registered)return c;
 const rgba=g.getImageData(0,0,a,a).data;
 let l=a,t=a,r=0,b=0;
 for(let j=0;j<a*a;j++)if(rgba[j*4+3]>82){let x=j%a,y=(j/a)|0;l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b)}
 if(r<=l||b<=t)throw Error('Missing unit image '+idx);
 const frame=canvas(r-l+1,b-t+1);
 frame.getContext('2d').drawImage(c,-l,-t);texturePyramid(frame);return frame
}
function spritePair(frame,size){
 let s=size/Math.max(frame.width,frame.height),c=canvas(Math.round(frame.width*s),Math.round(frame.height*s)),g=c.getContext('2d');
 g.imageSmoothingQuality='high';g.drawImage(frame,0,0,c.width,c.height);
 const px=g.getImageData(0,0,c.width,c.height);for(let j=3;j<px.data.length;j+=4)px.data[j]=px.data[j]>124?255:0;g.putImageData(px,0,0);
 return [frame,c]
}
const reserve=[[],[]];
function reserveArt(team,idx){
 const side=team===3?1:0;
 return reserve[side][idx]??=atlasCell(atlases[6+side],idx)
}
// Use the standing tower from the new Fremen sheet. The six fabric panels
// pivot as one projected wheel, separately from the mast and awnings.
let catchBase,catchWheel,catchShade;
function rigWindcatcher(source){
 const tower=canvas(300,450),g=tower.getContext('2d');
 g.save();g.translate(-104,-32);
 g.beginPath();for(const [x,y] of [[104,280],[231,280],[242,163],[257,162],[276,281],[312,280],[404,384],[404,482],[104,482]])g.lineTo(x,y);
 g.closePath();g.clip();g.drawImage(source,0,0,512,512);g.restore();
 // Restore the part of the wooden mast hidden behind the original sails.
 const line=(x,y,x2,y2,color,w)=>{g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.strokeStyle=color;g.lineWidth=w;g.stroke()};
 for(const [c,w] of [['#2d1a0e',16],['#986640',12],['#deb984',3]])line(151,125,151,244,c,w);
 for(const x of [139,164]){line(151,134,x,254,'#291d14',5);line(151,134,x,254,'#ab875f',2)}
 for(const y of [156,191,218,242])line(143,y,159,y+1,'#3c291b',4);
 const rotor=canvas(552,552),r=rotor.getContext('2d');
 r.translate(276,276);r.scale(2,2);
 function stroke(c,w){r.strokeStyle=c;r.lineWidth=w;r.stroke()}
 function rope(x,y,u,v,c,w){r.beginPath();r.moveTo(x,y);r.lineTo(u,v);stroke(c,w)}
 for(let j=0;j<6;j++){
  r.rotate(Math.PI/3);
  rope(127,0,63.5,110,'#33241c',1.3);
  r.beginPath();r.moveTo(24,2);r.lineTo(123,2);r.quadraticCurveTo(101,14,100,36);
  r.quadraticCurveTo(60,27,29,28);r.quadraticCurveTo(37,15,24,2);r.closePath();
  let cloth=r.createLinearGradient(63,1,60,34);
  ['#ad7748','#e4bf86','#fcebc7','#ebd4a7','#b08657'].forEach((c,i)=>cloth.addColorStop(i/4,c));
  r.fillStyle=cloth;r.fill();stroke('#392119',2.1);
  r.save();r.clip();
  for(const x of [51,86]){r.beginPath();r.moveTo(x+5,1);r.quadraticCurveTo(x-2,14,x-5,36);stroke('#225d58',5);stroke('#47998e',2)}
  r.restore();
  for(const [y,w,c] of [[0,6,'#271a13'],[0,3.5,'#966d47'],[-1,1.2,'#e4ba79']])rope(6,y,128,y,c,w)
 }
 const shadow=canvas(276,276),s=shadow.getContext('2d');
 s.drawImage(rotor,0,0,276,276);s.globalCompositeOperation='source-in';s.fillStyle='#28140f';s.fillRect(0,0,276,276);
 catchBase=tower;catchWheel=rotor;texturePyramid(rotor);catchShade=shadow;texturePyramid(shadow)
}
function windAngle(t,x,y){
 // Integrate a prevailing wind plus a gradual gust. The derivative stays
 // positive and adjacent towers share gusts without locking their spokes.
 const lead=x*.013+y*.017;
 return lead+t*.47+.24*Math.sin(.62*t+x*.001)+.075*Math.sin(1.13*t+lead)
}
function drawWindcatcher(g,w,h,angle,shadow=false,pixels=scale*density){
 const size=Math.max(w,h)*pixels*.62;
 g.save();g.translate(-w/2,-h/2);g.scale(w/300,h/450);
 // The projected silhouette uses the same angle and geometry as the fabric.
 if(shadow){g.translate(291,269);g.transform(1,0,-.47,.53,0,0);g.globalAlpha*=.33}
 else g.translate(151,127);
 g.transform(.975,-.095,-.035,.925,0,0);
 g.rotate(angle);g.drawImage(level(shadow?catchShade:catchWheel,size),-138,-138,276,276);
 g.restore();
 if(shadow)return;
 g.save();g.translate(-w/2,-h/2);g.scale(w/300,h/450);g.translate(-10,-3);
 // The hub's specular highlight stays on the sun-facing side.
 for(let [x,y,r,c] of [[161,130,16,'#22140e'],[161,129,13,'#a66b3e'],[160,127,11,'#efbe7f'],[161,130,10,'#51301e'],[161,130,8,'#b68150'],[159,127,4,'#edc489']])circle(g,x,y,r,c);
 g.restore()
}


// A registered asset owns its shared trim, playback and both display resolutions.
// All animation frames are aligned before generating mip levels and portraits.
const buildings=Array.from({length:4},()=>[]),sheetImages=new Map();
for(const {src} of Object.values(SunriftArt.assets))if(src&&!sheetImages.has(src)){
 const image=new Image();image.src=src;sheetImages.set(src,image)
}
function prepareBuilding(house,id,atlas){
 const style=SunriftArt.profile(house,id),clip=SunriftArt.clips(style);
 const mill=style.effect==='sails';
 if(mill)rigWindcatcher(atlas);
 const sheet=mill?catchBase:style.src?sheetImages.get(style.src):atlas;
 const width=sheet.width/clip.columns,height=sheet.height/clip.rows;
 if(!Number.isInteger(width)||!Number.isInteger(height))throw Error('Uneven building sheet '+id);
 const frames=[],raw=[];
 for(const n of clip.used){
  const src=canvas(width,height),g=src.getContext('2d');
  g.drawImage(sheet,-width*(n%clip.columns),-height*Math.floor(n/clip.columns));
  raw[n]=src
 }
 const crop=SunriftArt.bounds(clip.used.map(n=>raw[n].getContext('2d').getImageData(0,0,width,height).data),width,height,style);
 const box=fitBuilding(foundationFor(id,house),crop,style);
 for(const n of clip.used){
  const frame=canvas(crop.width,crop.height);
  frame.getContext('2d').drawImage(raw[n],-crop.x,-crop.y);
  texturePyramid(frame);
  frames[n]=spritePair(frame,Math.round(stats[id][1]*.88))
 }
 // Built-in effects use the visible trim. A standalone sheet can register
 // its effects against the full cell including any animation gutter.
 const effectBox=style.src?{x:-crop.x/crop.width,y:-crop.y/crop.height,w:width/crop.width,h:height/crop.height}:{x:0,y:0,w:1,h:1};
 const asset={style,clip,frames,box,effectBox};
 buildings[house][id]=asset;
 return [0,1].map(q=>{
  const frame=frames[clip.poster][q];
  if(!mill)return frame;
  const out=canvas(frame.width,frame.height),g=out.getContext('2d');
  g.drawImage(frame,0,0);g.translate(frame.width/2,frame.height/2);
  drawWindcatcher(g,frame.width,frame.height,0,false,1);
  texturePyramid(out);return out
 })
}
function buildingPose(asset,t,working,high){
 return asset.frames[SunriftArt.frameAt(asset.clip,t,working)][high?0:1]
}
// A menu portrait is a trimmed still of the same layers and heading as the
// battlefield rig. The sheet can be rebaked at a new resolution.
function vehiclePortrait(house,id){
 const {poster}=SunriftArt.vehicle;
 const size=SunriftArt.rigCell(armor,house,chassis[id],poster).w;
 const c=canvas(size,size),g=c.getContext('2d');
 g.translate(size/2,size/2);
 SunriftArt.paintRig(g,armor,house,id,poster,poster,size);
 const box=SunriftArt.bounds([g.getImageData(0,0,size,size).data],size,size,{alpha:60});
 const im=canvas(box.width,box.height);
 im.getContext('2d').drawImage(c,-box.x,-box.y);
 texturePyramid(im);
 return spritePair(im,Math.max(60,Math.round(stats[id][1]*1.15)))
}
const harvesters=[];
function prepareHarvester(house){
 const sheet=harvesters[house]=harvesterSheets[house];
 const cell=SunriftArt.harvesterCell(sheet,SunriftArt.harvester.poster,0);
 const poster=canvas(cell.w,cell.h);
 poster.getContext('2d').drawImage(sheet,cell.x,cell.y,cell.w,cell.h,0,0,cell.w,cell.h);
 texturePyramid(poster);
 return spritePair(poster,88)
}
function makeArt(){
 for(let team=0;team<4;team++){
  [hdSprites[team][24],classicSprites[team][24]]=spritePair(atlasCell(officerSheet,team,2),70);
  roster.forEach(i=>{
   const id=spriteId(team,i);
   let pair;
   if(id===8)pair=prepareHarvester(team);
   else if(chassis[id]!=null)pair=vehiclePortrait(team,id);
   else{
    const custom=SunriftArt.assets[team+':'+id]?.src;
    const frame=custom?null:i===23?atlasCell(atlases[5],team):atlasCell(atlases[team],SunriftArt.slot[id],4,!!BUILDING_SPECS[id]);
    pair=BUILDING_SPECS[id]?prepareBuilding(team,id,frame):spritePair(frame,Math.round(stats[id][1]*.88))
   }
   hdSprites[team][id]=hdSprites[team][i]=pair[0];
   classicSprites[team][id]=classicSprites[team][i]=pair[1]
  })
 }
 for(let t=0;t<4;t++)[hdSprites[t][21],classicSprites[t][21]]=spritePair(atlasCell(atlases[t],SunriftArt.slot[21]),115);
 [hdSprites[0][12],classicSprites[0][12]]=spritePair(reserveArt(0,13),103);
 for(let [index,id,size] of [[1,13,31],[2,14,57]]){
  [hdSprites[0][id],classicSprites[0][id]]=spritePair(atlasCell(atlases[4],index),size)
 }
}

function portrait(c,i,team=0){
 raster(c,hd?240:100,hd?202:84,1);
 let a=level(sprites[skin(team)][i],c.width*.85),g=c.getContext('2d'),k=.93*Math.min(c.width/a.width,c.height/a.height);
 g.imageSmoothingEnabled=hd;g.imageSmoothingQuality='high';g.clearRect(0,0,c.width,c.height);
 g.drawImage(a,(c.width-k*a.width)/2,(c.height-k*a.height)/2,k*a.width,k*a.height);

}
let overview=null;
let bodies,ore,fx,bullets,selected,mode,queue,credits,elapsed,rate,finished,groups,nextRaid,cam,drag,hover,scale,sw,sh,unlocked=false,ac,sound=false,nt,noticeUntil=0,tab=0;
function beep(freq=450,duration=.08){cue(duration>.2?'warning':freq>=800?'income':'button',null,.26)}
function msg(str,d=2500){$('#notice').textContent=str;$('#notice').style.opacity=1;noticeUntil=performance.now()+d}
function spawn(i,x,y,team=0){let [name,size,max,price,speed,range,dmg,delay,power]=stats[i],p={i,x,y,name,size,hp:max,max,speed,range,dmg,delay,power,team,r:size*(speed?.33:.43),angle:team?-2.25:.9,cd:0,carry:0,order:i===8?'mine':'idle',dest:null,target:null,home:{x,y},trail:0};
 p.size=sizeFor(i,team);
 if(!speed){
  p.pad=foundation(i,team);Object.assign(p,snapped(p,i));p.home={x:p.x,y:p.y}
 }
 p.r=speed?p.size*(foot(p) ? .34 : .44):Math.min(p.size*.43,p.pad.rx);bodies.push(p);return p}
const alive=p=>p&&p.hp>0,our=(i)=>bodies.filter(p=>!p.team&&p.i===i&&alive(p)),nearest=(p,arr)=>arr.reduce((a,b)=>!a||dist(p,b)<dist(p,a)?b:a,null);
const cell=(x,y)=>clamp(Math.floor(y/NAV),0,NY-1)*NX+clamp(Math.floor(x/NAV),0,NX-1);
const nodeAt=id=>({x:(id%NX+.5)*NAV,y:((id/NX|0)+.5)*NAV});
const rocky=p=>cells[cell(p.x,p.y)]===1;
const walls=new Uint8Array(cells.length),blocked=walls.slice();
const costs=new Float32Array(cells.length),parent=new Int32Array(cells.length),seen=new Int32Array(cells.length);
let mapRevision=0,searchId=0,obstacleKey='',tracks=[];
function useGrid(){
 walls.fill(0);cells.set(Uint8Array.from(atob(MAPS[options.map].grid),c=>c.charCodeAt(0)));
for(let i=0;i<cells.length;i++){
 let x=i%NX,y=i/NX|0;if(x<1||y<1||x>=NX-1||y>=NY-1)walls[i]=1;
 if(cells[i]===2)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(x+b>=0&&x+b<NX)walls[i+a*NX+b]=1
}
}
// All dimensions except n and the normalized x of the door are world units.
// A pad has one center, one unrotated slab grid and one art socket. Neither
// asset resolution nor a change of skin can resize the navigation grid.
// Exit tuples: [lateral fraction, outward dx/dy, stopping gap, approach gap].
const BUILDING_SPECS={
 0: {n:3,rear:4},                                 // HQ
 15:{n:3,rear:4},                                 // Sietch
 1: {n:3,rear:4,exits:[
   [.32,.83,40,44],[-.31,-.74,40,44],[.23,.94,40,44],[-.15,-.57,46,36]
 ]},
 2: {n:3,rear:4,exits:[
   [-.15,-.67,36,38],[-.16,-.64,36,38],[-.24,-.72,36,38],[-.10,-.58,36,38]
 ]},
 17:{n:2,rear:4,exit:[-.19,-.51,24,22]},          // Barracks
 3: {n:2,rear:13},                                // Power
 5: {n:2,rear:13},                                // Radar
 4: {n:1,rear:10},                                // Gun turret
 16:{n:1,rear:10},                                // Missile tower
 23:{n:1,rear:17}                                 // Silo
};
function foundationFor(i,house){
 const spec=BUILDING_SPECS[i];
 if(!spec)throw Error('Missing foundation for '+i);
 const {n,rear}=spec,span=n*TILE,half=span/2;
 return {n,span,half,concrete:house!==3,rx:half,up:half+rear,down:half,
  exit:spec.exits?.[house]??spec.exit}
}
function foundation(i,t=0){return foundationFor(i,skin(t))}
function fitBuilding(pad,im,style={}){
 return SunriftArt.layout(pad,im,style)
}
function aligned(p,pad){return (p.x-pad.half)%TILE===0&&(p.y-pad.half)%TILE===0}
function supported(p,pad){
 for(let y=p.y-pad.half+NAV/2;y<p.y+pad.half;y+=NAV)
  for(let x=p.x-pad.half+NAV/2;x<p.x+pad.half;x+=NAV){
   const id=cell(x,y);if(walls[id]||cells[id]!==1)return false
  }
 return true
}
function touchesPad(q,b,r=0){
 const f=b.pad,dx=Math.max(0,Math.abs(q.x-b.x)-f.rx);
 const dy=Math.max(0,b.y-f.up-q.y,q.y-b.y-f.down);
 return dx*dx+dy*dy<=r*r
}
function padOverlap(a,b){
 return Math.abs(a.x-b.x)<a.pad.rx+b.pad.rx&&
   a.y+a.pad.down>b.y-b.pad.up&&b.y+b.pad.down>a.y-a.pad.up
}
function door(b){
 if(b.gate)return b.gate;
 const {span,down,exit}=b.pad,[x,slope,stopGap,advance]=exit;
 const at=d=>({x:b.x+span*x+slope*d,y:b.y+down+d});
 return b.gate={lip:at(0),stop:at(stopGap),approach:at(stopGap+advance),slope,angle:Math.atan2(slope,-1)}
}
function hasExit(p){return !!p.pad?.exit}
function clearLane(b,other){
 const g=door(b),r=b.i===17?14:29;
 return [g.stop,g.approach].every(q=>!touchesPad(q,other,r))
}
function openLane(b){
 const {stop,approach}=door(b),r=b.i===17?14:29;
 return [stop,approach].every(q=>q.x>r+12&&q.y>r+12&&q.x<W-r-12&&q.y<H-r-12&&!cliff(q))
}
function refreshPads(){
 structures=bodies.filter(p=>!p.speed&&alive(p));updatePaths()
}
function updatePaths(){
 const key=structures.map(p=>p.i+':'+p.x+':'+p.y).join(',');
 if(key===obstacleKey)return;obstacleKey=key;mapRevision++;blocked.set(walls);
 for(const p of structures){
  const f=p.pad;
  const range=f.half+NAV*3.5;
  for(let y=p.y-range;y<=p.y+range;y+=NAV)for(let x=p.x-range;x<=p.x+range;x+=NAV){
   const id=cell(x,y);if(touchesPad(nodeAt(id),p,31.1))blocked[id]=1
  }
 }
}
// Unit separation is resolved after steering. A final hard constraint keeps
// a crowded group from pushing even a stationary vehicle onto a foundation.
function keepOffPads(p){
 if(air(p))return;
 for(const b of structures){
  const f=b.pad,r=p.r+.25,dx=p.x-b.x,dy=p.y-b.y;
  if(Math.abs(dx)>=f.rx+r||dy>=f.down+r||dy<=-f.up-r)continue;
  const x=dx-clamp(dx,-f.rx,f.rx),y=dy-clamp(dy,-f.up,f.down),d=Math.hypot(x,y);
  if(d>=r)continue;
  if(d>.001){p.x+=x*(r/d-1);p.y+=y*(r/d-1)}
  else if(f.rx-Math.abs(dx)<Math.min(f.up+dy,f.down-dy))p.x=b.x+Math.sign(dx||1)*(f.rx+r);
  else p.y=b.y+(f.up+dy<f.down-dy?-f.up-r:f.down+r)
 }
}


function clearLine(p,q){
 let n=Math.ceil(dist(p,q)/6);
 for(let j=1;j<=n;j++){
  let x=p.x+(q.x-p.x)*j/n,y=p.y+(q.y-p.y)*j/n;
  if(blocked[cell(x-3,y-3)]||blocked[cell(x+3,y+3)]||blocked[cell(x-3,y+3)]||blocked[cell(x+3,y-3)])return false
 }return true
}
function route(p,q,stop){
 let start=cell(p.x,p.y),finish=cell(q.x,q.y),dest=q;
 if(blocked[finish]){
  let cost=Infinity;
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
   let id=cell(q.x+i*NAV,q.y+j*NAV);if(blocked[id])continue;
   let pt=nodeAt(id),c=dist(pt,q)+dist(p,pt)*(q.pad ? .065 : .45);
   if(c<cost){dest=pt;finish=id;cost=c}
  }
 }
 if(clearLine(p,dest))return [dest];
 const tx=finish%NX,ty=finish/NX|0,heap=[],stamp=++searchId;
 let best=start,closest=1e6;
 function push(id,value){
  let dx=Math.abs(id%NX-tx),dy=Math.abs((id/NX|0)-ty),h=Math.max(dx,dy)+.4142*Math.min(dx,dy);
  if(h<closest){closest=h;best=id}
  const node={id,f:value+h*1.08};let k=heap.length;
  while(k&&heap[(k-1)>>1].f>node.f){heap[k]=heap[(k-1)>>1];k=(k-1)>>1}
  heap[k]=node
 }
 function pop(){
  let first=heap[0],last=heap.pop();
  if(heap.length){let k=0;while(k*2+1<heap.length){
   let j=k*2+1;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
   if(last.f<=heap[j].f)break;heap[k]=heap[j];k=j
  }heap[k]=last}return first.id
 }
 seen[start]=stamp;costs[start]=0;push(start,0);
 while(heap.length){
  const id=pop();if(id===finish){best=id;break}
  if(seen[id]===-stamp)continue;seen[id]=-stamp;
  for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
   let b=id+y*NX+x;
   if(blocked[b]||seen[b]===-stamp||x&&y&&(blocked[id+x]||blocked[id+y*NX]))continue;
   let g=costs[id]+(x&&y?1.4142:1)*(cells[b]===3?1.34:1);
   if(seen[b]!==stamp||costs[b]>g){parent[b]=id;seen[b]=stamp;costs[b]=g;push(b,g)}
  }
 }
 let rev=[];
 for(let i=best;i!==start;i=parent[i])rev.push(i===finish?dest:nodeAt(i));
 let path=[],last=p;
 if(rev.length&&!clearLine(p,rev[rev.length-1])&&dist(p,nodeAt(start))>3){last=nodeAt(start);path.push(last)}
 for(let j=rev.length-1;j>=0;){
  let k=j;
  while(k>0&&clearLine(last,rev[k-1]))k--;
  last=rev[k];path.push(last);j=k-1
 }return path
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function turn(a,b,limit){return a+clamp(wrap(b-a),-limit,limit)}
function look(t){
 if(t&&!visible(sides[t].hq))return msg("Scout this base first");
 if(!sides[t]?.live)return;
 // Preserve the selected zoom limit and fit the whole starting camp, allowing
 // room above the radar and below the deployment lanes and objective strip.
 overview=null;
 cam.z=clamp(Math.min(sw/820,sh/706)/Math.max(sw/W,sh/H),options.zoom,10);
 center(sides[t].home)
}
function begin(){if(started)return;started=true;$('#start').hidden=true;armAudio();playVoice(0,skin(0),true);musicState()}
function setup(){
 sceneKey='';bodies=[];fx=[];bullets=[];queue=[];groups={};mode=null;useGrid();credits=options.credits;construction=null;previousPower=true;elapsed=0;rate=1;finished=false;overview=null;cam={x:W-430,y:H-370,z:6.2};drag=null;hover=null;$('#speed').textContent='1×';$('#notice').style.opacity=0;
 started=false;$('#start').hidden=false;alertAt=0;network=true;refresh=0;statsLog={kills:0,spice:0};lastCue={};
 abilities=[];worm={active:false,next:46};tracks=[];obstacleKey='';
 const map=MAPS[options.map];
 caches=map.caches.map(([x,y])=>({x,y}));
 ore=map.fields.map(([x,y,r])=>({x,y,r,rocks:makeCrystals(r)}));
 sides=[];
 for(let t=0;t<4;t++){
  const corner=t^options.spawn,dx=corner===1||corner===3?1:-1,dy=corner===1||corner===2?1:-1;
  const role=skin(t),desert=role===3;
  names[t]=houseNames[role];colors[t]=houseColors[role];
  // Keep doors facing the camera. Translate the whole plan onto each rock
  // terrace rather than reflecting the units through the backs of buildings.
  const ox=dx>0?TILE:W-16*TILE,oy=dy>0?2*TILE:H-12*TILE;
  function put(i,x,y,angle){
   const u=spawn(i,ox+x,oy+y,t);
   u.angle=angle??(Math.atan2(dy,dx)+Math.PI/2);u.aim=u.angle;u.walk=-1;return u
  }
  // Blueprint coordinates are the top-left slab. Never offset a new
  // building by a hand-computed half-cell to compensate for its picture.
  const set=(i,col,row)=>{
   const half=foundationFor(i,role).half;
   return put(i,col*TILE+half,row*TILE+half)
  };
  const hq=set(desert?15:0,desert?6:7,0),factory=set(2,10,4);
  const ref=set(1,3,4),barracks=set(17,12,8);
  set(5,desert?1:2,0);set(23,desert?4:5,1);
  if(desert)set(23,10,1);
  set(3,desert?12:11,desert?1:0);
  set(4,0,6);set(4,7,10);
  if(!t&&role!==2){set(3,0,3);set(16,desert?1:10,desert?8:1)}
  const home={x:ox+336,y:oy+262};
  sides.push({hq,home,live:true,bank:[420,650,1020][options.difficulty],raid:[56,72,64,42][role]*pace(),train:(18+t*3)*pace(),count:0,waves:0,dx,dy,corner,fac:desert?barracks:factory});
  const port=door(ref),miner=put(8,port.stop.x-ox,port.stop.y-oy,port.angle);
  miner.depart=port.approach;miner.parkUntil=1.7;
  if(desert){
   // Form up between the Sietch, refinery and forge. The central aisle
   // holds the commander. Leave the southern lanes clear for harvesters.
   const cx=(ref.x+factory.x)/2-ox;
   put(24,cx,206,3.57);
   for(const y of [184,228])for(const dx of [-60,-24,24,60])put(22,cx+dx,y,3.62);
   if(!t){
    const backup=put(8,268,428);
    backup.field=nearest(backup,ore.filter(o=>Math.abs(backup.y-o.y)>260));
    for(const dx of [-60,60])put(7,cx+dx,274,3.62);
    put(18,cx,274,3.62);
    for(const dx of [-60,0,60])put(6,cx+dx,334,3.62)
   }
   continue
  }
  put(24,533,486,3.57);
  if(role===2){
   // Three scouts on the western edge, two by the barracks. The opening
   // pair of tanks straddles the central exit, leaving the ramp clear.
   for(let j=0;j<3;j++)put(7,92+j*56,416+j*6,2.14);
   for(const y of [466,519])put(7,477,y,2.14);
   for(const x of [432,551])put(6,x,375,3.96)
  }else if(!t){
   const backup=put(8,94,285);backup.field=nearest(backup,ore.filter(o=>Math.abs(backup.y-o.y)>260));
   put(7,81,475);put(7,176,491);put(6,366,361);put(6,423,361);put(6,422,425);put(18,443,497)
  }else if(role===1){put(19,426,392);put(6,445,465)}
  else if(role===0){put(6,423,389);put(18,445,465)}
  for(let j=0;j<5;j++)put(9,340+32*(j%3)+(j>=3?16:0),226+Math.floor(j/3)*38,3.62)
 }


 groups[1]=our(6);groups[2]=our(7);groups[3]=our(8);groups[4]=our(skin(0)===3?22:9);
 survey(true);

 $('#houses').innerHTML=names.map((n,i)=>'<button type="button" style="--c:'+colors[i]+'" data-house="'+i+'" title="Center on '+n+'"><span>'+(i?n:'You')+'</span><i></i></button>').join('');
 $('#houses').querySelectorAll('button').forEach((btn,t)=>btn.onclick=()=>look(t));
 structures=bodies.filter(p=>!p.speed);updatePaths();shop(0);applyFaction();select([]);resize();look(0);sync();draw()
}

function camera(){
 document.body.classList.toggle('strategic',!!overview);
 // Cap both world extents even on ultrawide and tall displays.
 let cover=Math.max(sw/W,sh/H),minimum=clamp(options.zoom,3,5);
 cam.z=clamp(cam.z,minimum,hd?16:9);
 scale=cover*(overview?minimum:cam.z);
 let x=sw/2/scale,y=sh/2/scale;cam.x=clamp(cam.x,x,W-x);cam.y=clamp(cam.y,y,H-y);
 $('#minus').disabled=!!overview||cam.z<=minimum+.0001;$('#plus').disabled=!overview&&cam.z>=(hd?16:9)-.0001
}
function strategic(){
 if(overview){let p=overview;overview=null;center(p)}
 else{overview={x:cam.x,y:cam.y};camera()}
}
function center(p){overview=null;cam.x=p.x;cam.y=p.y;camera()}
function zoom(f){
 if(overview&&f<1)return;
 const z=scale/Math.max(sw/W,sh/H);
 overview=null;cam.z=z*f;camera()
}
function power(){let used=0,total=0;for(let p of bodies)if(!p.team&&alive(p))(p.power<0?total-=p.power:used+=p.power);return {used,total,ok:used<=total}}
const LOAD=350,capacity=()=>2500+our(23).reduce((n,p)=>n+(p.upgraded?1500:1000),0);
const factory=i=>i===9||i===22||i===24?17:2;
const tips={1:'Unload spice here',2:'Build vehicles faster with extra factories',3:'Adds 100 power',4:'Fast automatic defense',5:'Restores the sector map and enables jets',6:'Armored front line',7:'Fast reconnaissance vehicle',8:'Collects spice and returns to your refinery',9:'Low-cost infantry from the barracks',16:'Long-range missile defense',17:'Trains riflemen',18:'Long range • outranges towers',19:'Twin guns above half health',20:'Fast flight • requires radar',23:'+1,000 spice storage'};
const aliases=[
 {3:'Dynamos',2:'War factory',17:'Guardhouse',9:'Rifleman',19:'Twin cannon',20:'Gunship'},
 {2:'Foundry',3:'Turbines',17:'Barracks',9:'Trooper',7:'Raider',19:'Juggernaut'},
 {0:'Assembly HQ',1:'Spice refinery',2:'Heavy factory',3:'Windtrap',5:'Sensor outpost',17:'Stealth barracks',6:'Combat tank',9:'Sentinel',7:'Scout trike',18:'Missile pod'},
 {1:'Spice works',2:'Cave forge',3:'Windcatcher',4:'Rock gun',5:'Watchpost',16:'Rocket tower',17:'Camp',22:'Ranger',7:'Sand trike',20:'Dragonfly',23:'Stockpile'}
];
const titleFor=(i,t=0)=>i===24?officer(t).name:aliases[skin(t)][i]||stats[i][0];
const labelFor=p=>titleFor(p.i,p.team);
// The two queues keep running independently of the visible catalog.
const productionTabs=[
 {label:'Buildings',slots:[3,1,2,17,5,23],icon:'M2 21h20M4 21V10l7-5v6l8-5v15M8 16v2m4-2v2m4-2v2M4 9V3h3v4'},
 {label:'Defense',slots:[4,16],icon:'M12 2l9 4v5q-1 8-9 11Q4 19 3 11V6zM12 6v11M7 11h10'},
 {label:'Infantry',slots:[9,24],icon:'M4 13v-2a8 8 0 0 1 16 0v2M2 13h20M7 13v4l3 4h4l3-4v-4M10 3v5m4-5v5'},
 {label:'Vehicles',slots:[7,6,8,18,19,20],icon:'M5 12l2-5h8l3 5M2 13h19l1 3-3 4H5l-3-4zM13 8l9-5M7 16v1m5-1v1m5-1v1'}
];
const tabFor=i=>productionTabs.findIndex(s=>s.slots.includes(i===22?9:i));
function shop(which){
 const tabs=$('#categories'),items=$('#inventory');
 tabs.replaceChildren();items.replaceChildren();
 productionTabs.forEach(({label,icon,slots},k)=>{
  const b=document.createElement('button');b.type='button';b.title=label;b.setAttribute('aria-label',label);
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icon+'"/></svg><span>'+label+'</span><i></i>';
  b.onclick=()=>{openTab(k);cue('button',null,.15)};tabs.append(b);
  for(const id of slots){
   const i=spriteId(skin(0),id),btn=document.createElement('button');
   btn.className='buy';btn.dataset.item=i;btn.dataset.category=k;
   btn.title=titleFor(i)+(BUILDING_SPECS[i]?' · '+BUILDING_SPECS[i].n+'×'+BUILDING_SPECS[i].n:'')+' · '+(i===17?'Trains '+titleFor(spriteId(skin(0),9))+' and '+officer().name:tips[i]||'Mobile infantry with anti-armor weapons')+' · Right-click to refund';
   if(i===24)btn.title='Commando (C) · '+officer().skill+' (Q) · '+officer().hint+' Train one replacement for 900 credits.';
   btn.innerHTML='<canvas class="thumb"></canvas><b>'+titleFor(i)+'</b><span class="price">'+stats[i][3]+'</span><small></small><i></i>';
   portrait(btn.querySelector('canvas'),i);btn.onclick=()=>buy(i);
   btn.oncontextmenu=e=>{e.preventDefault();cancelJob(i)};items.append(btn)
  }
 });
 openTab(which);$('#army').onclick=selectArmy
}
function openTab(k){
 tab=k;
 $('#categories').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)));
 for(const b of $('#inventory').children)b.hidden=+b.dataset.category!==k;
 $('#inventory').scrollTop=0;
 $('#inventory').setAttribute('aria-label',productionTabs[k].label)
}
function trackCategories(building,unit){
 $('#categories').querySelectorAll('button').forEach((b,k)=>{
  const current=k<2?building:unit,active=current&&tabFor(current.i)===k;
  b.querySelector('i').style.width=active?(100*(1-current.left/current.time))+'%':'0%';
  b.classList.toggle('busy',Boolean(active));
  b.title=productionTabs[k].label+(active?' · '+titleFor(current.i)+(current.left?' in progress':' ready'):'')
 })
}
function selectArmy(){
 const all=bodies.filter(p=>p.speed&&p.dmg&&!p.team&&alive(p));
 select(all);sync();if(!all.length)msg('Train combat units first');else confirmOrder(1,'report')
}
function insufficient(){playVoice(11);msg('Insufficient credits')}
function buy(i){
 begin();
 if(i===24){
  if(operative())return recallHero();
  if(queue.some(j=>j.i===24))return msg('Commando already in training')
 }
 const price=stats[i][3];
 if(!stats[i][4]){
  if(construction){
   if(construction.i===i&&construction.left<=0)return deploySite();
   return msg('Construction busy · Right-click its icon to refund')
  }
  if(credits<price)return insufficient();
  const time=Math.round(1.8+price/105);
  construction={i,time,left:time};credits-=price;
  playVoice(4);sync();return
 }
 if(!our(factory(i)).length)return msg('Build '+titleFor(factory(i))+' first');
 if(i===20&&!network)return msg('Aircraft require powered radar');
 if(queue.length>=7)return msg('Unit queue full');
 if(credits<price)return insufficient();
 credits-=price;let time=i===24?18:i===9?2:i===22?3:i===20?10:i===19?9:i===18?7:i===6?6:4;
 queue.push({i,time,left:time});beep(680);sync()
}
function cancelJob(i){
 if(!i)return;
 if(stats[i][4]){
  const index=queue.map(j=>j.i).lastIndexOf(i);
  if(index<0)return;
  queue.splice(index,1)
 }else{
  if(i!==construction?.i)return;
  construction=null;if(mode?.place)mode=null
 }
 credits+=stats[i][3];msg(titleFor(i)+' refunded');sync()
}
function deploySite(){
 if(construction?.left!==0)return;
 mode={place:construction.i};
 msg('Place '+titleFor(mode.place)+' on clear rock · Right-click to hold',4500);sync()
}
function workOnBase(dt,energy){
 if(!energy.ok&&previousPower){playVoice(10);msg('Low power · Production slowed')}
 previousPower=energy.ok;
 if(construction?.left>0){
  construction.left=Math.max(0,construction.left-dt*(energy.ok?1:.42));
  if(!construction.left){
   playVoice(5);
   if(!mode&&!drag&&!overview)deploySite();else msg('Ready · Click '+titleFor(construction.i)+' to place')
  }
 }
 for(let p of structures)if(p.repair&&alive(p)&&!p.team){
  p.repairTime-=dt;if(p.repairTime>0)continue;
  let cost=Math.min(credits,5,Math.ceil((p.max-p.hp)/2));
  if(cost>0){credits-=cost;p.hp=Math.min(p.max,p.hp+2*cost)}
  if(p.hp>=p.max||!credits){p.repair=false;if(p.hp<p.max)insufficient()}
  p.repairTime=.16
 }
}
function service(key,p){
 if(!p||p.team||p.speed||!alive(p))return msg('Choose one of your structures');
 mode=null;
 if(key==='repair'){
  if(p.hp>=p.max)return msg('Already at full strength');
  if(!p.repair&&!credits)return insufficient();
  p.repair=!p.repair;p.repairTime=0;
  if(p.repair)confirmOrder(7,'repair');
  msg(p.repair?'Repairing · 1 credit per 2 HP':'Repairs stopped')
 }else if(key==='sell'){
  if(base(p))return msg('Cannot sell your headquarters');
  let value=Math.floor((stats[p.i][3]+(p.upgraded?200:0))*.5*p.hp/p.max);
  p.hp=0;credits+=value;effect('dust',p.x,p.y,.65,p.size*.65);playVoice(8);
  bodies=bodies.filter(alive);structures=structures.filter(alive);updatePaths();
  msg(labelFor(p)+' sold · +'+value)
 }else if(key==='upgrade'){
  if(p.upgraded)return msg('Already upgraded');
  if(credits<200)return insufficient();
  credits-=200;p.upgraded=true;
  let extra=Math.round(p.max*.25);
  p.max+=extra;p.hp+=extra;
  if(p.dmg)p.dmg=Math.round(p.dmg*1.25);
  if(p.power<0)p.power-=50;
  cue('build');msg(labelFor(p)+' upgraded · +25% armor'+(p.dmg?' and damage':p.power<0?' · +50 power':p.i===23?' · +500 storage':[2,17].includes(p.i)?' · Faster training':''))
 }
 sync()
}
const toolText={repair:'Select a building · 1 credit per 2 HP · Repeat to stop',sell:'Select a building · Recover up to 50% of cost',upgrade:'Select a building · 200 credits for +25% armor'};
function armTool(k){mode=mode===k?null:k;msg(mode?toolText[mode]:'Command cancelled');sync()}
function updateShop(e){
 let j=construction,u=queue[0],paused=u&&!our(factory(u.i)).length;
 trackCategories(j,u);
 const status=(el,job,caption)=>{
  $(el).textContent=caption;
  $(el).style.setProperty('--done',job?100*(1-job.left/job.time)+'%':'0%');
 };
 status('#siteJob',j,j?j.left>0?titleFor(j.i)+' · '+Math.ceil(j.left)+'s':'Place '+titleFor(j.i):'Build idle');
 $('#siteJob').classList.toggle('ready',j?.left===0);
 status('#queue',u,u?(paused?'Paused':u.blocked?'Exit blocked':titleFor(u.i)+' · '+Math.ceil(u.left)+'s')+(queue.length>1?' +'+(queue.length-1):''):!e.ok?'Low power':credits>=capacity()?'Storage full':'Units idle');
 for(let b of document.querySelectorAll('#shop .buy')){
  let i=+b.dataset.item,job=j?.i===i?j:u?.i===i?u:null,n=queue.filter(k=>k.i===i).length;
  b.classList.toggle('paid',!!job);b.classList.toggle('poor',!job&&credits<stats[i][3]);
  b.querySelector('small').textContent=job?.left===0?'READY':n?'×'+n:job?Math.ceil(job.left)+'s':'';
  if(i===24){
   const live=operative(),cool=remaining(0);
   b.classList.toggle('poor',!live&&!job&&credits<stats[i][3]);
   b.classList.toggle('deployed',!!live);
   b.querySelector('.price').textContent=live?'C':stats[i][3];
   if(live){
    b.querySelector('small').textContent=cool?cool+'s':'★';
    b.querySelector('i').style.width=100*(1-cool/officer().cd)+'%';
    continue
   }
  }
  b.querySelector('i').style.width=job?100*(1-job.left/job.time)+'%':'0%'
 }
 for(let k in toolText)$('#'+k).setAttribute('aria-pressed',mode===k);
 let gauge=$('#energy i');gauge.style.height=Math.min(100,100*e.used/Math.max(1,e.total))+'%';gauge.style.background=e.ok?'#97df59':'#ff6045';
 $('#energy').title='Power '+e.used+' / '+e.total;
 $('#storage').textContent=capacity().toLocaleString('en-US')
}
$('#siteJob').onclick=()=>{if(construction?.left===0)deploySite();else cancelJob(construction?.i)};
$('#siteJob').oncontextmenu=e=>{e.preventDefault();cancelJob(construction?.i)};
$('#queue').onclick=()=>cancelJob(queue.at(-1)?.i);
for(let k in toolText)$('#'+k).onclick=()=>armTool(k);
function updateIntel(e){
 let count=0;$('#houses').querySelectorAll('button').forEach((btn,t)=>{
  let s=sides[t];if(!s.live&&t)count++;
  const obscured=t&&!visible(s.hq);btn.disabled=!s.live;btn.title=obscured?'Scout '+names[t]+' first':'Center on '+names[t];btn.querySelector('i').style.width=(obscured?0:Math.max(0,100*s.hq.hp/s.hq.max))+'%';
 });
 $('#cash').title='Storage '+credits+' / '+capacity();
 let caption='Rival bases destroyed  '+count+' / 3';if($('#objective').textContent!==caption)$('#objective').textContent=caption;
 let prev=network;network=e.ok&&our(5).length>0;
 if(prev!==network){msg(network?'Radar restored':'Radar offline · Check power and radar');cue(network?'online':'offline')}
}
function canPlace(i,p){
 const b={...p,i,team:0,pad:foundation(i)},f=b.pad;
 if(!aligned(b,f)||!visible(b)||b.x<f.rx+NAV||b.x>W-f.rx-NAV||b.y<f.up+NAV||b.y>H-f.down-NAV)return false;
 if(!structures.some(u=>!u.team&&alive(u)&&dist(u,b)<265))return false;
 if(!supported(b,f))return false;
 if(hasExit(b)&&!openLane(b))return false;
 for(const u of bodies){
  if(!alive(u)||air(u))continue;
  if(u.speed){if(touchesPad(u,b,u.r+4))return false}
  else if(padOverlap(u,b)||hasExit(u)&&!clearLane(u,b)||hasExit(b)&&!clearLane(b,u))return false
 }
 return ore.every(o=>!touchesPad(o,b,o.r*.8))
}
function cliff(p){return !!walls[cell(p.x,p.y)]}
function snapped(q,i=mode?.place){
 const off=BUILDING_SPECS[i].n%2?TILE/2:0,align=x=>Math.round((x-off)/TILE)*TILE+off;
 return {x:align(q.x),y:align(q.y)}
}

function select(arr){selected=arr.filter(alive);mode=null;let p=selected[0];$('#selection').style.display=p?'flex':'none';let a=$('#acts');a.innerHTML='';if(!p)return;
 $('#name').textContent=selected.length>1?(selected.every(u=>u.i===6)?'Tank group':'Squad')+' ×'+selected.length:labelFor(p);portrait($('#portrait'),p.i,p.team);
 let add=(label,k,fn)=>{let b=document.createElement('button');b.innerHTML=icon(k)+label;b.onclick=fn;a.append(b)};
 if(!p.team&&p.speed){add('Move','move',()=>{mode='move';msg('Choose a destination')});if(selected.some(u=>u.dmg))add('Attack','target',()=>{mode='attack';msg('Choose a rival or attack toward open ground')});if(selected.some(u=>u.i===8))add('Mine','gem',()=>{for(let u of selected)if(u.i===8){u.order='mine';u.field=null;u.dest=null}confirmOrder(2,'move');if(p)stamp(p,'Harvest');msg('Automatic harvest enabled')});add('Hold','hold',()=>{for(let u of selected){u.order='hold';u.target=u.dest=null}if(p)stamp(projected(p),'Hold');confirmOrder(1,'report');msg('Holding position')})}
 if(selected.length===1&&p.i===24&&!p.team){
  const o=officer();add(o.skill,o.icon,aimSkill);
  const btn=a.lastElementChild;btn.id='specialOrder';btn.title=o.skill+' (Q) · '+o.hint+' '+o.cd+'s cooldown.';
  btn.innerHTML=icon(o.icon)+'<span></span>'
 }
 if(!p.speed&&!p.team&&selected.length===1)openTab(p.i===2?3:p.i===17?2:p.i===16||p.i===4?1:0);
 if(!p.speed&&!p.team)add('Repair','repair',()=>service('repair',p))
}
function sync(){
 const el=(id,str)=>{if($(id).textContent!==str)$(id).textContent=str};el('#cash',credits.toLocaleString('en-US'));let e=power();updateIntel(e);el('#power',e.used+'/'+e.total);$('.power').style.color=e.ok?'':'#ff7755';el('#timer',[elapsed/60,elapsed%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':'));
 if(selected.some(u=>!alive(u)||!seenByUs(u))){let old=mode;select(selected.filter(u=>alive(u)&&seenByUs(u)));mode=old}
 let p=selected[0];if(p){let hp=selected.reduce((s,u)=>s+u.hp,0),max=selected.reduce((s,u)=>s+u.max,0);$('#hp i').style.width=100*hp/max+'%';el('#state',p.team?names[p.team]+' · '+Math.ceil(p.hp)+' HP':p.i===8&&p.order==='mine'?'Cargo '+Math.floor(p.carry)+'/'+LOAD:!p.speed?(p.repair?'Repairing · ':p.upgraded?'Mk II · ':'')+Math.ceil(p.hp)+' / '+max+' HP':p.firing?'Engaging':({idle:'Ready',ability:'Deploying',hold:'Holding',move:'Moving',attack:'Attacking',march:'Advancing'}[p.order]||'Ready')+' · '+Math.ceil(hp)+' HP')}
 const skill=$('#specialOrder');
 if(mode==='skill'&&(!operative()||!selected.includes(operative())))mode=null;
 if(skill){
  let cool=remaining(0),o=officer();
  skill.disabled=!!cool;skill.setAttribute('aria-pressed',mode==='skill');
  el('#specialOrder span',cool?o.skill+' '+cool+'s':o.skill+' · Q')
 }
 updateShop(e);updateCursor()
}
// The boot that bears weight travels backwards by exactly the ground displacement.
// The atlas uses 16 yaws. Frames 0–15 run, 16–19 breathe, 20–24 brace and fire, 25–31 fall.
function legFrame(p){
 let age=elapsed-(p.shot??-5);
 if(p.firing||age<.24&&elapsed-p.walk>.084)return age<.19?21+Math.min(3,Math.floor(age/.045)):20;
 if(elapsed-p.walk<.084)return Math.round((p.step||0)*16)%16;
 return 16+Math.round(1.5+1.49*Math.sin(elapsed*2.6+p.home.x*.228+p.home.y*.371))
}
function drawPatrol(g,p,f=legFrame(p),down=false){
 const s=p.size*1.94*92/108,dir=(Math.round(Math.atan2(.683*Math.sin(p.angle),Math.cos(p.angle))*8/Math.PI)+16)%16;
 let x=f*92,y=92*(skin(p.team)*16+dir),r=s*.5;
 g.save();
 g.beginPath();g.ellipse(1,p.size*.32,p.size*(down?.51:.31),p.size*.118,0,0,Math.PI*2);g.fillStyle='#35180858';g.fill();
 g.shadowColor='#301b139c';g.shadowOffsetX=scale*density*(down?1:3.8);g.shadowOffsetY=scale*density*(down?1:3.8);g.shadowBlur=hd?.9*scale*density:0;
 if(!down&&p.hit>0)g.filter='brightness(1.55)';
 g.drawImage(p.i===24?eliteStrip:patrol,x,y,92,92,-r,-r,s,s);g.restore()
}
function stepTrooper(p,x,y,terrain){
 const d=Math.hypot(x-p.x,(y-p.y)/.683);
 if(d<.02)return;
 let old=p.step??((p.home.x*.227+p.home.y*.379)%1);
 p.step=(old+d/(36*p.size*1.94*4.55/216))%1;
 if(terrain!==1&&Math.floor(old*2)!==Math.floor(p.step*2)){
  const sign=p.step>.49?1:-1,a=p.angle;
  effect('dust',x-Math.sin(a)*3+Math.cos(a)*sign*2,y+8+Math.cos(a)*3,.21,3.1,'#c78a484a')
 }
}

// Orthographic flight rig. Movement and visibility stay on the ground plane.
// A single projection supplies hit tests, selection, weapons and cast shadows.
function airStep(p,dt){
 const speed=elapsed-p.walk<.09?1:0;
 const yaw=wrap(p.angle-(p.prevYaw??p.angle))/Math.max(dt,.001);
 p.prevYaw=p.angle;
 p.bank=(p.bank||0)+(clamp(yaw*.112,-.53,.53)-(p.bank||0))*(1-Math.exp(-dt*5));
 p.thrust=(p.thrust||0)+(speed-(p.thrust||0))*(1-Math.exp(-dt*2.8));
 p.beat=(p.beat||0)+dt*(22+p.thrust*6);
 p.lift=(p.lift??0)+((p.firing?60:77+p.thrust*29)-(p.lift||0))*(1-Math.exp(-dt*2.2))
}
function altitude(p){return Math.min(Math.max(0,p.y-49),p.lift||0)*(1+.045*Math.sin(elapsed*2.64+p.home.y)+.018*Math.sin(p.beat||0))}
function projected(p){return air(p)?{x:p.x,y:p.y-altitude(p)}:p}
function pickUnit(q){
 const under=bodies.filter(p=>seenByUs(p)&&(p.speed?dist(projected(p),q)<Math.max(14/scale,air(p)?p.size*.61:p.r+11):touchesPad(q,p,3)));
 return under.sort((a,b)=>Number(air(b))-Number(air(a))||Number(!!b.speed)-Number(!!a.speed)||dist(q,projected(a))-dist(q,projected(b)))[0]
}
const planeArt=new WeakMap();
function aircraft(g,p,shadow){
 const z=altitude(p),dragon=skin(p.team)===3,s=p.size/90;
 const angle=Math.atan2(Math.sin(p.angle)*.72,Math.cos(p.angle)),ca=Math.cos(angle),sa=Math.sin(angle);
 const bank=p.bank||0,roll=Math.cos(bank),tilt=Math.sin(bank);
 const beat=p.beat||0;
 g.save();g.translate(shadow?p.x+z*.46:p.x,shadow?p.y+z*.34:p.y-z);
 if(shadow)g.globalAlpha=.37;
 if(p.hit>0&&!shadow)g.filter='brightness(2)';
 g.scale(s,s);
 if(!dragon){
  let frame=sprites[skin(p.team)][20],cache=planeArt.get(frame);
  if(!cache){
   let clean=canvas(frame.width,frame.height),c=clean.getContext('2d');c.drawImage(frame,0,0);
   let d=c.getImageData(0,0,clean.width,clean.height);
   for(let i=0;i<d.data.length;i+=4)if(d.data[i+3]<150)d.data[i+3]=0;
   c.putImageData(d,0,0);
   const dark=canvas(frame.width,frame.height),k=dark.getContext('2d');k.drawImage(clean,0,0);k.globalCompositeOperation='source-in';k.fillStyle='#2a140b';k.fillRect(0,0,dark.width,dark.height);
   cache={clean,dark};planeArt.set(frame,cache)
  }
  g.transform(ca*roll,.72*sa*roll+(shadow?0:.69*tilt),-sa,.72*ca,0,0);
  g.drawImage(shadow?cache.dark:cache.clean,-43,-46,86,92);
  if(!shadow)for(let side of [-1,1])halo(g,side*8,35,6+7*(p.thrust||0),'#c2f8ff','#54c4ff00');
  g.restore();return
 }
 function project([x,y,h=0]){
  let u=x*roll+h*tilt,v=h*roll-x*tilt-y*(p.thrust||0)*.07;
  return [ca*u-sa*y+(shadow?.46*v:0),.72*(sa*u+ca*y)+(shadow?.34:-.69)*v]
 }
 if(shadow){
  g.beginPath();
  g.moveTo(...project([0,-41]));for(let pt of [[6,-28],[7,-15],[4,24],[10,37],[0,33],[-10,37],[-4,24],[-7,-15],[-6,-28]])g.lineTo(...project(pt));
  g.closePath();g.fillStyle='#311908';g.fill()
 }
 const line=(pts,color,w=1,fill)=>{
  g.beginPath();pts.forEach((pt,i)=>{let xy=project(pt);i?g.lineTo(...xy):g.moveTo(...xy)});
  if(fill){g.closePath();g.fillStyle=shadow?'#311908':fill;g.fill()}
  if(w&&!shadow){g.strokeStyle=color;g.lineWidth=w;g.stroke()}
 };
 const outline='#341f15';
 // Four distinct hinges. Rear blades follow the forewings with a phase lag.
 for(const side of (ca>0?[-1,1]:[1,-1]))for(let rear of [0,1]){
  let phase=beat-rear*1.36,root=rear?1:-16;
  const blade=(u,v)=>{
   let swing=.16+.72*Math.sin(phase-u*.55),length=rear?38:43;
   let chord=(rear?11:13)*Math.sin((u*.96+.035)*Math.PI)**.55;
   return [side*(4+length*u*Math.cos(swing)),root+u*(rear?18:-9+3*Math.cos(phase))+v*chord,2+u*length*Math.sin(swing)+(1-v)*3*Math.sin(u*Math.PI)+v*3*Math.cos(phase)]
  };
  const pts=[blade(0,0),blade(.22,-.34),blade(.7,-.45),blade(.94,-.3),blade(1,0),blade(.91,.46),blade(.67,.6),blade(.33,.57),blade(0,.25)];
  line(pts,outline,1.4,Math.sin(phase)>.2?'#fff2c6':'#d6aa75');
  if(shadow)continue;
  line([pts[0],pts[1],pts[2],pts[3],pts[4]],'#aa6330',1.25);
  line([pts[1],blade(.63,-.32),blade(.94,-.23)],'#fff3bf',.85);
  for(let u of [.22,.45,.68,.86])line([blade(u,-.36),blade(u+.065,0),blade(u+.12,.49)],'#634128',.87);
  line([blade(.03,.08),blade(.55,.03),pts[4]],'#7e5834',.75);
  line([blade(.21,-.25),blade(.28,-.32),blade(.4,.5),blade(.34,.54)],'#235956',.42,'#429b8d')
 }
 if(shadow){g.restore();return}
 const hull=(y,w,z)=>[[-w,y,z],[w,y,z]];
 for(let side of [-1,1]){
  line([[side*1,23,1],[side*11,32,0],[side*11,38,0],[side*1,33,0]],outline,1.3,'#d09a5b');
  line([[side*2,25,2],[side*10,34,1]],'#ffdf8a',1);
  line([[side*4,-12,0],[side*11,-10,-3],[side*11,5,-4],[side*4,5,-2]],outline,1.4,'#775035');
  line([[side*10,-16,-3],[side*10,6,-4]],'#1c1716',4.7);line([[side*10,-13,-3],[side*10,4,-4]],'#80736a',2.2);
  line([[side*10,-15,-3],[side*10,-11,-3]],'#ffc17a',2.2)
 }
 let spans=[[-41,1,1],[-35,4,4],[-23,6,7],[-13,7,7],[1,6,6],[12,3.5,4],[33,1.6,3],[39,0,2]];
 for(let n=0;n<spans.length-1;n++){
  let [y,w,z]=spans[n],[v,a,b]=spans[n+1];
  for(let side of [-1,1])line([[0,y,z],[side*w,y,0],[side*a,v,0],[0,v,b]],outline,.9,side*ca<0?'#edb567':'#9b6038');
  line([[0,y,z],[0,v,b]],'#ffda8d',1.1)
 }
 line([[-4,-31,4],[-3,-36,4],[1,-38,4],[4,-31,4],[4,-20,7],[-4,-20,7]],outline,1.3,'#254553');
 line([[-3,-30,5],[-1,-35,5],[2,-33,5],[-1,-23,8]],'#9df1e8',.4,'#65b8c1');
 line(hull(-27,4,7),'#ebbd79',1.1);
 line([[-4,-15,6],[4,-15,6],[4,-9,7],[-4,-9,7]],outline,.8,'#319e96');
 for(let y of [-5,-2,1,4])line(hull(y,3.1,6),'#4d3025',1);
 line([[-1,17,3],[0,33,10],[1,36,3]],outline,.87,'#55b9af');
 if(Math.sin(beat*.45)>.75)halo(g,...project([0,10,5]),4,'#ffe9af','#ff852200');
 g.restore()
}

// Unit 24 is unique per team. Skill timers are per faction so retraining
// cannot reset an active cooldown. Cast clocks use simulation time.
const officers=[
 {name:'Mara',skill:'Field aid',range:250,area:140,cd:32,icon:'repair',hint:'Restore 180 HP to friendly troops and vehicles over six seconds.'},
 {name:'Brakk',skill:'Breach',range:142,area:75,cd:38,icon:'target',hint:'Attach a two-second charge to an enemy building or ground vehicle. Nearby enemies take splash damage.'},
 {name:'Cipher',skill:'EMP',range:258,area:136,cd:34,icon:'bolt',hint:'Disable enemy vehicles, aircraft and defense towers for six seconds.'},
 {name:'Tarik',skill:'Worm caller',range:232,area:90,cd:42,icon:'radar',hint:'Place on sand. In three seconds a worm swallows all ground units in the ring, including yours.'}
];
const quietDesert={...officers[3],skill:'Sand pulse',area:130,cd:26,hint:'Worms are off. Slow enemy ground units for eight seconds.'};
const officer=(t=0)=>skin(t)===3&&!options.worms?quietDesert:officers[skin(t)];
const remaining=t=>Math.max(0,Math.ceil((sides[t]?.recharge||0)-elapsed));
const operative=()=>our(24)[0];
let abilities=[];
function recallHero(){
 const p=operative();
 if(!p){msg(queue.some(j=>j.i===24)?'Commando in training':'Train '+officer().name+' in Infantry');return}
 select([p]);center(p);confirmOrder(1,'report');sync()
}
function aimSkill(){
 const p=operative(),o=officer();
 if(!p)return recallHero();
 if(mode==='skill'){mode=null;msg('Ability cancelled');sync();return}
 if(remaining(0))return msg(o.skill+' ready in '+remaining(0)+'s');
 if(selected.length!==1||selected[0]!==p)select([p]);
 mode='skill';msg(o.skill+' · '+o.hint,6000);sync()
}
const wormFood=p=>p.speed&&!air(p)&&!rocky(p)&&alive(p)&&cells[cell(p.x,p.y)]!==2;
const machine=p=>!!((p.speed&&!foot(p))||p.i===4||p.i===16);
function skillProblem(p,q){
 if(!alive(p)||!q)return 'Commando unavailable';
 if(remaining(p.team))return 'Ability is recharging';
 if(q.x<24||q.y<24||q.x>W-24||q.y>H-24||!p.team&&!visible(q))return 'Choose a visible target';
 const role=skin(p.team);
 if(role===1&&(!alive(q)||q.team===p.team||air(q)||foot(q)))return 'Choose an enemy building or ground vehicle';
 if(role===3&&options.worms&&(rocky(q)||cliff(q)))return 'Worm callers need open sand';
 if(role!==1&&cliff(q))return 'Choose open ground';
 return ''
}
function skillPoint(q){
 if(skin(0)!==1)return q;
 return pickUnit(q)||q
}
function queueSkill(p,q){
 const problem=skillProblem(p,q);
 if(problem){if(!p.team)msg(problem);return false}
 const item=officer(p.team),aim=skin(p.team)===1?q:{x:q.x,y:q.y};
 p.order='ability';p.dest=aim;p.target=p.path=null;p.castDeadline=elapsed+60;
 if(!p.team){
  mode=null;stamp(aim,'Target');confirmOrder(3,'attack');
  msg(dist(p,aim)>item.range+(aim.r||0)?item.name+' moving into range':item.skill+' ordered',1300);sync()
 }
 return true
}
function castStep(p,dt){
 const t=p.team,o=officer(t),q=p.dest,role=skin(t),reach=o.range+(q.r||0);
 const problem=skillProblem(p,q);
 if(problem||elapsed>p.castDeadline){
  p.order='idle';p.dest=p.path=null;if(!t)msg(problem||'Cannot reach target');return
 }
 if(dist(p,q)>reach+1){move(p,q,dt,reach-3);return}
 const bearing=Math.atan2(q.y-p.y,q.x-p.x)+Math.PI/2;
 p.angle=p.aim=turn(p.angle,bearing,dt*12);
 if(Math.abs(wrap(bearing-p.angle))>.18)return;
 p.order='idle';p.dest=p.path=null;p.shot=elapsed;p.cd=.39;
 const a={x:q.x,y:q.y,team:t,role,area:o.area,start:elapsed,age:0,next:0,duration:[6,2,1.25,1.25][role],from:{x:p.x,y:p.y-10},heading:bearing};
 if(role===1)a.attached=q;
 if(role===3&&options.worms){
  Object.assign(a,{called:true,duration:5.6,timer:5.6,eaten:false});
  if(t&&visible(q)){playVoice(12);msg('Enemy worm caller! Clear the ring or reach rock.',3200)}
  // Back out of the danger zone if the caller is underfoot.
  if(!rocky(p)&&dist(p,q)<o.area+18){
   let away=Math.atan2(p.y-q.y,p.x-q.x);
   for(let off of [0,.6,-.6,1.1,-1.1,1.7,-1.7,2.4,-2.4,Math.PI]){
    let dest={x:q.x+Math.cos(away+off)*133,y:q.y+Math.sin(away+off)*133};
    if(!blocked[cell(dest.x,dest.y)]&&clearLine(p,dest)){p.dest=dest;p.order='move';break}
   }
  }
 }
 abilities.push(a);sides[t].recharge=elapsed+o.cd;
 if(!t){stamp(a,'Armed');msg(o.skill+(a.called?' · Clear the ring!':role===1?' · Charge armed':' activated'),2200)}
 cue(['repair','deploy','offline','wormWarn'][role],a,.36)
}
// Gameplay resolves at the warning deadline. Keep only a render snapshot
// while the creature catches its prey so it can no longer move or fire.
function swallow(w,p){
 (w.prey??=[]).push({x:p.x,y:p.y,team:p.team,i:p.i,size:p.size,angle:p.angle,aim:p.aim});
 p.hp=0;
 if(w.team===0&&p.team)statsLog.kills++
}
function tickSkills(dt){
 for(let a of abilities){
  a.age+=dt;
  if(a.attached){if(!alive(a.attached)){a.done=true;continue}a.x=a.attached.x;a.y=a.attached.y}
  if(a.called){
   a.timer=a.duration-a.age;
   if(!a.rumbled&&a.timer<4.05){a.rumbled=true;cue('rumble',a,.33)}
   if(a.age>=a.next&&!a.eaten){cue('caller',a,.24);a.next+=.68}
   if(!a.eaten&&a.timer<=2.6){
    a.eaten=true;cue('worm',a,.60);
    let count=0;
    for(let p of bodies)if(wormFood(p)&&dist(p,a)<a.area){
     count++;swallow(a,p)
    }
    a.caught=count
   }
   if(a.eaten&&a.timer<=2.02&&!a.bite){
    a.bite=true;cue('thump',a,.41);
    if(!a.team)msg(a.caught?'Worm swallowed '+a.caught+(a.caught===1?' unit':' units'):'Worm surfaced · Ring was clear')
   }
  }else if(a.role===0){
   if(a.age>=a.next&&a.next<6){
    a.next+=.5;
    for(let p of bodies)if(alive(p)&&p.team===a.team&&p.speed&&dist(p,a)<=a.area&&p.hp<p.max){
     p.hp=Math.min(p.max,p.hp+15);effect('aid',p.x,projected(p).y-7,.55,5)
    }
   }
  }else if(a.role===1){
   if(a.age>=a.duration){
    cue('large',a,.52);effect('fire',a.x,a.y,.64,74);
    for(let p of bodies)if(p.team!==a.team&&alive(p)&&!air(p)&&dist(a,p)<=a.area+p.r)
     damage(p,p===a.attached?(base(p)?435:620):100,a.team)
   }
  }else if(!a.hit&&a.age>=.28){
   a.hit=true;
   for(let p of bodies)if(alive(p)&&p.team!==a.team&&dist(a,p)<=a.area){
    if(a.role===2&&machine(p))p.jamUntil=elapsed+6;
    if(a.role===3&&p.speed&&!air(p))p.slowUntil=elapsed+8
   }
  }
  if(a.age>=a.duration)a.done=true
 }
 abilities=abilities.filter(a=>!a.done)
}
function useOfficer(t,s){
 let p=teamUnits(t,24)[0];
 if(!p){
  const camp=teamUnits(t,17)[0];
  if(!s.replaceAfter)s.replaceAfter=elapsed+38*pace();
  if(camp&&elapsed>s.replaceAfter&&s.bank>=stats[24][3]){
   if(recruit(t,24,camp)){s.bank-=stats[24][3];s.replaceAfter=0}
  }
  return
 }
 if(remaining(t)||p.order==='ability'||p.jamUntil>elapsed)return;
 const role=skin(t),o=officer(t);
 let targets=bodies.filter(q=>alive(q)&&dist(p,q)<=o.range+55+q.r&&(
  role===0?q.team===t&&q.speed&&q.hp<q.max*.72:
  q.team!==t&&(role===1?!foot(q)&&!air(q):role===2?machine(q)&&!(q.jamUntil>elapsed):options.worms?wormFood(q)&&!cliff(q):q.speed&&!air(q))
 ));
 if(role===3&&options.worms)targets=targets.filter(q=>!bodies.some(u=>u!==p&&u.team===t&&wormFood(u)&&dist(q,u)<o.area));
 const target=nearest(p,targets);
 if(target)queueSkill(p,target)
}

// Accumulate signed ground travel in shoe pitches. Turns and stops do not
// borrow frames from a wall clock, and backing up reverses the belt.
function advanceBelt(p,distance){
 const art=SunriftArt.harvester;
 p.belt=((p.belt??0)+distance/(p.size*art.span*art.pitch))%1
}
function move(p,q,dt,stop=5){
 if(p.slowUntil>elapsed)dt*=.29;
 const d=dist(p,q);if(d<=stop+1){p.path=null;return true}
 let dest=q;
 if(!air(p)){
  if(!p.path||p.rev!==mapRevision||p.goal!==q||Math.hypot(p.gx-q.x,p.gy-q.y)>60||p.repath<elapsed){
   p.path=route(p,q,stop);p.rev=mapRevision;p.goal=q;p.gx=q.x;p.gy=q.y;p.repath=elapsed+8
  }
  while(p.path.length>1&&(dist(p,p.path[0])<3||dist(p,p.path[0])<18&&clearLine(p,p.path[1])))p.path.shift();
  dest=p.path[0];
  if(!dest||dist(p,dest)<3){
   if(q.hp&&d>stop+30){p.repath=Math.min(p.repath,elapsed+.55);return false}
   p.path=null;
   return d<stop+30||!q.hp
  }
 }
 const desired=Math.atan2(dest.y-p.y,dest.x-p.x)+Math.PI/2;
 p.angle=turn(p.angle,desired,dt*(p.i===8?3.3:foot(p)?11.8:air(p)?6.5:p.i===19?3.9:5.2));
 const error=Math.abs(wrap(p.angle-desired));
 if(error>.055)return false;
 const terrain=cells[cell(p.x,p.y)],speed=air(p)?1:terrain===3&&!foot(p)?.69:terrain===1?1.05:p.i===22?1.06:1;
 let delta=Math.min(d-stop,dist(p,dest),p.speed*speed*dt*(p.i===8?1.27:1.48));
 if(foot(p)){
  let k=elapsed-(p.walk??-1)>.09?.48:Math.min(1,(p.pace??.48)+dt*5.6);p.pace=k;
  delta*=k/Math.hypot(Math.sin(p.angle),Math.cos(p.angle)/.82);
 }
 let vx=Math.sin(p.angle),vy=-Math.cos(p.angle),x=p.x+vx*delta,y=p.y+vy*delta;
 if(!air(p)&&walls[cell(x,y)]&&!walls[cell(p.x,p.y)]){p.path=[nodeAt(cell(p.x,p.y))];p.repath=elapsed+.45;return false}
 if(foot(p))stepTrooper(p,x,y,terrain);
 if(p.i===8)advanceBelt(p,Math.hypot(x-p.x,y-p.y));
 p.x=x;p.y=y;p.walk=elapsed;p.trail-=dt;
 if(!foot(p)&&!air(p)&&p.trail<0){
  p.trail=.115;
  const heavy=p.i===8||p.i===6||p.i===19;
  const len=p.mark?Math.hypot(x-p.mark.x,y-p.mark.y):0;
  const span=len>0&&len<24?len:6;
  tracks.push({x:x-vx*span*.5,y:y-vy*span*.5,a:p.angle,w:p.i===8?p.size*.23:p.r*.72,t:elapsed,heavy,onRock:terrain===1,span});
  p.mark={x,y};
  if(tracks.length>2800)tracks.splice(0,220)
  effect('dust',x-vx*p.r,y-vy*p.r,.72,terrain===1?6:16)
 }
 return false
}
function effect(type,x,y,time,r,color=''){fx.push({type,x,y,time,left:time,r,color})}
// The refinery accepts loads only at its marked berth. Approach outside the
// pad, reverse the final length in line with the ramp and drive straight out.
function unloadAtBay(p,ref,dt){
 const gate=door(ref);
 if(p.berth!==ref){p.berth=ref;p.linedUp=false;p.dockedAt=null}
 // Reserve the approach before reversing. Returning vehicles wait off-axis
 // so the unloading harvester can leave before the next one turns in.
 const gap=dist(p,gate.approach);
 if(ref.claim&&(!alive(ref.claim)||ref.claim.order!=='mine'||ref.claim.berth!==ref||elapsed-ref.claim.lastDock>.32))ref.claim=null;
 if(gap<134&&!ref.claim)ref.claim=p;
 if(ref.claim===p)p.lastDock=elapsed;
 else if(gap<134){
  if(gap<86){
   const stop=p.waitAt??={x:gate.approach.x+(gate.slope>0?-96:96),y:gate.approach.y+30};
   move(p,stop,dt,5)
  }
  return false
 }
 if(!p.linedUp){
  if(!move(p,gate.approach,dt,1)||dist(p,gate.approach)>4){return false}
  p.linedUp=true
 }
 if(ref.claim!==p)return false;
 if(dist(p,gate.approach)>72){p.linedUp=false;ref.claim=null;return false}
 p.angle=turn(p.angle,gate.angle,dt*3.3);
 if(Math.abs(wrap(gate.angle-p.angle))>.02)return false;
 const d=dist(p,gate.stop),k=d?Math.min(1,dt*41/d):1;
 advanceBelt(p,-d*k);
 p.x+=(gate.stop.x-p.x)*k;p.y+=(gate.stop.y-p.y)*k;
 if(d>1){p.walk=elapsed;return false}
 p.angle=gate.angle;p.dockedAt??=elapsed;
 return elapsed-p.dockedAt>=.85
}
function mine(p,dt){
 let ref=nearest(p,teamUnits(p.team,1));if(!ref)return;
 let f=p.field||nearest(p,ore);p.field=f;
 if(p.depart){
  if(elapsed<p.parkUntil)return;
  if(p.berth)p.lastDock=elapsed;
  if(move(p,p.depart,dt,2)||dist(p,p.depart)<5){
   if(p.berth?.claim===p)p.berth.claim=null;
   p.depart=p.berth=p.waitAt=null
  }
  return
 }
 if(worm.active&&!worm.eaten&&dist(p,worm)<93&&!rocky(p)){
  if(p.fleeFrom!==worm.next){p.fleeFrom=worm.next;p.flee={x:p.x+Math.sign(ref.x-p.x||1)*148,y:p.y+Math.sign(ref.y-p.y||1)*96}}
  move(p,p.flee,dt);return
 }
 if(p.carry>=LOAD||p.returning){
  p.returning=true;
  if(unloadAtBay(p,ref,dt)){
   const amount=Math.min(p.carry,p.team?LOAD:Math.max(0,capacity()-credits));
   if(!amount)return;
   ref.unloaded=elapsed;p.carry-=amount;p.returning=p.carry>0;
   if(!p.returning){
    p.depart=door(ref).approach;p.dockedAt=null;p.linedUp=false
   }
   if(!p.team){credits+=amount;statsLog.spice+=amount;effect('income',ref.x,ref.y-65,1.35,amount);cue('income',null,.37)}
   else sides[p.team].bank+=amount
  }
 }else if(move(p,f,dt,f.r*.46)){
  p.cuttingAt=elapsed;
  p.carry=Math.min(LOAD,p.carry+dt*(p.team?22:34));
  if(rnd(1)<.22)effect('spark',p.x+rnd(26)-13,p.y-17,.5,4,'#edc3ff')
 }
}

function damage(t,n,by=-1){
 if(!alive(t))return;t.hp-=n;t.hit=.13;if(!foot(t))effect('fire',t.x+rnd(16)-8,projected(t).y+rnd(16)-8,.26,15);
 if(!t.team&&elapsed>alertAt&&(!t.speed||t.i===8)){
  alertAt=elapsed+9;playVoice(9);msg(t.i===8?'Harvester under fire!':'Base under attack!  ·  H to center');if(!cue('warning'))beep(239,.32)
 }
 if(t.hp<=0){
  if(by===0)statsLog.kills++;
  cue(!t.speed&&original.large?'large':foot(t)&&original.small?'small':'blast',t,foot(t)?.11:t.speed?.32:.62);
  if(air(t))effect('fire',t.x,projected(t).y,.65,t.size*.6);
  if(foot(t)){
   fx.push({type:'fallen',x:t.x,y:t.y,p:t,left:1.6,time:1.6});
   effect('dust',t.x,t.y+8,.46,12,'#bf8d5c82')
  }else for(let i=0;i<10;i++)effect('fire',t.x+rnd(t.r*2)-t.r,projected(t).y+rnd(t.r*2)-t.r,.3+rnd(.5),t.r*.55+8);
  if(!t.team&&t.i===24)msg(officer().name+' lost · Train a replacement in Infantry');
  if(!t.team&&t.i===8)msg('Harvester lost · Build a replacement');
  if(!t.team&&!t.speed)cue('lost');
 }
}
function recruit(t,i,f){
 const g=door(f),r=stats[i][1]*(foot({i}) ? .34 : .44),airborne=i===20;
 const free=q=>q.x>28&&q.y>28&&q.x<W-28&&q.y<H-28&&(airborne||!cliff(q)&&structures.every(b=>!touchesPad(q,b,r+3)))&&
  bodies.every(u=>!u.speed||air(u)!==airborne||!alive(u)||dist(q,u)>u.r+r+4);
 // Do not let a factory release through a wall if a player blocks the ramp.
 // The infantry door spans several standing positions. A passing vehicle
 // can occupy the center but never eject a trooper onto the building.
 const a=foot({i})?[0,-20,20,-33,33].map(dx=>({x:g.stop.x+dx,y:g.stop.y})).find(free):g.stop;
 if(!a||!free(a))return null;
 let u=spawn(i,a.x,a.y,t);u.aim=u.angle=g.angle;f.released=elapsed;
 if(i===8)u.field=nearest(sides[t].hq,ore);
 else{
  u.order='move';
  // Fan out to individual free positions beyond the first tile. Later
  // units can pass the ones already parked, even beside the map edge.
  const a0=g.angle-Math.PI/2,step=foot(u)?30:53;
  for(let row=0;row<6&&!u.dest;row++){
   const length=step*(row+1.8);
   for(let j=0;j<=12;j++){
    const angle=a0+(j%2?1:-1)*Math.ceil(j/2)*.25;
    const q={x:a.x+Math.cos(angle)*length,y:a.y+Math.sin(angle)*length};
    if(!free(q)||!airborne&&blocked[cell(q.x,q.y)])continue;
    if(!airborne&&structures.some(b=>hasExit(b)&&[door(b).stop,door(b).approach].some(g=>dist(q,g)<r+(b.i===17?18:35))))continue;
    if(airborne||clearLine(a,q)){u.dest=q;break}
   }
  }
  if(!u.dest&&!airborne){
   // A long queue can fill every spot in direct sight. Route around the
   // corner to the nearest empty assembly point instead of parking on the ramp.
   for(let j=0;j<96;j++){
    const angle=a0+j*2.4,length=step*(2+j*.055);
    const q=nodeAt(cell(a.x+Math.cos(angle)*length,a.y+Math.sin(angle)*length));
    if(!free(q)||blocked[cell(q.x,q.y)]||structures.some(b=>hasExit(b)&&[door(b).stop,door(b).approach].some(g=>dist(q,g)<r+36)))continue;
    const path=route(a,q,5);if(path.length&&dist(path.at(-1),q)<8){u.dest=q;break}
   }
  }
  u.dest??=g.approach
 }
 return u
}

function ai(t){
 const s=sides[t];if(!s.live)return;
 useOfficer(t,s);
 const fac=alive(s.fac),soldiers=bodies.filter(p=>p.team===t&&p.speed&&p.dmg&&alive(p));
 const role=skin(t),roster=[[6,18,6,19],[6,19,6,18],[7,7,6,18,7],[22,22,22,22]][role];
 if(elapsed>s.train){
  s.train=elapsed+[11,12,9,6][role]*pace();
  let i=roster[s.count%roster.length];
  if(!teamUnits(t,8).length&&teamUnits(t,1).length)i=8;
  if((fac||teamUnits(t,17).length)&&soldiers.length<[12,17,24][options.difficulty]){
   if(!fac&&role!==3)i=9;
   if(s.bank>=stats[i][3]&&recruit(t,i,teamUnits(t,factory(i))[0]||s.fac||s.hq)){s.bank-=stats[i][3];s.count++}
  }
 }
 if(elapsed<s.raid)return;
 s.raid=elapsed+[42,49,36,34][role]*pace();
 let targets=sides.map((v,j)=>j).filter(j=>j!==t&&sides[j].live);
 if(!targets.length)return;
 let priorities=[[],[2,0,3],[0,1,3],[1,0,2]][t];
 let rival=priorities.slice(s.waves%3).concat(priorities).find(j=>targets.includes(j));s.waves++;
 let victim=sides[rival].hq;
 if(role===3)victim=teamUnits(rival,8)[0]||teamUnits(rival,1)[0]||victim;
 if(role===2)victim=teamUnits(rival,3)[0]||victim;
 let team=soldiers.filter(p=>p.order!=='ability'&&!p.target&&!p.firing).slice(0,role===3?4:3);
 for(let u of team){u.target=victim;u.dest=null;u.order='attack';u.raider=true}
 if(team.length&&!rival&&!options.fog){msg(names[t]+' raid · '+corners[s.corner],3500);if(!cue('warning'))beep(252,.32)}
}
function sandworm(dt){
 if(!options.worms)return;
 let w=worm;
 if(!w.active){
  if(elapsed<w.next)return;
  let chosen=null,score=0;
  for(let p of bodies)if(p.speed&&!air(p)&&alive(p)&&!rocky(p)){
   let k=(p.i===7?5:foot(p)?.1:1)*(elapsed-p.walk<.25||p.firing?4:1)/(200+dist(p,{x:W/2,y:H/2}));
   if(k>score){score=k;chosen=p}
  }
  if(!chosen){w.next=elapsed+5;return}
  Object.assign(w,{prey:[],rumbled:false,active:true,x:chosen.x,y:chosen.y,timer:7.4,eaten:false,heading:chosen.angle,skin:Math.floor(elapsed/35)%3});
  if(!chosen.team||visible(chosen)){playVoice(12);msg('Sandworm! Move out of the ring or onto rock',4500);if(!cue('wormWarn')&&!cue('warning'))beep(204,.48)}
 }
 w.timer-=dt;
 if(!w.rumbled&&w.timer<4.05){w.rumbled=true;cue('rumble',w,.34)}
 if(!w.eaten&&w.timer<=2.6){
  w.eaten=true;cue('worm',w,.54);
  let victim=nearest(w,bodies.filter(p=>wormFood(p)&&dist(p,w)<66));
  if(victim)swallow(w,victim);else cue('sand',w,.26)
 }
 if(w.eaten&&w.timer<=2.02&&!w.bite){w.bite=true;cue('thump',w,.41)}
 if(w.timer<0){w.active=false;w.next=elapsed+42;w.bite=false;w.prey=[]}
}
let structures=[];
function tick(dt){
 elapsed+=dt;let e=power();
 refreshPads();survey();workOnBase(dt,e);
 if(elapsed>=refresh){refresh=elapsed+.5;for(let t=1;t<=3;t++)ai(t)}
 let job=queue[0];
 if(job){let fac=our(factory(job.i));if(fac.length){
  job.left-=dt*(e.ok?1:.42)*Math.min(2.5,1+(fac.length-1)*.45+(fac.some(p=>p.upgraded)?.35:0));
  if(job.left<=0){
   job.left=0;
   let u;for(let site of fac)if((u=recruit(0,job.i,site)))break;
   if(u){queue.shift();msg(labelFor(u)+' deployed');confirmOrder(6,'deploy')}
   else if(!job.blocked){job.blocked=true;msg('Clear the exit of your '+titleFor(factory(job.i)))}
  }
 }}
 sandworm(dt);tickSkills(dt);
 for(let p of bodies){
  if(!alive(p))continue;p.cd-=dt;p.hit=Math.max(0,(p.hit||0)-dt);p.firing=false;
  if(p.jamUntil>elapsed)continue;
  if(p.order==='ability'){castStep(p,dt);continue}
  if(p.order==='mine'){mine(p,dt);continue}
  if(p.aim==null)p.aim=p.angle;
  if(p.target&&!p.team&&!visible(p.target)){p.dest=p.lastContact;p.target=null;p.order=p.dest?'march':'idle'}
  if(p.target&&!p.team)p.lastContact={x:p.target.x,y:p.target.y};
  if(p.target&&!alive(p.target)){p.target=null;p.order='idle'}
  if(p.raider&&!p.target)p.target=nearest(p,bodies.filter(q=>q.team!==p.team&&base(q)&&alive(q)));
  let enemy=null;
  if(p.dmg&&p.order!=='move'){
   let best=Infinity;
   for(let q of bodies){
    if(q.team===p.team||!p.team&&!visible(q)||!alive(q)||Math.abs(q.x-p.x)>p.range+q.r||Math.abs(q.y-p.y)>p.range+q.r)continue;
    let d=dist(p,q);if(d>p.range+q.r)continue;
    let score=q===p.target?-1:d+(q.dmg?0:90);
    if(score<best){best=score;enemy=q}
   }
   if(enemy){
    if(foot(p)&&elapsed-(p.braced??-1)>.1){p.aim=p.angle;p.ready=elapsed+.105}
    if(foot(p))p.braced=elapsed;
    p.firing=true;
    let bearing=Math.atan2(enemy.y-p.y,enemy.x-p.x)+Math.PI/2;
    p.aim=turn(p.aim,bearing,dt*7);
    if(air(p)||foot(p))p.angle=p.aim;
    if(p.cd<=0&&!(p.ready>elapsed)&&Math.abs(wrap(bearing-p.aim))<.14){
     let paired=p.i===19&&p.hp>p.max/2&&!p.volley;
     p.cd=paired?.17:p.delay*((p.i===4||p.i===16)&&!e.ok&&!p.team?2:1);p.volley=paired;
     let missile=[16,18,20].includes(p.i)||p.i===22&&dist(p,enemy)>118;
     p.shot=elapsed;
     const extent=p.pad?.span??p.size;
     let ext=foot(p)?p.size*.66:extent*(missile?.32:.51),x=p.x+Math.sin(bearing)*ext,y=p.y-Math.cos(bearing)*ext-extent*(p.speed ? .12 : .18);
     if(foot(p)){
      let a=Math.atan2(.683*Math.sin(bearing),Math.cos(bearing)),k=p.size*.04086;
      x=p.x+(Math.sin(a)*16.8+Math.cos(a)*1.58)*k;
      y=p.y+((Math.sin(a)*1.58-Math.cos(a)*16.8)*.683-4.86)*k
     }
     if(air(p))y-=altitude(p);
     bullets.push({x,y,t:enemy,d:p.dmg,by:p.team,missile});effect('flare',x,y,.114,foot(p)?8:22);
     cue(missile?(p.i===16&&original.missile?'missile':'rocket'):p.i===7&&original.burst?'burst':foot(p)||p.i===7?'rifle':'cannon',p,foot(p)?.105:.19)
    }
   }
  }
  if(!p.speed||enemy)continue;
  p.aim=turn(p.aim,p.angle,dt*4);
  if(p.target)move(p,p.target,dt,p.range+p.target.r-4);
  else if(p.dest&&move(p,p.dest,dt)){p.dest=null;p.order='idle'}
 }
 for(let p of bodies)if(p.speed&&alive(p)){
  if(air(p))airStep(p,dt);
  for(let q of bodies)if(q!==p&&q.speed&&air(q)===air(p)&&Math.abs(p.x-q.x)<p.r+q.r+3){
   let d=dist(p,q)||.1,min=p.r+q.r+3;if(d<min){let a=Math.atan2(p.y-q.y,p.x-q.x),s=(min-d)*(p.depart||p.berth?.claim===p?0:q.depart||q.berth?.claim===q?1:.45);p.x+=Math.cos(a)*s;p.y+=Math.sin(a)*s}
  }
  p.x=clamp(p.x,30,W-30);p.y=clamp(p.y,30,H-30);
  keepOffPads(p);
  if(!air(p)&&walls[cell(p.x,p.y)]&&p.lastSafe){p.x=p.lastSafe.x;p.y=p.lastSafe.y;p.path=null;keepOffPads(p)}
  else if(!air(p))p.lastSafe={x:p.x,y:p.y};
  if(!air(p))for(let c of caches)if(!c.taken&&dist(p,c)<34){c.taken=true;if(p.team)sides[p.team].bank+=300;else{credits+=300;msg('Supply cache recovered · +300');beep(980,.18)}}
 }
 for(let b of bullets){let q=projected(b.t),d=dist(b,q),k=Math.min(1,dt*(b.missile?293:525)/(d||1));b.x+=(q.x-b.x)*k;b.y+=(q.y-b.y)*k;if(b.missile&&rnd(1)<.6)effect('dust',b.x,b.y,.42,7);if(k===1){if(b.d>17)cue('impact',b.t,.128);damage(b.t,b.d,b.by);b.done=true}}
 bullets=bullets.filter(b=>!b.done&&alive(b.t));fx=fx.filter(f=>(f.left-=dt)>0);
 for(let t=0;t<4;t++)if(sides[t].live&&!alive(sides[t].hq)){
  sides[t].live=false;bullets=bullets.filter(b=>b.by!==t&&b.t.team!==t);for(let p of bodies)if(p.team===t){p.hp=0;effect('dust',p.x,p.y,1.3,42)}
  if(t){msg(names[t]+' eliminated',4300);beep(540,.3)}
 }
 bodies=bodies.filter(alive);
 if(!sides[0].live||!sides.slice(1).some(s=>s.live)){
  finished=true;sync();let won=sides[0].live;confirmOrder(won?13:14,won?'win':'lose');
  openDialog(won?MAPS[options.map].name+' secured':'Headquarters lost',(won?'All three rival bases have fallen.':'Your command HQ fell. Keep a reserve near the refinery.')+'</p><p>'+$('#timer').textContent+'  ·  '+statsLog.kills+' destroyed  ·  '+statsLog.spice.toLocaleString()+' spice delivered')
 }
}

function makeCrystals(r){
 const a=canvas(r*2+40,r*2+40),g=a.getContext('2d');g.translate(r+20,r+20);
 for(let i=0;i<r*1.1;i++){
 let dir=rnd(6.283),d=Math.sqrt(rnd(1))*r*.81,cx=Math.cos(dir)*d,cy=Math.sin(dir)*d*.75,k=9+rnd(22);
 for(let j=0;j<110;j++){let v=rnd(6.283),m=Math.sqrt(rnd(1))*k;g.fillStyle=['#a94813aa','#db7129a0','#ec9224aa','#ffb433a0','#c86316aa','#97361577'][Math.floor(rnd(6))];g.fillRect(Math.floor(cx+Math.cos(v)*m),Math.floor(cy+Math.sin(v)*m*.72),1+rnd(2),1+rnd(2))}
 }return a}
// The same 32 physical headings are projected into the camera for each faction.
function facing(a){return (Math.round(Math.atan2(Math.sin(a)*.819,Math.cos(a))*16/Math.PI)+32)%32}
function showRig(g,p,s){
 const sz=s*(p.i===19?1.55:1.39),bearing=p.aim??p.angle;
 g.save();
 g.fillStyle='rgba(48,22,9,.33)';g.beginPath();g.ellipse(3,6,s*.39,s*.28,0,0,Math.PI*2);g.fill();
 const resolution=inMenu?1:scale*density;g.shadowColor='#281711bc';g.shadowOffsetX=resolution*s*.077;g.shadowOffsetY=resolution*s*.088;g.shadowBlur=hd?1.3*resolution:0;
 if(p.hit>0)g.filter='brightness(1.85)';
 if(p.i===8){
  const sheet=harvesters[skin(p.team)],{heading,row}=SunriftArt.harvesterPose(p,elapsed);
  const c=SunriftArt.harvesterCell(sheet,heading,row),span=s*SunriftArt.harvester.span;
  // The camera targets z=1.05m. Keep the track midpoint over the world point.
  const lift=span*1.05/7.72*Math.sqrt(1-SunriftArt.harvester.projection**2);
  g.shadowOffsetY=resolution*s*.042;g.shadowOffsetX=resolution*s*.065;
  g.drawImage(sheet,c.x,c.y,c.w,c.h,-span/2,-span/2-lift,span,span)
 }else{
  const recoil=clamp(1-(elapsed-(p.shot??-1))/.15,0,1)*s*.051;
  SunriftArt.paintRig(g,armor,skin(p.team),p.i,facing(p.angle),facing(bearing),sz,
   -Math.sin(bearing)*recoil,Math.cos(bearing)*recoil,1.6*resolution)
 }
 g.restore();
 if(p.i===8&&p.order==='mine'&&!p.returning&&elapsed-p.cuttingAt<.12){
  g.save();g.rotate(p.angle);
  for(let j=0;j<8;j++){let w=(elapsed*3+j*.19)%1;circle(g,Math.sin(j*13)*s*.26,-s*(.55-w*.19),1+w*1.6,j%2?'#ef8f26':'#ffce63')}
  g.restore()
 }
}
function layTracks(g){
 for(let a of tracks){if(!visible(a))continue;
  let age=elapsed-a.t;if(age>32||Math.abs(a.x-cam.x)*scale>sw*.52||Math.abs(a.y-cam.y)*scale>sh*.52)continue;
  g.save();g.translate(a.x,a.y);g.rotate(a.a);g.globalAlpha=(1-age/32)*(a.onRock?.13:.26);
  if(a.heavy){
   for(let dx of [-a.w,a.w]){
    g.fillStyle='#633218';g.fillRect(dx-3.7,-a.span*.5,7.4,a.span+.28);
    g.fillStyle='#f4ce8a';for(let y=-a.span*.5+1;y<a.span*.5;y+=3)g.fillRect(dx-3.7,y,7.4,.85)
   }
   g.restore();continue
  }
  for(let dx of [-a.w,a.w]){
   g.fillStyle='#714322';g.fillRect(dx-1.5,-a.span*.5,3,a.span+.3);
   g.fillStyle='#ffebb4';g.fillRect(dx-1.5,-a.span*.5,.65,a.span);g.fillRect(dx-1.5,0,3,.8)
  }g.restore()
 }
}
function paintFoundation(g,pad,house,pixels,gx=0,gy=0){
 // Use the same world-locked material for a preview and the final structure.
 if(!pad.concrete)return;
 const {span,n,half}=pad;
 const variant=((gx*17+gy*31)>>>0)%3;
 const surface=pavement(n,house,variant);
 g.drawImage(level(surface,span*pixels),-half,-half,span,span)
}
function basePad(p){
 if(!p.pad.concrete)return;
 ctx.save();ctx.translate(p.x,p.y);
 paintFoundation(ctx,p.pad,skin(p.team),scale*density,(p.x-p.pad.half)/TILE,(p.y-p.pad.half)/TILE);
 ctx.restore()
}
function previewFoundation(g,b,ok){
 const {half,n,span}=b.pad,ink=ok?'#93ffbc':'#ff6254';
 const lw=clamp(1.8/scale,.8,3);
 g.save();g.translate(b.x,b.y);
 g.strokeStyle=ink;g.lineWidth=lw;g.globalAlpha*=.53;g.beginPath();
 if(b.pad.concrete)for(let j=1;j<n;j++){
  const d=j*TILE-half;g.moveTo(d,-half);g.lineTo(d,half);g.moveTo(-half,d);g.lineTo(half,d)
 }
 g.stroke();g.globalAlpha=1;g.lineWidth=lw*1.6;g.strokeRect(-half,-half,span,span);
 if(hasExit(b)){
  const {lip,stop,approach,slope}=door(b);
  g.beginPath();g.moveTo(lip.x-b.x,lip.y-b.y);g.lineTo(approach.x-b.x,approach.y-b.y);
  g.strokeStyle='#291c1c';g.lineWidth=lw*3;g.stroke();g.strokeStyle=ink;g.lineWidth=lw*1.5;g.stroke();
  circle(g,stop.x-b.x,stop.y-b.y,4.4,'#291c1c');circle(g,stop.x-b.x,stop.y-b.y,3,ink);
  g.save();g.translate(approach.x-b.x,approach.y-b.y);g.rotate(-Math.atan(slope));
  g.beginPath();g.moveTo(-7,-9);g.lineTo(0,2);g.lineTo(7,-9);g.stroke();g.restore()
 }
 const label=n+'×'+n;
 const art=buildings[skin(b.team)][b.i].box;
 g.translate(0,Math.min(-half,art.y-art.h/2)-10/scale);g.scale(1/scale,1/scale);
 g.fillStyle='#17171aeb';g.fillRect(-20,-10,40,19);
 g.fillStyle=ink;g.textAlign='center';g.font='bold 12px Arial';g.fillText(label,0,4);
 g.restore()
}

// Both shadows are generated from the registered pose, including replacements.
// Fade the roof out of the contact pass so only the foot darkens the ground.
const silhouettes=new WeakMap();
function groundShadows(im){
 if(silhouettes.has(im))return silhouettes.get(im);
 const k=Math.min(1,420/Math.max(im.width,im.height));
 const w=Math.max(1,Math.round(im.width*k)),h=Math.max(1,Math.round(im.height*k));
 const shape=canvas(w,h),c=shape.getContext('2d');
 c.drawImage(im,0,0,w,h);c.globalCompositeOperation='source-in';
 c.fillStyle='#351e12';c.fillRect(0,0,w,h);
 const rim=Math.ceil(Math.max(w,h)*.085),contact=canvas(w+rim*2,h+rim*2),s=contact.getContext('2d');
 s.shadowBlur=Math.max(1,rim*.37);s.shadowColor='#341908';
 s.drawImage(shape,rim,rim);s.globalCompositeOperation='destination-in';
 const gradient=s.createLinearGradient(0,rim+h*.42,0,rim+h);
 gradient.addColorStop(0,'#0000');gradient.addColorStop(.55,'#0009');gradient.addColorStop(1,'#000');
 s.fillStyle=gradient;s.fillRect(0,0,contact.width,contact.height);
 const layers={shape,contact,x:rim/w,y:rim/h};
 silhouettes.set(im,layers);return layers
}
function projectedShade(g,im,w,h){
 const {shape,contact,x,y}=groundShadows(im);
 g.save();g.globalAlpha*=.39;
 // Sun from the upper left. Keep the base against the ground while the
 // upper structure projects right, across both the pad and surrounding soil.
 g.translate(0,h*.445);g.transform(1,0,-.47,.53,0,0);
 g.drawImage(shape,-w/2,-h*.945,w,h);g.restore();
 g.save();g.globalAlpha*=.72;
 g.drawImage(contact,-w*(.5+x)+.6,-h*(.5+y)+1.5,w*(1+2*x),h*(1+2*y));g.restore()
}
const stencil=canvas(330,330);
function flyover(g){
 let t=(elapsed+37)%55,angle=0;
 if(t>36)return;
 let x=W+180-183*t,y=310+119*t,im=sprites[0][12];
 g.save();g.translate(x+14,y+91);g.rotate(angle);g.globalAlpha=hd?.48:.66;g.drawImage(stencil,-55,-55,110,110);g.restore();
 g.save();g.translate(x,y+3*Math.sin(t*2));g.rotate(angle);g.drawImage(im,-51,-46,102,92);g.restore()
}
function shadowStamp(){
 raster(stencil,110,110,hd?3:1);const g=stencil.getContext('2d');g.setTransform(hd?3:1,0,0,hd?3:1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,110,110);g.drawImage(sprites[0][12],4,9,102,92);g.globalCompositeOperation='source-in';g.fillStyle='#2d1f1b';g.fillRect(0,0,110,110)}
function circle(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function skillRing(g,q,r,color,fill=false){
 g.beginPath();g.arc(q.x,q.y,r,0,2*Math.PI);
 if(fill){g.fillStyle=color+'1c';g.fill()}
 g.lineWidth=3/scale;g.strokeStyle='#160f18a0';g.stroke();g.lineWidth=1.4/scale;g.strokeStyle=color;g.stroke()
}
function drawSkills(g){
 for(let a of abilities){
  if(!visible(a)&&a.team)continue;
  g.save();
  let col=colors[a.team],x=a.x,y=a.y,t=a.age;
  if(a.called){
   drawWorm(g,a);
   if(!a.eaten){
    g.translate(x,y);
    const pulse=(t%.68)/.68,rise=8*Math.abs(Math.sin(pulse*Math.PI));
    g.fillStyle='#2f1e1a';g.fillRect(-8,-3,16,6);g.fillRect(-3,-22,6,22);
    g.fillStyle='#e4a354';g.fillRect(-1,-22,2,22);
    g.fillStyle='#271a16';g.fillRect(-6,-20-rise,12,15);
    g.fillStyle='#ffc868';g.fillRect(-4,-19-rise,8,12);g.fillStyle='#70402b';g.fillRect(1,-19-rise,3,12);
    g.fillStyle=col;g.fillRect(-5,-16-rise,10,4);halo(g,0,-14-rise,15,col+'aa',col+'00');
   }
  }else if(a.role===1){
   g.translate(x,y);g.scale(1/scale,1/scale);
   g.fillStyle='#2c1411';g.fillRect(-31,-15,62,28);g.strokeStyle='#fe693b';g.lineWidth=1.5;g.strokeRect(-31,-15,62,28);
   g.fillStyle='#ffcb73';g.textAlign='center';g.font='bold 13px monospace';g.fillText('T−'+Math.max(0,a.duration-t).toFixed(1),0,4);
   g.fillStyle='#ff5839';g.fillRect(-30,10,60*(1-t/a.duration),3)
  }else{
   let v=a.role===0?t%1:t/a.duration;
   if(a.role===0){col='#91ffe1';skillRing(g,a,a.area,col,true)}
   g.globalAlpha=1-v;skillRing(g,a,a.area*Math.sqrt(v),col,true);
   if(a.role===2){
    g.strokeStyle='#dcffe2';g.lineWidth=1.8/scale;
    for(let p of bodies)if(p.jamUntil>elapsed&&visible(p)&&dist(p,a)<a.area+32){
     let q=projected(p);g.beginPath();g.moveTo(x,y);
     for(let j=1;j<=8;j++){let d=(j===8?0:Math.sin(79*j+Math.floor(t*17))*8);g.lineTo(x+(q.x-x)*j/8+d,y+(q.y-y)*j/8-d)}g.stroke()
    }
   }
   if(a.role===0){g.globalAlpha=1;g.fillStyle=col;g.fillRect(x-9,y-3,18,6);g.fillRect(x-3,y-9,6,18)}
  }
  g.restore()
 }
 if(mode==='skill'&&operative()){
  const p=operative(),o=officer();g.save();g.setLineDash([6/scale,5/scale]);skillRing(g,p,o.range,colors[0]);g.setLineDash([]);
  if(hover){
   let q=skillPoint(hover),issue=skillProblem(p,q),c=issue?'#ff674d':'#c2ff88';
   if(q){
    skillRing(g,q,o.area,c,true);g.translate(q.x,q.y);g.scale(1/scale,1/scale);
    let line=issue||(dist(q,p)>o.range+(q.r||0)?'Move into range':o.skill);
    g.font='bold 12px Arial';g.textAlign='center';let w=g.measureText(line).width+20;
    g.fillStyle='#1b1319ea';g.fillRect(-w/2,19,w,22);g.fillStyle=c;g.fillText(line,0,34)
   }
  }
  g.restore()
 }
}
function drawBadge(g,p,b){
 const hero=p.i===24,stun=p.jamUntil>elapsed,chill=p.slowUntil>elapsed;
 if(!hero&&!stun&&!chill)return;
 g.save();g.translate(0,-b-9);g.scale(1/scale,1/scale);
 g.textAlign='center';g.font='bold 11px Arial';
 if(stun||chill){
  g.fillStyle='#18141cff';g.fillRect(-18,-16,36,15);
  g.fillStyle=stun?'#b1ff7e':'#6dece6';g.fillText(stun?'EMP':'Slow',0,-5)
 }else{
  g.translate(0,-8);g.beginPath();for(let j=0;j<10;j++){let u=j*Math.PI/5,r=j%2?4:8;g.lineTo(Math.sin(u)*r,-Math.cos(u)*r)}
  g.closePath();g.lineWidth=2.6;g.strokeStyle='#21171f';g.stroke();g.fillStyle=p.team?colors[p.team]:'#ffdf84';g.fill();
  if(!p.team){
   let angle=1-remaining(0)/officer().cd;
   g.strokeStyle='#252022';g.lineWidth=3;g.beginPath();g.arc(0,0,10,0,2*Math.PI);g.stroke();
   g.strokeStyle=colors[0];g.lineWidth=1.5;g.beginPath();g.arc(0,0,10,-Math.PI/2,angle*Math.PI*2-Math.PI/2);g.stroke()
  }
 }
 g.restore()
}

// Animation uses simulation time only. Build queues, power and factory
// destruction all affect the visuals on the same tick as the simulation.
function worksState(p){
 let job=null,amount=0;
 if(!p.team){
  if(base(p))job=construction;
  else if(queue[0]&&factory(queue[0].i)===p.i)job=queue[0];
  if(job?.blocked)amount=1;else if(job&&job.left>0)amount=clamp(1-job.left/job.time,.001,1)
 }else{
  const s=sides[p.team];
  if(s.live&&s.fac===p&&s.bank>=180&&elapsed<s.train&&elapsed>s.train-4)amount=1-(s.train-elapsed)/4
 }
 return {amount,exit:clamp(1-(elapsed-(p.released??-5))/.92,0,1)}
}
function animateWorks(g,p,w,h,asset){
 const t=elapsed,house=skin(p.team),col=colors[p.team],phase=t+p.x*.03+p.y*.05;
 const {amount,exit}=worksState(p),lit=amount>0||exit>0;
 // All lamps, doors and moving parts follow the same frame transform.
 const box=asset.effectBox;
 g.save();g.translate(w*(box.x-.5),h*(box.y-.5));g.scale(w*box.w/200,h*box.h/200);
 const line=(x,y,u,v,c,size)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=size;g.stroke()};
 const glow=(x,y,r,c)=>halo(g,x,y,r,c,c.slice(0,7)+'00');
 function spark(x,y,clock){
  let s=.5+.5*Math.sin(clock*39);
  glow(x,y,15+10*s,'#ff9a28cb');glow(x,y,8+s*8,'#fff8c4');circle(g,x,y,2,'#fffde8');
  for(let i=0;i<13;i++){
   const u=(clock*2.7+i*.618)%1,k=4*Math.sin(i*17+Math.floor(clock*2.7+i*.618));
   const dx=7*k,dy=-20*Math.abs(Math.cos(i*12.73));
   g.globalAlpha=1-u;line(x+u*dx,y+u*(dy+36*u),x+u*dx+dx*.09,y+u*(dy+36*u)+u*7-2,i%2?'#ffb02c':'#ffedac',1.5)
  }g.globalAlpha=1
 }
 function steam(x,y,strength){
  for(let i=0;i<6;i++){
   const v=(phase*.44+i/6+x*.035)%1;
   g.save();g.globalAlpha*=strength*(1-v);
   glow(x+v*(19+3*Math.sin(phase+i)),y-v*29,4+10*v,'#503123b0');g.restore()
  }
 }
 // Replacements use their own frames unless they opt into a matching rig.
 if(!asset.style.src||asset.style.effect){
 facadeLights(g,p,house,phase,lit,glow,line);
 if(p.i===2&&lit){
  // Portals are normalized to the entire registered image.
  if(house!==3)for(const [x,y] of [[77,6],[90,2]])steam(x,y,.52);
  const [x,y,span,height,slope]=house===3?[52,92,31,55,-.42]:[66,128,25,39,.52];
  const k=amount?easeW(amount*4)*(.68+.29*easeW((amount-.72)*5)):easeW(exit*2);
  g.save();g.translate(x,y);g.transform(1,slope,0,1,0,0);
  g.beginPath();g.rect(0,0,span,height);g.clip();
  g.fillStyle='#211919';g.fillRect(0,0,span,height);
  glow(span*.49,height*.95,span,house===2?'#aeff6199':'#ffaf4cbf');
  line(0,height-1,span,height-1,'#ffda8d',3);
  for(let v=height*(1-k);v>0;v-=5){
   line(0,v-2.5,span,v-2.5,house===3?'#855439':'#5f5956',5);line(0,v,span,v,'#261b16',1.3)
  }
  line(0,height*(1-k),span,height*(1-k),'#dcbc83',2);
  g.restore();
  const clock=amount*11;
  const fx=x+span*(.52+.37*Math.sin(clock*3)),fy=y+(fx-x)*slope+height*.78;
  if(amount&&k>.38&&amount<.92&&Math.sin(clock*8.1)>-.62)spark(fx,fy,clock);
  // Shift the hook along the illustrated jib. The light follows the roof vents.
  const cave=house===3,lift=cave?22:26,travel=lift*(.44+.41*Math.cos(clock*.94)),drop=(10+7*Math.sin(clock*2))*k;
  g.save();g.translate((cave?147:179)-travel,(cave?91:116)-travel*.5);line(0,0,0,drop,'#39271a',1.4);
  line(-3,-1,3,1,'#261711',5);line(-3,-1,3,1,'#e5a541',2);
  line(-2,drop,0,drop+4,'#32251c',2);line(0,drop+4,3,drop+1,'#32251c',1.5);g.restore();
  if(!cave)for(const [X,Y] of [[63,68],[109,36],[99,88],[145,56]])glow(X,Y,14+5*Math.sin(t*9+X),['#b297ffb0','#ff8720b0','#91ff4cb0'][house])
  for(let edge of [0,1]){
   const xx=x+span*edge,yy=y+slope*span*edge-2;
   let light=exit?'#90ff92':'#ffb22e';glow(xx,yy,8+5*Math.sin(t*9),light);circle(g,xx,yy,2.1,'#ffefca')
  }
 }
 if(p.i===3){
  if(house<2){
   // Pulse only the painted bands. Each intake has a different depth.
   const tint=house?'#ff781c':'#809bff';
   g.save();g.globalCompositeOperation='screen';
   for(const [i,[x,y,dx,dy,step]] of [[7,57,29,13,13.4],[99,36,26,11,11.9],[90,100,30,14,13.2]].entries()){
    for(let j=0;j<4;j++){
     if(i===1&&j===3)continue;
     const a=.5+.5*Math.sin(phase*3+j*1.9+i*2.4);
     g.globalAlpha=.12+.58*a;line(x,y+step*j,x+dx,y+step*j+dy,tint,3.1);
     glow(x+dx/2,y+step*j+dy/2,8,tint+'aa')
    }
   }
   g.restore()
  }
  if(asset.style.effect==='intakes')drawTrap(g,phase);
  if(house===3){
   glow(15,160,6+Math.cos(phase*2),'#ffd6898a');glow(160,148,5,'#ffecb783')
  }

 }
 if(p.i===5&&(p.team||network)){
  const [x,y,r]=[[155,69,30],[86,33,34],[135,45,28],[131,34,36]][house];
  g.save();g.translate(x,y);g.rotate(-.57);g.scale(.78,1);
  g.rotate(phase*2);g.beginPath();g.moveTo(0,0);g.arc(0,0,r,0,.64);g.closePath();g.fillStyle=col+'44';g.fill();line(0,0,r,0,col,1.8);g.restore()
 }
 if(p.i===17&&lit){
  let [x,y]=[[58,152],[56,141],[56,147],[83,145]][house];
  glow(x,y,17+7*Math.cos(t*6),col+'ce');
  for(let k=0;k<3;k++)circle(g,x-7+k*7,y-14,2.2,exit||amount>(k+1)*.26?'#aff988':'#271f18')
 }
 if(p.i===1){
  for(const [x,y] of [[[33,24],[66,5]],[[44,20],[67,8]],[[126,6],[145,18]],[[100,5]]][house])steam(x,y,house===1?.63:.41)
 }
 if(p.i===1&&house===2){
  const load=p.claim&&p.claim.linedUp||t-p.unloaded<1.6;
  g.save();g.globalCompositeOperation='screen';
  glow(118,139,load?28:18,load?'#ffb538e0':'#ffa52aa4');
  for(let i=0;i<3;i++)circle(g,107,135+i*5,2.1,load?'#fff6c3':'#ffca58');
  g.restore()
 }
 if(p.i===1&&t-p.unloaded<1.6){
  let x=[151,47,117,90][house],y=[144,160,143,141][house];glow(x,y,27,'#ffb331b0');
  for(let j=0;j<6;j++){let k=((t-p.unloaded)*1.6+j/6)%1;circle(g,x+k*5,y+17-k*35,3*(1-k),'#ffe588')}
 }
 }
 if(base(p)&&amount)spark(65+48*Math.sin(amount*9),95+12*Math.cos(amount*13),amount*7);
 if(p.repair)spark(100+48*Math.sin(phase*3),111+38*Math.cos(phase*3),phase);
 if(p.i===23&&!p.team){
  const ratio=credits/capacity();
  for(let j=0;j<5;j++)circle(g,86+j*7,120,2.8,j<ratio*5?'#ffce55':'#4d311a')
 }
 if(p.hp<p.max*.55){
  for(let j=0;j<6;j++){let q=(phase*.7+j/6)%1;g.globalAlpha=(1-q)*.73;glow(95+25*q+4*Math.sin(phase*3+j),68-80*q,16+15*q,'#45291f')}
 }
 g.restore();
 if(amount&&!p.team&&!overview){
  g.fillStyle='#181312de';g.fillRect(-29,h*.47,58,6);g.fillStyle=col;g.fillRect(-27,h*.47+2,54*amount,2)
 }
}

// Project each light into a painted aperture, in the same normalized sprite
// coordinates as the doors. A narrow core and a broader falloff read at 25%.
const facadeSites={
  0:[[[71,102,0,16],[95,105,0,16],[119,103,0,16]],
     [[16,89,9,4],[169,89,10,-3],[78,58,15,6],[78,108,1,10]],
     [[59,71,21,3],[82,73,26,-4],[114,105,5,5],[145,113,5,5],[87,155,14,0]],
     [[68,45,1,4],[38,137,1,7],[77,134,1,7],[111,89,1,5]]],
  1:[[[41,95,0,23],[54,100,0,22],[66,103,0,22],[143,127,12,-6]],
     [[119,45,20,0],[39,127,18,10],[54,151,2,14]],
     [[90,42,6,7],[101,138,21,-12],[175,110,2,18]],
     [[68,81,2,8],[114,69,3,8]]],
  2:[[[32,94,17,7],[71,113,17,8],[142,131,14,-9]],[[32,93,17,7],[70,111,17,8],[142,130,14,-9]],[[32,93,17,7],[70,111,17,8],[142,130,14,-9]],[[103,103,0,6]]],
  17:[[[113,79,1,10],[122,76,1,10]],[[51,111,11,5]],[[54,139,1,15],[133,135,11,-6]],[[61,110,1,5]]]
};
const facadeCore=['#d9fdff','#ffe598','#e3ffb0','#ffe4a5'];
function facadeLights(g,p,house,time,working,glow,line){
 const id=base(p)?0:p.i;
 const sites=facadeSites[id]?.[house];
 if(!sites)return;
 const tint=house===1?'#ff711f':house===2?'#95ff54':house===3?'#ffc06a':'#bc92ff';
 const core=facadeCore[house];
 const live=p.team||previousPower||base(p);
 g.save();g.globalCompositeOperation='screen';
 for(let [j,[x,y,u,v]] of sites.entries()){
  const pulse=.5+.5*Math.cos(time*1.92-j*.63),r=Math.hypot(u,v);
  g.globalAlpha*=(live?(working?.80:.47)+.14*pulse:.08);
  glow(x+u*.5,y+v*.5,r*.54+6,tint+'cf');
  line(x,y,x+u,y+v,tint,Math.min(4,r*.33));
  line(x,y,x+u,y+v,core,Math.min(1.6,r*.185));
  g.globalAlpha=1
 }
 g.restore()
}

// Intake louvers in source coordinates. The rear two lower bands disappear
// behind the front housing. Keep the glow off the casing and the pipework.
const intakeBands=[
 [[46,306,139],[38,376,155],[34,446,163],[32,515,168]],
 [[545,184,145],[541,254,155],[537,325,84],[533,394,20]],
 [[523,517,147],[518,572,159],[511,625,173],[506,677,183],[501,726,191]]
];
function drawTrap(g,phase){
 g.save();g.scale(200/1114,200/990);g.globalCompositeOperation='screen';
 for(const [i,rows] of intakeBands.entries()){
  for(const [k,[x,y,len]] of rows.entries()){
   const a=.5+.5*Math.cos(phase*2.9+i*1.12-k*1.72);
   g.save();g.translate(x,y);g.transform(1,.431,0,1,0,0);
   g.globalAlpha*=.11+.64*a;
   g.fillStyle='#00e7ff';g.fillRect(0,-7,len,13);
   g.fillStyle='#d6ffff';g.fillRect(1,-3,len-2,3+4*a);
   halo(g,len*.5,0,Math.min(65,len*.46),'#05bbff9e','#05bbff00');g.restore()
  }
 }
 g.restore()
}

function drawUnit(p,ghost=false){
 if(!ghost&&(Math.abs(p.x-cam.x)>sw/(2*scale)+160||Math.abs(p.y-cam.y)>sh/(2*scale)+160))return;

 let g=ctx,im=sprites[skin(p.team)][p.i],s=p.size;
 const asset=p.speed?null:buildings[skin(p.team)][p.i],mill=asset?.style.effect==='sails';
 const turn=mill?windAngle(elapsed,p.x,p.y):0;
 if(asset){
  const work=asset.clip.used.length>1&&worksState(p);
  im=buildingPose(asset,ghost?null:elapsed,work&&(work.amount>0||work.exit>0),hd)
 }
 let k=s/Math.max(im.width,im.height),w=im.width*k,h=im.height*k,col=p.team?colors[p.team]:'#7ced70',sel=selected.includes(p),b=p.i===8?s*.57:p.speed?s*.52:s*.49;
 g.save();g.translate(hd?p.x:Math.round(p.x),hd?p.y:Math.round(p.y));
 if(!ghost&&sel&&foot(p)&&!overview){
  g.save();g.beginPath();g.ellipse(0,s*.32,s*.5,s*.24,0,0,Math.PI*2);g.lineWidth=2.65/Math.max(.8,scale);g.strokeStyle='#152028';g.stroke();g.lineWidth=1.4/Math.max(.8,scale);g.strokeStyle='#c6ff99';g.stroke();g.restore()
 }
 if(air(p)){g.save();g.translate(-p.x,-p.y);aircraft(g,p,false);g.restore();g.translate(0,-altitude(p));b=s*.54}
 else if(foot(p))drawPatrol(g,p);
 else if(p.i===8||chassis[p.i]!=null)showRig(g,p,s);
 else{
  if(!p.speed){
   if(sel&&!ghost){
    const {half,span}=p.pad;
    g.save();g.strokeStyle='#c1ff98';g.lineWidth=1.5/scale;
    g.strokeRect(-half,-half,span,span);g.restore()
   }
   const placement=asset.box;
   w=placement.w;h=placement.h;
   g.translate(placement.x,placement.y);b=h*.5;
   g.save();projectedShade(g,im,w,h);
   if(mill)drawWindcatcher(g,w,h,turn,true);
  }
  else g.save();
  if(!asset){g.shadowColor='#251609aa';g.shadowBlur=hd?2.6*scale*density:0;
   g.shadowOffsetX=2*scale*density;g.shadowOffsetY=2*scale*density}
  if(p.hit>0)g.filter='brightness(1.8)';
  g.drawImage(level(im,Math.max(w,h)*scale*density),-w/2,-h/2,w,h);
  if(mill){g.shadowColor='transparent';drawWindcatcher(g,w,h,turn)}
  g.restore()
 }
 if(asset&&!ghost)animateWorks(g,p,w,h,asset);
 if(!ghost){
 drawBadge(g,p,b);
 if(p.repair||p.upgraded){g.fillStyle='#201b1b';g.fillRect(12,-b-34,23,18);g.font='bold 16px Arial';g.fillStyle=p.repair?'#84ff91':'#ffd890';g.fillText(p.repair?'+':'II',18,-b-20)}

 if(base(p)&&scale>.4){g.font='bold 15px Arial';g.textAlign='center';let name=names[p.team].toUpperCase(),w=g.measureText(name).width+21;g.fillStyle='#1b1118e8';g.fillRect(-w/2,-b-39,w,23);g.fillStyle=colors[p.team];g.fillText(name,0,-b-22);g.textAlign='start'}
 if(sel&&p.speed&&!foot(p)&&!air(p)){
  g.save();g.rotate(p.angle);g.beginPath();g.moveTo(-5,-b-2);g.lineTo(0,-b-8);g.lineTo(5,-b-2);g.closePath();
  g.strokeStyle='#24202a';g.lineWidth=2.5;g.stroke();g.fillStyle='#d5ff98';g.fill();g.restore()
 }

  if(sel&&p.speed&&!foot(p)){g.lineWidth=4;g.strokeStyle='#111334';for(let j=0;j<2;j++){for(let a of [-1,1])for(let b1 of [-1,1]){g.beginPath();g.moveTo(a*b,b1*(b-12));g.lineTo(a*b,b1*b);g.lineTo(a*(b-12),b1*b);g.stroke()}g.lineWidth=2;g.strokeStyle='#c1ff98'}}
 if(foot(p)&&(p.hp<p.max||sel&&selected.length===1)){
  g.fillStyle='#180e17';g.fillRect(-9,-b-5,18,4);g.fillStyle=p.hp/p.max<.25?'#ff8339':col;g.fillRect(-8,-b-4,16*p.hp/p.max,2)
 }else if(!foot(p)&&(sel||p.hp<p.max||p.i===8||base(p))){
 let ww=p.speed?40:68,y=-b-13;g.fillStyle='#121921';g.fillRect(-ww/2-2,y-2,ww+4,9);g.fillStyle=p.hp/p.max<.25?'#ff8339':col;g.fillRect(-ww/2,y,ww*p.hp/p.max,5);g.fillStyle='#171639';for(let j=1;j<5;j++)g.fillRect(-ww/2+j*ww/5,y,1.3,5);
 if(p.i===8){g.fillStyle=colors[p.team];g.fillRect(-21,y+7,42*p.carry/LOAD,4)}
 }
 }g.restore()
}
function draw(){
 drawSurface();let g=ctx;g.clearRect(0,0,sw,sh);g.save();g.translate(sw/2-cam.x*scale,sh/2-cam.y*scale);g.scale(scale,scale);
 for(let o of ore){for(let i=0;i<3;i++){let t=elapsed*1.66+i*1.6+o.x,x=o.x+Math.sin(i*12+o.y)*o.r*.57,y=o.y+Math.cos(i*17)*o.r*.35,r=Math.max(0,Math.sin(t)*3.8);g.fillStyle='white';g.fillRect(x-r,y,2*r,1.8);g.fillRect(x,y-r,1.8,2*r)}}
 for(let p of selected.length>3?[selected.find(p=>p.dest||p.target)||selected[0]]:selected){let d=p.target||p.dest||(p.i===8&&p.order==="mine"?(p.returning?teamUnits(0,1).length?door(nearest(p,teamUnits(0,1))).stop:null:p.field):null);if(!d||overview||p.team||p.target&&!visible(p.target))continue;const pathEnd=d;d={...projected(d),y:projected(d).y-(air(p)&&!p.target?77:0)};g.save();g.globalAlpha=selected.length>1?.5:.88;g.lineWidth=1.45/scale;g.setLineDash([5/scale,7/scale]);g.strokeStyle=p.target?'#ffc39d':'#fff4c4';g.beginPath();g.moveTo(p.x,projected(p).y);if(p.path&&p.goal===pathEnd)for(let v of p.path)g.lineTo(v.x,v.y);g.lineTo(d.x,d.y);g.stroke();g.restore()}
 layTracks(g);for(let p of bodies)if(air(p)&&seenByUs(p))aircraft(g,p,true);
 for(let [x,y] of [[1540,2000],[3677,3776],[2455,3070],[3225,862],[4690,2562],[1128,2658],[4148,568],[3066,2580],[2356,4200]])g.drawImage(sprites[0][14],x,y,49,44);
 for(let c of caches)if(!c.taken){halo(g,c.x,c.y,29+Math.sin(elapsed*2)*4,'#ffe676bb','#fff10000');g.drawImage(sprites[0][13],c.x-17,c.y-13,34,26)}
  for(let f of fx)if(f.type==='fallen'&&visible(f)){g.save();g.translate(f.x,f.y);g.globalAlpha=Math.min(1,f.left*1.4);drawPatrol(g,f.p,25+Math.min(6,Math.floor((f.time-f.left)*17)),true);g.restore()}
 for(let p of bodies.filter(p=>!air(p)&&seenByUs(p)).sort((a,b)=>a.y+a.r-b.y-b.r))drawUnit(p);
 if(worm.active&&visible(worm))drawWorm(g,worm);
 drawSkills(g);
 for(let p of bodies)if(air(p)&&seenByUs(p))drawUnit(p);
 if(overview)for(let p of bodies)if(seenByUs(p)&&p.speed){const q=projected(p);circle(g,q.x,q.y-0.51*p.size,3.5/scale,'#20161d');circle(g,q.x,q.y-0.51*p.size,2.3/scale,colors[p.team])}
 for(let b of bullets){if(!visible(b))continue;g.strokeStyle=b.missile?'#fff1b2':'#ffd080';g.lineWidth=b.missile?3:1.6;g.beginPath();g.moveTo(b.x,b.y);let q=projected(b.t),k=13/(dist(b,q)||1);g.lineTo(b.x+(b.x-q.x)*k,b.y+(b.y-q.y)*k);g.stroke();if(hd)halo(g,b.x,b.y,15,'#ffdb41','#ff442200');circle(g,b.x,b.y,b.missile?4:2.8,'#ed5a22');circle(g,b.x,b.y,b.missile?2.5:1.6,'#fff6b8')}
 for(let f of fx){if(f.type==='fallen'||f.type!=='ring'&&!visible(f))continue;let a=f.left/f.time,x=f.x,y=f.y-(1-a)*(f.type==='flare'?0:f.type==='dust'?5:22);g.save();g.globalAlpha=a;if(f.type==='aid'){g.fillStyle='#96ffdc';g.fillRect(x-6,y-2,12,4);g.fillRect(x-2,y-6,4,12)}else if(f.type==='flare'){halo(g,x,y,f.r*a,'#fffadd','#ffa21c00');circle(g,x,y,f.r*.28*a,'#fff8c2')}else if(f.type==='income'){g.fillStyle='#18121e';g.fillRect(x-35,y-23,70,30);g.fillStyle='#e3b2ff';g.font='24px Basin,monospace';g.fillText('+'+f.r,x-26,y)}else if(f.type==='ring'){g.strokeStyle=f.color;g.lineWidth=4;g.beginPath();g.arc(x,f.y,8+(1-a)*31,0,7);g.stroke()}else if(hd&&f.type==='dust'){halo(g,x,y,f.r*(1.9-a),'#f3d9aaad','#ffe6bc00')}
 else if(hd&&f.type==='fire'){halo(g,x,y,f.r*1.6,'#fffebe','#ef510000');halo(g,x,y,f.r*a,'#ffffff','#ffa71b00');for(let i=0;i<8;i++){let D=f.r*(1-a)*1.8;circle(g,x+Math.cos(i*2.4)*D,y+Math.sin(i*2.4)*D,a*2,'#ffe473')}}
 else if(f.type==='fire'){g.globalAlpha=1;for(let j=0;j<8;j++){let v=j*Math.PI/4,D=f.r*(1-a)*1.6;g.fillStyle=a<.3?'#52213e':'#ff421c';g.fillRect(x+Math.cos(v)*D-4,y+Math.sin(v)*D-4,9,9)}circle(g,x,y,f.r*a,'#ffb100');circle(g,x,y,f.r*a*.6,'#ffffb3')}else circle(g,x,y,f.r*(1.3-a),f.color||'#ffdfacaa');g.restore()}
 flyover(g);paintFog(g);drawConfirmation(g);if(mode?.place&&hover){
  const i=mode.place,q=snapped(hover,i),b={...q,i,size:sizeFor(i),pad:foundation(i),team:0};
  g.save();g.globalAlpha=.72;basePad(b);drawUnit(b,true);g.restore();
  previewFoundation(g,b,canPlace(i,q))}
 g.restore();if(drag?.box){g.fillStyle='#b9ffef33';g.strokeStyle='white';g.fillRect(drag.x,drag.y,drag.dx,drag.dy);g.strokeRect(drag.x,drag.y,drag.dx,drag.dy)}
 let m=mc;m.save();m.scale(mini.width/W,mini.height/H);m.imageSmoothingEnabled=hd;m.drawImage(radarGround,0,0,W,H);m.fillStyle='#71ffca21';m.fillRect(0,elapsed*375%(H+100)-100,W,96);m.fillStyle='#52ffbe88';m.fillRect(0,elapsed*375%(H+100),W,9);for(let o of ore)circle(m,o.x,o.y,62,'#ffaf39');
 paintFog(m);for(let p of bodies){if(!seenByUs(p))continue;let w=p.pad?p.pad.span:foot(p)?38:56;m.fillStyle='#18252b';m.fillRect(p.x-w/2-4,p.y-w/2-4,w+8,w+8);m.fillStyle=colors[p.team];m.fillRect(p.x-w/2,p.y-w/2,w,w);if(base(p)){m.strokeStyle='#fffadf';m.lineWidth=8;m.strokeRect(p.x-w/2,p.y-w/2,w,w)}}
 for(let a of abilities)if(a.called&&(!a.team||visible(a)))circle(m,a.x,a.y,95,'#ffcf74');
 if(operative()){const u=operative();circle(m,u.x,u.y,95,'#241c16');circle(m,u.x,u.y,66,'#ffdf72')}
 if(worm.active&&visible(worm))circle(m,worm.x,worm.y,93,'#ffef82');
 if(!network){m.fillStyle='#171313ed';m.fillRect(0,0,W,H);m.fillStyle='#eadabb';m.textAlign='center';m.font='bold 134px Arial';m.fillText('RADAR OFFLINE',W/2,H/2)}
 m.strokeStyle='#ffffe4';m.lineWidth=hd?19:26;m.strokeRect(cam.x-sw/scale/2+4,cam.y-sh/scale/2+4,sw/scale-8,sh/scale-8);m.restore()
}
const world=(x,y)=>({x:cam.x+(x-sw/2)/scale,y:cam.y+(y-sh/2)/scale});
function order(q,right=false,shift=false,touch=false){
 if(mode==='skill'){
  if(right||!operative()){mode=null;msg('Ability cancelled');sync();return}
  queueSkill(operative(),skillPoint(q));return
 }
 let hit=pickUnit(q),field=ore.find(o=>(!options.fog||explored[cell(o.x,o.y)])&&dist(o,q)<o.r),s=selected.filter(p=>p.speed&&!p.team);
 if(mode?.place||mode in toolText){
  if(right){mode=null;msg(construction?.left===0?'Placement on hold · Click READY to resume':'Command cancelled');sync();return}
  if(!mode.place)return service(mode,nearest(q,structures.filter(p=>!p.team&&alive(p)&&touchesPad(q,p,6))));
  q=snapped(q);let i=mode.place;
  if(!construction||construction.i!==i||construction.left>0)return;
  if(!canPlace(i,q))return msg('Build on clear rock near your base');
  construction=null;let b=spawn(i,q.x,q.y);refreshPads();mode=null;select([b]);
  msg(labelFor(b)+' online');cue('build');sync();return
 }

 // Desktop left-click inspects or deselects. Touch keeps tap-to-order.
 if(!right&&!mode&&(!touch||!s.length||hit&&!hit.team)){
  if(!hit){if(!shift)select([])}
  else{
   select(shift&&!hit.team&&hit.speed?[...new Set([...s,hit])]:[hit]);
   if(!hit.team&&hit.speed)confirmOrder(1,'report')
  }
  sync();return
 }
 if(!s.length)return;
 let t=hit?.team&&mode!=='move'?hit:null;

 let cols=Math.ceil(Math.sqrt(s.length)),gap=s.every(foot)?29:57;
 if(gap===29)s.sort((a,b)=>a.y-b.y||a.x-b.x);
 s.forEach((p,i)=>{
 p.target=null;p.dest=null;
 if(p.i===8){p.depart=p.berth=p.waitAt=p.dockedAt=null;p.linedUp=false;
  if(hit?.i===1&&!hit.team&&p.carry){p.returning=true;p.order='mine';return}
 }
 if(p.i===8&&field){p.field=field;p.order='mine';return}
 if(t&&p.dmg){p.order='attack';p.target=t;return}
 if(t&&!p.dmg){p.order='mine';return}
 p.order=mode==='attack'?'march':'move';p.dest={x:clamp(q.x+(i%cols-(cols-1)/2)*gap,33,W-33),y:clamp(q.y+(air(p)?77:0)+(Math.floor(i/cols)-(Math.ceil(s.length/cols)-1)/2)*gap,33,H-33)}
 });let fire=t||mode==='attack';stamp(q,fire?'Attack':field&&s.some(u=>u.i===8)?'Harvest':'Move');mode=null;confirmOrder(fire?3:2,fire?'attack':'move');sync()
}
game.oncontextmenu=e=>e.preventDefault();
game.onpointerdown=e=>{if(!unlocked||finished||modal.open||book.open)return;begin();game.setPointerCapture(e.pointerId);drag={x:e.offsetX,y:e.offsetY,cx:cam.x,cy:cam.y,pan:e.button===1||e.button===2||e.pointerType==='touch'||e.altKey,right:e.button===2};hover=world(e.offsetX,e.offsetY)};
game.onpointerleave=()=>{if(!drag)hover=null};
game.onpointermove=e=>{hover=world(e.offsetX,e.offsetY);updateCursor();if(!drag)return;let d=drag;d.dx=e.offsetX-d.x;d.dy=e.offsetY-d.y;if(Math.hypot(d.dx,d.dy)>6)d.moved=true;if(d.moved){if(d.pan)center({x:d.cx-d.dx/scale,y:d.cy-d.dy/scale});else d.box=true}};
game.onpointerup=e=>{let d=drag;drag=null;if(!d)return;if(overview&&!d.moved&&!d.right&&!mode){const q=world(e.offsetX,e.offsetY);cam.z=Math.max(cam.z,options.zoom+1.35);center(q);return}if(d.box){let a=world(d.x,d.y),b=world(e.offsetX,e.offsetY);let picked=bodies.filter(p=>p.speed&&!p.team&&(p.x-a.x)*(p.x-b.x)<=0&&(projected(p).y-a.y)*(projected(p).y-b.y)<=0);if(picked.some(p=>p.dmg))picked=picked.filter(p=>p.dmg);if(picked.length){select(e.shiftKey?[...new Set([...selected.filter(p=>!p.team&&p.speed),...picked])]:picked);confirmOrder(1,'report')}else if(!e.shiftKey)select([]);sync()}else if(!d.moved)order(world(e.offsetX,e.offsetY),d.right,e.shiftKey,e.pointerType==='touch')};
game.onpointercancel=()=>drag=null;
game.onwheel=e=>{e.preventDefault();if(overview&&e.deltaY>=0)return;let before=world(e.offsetX,e.offsetY);zoom(e.deltaY<0?1.13:1/1.13);let after=world(e.offsetX,e.offsetY);center({x:cam.x+before.x-after.x,y:cam.y+before.y-after.y})};
mini.oncontextmenu=e=>e.preventDefault();
mini.onpointerdown=e=>{
 if(inMenu||!unlocked||finished)return;
 let q={x:e.offsetX/mini.clientWidth*W,y:e.offsetY/mini.clientHeight*H};
 if(e.button===2&&network){begin();order(q,true);return}
 mini.setPointerCapture(e.pointerId);center(q)
};mini.onpointermove=e=>{if(e.buttons===1)center({x:e.offsetX/mini.clientWidth*W,y:e.offsetY/mini.clientHeight*H})};
$('#overview').onclick=strategic;$('#plus').onclick=()=>zoom(1.25);$('#minus').onclick=()=>zoom(.8);$('#home').onclick=()=>look(0);
$('#speed').onclick=()=>{rate=rate===1?2:1;$('#speed').textContent=rate+'×'};
// Local sample support. No data leaves this browser. Recognized VOC clips also get default assignments.
const fxFiles={rifle:'fx/burst.wav',cannon:'fx/tank.wav',rocket:'fx/launch.wav',blast:'fx/destruct.wav',swarm:'fx/swarm.wav',button:'fx/switch.wav',engine:'fx/engine.wav',wind:'fx/wind.wav',
 wormWarn:'fx/wormsign_warning.wav',
 rumble:'fx/move_sandworm_rumble.wav',
 worm:'fx/action_sandworm_roar.wav',
 caller:'fx/wpn_thumper_seismic.wav',
 report0:'fx/ui_select_sunrift.wav',
 move0:'fx/order_move_sunrift.wav',
 attack0:'fx/order_attack_sunrift.wav',
 report1:'fx/ui_select_harkonnen.wav',
 move1:'fx/order_move_harkonnen.wav',
 attack1:'fx/order_attack_harkonnen.wav',
 report2:'fx/ui_select_ordos.wav',
 move2:'fx/order_move_ordos.wav',
 attack2:'fx/order_attack_ordos.wav',
 report3:'fx/ui_select_fremen.wav',
 move3:'fx/order_move_fremen.wav',
 attack3:'fx/order_attack_fremen.wav'};
const nativeNames={EXCANNON:'cannon',GUN:'rifle',GUNMULTI:'burst',EXMED:'blast',EXLARGE:'large',EXSMALL:'small',ROCKET:'rocket',WORMET3P:'worm',BUTTON:'button',EXSAND:'sand',MISLTINP:'missile'};
const fragments={AFFIRM:'attack',MOVEOUT:'move',REPORT1:'report',DEPLOY:'deploy',CONST:'build',ON:'online',OFF:'offline',WARNING:'warning',WIN:'win',LOSE:'lose',DESTROY:'lost',WORMY:'wormWarn',REPAIR:'repair'};
let samples={},original={},lastCue={},soundLoading=false;
sound=true;
let mixBus,room,windLoop,motorLoop,activeAudio=0;
function armAudio(){
 if(!sound||!window.AudioContext)return;
 if(!ac){
  ac=new AudioContext();mixBus=ac.createGain();mixBus.gain.value=.84;
  let limit=ac.createDynamicsCompressor();limit.threshold.value=-17;limit.ratio.value=5;limit.knee.value=16;limit.attack.value=.004;limit.release.value=.23;
  mixBus.connect(limit);limit.connect(ac.destination);
  room=ac.createDelay();room.delayTime.value=.146;
  let roll=ac.createBiquadFilter(),wet=ac.createGain();roll.frequency.value=1270;wet.gain.value=.11;room.connect(roll);roll.connect(wet);wet.connect(mixBus);
  for(let [k,url] of Object.entries(fxFiles))fetch(url).then(x=>x.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(buffer=>{
   samples[k]=buffer;
   if(k==='wind')windLoop=bed(buffer,1050);
   if(k==='engine')motorLoop=bed(buffer,2350);
   if(k==='button'&&started&&sound&&elapsed<2)cue('button',null,.24)
  }).catch(()=>console.warn('Unable to decode '+k))
 }
 if(ac.state==='suspended')ac.resume().catch(()=>{})
}
function bed(buffer,hz){
 const n=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter(),pan=ac.createStereoPanner();
 n.buffer=buffer;n.loop=true;g.gain.value=0;f.frequency.value=hz;f.Q.value=.24;n.connect(f);f.connect(g);g.connect(pan);pan.connect(mixBus);n.start();
 return {n,g,pan,f}
}
let nextMix=0;
function ambience(){
 if(!sound||!ac||ac.currentTime<nextMix)return;
 let now=ac.currentTime;nextMix=now+.12;
 let live=!inMenu&&started&&!modal.open&&!book.open&&!finished&&!document.hidden;
 if(windLoop)windLoop.g.gain.setTargetAtTime(live?.065:0,now,.4);
 if(!motorLoop)return;
 let volume=0,pan=0,rpm=.68;
 if(live)for(let p of bodies){
  if(!seenByUs(p)||!p.speed||foot(p))continue;
  let run=elapsed-p.walk<.2,dx=(p.x-cam.x)*scale/sw,dy=(p.y-cam.y)*scale/sh;
  let k=clamp(1-Math.hypot(dx,dy)*1.55,0,1)*(p.i===8?run?.25:.095:run?.117:0)*clamp(scale,.32,1);
  if(k>volume){volume=k;pan=dx*1.45;rpm=(run?1:.69)*(p.i===8?.83:p.i===7?1.42:air(p)?1.83:1)}
 }
 motorLoop.n.playbackRate.setTargetAtTime(rpm,now,.28);motorLoop.pan.pan.setTargetAtTime(clamp(pan,-1,1),now,.18);motorLoop.g.gain.setTargetAtTime(volume,now,.16)
}
const defaultCues={thump:['blast',.7],offline:['button',.54],button:['button',1],report:['button',1.15],attack:['button',.74],move:['button',.94],deploy:['button',1.3],build:['button',.75],repair:['button',.68],income:['button',1.56],warning:['swarm',1.48],impact:['blast',1.8],lost:['blast',.75],small:['blast',1.64],large:['blast',.77],missile:['rocket',.81],burst:['rifle',1.18],sand:['swarm',1.53]};
function cue(key,p,volume=.36){
 if(!sound||!ac||!mixBus||p&&!visible(p))return false;
 const [id,rate]=defaultCues[key]||[key,1],own=original[key],buf=own||samples[id];if(!buf)return false;
 let now=ac.currentTime,dx=0,dy=0;
 if(now-(lastCue[key]??-10)<(p?key==='impact'?.17:.085:.115)||activeAudio>25)return true;
 if(p){
  dx=(p.x-cam.x)*scale/sw;dy=(p.y-cam.y)*scale/sh;
  const d=Math.hypot(dx,dy);if(d>1.35)return true;
  volume*=clamp(1.25-d*1.42,.065,1)*clamp(scale+.25,.39,1)
 }
 lastCue[key]=now;
 let n=ac.createBufferSource(),g=ac.createGain(),pan=ac.createStereoPanner();
 n.buffer=buf;n.playbackRate.value=(own?1:rate)*(p?.92+Math.random()*.15:1);
 const v=volume*(own?1:id==='button'?.63:key==='warning'?.38:1);
 g.gain.value=v;n.connect(g);pan.pan.value=clamp(dx*1.68,-.86,.86);g.connect(pan);
 if(p&&Math.max(Math.abs(dx),Math.abs(dy))>.47){let filter=ac.createBiquadFilter();filter.frequency.value=1550;pan.connect(filter);filter.connect(mixBus)}else pan.connect(mixBus);
 if(p&&id!=='button')pan.connect(room);
 if(!own&&(key==='impact'||key==='warning'||key==='thump')){
  const len=key==='thump'?.26:key==='impact'?.14:.96;g.gain.setValueAtTime(v,now);g.gain.exponentialRampToValueAtTime(.0001,now+len);
  n.start(now,key==='impact'?.02:.12);n.stop(now+len)
 }else n.start();
 activeAudio++;n.onended=()=>activeAudio--;
 return true
}
function toggleSound(){sound=!sound;if(sound){armAudio();ac?.resume();if(!cue('button'))beep()}else{quietRadio();ac?.suspend()}soundButton();musicState();paintSound()}
function soundButton(){$('#sound').innerHTML=icon(sound?'audio':'mute');$('#sound').setAttribute('aria-pressed',String(sound));$('#sound').title=sound?'Mute (M)':'Enable sound (M)'}
soundButton();$('#sound').onclick=toggleSound;
window.addEventListener('pointerdown',armAudio,{capture:true});
function vocBytes(a){
 if(a.length<28||String.fromCharCode(...a.subarray(0,19))!=='Creative Voice File')return;
 let v=new DataView(a.buffer,a.byteOffset,a.byteLength),pos=v.getUint16(20,true),rate=0,slices=[],total=0;
 for(let i=0;i<512&&pos+4<=a.length;i++){
  let id=a[pos],len=v.getUint32(pos,true)>>>8;pos+=4;
  if(!id)break;if(pos+len>a.length)return;
  let first=pos;pos+=len;
  if(id===1&&len>=2){if(a[first+1]!==0)return;rate=Math.round(1e6/(256-a[first]));first+=2}
  else if(id===9&&len>=12){if(a[first+4]!==8||a[first+5]!==1||v.getUint16(first+6,true)!==0)return;rate=v.getUint32(first,true);first+=12}
  else if(id!==2||!rate)continue;
  total+=pos-first;slices.push(a.subarray(first,pos))
 }
 if(rate<4000||rate>48000||!total||total>rate*12)return;
 let b=ac.createBuffer(1,total,rate),ch=b.getChannelData(0),k=0;
 for(let part of slices)for(let x of part)ch[k++]=(x-128)/128;
 return b
}
function importClips(name,bytes){
 let count=0;
 function clip(filename,raw){
  let tag=filename.toUpperCase().replace(/\.VOC$/,''),key=nativeNames[tag]||fragments[tag.slice(1)];
  if(localFX.length>=384||!filename.toUpperCase().endsWith('.VOC'))return;
  let b=vocBytes(raw);if(b){if(key)original[key]=b;localFX.push({name:filename,buffer:b});count++}
 }
 if(/\.voc$/i.test(name))clip(name,bytes);
 else if(/\.pak$/i.test(name)){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  let j=0;
  for(let i=0;i<4096&&j+4<bytes.length;i++){
   let start=v.getUint32(j,true);j+=4;if(!start||start>=bytes.length)break;
   let z=bytes.indexOf(0,j);if(z<=j||z-j>128||z+5>start)break;
   let filename=String.fromCharCode(...bytes.subarray(j,z));j=z+1;
   let end=v.getUint32(j,true)||bytes.length;
   if(end>start&&end<=bytes.length)clip(filename,bytes.subarray(start,end))
  }
 }
 return count
}
// Only local, user-selected files enter this sample library.
const localFX=[],rolesFX={rifle:'Infantry rifle',cannon:'Tank cannon',rocket:'Rocket',impact:'Hit',blast:'Explosion',worm:'Sandworm',button:'Button',warning:'Alert',build:'Construction',deploy:'Deployment',report:'Select',move:'Move',attack:'Attack',repair:'Repair'};
// Decode user-selected Westwood type 99 ADPCM to a local PCM stream.
// Predictor state persists across blocks. Nothing is sent to a server.
function audToWav(bytes){
 const src=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<21||bytes[11]!==99||bytes[10]>3)throw Error('Unsupported AUD codec');
 const sr=src.getUint16(0,true),channels=1+(bytes[10]&1),dataSize=src.getUint32(6,true);
 if(sr<8000||sr>48000||dataSize>96*1024*1024||dataSize>bytes.length*4||dataSize===0)throw Error('Invalid AUD header');
 const wav=new Uint8Array(44+dataSize),out=new DataView(wav.buffer);
 function textAt(i,s){for(let c of s)wav[i++]=c.charCodeAt(0)}
 textAt(0,'RIFF');out.setUint32(4,36+dataSize,true);textAt(8,'WAVEfmt ');
 out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,channels,true);out.setUint32(24,sr,true);out.setUint32(28,sr*channels*2,true);out.setUint16(32,channels*2,true);out.setUint16(34,16,true);textAt(36,'data');out.setUint32(40,dataSize,true);
 const steps=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767],inc=[-1,-1,-1,-1,2,4,6,8],ix=[0,0],pred=[0,0];
 let pos=12,k=44;
 while(pos+8<=src.byteLength&&k<wav.length){
  let len=src.getUint16(pos,true);
  if(src.getUint32(pos+4,true)!==0xdeaf||!len||len%channels||pos+8+len>bytes.length)throw Error('Invalid AUD block');
  pos+=8;
  const end=pos+len;
  for(;pos<end;pos+=channels)for(let shift=0;shift<=4;shift+=4)for(let c=0;c<channels;c++){
   const a=bytes[pos+c]>>shift&15,step=steps[ix[c]],delta=(step>>3)+(a&1?step>>2:0)+(a&2?step>>1:0)+(a&4?step:0);
   pred[c]=clamp(pred[c]+(a&8?-delta:delta),-32768,32767);ix[c]=clamp(ix[c]+inc[a&7],0,88);
   if(k+2<=wav.length){out.setInt16(k,pred[c],true);k+=2}
  }
 }
 if(k!==wav.length)throw Error('Incomplete AUD');
 return wav
}
async function localTrack(f){
 if(!/\.aud$/i.test(f.name))return f;
 if(f.size>30*1024*1024)throw Error('File too large');
 return new Blob([audToWav(new Uint8Array(await f.arrayBuffer()))],{type:'audio/wav'})
}

function wavEntries(raw,name){
 if(/\.aud$/i.test(name))return [{name,bytes:audToWav(raw)}];
 let entries=[],expected=[],data=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),u=i=>data.getUint32(i,true);
 if(!/\.rs$/i.test(name))return [{name,bytes:raw}];
 if(raw.length<44)return [];
 // Bank revisions use different index padding. Keep RIFF lengths authoritative.
 const stop=Math.min(raw.length-28,65536,u(0)+4);
 for(let i=4;i<stop;i++){
  if(raw[i]<32||raw[i]>126)continue;
  let n=0;while(n<=13&&raw[i+n]>=32&&raw[i+n]<=126)n++;
  if(n>=2&&n<=13&&raw[i+n]===0){
   let key=String.fromCharCode(...raw.subarray(i,i+n)).trim();
   if(/^[a-z0-9_!.-]+$/i.test(key))expected.push(key)
  }
  i+=n
 }
 for(let j=0;j+44<=raw.length&&entries.length<384;j++){
  if(raw[j]!==82||u(j)!==0x46464952||u(j+8)!==0x45564157)continue;
  let end=j+u(j+4)+8;if(end>raw.length||end<j+44||end-j>4194304)continue;
  let k=entries.length;entries.push({name:expected[k]||'Sound '+(k+1),bytes:raw.subarray(j,end)});j=end-1
 }
 return entries
}
function showSamples(){
 let box=$('#sampleRack');if(!box)return;
 box.hidden=!localFX.length;
 const options=$('#sampleChoice');options.replaceChildren();
 localFX.forEach((fx,i)=>options.add(new Option((i+1)+' · '+fx.name,i)));
 for(let [key,name] of Object.entries(rolesFX))if(!$('#sampleRole').querySelector('[value="'+key+'"]'))$('#sampleRole').add(new Option(name,key));
 $('#listenClip').onclick=()=>{armAudio();if(!sound)toggleSound();let s=ac.createBufferSource();s.buffer=localFX[+options.value].buffer;s.connect(mixBus);s.start()};
 $('#useClip').onclick=()=>{const key=$('#sampleRole').value,fx=localFX[+options.value];original[key]=fx.buffer;$('#audioStatus').textContent=fx.name+' → '+rolesFX[key]};
 $('#clearClips').onclick=()=>{original={};localFX.length=0;showSamples();$('#audioStatus').textContent='Sunrift sounds restored'}
}
$('#sounds').onchange=async e=>{
 if(!sound)toggleSound();armAudio();let count=0,imported=0;
 if(!ac)return;
 for(let file of e.target.files)if(file.size<=64*1024*1024)try{
  const raw=new Uint8Array(await file.arrayBuffer());
  if(/\.(pak|voc)$/i.test(file.name)){imported+=importClips(file.name,raw);continue}
  for(let item of wavEntries(raw,file.name)){
   if(localFX.length>=384)break;
   try{
    const b=await ac.decodeAudioData(item.bytes.slice().buffer);if(!b.duration||b.duration>24)continue;
    localFX.push({name:item.name,buffer:b});imported++;
    let key=item.name.replace(/\..*$/,'').toLowerCase(),matched=Object.keys(rolesFX).find(k=>key===k)||(/expl|boom|destr/.test(key)?'blast':/rocke|missil|bazoo/.test(key)?'rocket':/cann|tank|artil/.test(key)?'cannon':/rifle|gun|mach/.test(key)?'rifle':/worm/.test(key)?'worm':/click|button/.test(key)?'button':null);
    if(matched){original[matched]=b;count++}
   }catch{}
  }
 }catch{}
 e.target.value='';showSamples();
 let text=imported?imported+' clips loaded · '+Object.keys(original).length+' active effects. Preview and assign below.':count?Object.keys(original).length+' effects active for this session':'No supported clips found in the selected files.';
 if($('#audioStatus'))$('#audioStatus').textContent=text;else msg(text)
};
function openDialog(title,body){if(modal.open)return;modal.querySelector('h2').textContent=title;modal.querySelector('section').innerHTML='<p>'+body+'</p>';$('#mainMenu').hidden=$('#restart').hidden=inMenu;$('#resume').style.display=finished&&!inMenu?'none':'flex';$('#resume').textContent=started&&!inMenu?'Resume':'Back';modal.showModal();musicState()}
$('#start').onclick=begin;
document.addEventListener('visibilitychange',()=>{if(!inMenu&&document.hidden&&started&&!finished&&!modal.open&&!book.open)$('#pause').click()});
$('#pause').onclick=()=>openDialog('Game paused',MAPS[options.map].name+' · '+names[0]+' · '+(options.fog?'Fog of war':'Clear visibility')+' · '+(options.worms?'Worms active':'Worms off'));
$('#resume').onclick=()=>modal.close();$('#restart').onclick=()=>{modal.close();setup();begin()};
modal.oncancel=e=>{if(finished&&!inMenu)e.preventDefault()};
$('#help').onclick=()=>{
 openDialog('Controls & audio',(inMenu?'Defend your headquarters and defeat three AI rivals.':'<b>'+MAPS[options.map].name+'</b> · Defend your '+names[0]+' base and destroy all three rivals.')+' B toggles the widest allowed view. Click a location to zoom in. Max zoom out limits both map dimensions. Right-click the radar to send selected units.</p><p><b>Orders</b> · Left-click a unit or drag to select. Left-click empty ground to deselect. Right-click to move, attack or harvest. On touchscreens tap to give orders. Use Attack then click sand to fight along the route. <b>A</b> selects your army. <b>1–4</b> select tanks, scouts, harvesters and infantry. Tap twice to center. Shift + number saves a group.</p><p><b>'+officer().name+' · '+officer().skill+'</b> · Press C to select your commando and Q to aim, then click to deploy. '+officer().hint+' The starred unit in Infantry selects your commando or trains a replacement for 900 credits.</p><p><b>Production</b> · Choose Buildings, Defense, Infantry or Vehicles. Select a factory or barracks to open its catalog.  Buildings and units train independently. Click a ready building to place on rock. Right-click a production icon for a refund. Repair costs 1 credit per 2 HP. Selling returns up to 50% based on health. Upgrade costs 200 credits for extra armor, plus damage, output, storage or production speed where applicable.</p><p><b>Spice</b> · Harvesters work automatically. Orange fields yield 350 credits per load. Ridges block ground units and dunes slow vehicles. Pick up crates for 300. Build on rock and leave warning rings before the worm strikes. Extra silos raise storage. Click the queue to refund the last order.</p><p><b>View</b> · Scroll to zoom, drag the map with Alt or touch to pan. H returns home. F compares faction artwork, G switches graphics, V hides panels, M toggles sound, Space pauses.</p><p><label>Effects &amp; radio <input type="range" min="0" max="100" id="volume"></label></p><p><label>Radio <input id="radioVol" type="range"></label><label>Music <input id="musicVol" type="range"></label></p><p id="track"></p><select hidden id="trackList" aria-label="Current track"></select><div id="picks"><button id="pickTrack">Optional music files</button><button id="restoreTrack">Use game soundtrack</button></div><p><b>Local sound effects</b> · Choose a Dune 2000 SOUND.RS file, WAV or type 99 AUD clips, or PAK / VOC sounds. Files stay in this tab.</p><button id="loadSounds">Load sound effects</button><div id="sampleRack" hidden><select id="sampleChoice" aria-label="Sound clip"></select><button id="listenClip">Preview</button><select id="sampleRole" aria-label="Assign cue"></select><button id="useClip">Assign</button><button id="clearClips">Reset sounds</button></div><p id="audioStatus">'+(Object.keys(original).length?Object.keys(original).length+' local effects active':'Original Sunrift effects active'));
 setupMix();showSamples();$('#volume').value=Math.round((mixBus?.gain.value??.84)*100);
 $('#volume').oninput=e=>{armAudio();if(mixBus)mixBus.gain.setTargetAtTime(+e.target.value/100,ac.currentTime,.04)};
 $('#loadSounds').onclick=()=>$('#sounds').click()
};

$('#view').onclick=()=>{document.body.classList.toggle('clean');resize();draw()};
$('#quality').onclick=()=>{if(!unlocked)return;displayMode(!hd);msg(hd?'High definition':'Classic graphics',1300)};
// Compare one role across all houses without leaving the match.
const book=$('#book');
const roleNames=['Command','Refinery','Factory','Reactor','Gun turret','Radar','Missile tower','Barracks','Spice silo','Siege tank','Scout','Harvester','Infantry','Launcher','Heavy tank','Strike jet'];
const extraRoles=['Rifleman','Rocketeer','Engineer','Specialist','Trike','Rocket buggy','Scout','Builder','Siege tank','Launcher','Heavy tank','Support','Harvester','Carryall','Gunship','Sandworm'];
const fieldOrder=[0,1,2,3,4,5,6,7,9,10,11,12,13,14,15,8];
const designs=['Ivory & violet','Iron & scarlet','Chrome & lime','Sandstone & turquoise'];
const variants=['Heavy gunner','Ambusher','Patrol buggy','Sand skimmer','Radar tank','Harpoon tank'];
let section=0,pageIndex=0;
const buildingRows=roster.flatMap((id,n)=>BUILDING_SPECS[id]?[n]:[]);
const pageOrder=()=>section===4?buildingRows:section>=2?[0]:section===1?extraRoles.map((_,i)=>i):fieldOrder;
function fillArt(c,img){
 let scale=Math.min(c.width/img.width,c.height/img.height)*.96,g=c.getContext('2d');
 g.imageSmoothingQuality='high';g.clearRect(0,0,c.width,c.height);
 g.drawImage(img,(c.width-scale*img.width)/2,(c.height-scale*img.height)/2,img.width*scale,img.height*scale);

}
function roleLabel(n){return section===4&&roster[n]===3?'Power':section===3?'Commandos':section===2?'Sandworms':(section===1?extraRoles:roleNames)[n]}
function plate(t,n){
 if(section===3)return [hdSprites[t][24],officers[t].name+' · '+(t===3&&!options.worms?quietDesert:officers[t]).skill];
 if(section===2)return [hdSprites[t][21],t===3?'Worm rider':'Wild sandworm'];
 if(section===1){
  let k=[3,6,11].indexOf(n);
  return [reserveArt(t,n),k>=0?variants[k*2+(t===3?1:0)]:n===15&&t===3?'Worm rider':extraRoles[n]]
 }
 let id=spriteId(t,roster[n]);
 return [hdSprites[t][id],aliases[t][id]||stats[id][0]]
}
// This is a scale comparison. All four cards use exactly the same world
// transform, including when switching between a silo and an HQ.
function foundationCard(c,house,i,art){
 const g=c.getContext('2d'),pad=foundationFor(i,house),zoom=Math.min(c.width/222,c.height/186);
 const im=art,{x,y,w,h}=buildings[house][i].box;
 g.clearRect(0,0,c.width,c.height);g.save();
 g.translate(c.width/2,c.height/2);g.scale(zoom,zoom);
 g.imageSmoothingQuality='high';
 // Extend the slab seams across the comparison grid.
 g.strokeStyle='#e8cc9636';g.lineWidth=.55;g.beginPath();
 const phase=pad.n%2?TILE/2:0;
 if(pad.concrete)for(let j=-3;j<=3;j++){
  const u=phase+j*TILE;
  g.moveTo(u,-84);g.lineTo(u,84);g.moveTo(-100,u);g.lineTo(100,u)
 }
 g.stroke();
 paintFoundation(g,pad,house,zoom);
 g.save();g.translate(x,y);
 projectedShade(g,im,w,h);
 g.drawImage(im,-w/2,-h/2,w,h);g.shadowColor='transparent';
 g.restore();
 g.strokeStyle=houseColors[house];g.lineWidth=1.25;
 for(const a of [-1,1])for(const b of [-1,1]){
  const d=pad.half+2;g.beginPath();g.moveTo(a*d,b*(d-8));g.lineTo(a*d,b*d);g.lineTo(a*(d-8),b*d);g.stroke()
 }
 g.restore()
}
function compare(n){
 pageIndex=n;$('#role').textContent=roleLabel(n);
 if(section===4){
  const {n:side,span}=foundationFor(roster[n],0);
  $('#role').textContent+=' · '+side+'×'+side;
  $('#guideNote').textContent=span+' × '+span+' world units · '+side*side+(side===1?' slab':' slabs')+' for the Houses · Fremen build directly on rock.'
 }
 $('#examples').querySelectorAll('figure').forEach(figure=>{
  const [art,label]=plate(+figure.dataset.team,n);
  const c=figure.querySelector('canvas'),house=+figure.dataset.team;
  if(section===4)foundationCard(c,house,spriteId(house,roster[n]),art);
  else fillArt(c,art);
  figure.querySelector('strong').textContent=label
 });
 $('#catalog').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.row)===n)))
}
function showSection(k,n=0){
 section=k;
 $('#demoBox').hidden=k!==2;if(k===2)resetReel();
 const tiles=$('#examples'),list=$('#catalog');
 tiles.replaceChildren();list.replaceChildren();
 tiles.classList.toggle('pair',k===1);tiles.classList.toggle('wildlife',k===2);
 $('#chapters').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
 $('#prevArt').disabled=$('#nextArt').disabled=k===2||k===3;
 $('#edition').textContent=['Skirmish / Field guide','Concepts & variants','Desert wildlife','Special forces','Foundations / Same scale'][k];
 for(const t of (k===1?[0,3]:[0,1,2,3])){
  const f=document.createElement('figure');f.dataset.team=t;f.style.setProperty('--mark',houseColors[t]);
  f.innerHTML='<figcaption><span>'+houseNames[t]+'</span><small>'+designs[t]+'</small></figcaption><canvas width="520" height="420" aria-label="'+houseNames[t]+' artwork"></canvas><strong></strong>';
  tiles.append(f)
 }
 list.classList.toggle('buildingRows',k===4);
 if(k<2||k===4)for(const i of pageOrder()){
  let btn=document.createElement('button');btn.dataset.row=i;btn.innerHTML='<canvas width="132" height="86"></canvas><span>'+roleLabel(i)+'</span>';
  fillArt(btn.querySelector('canvas'),plate(0,i)[0]);btn.onclick=()=>compare(i);list.append(btn)
 }
 $('#guideNote').textContent=['','Alternate designs and specialist concepts. Production options stay the same.','Wild sandworms hunt on open sand. Move onto rock to escape. The Fremen rider is shown in the guide only.','One commando per faction. Press C to select yours and Q to aim. A replacement costs 900 credits.',''][k];
 compare(n);book.scrollTop=0
}
$('#chapters').querySelectorAll('button').forEach((b,k)=>b.onclick=()=>showSection(k));
function showBook(){
 if(!artReady||modal.open||(!inMenu&&(!unlocked||finished))||book.open)return;
 if(!$('#examples').childNodes.length)showSection(0);
 book.showModal();musicState();book.scrollTop=0;
 if(inMenu)requestAnimationFrame(function preview(now){if(!inMenu||!book.open)return;if(section===2&&(reelPlaying||!reelLast))drawReel(now);requestAnimationFrame(preview)})
}
$('#guide').onclick=showBook;$('#closeBook').onclick=()=>book.close();
function cycleArt(step){const a=pageOrder();compare(a[(a.indexOf(pageIndex)+step+a.length)%a.length])}
$('#prevArt').onclick=()=>cycleArt(-1);$('#nextArt').onclick=()=>cycleArt(1);
book.onkeydown=e=>{if((section<2||section===4)&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();cycleArt(e.key==='ArrowRight'?1:-1)}if(e.key.toLowerCase()==='f')book.close();e.stopPropagation()};

window.onkeydown=e=>{if(inMenu||!unlocked||e.repeat||book.open)return;let k=e.key.toLowerCase();if(k===' '){e.preventDefault();if(!finished)modal.open?modal.close():$('#pause').click();return}if(modal.open)return;
 if(k==='c')recallHero();if(k==='q')aimSkill();
 if(k==='r')armTool('repair');if(k==='u')armTool('upgrade');if(k==='b')strategic();if(k==='f')showBook();if(k==='m')toggleSound();if(k==='enter'&&!started&&document.activeElement.tagName!=='BUTTON')begin();if(k==='g')$('#quality').click();if(k==='v')$('#view').click();if(k==='escape'){if(document.body.classList.contains('clean'))$('#view').click();mode=null;msg('Order cancelled')}if(k==='a')selectArmy();if(k==='h')$('#home').click();if(k==='?')$('#help').click();let n=+e.code.slice(5);if(e.code.startsWith('Digit')&&n){if(e.shiftKey){groups[n]=selected.slice();msg('Group '+n+' saved')}else if(groups[n]){
  select(groups[n]);
  if(selected.length&&n===lastGroup&&performance.now()-groupTime<480){
   const c=selected.reduce((a,p)=>({x:a.x+p.x/selected.length,y:a.y+p.y/selected.length}),{x:0,y:0});
   center(c)
  }
  lastGroup=n;groupTime=performance.now()
 }}
 if(k.startsWith('arrow')){e.preventDefault();cam.x+=({arrowleft:-90,arrowright:90}[k]||0);cam.y+=({arrowup:-90,arrowdown:90}[k]||0);camera()}};
let last=0,uiTime=0,lastGroup=0,groupTime=-1000;
function frame(now){ambience();if(book.open&&section===2&&!inMenu&&!document.hidden&&(reelPlaying||!reelLast))drawReel(now);if(inMenu){last=now;requestAnimationFrame(frame);return}if(dpr!==(window.devicePixelRatio||1))resize();let dt=Math.min(.06,(now-last)/1000);last=now;if(!modal.open&&!book.open&&!finished&&!document.hidden){if(started)for(let j=0;j<rate&&!finished;j++)tick(dt);if(now-uiTime>140){sync();uiTime=now}draw()}if(now>noticeUntil)$('#notice').style.opacity=0;requestAnimationFrame(frame)}
// Each faction has a single, independently cut bank of radio calls.
const banks=['fx/voice-0.wav','fx/voice-1.wav','fx/voice-2.wav','fx/voice-3.wav'];
const phrases=[[[0,1.4338333333333333],[1.613,1.3638333333333332],[3.156,1.3038333333333334],[4.639,1.1738333333333333],[5.992,1.3938333333333333],[7.565,1.1018333333333334],[8.846,1.0438333333333334],[10.069,1.4038333333333333],[11.652,1.1738333333333333],[13.005,1.3538333333333334],[14.538,1.2338333333333333],[15.951,1.5638333333333334],[17.694,1.2838333333333334],[19.157,1.4538333333333333],[20.79,1.3138333333333334]],[[0,1.7338333333333333],[1.913,1.7358333333333333],[3.828,1.7658333333333334],[5.773,1.6658333333333333],[7.618,1.7158333333333333],[9.513,1.7638333333333334],[11.456,1.8458333333333334],[13.481,1.6838333333333333],[15.344,1.6758333333333333],[17.199,1.7358333333333333],[19.114,1.5538333333333334],[20.847,1.6438333333333333],[22.67,1.6358333333333333],[24.485,1.6858333333333333],[26.35,1.4338333333333333]],[[0,1.2438333333333333],[1.423,1.2438333333333333],[2.846,1.2838333333333334],[4.309,1.0438333333333334],[5.532,1.3038333333333334],[7.015,1.4218333333333333],[8.616,1.2538333333333334],[10.049,0.7758333333333334],[11.004,1.4538333333333333],[12.637,1.3138333333333334],[14.13,1.2138333333333333],[15.523,1.4638333333333333],[17.166,1.2538333333333334],[18.599,1.3838333333333332],[20.162,1.2738333333333334]],[[0,1.2058333333333333],[1.385,0.9558333333333333],[2.52,1.1258333333333332],[3.825,1.1558333333333333],[5.16,0.9958333333333333],[6.335,1.0858333333333334],[7.6,1.1358333333333333],[8.915,0.9858333333333333],[10.08,0.8158333333333333],[11.075,1.0258333333333334],[12.28,1.0558333333333334],[13.515,1.0258333333333334],[14.72,1.1358333333333333],[16.035,1.1058333333333332],[17.32,1.2258333333333333]]],loadedBanks=[];
let talk=null,until=0,serial=0,radioGain=.89,scoreGain=.21,voiceKey=-1;
function quietRadio(){
 ++serial;until=0;voiceKey=-1;if(talk){try{talk.stop()}catch{}talk=null}
}
async function playVoice(id,t=skin(0),force=false){
 if(!sound||!radioGain||document.hidden)return;
 armAudio();if(!ac)return;
 const important=[4,5,7,8,9,10,12,13,14].includes(id),now=ac.currentTime;
 if(!force&&id<13&&now<until&&(!important&&id!==2&&id!==3||voiceKey===id||[9,12].includes(voiceKey)&&id<13))return;
 const ticket=++serial;
 try{
  const buffer=await(loadedBanks[t]??=fetch(banks[t]).then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)));
  if(!sound||serial!==ticket||!radioGain)return;
  quietRadio();
  let [start,duration]=phrases[t][id],b=ac.createBufferSource(),v=ac.createGain();
  b.buffer=buffer;v.gain.value=radioGain;b.connect(v);v.connect(mixBus);
  b.playbackRate.value=[1.04,1.13,1.02,1][t];talk=b;voiceKey=id;
  until=ac.currentTime+duration/b.playbackRate.value+(id===1?.2:.065);
  b.start(0,start,duration)
 }catch{loadedBanks[t]=null}
}
function confirmOrder(id,key){if(original[key])cue(key);else{if(!cue(key+skin(0),null,.15))cue('button',null,.18);playVoice(id)}}
const scoreDefault='fx/score.wav';
let playlist=[],songIndex=0,trackNames=[];
const score=new Audio();score.loop=true;score.preload='none';score.src=scoreDefault;
function updateTrackMenu(){
 paintRecord();
 const list=$('#trackList');if(!list)return;
 list.hidden=!playlist.length;
 list.replaceChildren(...trackNames.map((name,i)=>new Option((i+1)+' · '+name,i)));
 list.value=String(songIndex);list.onchange=()=>selectSong(+list.value);
 $('#track').textContent=playlist.length?'Local music · '+(songIndex+1)+' of '+playlist.length:'Game soundtrack · Dust Meridian'
}
function selectSong(index){
 if(!playlist[index])return;
 songIndex=index;score.src=playlist[songIndex];score.load();updateTrackMenu();musicState()
}
score.onended=()=>{if(playlist.length>1)selectSong((songIndex+1)%playlist.length)};
function musicState(){
 score.volume=scoreGain;
 if(scoreMuted||!sound||document.hidden||!scoreGain||(inMenu?!menuMusic:!started||modal.open||book.open||finished))score.pause();
 else if(score.paused)score.play().catch(()=>{})
}
function changeScore(files,names=files.map(f=>f.name)){
 scoreMuted=false;trackNames=names;
 let tracks=[...files];score.pause();
 playlist.forEach(url=>URL.revokeObjectURL(url));playlist=tracks.map(f=>URL.createObjectURL(f));
 songIndex=0;score.src=playlist[0]||scoreDefault;score.loop=playlist.length<=1;score.load();
 updateTrackMenu();
 musicState()
}
$('#musicFile').onchange=async e=>{
 const files=[...e.target.files],tracks=[],names=[];e.target.value='';
 for(const f of files){try{tracks.push(await localTrack(f));names.push(f.name)}catch{}}
 if(tracks.length){if(inMenu){menuMusic=true;if(!sound)toggleSound()}changeScore(tracks,names)}
 if($('#track')&&files.length!==tracks.length)$('#track').textContent=tracks.length+' loaded · Unsupported audio skipped';
};
score.onerror=()=>{if($('#track'))$('#track').textContent='Cannot play this format · Choose WAV, MP3 or type 99 AUD'};
function setupMix(){
 updateTrackMenu();
 $('#pickTrack').onclick=()=>$('#musicFile').click();$('#restoreTrack').onclick=()=>changeScore([]);
 $('#radioVol').value=radioGain*100;$('#musicVol').value=scoreGain*100;
 $('#radioVol').oninput=e=>{radioGain=+e.target.value/100;if(!radioGain)quietRadio()};
 $('#musicVol').oninput=e=>{scoreGain=+e.target.value/100;if(scoreGain){scoreMuted=false;menuMusic=true}musicState()}
}
modal.addEventListener('close',musicState);
document.addEventListener('visibilitychange',musicState);

// Small original double-stroked command glyphs with a precise center hotspot.
const marks={
 arrow:['#ffdf92','M4 2L25 17L16 18L20 28L15 30L11 20L4 26Z'],
 aim:['#ff5039','M12 6H6V12M20 6H26V12M6 20V26H12M26 20V26H20M16 2V10M16 22V30M2 16H10M22 16H30M15 16H17'],
 go:['#79ff7b','M3 10L10 16L3 22M29 10L22 16L29 22M10 3L16 10L22 3M10 29L16 22L22 29M15 16H17'],
 select:['#edffff','M12 5H5V12M20 5H27V12M5 20V27H12M27 20V27H20M13 16H19M16 13V19'],
 mine:['#ffc63f','M4 12L10 6H22L28 12L16 26ZM4 12H28M12 12L16 25L20 12'],
 stop:['#ff714a','M16 4A12 12 0 1 1 15.99 4ZM7 7L25 25'],
 place:['#8cffe5','M4 9L16 3L28 9V23L16 29L4 23ZM4 9L16 16L28 9M16 16V29'],
 sell:['#ffcc64','M23 8Q9 3 9 11Q9 15 16 16Q24 17 23 21Q23 29 9 24M16 3V29'],
 repair:['#87ffd8','M26 8L21 13L18 9L23 4Q12 2 13 14L3 24L8 29L18 19Q29 21 26 8Z'],
 upgrade:['#ffe18b','M5 16L16 6L27 16M5 25L16 15L27 25']
};
const pointers={};
for(let [key,[c,d]] of Object.entries(marks)){
 let spot=key==='arrow'?4:16;
 const path='<path d="'+d+'"/>';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" stroke-linejoin="round" stroke-linecap="round" fill="'+(key==='arrow'?c:'none')+'"><g stroke="#130f13" stroke-width="5">'+path+'</g><g stroke="'+c+'" stroke-width="2">'+path+'</g></svg>';
 pointers[key]='url("data:image/svg+xml,'+encodeURIComponent(svg)+'") '+spot+' '+spot+', crosshair'
}
let lastCursor,ack;
function updateCursor(){
 if(!hover)return;
 const hit=pickUnit(hover);
 let cursor='arrow',s=selected.filter(p=>p.speed&&!p.team);
 if(mode==='skill')cursor=skillProblem(operative(),skillPoint(hover))?'stop':'aim';
 else if(mode?.place)cursor=canPlace(mode.place,snapped(hover))?'place':'stop';
 else if(mode in toolText)cursor=hit&&(hit.team||hit.speed||mode==='sell'&&base(hit))?'stop':mode;
 else if(mode==='attack')cursor='aim';
 else if(hit&&!hit.team&&mode!=='move')cursor='select';
 else if(s.length&&(mode==='move'||mode==='attack'||drag?.right)){
  const field=ore.some(o=>(!options.fog||explored[cell(o.x,o.y)])&&dist(hover,o)<o.r);
  cursor=hit?.team&&mode!=='move'&&s.some(p=>p.dmg)?'aim':field&&s.some(p=>p.i===8)?'mine':cliff(hover)&&s.every(p=>!air(p))?'stop':'go'
 }
 if(lastCursor!==cursor){game.style.cursor=pointers[cursor];lastCursor=cursor}
}
function stamp(q,label){ack={x:q.x,y:q.y,label,at:performance.now()}}
function drawConfirmation(g){
 if(!ack)return;
 let t=(performance.now()-ack.at)/850;
 if(t>1){ack=null;return}
 g.save();g.translate(ack.x,ack.y);g.scale(1/scale,1/scale);
 let fire=ack.label==='Attack',col=fire?'#ff6a4b':ack.label==='Harvest'?'#ffce55':'#9dff8d',r=7+17*(1-t)**4;
 g.globalAlpha=Math.min(1,(1-t)*3);g.textAlign='center';g.font='bold 11px Arial';
 g.fillStyle='#131415dc';g.fillRect(-31,18,62,17);g.fillStyle=col;g.fillText(ack.label.toUpperCase(),0,30);
 if(fire)g.rotate(t*1.57);
 for(let k=0;k<4;k++){
  g.rotate(Math.PI/2);g.beginPath();g.moveTo(-5,r+5);g.lineTo(0,r);g.lineTo(5,r+5);g.lineWidth=4;g.strokeStyle='#151113';g.stroke();g.lineWidth=2;g.strokeStyle=col;g.stroke()
 }
 g.restore()
}
// Jointed neck and jaw animation is baked by tools/worm.cjs.
// Offsets track the moving throat in sprite pixels, one pair per frame.
const breach=new Image();breach.src='art/breach.webp';
const mawPath=[[-4,37],[-4,31],[-4,23],[-4,15],[-4,6],[-4,-2],[-4,-9],[-4,-17],[-4,-25],[-5,-32],[-6,-38],[-7,-44],[-9,-50],[-11,-56],[-13,-61],[-15,-66],[-17,-71],[-19,-75],[-21,-79],[-22,-81],[-24,-84],[-25,-86],[-26,-88],[-27,-90],[-27,-94],[-27,-98],[-27,-103],[-28,-108],[-29,-112],[-30,-116],[-31,-121],[-33,-124],[-35,-128],[-36,-131],[-38,-134],[-40,-137],[-41,-139],[-42,-140],[-43,-141],[-43,-141],[-43,-141],[-43,-141],[-43,-141],[-43,-141],[-43,-141],[-43,-141],[-43,-140],[-42,-138],[-41,-135],[-40,-132],[-39,-127],[-38,-122],[-36,-117],[-34,-110],[-32,-104],[-30,-97],[-28,-89],[-26,-81],[-23,-73],[-21,-65],[-18,-56],[-16,-48],[-14,-39],[-11,-31],[-9,-23],[-7,-15],[-4,-7],[-2,1],[-1,8],[1,14],[3,21],[4,26],[6,31],[7,35],[7,39],[8,41],[8,43],[8,43],[8,43],[8,43]];
const sandRand=seeded(704);
const grit=Array.from({length:288},(_,i)=>{
 const angle=sandRand()*Math.PI*2,back=i>=160;
 return {cx:Math.cos(angle),cy:Math.sin(angle),delay:back?1.51+sandRand()*.37:sandRand()*.34-.04,
  speed:24+sandRand()*(back?48:103),v:(back?69:121)+sandRand()*(back?80:158),r:1+sandRand()*3.7,
  hue:['#ad662f','#f8ca7a','#dc8c3c','#934b22','#ffdd99'][i%5]}
});
const easeW=x=>(x=clamp(x,0,1),x*x*(3-2*x));
function drawWorm(g,w){
 const t=2.6-w.timer,a=w.heading||0,tau=Math.PI*2,dir=Math.sin(a)>0?-1:1;
 const ring=(x,y,rx,ry,col,line=0)=>{
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau);
  if(line){g.lineWidth=line;g.strokeStyle=col;g.stroke()}else{g.fillStyle=col;g.fill()}
 };
 const dust=(x,y,r,color)=>halo(g,x,y,r,color,'#e7963a00');
 g.save();g.translate(w.x,w.y);
 // A traveling pressure wave, with drift that follows its direction of travel.
 if(t<.17){
  for(let j=27;j>=0;j--){
   const k=t-j*.044,d=Math.max(0,-k)*95,u=Math.sin(d*.024)*Math.min(33,d*.31);
   const x=-Math.sin(a)*d+Math.cos(a)*u,y=(Math.cos(a)*d+Math.sin(a)*u)*.78;
   if(!w.demo&&rocky({x:w.x+x,y:w.y+y}))continue;
   const r=26+7*Math.sin(11*k)+j*.68;
   g.globalAlpha=(1-j/28)*easeW((k+(w.called?3:4.8))*2.1)*(1-easeW((t+.12)/.28));
   dust(x+4,y+6,r,'#6d361bba');dust(x-2,y-6,r,'#ffe099e2');
   if(j%5===1)ring(x,y,r*.85,r*.44,'#ffd48991',1.7)
  }
 }
 if(t<0){
  let pad=2/(w.demo?1.8:Math.max(.3,scale)),r=w.area||66;
  g.globalAlpha=1;g.setLineDash([12,7]);g.lineDashOffset=-t*19;
  ring(0,0,r,r,'#56230f',pad*2);ring(0,0,r,r,w.called?colors[w.team]:'#ffbd6a',pad);g.setLineDash([]);
  if(!w.demo){
   g.save();g.translate(0,-r-16/scale);g.scale(1/scale,1/scale);
   g.fillStyle='#321c17ec';g.fillRect(-35,-11,70,21);g.fillStyle='#ffcf8c';g.textAlign='center';g.font='bold 12px Arial';g.fillText('WORM  '+Math.ceil(-t),0,4);g.restore()
  }
  g.globalAlpha=1;
 }
 if(t<-.18){g.restore();return}
 const aperture=easeW((t+.15)/.38)*(1-easeW((t-1.73)/.57)),fade=1-easeW((t-2.12)/.48);
 const f=clamp(Math.round(t/.03)+3,0,79),[mx,my]=mawPath[f],px=mx*dir/1.52,py=my/1.52;
 const lift=clamp(-py/94,0,1);
 g.save();g.scale(1,.65);
 g.globalAlpha=easeW((t+.18)/.4)*fade;
 dust(0,0,95,'#662f19bc');dust(5,3,60,'#4a2518ee');
 g.globalAlpha=.58*lift;
 dust(11+lift*31,10+lift*43,67,'#381908c9');
 g.restore();
 // Two bursts, ballistic clods on both sides of the body, then suspended dust.
 const plume=front=>{
  for(let j=0;j<grit.length;j++){
   const p=grit[j];if((p.cy>0)!==front)continue;
   let age=t-p.delay;if(age<0)continue;
   const seconds=p.v/257,progress=age/seconds;
   if(progress>1.38)continue;
   let r=32+p.speed*age,h=Math.max(0,(p.v-257*age)*age);
   let x=r*p.cx+age*age*12,y=r*p.cy*.64;
   if(j%3===0){
    g.globalAlpha=fade*.69*easeW(age*10)*(1-easeW(progress-.38));
    dust(x,y-h*.42,8+age*31,front?'#ffcd80d4':'#d8954ee0');
   }else if(progress<1){
    g.globalAlpha=fade*(1-easeW((progress-.53)*2.12));
    let s=p.r*(1-progress*.47);
    ring(x+1,y-h+1,s,s*.72,'#733616ae');ring(x,y-h,s,s*.7,p.hue)
   }
  }
 };
 plume(false);
 if(t>=-.09&&t<2.25){
  g.save();g.globalAlpha=1;g.scale(dir/1.52,1/1.52);
  g.drawImage(breach,(f%8)*320,(f>>3)*352,320,352,-164,-268,320,352);g.restore()
 }
 g.globalAlpha=1;
 for(let j=0;j<48;j++){
  const p=grit[j],rad=(43+4*Math.sin(2.5*j+6*t))*(.34+aperture*.66);
  if(p.cy<0&&lift>.15)continue;
  g.globalAlpha=.62*easeW((t+.13)*5)*fade;
  dust(rad*p.cx,rad*p.cy*.65,10+p.r*2,'#ffcd78dc');
  if(p.cy>0){
   const d=rad+1.5*p.r,off=5*Math.sin(t*6+j);
   ring(d*p.cx,d*p.cy*.55+off,p.r*.45,p.r*.3,p.hue)
  }
 }
 g.globalAlpha=1;
 if(t>=0&&t<.56&&w.prey?.length){
  w.prey.forEach((p,j)=>{
   const u=easeW((t-.05*(j%3))/.43),left=1-easeW((t-.15-.015*(j%4))/.36);
   if(left<=.001)return;
   g.save();g.translate((p.x-w.x)*(1-u)+px*u,(p.y-w.y)*(1-u)+py*u-14*Math.sin(u*Math.PI));
   g.rotate(dir*(j%2?-1:1)*u*1.72);g.scale(left,left);
   if(foot(p))drawPatrol(g,p,20);else if(p.i===8||chassis[p.i]!=null)showRig(g,p,p.size);
   g.restore()
  })
 }
 plume(true);g.restore()
}
const reel=$('#breachDemo'),seek=$('#reelTime'),play=$('#reelPlay');
// Keep data URLs from the portable export intact. Hosted assets have a
// version key so existing installations pick up the new maps on reload.
const terrainURL=src=>src.startsWith('data:')?src:src+'?rev=strata1';
const previewTerrain=new Image();previewTerrain.src=terrainURL(MAPS[1].src);
let reelTime=0,reelPlaying=true,reelLast=0,backdrop,audition=false;
function resetReel(){
 reelTime=0;reelPlaying=true;reelLast=0;audition=false;play.textContent='Pause';backdrop=canvas(reel.width,reel.height);
 // Choose an open stretch of sand on the current map for the demonstration.
 let x=W/2,y=H/2,best=Infinity;
 for(let j=6;j<NY-6;j+=3)for(let i=17;i<NX-17;i+=3){
  let cost=(i-NX/2)**2+(j-NY/2)**2;
  for(let v=-5;v<=5;v++)for(let u=-16;u<=16;u++){
   let ground=cells[(j+v)*NX+i+u];if(ground===1||ground===2)cost+=700
  }
  if(cost<best){x=i*24;y=j*24;best=cost}
 }
 const bg=backdrop.getContext('2d'),source=hdMap||previewTerrain,k=source.width/W;
 if(!source.naturalWidth){bg.fillStyle='#d49351';bg.fillRect(0,0,reel.width,reel.height);source.onload=resetReel;return}
 bg.drawImage(source,(x-384)*k,(y-112)*k,768*k,224*k,0,0,reel.width,reel.height);
 let shade=bg.createLinearGradient(0,0,reel.width,0);
 shade.addColorStop(0,'#46180363');shade.addColorStop(.4,'#46180300');shade.addColorStop(.6,'#46180300');shade.addColorStop(1,'#46180363');bg.fillStyle=shade;bg.fillRect(0,0,reel.width,reel.height)
}
play.onclick=()=>{reelPlaying=!reelPlaying;play.textContent=reelPlaying?'Pause':'Play'};
seek.oninput=()=>{audition=false;reelPlaying=false;play.textContent='Play';reelTime=+seek.value/1000;drawReel(performance.now())};
$('#reelRestart').onclick=()=>{resetReel();armAudio();audition=true;cue('wormWarn',null,.32)};
function drawReel(now){
 const previous=reelTime;
 if(reelPlaying&&reelLast)reelTime=(reelTime+Math.min((now-reelLast)/1000,.07))%5.4;
 if(audition){
  if(reelTime<previous)audition=false;
  for(const [at,key,volume] of [[1,'rumble',.34],[2.45,'worm',.56],[3.03,'thump',.41]])if(previous<at&&reelTime>=at)cue(key,null,volume)
 }
 reelLast=now;seek.value=Math.round(1000*reelTime);
 const g=reel.getContext('2d'),t=reelTime-2.45;
 g.drawImage(backdrop,0,0);g.save();g.translate(768,312);g.scale(2,2);
 const rig={team:0,i:8,size:69,belt:reelTime*22,x:-19+Math.min(t,0)*63,y:5,angle:Math.PI*.5};
 g.fillStyle='#84411750';
 for(let x=rig.x-34;x>-388;x-=5)for(let y of [-13,13])g.fillRect(x,y+rig.y,3,6);
 if(t<0){g.save();g.translate(rig.x,rig.y);showRig(g,rig,rig.size);g.restore()}
 if(t<2.6)drawWorm(g,{demo:true,x:0,y:0,timer:2.6-t,heading:-1.34,prey:[rig]});
 g.restore();
 $('#phase').textContent=t<0?'Wormsign':t<.54?'Strike':t<1.38?'Breach':t<2.15?'Dive':'Aftermath'
}
const lobby=$('#skirmish'),pick=(selector,fn)=>document.querySelectorAll(selector).forEach((el,i)=>el.onclick=()=>fn(i));
let artReady=false,launching=false;
function paintSound(){
 $('#lobbySound').innerHTML=icon(sound?'audio':'mute');
 $('#lobbySound').title=sound?'Mute':'Enable audio';
 $('#lobbySound').setAttribute('aria-pressed',sound)
}
function showLobby(){
 inMenu=true;front.hidden=true;draft={...options};quietRadio();musicState();
 if(modal.open)modal.close();
 $('#return').hidden=!unlocked||finished;lobby.hidden=false;document.body.classList.add('lobby');
 for(let key of ['zoom','difficulty','credits'])$('#'+key).value=draft[key];
 for(let key of ['worms','fog'])$('#'+key).checked=draft[key];
 refreshLobby();paintSound()
}
function refreshLobby(){
 const data=MAPS[draft.map];
 $('#recon').src=terrainURL(data.thumb);
 $('#mapTitle').textContent=data.name;
 $('#brief').textContent=data.description;
 document.querySelectorAll('#battlefields button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.map===draft.map));
 document.querySelectorAll('#factions button').forEach((b,i)=>{
  const o=i===3&&!draft.worms?quietDesert:officers[i];
  b.setAttribute('aria-pressed',i===draft.faction);
  b.querySelector('small').textContent=o.name+' · '+o.skill;
  b.title=houseNames[i]+' · '+o.name+' · '+o.hint
 });
 $('#pins').innerHTML=data.fields.map(([x,y])=>'<i style="left:'+100*x/W+'%;top:'+100*y/H+'%"></i>').join('');
 corners.forEach((loc,index)=>{
  let t=index^draft.spawn,f=houseAt(t,draft.faction),pin=document.createElement('button');
  pin.style.cssText='--flag:'+houseColors[f]+';left:'+(index===1||index===3?7:93)+'%;top:'+(index===1||index===2?9:91)+'%';
  pin.title=loc+' · '+houseNames[f];pin.setAttribute('aria-label','Start in '+loc);pin.setAttribute('aria-pressed',!t);
  pin.innerHTML='<span>'+(!t?'You':'AI')+'</span>';pin.onclick=()=>{draft.spawn=index;refreshLobby();cue('button')};
  $('#pins').append(pin)
 })
}
function applyFaction(){
 document.body.style.setProperty('--flag',colors[0]);document.body.dataset.house=skin(0);
 $('.mission small').textContent=MAPS[options.map].name+' · 128 × 96';$('.zone').textContent=names[0];
 $('#sideTitle').textContent=names[0];$('#overview').title='Maximum view (B)';$('#overview').setAttribute('aria-label','Maximum view');
 $('#examples').replaceChildren();ack=null;lastCursor='arrow';game.style.cursor=pointers.arrow;
 document.body.classList.remove('clean')
}
function resumeMatch(){
 inMenu=false;lobby.hidden=true;document.body.classList.remove('lobby');last=performance.now();resize();draw();musicState()
}
async function launch(){
 if(!artReady||launching)return;
 launching=true;$('#launch').disabled=true;$('#launch').textContent='Deploying…';
 const next={...draft};
 try{
  const im=new Image();im.src=terrainURL(MAPS[next.map].src);await im.decode();
  hdMap=im;options=next;const lg=land.getContext('2d');lg.imageSmoothingQuality='high';lg.drawImage(im,0,0,land.width,land.height);
  let first=!unlocked;unlocked=false;
  displayMode(first?location.hash!=='#classic':hd);
  $('#guide').disabled=false;$('#loading').hidden=true;
  document.body.classList.remove('lobby');lobby.hidden=true;inMenu=false;
  setup();unlocked=true;begin();last=performance.now();
  if(first){window.addEventListener('resize',()=>{if(!inMenu)resize()});requestAnimationFrame(frame)}
 }catch(e){console.error(e);showLobby();$('#brief').textContent='Could not load the battlefield. Choose a map and try again.'}
 finally{launching=false;$('#launch').disabled=false;$('#launch').innerHTML='Start skirmish <span>»</span>'}
}
$('#lobbySound').onclick=toggleSound;
$('#mainMenu').onclick=showLobby;$('#return').onclick=resumeMatch;
$('#launch').onclick=launch;book.addEventListener('close',()=>{audition=false;reelLast=0;musicState()});
for(let key of ['zoom','difficulty','credits'])$('#'+key).onchange=e=>draft[key]=+e.target.value;
for(let key of ['worms','fog'])$('#'+key).onchange=e=>{draft[key]=e.target.checked;refreshLobby()};
for(let i of [1,2,3,4,0]){
 let b=document.createElement('button'),m=MAPS[i];b.dataset.map=i;
 b.innerHTML='<img alt="" src="' +terrainURL(m.thumb)+'"><div><strong>'+m.name+'</strong><span>'+m.tag+'</span></div>';
 b.onclick=()=>{draft.map=i;refreshLobby();cue('button')};$('#battlefields').append(b)
}
houseNames.forEach((name,i)=>{
 let b=document.createElement('button');b.style.setProperty('--flag',houseColors[i]);b.title='Play as '+name+' · Preview voice';
 b.innerHTML='<canvas width="210" height="180"></canvas><span>'+name+'</span><small></small>';
 b.onclick=()=>{draft.faction=i;refreshLobby();playVoice(0,i,true)};
 $('#factions').append(b)
});
const front=$('#front');
let menuMusic=false,scoreMuted=false;
function switchToMenu(){
 if(launching)return;
 if(!inMenu)showLobby();
 lobby.hidden=true;front.hidden=false;
 $('#continue').hidden=!unlocked||finished;$('#examples').replaceChildren();musicState()
}
function visitSetup(){
 front.hidden=true;lobby.hidden=false;lobby.scrollTop=0;refreshLobby();paintSound();
}
function startMusic(){
 armAudio();menuMusic=true;musicState()
}
function pressTrack(){
 const desired=score.paused;
 if(!sound)toggleSound();
 if(!scoreGain)scoreGain=.21;
 scoreMuted=!desired;menuMusic=desired;armAudio();musicState()
}
function paintRecord(){
 const listening=!score.paused&&sound;
 $('#listen').setAttribute('aria-label',listening?'Pause music':'Play music');
 $('#listen').innerHTML=listening?icon('pause'):'<svg viewBox="0 0 24 24"><path d="M7 4L20 12 7 20Z"/></svg>';
 $('#record').textContent=trackNames[songIndex]||'Dust Meridian'
}
score.addEventListener('play',paintRecord);score.addEventListener('pause',paintRecord);paintRecord();
$('#listen').onclick=pressTrack;

$('#continue').onclick=()=>{front.hidden=true;resumeMatch()};
$('#newMatch').onclick=()=>{startMusic();visitSetup()};
$('#toTitle').onclick=switchToMenu;
$('#settings').onclick=()=>{startMusic();$('#help').click()};
$('#codex').onclick=()=>{startMusic();showBook()};
document.addEventListener('keydown',e=>{
 if(!inMenu||modal.open||book.open||e.repeat||launching)return;
 if(e.key==='Escape'&&front.hidden){switchToMenu();e.preventDefault()}
 if(e.key==='Enter'&&e.target===document.body){e.preventDefault();if(!front.hidden)$('#newMatch').click();else $('#launch').click()}
});
const motes=seeded(45);
for(let i=0;i<44;i++){
 let dot=document.createElement('i');dot.style.cssText='top:'+motes()*110+'%;left:'+motes()*97+'%;animation-delay:'+(-motes()*23)+'s;animation-duration:'+(6+11*motes())+'s';$('#skyDust').append(dot)
}


showLobby();switchToMenu();
Promise.all([...sheetImages.values(),...harvesterSheets,pavementSheet,breach,armor,patrol,eliteStrip,officerSheet,...atlases].map(img=>img.decode())).then(()=>{
 makeArt();artReady=true;$('#codex').disabled=false;useGrid();
 document.querySelectorAll('#factions canvas').forEach((c,t)=>fillArt(c,hdSprites[t][24]));
 $('#launch').disabled=false;$('#launch').innerHTML='Start skirmish <span>»</span>'
}).catch(e=>{$('#launch').textContent='Reload to try again';console.error(e)});
