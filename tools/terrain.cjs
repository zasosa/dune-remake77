// From repo root, run node tools/terrain.cjs [map index]. Requires sharp and c++17.
'use strict';
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {execFileSync}=require('node:child_process'),sharp=require('sharp');
const maps=Function(fs.readFileSync('dist/maps.js','utf8')+';return MAPS')();
const args=process.argv.slice(2);
const indices=args.length?args.map(Number):maps.map((_,i)=>i);
async function bake(){
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'sunrift-land-'));
 try{
  const source=await sharp('tools/strata.webp').removeAlpha().raw().toBuffer();
  if(source.length!==1200*1200*3)throw Error('Expected a 1200px square material sheet');
  fs.writeFileSync(path.join(cwd,'source.bin'),source);
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O3',path.resolve('tools/desert.cpp'),'-o','bake'],{cwd});
  for(const i of indices){
   const map=maps[i],grid=Buffer.from(map.grid,'base64');
   if(grid.length!==256*192||grid.some(v=>v>3))throw Error('Invalid navigation grid');
   fs.writeFileSync(path.join(cwd,'grid.bin'),grid);
   execFileSync('./bake',[String(i)],{cwd});
   const buf=fs.readFileSync(path.join(cwd,'world.bin'));
   if(buf.length!==6144*4608*3)throw Error('Incomplete terrain');
   const world=()=>sharp(buf,{raw:{width:6144,height:4608,channels:3}});
   await world().webp({quality:88,effort:5}).toFile('dist/'+map.src);
   await world().resize(768).webp({quality:87}).toFile('dist/'+map.thumb);
   console.log(map.name,fs.statSync('dist/'+map.src).size);
  }
 }finally{fs.rmSync(cwd,{recursive:true,force:true})}
}
bake().catch(err=>{console.error(err);process.exitCode=1});
