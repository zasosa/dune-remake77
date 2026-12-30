#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
using namespace std;
constexpr int W=6144,H=4608, M=1537,N=1153,T=600;
float deck[N][M],crag[N][M],drift[N][M];
unsigned char tex[2*T][2*T][3],row[W][3],surface[192][256];
float randxy(int x,int y){
 uint32_t a=uint32_t(x)*1597334677u+uint32_t(y)*3812015801u; a=(a^(a>>16))*0x7feb352d;a=(a^(a>>15))*0x846ca68b;return float(a^(a>>16))/2147483648.f-1;
}
float mix(float a,float b,float k){return a+(b-a)*k;}
float sat(float a){return max(0.f,min(1.f,a));}
float sm(float t){t=sat(t);return t*t*(3-2*t);}
float noise(float x,float y,float d){x=x/d+123;y=y/d+98;int a=floor(x),b=floor(y);float u=sm(x-a),v=sm(y-b);return mix(mix(randxy(a,b),randxy(a+1,b),u),mix(randxy(a,b+1),randxy(a+1,b+1),u),v);}
float get(float a[N][M],float x,float y){x=clamp(x*.25f,0.f,M-1.001f);y=clamp(y*.25f,0.f,N-1.001f);int i=x,j=y;return mix(mix(a[j][i],a[j][i+1],x-i),mix(a[j+1][i],a[j+1][i+1],x-i),y-j);}
// Crossfade the source borders without changing the direction of the sun.
struct Patch {
 int u,v,ox,oy;float f,g;
 Patch(int x,int y,int x0,int y0){
  u=((x%500)+500)%500;v=((y%500)+500)%500;
  f=sm(1-u/86.f);g=sm(1-v/86.f);
  u+=x0+6;v+=y0+6;ox=f?u+500:u;oy=g?v+500:v;
 }
 float at(int k){return mix(mix(tex[v][u][k],tex[v][ox][k],f),mix(tex[oy][u][k],tex[oy][ox][k],f),g);}
};
struct Seam{float edge,seed,facet;};
Seam seam(float x,float y,float step){
 float a=x/step+20,b=y/step+20;
 float best=1e6,second=1e6,seed=0,facet=0;
 for(int j=int(b)-1;j<=int(b)+1;j++)for(int i=int(a)-1;i<=int(a)+1;i++){
  float u=a-i-.5-.43*randxy(i,j),v=b-j-.5-.43*randxy(j,i+925);
  float d=u*u+v*v;
  if(d<best){second=best;best=d;seed=randxy(i+85,j-159);facet=u*.5+v*.8;}
  else if(d<second)second=d;
 }
 return {step*(sqrt(second)-sqrt(best))*.6f,seed,facet};
}

