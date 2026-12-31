// Optional one-time data import. The game has no JS runtime or external dependencies.
// Use with the trusted Sunrift source tree. No browser environment is required.
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const source = path.resolve(process.argv[2] || path.join(__dirname,"../../sunrift-basin/dist"));
process.chdir(path.resolve(__dirname,".."));
for(const dir of ["data","art","fx","maps"]) fs.mkdirSync(dir,{recursive:true});
const read = f => fs.readFileSync(path.join(source,f),"utf8");
const copy = (f,to=f) => fs.copyFileSync(path.join(source,f),to);
const js = read("game.js");
function literal(from,end,expr){
 const start=js.indexOf(from), stop=js.indexOf(end,start+from.length);
 if(start<0||stop<0) throw Error("Missing "+from);
 return vm.runInNewContext(js.slice(start,stop)+"\n;"+expr, {}, {timeout:1000});
}
const stats=literal("const stats=[","const houseNames=","stats");
const names=literal("const aliases=[","const titleFor=","aliases");
const pads=literal("const BUILDING_SPECS=","function foundationFor","BUILDING_SPECS");
const officers=literal("const officers=","const officer=","[...officers,quietDesert]");
const phrases=literal("const phrases=","let talk=","phrases");
const maps=vm.runInNewContext(read("maps.js")+";MAPS");
const art=vm.runInNewContext(read("visuals.js")+";SunriftArt");
const json=(f,data)=>fs.writeFileSync("data/"+f+".json",JSON.stringify(data,null,2)+"\n");
const roles=stats.map((a,id)=>!a?null:{
 name:a[0],size:a[1],health:a[2],cost:a[3],speed:a[4],reach:a[5],damage:a[6],delay:a[7],power:a[8],
 pad:pads[id]||null,slot:art.slot[id]??-1,profiles:names.map((_,h)=>art.profile(h,id)),
 labels:names.map((n,h)=>id===24?officers[h].name:n[id]||a[0])
});
json("lights",literal("const facadeSites=","const facadeCore=","facadeSites"));
json("roster",roles);
json("officers",officers);
json("phrases",phrases);
json("maps",maps.map(({grid,src,thumb,...meta},i)=>{
 if(Buffer.from(grid,"base64").length!==256*192)throw Error(src);
 fs.writeFileSync("data/terrain"+i+".txt",grid);
 copy(src,"maps/"+i+".webp");copy(thumb);
 return meta;
}));
for(const name of [...art.atlases,...art.harvester.src,...Object.values(art.assets).map(x=>x.src).filter(Boolean),
 ...["armor","breach","patrol","commandos","officers","silos","shared","paving","siege"].map(n=>"art/"+n+".webp"),
 "basin.ttf","maps/horizon.webp"])copy(name);
for(const f of fs.readdirSync(path.join(source,'fx')))if(f.endsWith(".wav"))copy("fx/"+f);
console.log(maps.map(x=>x.name),roles.filter(Boolean).length,officers.map(o=>o.skill));
