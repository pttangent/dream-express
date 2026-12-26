import * as THREE from 'three';

/*
 * The train itself is deliberately kept in another module.  This file only
 * builds the little, over-designed worlds that sit on either side of the
 * carriage.  Every theme is made out of inexpensive primitives and a few
 * instanced meshes so changing themes while the camera is moving remains
 * pleasantly cheap.
 */

const TAU = Math.PI * 2;
const SIDE_X = (s, inset = 1.35) => s * inset;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = (n) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const pick = (a, n) => a[Math.floor(hash(n) * a.length) % a.length];

function makeCtx(scene, index) {
  const root = new THREE.Group();
  root.name = `dreamcore-installation-${index}`;
  scene.add(root);
  const motions = [];
  const materials = new Map();
  const geometries = new Map();

  const material = (color, options = {}) => {
    const key = `${color}|${JSON.stringify(options)}`;
    if (materials.has(key)) return materials.get(key);
    const m = new THREE.MeshStandardMaterial({ color, roughness: .62, metalness: .04, ...options });
    materials.set(key, m);
    return m;
  };
  const basic = (color, options = {}) => {
    const key = `b|${color}|${JSON.stringify(options)}`;
    if (materials.has(key)) return materials.get(key);
    const m = new THREE.MeshBasicMaterial({ color, ...options });
    materials.set(key, m);
    return m;
  };
  const geometry = (key, factory) => {
    if (!geometries.has(key)) geometries.set(key, factory());
    return geometries.get(key);
  };
  const add = (obj, parent = root) => {
    parent.add(obj);
    return obj;
  };
  const box = (size, mat, position, parent = root, rotation) => {
    const s = Array.isArray(size) ? size : [size, size, size];
    const mesh = new THREE.Mesh(geometry(`box:${s.join(',')}`, () => new THREE.BoxGeometry(...s)), mat);
    mesh.position.set(...position);
    if (rotation) mesh.rotation.set(...rotation);
    return add(mesh, parent);
  };
  const sphere = (radius, mat, position, parent = root, scale = [1, 1, 1], segments = 12) => {
    const mesh = new THREE.Mesh(geometry(`sphere:${radius}:${segments}`, () => new THREE.SphereGeometry(radius, segments, Math.max(6, segments >> 1))), mat);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    return add(mesh, parent);
  };
  const cyl = (r1, r2, h, mat, position, parent = root, rotation) => {
    const mesh = new THREE.Mesh(geometry(`cyl:${r1}:${r2}:${h}`, () => new THREE.CylinderGeometry(r1, r2, h, 8)), mat);
    mesh.position.set(...position);
    if (rotation) mesh.rotation.set(...rotation);
    return add(mesh, parent);
  };
  const torus = (major, tube, mat, position, parent = root, rotation = [0, 0, 0], arc = TAU) => {
    const mesh = new THREE.Mesh(geometry(`torus:${major}:${tube}:${arc}`, () => new THREE.TorusGeometry(major, tube, 8, 32, arc)), mat);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    return add(mesh, parent);
  };
  const line = (points, mat, parent = root, closed = false) => {
    const pts = closed ? [...points, points[0]] : points;
    const g = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p)));
    return add(new THREE.Line(g, mat), parent);
  };
  const batch = (geo, mat, transforms, parent = root) => {
    const mesh = new THREE.InstancedMesh(geo, mat, transforms.length);
    const dummy = new THREE.Object3D();
    transforms.forEach((t, n) => {
      dummy.position.set(t[0], t[1], t[2]);
      dummy.rotation.set(t[3] || 0, t[4] || 0, t[5] || 0);
      const sc = t[6];
      if (Array.isArray(sc)) dummy.scale.set(...sc);
      else if (sc) dummy.scale.setScalar(sc);
      else dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(n, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    return add(mesh, parent);
  };
  const animate = (fn) => motions.push(fn);
  const panel = (side, y, z, w, h, mat, depth = .035, parent = root) => {
    return box([depth, h, w], mat, [SIDE_X(side, 1.78), y, z], parent);
  };
  const glow = (color, intensity = 1.5) => material(color, { emissive: color, emissiveIntensity: intensity, roughness: .35 });
  const wallLine = (side, y, z, length, color, thickness = .018) => {
    return box([.025, thickness, length], basic(color), [SIDE_X(side, 1.755), y, z]);
  };
  const wallCircle = (side, y, z, radius, mat) => {
    const m = new THREE.Mesh(geometry(`circle:${radius}`, () => new THREE.CircleGeometry(radius, 24)), mat);
    m.position.set(SIDE_X(side, 1.77), y, z);
    m.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
    return add(m);
  };
  const shader = (vertexShader, fragmentShader, uniforms, options = {}) => {
    const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...options });
    materials.set(`shader:${materials.size}`, m);
    return m;
  };
  return { root, motions, material, basic, geometry, add, box, sphere, cyl, torus, line, batch, animate, panel, glow, wallLine, wallCircle, shader };
}

