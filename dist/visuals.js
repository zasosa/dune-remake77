'use strict';
// All sizes in this file describe pictures. Simulation geometry stays in BUILDING_SPECS.
const SunriftArt=(()=>{
 // Scale is visible width as a fraction of pad width. Height limits are a
 // guard for unusually tall art. The pad, speed, doors and navigation never
 // depend on these values. Profiles are looked up by faction, not team slot.
 // The order of production buttons has no bearing on atlas position.
 const atlases=['art/ivory.webp','art/iron.webp','art/chrome.webp','art/sietch.webp'];
 const slot={0:0,15:0,1:1,2:2,3:3,4:4,5:5,16:6,17:7,9:11,22:11,20:14,21:15};
 const paving={src:'art/paving.webp',width:2048,height:1152,
  rect:[null,[97,224,158],[358,144,316],[787,65,474]],cracked:[1363,224,158],darkRow:549};
 const styles={
  0:{visualScale:1.02},15:{visualScale:1.03},
  1:{visualScale:1.02},2:{visualScale:1.02},17:{visualScale:1.02},
  3:{visualScale:1.085},5:{visualScale:1,maxHeight:1.19},
  4:{visualScale:1.03,maxHeight:1.17},16:{visualScale:1.02,maxHeight:1.18},
  23:{visualScale:.99,maxHeight:1.22}
 };
 const assets={
  '1:2':{src:'art/foundry.webp',visualScale:.96,effect:'foundry'},
  '2:3':{src:'art/blue-intakes.webp',visualScale:1.035,effect:'intakes'},
  '0:3':{effect:'violet'},'1:3':{effect:'ember'},
  '3:3':{effect:'sails',bounds:[0,0,1,1],maxHeight:1.29,visualScale:1.01},
  '3:5':{maxHeight:1.09}
 };
 function profile(house,id){
  const override=assets[house+':'+id];
  return {visualScale:1.02,maxHeight:1.10,...styles[id],...override}
 }
 function layout(pad,frame,style){
  const {visualScale=1.02,maxHeight=1.10,anchor=[.5,.5],center=[.5,pad.exit ? .46 : .50]}=style;
  const {width,height}=frame;
  if(![width,height,visualScale,maxHeight,pad.span].every(v=>Number.isFinite(v)&&v>0)||
    ![anchor,center].every(a=>Array.isArray(a)&&a.length===2&&a.every(v=>Number.isFinite(v)&&v>=0&&v<=1)))
    throw Error('Invalid building frame or anchor');
  const aspect=height/width,w=pad.span*Math.min(visualScale,maxHeight/aspect),h=w*aspect;
  return {w,h,x:(center[0]-.5)*pad.span+(.5-anchor[0])*w,
    y:(center[1]-.5)*pad.span+(.5-anchor[1])*h}
 }
 // Find one crop across all poses, including work frames. Requiring two
 // solid pixels per line ignores an isolated speck in an otherwise empty gutter.
 function bounds(planes,width,height,{alpha=180,bounds:box}={}){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0||!planes.length)
   throw Error('Invalid frame size');
  if(box){
   const [x,y,w,h]=box;
   if(![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||x+w>1||y+h>1)
    throw Error('Invalid normalized crop');
   return {x:Math.round(x*width),y:Math.round(y*height),width:Math.round(w*width),height:Math.round(h*height)}
  }
  let left=width,top=height,right=-1,bottom=-1;
  for(const pixels of planes){
   if(pixels.length!==width*height*4)throw Error('Animation frames must share registration');
   const xs=new Uint32Array(width),ys=new Uint32Array(height);
   let count=0;
   for(let y=0,k=3;y<height;y++)for(let x=0;x<width;x++,k+=4)if(pixels[k]>=alpha){xs[x]++;ys[y]++;count++}
   if(!count)throw Error('Empty building frame');
   const minimum=Math.min(width,height)<8?1:2;
   for(let x=0;x<width;x++)if(xs[x]>=minimum){left=Math.min(left,x);right=Math.max(right,x)}
   for(let y=0;y<height;y++)if(ys[y]>=minimum){top=Math.min(top,y);bottom=Math.max(bottom,y)}
  }
  if(right<left||bottom<top)throw Error('No solid building art');
  return {x:left,y:top,width:right-left+1,height:bottom-top+1}
 }
 // Registration is shared across the entire sheet. Sequence indices are
 // zero-based in row order. Time is simulation time, never wall-clock time.
 function clips(style){
  const {columns=1,rows=1,idle=[0],work=idle,fps=8,poster=idle[0]}=style;
  if(![columns,rows].every(n=>Number.isInteger(n)&&n>0)||!Number.isFinite(fps)||fps<=0||
    ![idle,work].every(a=>Array.isArray(a)&&a.length)||
    ![...idle,...work,poster].every(i=>Number.isInteger(i)&&i>=0&&i<columns*rows))
   throw Error('Bad building animation');
  return {columns,rows,idle,work,fps,poster,used:[...new Set([poster,...idle,...work])]}
 }
 function frameAt(clip,t,working){
  if(t==null)return clip.poster;
  const sequence=working?clip.work:clip.idle;
  return sequence[Math.floor(Math.max(0,t)*clip.fps)%sequence.length]
 }
 // All animation cells share the same camera, origin, pixels per metre and
 // forward axis. This also keeps the front blade from shifting the chassis.
 const harvester={src:['art/crawler-atreides.webp','art/crawler-harkonnen.webp',
  'art/crawler-ordos.webp','art/crawler-fremen.webp'],columns:32,rows:12,poster:20,
  projection:20.45/Math.hypot(26,20.45),span:1.36,pitch:.233/7.72};
 function harvesterPose(p,time){
  const {columns,projection}=harvester;
  const theta=Math.atan2(Math.sin(p.angle)*projection,Math.cos(p.angle));
  const heading=(Math.round(theta*columns/(2*Math.PI))+columns)%columns;
  let row=Math.floor((p.belt??0)*4)&3;
  if(p.dockedAt!=null&&p.returning){
   // Reverse the lift before the truck leaves the bay.
   const t=Math.max(0,Math.min(1,(time-p.dockedAt)/.85));
   row=[0,8,9,10,11,11,11,10,9,8,0][Math.floor(t*10)];
  }else if(p.order==='mine'&&!p.returning&&time-p.cuttingAt<.12){
   row=4+(Math.floor(time*12)&3)
  }
  return {heading,row}
 }
 function harvesterCell(sheet,heading,row){
  const {columns,rows}=harvester,w=sheet.width/columns,h=sheet.height/rows;
  if(!Number.isInteger(w)||w<=0||w!==h||!Number.isInteger(heading)||heading<0||heading>=columns||
     !Number.isInteger(row)||row<0||row>=rows)throw Error('Invalid harvester frame');
  return {x:heading*w,y:row*h,w,h}
 }
 // Combat vehicles have a separate rotating weapon layer.
 const chassis={6:0,7:1,18:3,19:4},mount={6:5,7:6,18:7,19:8};
 const vehicle={columns:32,rowsPerHouse:9,houses:4,poster:20};
 function rigCell(sheet,house,row,heading){
  const {columns,rowsPerHouse,houses}=vehicle;
  const w=sheet.width/columns,h=sheet.height/(houses*rowsPerHouse);
  if(!Number.isInteger(w)||w!==h||w<=0||row<0||row>=rowsPerHouse||heading<0||heading>=columns||
     house<0||house>=houses)throw Error('Invalid vehicle atlas or frame');
  return {x:heading*w,y:(house*rowsPerHouse+row)*h,w,h}
 }
 function paintRig(g,sheet,house,id,heading,aim,size,dx=0,dy=0,gunShadow=0){
  const part=(row,n,x,y)=>{
   const a=rigCell(sheet,house,row,n);
   g.drawImage(sheet,a.x,a.y,a.w,a.h,x-size*.5,y-size*.5,size,size)
  };
  part(chassis[id],heading,0,0);
  if(mount[id]!=null){
   g.shadowOffsetX=g.shadowOffsetY=gunShadow;
   part(mount[id],aim,dx,dy)
  }
 }
 return {atlases,slot,paving,assets,profile,layout,bounds,clips,frameAt,harvester,harvesterPose,harvesterCell,chassis,vehicle,rigCell,paintRig}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SunriftArt;
