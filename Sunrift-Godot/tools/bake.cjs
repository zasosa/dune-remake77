// Optional texture bake from the original art recipes. Requires @napi-rs/canvas.
const {createCanvas:canvas,loadImage}=require("@napi-rs/canvas");
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../../sunrift-basin/dist'));
process.chdir(path.resolve(__dirname,'..'));
const js=fs.readFileSync(path.join(root,'game.js'),'utf8');
const art=vm.runInNewContext(fs.readFileSync(path.join(root,'visuals.js'),'utf8')+";SunriftArt");
const clip=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)+1));
const save=(name,c)=>fs.writeFileSync('art/'+name+'.png',c.toBuffer("image/png"));
(async()=>{
const lib=vm.runInNewContext([
 'let catchBase,catchWheel,catchShade; const TILE=48; const pads=new Map();',
 clip('function seeded','function groundGrain'),clip('function padMaterial','function yardPlan'),
 clip('const yardField=','const yardCache='),clip('function rigWindcatcher','function windAngle'),
 clip('function aircraft','// Unit 24'),
 '({hdOre,pavement,apronTile,aircraft,mill(a){rigWindcatcher(a);return [catchBase,catchWheel]}})'
].join("\n"),{canvas,SunriftArt:art,pavementSheet:await loadImage('art/paving.webp'),
texturePyramid:()=>{},clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),altitude:()=>0,skin:()=>3,halo:()=>{}});
const roles=JSON.parse(fs.readFileSync("data/roster.json"));
const crops={};
const sheets={};
for(const file of [...art.atlases,"art/silos.webp","art/blue-intakes.webp","art/foundry.webp","art/officers.webp","art/shared.webp"])sheets[file]=await loadImage(file);
for(let h=0;h<4;h++){
 for(const k of [0,1,2,3,4,5,15,16,17,23,9,22,20,24,21]){
  const style=art.profile(h,k),q=k===21?15:roles[k].slot;
  let key=style.src||(k===24?'art/officers.webp':k===23?'art/silos.webp':art.atlases[h]);
  const a=sheets[key];
  let [x,y,w,b]=style.src?[0,0,a.width,a.height]:k===23?[h*256,0,256,256]:k===24?[h%2?600:0,Math.floor(h/2)*627,h%2?654:600,627]:[q%4*512,Math.floor(q/4)*512,512,512];
  const c=canvas(w,b),g=c.getContext('2d');
  g.drawImage(a,-x,-y);
  const crop=art.bounds([g.getImageData(0,0,w,b).data],w,b,{alpha:150});
  crops[h+':'+k]=[key,x+crop.x,y+crop.y,crop.width,crop.height];
  if(k===3&&h===3){
   const [tower,wheel]=lib.mill(c);
   save("mast",tower);save("rotor",wheel);
   crops['3:3']=['art/mast.png',0,0,300,450];
  }
 }
}
fs.writeFileSync("data/frames.json",JSON.stringify(crops,null,2));
const dragon=canvas(8*192,4*192),fly=dragon.getContext('2d');
for(let i=0;i<32;i++){
 fly.save();fly.translate((i%8+.5)*192,(Math.floor(i/8)+.5)*192);fly.scale(1.7,1.7);
 lib.aircraft(fly,{angle:0,team:3,x:0,y:0,size:90,beat:2*Math.PI*i/32},false);fly.restore()
}
save("dragon",dragon);
for(let i=0;i<3;i++)save("ore"+i,lib.hdOre({x:100+i*377,y:120,r:165}));
const deck=canvas(1152,1152),g=deck.getContext("2d");
for(let h=0;h<3;h++){
 for(let n=1;n<=3;n++){
  g.drawImage(lib.pavement(n,h,0),[0,0,192,576][n],0);
 }
 for(let j=0;j<6;j++)for(let i=0;i<12;i++){
  const mask=(12*j+i)%16;
  g.drawImage(lib.apronTile({x:i+55,y:j+34,edges:[1,2,4,8].map(b=>mask&b)},h),i*96,576+j*96);
 }
 save("deck"+h,deck);g.clearRect(0,0,1152,1152)
}
})().catch(e=>{console.error(e);process.exitCode=1})
