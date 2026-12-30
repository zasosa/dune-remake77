const fs=require('fs'),assert=require('assert');
const SunriftArt=require('../dist/visuals.js');
let g=fs.readFileSync('dist/game.js','utf8');
const part=(a,b)=>{let i=g.indexOf(a),j=g.indexOf(b,i+1);if(i<0||j<0)throw Error(a+'>'+b);return g.slice(i,j)};
let code=fs.readFileSync('dist/maps.js','utf8')+part('const W=','let sprites;')+part('const spriteId=','function atlasCell')+part('let overview=','function beep(')+part('function spawn'," $('#houses').innerHTML")+'selected=[];started=true;structures=bodies.filter(p=>!p.speed);updatePaths();}'+part('function power()','function shop(')+part('function insufficient','function armTool')+part('function canPlace','function select(')+part('function legFrame(','function makeCrystals')+part('const nativeNames=','sound=true;')+part('function vocBytes',"$('#sounds').onchange")+part('function order(','game.oncontextmenu')+part('function facing(','function showRig(')+part('function camera()','function power()')+part('function worksState(','function animateWorks(');
const noop=()=>{},msg=noop,beep=noop,cue=noop,sync=noop,makeCrystals=noop,openDialog=noop,$=()=>({style:{},textContent:''}),canvas=(w,h)=>({getContext:()=>({createImageData:()=>({data:new Uint8Array(w*h*4)}),putImageData:noop})}),document={body:{classList:{toggle:noop}}},armAudio=noop,confirmOrder=noop,playVoice=noop,stamp=noop,hd=true;
const qa="function select(arr){selected=arr.filter(alive);mode=null}\nlet seed=56;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;\nac={createBuffer:(n,len,rate)=>({getChannelData:()=>new Float32Array(len)})};\nlet data=Buffer.alloc(100);data.write('Creative Voice File');data[19]=26;data[20]=26;data[26]=1;data[27]=55;data[30]=166;\nlet pack=Buffer.alloc(121);pack.writeUInt32LE(21);pack.write('EXCANNON.VOC',4);data.copy(pack,21);\nassert.equal(importClips('SOUND.PAK',pack),1); assert.equal(importClips('GUN.VOC',data),1); assert.equal(importClips('bad.PAK',Buffer.alloc(44,220)),0);\nfunction run(secs){for(let i=0;i<secs*20&&!finished;i++)tick(.05)}\n";

// Guard against unregistered buildings, new sprites changing scale and
// odd/even pivots diverging between construction and the starting base.
eval(code+qa+`
assert.strictEqual(TILE,48);assert.strictEqual(TILE,NAV*2);
const sizes={0:3,1:3,2:3,3:2,4:1,5:2,15:3,16:1,17:2,23:1};
stats.forEach((row,i)=>{if(!row[4])assert(BUILDING_SPECS[i],'No foundation for '+row[0])});
for(let house=0;house<4;house++)for(const [key,s] of Object.entries(BUILDING_SPECS)){
 const id=+key,pad=foundationFor(id,house);
 assert.strictEqual(pad.concrete,house!==3);assert.strictEqual(pad.n,sizes[id]);assert.strictEqual(pad.span,TILE*pad.n);
 assert.strictEqual(pad.rx,pad.span/2);
 assert.strictEqual(pad.down,pad.half);
 const pos=snapped({x:1007.02,y:841.26},id),b={i:id,pad,...pos};
 assert(aligned(pos,pad));assert(!aligned({...pos,x:pos.x+1},pad));
 assert(!canPlace(id,{...pos,x:pos.x+1}));
 assert.deepStrictEqual(snapped(pos,id),pos);
 assert.strictEqual(hasExit(b),[1,2,17].includes(id));
 if(hasExit(b)){
  const d=door(b);assert(d.lip.y<d.stop.y&&d.approach.y>d.stop.y);
  assert(!touchesPad(d.stop,b,id===17?14:30.5));
  assert(Math.abs(d.stop.x-d.lip.x-(d.stop.y-d.lip.y)*d.slope)<.001)
 }
 for(const [width,height] of [[256,256],[510,370],[405,419],[12,109],[251,63],[1024,4096]]){
  const style=SunriftArt.profile(house,id),f=fitBuilding(pad,{width,height},style);
  const twice=fitBuilding(pad,{width:width*2,height:height*2},style);
  assert.deepStrictEqual(f,twice);
  assert(f.w>0&&f.h>0&&Math.abs(f.w*height/width-f.h)<1e-6);
  assert.equal(f.x,0);assert(Math.abs(f.y-(pad.exit?-.04:0)*pad.span)<1e-6);
  assert(f.w<=style.visualScale*pad.span+1e-6&&f.h<=style.maxHeight*pad.span+1e-6);
  assert.equal(pad.span,sizes[id]*48)
 }
}
const wind=fitBuilding(foundationFor(3,2),{width:1114,height:990},SunriftArt.profile(2,3));
const oldHeight=90*370/510;
assert(wind.h/oldHeight>1.30&&wind.h/oldHeight<1.40&&wind.x===0&&wind.y===0);
const works=fitBuilding(foundationFor(2,1),{width:1016,height:914},SunriftArt.profile(1,2));
assert(Math.abs(works.y/144+.04)<.001&&works.h/144>.85&&works.h/144<.9);

assert.throws(()=>foundationFor(999,0),/Missing foundation/);
assert.throws(()=>fitBuilding(foundationFor(0,2),{width:0,height:100}),/Invalid building/);
console.log('Foundation dimensions, doors, snapping and 240 sprite fits passed');
`);