// Build the relief from the shipped navigation data. The renderer never
// writes the grid. Each sample in it is at the centre of a 24-unit square.
constexpr int X=W/24,Y=H/24;
float field[4][Y][X];
void contours(int type,float out[N][M]){
 for(int j=0;j<Y;j++)for(int i=0;i<X;i++){
  bool inside=surface[j][i]==type;
  float d=12;
  for(int b=max(0,j-12);b<=min(Y-1,j+12);b++)for(int a=max(0,i-12);a<=min(X-1,i+12);a++)
   if((surface[b][a]==type)!=inside)d=min(d,hypotf(a-i,b-j));
  field[type][j][i]=(inside?1:-1)*(d-.5f)*24;
 }
 auto at=[&](int u,int v){return field[type][clamp(v,0,Y-1)][clamp(u,0,X-1)];};
 for(int j=0;j<N;j++)for(int i=0;i<M;i++){
  float x=i*4,y=j*4;
  float u=i/6.f-.5f,v=j/6.f-.5f;
  int a=floor(u),b=floor(v);
  u-=a;v-=b;
  auto value=[&](int a,int b){return mix(mix(at(a,b),at(a+1,b),u),mix(at(a,b+1),at(a+1,b+1),u),v);};
  float z=value(a,b)*.64f+.09f*(value(a-1,b)+value(a+1,b)+value(a,b-1)+value(a,b+1));
  out[j][i]=z+noise(x,y,24)*6+noise(y+235,x,13)*3;
 }
}
static float Z[H][W],Albedo[H][W],Bed[H][W];
inline float z(int x,int y){return Z[clamp(y,0,H-1)][clamp(x,0,W-1)];}
// A stepped sandstone table, broken into blocks and interspersed with
// ramps of wind-deposited sand. Only the high ridges are impassable.
void sculpt(){
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float r=get(deck,x,y),c=get(crag,x,y),depth=0,bed=0,stone=0;
  float large=noise(x+630,y,91);
  float crest=sm((large+.35f+noise(y,x,42)*.52f)*1.58f);
  if(c>-69||abs(r)<75){
   float a=noise(x,y,7),b=noise(y,x,17),q=noise(x,y,3);
   float u=x+y*.25f+4*b+1.4f*a,v=1.3f*y+.08f*x+4*noise(x,y,23)+.8f*q;
   Seam big=seam(u,v,73),small=seam(u+261,v,23),pebble=seam(u,v+480,7.5f);
   float fault=sm(big.edge/3.1f),joint=sm(small.edge/1.9f);
   float step=c+big.seed*12+small.seed*5+a*1.5f;
   float toe=sm((step+10)/16);
   float peak=sm((c-2)/91);
   float cliff=toe*(23+12*big.seed-8*big.facet+crest*5+peak*(32+large*11));
   cliff+=sm((step-16)/8)*10+sm((step-57)/13)*9;
   float cut=abs(r-4+big.seed*5)+small.seed*7+a*2.5f;
   float lip=sm((14+crest*15-cut)/13)*sm((crest+.35f*big.seed+.15f*small.seed)*1.6f);
   float ledge=lip*(6+big.seed*5+crest*14-6*big.facet);
   float mass=max(lip,toe);
   float bits=sm((max(c+47,43-abs(r))+b*10)/22);
   float gravel=bits*sm((pebble.seed-.39f)*3)*sm(pebble.edge/1.3f)*(2+pebble.seed+pebble.facet);
   float rubble=bits*sm((small.seed+.47f*large-.64f)*4)*joint*(6+small.seed*4-4*small.facet);
   float face=mass*(small.seed*4-small.facet*3-8*(1-fault)-4*(1-joint)+a*1.3f+q*.5f);
   depth=max(0.f,max(max(cliff,ledge)+face,rubble)+gravel*(.93f-.8f*mass));
   stone=sat(max(mass,sat((rubble+gravel)/1.85f)));
   bed=stone*(.17f*big.seed+.09f*small.seed+.033f*a-.06f*big.facet-.095f*(1-fault));
  }
  Z[y][x]=depth*sm((H-1-y)/90.f);
  Albedo[y][x]=stone;Bed[y][x]=bed;
 }
}
float sun(int x,int y,float h){
 float shadow=0;
 for(int k:{2,4,7,11,16,22,31,42,56,75,95,119})
  shadow=max(shadow,sat((z(x-k,y-int(.46f*k))-h-.74f*k)/(3+.11f*k)));
 return 1-shadow*.35f;
}
struct RGB {float v[3];};
static RGB image[H][W];
constexpr float kPitch=.69f;
int main(int argc,char**argv){
 if(argc!=2)return 1;
 int map=atoi(argv[1]);
 auto read=[](const char* path,void* buf,size_t size){
  FILE* f=fopen(path,"rb");
  if(!f||fread(buf,1,size,f)!=size)exit(2);
  fclose(f);
 };
 read("grid.bin",surface,sizeof surface);read("source.bin",tex,sizeof tex);
 contours(1,deck);contours(2,crag);contours(3,drift);
 sculpt();
 const float sandBase[]={233,183,120},soilBase[]={185,112,72},stoneBase[]={199,123,81};
 const float palette[][3]={{1.02,1.015,1.015},{1,1,1},{1.026,1.055,1.04},{.91,.944,1.13},{1.015,.95,.89}};
 // Scan from back to front, projecting each vertical column into screen
 // space. Interpolate steep faces rather than stretching the top texture.
 for(int x=0;x<W;x++){
  int last=-1;float prev=0;RGB prevRGB{};
  for(int y=0;y<H;y++){
   float r=get(deck,x,y),c=get(crag,x,y),d=sm((get(drift,x,y)+81)/180);
   float h=z(x,y),stone=Albedo[y][x],bed=Bed[y][x],fine=randxy(x,y);
   float a=noise(x,y,11),b=noise(x,y,51),j=noise(y,x,127),v=noise(y+32,x,4);
   float D=x+.37f*y+41*j+9*b;
   float e=noise(D,1.55f*y,95),wide=noise(x,y,321);
   float tongue=noise(.37f*x,.5f*x+y,39)+noise(.45f*x,.5f*x+y,15)*.41f;
   float shore=sm((r+65+25*tongue)/110);
   float cover=sm(.64f+(r+27*tongue+13*b+7*a+5*v+3*fine)/65);
   float sand=1-cover*(1-.44f*sm((tongue+.48f*j+.28f*a+.19f*v-.5f)*1.85f));
   float dunes=d*sm((-max(r,c)-12)/90);
   float line=.71f*(x+.55f*y+5*b+19*j+8*e+.32f*a)+1.5f*noise(x,y,24);
   float waves=(sin(line)+.34f*sin(2*line+.5f))*sm((noise(y,x+260,83)+.18f)*1.6f)*8.2f;
   float grain=fine*(4+5*shore)+3*v+1.8f*a;
   Patch beach(x+.23f*y+12*j,y-.23f*x+11*b,0,0);
   Patch sea(.79f*x+.07f*y+j*16,.75f*y-.1f*x+14*e,T,0);
   Patch earth(x*1.13f+.17f*y+j*5,1.12f*y-.16f*x+b*4,0,T);
   Patch rock(1.62f*x+.3f*y+j*5,1.62f*y-.28f*x+b*4,T,T);
   float shade=(c>-145||abs(r)<148)?sun(x,y,h):1;
   float slopeX=(z(x+1,y)-z(x-1,y))*.32f+(z(x+3,y)-z(x-3,y))*.06f;
   float slopeY=(z(x,y+1)-z(x,y-1))*.32f+(z(x,y+3)-z(x,y-3))*.06f;
   float diffuse=(.71f+.58f*slopeX+.39f*slopeY)/sqrt(1+slopeX*slopeX+slopeY*slopeY);
   float occlusion=0;
   if(stone>0){
    for(int k:{3,9,23})occlusion+=sat(((z(x+k,y)+z(x-k,y)+z(x,y+k)+z(x,y-k))*.25f-h)/k);
   }
   float light=(.55f+.64f*max(0.f,diffuse))*(1-.118f*occlusion);
   RGB base,cap;
   for(int i=0;i<3;i++){
    float cc=beach.at(i)-(i==0?239:i==1?164:100);
    float face=sea.at(i)-(i==0?218:i==1?140:72);
    float tan=sandBase[i]+mix(cc*.88f,face*.98f,dunes)+waves*(.85f-.39f*dunes)+wide*5+b*2+j*4;
    float floor=soilBase[i]+(earth.at(i)-(i==0?173:i==1?96:51))*.74f+5*wide+7*e+4*j;
    float stoneColor=stoneBase[i]+(rock.at(i)-(i==0?188:i==1?144:102))*.60f;
    base.v[i]=(mix(floor,tan,sand)+grain)*shade;
    cap.v[i]=mix(base.v[i],(stoneColor*(1+bed)+grain)*light*shade,stone);
   }
   int top=max(0,y-int(h*kPitch+.5f));
   for(int k=last+1;k<top;k++){
    float t=float(k-last)/(top-last);
    float alt=mix(prev,h,t);
    float stratum=(alt+.13f*x+b*4)*.75f;
    float layer=sin(stratum)*.039f-.095f*sm((cos(stratum*.51f)-.77f)*5);
    float face=.78f+.075f*a+.064f*v+layer+.075f*randxy(x,k)+bed;
    for(int i=0;i<3;i++)
      image[k][x].v[i]=mix(mix(prevRGB.v[i],cap.v[i],t),
       (stoneBase[i]-(i?15:0))*face*(.79f+.21f*shade)*(.78f+.22f*sat(alt/15)),sm((top-last-1)/6.f));
   }
   image[top][x]=cap;
   last=top;prev=h;prevRGB=cap;
  }

 }
 FILE *fp=fopen("world.bin","wb");if(!fp)return 3;
 for(int y=0;y<H;y++){
  for(int x=0;x<W;x++)for(int i=0;i<3;i++)row[x][i]=clamp(image[y][x].v[i]*palette[map][i]+(map==3?5:0),0.f,255.f);
  fwrite(row,1,sizeof row,fp);
 }
 fclose(fp);
}
