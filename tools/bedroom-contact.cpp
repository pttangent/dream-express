// Independent high-frequency companion to bake.cpp. Rasterise the receiving
// area in chart space. Trace short cosine-weighted hemispheres against the
// exact assembled triangles including the keyboard, VHS deck, books and toys.
// This is a visibility estimate, not another multiply on the direct sun.
#include <embree4/rtcore.h>
#include <algorithm>
#include <atomic>
#include <array>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <stdexcept>
#include <thread>
#include <vector>
using namespace std;
struct V{
    float x,y,z;
    V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
    V operator*(float a)const{return{x*a,y*a,z*a};}
};
V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V unit(V a){return a*(1.f/sqrtf(max(dot(a,a),1e-12f)));}
struct Tile{V p,a,b,n;float x,y,w,h;};
struct Point{V p,n;};
static_assert(sizeof(Tile)==64 && sizeof(Point)==24);
struct RNG{
    unsigned s;
    explicit RNG(unsigned i):s((i*747796405u+2891336453u)|1u){next();next();}
    float next(){s^=s<<13;s^=s>>17;s^=s<<5;return (s>>8)/16777216.f;}
};
RTCScene room;
template<class F>void each(int n,F run){
    vector<thread> threads;
    atomic<int> cursor(0);
    const int workers=max(1,min(10,(int)thread::hardware_concurrency()-1));
    for(int w=0;w<workers;w++)threads.emplace_back([&]{
        for(;;){int i=cursor.fetch_add(1);if(i>=n)return;run(i);}
    });
    for(auto& t:threads)t.join();
}
float visible(V p,V n,int samples,RNG& rng,V da={0,0,0},V db={0,0,0}){
    if(dot(n,n)<.001)return 1.f;
    n=unit(n);
    const V tangent=unit(cross(n,fabsf(n.y)>.9f?V{1,0,0}:V{0,1,0}));
    const V vertical=cross(tangent,n);
    constexpr float scale=.033f;
    const bool pixel=dot(da,da)>0;
    p=p+n*(pixel?.00048f:.00032f);
    float total=0;
    float seed=6.2831853f*rng.next();
    const float stride=1.f/samples;
    for(int i=0;i<samples;i++){
        const float q=(i+rng.next())*stride;
        const float phase=seed+i*2.39996323f;
        const V d=n*sqrtf(1-q)+(tangent*cosf(phase)+vertical*sinf(phase))*sqrtf(q);
        const V origin=pixel?p+da*(rng.next()-.5f)+db*(rng.next()-.5f):p;
        RTCRayHit hit{};
        hit.ray.org_x=origin.x;hit.ray.org_y=origin.y;hit.ray.org_z=origin.z;
        hit.ray.dir_x=d.x;hit.ray.dir_y=d.y;hit.ray.dir_z=d.z;
        hit.ray.tnear=.00019f;hit.ray.tfar=.18f;hit.ray.mask=0xffffffffu;
        hit.hit.geomID=RTC_INVALID_GEOMETRY_ID;
        rtcIntersect1(room,&hit);
        if(hit.hit.geomID!=RTC_INVALID_GEOMETRY_ID){
            float t=hit.ray.tfar/scale;
            total+=max(0.f,(1/(1+t*t)-.0325f)*1.0336f);
        }
    }
    return clamp(1.f-total*stride,0.f,1.f);
}
template<class T> void read(ifstream& file,T* dst,size_t n){
    file.read((char*)dst,n*sizeof(T));if(!file)throw runtime_error("Short room geometry stream");
}
unsigned char quantise(float x){return clamp((int)lroundf(x*255),0,255);}
int main(int argc,char**argv){
    if(argc!=4){fprintf(stderr,"geometry.bin visibility.bin samples\n");return 1;}
    const auto t0=chrono::steady_clock::now();
    ifstream input(argv[1],ios::binary);
    uint32_t counts[6];read(input,counts,6);
    int w=counts[0],h=counts[1],nf=counts[2],np=counts[3],nv=counts[4],nt=counts[5];
    int spp=clamp(atoi(argv[3]),4,2048);
    printf("%d x %d, %d surfaces, %d vertices, %d actual triangles, %d spp\n",w,h,nf,np,nt,spp);fflush(stdout);
    vector<Tile> tiles(nf);vector<Point> pts(np);
    read(input,tiles.data(),nf);read(input,pts.data(),np);
    RTCDevice device=rtcNewDevice(nullptr);
    room=rtcNewScene(device);
    RTCGeometry mesh=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
    auto v=(V*)rtcSetNewGeometryBuffer(mesh,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,nv);
    auto idx=(unsigned*)rtcSetNewGeometryBuffer(mesh,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,nt);
    read(input,v,nv);read(input,idx,nt*3);
    rtcCommitGeometry(mesh);rtcAttachGeometry(room,mesh);rtcReleaseGeometry(mesh);rtcCommitScene(room);
    if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)throw runtime_error("Error building detail mesh");
    vector<uint8_t> vis(size_t(w)*h,255),prop(np);
    struct Row{int t,y;};
    vector<Row> rows;
    for(int t=0;t<nf;t++){
        Tile f=tiles[t];
        if(f.x<2||f.y<2||f.x+f.w+2>w||f.y+f.h+2>h)throw runtime_error("Chart outside image");
        for(int y=0;y<int(f.h);y++)rows.push_back({t,y});
    }
    each((int)rows.size(),[&](int i){
        auto [t,y]=rows[i];auto& f=tiles[t];
        V du=(f.a-f.p)*(1.f/f.w),dv=(f.b-f.p)*(1.f/f.h);
        V left=f.p+du*.5f+dv*(y+.5f);
        for(int x=0;x<int(f.w);x++){
            int k=(int(f.y)+y)*w+int(f.x)+x;
            RNG rng(k);
            vis[k]=quantise(visible(left+du*float(x),f.n,spp,rng,du,dv));
        }
    });
    // Never blur a receiver into the next rectangle. Preserve edges of
    // plugs, the thin iron railings and of the rubber feet on the veneer.
    const auto noisy=vis;
    each(nf,[&](int t){
        const Tile& f=tiles[t];
        const int x0=int(f.x),y0=int(f.y),W=int(f.w),H=int(f.h);
        for(int j=-2;j<H+2;j++)for(int i=-2;i<W+2;i++){
            int x=x0+clamp(i,0,W-1),y=y0+clamp(j,0,H-1),k=y*w+x;
            int v=noisy[k];
            float accum=0,n=0;
            for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){
                if(x+a<x0||x+a>=x0+W||y+b<y0||y+b>=y0+H)continue;
                float c=noisy[k+a+b*w],delta=(c-v);
                float s=(a==0?2:1)*(b==0?2:1)/(1+delta*delta*(spp/128.f)/900.f);
                accum+=c*s;n+=s;
            }
            vis[(y0+j)*w+x0+i]=lroundf(accum/n);
        }
    });
    each((np+63)/64,[&](int block){
        for(int i=block*64;i<min(np,block*64+64);i++){
            RNG rng(i);
            prop[i]=quantise(visible(pts[i].p,pts[i].n,max(32,spp),rng));
        }
    });
    ofstream out(argv[2],ios::binary);
    out.write((char*)vis.data(),vis.size());out.write((char*)prop.data(),prop.size());
    if(!out)throw runtime_error("Failed to write contact field");
    rtcReleaseScene(room);rtcReleaseDevice(device);
    printf("Near field completed in %.2fs\n",chrono::duration<double>(chrono::steady_clock::now()-t0).count());
}