// Guide, ghosts and gameplay draw one transparent image per grid footprint.
// Test the real wear function with an even source to isolate joint contrast.
const padPaint=Function('level','pavement',
 part('function paintFoundation(', 'function basePad(')+'return paintFoundation')(
 image=>image,(n,t,v)=>[n,t,v]);
const padMaterial=Function('clamp',part('function seeded(', 'function groundGrain(')+
 part('function padMaterial(', 'function pavement(')+'return padMaterial')((v,l,h)=>Math.max(l,Math.min(v,h)));
for(let t=0;t<4;t++)for(const n of [1,2,3]){
 const span=48*n,half=span/2,commands=[];
 const recorder={drawImage(...args){commands.push(args)}};
 const pad={n,span,half,concrete:t!==3};
 for(const zoom of [.56,1,3.75])padPaint(recorder,pad,t,zoom,4,9);
 if(t===3){assert.deepEqual(commands,[]);continue}
 assert.equal(commands.length,3);
 for(const call of commands)assert.deepEqual(call,[[n,t,(4*17+9*31)%3],-half,-half,span,span]);
 const tile=192,w=n*tile,data=new Uint8ClampedArray(w*w*4).fill(172);
 const repeat=data.slice();
 padMaterial(data,n,tile,t,2);padMaterial(repeat,n,tile,t,2);
 assert.deepEqual(data,repeat);
 function mean(x,c){let sum=0;for(let y=0;y<w;y++)sum+=data[4*(w*y+x)+c];return sum/w}
 assert(mean(0,3)<mean(48,3)*.8);
 for(let j=1;j<n;j++)assert(mean(j*tile,0)+24<mean(j*tile+10,0),'Missing joint');
 for(let d=3;d<data.length;d+=4)assert(data[d]>0&&data[d]<245);
 assert.equal(SunriftArt.paving.rect[n][2],158*n)
}
for(const src of [...SunriftArt.atlases,SunriftArt.paving.src,...Object.values(SunriftArt.assets).map(a=>a.src).filter(Boolean)])
 assert(fs.existsSync('dist/'+src),src);
for(const id of [0,15,1,2,3,4,5,16,17,9,22,20,21])assert(Number.isInteger(SunriftArt.slot[id]));
const light=Function('halo',part('const intakeBands=', 'function drawUnit(')+'return drawTrap')(noop);
function glowSample(t){
 const strokes=[],rec={save:noop,restore:noop,scale:noop,translate:noop,transform:noop,globalAlpha:1,
  fillRect(x,y,w,h){if(this.fillStyle==='#d6ffff')strokes.push(h)}
 };
 light(rec,t);return strokes
}
assert.equal(glowSample(0).length,13);
assert(glowSample(0).some((v,i)=>v!==glowSample(.25)[i]));
console.log('Nine terrain-blended concrete layouts, three bare Fremen footprints and 13 Ordos intake lights passed');