function bloomcore(c) {
  const colors = ['#ff5c8a', '#ffd84d', '#b778ff', '#ff914d', '#6de6c1'];
  const stemMat = c.material('#3f7f54', { roughness: .9 });
  const stemGeo = new THREE.CylinderGeometry(.018, .03, 1, 6);
  const stems = [];
  const flowers = colors.map(() => []);
  const centers = [];
  let seed = 10;
  for (const side of [-1, 1]) {
    for (let row = 0; row < 9; row++) {
      const z = 3.25 - row * 1.72;
      const x = SIDE_X(side, 1.18 + hash(seed++) * .33);
      const y = .48 + hash(seed++) * .52;
      const h = .52 + hash(seed++) * .8;
      stems.push([x, y, z, 0, 0, (hash(seed++) - .5) * .35, [1, h, 1]]);
      const colorIndex = Math.floor(hash(seed++) * colors.length);
      const petalCount = 5 + Math.floor(hash(seed++) * 2);
      const cx = x + side * (hash(seed++) - .5) * .14;
      const cy = y + h * .5;
      for (let p = 0; p < petalCount; p++) {
        const a = p * TAU / petalCount;
        flowers[colorIndex].push([cx + Math.cos(a) * .13, cy + Math.sin(a) * .09, z + Math.sin(a) * .09, 0, a, 0, [.82, .46, .28]]);
      }
      centers.push([cx, cy, z]);
    }
  }
  c.batch(stemGeo, stemMat, stems);
  const petalGeo = new THREE.SphereGeometry(.13, 8, 6);
  flowers.forEach((f, i) => c.batch(petalGeo, c.glow(colors[i], 1.2), f));
  centers.forEach((p, i) => c.sphere(.07, c.glow('#fff0a6', 1.8), p, c.root, [1, .75, 1], 8));
  const leafGeo = new THREE.SphereGeometry(.11, 7, 5);
  const leaves = [];
  for (let n = 0; n < 30; n++) {
    const side = n % 2 ? 1 : -1;
    leaves.push([SIDE_X(side, 1.22 + hash(n + 90) * .3), .45 + hash(n + 1) * .6, 3.1 - (n % 10) * 1.55, 0, hash(n) * TAU, 0, [.9, .3, 1.3]]);
  }
  c.batch(leafGeo, c.material('#4aa367', { roughness: .95 }), leaves);
  [-1, 1].forEach((side) => {
    const vine = [];
    for (let n = 0; n < 12; n++) vine.push([SIDE_X(side, 1.72), 2.8 - n * .2, 3 - n * 1.36 + Math.sin(n * 1.9) * .12]);
    c.line(vine, c.basic('#6fbf6e'), c.root);
  });
  for (let n = 0; n < 18; n++) {
    const side = n % 2 ? 1 : -1;
    const b = c.sphere(.026, c.glow(pick(colors, n + 20), 2.2), [SIDE_X(side, 1.74), 1.05 + (n % 5) * .32, 2.8 - (n % 9) * 1.55], c.root, [1, 1, 1], 6);
    c.animate((t) => { b.material.emissiveIntensity = 1.4 + Math.sin(t * 2 + n) * .8; });
  }
}

