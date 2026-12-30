// Run from the repository root with an output filename outside dist.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const output=process.argv[2];
if(!output||!output.endsWith('.html')||path.resolve(output).startsWith(path.resolve('dist')+path.sep))
 throw Error('Usage: node tools/export.cjs ../Sunrift-Skirmish.html');
const mime={png:'image/png',webp:'image/webp',wav:'audio/wav',ttf:'font/ttf'};
const assets=new Set(),scripts=[];
let html=fs.readFileSync('dist/index.html','utf8').replace(/<script src="([\w-]+\.js)(?:\?rev=[\w-]+)?"><\/script>/g,(_,f)=>{
 const code=fs.readFileSync('dist/'+f,'utf8');
 scripts.push(f);
 return '<script>'+code+'\n</script>'
});
html=html.replace(/'((?:maps\/|art\/|fx\/)?[\w-]+\.(webp|png|wav|ttf))'/g,(_,file,ext)=>{
 if(!mime[ext])throw Error('Unknown asset type for '+file);
 assets.add(file);
 return "'data:"+mime[ext]+";base64,"+fs.readFileSync('dist/'+file).toString('base64')+"'"
});
const art=require('../dist/visuals.js');
for(const file of [...art.atlases,...art.harvester.src,art.paving.src,...Object.values(art.assets).map(a=>a.src).filter(Boolean),'art/armor.webp'])
 if(!assets.has(file))throw Error('Missing embedded image '+file);
if(!scripts.includes('visuals.js')||scripts.at(-1)!=='game.js'||html.includes('<script src=')||assets.size<34)
 throw Error('Incomplete bundle');
const source=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
if(source.length!==scripts.length)throw Error('Script count changed');
new vm.Script(source.join('\n'));
fs.writeFileSync(output,html);
console.log(scripts.length+' scripts, '+assets.size+' embedded files, '+fs.statSync(output).size+' bytes');