// Use asymmetric padding and poses with different extents. A lit pixel in
// the gutter should never move the center of the entire production cycle.
{
 const A=SunriftArt;
 const plane=(x,y,w,h)=>{const a=new Uint8Array(32*32*4);a[3]=255;
  for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)a[4*(v*32+u)+3]=255;
  return a};
 const pose1=plane(8,4,16,24),pose2=plane(6,6,14,23);
 assert.deepEqual(A.bounds([pose1,pose2],32,32),{x:6,y:4,width:18,height:25});
 assert.deepEqual(A.bounds([pose2,pose1],32,32),A.bounds([pose1,pose2],32,32));
 assert.throws(()=>A.bounds([new Uint8Array(16)],2,2),/Empty/);
 assert.throws(()=>A.clips({columns:1,idle:[1]}),/animation/);
 const clip=A.clips({columns:3,idle:[0,1],work:[1,2],poster:2,fps:2});
 assert.deepEqual([null,0,.5,1].map(t=>A.frameAt(clip,t,false)),[2,0,1,0]);
 assert.deepEqual([null,0,.5,1].map(t=>A.frameAt(clip,t,true)),[2,1,2,1]);
 const frame=Function('SunriftArt',part('function buildingPose(', 'function vehiclePortrait(')+'return buildingPose')(A);
 const fixture={clip,frames:[[0,1],[2,3],[4,5]]};
 assert.equal(frame(fixture,.5,true,true),4);assert.equal(frame(fixture,null,false,false),5);
 for(let house=0;house<4;house++)for(const id of [6,7,18,19]){
  const sheet={width:4096,height:4608},calls=[],rec={drawImage:(...args)=>calls.push(args.slice(1,5))};
  A.paintRig(rec,sheet,house,id,20,20,128);
  const menu=calls.splice(0);
  A.paintRig(rec,sheet,house,id,A.vehicle.poster,A.vehicle.poster,40);
  assert.deepEqual(calls,menu);
  const cell=A.rigCell({width:8192,height:9216},house,A.chassis[id],20);
  assert.equal(cell.y,calls[0][1]*2);assert.equal(cell.w,256)
 }
 // Exercise the real field renderer and compare the poster source rectangle.
 const sheets=A.harvester.src.map((src,house)=>{
   const file=fs.readFileSync('dist/'+src);
   assert.equal(file.toString('ascii',8,12),'WEBP');
   assert.equal(file.toString('ascii',12,16),'VP8X');
   return {width:1+file.readUIntLE(24,3),height:1+file.readUIntLE(27,3),house}
 });
 const prep=Function('SunriftArt','harvesterSheets','canvas','spritePair','texturePyramid',
  part('const harvesters=[]','function makeArt(')+'return {prepareHarvester,harvesters}')(A,sheets,
  (width,height)=>{const im={width,height};im.getContext=()=>({drawImage:(...a)=>im.draw=a});return im},im=>[im,im],noop);
 const render=Function('SunriftArt','harvesters','skin',
  'const inMenu=false,scale=1,density=1,elapsed=0,hd=true;'+part('function showRig(', 'function layTracks(')+'return showRig')(A,prep.harvesters,t=>t);
 const advance=Function('SunriftArt',part('function advanceBelt(', 'function move(')+'return advanceBelt')(A);
 for(let house=0;house<4;house++){
  const poster=prep.prepareHarvester(house)[0],sheet=sheets[house];
  const p={team:house,i:8,size:69,angle:0},cells=new Set();
  let drawn;
  const ctx={save:noop,restore:noop,beginPath:noop,ellipse:noop,fill:noop,drawImage:(...a)=>drawn=a};
  for(let j=0;j<32;j++){
   const a=j*Math.PI/16;
   p.angle=Math.atan2(Math.sin(a),Math.cos(a)*A.harvester.projection);
   render(ctx,p,69);
   const {heading,row}=A.harvesterPose(p,0);
   assert.equal(heading,j);assert.equal(row,0);assert.strictEqual(drawn[0],sheet);
   if(j===20)assert.deepStrictEqual(drawn.slice(0,5),poster.draw.slice(0,5));
   for(let r=0;r<12;r++){
    const c=A.harvesterCell(sheet,heading,r);
    cells.add(c.x+','+c.y);
    assert(c.x+c.w<=sheet.width&&c.y+c.h<=sheet.height)
   }
  }
  assert.equal(cells.size,384);
  const pitch=p.size*A.harvester.span*A.harvester.pitch;
  advance(p,pitch*.39);assert.equal(A.harvesterPose(p,1).row,1);
  advance(p,-pitch*.32);assert.equal(A.harvesterPose(p,2).row,0);
  p.order='mine';p.cuttingAt=1;assert.equal(A.harvesterPose(p,1).row,4);
  p.dockedAt=2;p.returning=true;
  assert.equal(A.harvesterPose(p,2.43).row,11);assert.equal(A.harvesterPose(p,2.87).row,0)
 }
 assert(g.includes('if(id===8)pair=prepareHarvester(team)'));assert(!A.chassis[8]);
 assert(g.includes('pair=vehiclePortrait(team,id)'));
 assert(g.includes('SunriftArt.paintRig(g,armor,skin(p.team)'));
 console.log('Pose registration, loop timing, vehicle portraits and resolution independence passed')
}

// Check actual production, including the approach lanes beyond the stop points.
eval(code+qa+`
scale=1;
for(let map=0;map<5;map++)for(let spawn=0;spawn<4;spawn++){
 options={...options,map,spawn,faction:3,zoom:4,fog:true};setup();
 buy(6);run(6.5);
 assert(our(2)[0].released&&our(6).length===4,'Blocked Fremen forge '+[map,spawn]);
 buy(22);run(3.3);
 assert(our(17)[0].released&&our(22).length===9,'Blocked Fremen camp '+[map,spawn])
}
console.log('20 Fremen starts passed live tank and ranger production');
`);

