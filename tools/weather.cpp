// Periodic density and light transport for the cloud bank. The texture stores
// volumes, not images. Both the indoor and exterior rays sample in 3D.
#include <cmath>
#include <cstdio>
#include <vector>
#include <random>
#include <thread>
#include <atomic>
#include <algorithm>
using namespace std;
constexpr int W=160,H=64,D=160;
constexpr float span=12.f, bottom=-2.f, height=4.f;
constexpr float rayX=-.75023f, rayY=.3151f, rayZ=-.60769f;
float sat(float x){return clamp(x,0.f,1.f);}
float mix(float a,float b,float r){return a+r*(b-a);}
float sm(float a){return a*a*(3-2*a);}
float cloudHash(unsigned x,unsigned y,unsigned z){
 unsigned a=x*1973+y*9277+z*26699+0xf89124aa;
 a=(a^(a>>16))*0x45d9f3b;a=(a^(a>>16))*0x45d9f3b;
 return ((a^(a>>16))>>8)*(1.f/16777216.f);
}
template<class Fn>float tri(float x,float y,float z,const Fn &get,bool smooth){
 int ix=floorf(x),iy=floorf(y),iz=floorf(z);float dx=x-ix,dy=y-iy,dz=z-iz;
 if(smooth){dx=sm(dx);dy=sm(dy);dz=sm(dz);}
 float A=mix(get(ix,iy,iz),get(ix+1,iy,iz),dx);
 float B=mix(get(ix,iy+1,iz),get(ix+1,iy+1,iz),dx);
 float C=mix(get(ix,iy,iz+1),get(ix+1,iy,iz+1),dx);
 float E=mix(get(ix,iy+1,iz+1),get(ix+1,iy+1,iz+1),dx);
 return mix(mix(A,B,dy),mix(C,E,dy),dz);
}
float noise(float x,float y,float z,int n){
 float scale=n/span;
 return tri(x*scale,y*scale,z*scale,[n](int a,int b,int c){return cloudHash((a+n*10)%n,b,(c+n*10)%n);},true);
}
struct Head {float x,y,z,r;};
vector<Head> lobes;
float dist(float d){d=abs(d);return min(d,span-d);}
float field(float x,float y,float z){
 float warp=noise(x,y,z,10)-.5f;
 float f=-4;
 for(auto &h:lobes){
   float a=dist(x-h.x),b=y-h.y,c=dist(z-h.z);
   float q=a*a+.9f*b*b+c*c;
   if(q>(h.r+.8f)*(h.r+.8f))continue;
   float l=h.r-sqrtf(q);
   float w=sat(.5f+.5f*(f-l)/.13f);
   f=mix(l,f,w)+.13f*w*(1-w);
 }
 f=max(f,-.13f-y+warp*.68f);
 x+=warp*.31f;y+=warp*.22f;z-=warp*.29f;
 float a=0,amp=.37f;
 for(int k=13;k<200;k*=2){
   a+=amp*(noise(x,y,z,k)-.53f);amp*=.59f;
 }
 return sm(sat((f+a+.07f)*3.7f));
}
int idx(int x,int y,int z){return ((z+D)%D*H+clamp(y,0,H-1))*W+(x+W)%W;}
vector<float> densityField(W*H*D);
float at(float x,float y,float z){
 if(y>=H)return 0;
 return tri(x,y,z,[](int a,int b,int c){return densityField[idx(a,b,c)];},false);
}
template<class Fn>void run(Fn fn){
 atomic<int> next{0};vector<thread> workers;
 for(int t=0;t<8;t++)workers.emplace_back([&](){
   for(;;){int z=next++;if(z>=D)break;
    for(int y=0;y<H;y++)for(int x=0;x<W;x++)fn(x,y,z);}
 });
 for(auto &w:workers)w.join();
}
int main(){
 mt19937 gen(337);auto R=[&](){return gen()/4294967296.f;};
 for(int i=0;i<50;i++){
  float x=R()*span,z=R()*span,r=.45f+.666f*R(),y=-.27f+.58f*R();
  lobes.push_back({x,y,z,r});
  for(int j=0;j<7;j++){
   float a=R()*6.28318f,l=r*(.56f+.61f*R());
   lobes.push_back({x+cosf(a)*l,y+(R()-.5f)*.61f,z+sinf(a)*l,r*(.3f+R()*.45f)});
  }
 }
 run([](int x,int y,int z){densityField[idx(x,y,z)]=field(span*(x+.5f)/W,bottom+height*(y+.5f)/H,span*(z+.5f)/D);});
 vector<unsigned char> out(W*H*D*4);
 run([&](int x,int y,int z){
  float tau=0,up=0;
  for(int i=0;i<39;i++){
   float t=(i+.4f)*.086f;
   tau+=at(x+rayX*t*W/span,y+rayY*t*H/height,z+rayZ*t*D/span)*.086f;
   up+=at(x,y+t*H/height,z)*.086f;
  }
  int k=idx(x,y,z);
  out[k*4]=round(255*densityField[k]);
  out[k*4+1]=round(255*expf(-tau*1.86f));
  out[k*4+2]=round(255*expf(-up*1.34f));
  out[k*4+3]=round(255*noise(x*span/W,y*span/H,z*span/D,42));
 });
 fwrite(out.data(),1,out.size(),stdout);
}