function cloudcore(c) {
  const cloudGeo = new THREE.SphereGeometry(.34, 10, 7);
  const clouds = [];
  const puffs = [];
  for (const side of [-1, 1]) {
    for (let n = 0; n < 7; n++) {
      const z = 3.1 - n * 1.85;
      const y = 1.28 + (n % 3) * .35;
      for (let k = 0; k < 4; k++) {
        puffs.push([SIDE_X(side, 1.35 + k * .09), y + (k % 2) * .14, z + (k - 1.5) * .34, 0, 0, 0, [.9 + (k % 2) * .35, .72 + (k % 3) * .18, .85]]);
      }
    }
  }
  const cloudMesh = c.batch(cloudGeo, c.material('#f5f2e8', { roughness: .95 }), puffs);
  c.animate((t) => { cloudMesh.rotation.z = Math.sin(t * .18) * .018; cloudMesh.position.y = Math.sin(t * .33) * .025; });
  [-1, 1].forEach((side) => {
    const sun = c.sphere(.34, c.glow('#f6bd59', 1.7), [SIDE_X(side, 1.73), 2.48, 1.75], c.root, [1, 1, .12], 20);
    const halo = c.torus(.47, .025, c.glow('#ffd58c', 1.8), [SIDE_X(side, 1.75), 2.48, 1.75], c.root, [0, Math.PI / 2, 0]);
    c.animate((t) => { sun.material.emissiveIntensity = 1.4 + Math.sin(t * .8) * .4; halo.rotation.z = t * .1; });
    const rainbowColors = ['#ef6a6a', '#f3c95f', '#6fc7a1', '#74a9df'];
    rainbowColors.forEach((col, j) => c.torus(.7 - j * .09, .025, c.glow(col, 1.1), [SIDE_X(side, 1.74), 1.38, -.9], c.root, [0, Math.PI / 2, 0], Math.PI));
  });
  const starGeo = new THREE.OctahedronGeometry(.1, 0);
  const stars = [];
  for (let n = 0; n < 26; n++) {
    const side = n % 2 ? 1 : -1;
    stars.push([SIDE_X(side, 1.73), .6 + hash(n) * 2.2, 3.2 - hash(n + 40) * 14, 0, 0, hash(n) * TAU, .7 + hash(n + 1) * .7]);
  }
  c.batch(starGeo, c.glow('#fff1bd', 1.5), stars);
}

function poolcore(c) {
  const tileColors = ['#bce7e0', '#99d5d0', '#e4f4ed', '#7bc4c8'];
  const tileGeo = new THREE.BoxGeometry(.27, .045, .27);
  const tiles = [];
  let n = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < 8; row++) for (let col = 0; col < 3; col++) {
      tiles.push([side * (1.06 + col * .28), .035, 3.15 - row * .44, 0, 0, 0, 1]);
      n++;
    }
  }
  c.batch(tileGeo, c.material('#a5dcd5', { roughness: .3, metalness: .12 }), tiles);
  const waterVertex = `uniform float time; varying vec2 vUv; void main(){vUv=uv; vec3 p=position; p.z += sin(p.x*8.0+time*1.7)*.018 + cos(p.y*11.0-time)*.012; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`;
  const waterFragment = `uniform float time; varying vec2 vUv; void main(){float w=sin(vUv.x*34.0+time*1.8)*.05+sin(vUv.y*26.0-time*1.25)*.04; vec3 c=mix(vec3(.08,.55,.57),vec3(.62,.96,.91),vUv.y+w); gl_FragColor=vec4(c, .87);}`;
  const waterUniform = { time: { value: 0 } };
  const waterMat = c.shader(waterVertex, waterFragment, waterUniform, { transparent: true, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      const water = new THREE.Mesh(new THREE.PlaneGeometry(.77, 1.25, 8, 8), waterMat);
      water.position.set(side * 1.35, .11, 2.35 - row * 1.48);
      water.rotation.x = -Math.PI / 2;
      c.add(water);
      // Cold white lane marks make the pool read as tiled even in a dark cabin.
      for (let k = 0; k < 3; k++) c.box([.018, .01, 1.13], c.basic('#e9fffa'), [side * (1.08 + k * .27), .14, 2.35 - row * 1.48]);
    }
    const ladderY = 1.05;
    c.cyl(.025, .025, 1.35, c.material('#e9ece6', { metalness: .75, roughness: .24 }), [side * 1.7, ladderY, -.2], c.root, [0, 0, Math.PI / 2]);
    c.cyl(.025, .025, 1.35, c.material('#e9ece6', { metalness: .75, roughness: .24 }), [side * 1.7, ladderY, -.62], c.root, [0, 0, Math.PI / 2]);
    for (let r = 0; r < 4; r++) c.box([.04, .04, .38], c.basic('#eefcf5'), [side * 1.7, .48 + r * .22, -.41]);
  }
  c.animate((t) => { waterUniform.time.value = t; });
  const ringMat = c.glow('#f19dbb', .8);
  [-1, 1].forEach((side) => {
    const ring = c.torus(.16, .025, ringMat, [side * 1.31, .2, 1.18], c.root, [Math.PI / 2, 0, 0]);
    c.animate((t) => { ring.rotation.z = t * .25; ring.position.y = .2 + Math.sin(t * .8 + side) * .025; });
  });
}