const controlsQA=`
scale=1;options.fog=false;setup();
let u=our(6)[0],q={x:3120,y:2390},enemy=sides[1].hq;
order(u);assert.deepEqual(selected,[u]);
order(q);assert.equal(selected.length,0);assert.equal(u.dest,null);
order(u);order(q,true);assert.equal(u.dest.x,q.x);assert.equal(u.order,'move');
order(q);assert(!selected.length);assert.equal(u.dest.x,q.x);
order(u);order(enemy);assert.equal(selected[0],enemy);assert.equal(u.target,null);
order(u);order(enemy,true);assert.equal(u.target,enemy);
order(our(7)[0],false,true);assert.equal(selected.length,2);
order(q);assert.equal(selected.length,0);order(u);mode='move';order(q);assert.equal(u.dest.x,q.x);
order({x:3000,y:2300},false,false,true);assert.equal(u.dest.x,3000);
order(our(8)[0]);order(ore[0],true);assert.equal(selected[0].field,ore[0]);
const prey=spawn(6,3050,2140,1);const v=spawn(20,3050,2140,1);
cells[cell(prey.x,prey.y)]=0;worm={x:prey.x,y:prey.y,active:true,timer:2.66,eaten:false};
sandworm(.04);assert(!worm.eaten&&alive(prey));sandworm(.04);assert(worm.eaten&&!alive(prey)&&alive(v));
assert.equal(worm.prey.length,1);assert.equal(worm.prey[0].i,6);sandworm(2.6);assert(!worm.prey.length);
console.log('Mouse selection, order preservation, touch, attack, spice and wild worm capture passed');
`;
eval(code+qa+controlsQA);
const officersQA=`scale=1;
for(let faction=0;faction<4;faction++){
 options={...options,map:1,faction,spawn:0,worms:true,fog:false};setup();
 assert.equal(new Set(sides.map((s,t)=>officer(t).name)).size,4);
 assert(sides.every((s,t)=>teamUnits(t,24).length===1));
 let p=operative();assert.equal(officer().name,['Mara','Brakk','Cipher','Tarik'][faction]);
 let c=credits;buy(24);assert.equal(credits,c);assert.equal(queue.length,0);
 damage(p,p.hp+1);buy(24);buy(24);assert.equal(queue.length,1);assert.equal(credits,c-900);
 cancelJob(24);assert.equal(c,credits);
 buy(24);run(19);p=operative();assert(p);assert.equal(our(24).length,1);
 xTest: {
  // Flat isolated patch for predictable ability tests.
  cells.fill(0);walls.fill(0);blocked.fill(0);refresh=1e5;worm.next=1e5;
  p.order='idle';p.dest=null;p.x=3200;p.y=1930;selected=[p];p.angle=Math.PI/2;
  const q={x:p.x+130,y:p.y};
  aimSkill();assert.equal(mode,'skill');order(q,true);assert.equal(mode,null);assert.equal(remaining(0),0);
  if(faction===0){
   const friend=spawn(6,q.x,q.y),enemy=spawn(8,q.x+33,q.y+77,1);
   friend.hp=100;friend.dmg=0;enemy.hp=40;enemy.order='hold';p.dmg=0;
   aimSkill();order(q);run(6.2);assert.equal(friend.hp,280);assert.equal(enemy.hp,40)
  }else if(faction===1){
   p.dmg=0;let enemy=spawn(2,q.x,q.y,1);assert(skillProblem(p,p));assert(skillProblem(p,q));
   aimSkill();order(enemy);run(1);assert.equal(enemy.hp,enemy.max);run(1.3);assert.equal(enemy.hp,enemy.max-620)
  }else if(faction===2){
   let t=spawn(6,q.x,q.y,1),friend=spawn(7,q.x+42,q.y),foe=spawn(9,q.x,q.y+62,2);
   p.dmg=friend.dmg=foe.dmg=0;aimSkill();order(q);run(.75);
   assert(t.jamUntil>elapsed);assert(!foe.jamUntil&&!friend.jamUntil);run(6.2);assert(t.jamUntil<elapsed)
  }else{
   p.dmg=0;cells[cell(q.x,q.y)]=1;assert(skillProblem(p,q));cells[cell(q.x,q.y)]=0;
   const victims=[spawn(9,q.x,q.y,1),spawn(7,q.x-44,q.y,2),spawn(9,q.x+38,q.y)];
   let jet=spawn(20,q.x,q.y,1),safe=spawn(9,q.x,q.y+51,3);cells[cell(safe.x,safe.y)]=1;
   for(let u of [...victims,safe,jet]){u.order='hold';u.dmg=0}
   aimSkill();order(q);run(1);assert(victims.every(alive));assert(abilities[0].called);
   run(2.5);assert.equal(abilities[0].prey.length,3);assert(victims.every(u=>!alive(u)));assert(alive(p)&&alive(jet)&&alive(safe));assert.equal(statsLog.kills,2);
   run(2.3);assert(!abilities.length)
  }
  assert(remaining(0)>0);assert(!queueSkill(p,q));assert(!abilities.length);
  const before=remaining(0);damage(p,p.hp+1);credits=900;buy(24);run(18.1);assert(operative());assert.equal(remaining(0),Math.max(0,Math.ceil(sides[0].recharge-elapsed)));assert(before>18&&remaining(0)>0);
 }
}
options.worms=false;setup();let hero=operative();hero.dmg=0;let tank=spawn(7,hero.x+100,hero.y,1);
assert(queueSkill(hero,tank));run(1.2);assert(tank.slowUntil>elapsed);assert(!abilities.some(a=>a.called));
options.worms=true;setup();hero=operative();cells.fill(0);walls.fill(0);blocked.fill(0);hero.x=2512;hero.y=1930;
assert(queueSkill(hero,hero));run(3.65);assert(alive(hero));assert(dist(hero,{x:2512,y:1930})>90);
setup();hero=operative();cells.fill(0);walls.fill(0);blocked.fill(0);hero.x=2512;hero.y=1930;
assert(queueSkill(hero,{x:3012,y:1930}));run(1.5);assert(!abilities.length);run(2.5);assert(abilities.some(a=>a.called));
options.fog=true;setup();assert(!queueSkill(operative(),sides[1].hq));assert.equal(remaining(0),0);
console.log('Four commandos, unique production, cooldowns, casts, sand, retreat, friendly fire, fog and no-worm mode passed');
`;
eval(code+qa+officersQA);
eval(code+qa+part('function yardPlan(', 'const yardField=')+`scale=1;
let strikes=new Set();
for(let map=0;map<5;map++)for(let spawn=0;spawn<4;spawn++)for(let faction=0;faction<4;faction++){
 options={...options,map,spawn,faction,zoom:4,fog:true};setup();

 for(const b of structures){
  const id=skin(b.team)+' '+b.i;
  if((b.x-b.pad.half)%48||(b.y-b.pad.half)%48)strikes.add('align '+id);
  for(let i=-b.pad.half+12;i<b.pad.half;i+=24)for(let j=-b.pad.half+12;j<b.pad.half;j+=24)if(!rocky({x:b.x+i,y:b.y+j}))strikes.add('rock '+id+' '+map+' '+sides[b.team].corner)
  for(let u of bodies)if(u!==b&&(u.speed?touchesPad(u,b,u.r):padOverlap(b,u)))strikes.add('overlap '+id+' '+u.i);
  if(hasExit(b)){
   if(b.i===2||b.i===17){
    const r=b.i===2?31:14;
    for(const u of bodies)if(u.speed&&dist(door(b).stop,u)<u.r+r+4)strikes.add('occupied exit '+id+' by '+u.i)
   }
   if(!openLane(b))strikes.add('gate blocked by wall '+id);
   if(blocked[cell(door(b).approach.x,door(b).approach.y)])strikes.add('blocked approach '+id);
   for(let q of structures)if(q!==b&&!clearLane(b,q))strikes.add('gate '+id+' '+q.i);
  }
 }
 for(const p of bodies.filter(p=>p.speed))for(const u of bodies)if(p!==u&&u.speed&&dist(p,u)<p.r+u.r+3)strikes.add('unit '+skin(p.team)+' '+p.i+' '+u.i);
 const ft=faction===3?0:3;
 const centerX=(teamUnits(ft,1)[0].x+teamUnits(ft,2)[0].x)/2;
 const sietch=sides[ft].hq;
 const squad=bodies.filter(u=>u.team===ft&&u.speed&&u.i!==8);
 assert.equal(squad.length,ft?9:15);
 assert(structures.every(b=>b.pad.concrete===(b.team!==ft)));
 const before=blocked.slice();
 for(let t=0;t<4;t++){
  const home=structures.filter(p=>p.team===t);
  const slabs=yardPlan(home);
  if(t===ft){assert.equal(slabs.size,0);continue}
  assert(slabs.size>12&&slabs.size<160,'Invalid forecourt size '+slabs.size);
  assert.deepEqual(slabs,yardPlan(home));
  const ref=home.find(p=>p.i===1),fac=home.find(p=>p.i===2);
  for(let y=ref.y-48;y<=ref.y+48;y+=TILE)for(let x=ref.x+96;x<fac.x-72;x+=TILE)
   assert(slabs.has((y/TILE|0)*W/TILE+(x/TILE|0)),'Interior gap between factory and refinery');
  for(const [key,{x,y,edges}] of slabs){
   const q={x:(x+.5)*TILE,y:(y+.5)*TILE};
   assert.equal(key,y*W/TILE+x);
   assert(supported(q,{half:TILE/2}),'Apron escaped onto sand or cliff');
   assert(!home.some(p=>Math.abs(p.x-q.x)<p.pad.half&&Math.abs(p.y-q.y)<p.pad.half),'Duplicated pad');
   assert.equal(edges.length,4);
   if(slabs.has(key+1)&&x<W/TILE-1)assert(!edges[1]&&!slabs.get(key+1).edges[0]);
   if(slabs.has(key+W/TILE))assert(!edges[3]&&!slabs.get(key+W/TILE).edges[2])
  }
 }
 assert.deepEqual(before,blocked,'Walkable ground changed after painting');
 assert(structures.filter(b=>b.team===ft).every(b=>b.hp===b.max));
 const captain=teamUnits(ft,24)[0],rangers=teamUnits(ft,22);
 assert.equal(captain.x,centerX);
 assert.equal(rangers.length,8);
 assert.equal(rangers.reduce((sum,u)=>sum+u.x,0),captain.x*8);
 assert.equal(rangers.reduce((sum,u)=>sum+u.y,0),captain.y*8);
 for(const u of squad){
  assert(Math.abs(u.x-centerX)<=64&&u.y>sietch.y+100&&u.y<sietch.y+270,'Fremen courtyard '+u.i);
  assert(!walls[cell(u.x,u.y)]&&rocky(u))
 }
 if(faction===2){
  for(let [i,n] of [[0,1],[1,1],[2,1],[3,1],[4,2],[5,1],[6,2],[7,5],[8,1],[9,5],[17,1],[23,1],[24,1]])assert.equal(our(i).length,n);
  const ref=our(1)[0],truck=our(8)[0];
  assert(dist(truck,door(ref).stop)<.01);
  for([sw,sh] of [[940,650],[1550,913],[1245,582],[390,441]]){
   look(0);const top=(our(5)[0].y-70-cam.y)*scale+sh/2;
   if(top<20)strikes.add('cropped radar '+top+' '+sw+' '+spawn)
  }
 }
}
assert.deepEqual([...strikes],[]);
console.log('80 starts passed including footprints, walkable paving, Fremen exclusions, clear lanes, rosters and camera fit');
options={...options,faction:2,map:1,spawn:0,fog:false};setup();
const h=our(8)[0],ref=our(1)[0],gate=door(ref);
const west=our(4)[0],unit=our(7)[0];
const site=our(2)[0],exit=door(site).stop;
assert(!canPlace(3,snapped(gate.stop,3)));
assert(!canPlace(4,snapped(exit,4)));
assert(!canPlace(23,snapped(unit,23)));
unit.x=exit.x;unit.y=exit.y;buy(6);run(6.1);assert(queue[0].blocked&&our(6).length===2);
unit.x=unit.home.x;unit.y=unit.home.y;run(.1);
assert(our(6).length===3&&dist(our(6).at(-1),exit)<12);
unit.x=west.x;unit.y=west.y;keepOffPads(unit);assert(!touchesPad(unit,west,unit.r));
h.x=ref.x-125;h.y=ref.y-120;h.carry=LOAD;h.depart=null;h.path=null;h.returning=true;
let docked=false;for(let j=0;j<500;j++){
 tick(.05);
 for(const b of structures)assert(!touchesPad(h,b,h.r),'harvester clipped '+b.i);
 if(statsLog.spice){
   assert(dist(h,gate.stop)<1);assert(Math.abs(wrap(h.angle-gate.angle))<.01);docked=true;break
 }
}assert(docked);
console.log('Blocked release, lane reservations and rear-to-front refinery docking passed');

`);

