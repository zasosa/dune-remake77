#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
using namespace std;
constexpr int W=6144,H=4608, M=1537,N=1153,T=600;
float deck[N][M],crag[N][M],drift[N][M],heightmap[N][M];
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
static float zbuf[H][W],albedo[H][W];
void buildStone(){
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float r=get(deck,x,y),c=get(crag,x,y);
  float a=noise(x,y,7),b=noise(y,x,16),q=noise(x,y,4);
  float height=sm((r+8+2*a)/16)*12,stone=0;
  if(c>-48||abs(r)<32){
    float dx=x+y*.22f+5*b+1.4*a,dy=y*1.39f+noise(x,y,26)*8+q;
    Seam m=seam(dx,dy,71),s=seam(dx+410,dy,31),t=seam(dx,dy+105,8);
    float val=c+12*m.seed+6*s.seed+a*2+q;
    float terrace=sm((c+6)/95)*(33+noise(x,y,90)*15)+sm((val+13)/18)*11+sm((val-13)/14)*11+sm((val-51)/14)*10+sm((val-88)/10)*10;
    float p=sm((val+18)/24);
    float ridge=sm((m.edge-.8)/6.4),lip=sm((s.edge-.24)/2);
    float blocks=(8+9*m.seed-7*m.facet)*ridge+p*3.7*lip;
    float dust=sm((max(c+33,21-abs(r))+s.seed*10+q*3)/14);
    float gravel=(2.6+2.55*t.seed)*sm(t.edge/1.75)*dust;
    float ledge=sm((17-abs(r)+s.seed*9+a*3)/9);
    float h=max(0.f,terrace+p*(blocks-8+1.3f*b+.96f*a+q*.32f));
    height+=h+gravel*.39f+ledge*lip*(4.f+s.seed*3);
    stone=clamp(p*(.93f+.12f*m.seed-.08f*m.facet)+.68f*ledge+.16f*gravel,0.f,1.3f);
    if(p>.4)stone*=.72+.28*ridge;
  }
  zbuf[y][x]=height;albedo[y][x]=stone;
 }
}
float z(int x,int y){return zbuf[clamp(y,0,H-1)][clamp(x,0,W-1)];}
int main(int argc,char**argv){
 int m=atoi(argv[1]);
 fread(tex,1,sizeof(tex),fopen("source.bin","rb"));
 for(int j=0;j<N;j++)for(int i=0;i<M;i++){
  float x=i*4,y=j*4,u=min(x,W-x),v=min(y,H-y),a=u+noise(x,y,127)*44+noise(x,y,45)*12,b=v+noise(y,x,123)*42+noise(y,x,51)*12;
  float f=noise(x,y,31)*10+noise(y,x,14)*6+noise(x,y,8)*3;
  auto oval=[&](float cx,float cy,float rx,float ry,float angle=0.f){
   float c=cos(angle),s=sin(angle),m=(a-cx)*c+(b-cy)*s,n=(b-cy)*c-(a-cx)*s;
   return (1.f-sqrt(m*m/(rx*rx)+n*n/(ry*ry)))*min(rx,ry)+f;
  };

  float r=max({oval(285,302,538,422),oval(520,320,247,290),oval(252,490,278,255)});
  float c=-1200,dunes=0;
  float U=3072-a,V=2304-b;
  if(m==1){
   // Bisected valley. Two forks through the escarpment, two routes around it.
   c=max({oval(2700,620,144,860,.13),oval(2930,1990,109,495,-.34),oval(1910,1430,503,114,-.42),oval(470,1670,596,144,.07),oval(1355,466,104,338,.27),oval(2110,2320,278,84,.42)});
   if(u>2280)c=min(c,min(fabsf(b-1415)-173+f,V-140+f));
   r=max({r,oval(1515,1060,329,228,-.12),oval(3040,545,138,377),oval(1660,2080,179,322,.17),oval(707,2270,345,180,.1)});
  }
  if(m==2){
   // A sea of dunes, staggered low mesas and little cover for the center.
   c=max({oval(1511,780,221,85,-.52),oval(422,1890,245,130,-.2),oval(1920,2215,336,92,.8),oval(2640,1190,232,91,-.95),oval(1827,69,141,230),oval(3072,283,190,67)});
   r=max({r,oval(1780,491,313,155,-.41),oval(780,1550,358,225,-.4),oval(2350,1550,164,300,.5),oval(3060,2220,420,289,.1)});
   dunes=.184;
  }
  if(m==3){
   // Deliberately leave a back door behind each arm of this windmill.
   if((x<3072)!=(y<2304))a=6144-a;
   auto blade=[&](float k,float l,float w,float h,float t){
     float X=x-3072+noise(x,y,120)*35,Y=(y-2304)*1.3333f+noise(y,x,125)*47;
     float value=-5000;
     for(int v0=0;v0<4;v0++){
      float A=X-k,B=Y-l,S=cos(t)*A+sin(t)*B,T=cos(t)*B-sin(t)*A;
      value=max(value,float((1.f-sqrt(S*S/(w*w)+T*T/(h*h)))*min(w,h)+f));swap(X,Y);X=-X;
     }
     return value;
   };
   c=max({blade(-700,-1160,1005,147,-.38),blade(-1830,-1710,178,703,-.35),blade(-2430,-110,293,128,-.8),blade(-1450,-2840,387,132,.42),blade(-75,40,292,169,.28)});
   r=max({r,blade(-920,-1850,409,201,-.32),blade(460,385,280,202,-.4),blade(-2510,729,327,192,.12)});
  }
  if(m==4){
   // Four gates and an isolated central citadel.
   float ring=155-fabs(float(sqrt(U*U+1.61*V*V))-1330)+f;
   c=max({min(ring,min(U-200,V-172)),oval(835,1550,387,115,.5),oval(1710,609,146,548,-.32),oval(2880,2180,128,86,.21),oval(390,2030,130,220)});
   r=max({r,oval(3010,2290,645,512),oval(2060,820,240,204),oval(2910,350,372,179),oval(1260,2100,271,282,.12),oval(308,1330,240,105)});
   dunes=-.07;
  }
  float d=sm((noise(x,y,452)+.19f+dunes)*1.7f)*sm((noise(x,y,200)+.68f)*2.0f)*sm((-max(c,r)-16)/110);
  deck[j][i]=r;crag[j][i]=c;drift[j][i]=d;
  heightmap[j][i]=sm((r+16)/40)*19+sm((c+10)/70)*(77+noise(x,y,90)*20+noise(y,x,26)*15+f)+d*noise(x,y,95)*5+noise(y,x,82)*3;
  if((i%6==3)&&(j%6==3))surface[j/6][i/6]=c>-8?2:r>8?1:d>.63?3:0;
 }
 fwrite(surface,1,sizeof(surface),fopen("grid.bin","wb"));
 buildStone();
 FILE *fp=fopen("world.bin","wb");
 for(int y=0;y<H;y++){
  for(int x=0;x<W;x++){
   float h=z(x,y),r=get(deck,x,y),c=get(crag,x,y),d=get(drift,x,y),n=noise(x,y,43),j=noise(y,x,128),t=randxy(x,y);
   float shade=0;
   for(int k:{2,4,8,12,18,26,35,45,58,74,96})shade=max(shade,sat((z(x-int(.67*k),y-int(.82*k))-h-.59f*k)/(3.f+.08f*k)));
   float dx=(z(x+1,y)-z(x-1,y))*.28f+(z(x+3,y)-z(x-3,y))*.063f;
   float dy=(z(x,y+1)-z(x,y-1))*.28f+(z(x,y+3)-z(x,y-3))*.063f;
   float lum=(.66f+.46f*dx+.58f*dy)/sqrt(1+dx*dx+dy*dy);
   float l=(.482+.793*max(0.f,lum))*(1-.37f*shade)*(1+.025f*j+.038f*noise(x,y,384));
   float grit=t*4.4f+n*2,edge=albedo[y][x];
   Patch sandTex(x*1.05+y*.18+j*9,y*1.06-x*.19+n*2,0,0);
   Patch dune(x*.64+y*.09+j*15,y*.61-x*.11+noise(x,y,170)*10,T,0);
   Patch ground(x*1.37+y*.22+j*4,y*1.33-x*.23+n*2,0,T);
   Patch rock(x*2.4+y*.086+j*5,y*2.7+x*.08+n*2,T,T);
   for(int k=0;k<3;k++){
    float sand=mix(sandTex.at(k)*.66f+(k==2?69:k==1?71:82),dune.at(k)*.87f+(k==0?26:33),d*.88);
    float pad=ground.at(k)*.64f+(k==0?42:k==1?30:25);
    float col=mix(sand,pad,sm((r+4+t*3)/9));
    float rockHue=(rock.at(k)*.23f+ground.at(k)*.38f+(k==0?67:k==1?42:31))*(.87+.17*edge);
    col=mix(col,rockHue,sat(edge));
    float palette[5][3]={{1,1,1},{1,.892,.825},{1.026,1.027,.98},{.91,.94,1.12},{1.04,.945,.84}};
    float v=col*l+grit;
    row[x][k]=clamp(v*palette[m][k]+(m==3?7.f:0.f),0.f,255.f);
   }
  }
  fwrite(row,1,sizeof(row),fp);
 }
 fclose(fp);
}