function kidcore(c) {
  const bright = ['#ff5fa2', '#ffd93d', '#4fc3f7', '#7ed957', '#aa72e8'];
  const cubeGeo = new THREE.BoxGeometry(.28, .28, .28);
  bright.forEach((col, colorIndex) => {
    const bits = [];
    for (let n = 0; n < 9; n++) {
      const side = (n + colorIndex) % 2 ? 1 : -1;
      bits.push([SIDE_X(side, 1.12 + (n % 3) * .26), .18 + (n % 4) * .29, 3.25 - ((n * 1.27 + colorIndex * .32) % 14), hash(n) * .6, hash(n + 2) * .8, hash(n + 3) * .6, .72 + hash(n + 4) * .55]);
    }
    c.batch(cubeGeo, c.glow(col, .35), bits);
  });
  [-1, 1].forEach((side) => {
    const face = c.wallCircle(side, 1.94, 1.8, .49, c.glow('#ffd93d', .75));
    c.sphere(.075, c.basic('#30264a'), [SIDE_X(side, 1.77), 2.09, 1.64]);
    c.sphere(.075, c.basic('#30264a'), [SIDE_X(side, 1.77), 2.09, 1.96]);
    c.torus(.25, .026, c.basic('#30264a'), [SIDE_X(side, 1.77), 1.82, 1.8], c.root, [0, Math.PI / 2, 0], Math.PI);
    const balloon = c.sphere(.23, c.glow(pick(bright, side + 10), .7), [SIDE_X(side, 1.33), 2.52, -.55], c.root, [1, 1.15, 1]);
    c.line([[SIDE_X(side, 1.33), 2.28, -.55], [SIDE_X(side, 1.31), 1.2, -.4]], c.basic('#f7f1de'));
    c.animate((t) => { balloon.position.y = 2.52 + Math.sin(t * .9 + side) * .09; balloon.rotation.z = Math.sin(t * .7) * .05; });
  });
  // A small checkerboard runner gives the childlike room a clear floor plane.
  const checkerGeo = new THREE.BoxGeometry(.44, .025, .44);
  const checks = [];
  for (const side of [-1, 1]) for (let row = 0; row < 7; row++) for (let col = 0; col < 2; col++) {
    checks.push([side * (1.1 + col * .44), .015, 3.25 - row * .9, 0, 0, 0, 1]);
  }
  c.batch(checkerGeo, c.material('#f5b7dc', { roughness: .8 }), checks);
}