const skirmish=`
scale=1;
options.fog=false;setup();
const mock=Buffer.alloc(149);mock.writeUInt32LE(33);mock.write('TANK.WAV',4);mock.write('RIFF',37);mock.writeUInt32LE(104,41);mock.write('WAVE',45);assert.equal(wavEntries(mock,'Sound.RS')[0].name,'TANK.WAV');
assert.equal(wavEntries(mock.subarray(0,100),'Sound.RS').length,0);

const aud=Buffer.alloc(22);aud.writeUInt16LE(22050);aud.writeUInt32LE(10,2);aud.writeUInt32LE(8,6);aud[10]=2;aud[11]=99;aud[12]=2;aud[14]=8;aud.writeUInt32LE(0xdeaf,16);aud[20]=0x47;aud[21]=0xad;
let decoded=Buffer.from(audToWav(aud));assert.equal(decoded.length,52);assert.equal(decoded.readUInt32LE(24),22050);assert.equal(decoded.readInt16LE(44),11);assert.throws(()=>audToWav(aud.subarray(0,21)));
const bird=spawn(20,750,700);airStep(bird,1);assert(altitude(bird)>52);assert.equal(pickUnit(projected(bird)),bird);bird.angle+=1;airStep(bird,.13);assert(bird.bank>.25);selected=[bird];order({x:770,y:413},true);assert.equal(bird.dest.y,490);
console.log('Aircraft selection and local effects samples passed');
for(let map=0;map<5;map++)for(let f=0;f<4;f++){
 // Time the full return trip without a wild worm removing a loaded miner.
 // The following isolated bait scenario explicitly exercises capture.
 options={...options,map,faction:f,spawn:f,fog:true,worms:false};setup();
 assert(visible(sides[0].hq));assert(!visible(sides[1].hq));
 assert.equal(new Set(names).size,4);assert(power().ok);
 assert.equal(ore.filter(o=>walls[cell(o.x,o.y)]).length,0);
 const hp=sides[f===3?0:3].hq,silos=teamUnits(hp.team,23);
 assert.equal(silos.length,2);assert.equal(silos[0].x+silos[1].x,2*hp.x);assert.equal(silos[0].y,silos[1].y);assert.equal(hp.size,148*1.3);
 for(let t=0;t<4;t++)for(let target of sides)if(t!==target.hq.team){
  let path=route(teamUnits(t,8)[0],target.hq,125);
  assert(path.length&&dist(path.at(-1),target.hq)<126,'bad path '+[map,f,t,target.hq.team]);
 }
 for(let p of structures)for(let q of structures)if(p!==q)assert(dist(p,q)>p.r+q.r,'overlap '+[map,f,p.i,q.i]);
 let initial=credits;buy(3);buy(6);assert(construction&&queue.length);cancelJob(6);cancelJob(3);assert.equal(credits,initial);
 buy(3);buy(7);run(6);assert.equal(construction.left,0);assert.equal(our(7).length,f===2?6:3);
 let target;
 for(let i=48;i<W&&!target;i+=48)for(let j=48;j<H;j+=48)if(canPlace(3,{x:i,y:j})){target={x:i,y:j};break}
 assert(target,'No reactor spot '+[map,f]);
 assert(!canPlace(3,{x:target.x+1,y:target.y}));
 order(target);assert(!construction);let reactor=our(3).at(-1);
 damage(reactor,100);let c=credits;service('repair',reactor);run(2.1);
 assert.equal(c-credits,50);assert.equal(reactor.hp,reactor.max);
 service('upgrade',reactor);assert.equal(reactor.power,-150);let balance=credits;service('sell',reactor);assert.equal(credits,balance+250);
 for(let j=0;j<65&&statsLog.spice<(f===2?350:700);j++)run(1);assert(statsLog.spice>=(f===2?350:700),'mining '+[map,f,statsLog.spice]);console.log('Map',map,names[0],'spice',statsLog.spice);
}
options.fog=false;options.worms=false;setup();worm.next=0;run(3);assert(!worm.active);
options.worms=true;let wormBait=spawn(7,3160,2250);cells[cell(wormBait.x,wormBait.y)]=0;run(.1);assert(worm.active);run(8);assert(!worm.active);assert(worm.eaten);

for([sw,sh] of [[1111,706],[3840,1080],[390,754],[1920,950]])for(let z of [3,4,5]){
 options.zoom=z;zoom(.001);let limit=Math.max(sw/W,sh/H)*z;
 assert(Math.abs(scale-limit)<.0001&&sw/scale<=W/z+.01&&sh/scale<=H/z+.01);
 zoom(2);let was=scale;strategic();assert(Math.abs(scale-limit)<.0001);strategic();assert(Math.abs(scale-was)<.001);
 zoom(100);assert.equal(cam.z,16);zoom(.00001);assert(Math.abs(scale-limit)<.0001)
}
assert.equal(MAPS.length,5);assert.deepStrictEqual(houseNames,['Atreides','Harkonnen','Ordos','Fremen']);
for(let faction=0;faction<4;faction++){
 options.faction=faction;setup();
 let ids=productionTabs.flatMap(({slots})=>slots.map(i=>spriteId(skin(0),i)));
 assert.equal(new Set(ids).size,16);for(let i of ids)assert(tabFor(i)>=0);
 assert.equal(tabFor(24),2);assert.equal(tabFor(20),3);
 assert.equal(titleFor(3),['Dynamos','Turbines','Windtrap','Windcatcher'][faction]);
 let building=our(2)[0],barracks=our(17)[0];assert.equal(worksState(building).amount,0);
 buy(6);run(.5);assert(worksState(building).amount>0);cancelJob(6);assert.equal(worksState(building).amount,0);
 buy(6);assert.equal(queue[0].i,6);run(1);assert(queue[0].left<6&&worksState(building).amount>0&&worksState(barracks).amount===0);
 run(5.2);assert(building.released>5);assert.equal(queue.length,0);assert(worksState(building).exit>0);
 buy(faction===3?22:9);run(1);assert(worksState(barracks).amount>0);run(2.3);assert(barracks.released>6);assert.equal(worksState(building).exit,0);
}
setup();sides[0].hq.hp=0;run(.15);assert(finished&&!sides[0].live);
console.log('All four catalogs, factory and barracks events, camera bounds and map counts passed');

`;
eval(code+qa+skirmish);

