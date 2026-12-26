// Offline diffuse transport for the station rooms. Input: the same quads as
// the browser. Output: linear-light irradiance / pi in two independent layers,
// and a six-lobe diffuse probe volume for objects without an atlas chart.
#include <embree4/rtcore.h>
#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <stdexcept>
#include <string>
#include <thread>
#include <unordered_map>
#include <vector>
using namespace std;
constexpr float pi=3.14159265f,eps=.00055f;
struct V {
  float x=0,y=0,z=0;
  V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
  V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
  V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
  V operator*(float s)const{return {x*s,y*s,z*s};}
  V& operator+=(V b){return *this=*this+b;}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V unit(V a){return a*(1/sqrtf(dot(a,a)));}
float peak(V a){return max({a.x,a.y,a.z});}
float luma(V a){return .2126f*a.x+.7152f*a.y+.0722f*a.z;}
struct RNG {
  uint32_t x;
  float rand(){
    x^=x<<13;x^=x>>17;x^=x<<5;
    return (x>>8)*(1.f/16777216.f);
  }
  explicit RNG(uint32_t seed):x(seed*0x9e3779b9u+0x70331413u){if(!x)x=1;rand();rand();}
};
V cosine(V n,float a,float u){
  const V t=unit(cross(abs(n.x)<.77f?V{1,0,0}:V{0,0,1},n));
  const float r=sqrtf(u);
  return n*sqrtf(1-u)+t*(r*cosf(a))+cross(n,t)*(r*sinf(a));
}
struct Header{float W,H;V grid,origin,size,sun,rgb,sky;};
struct Face {
  V a,b,c,d,n,alb,emit;
  float x,y,w,h,trace;
  V point(float u,float v)const{
    return a*((1-u)*(1-v))+b*(u*(1-v))+c*(u*v)+d*((1-u)*v);
  }
};
static_assert(sizeof(Header)==20*4&&sizeof(Face)==26*4);
struct Pair{V sky,bounce;};
struct Emitter{int face;float area,weight,cdf;};
vector<Face> faces;
vector<Emitter> lamps;
float totalPower=0;
// Largest share one indirect lamp sample may claim. A wall that touches a long
// luminous strip needs it low (LAMP_LIMIT=2), or it is speckled with fireflies.
float sparkle=16;
vector<float> distributions;
Header hdr;
RTCScene scene;
RTCDevice device;
vector<int> mapped;
struct Sphere{V center;float radius;};
vector<Sphere> pit;
// Open air: SKY names a latitude/longitude picture of the very clouds the visitor sees
// (int32 width, height, then linear RGB floats, first row overhead). Rooms without it keep one colour.
int skyW=0,skyH=0;
vector<V> skyMap;
V heaven(V d){
  if(skyMap.empty())return hdr.sky;
  int y=min(skyH-1,int(acosf(clamp(d.y,-1.f,1.f))/pi*skyH));
  int x=min(skyW-1,int((atan2f(d.z,d.x)/(2*pi)+.5f)*skyW));
  return skyMap[y*skyW+x];
}
vector<V> pigments;
unsigned ballId=RTC_INVALID_GEOMETRY_ID;
// Carved stone: free triangles, lit at their corners instead of in an atlas.
struct Corner{V p,n;};
struct Tri{int a,b,c,m;};
vector<Corner> corners;
vector<Tri> stone;
vector<V> stoneColour;
unsigned stoneId=RTC_INVALID_GEOMETRY_ID;
// A sky that is not the same all round: overhead, at the horizon, below (sunlit cloud),
// and the brightness gathered about the sun.
bool domed=false;
V domeUp,domeSide,domeDown,domeGlow;float domePower=8;
// Choose *indirect* light samples from a local distribution at each
// probe cell. Sampling probabilities never reach zero and the estimator
// always divides by the selected cell's actual PDF, not its approximation.
void lightTables(){
  if(lamps.empty())return;
  const int nx=hdr.grid.x,ny=hdr.grid.y,nz=hdr.grid.z;
  const int stride=lamps.size()+1;
  distributions.resize(size_t(nx)*ny*nz*stride);
  for(int i=0;i<nx*ny*nz;i++){
    V p=hdr.origin+hdr.size*V{(i%nx+.5f)/nx,(i/nx%ny+.5f)/ny,(i/nx/ny+.5f)/nz};
    float* bin=&distributions[size_t(i)*stride];
    bin[0]=0;
    for(int j=0;j<(int)lamps.size();j++){
      auto &lamp=lamps[j];auto &f=faces[lamp.face];
      const V d=p-f.point(.5f,.5f);
      float d2=dot(d,d)+.052f+lamp.area*.18f;
      float normal=.18f+max(0.f,dot(d,f.n)/sqrtf(d2));
      bin[j+1]=bin[j]+lamp.weight*(normal/d2+.025f);
    }
  }
}
const float* cdfAt(V p){
  auto a=p-hdr.origin;
  int x=clamp(int(a.x*hdr.grid.x/hdr.size.x),0,int(hdr.grid.x)-1);
  int y=clamp(int(a.y*hdr.grid.y/hdr.size.y),0,int(hdr.grid.y)-1);
  int z=clamp(int(a.z*hdr.grid.z/hdr.size.z),0,int(hdr.grid.z)-1);
  size_t i=x+int(hdr.grid.x)*(y+int(hdr.grid.y)*z);
  return &distributions[i*(lamps.size()+1)];
}
void build(){
  device=rtcNewDevice(nullptr);
  if(!device)throw runtime_error("Embree initialization failed");
  scene=rtcNewScene(device);
  RTCGeometry mesh=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
  const size_t solids=count_if(faces.begin(),faces.end(),[](const Face& f){return f.trace!=0;});
  auto vert=(V*)rtcSetNewGeometryBuffer(mesh,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(V),solids*4);
  auto idx=(unsigned*)rtcSetNewGeometryBuffer(mesh,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,solids*2);
  for(int i=0;i<(int)faces.size();i++){
    auto &f=faces[i];if(!f.trace)continue;
    unsigned j=mapped.size()*4;
    vert[j]=f.a;vert[j+1]=f.b;vert[j+2]=f.c;vert[j+3]=f.d;
    for(auto k:{0,1,2,0,2,3})*idx++=j+k;
    mapped.push_back(i);
    if(peak(f.emit)>0){
      V a=cross(f.b-f.a,f.d-f.a);
      float area=sqrtf(dot(a,a)),power=area*luma(f.emit);
      totalPower+=power;lamps.push_back({i,area,power,totalPower});
    }
  }
  // Allocate the exact triangle count; a skipped window must not leave stray
  // primitives in Embree's BVH.
  if(mapped.size()!=solids)throw runtime_error("Wrong number of solids in the BVH.");
  rtcCommitGeometry(mesh);rtcAttachGeometry(scene,mesh);rtcReleaseGeometry(mesh);
  if(!pit.empty()){
    RTCGeometry balls=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_SPHERE_POINT);
    rtcSetSharedGeometryBuffer(balls,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT4,pit.data(),0,sizeof(Sphere),pit.size());
    rtcCommitGeometry(balls);ballId=rtcAttachGeometry(scene,balls);
    rtcReleaseGeometry(balls);
  }
  if(!stone.empty()){
    RTCGeometry g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
    rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,corners.data(),0,sizeof(Corner),corners.size());
    rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,stone.data(),0,sizeof(Tri),stone.size());
    rtcCommitGeometry(g);stoneId=rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);
  }
  rtcCommitScene(scene);
}
V skyAt(V d){
  if(!domed)return hdr.sky;
  float h=fabsf(d.y),k=d.y>0?powf(h,.55f):min(1.f,h*4.f);
  V far=d.y>0?domeUp:domeDown;
  return domeSide*(1-k)+far*k+domeGlow*powf(max(0.f,dot(d,hdr.sun)),domePower);
}
RTCRay ray(V p,V d,float far=1e5f){return {p.x,p.y,p.z,eps,d.x,d.y,d.z,0,far,0xffffffff,0,0};}
bool freePath(V p,V d,float far=1e5f){
  auto q=ray(p,d,far);rtcOccluded1(scene,&q);
  return q.tfar>=0;
}
V lamp(V p,V n,RNG &rng){
  if(lamps.empty())return {};
  const float* table=cdfAt(p);
  const size_t count=lamps.size();
  const float v=rng.rand()*table[count];
  const size_t j=min(count-1,size_t(upper_bound(table+1,table+count+1,v)-table-1));
  float pdf=(table[j+1]-table[j])/table[count];
  if(pdf<=0)return {};
  const auto &f=faces[lamps[j].face];
  V d=f.point(rng.rand(),rng.rand())-p;
  float r2=dot(d,d),r=sqrtf(r2);
  if(r<=.003f)return {};
  d=d*(1/r);
  float c1=dot(d,n),c2=-dot(d,f.n);
  if(c1<=0||c2<=0||!freePath(p,d,r-.001f))return {};
  return f.emit*min(sparkle,(c1*c2*lamps[j].area)/(pi*r2*pdf));
}
// Stratified direct quadrature. A small luminous shade 15 cm from the
// wall should not show the lottery of selecting it over every other shade
// along the whole car. Spend more samples on large nearby solid angles.
V direct(V p,V n,V dx,V dy,int spp,RNG &rng){
  V result{};
  for(const auto &e:lamps){
    const Face &f=faces[e.face];
    V center=f.point(.5f,.5f)-p;
    float dist2=dot(center,center);
    if(dot(n,center)+.5f*(fabsf(dot(n,f.b-f.a))+fabsf(dot(n,f.d-f.a)))<=0)continue;
    if(-dot(center,f.n)+.5f*(fabsf(dot(dx,f.n))+fabsf(dot(dy,f.n)))<=0)continue;
    const float omega=e.area/(dist2+.003f);
    int count=clamp(int(1.f+sqrtf(spp/128.f)*min(88.f,69.f*omega)),1,320);
    float sum=0,phase=rng.rand();
    for(int s=0;s<count;s++){
      const V origin=p+dx*(rng.rand()-.5f)+dy*(rng.rand()-.5f);
      const float u=(s+rng.rand())/count,v=fmodf(phase+s*.618033989f,1.f);
      V d=f.point(u,v)-origin;
      float r2=dot(d,d),r=sqrtf(r2);
      if(r<=.0016f)continue;
      d=d*(1/r);
      float c1=dot(n,d),c2=-dot(f.n,d);
      if(c1>0&&c2>0&&freePath(origin,d,r-.001f))
        sum+=min(float(count),c1*c2*e.area/(pi*r2));
    }
    result+=f.emit*(sum/count);
  }
  return result;
}
// A ray from a diffuse receiver. Direct sunlight at the receiver is always
// handled by the real-time shadow map. At subsequent hits it feeds the GI.
Pair trace(V p,V dir,RNG &rng){
  V weight{1,1,1}; Pair out{};
  for(int depth=0;depth<=5;depth++){
    RTCRayHit hit{};hit.ray=ray(p,dir);hit.hit.geomID=RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene,&hit);
    if(hit.hit.geomID==RTC_INVALID_GEOMETRY_ID){
      (depth?out.bounce:out.sky)+=weight*(skyMap.empty()?skyAt(dir):heaven(dir));
      break;
    }
    if(depth==5)break;
    V n,albedo;
    if(hit.hit.geomID==ballId){
      unsigned i=hit.hit.primID;
      n=unit(p+dir*hit.ray.tfar-pit[i].center);
      albedo=pigments[i];
    }else if(hit.hit.geomID==stoneId){
      n=unit(V{hit.hit.Ng_x,hit.hit.Ng_y,hit.hit.Ng_z});albedo=stoneColour[stone[hit.hit.primID].m];
    }else{
      auto &f=faces[mapped[hit.hit.primID/2]];
      n=f.n;albedo=f.alb;
    }
    if(dot(n,dir)>0)n=n*(-1);
    p=p+dir*hit.ray.tfar+n*eps;
    weight=weight*albedo;
    float cosS=dot(n,hdr.sun);
    if(cosS>0 && freePath(p,hdr.sun))out.bounce+=weight*hdr.rgb*(cosS/pi);
    out.bounce+=weight*lamp(p,n,rng);
    if(depth>=1){
      float survive=clamp(peak(weight)*2,.12f,.92f);
      if(rng.rand()>survive)break;
      weight=weight*(1/survive);
    }
    dir=cosine(n,2*pi*rng.rand(),rng.rand());
  }
  return out;
}
template<class F> void parallel(int count,F fn){
  atomic<int> next{0};vector<thread> pool;
  unsigned n=min(max(2u,thread::hardware_concurrency()-1u),10u);
  for(unsigned j=0;j<n;j++)pool.emplace_back([&](){for(;;){int i=next++;if(i>=count)return;fn(i);}});
  for(auto &t:pool)t.join();
}
struct Row{int face,y;};
vector<Pair> bake(int spp){
  int w=hdr.W,h=hdr.H;
  vector<Pair> pix(w*h);
  vector<Row> rows;
  for(int f=0;f<int(faces.size());f++)for(int j=0;j<faces[f].h;j++)rows.push_back({f,j});
  parallel(rows.size(),[&](int r){
    auto [fi,j]=rows[r];auto &f=faces[fi];
    for(int i=0;i<f.w;i++){
      int k=int(f.y+j)*w+int(f.x)+i;
      RNG rng(k);Pair a{};
      float shift=rng.rand();
      for(int s=0;s<spp;s++){
        float u=(i+.04f+.92f*rng.rand())/f.w,v=(j+.04f+.92f*rng.rand())/f.h;
        V p=f.point(u,v)+f.n*eps;
        float phi=2*pi*fmodf(shift+s*.618033989f,1.f);
        V d=cosine(f.n,phi,(s+rng.rand())/spp);
        auto b=trace(p,d,rng);
        a.sky+=b.sky;a.bounce+=b.bounce;
      }
      V center=f.point((i+.5f)/f.w,(j+.5f)/f.h)+f.n*eps;
      V primary=direct(center,f.n,(f.b-f.a)*(.91f/f.w),(f.d-f.a)*(.91f/f.h),spp,rng);
      pix[k]={a.sky*(1.f/spp)+primary,a.bounce*(1.f/spp)};
    }
  });
  // Small edge-preserving filter restricted to each chart. The two-pixel
  // gutter is copied after denoising so no black seams bleed across charts.
  for(int layer=0;layer<2;layer++){
    auto input=pix;
    parallel(faces.size(),[&](int fi){
      const Face &f=faces[fi];if(!f.w)return;
      for(int j=-2;j<f.h+2;j++)for(int i=-2;i<f.w+2;i++){
        int x=clamp(i,0,int(f.w)-1),y=clamp(j,0,int(f.h)-1);
        int center=(f.y+y)*w+f.x+x;
        V color=layer?input[center].bounce:input[center].sky;
        float lum=luma(color);
        float sum=0;V out{};
        for(int oy=-2;oy<=2;oy++)for(int ox=-2;ox<=2;ox++){
          if(x+ox<0||x+ox>=f.w||y+oy<0||y+oy>=f.h)continue;
          auto &src=input[center+oy*w+ox];
          V c=layer?src.bounce:src.sky;
          float diff=(luma(c)-lum)/((.03f+.55f*sqrtf(lum))*sqrtf(64.f/spp)+.08f*lum);
          float k=expf(-.32f*(ox*ox+oy*oy)-.5f*diff*diff);
          sum+=k;out+=c*k;
        }
        auto &dst=pix[int(f.y+j)*w+int(f.x+i)];
        (layer?dst.bounce:dst.sky)=out*(1/sum);
      }
    });
  }
  return pix;
}
vector<Pair> probes(int spp){
  int nx=hdr.grid.x,ny=hdr.grid.y,nz=hdr.grid.z,total=nx*ny*nz;
  const V axes[]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};
  vector<Pair> data(total*6);
  parallel(total,[&](int i){
    RNG rng(123456+i);
    V p=hdr.origin+hdr.size*V{(i%nx+.5f)/nx,(i/nx%ny+.5f)/ny,(i/nx/ny+.5f)/nz};
    for(int k=0;k<6;k++)data[i+k*total].sky=direct(p,axes[k],{},{},spp,rng);
    float offset=rng.rand();
    for(int s=0;s<spp;s++){
      float z=2.f*(s+rng.rand())/spp-1,r=sqrtf(max(0.f,1.f-z*z));
      float phi=2*pi*fmodf(s*.618033989f+offset,1.f);
      V d={r*cosf(phi),r*sinf(phi),z};auto b=trace(p,d,rng);
      for(int k=0;k<6;k++){
        float wt=max(0.f,dot(axes[k],d))*4/spp;
        auto &l=data[i+k*total];
        l.sky+=b.sky*wt;
        l.bounce+=b.bounce*wt;
      }
    }
  });
  return data;
}
// Each corner gathers from a small area of the faces around it, never from the very edge
// where another stone may stand on it. Afterwards it is evened out with its neighbours,
// as far as they look the same way.
vector<Pair> chisel(int spp){
  vector<vector<int>> around(corners.size());
  for(int i=0;i<(int)stone.size();i++)for(int v:{stone[i].a,stone[i].b,stone[i].c})around[v].push_back(i);
  vector<Pair> out(corners.size());vector<float> trust(corners.size());
  parallel((corners.size()+63)/64,[&](int block){
    for(size_t i=block*64;i<min(corners.size(),size_t(block+1)*64);i++){
      auto &near=around[i];if(near.empty())continue;
      RNG rng(i+99);Pair a{};int good=0;const V n=corners[i].n;const float shift=rng.rand();
      vector<float> cdf;float total=0;
      for(int t:near){auto &q=stone[t];V c=cross(corners[q.b].p-corners[q.a].p,corners[q.c].p-corners[q.a].p);total+=sqrtf(dot(c,c));cdf.push_back(total);}
      for(int s=0;s<spp;s++){
        float pick=rng.rand()*total;size_t k=0;while(k+1<cdf.size()&&cdf[k]<pick)k++;
        auto &q=stone[near[k]];
        int o1=q.a==(int)i?q.b:q.a,o2=q.c==(int)i?q.b:q.c;
        // The reach is short on a large face, or a shadow at a foot would spread over it.
        V e1=corners[o1].p-corners[i].p,e2=corners[o2].p-corners[i].p;
        float r1=.04f+.30f*rng.rand(),r2=.04f+.30f*rng.rand();
        V p=corners[i].p+e1*r1+e2*r2+n*.0012f;
        V d=cosine(n,2*pi*fmodf(shift+s*.618033989f,1.f),(s+rng.rand())/spp);
        // A corner of wall behind a moulding sees only the hollow back of it. That is not
        // the light of the wall, and must not spread to the corners that do stand free.
        RTCRayHit first{};first.ray=ray(p,d);first.hit.geomID=RTC_INVALID_GEOMETRY_ID;rtcIntersect1(scene,&first);
        if(first.hit.geomID==stoneId&&dot(V{first.hit.Ng_x,first.hit.Ng_y,first.hit.Ng_z},d)>0)continue;
        auto b=trace(p,d,rng);a.sky+=b.sky;a.bounce+=b.bounce;good++;
      }
      Pair lampLight{direct(corners[i].p+n*.002f,n,{},{},spp,rng),{}};
      trust[i]=float(good)/spp;
      const float k=1.f/max(1,good);
      out[i]={a.sky*k+lampLight.sky,a.bounce*k};
    }
  });
  // Covered corners are given what the free ones next to them have.
  for(int pass=0;pass<6;pass++){
    auto in=out;auto was=trust;
    for(size_t i=0;i<corners.size();i++)if(was[i]<.55f){
      float sum=0;V a{},b{};
      for(int t:around[i])for(int j:{stone[t].a,stone[t].b,stone[t].c})if(was[j]>=.55f){float w=powf(max(0.f,dot(corners[i].n,corners[j].n)),4);sum+=w;a+=in[j].sky*w;b+=in[j].bounce*w;}
      if(sum>.01f){out[i]={a*(1/sum),b*(1/sum)};trust[i]=.6f;}
    }
  }
  // Pieces that meet share their light along the seam.
  vector<vector<int>> twins;
  {
    unordered_map<uint64_t,vector<int>> cells;
    auto q=[](float v){return uint64_t(int64_t(llroundf(v*1000)))&0x1fffff;};
    for(int i=0;i<(int)corners.size();i++){V p=corners[i].p;cells[q(p.x)|q(p.y)<<21|q(p.z)<<42].push_back(i);}
    for(auto &c:cells){
      auto left=c.second;
      while(left.size()>1){
        vector<int> same,rest;for(int j:left)(j==left[0]||dot(corners[left[0]].n,corners[j].n)>.95f?same:rest).push_back(j);
        if(same.size()>1)twins.push_back(same);left=rest;
      }
    }
  }
  auto join=[&](){for(auto &t:twins){V a{},b{};for(int i:t){a+=out[i].sky;b+=out[i].bounce;}float k=1.f/t.size();for(int i:t)out[i]={a*k,b*k};}};
  join();
  for(int pass=0;pass<3;pass++){
    auto in=out;
    parallel((corners.size()+255)/256,[&](int block){
      for(size_t i=block*256;i<min(corners.size(),size_t(block+1)*256);i++){
        float sum=2;V a=in[i].sky*2,b=in[i].bounce*2;float l=luma(in[i].sky+in[i].bounce);
        for(int t:around[i])for(int j:{stone[t].a,stone[t].b,stone[t].c})if(j!=(int)i){
          float same=max(0.f,dot(corners[i].n,corners[j].n));
          float diff=(luma(in[j].sky+in[j].bounce)-l)/(.03f+.09f*l);
          float w=.5f*powf(same,24)*expf(-.5f*diff*diff);
          sum+=w;a+=in[j].sky*w;b+=in[j].bounce*w;
        }
        out[i]={a*(1/sum),b*(1/sum)};
      }
    });
    join();
  }
  return out;
}
void save(FILE *f,const vector<Pair>&pixels){
  // Fourth-root HDR encoding keeps precision in the near-black halls.
  for(int layer=0;layer<2;layer++)for(auto &v:pixels){
    V c=layer?v.bounce:v.sky;
    for(float x:{c.x,c.y,c.z})fputc((int)roundf(255*sqrtf(sqrtf(clamp(x*.25f,0.f,1.f)))),f);
  }
}
int main(int argc,char**argv){
  if(argc<3){fprintf(stderr,"bake input.mesh output.gi [spp]\n");return 1;}
  auto start=chrono::steady_clock::now();
  if(getenv("LAMP_LIMIT"))sparkle=max(.5f,float(atof(getenv("LAMP_LIMIT"))));
  int spp=argc>3?max(8,atoi(argv[3])):768;
  FILE *f=fopen(argv[1],"rb");if(!f||fread(&hdr,sizeof hdr,1,f)!=1)return 2;
  Face x;
  while(fread(&x,sizeof x,1,f)==1)faces.push_back(x);
  fclose(f);
  if(argc>4){
    FILE *g=fopen(argv[4],"rb");if(!g)return 4;
    fseek(g,0,SEEK_END);long bytes=ftell(g);rewind(g);
    long count=bytes/(sizeof(Sphere)+sizeof(V));
    pit.resize(count);pigments.resize(count);
    if(fread(pit.data(),sizeof(Sphere),count,g)!=count||fread(pigments.data(),sizeof(V),count,g)!=count)return 5;
    fclose(g);
  }
  if(getenv("SKY")){
    FILE *g=fopen(getenv("SKY"),"rb");if(!g||fread(&skyW,4,1,g)!=1||fread(&skyH,4,1,g)!=1)return 6;
    skyMap.resize(size_t(skyW)*skyH);if(fread(skyMap.data(),sizeof(V),skyMap.size(),g)!=skyMap.size())return 7;
    fclose(g);
  }
  if(const char* name=getenv("STONE");name&&*name){
    FILE *g=fopen(name,"rb");float head[3];if(!g||fread(head,4,3,g)!=3)return 6;
    corners.resize(head[0]);stone.resize(head[1]);stoneColour.resize(head[2]);
    if(fread(stoneColour.data(),sizeof(V),stoneColour.size(),g)!=stoneColour.size()||fread(corners.data(),sizeof(Corner),corners.size(),g)!=corners.size()||fread(stone.data(),sizeof(Tri),stone.size(),g)!=stone.size())return 6;
    fclose(g);
  }
  if(const char* d=getenv("DOME");d&&*d){
    float q[13];const char* at=d;for(float &x:q){char* end;x=strtof(at,&end);at=end;}
    domeUp={q[0],q[1],q[2]};domeSide={q[3],q[4],q[5]};domeDown={q[6],q[7],q[8]};domeGlow={q[9],q[10],q[11]};domePower=q[12];domed=true;
  }
  build();
  lightTables();
  auto lm=bake(spp);
  // The architecture receives colour bleed from the full settled bed.
  // Do not lock the movable balls to their old occlusion in the probe field.
  if(ballId!=RTC_INVALID_GEOMETRY_ID){
    rtcDetachGeometry(scene,ballId);rtcCommitScene(scene);ballId=RTC_INVALID_GEOMETRY_ID;
    fprintf(stderr,"Included %zu packed spheres in static transport.\n",pit.size());
  }
  auto vol=probes(max(96,spp));
  FILE *out=fopen(argv[2],"wb");if(!out)return 3;
  save(out,lm);save(out,vol);fclose(out);
  if(!stone.empty()){
    string name=string(argv[2])+".stone";FILE *g=fopen(name.c_str(),"wb");if(!g)return 3;
    save(g,chisel(spp));fclose(g);
  }
  rtcReleaseScene(scene);rtcReleaseDevice(device);
  fprintf(stderr,"%s  %zu faces, %d spp, 5 bounces, %zu probes, %.2fs\n",argv[2],faces.size(),spp,vol.size()/6,chrono::duration<double>(chrono::steady_clock::now()-start).count());
}