function nostalgiacore(c) {
  const body = c.material('#473f47', { roughness: .72 });
  const beige = c.material('#d7b894', { roughness: .85 });
  const screenMat = c.glow('#6a91a2', .7);
  const screenUniform = { time: { value: 0 } };
  const screenVertex = `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
  const screenFragment = `uniform float time; varying vec2 vUv; void main(){float scan=sin((vUv.y+time*.03)*180.0)*.035; vec3 c=vec3(.16,.34,.39)+vec3(scan); gl_FragColor=vec4(c,1.);}`;
  const tvScreen = c.shader(screenVertex, screenFragment, screenUniform);
  [-1, 1].forEach((side, si) => {
    const z = 2.12;
    const tv = c.box([.5, .84, 1.08], body, [SIDE_X(side, 1.29), 1.48, z]);
    tv.rotation.y = side * .08;
    const screen = c.box([.03, .55, .72], tvScreen, [SIDE_X(side, 1.55), 1.56, z]);
    screen.rotation.y = side * .08;
    c.cyl(.055, .055, .06, beige, [SIDE_X(side, 1.59), 1.26, z - .27], c.root, [0, 0, Math.PI / 2]);
    c.cyl(.04, .04, .06, beige, [SIDE_X(side, 1.59), 1.26, z - .1], c.root, [0, 0, Math.PI / 2]);
    c.box([.06, .07, .5], beige, [SIDE_X(side, 1.32), 1.04, z]);
    const tape = c.box([.14, .04, .26], c.material(si ? '#e4a44e' : '#719ab2'), [SIDE_X(side, 1.34), .25, z - 1.55]);
    c.animate((t) => { screenUniform.time.value = t; screen.material.emissiveIntensity = .55 + Math.sin(t * 1.7 + si) * .12; tape.rotation.y = Math.sin(t * .5 + si) * .15; });
  });
  // 80s-style wall stars and a warm strip of remembered sunlight.
  for (let n = 0; n < 15; n++) {
    const side = n % 2 ? 1 : -1;
    const star = c.torus(.13, .025, c.glow(pick(['#e5a54e', '#d46a7b', '#7aa9aa'], n), 1), [SIDE_X(side, 1.75), .8 + hash(n) * 1.8, 3.2 - hash(n + 50) * 14], c.root, [0, Math.PI / 2, 0]);
    c.animate((t) => { star.rotation.z = t * (.2 + side * .03); });
  }
  // Keep the centre aisle empty; the warm memory glow comes from the CRTs.
}

function traumacore(c) {
  const pink = c.material('#e6adbb', { roughness: .82 });
  const wine = c.material('#573241', { roughness: .8 });
  const ivory = c.material('#f6e4d9', { roughness: .9 });
  [-1, 1].forEach((side) => {
    c.panel(side, 1.7, -.8, 2.4, 2.35, c.material('#3c2a37', { roughness: .95 }), .035);
    const heart = c.sphere(.28, pink, [SIDE_X(side, 1.57), 1.82, .92], c.root, [1.2, 1.1, .35]);
    c.sphere(.28, pink, [SIDE_X(side, 1.57), 1.82, .58], c.root, [1.2, 1.1, .35]);
    c.cyl(.14, .14, .6, pink, [SIDE_X(side, 1.57), 1.52, .75], c.root, [0, 0, side * .78]);
    const crack = c.line([[SIDE_X(side, 1.77), 2.65, -1.8], [SIDE_X(side, 1.775), 2.05, -2.05], [SIDE_X(side, 1.775), 1.55, -1.84], [SIDE_X(side, 1.775), .8, -2.24]], c.basic('#df7b93'));
    crack.scale.setScalar(.72 + hash(side + 4) * .55);
    const plushHead = c.sphere(.2, ivory, [SIDE_X(side, 1.35), .93, -2.35], c.root, [1, 1.08, .8]);
    c.sphere(.026, wine, [SIDE_X(side, 1.53), 1.0, -2.45], c.root, [1, 1, 1], 6);
    c.sphere(.026, wine, [SIDE_X(side, 1.53), 1.0, -2.25], c.root, [1, 1, 1], 6);
    const tear = c.sphere(.018, c.glow('#8fc8e2', 1.2), [SIDE_X(side, 1.54), .84, -2.45], c.root, [1, 1.7, 1], 6);
    c.animate((t) => { plushHead.rotation.z = Math.sin(t * .32 + side) * .04; tear.position.y = .84 + Math.sin(t * .5) * .025; });
  });
  // Warm lamps are intentionally separated by a shadowed void.
  for (let n = 0; n < 5; n++) {
    const lamp = c.sphere(.045, c.glow('#f6c4a6', 2), [SIDE_X(n % 2 ? 1 : -1, 1.76), 2.4, 2.9 - n * 1.35]);
    c.animate((t) => { lamp.material.emissiveIntensity = .8 + Math.max(0, Math.sin(t * 2.3 + n * 4)) * 1.8; });
  }
}

function webcore(c) {
  const silver = c.material('#a9b0b6', { metalness: .35, roughness: .5 });
  const navy = c.material('#111b55', { roughness: .65 });
  const magenta = c.glow('#ec27ff', 1.5);
  const cyan = c.glow('#20e9ff', 1.35);
  [-1, 1].forEach((side) => {
    c.panel(side, 1.7, -.7, 2.3, 2.2, navy, .045);
    for (let n = 0; n < 3; n++) {
      const z = 2.6 - n * 2.8;
      c.box([.025, .65, 1.22], silver, [SIDE_X(side, 1.73), 1.72, z]);
      c.box([.03, .05, 1.18], magenta, [SIDE_X(side, 1.75), 2.01, z]);
      c.box([.03, .05, 1.18], cyan, [SIDE_X(side, 1.75), 1.42, z]);
      for (let r = 0; r < 3; r++) c.box([.035, .12, .07], c.basic(r === 1 ? '#42e37b' : '#efefdf'), [SIDE_X(side, 1.77), 1.8 + (r - 1) * .18, z - .46]);
    }
    const webMat = c.basic('#dce9f0', { transparent: true, opacity: .72 });
    const center = [SIDE_X(side, 1.77), 1.78, -1.0];
    for (let ray = 0; ray < 8; ray++) {
      const a = ray * TAU / 8;
      c.line([center, [SIDE_X(side, 1.77), 1.78 + Math.sin(a) * 1.04, -1 + Math.cos(a) * 1.25]], webMat);
    }
    for (let ring = 1; ring < 4; ring++) {
      const pts = [];
      for (let k = 0; k <= 16; k++) { const a = k * TAU / 16; pts.push([SIDE_X(side, 1.77), 1.78 + Math.sin(a) * ring * .28, -1 + Math.cos(a) * ring * .34]); }
      c.line(pts, webMat);
    }
    const spider = c.sphere(.09, c.basic('#111111'), [SIDE_X(side, 1.69), 1.48, -.95], c.root, [1, 1.25, 1]);
    for (let leg = 0; leg < 8; leg++) {
      const a = leg * TAU / 8;
      c.line([[SIDE_X(side, 1.69), 1.48, -.95], [SIDE_X(side, 1.69), 1.48 + Math.sin(a) * .2, -.95 + Math.cos(a) * .28]], c.basic('#121212'));
    }
    c.animate((t) => { spider.position.y = 1.48 + Math.sin(t * .65 + side) * .18; });
  });
  const pixGeo = new THREE.BoxGeometry(.05, .05, .05);
  const pix = [];
  for (let n = 0; n < 65; n++) { const side = n % 2 ? 1 : -1; pix.push([SIDE_X(side, 1.8), .35 + hash(n) * 2.25, 3.3 - hash(n + 2) * 14, 0, 0, 0, .5 + hash(n + 5) * 1.4]); }
  c.batch(pixGeo, pick([magenta, cyan], 1), pix);
}

function analogHorror(c) {
  const black = c.material('#090a0c', { roughness: .9 });
  const gray = c.material('#9ca0a4', { roughness: .72 });
  const red = c.glow('#b51323', 1.1);
  const staticUniform = { time: { value: 0 } };
  const v = `uniform float time; varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
  const f = `uniform float time; varying vec2 vUv; float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} void main(){float n=rnd(floor(vUv*vec2(120.,80.)+time*17.)); float scan=sin(vUv.y*500.)*.08; vec3 c=vec3(n*.7+scan); gl_FragColor=vec4(c,1.);}`;
  const staticMat = c.shader(v, f, staticUniform);
  [-1, 1].forEach((side) => {
    for (let row = 0; row < 3; row++) {
      const z = 2.85 - row * 2.7;
      c.box([.48, .73, 1.02], black, [SIDE_X(side, 1.3), 1.46, z]);
      c.box([.025, .5, .72], staticMat, [SIDE_X(side, 1.55), 1.5, z]);
      c.box([.035, .07, .8], red, [SIDE_X(side, 1.57), 2.18, z]);
      c.box([.035, .08, .75], gray, [SIDE_X(side, 1.57), .8, z]);
      const eye = c.sphere(.14, c.basic('#d8d8d0'), [SIDE_X(side, 1.57), 1.52, z + .02], c.root, [1, .56, .35]);
      c.sphere(.042, red, [SIDE_X(side, 1.62), 1.52, z + .02], c.root, [1, 1, 1], 8);
      c.animate((t) => { eye.scale.y = .56 * (Math.abs(Math.sin(t * .55 + row)) > .96 ? .1 : 1); });
    }
  });
  for (let n = 0; n < 11; n++) {
    const side = n % 2 ? 1 : -1;
    const beacon = c.sphere(.035, red, [SIDE_X(side, 1.78), 2.63, 3.25 - n * 1.43], c.root, [1, 1, 1], 6);
    c.animate((t) => { beacon.material.emissiveIntensity = Math.sin(t * 5 + n) > .25 ? 2.3 : .12; });
  }
  c.animate((t) => { staticUniform.time.value = t; });
}