// The final assault sends the tank and scout escort with four or more launchers.
for(const scenario of [
 "setup();scale=1;\nconsole.log('Field cells',ore.length,'cliff',ore.filter(o=>walls[cell(o.x,o.y)]).length);\nfor(let a=0;a<32;a++){\n const u=spawn(8,3060,2255);u.angle=0;let q={x:u.x+Math.sin(a*Math.PI/16)*105,y:u.y-Math.cos(a*Math.PI/16)*105};\n for(let j=0;j<120;j++){\n  let x=u.x,y=u.y;if(move(u,q,.033))break;\n  if(dist(u,{x,y})>.01){\n   let t=facing(u.angle)*Math.PI/16;\n   let error=Math.abs(wrap(Math.atan2(u.x-x,y-u.y)-Math.atan2(Math.sin(t),Math.cos(t)*.819)));\n   assert(error<.122,'bad movement angle '+error)\n  }\n }\n assert(dist(u,q)<8,'could not travel in direction '+a);\n bodies.pop()\n}\nconsole.log('32 bearings passed');\nfor(let i of [0,1,2,3]){\n let p=teamUnits(i,8)[0];for(let k of [0,1,2,3])if(i!==k){\n let path=route(p,sides[k].hq,125);\n assert(path.length&&dist(path.at(-1),sides[k].hq)<125,'bad path '+i+' '+k)\n }}\nconsole.log('12 routes passed');\n",
 "setup();scale=1;let misses=0;\nfor(let t=0;t<4;t++)for(let j=0;j<4;j++)if(t!==j){let p={...teamUnits(t,8)[0]},q=sides[j].hq;for(let i=0;i<4000&&dist(p,q)>119;i++){elapsed+=.05;move(p,q,.05,118)}console.log(t,j,dist(p,q));if(dist(p,q)>119)misses++}\nassert(!misses);\n",
 "setup();scale=1;\nlet trials=0,runFrames=new Set(),fireFrames=new Set(),readyFrames=new Set();\nfor(let team=0;team<4;team++)for(let n=0;n<16;n++){\n let x=3060,y=2255,a=Math.PI/8*n,u=spawn(team===3?22:9,x,y,team),q={x:x+Math.sin(a)*122,y:y-Math.cos(a)*122};\n for(let i=0;i<250;i++){\n  elapsed+=1/60;\n  let prev={x:u.x,y:u.y},step=u.step;\n  if(move(u,q,1/60))break;\n  if(dist(prev,u)>.001){\n    assert(Math.abs(wrap(a-u.angle))<.06);\n    assert(legFrame(u)>=0&&legFrame(u)<16);runFrames.add(legFrame(u));\n    if(step!=null)assert(Math.abs(((u.step-step+1)%1)*(36*u.size*1.94*4.55/216)-Math.hypot(u.x-prev.x,(u.y-prev.y)/.683))<.001);\n  }\n }\n assert(dist(u,q)<7);trials++;bodies.pop();elapsed+=.1;\n for(let i=0;i<160;i++){elapsed+=.02;readyFrames.add(legFrame(u))}\n u.firing=true;u.shot=elapsed;\n for(let i=0;i<40;i++){elapsed+=.01;fireFrames.add(legFrame(u))}\n}\nconsole.log('run trials',trials,'frames',runFrames.size,fireFrames.size,readyFrames.size);\nassert(runFrames.size===16&&fireFrames.size===5&&readyFrames.size===4);\nsetup();scale=1;\nlet troops=our(9);selected=troops;let q={x:W-368,y:H-912};\norder(q,true);run(11);console.log(troops.map(u=>[u.order,Math.round(dist(u,q)),Math.floor(elapsed-u.walk)]));\nlet b=spawn(9,3000,2220),r=spawn(9,3080,2220,1);\nrun(1);assert(b.firing&&r.firing&&b.hp<b.max&&r.hp<r.max);console.log('shots',b.shot,r.shot,b.hp,r.hp);\ndamage(b,100);assert(fx.find(x=>x.type==='fallen'&&x.p===b));console.log('fall ok')\n",
 "setup();scale=1;\nfor(let i=0;i<165&&!finished;i++){\n if(our(8).length<3&&queue.length<2)buy(8);\n else if(credits>=520&&queue.length<3)buy(18);\n if(i%2===1){\n selected=[...our(18),...our(6),...our(7)];\n const enemy=[3,2,1].find(t=>sides[t].live);if(our(18).length>=4)order(sides[enemy].hq,true);\n }run(5);if(i%10===0)console.log(i*5,statsLog.spice,our(18).length,sides.map(s=>s.hq.hp),our(8).length)\n}\nconsole.log('end',elapsed,sides.map(s=>s.live))\n\nassert(finished&&sides[0].live);"
])eval(code+qa+'options={...options,map:0,faction:0,fog:false};'+scenario);
// A single deterministic clock drives both the visible wheel and its shadow.
const turnAt=Function(part('function windAngle','function drawWindcatcher')+';return windAngle')();
for(const [x,y] of [[107,370],[255,930],[3011,2000],[5000,3900]]){
 for(let t=0;t<60;t+=1/30){
  const first=turnAt(t,x,y),next=turnAt(t+1/30,x,y),speed=30*(next-first);
  assert.strictEqual(first,turnAt(t,x,y));
  assert(speed>.2&&speed<.75,'sail rotation reversed or jumped')
 }
}
const song=fs.readFileSync('dist/fx/score.wav'),header=song.indexOf('data');
assert(header>=36&&song.readUInt32LE(header+4)/song.readUInt32LE(28)>50);
const mixing=Function('score','state','document',
 'let {sound,inMenu,menuMusic,started,scoreMuted,scoreGain,modal,book,finished}=state;'+
 part('function musicState()', 'function changeScore(')+'musicState()');
const audio={paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
const state={sound:true,inMenu:true,menuMusic:false,started:false,scoreMuted:false,scoreGain:.21,modal:{},book:{}};
for(const [fields,audible] of [[{},false],[{menuMusic:true},true],[{inMenu:false,started:true},true],[{sound:false},false],[{sound:true,scoreMuted:true},false],[{scoreMuted:false},true],[{modal:{open:true}},false],[{modal:{}},true],[{finished:true},false]]){
 Object.assign(state,fields);mixing(audio,state,{hidden:false});assert.equal(!audio.paused,audible)
}
mixing(audio,{...state,finished:false},{hidden:true});assert(audio.paused);
console.log('Windcatcher speed, time consistency and included score playback states passed');
