import * as T from 'three'
// Box projection anchors the captured room to the opposite side of the
// carriage. The reflection changes with both head rotation and translation.
export function parallax(environment,gain=1){
  return T.ShaderChunk.envmap_physical_pars_fragment
    .replace('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * '+Number(gain).toFixed(3)+';')
    .replace(
    'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );',
    `reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
    vec3 padBox=clamp(dWorld,vec3(-2.295,.061,-14.93),vec3(2.295,3.296,3.943));
    vec3 wallT=(mix(vec3(-2.311,.03,-14.965),vec3(2.311,3.31,3.957),step(vec3(0.),reflectVec))-padBox)
              /(sign(reflectVec+vec3(1.e-8))*max(abs(reflectVec),vec3(.0001)));
    float distanceToShell=min(wallT.x,min(wallT.y,wallT.z));
    vec3 roomHit=padBox+reflectVec*clamp(distanceToShell,.08,29.);
    vec3 localDirection=normalize(roomHit-vec3(0.,.83,1.02));
    reflectVec=normalize(mix(reflectVec,localDirection,${environment}));`)
}

// A ray landing on a rectangular luminaire produces a broad rectangular
// glint. Use the same coordinates as the seven fixtures in memoryRooms.
export const mallPanels=`
float diffuserLobe(vec2 hit,vec2 centre,float rough){
  vec2 q=max(vec2(0.),abs(hit-centre)-vec2(.459,.475));
  return exp(-dot(q,q)/rough);
}
float lampReflection(vec3 p,vec3 r,float rough){
  if(r.y<.068||p.y>3.216)return 0.;
  vec2 h=p.xz+r.xz*((3.215-p.y)/r.y);
  if(abs(h.x)>3.56||h.y>5.1||h.y< -16.)return 0.;
  float b=rough*rough*(.81+.53/r.y);
  float panels=diffuserLobe(h,vec2(0.,2.83),b)+diffuserLobe(h,vec2(-1.18,.22),b)
    +diffuserLobe(h,vec2(.4,-2.24),b)+diffuserLobe(h,vec2(-.26,-5.41),b)
    +diffuserLobe(h,vec2(.76,-8.49),b)+diffuserLobe(h,vec2(-.52,-11.41),b)
    +diffuserLobe(h,vec2(0.,-14.24),b);
  return panels*(.26+.74*r.y);
}
`