function weirdcore(c) {
  const ink = c.material('#171525', { roughness: .8 });
  const cream = c.material('#e8e3d2', { roughness: .72 });
  const red = c.glow('#e7374b', 1.3);
  [-1, 1].forEach((side) => {
    for (let n = 0; n < 6; n++) {
      const z = 3.0 - n * 2.55;
      const eye = c.sphere(.26, cream, [SIDE_X(side, 1.48), 1.78 + (n % 2) * .18, z], c.root, [1, 1.1, .44], 16);
      const iris = c.sphere(.13, c.glow('#4960d8', .8), [SIDE_X(side, 1.75), 1.78 + (n % 2) * .18, z], c.root, [1, 1, .3], 12);
      const pupil = c.sphere(.057, ink, [SIDE_X(side, 1.82), 1.78 + (n % 2) * .18, z], c.root, [1, 1, .2], 10);
      c.animate((t) => { pupil.position.y = 1.78 + (n % 2) * .18 + Math.sin(t * .38 + n) * .045; iris.position.y = pupil.position.y; eye.rotation.z = Math.sin(t * .27 + n) * .04; });
    }
    c.box([.02, .04, 1.1], red, [SIDE_X(side, 1.78), 2.63, -2.2]);
    c.box([.02, .32, .04], red, [SIDE_X(side, 1.79), 2.47, -2.2]);
    c.box([.02, .32, .04], red, [SIDE_X(side, 1.79), 2.79, -2.2]);
    for (let n = 0; n < 4; n++) {
      c.box([.24, .14, .5], ink, [SIDE_X(side, 1.2), .1 + n * .17, 2.95 - n * .65], c.root, [0, hash(n), hash(n + 3)]);
    }
  });
  // Misaligned checker tiles, deliberately slightly too large for the wall-side strip.
  const tileGeo = new THREE.BoxGeometry(.38, .035, .38);
  const tiles = [];
  for (let side of [-1, 1]) for (let n = 0; n < 26; n++) tiles.push([side * (1.05 + (n % 2) * .4), .02, 3.35 - Math.floor(n / 2) * .82, 0, 0, 0, n % 3 === 0 ? 1.15 : 1]);
  c.batch(tileGeo, c.material('#2a2751', { roughness: .98 }), tiles);
}

function liminalcore(c) {
  const plaster = c.material('#d7d8ca', { roughness: .96 });
  const green = c.material('#71866e', { roughness: .85 });
  const yellow = c.glow('#ffe39a', 1.6);
  [-1, 1].forEach((side) => {
    for (let n = 0; n < 4; n++) {
      const z = 2.7 - n * 3.4;
      c.panel(side, 1.5, z, 2.55, 2.35, plaster, .045);
      c.box([.045, 1.8, .045], green, [SIDE_X(side, 1.79), 1.42, z - .62]);
      c.box([.045, 1.8, .045], green, [SIDE_X(side, 1.79), 1.42, z + .62]);
      c.box([.045, .045, 1.3], green, [SIDE_X(side, 1.79), 2.31, z]);
      c.box([.05, .05, 1.23], yellow, [SIDE_X(side, 1.8), 2.43, z]);
      c.box([.05, .75, .05], green, [SIDE_X(side, 1.78), .6, z]);
    }
    const bench = c.box([.48, .12, 1.28], green, [SIDE_X(side, 1.18), .47, -.85]);
    c.box([.44, .38, .1], green, [SIDE_X(side, 1.18), .24, -1.34]);
    c.box([.44, .38, .1], green, [SIDE_X(side, 1.18), .24, -.36]);
    c.animate((t) => { bench.material.emissiveIntensity = .05 + (Math.sin(t * 2.5 + side) > .985 ? .35 : 0); });
  });
  const floorGeo = new THREE.BoxGeometry(.64, .03, .64);
  const floorTiles = [];
  for (const side of [-1, 1]) for (let n = 0; n < 19; n++) floorTiles.push([side * 1.28, .015, 3.3 - n * .73, 0, 0, 0, 1]);
  c.batch(floorGeo, c.material('#aab29a', { roughness: .9 }), floorTiles);
}

function voidcore(c) {
  const black = c.material('#020208', { roughness: .98, metalness: .1 });
  const violet = c.glow('#8b72d9', 2.1);
  const pearl = c.glow('#d7d6ff', 1.6);
  [-1, 1].forEach((side) => {
    c.panel(side, 1.5, -.8, 2.45, 2.7, black, .12);
    const portal = c.torus(.72, .055, violet, [SIDE_X(side, 1.75), 1.58, -1.05], c.root, [0, Math.PI / 2, 0]);
    c.torus(.61, .018, pearl, [SIDE_X(side, 1.76), 1.58, -1.05], c.root, [0, Math.PI / 2, 0]);
    c.animate((t) => { portal.rotation.x = t * .12; portal.rotation.z = t * .17; });
    for (let n = 0; n < 5; n++) {
      const step = c.box([.52, .08, .28], c.material('#11121b', { roughness: .86 }), [SIDE_X(side, 1.13 + n * .12), .13 + n * .22, 2.9 - n * .62]);
      step.rotation.y = side * .18;
    }
  });
  const pointMat = new THREE.PointsMaterial({ color: '#c8c1ff', size: .026, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false });
  const pos = [];
  for (let n = 0; n < 180; n++) pos.push(SIDE_X(n % 2 ? 1 : -1, 1.05 + hash(n) * .72), .25 + hash(n + 2) * 2.4, 3.3 - hash(n + 4) * 14);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const dust = c.add(new THREE.Points(pg, pointMat));
  c.animate((t) => { dust.rotation.y = t * .015; pointMat.opacity = .5 + Math.sin(t * .32) * .2; });
  const singularity = c.sphere(.14, black, [.86, 1.46, -4.6], c.root, [1, 1, 1], 16);
  const singularityGlow = c.sphere(.19, violet, [.86, 1.46, -4.6], c.root, [1, 1, 1], 12);
  singularityGlow.material.transparent = true; singularityGlow.material.opacity = .16;
  c.animate((t) => { singularity.scale.setScalar(.9 + Math.sin(t * .6) * .08); singularityGlow.scale.setScalar(1.1 + Math.sin(t * .6) * .2); });
}

function angelcore(c) {
  const white = c.material('#f6f4e9', { roughness: .52 });
  const gold = c.glow('#e6c77a', 1.7);
  const glass = c.glow('#b8d4e9', .9);
  [-1, 1].forEach((side) => {
    const arch = c.torus(.82, .06, white, [SIDE_X(side, 1.72), 1.55, .65], c.root, [0, Math.PI / 2, 0], Math.PI);
    c.box([.13, 1.65, .13], white, [SIDE_X(side, 1.72), .76, .02]);
    c.box([.13, 1.65, .13], white, [SIDE_X(side, 1.72), .76, 1.28]);
    c.wallCircle(side, 1.55, .65, .54, glass);
    const halo = c.torus(.39, .042, gold, [SIDE_X(side, 1.63), 2.23, -.95], c.root, [0, Math.PI / 2, 0]);
    const head = c.sphere(.21, white, [SIDE_X(side, 1.42), 2.23, -.95], c.root, [1, 1.08, .82]);
    const feathers = [];
    for (let n = 0; n < 11; n++) {
      const yy = 1.9 - n * .13;
      const zz = -.82 - n * .045;
      feathers.push([SIDE_X(side, 1.28 + n * .025), yy, zz, 0, side * (.1 + n * .018), side * -.32, [.7 + n * .025, 1.25, .35]]);
      feathers.push([SIDE_X(side, 1.28 + n * .025), yy, -1.08 + n * .045, 0, side * (.1 + n * .018), side * .32, [.7 + n * .025, 1.25, .35]]);
    }
    c.batch(new THREE.SphereGeometry(.095, 7, 5), white, feathers);
    c.animate((t) => { halo.rotation.z = t * .22; head.position.y = 2.23 + Math.sin(t * .7) * .025; arch.rotation.z = Math.sin(t * .18) * .02; });
  });
  for (let n = 0; n < 28; n++) {
    const side = n % 2 ? 1 : -1;
    const feather = c.sphere(.045, white, [SIDE_X(side, 1.1 + hash(n) * .6), .3 + hash(n + 3) * 2.35, 3.2 - hash(n + 8) * 14], c.root, [.6, 1.6, .3], 7);
    c.animate((t) => { feather.rotation.z = Math.sin(t * .33 + n) * .15; });
  }
  // The aisle remains clear for the camera; the windows provide the light.
}

/**
 * Build the installation for route index 1..12.
 *
 * The returned callback receives elapsed seconds (rather than a frame delta)
 * and is safe to call once per frame.  Static themes still return a no-op
 * callback so callers do not need a special case when switching routes.
 */
export function props(scene, i = 1) {
  if (!scene || typeof scene.add !== 'function') return () => {};
  const c = makeCtx(scene, i);
  switch (Number(i)) {
    case 1: bloomcore(c); break;
    case 2: cloudcore(c); break;
    case 3: poolcore(c); break;
    case 4: kidcore(c); break;
    case 5: nostalgiacore(c); break;
    case 6: traumacore(c); break;
    case 7: webcore(c); break;
    case 8: analogHorror(c); break;
    case 9: weirdcore(c); break;
    case 10: liminalcore(c); break;
    case 11: voidcore(c); break;
    case 12: angelcore(c); break;
    default: bloomcore(c); break;
  }
  return (seconds = 0) => {
    const t = Number.isFinite(seconds) ? seconds : 0;
    for (const fn of c.motions) fn(t);
  };
}

export default props;
