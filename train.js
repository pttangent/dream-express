import * as THREE from 'three';

/*
 * The carriage is deliberately built from small, named pieces.  This keeps the
 * structural pass useful to the scene composer: theme dressing can be attached
 * to `trainCarriage` without having to know about any of the dimensions below,
 * while the returned door groups remain easy to animate.
 */

const ACCENTS = [
  0xD9A6FF, // bloomcore
  0xB9D9F7, // cloudcore
  0x57D6E8, // poolcore
  0xFFCF5A, // kidcore
  0xC58A4C, // nostalgia
  0x9B424B, // trauma
  0xD86BF5, // web
  0xA96969, // analog horror
  0xA9DA62, // weird
  0x8AB9D6, // liminal
  0x634F9A, // void
  0xF2D692 // angel
];

const SEAT_COUNTS = [0, 0, 0, 4, 6, 4, 0, 4, 2, 4, 0, 2];

function material(color, roughness = 0.55, metalness = 0.0, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra
  });
}

function box(parent, name, size, position, mat, rotation = null) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), mat);
  mesh.name = name;
  mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, name, radius, height, position, mat, radial = 16, rotation = null) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, radial), mat);
  mesh.name = name;
  mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function tube(parent, name, radius, length, position, mat, axis = 'y') {
  const rotation = axis === 'x'
    ? [0, 0, Math.PI / 2]
    : axis === 'z'
      ? [Math.PI / 2, 0, 0]
      : null;
  return cylinder(parent, name, radius, length, position, mat, 16, rotation);
}

function addUv1(geometry) {
  const uv = geometry.getAttribute('uv');
  if (uv) geometry.setAttribute('uv1', uv.clone());
  return geometry;
}

function applyLightmap(mat, lightMap) {
  if (!lightMap) return;
  mat.lightMap = lightMap;
  mat.lightMapIntensity = 1.05;
  mat.needsUpdate = true;
}

function addWindow(parent, side, z, glassMat, frameMat, accentMat) {
  const x = side * 1.884;
  const inward = -side * 0.014;
  const windowName = side < 0 ? 'left' : 'right';

  box(parent, `${windowName}WindowGlass_${z}`, [0.018, 1.12, 2.48], [x + inward, 2.04, z], glassMat);

  // Brushed frame, sill, and lower drainage lip.
  box(parent, `${windowName}WindowTopFrame_${z}`, [0.095, 0.085, 2.82], [x + inward, 2.72, z], frameMat);
  box(parent, `${windowName}WindowBottomFrame_${z}`, [0.095, 0.085, 2.82], [x + inward, 1.34, z], frameMat);
  box(parent, `${windowName}WindowFrontFrame_${z}`, [0.095, 1.46, 0.085], [x + inward, 2.03, z - 1.41], frameMat);
  box(parent, `${windowName}WindowBackFrame_${z}`, [0.095, 1.46, 0.085], [x + inward, 2.03, z + 1.41], frameMat);
  box(parent, `${windowName}WindowSill_${z}`, [0.34, 0.065, 2.74], [side * 1.80, 1.30, z], accentMat);

  // Small mullion keeps long windows believable and supplies a catchlight.
  box(parent, `${windowName}WindowMullion_${z}`, [0.105, 1.34, 0.055], [x + inward, 2.03, z], frameMat);
}

function addSeat(parent, side, z, index, upholstery, trim, metal) {
  const x = side * 1.28;
  const n = side < 0 ? 'left' : 'right';
  // Seat base and cushion: 0.9m wide along the carriage, 0.58m deep.
  box(parent, `${n}SeatBase_${index}`, [0.58, 0.15, 0.88], [x, 0.65, z], upholstery);
  box(parent, `${n}SeatCushion_${index}`, [0.60, 0.12, 0.84], [x, 0.79, z], trim);
  box(parent, `${n}SeatBack_${index}`, [0.20, 0.98, 0.88], [side * 1.62, 1.19, z], upholstery, [0, 0, 0]);
  box(parent, `${n}SeatBackTrim_${index}`, [0.025, 0.82, 0.76], [side * 1.73, 1.20, z], trim);
  tube(parent, `${n}SeatLegA_${index}`, 0.027, 0.58, [x - side * 0.18, 0.31, z - 0.29], metal);
  tube(parent, `${n}SeatLegB_${index}`, 0.027, 0.58, [x - side * 0.18, 0.31, z + 0.29], metal);
  box(parent, `${n}SeatKick_${index}`, [0.44, 0.06, 0.70], [side * 1.08, 0.22, z], metal);
}

function addCeilingFixture(parent, z, i, fixtureMat, glowMat, trimMat) {
  const fixture = new THREE.Group();
  fixture.name = `ceilingLight_${z}`;
  fixture.position.set(0, 2.84, z);
  parent.add(fixture);

  box(fixture, 'lightHousing', [0.62, 0.075, 1.26], [0, 0, 0], trimMat);
  box(fixture, 'lightDiffuser', [0.42, 0.018, 1.04], [0, -0.047, 0], glowMat);
  box(fixture, 'lightEndCapA', [0.52, 0.095, 0.07], [0, 0, -0.58], trimMat);
  box(fixture, 'lightEndCapB', [0.52, 0.095, 0.07], [0, 0, 0.58], trimMat);
  // Keep the point lights restrained; the main scene can add its sky lighting.
  const point = new THREE.PointLight(ACCENTS[i - 1] || 0xffffff, 0.40, 5.5, 2.1);
  point.name = 'fixtureGlow';
  point.position.set(0, -0.10, 0);
  fixture.add(point);
}

function addDoor(sceneRoot, side, panelMat, glassMat, trimMat, accentMat) {
  const group = new THREE.Group();
  const name = side < 0 ? 'slidingDoorLeft' : 'slidingDoorRight';
  group.name = name;
  group.position.set(side * 0.42, 0, -11.91);

  box(group, 'doorPanel', [0.76, 2.38, 0.12], [0, 1.19, 0], panelMat);
  box(group, 'doorWindowReveal', [0.61, 1.05, 0.035], [0, 1.78, 0.067], material(0x0A111B, 0.24, 0.2));
  box(group, 'doorWindow', [0.49, 0.91, 0.018], [0, 1.78, 0.088], glassMat);
  box(group, 'doorWindowTop', [0.60, 0.055, 0.045], [0, 2.34, 0.09], trimMat);
  box(group, 'doorWindowBottom', [0.60, 0.055, 0.045], [0, 1.22, 0.09], trimMat);
  box(group, 'doorHandle', [0.06, 0.34, 0.035], [side * 0.22, 1.08, 0.095], trimMat);
  box(group, 'doorAccentBand', [0.64, 0.035, 0.045], [0, 0.30, 0.091], accentMat);
  tube(group, 'doorGuidePin', 0.025, 0.42, [0, 0.08, 0], trimMat);
  sceneRoot.add(group);
  return group;
}

export function train(scene, i = 1, lightMap = null) {
  const theme = Math.max(1, Math.min(12, Number(i) || 1));
  const accent = ACCENTS[theme - 1];
  const root = new THREE.Group();
  root.name = 'trainCarriage';

  const shell = material(0xD7D8D4, 0.76, 0.05);
  const shellDark = material(0x787D7B, 0.68, 0.32);
  const floorMat = material(0x4D5556, 0.86, 0.08);
  const floorEdge = material(0x252C2E, 0.55, 0.34);
  const metal = material(0xB2BAB8, 0.27, 0.82);
  const trim = material(0x6B7473, 0.37, 0.70);
  const accentMat = material(accent, 0.48, 0.12);
  const panelMat = material(0xAEB4B0, 0.60, 0.16);
  const glassMat = material(0x3E6675, 0.12, 0.20, {
    color: new THREE.Color(0x5B91A6),
    emissive: new THREE.Color(0x0A1820),
    emissiveIntensity: 0.30,
    transparent: true,
    opacity: 0.10,
    side: THREE.DoubleSide
  });
  const upholsteryColor = theme === 5 ? 0x6B4C38 : (theme === 6 || theme === 8 ? 0x4A3035 : 0x485C62);
  const upholstery = material(upholsteryColor, 0.92, 0.0);
  const cushion = material(new THREE.Color(upholsteryColor).lerp(new THREE.Color(accent), 0.34), 0.88, 0.0);
  const glow = material(0xF4F4E7, 0.19, 0.05, {
    emissive: new THREE.Color(0xFFF4D4),
    emissiveIntensity: 1.55
  });

  // Main platform. The floor plane intentionally carries the baked light map
  // on uv1, with the requested -PI/2 orientation.
  const floorGeometry = addUv1(new THREE.PlaneGeometry(4.02, 16.04, 2, 12));
  applyLightmap(floorMat, lightMap);
  const floor = new THREE.Mesh(floorGeometry, floorMat);
  floor.name = 'bakedFloor';
  floor.castShadow = true;
  floor.receiveShadow = true;
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.012, -4);
  root.add(floor);
  box(root, 'floorDeck', [4.10, 0.12, 16.12], [0, -0.08, -4], floorEdge);
  box(root, 'leftAisleEdge', [0.07, 0.025, 15.74], [-1.70, 0.04, -4], accentMat);
  box(root, 'rightAisleEdge', [0.07, 0.025, 15.74], [1.70, 0.04, -4], accentMat);
  box(root, 'aisleCenterInset', [0.045, 0.008, 15.25], [0, 0.027, -4], material(0x697371, 0.84, 0.08));

  // Window-aware side walls: solid lower/upper rails and four structural bays
  // between the glazing. This preserves the carriage shell and shadows without
  // putting an opaque slab behind the six actual window openings.
  const wallBays = [[3.33, 1.34], [-1.15, 1.98], [-5.95, 1.98], [-10.88, 2.24]];
  for (const side of [-1, 1]) {
    const wallName = side < 0 ? 'left' : 'right';
    box(root, `${wallName}WallLower`, [0.14, 1.28, 16.10], [side * 1.96, 0.64, -4], shell);
    box(root, `${wallName}WallUpper`, [0.14, 0.30, 16.10], [side * 1.96, 2.86, -4], shell);
    for (const [z, length] of wallBays) {
      box(root, `${wallName}WallBay_${z}`, [0.14, 1.50, length], [side * 1.96, 2.03, z], shell);
    }
  }
  box(root, 'leftLowerDado', [0.10, 0.80, 16.02], [-1.875, 0.56, -4], panelMat);
  box(root, 'rightLowerDado', [0.10, 0.80, 16.02], [1.875, 0.56, -4], panelMat);
  box(root, 'leftDadoRail', [0.12, 0.065, 16.08], [-1.88, 0.96, -4], trim);
  box(root, 'rightDadoRail', [0.12, 0.065, 16.08], [1.88, 0.96, -4], trim);
  box(root, 'leftCeilingCove', [0.16, 0.22, 16.10], [-1.90, 2.82, -4], trim);
  box(root, 'rightCeilingCove', [0.16, 0.22, 16.10], [1.90, 2.82, -4], trim);

  // Ceiling panels with shallow longitudinal seams.
  box(root, 'ceiling', [4.02, 0.12, 16.10], [0, 3.02, -4], shell);
  for (const z of [2.7, -1.25, -5.2, -9.15]) {
    box(root, `ceilingSeam_${z}`, [3.76, 0.018, 0.035], [0, 2.95, z], trim);
  }
  box(root, 'ceilingServiceSpine', [0.16, 0.11, 15.42], [0, 2.88, -4], trim);
  box(root, 'leftCeilingRail', [0.075, 0.08, 15.35], [-0.95, 2.88, -4], metal);
  box(root, 'rightCeilingRail', [0.075, 0.08, 15.35], [0.95, 2.88, -4], metal);

  // Three real recessed windows per side, with sill, reveal, glass, mullion.
  for (const z of [1.25, -3.55, -8.35]) addWindow(root, -1, z, glassMat, metal, accentMat);
  for (const z of [1.25, -3.55, -8.35]) addWindow(root, 1, z, glassMat, metal, accentMat);

  // End wall and inter-car doorway. Keep the aperture clear for the two
  // independently sliding panels returned below.
  box(root, 'endWallLeft', [1.18, 3.00, 0.14], [-1.41, 1.50, -11.99], shell);
  box(root, 'endWallRight', [1.18, 3.00, 0.14], [1.41, 1.50, -11.99], shell);
  box(root, 'endWallHeader', [1.64, 0.63, 0.14], [0, 2.69, -11.99], shell);
  box(root, 'doorLintel', [1.64, 0.10, 0.22], [0, 2.43, -11.88], trim);
  box(root, 'doorJambLeft', [0.11, 2.47, 0.23], [-0.84, 1.23, -11.88], trim);
  box(root, 'doorJambRight', [0.11, 2.47, 0.23], [0.84, 1.23, -11.88], trim);
  box(root, 'doorThreshold', [1.62, 0.08, 0.32], [0, 0.05, -11.80], metal);
  box(root, 'rubberBellowsTop', [1.38, 0.08, 0.10], [0, 2.50, -11.76], material(0x1F2424, 0.82, 0.02));
  for (const x of [-0.76,0.76]) {
    box(root, `bellows_${x}`, [0.06, 2.28, 0.08], [x, 1.27, -11.77], material(0x242928, 0.86, 0.0));
  }

  // End cap at the camera side is structural but does not block the view from
  // z=3; its portal framing also makes the carriage feel like a repeatable unit.
  box(root, 'frontEndHeader', [4.02, 0.50, 0.14], [0, 2.78, 4.00], shell);
  box(root, 'frontEndLeftJamb', [0.14, 2.52, 0.14], [-1.93, 1.26, 4.00], shell);
  box(root, 'frontEndRightJamb', [0.14, 2.52, 0.14], [1.93, 1.26, 4.00], shell);

  // Overhead fixtures and restrained grab rail system.
  const fixtureZ = [2.45, -0.55, -3.55, -6.55, -9.55];
  for (const z of fixtureZ) addCeilingFixture(root, z, theme, trim, glow, metal);
  for (const z of [2.20, -2.60, -7.40, -10.25]) {
    tube(root, `leftGrabPole_${z}`, 0.028, 2.18, [-1.18, 1.52, z], metal);
    tube(root, `rightGrabPole_${z}`, 0.028, 2.18, [1.18, 1.52, z], metal);
    tube(root, `leftGrabRing_${z}`, 0.022, 1.20, [-1.18, 2.64, z], metal, 'z');
    tube(root, `rightGrabRing_${z}`, 0.022, 1.20, [1.18, 2.64, z], metal, 'z');
  }
  tube(root, 'leftLongitudinalHandrail', 0.035, 15.25, [-1.18, 2.62, -4], metal, 'z');
  tube(root, 'rightLongitudinalHandrail', 0.035, 15.25, [1.18, 2.62, -4], metal, 'z');

  // Seats are intentionally sparse: enough to sell the carriage, while keeping
  // the side bays available for the separate theme-prop pass.
  const seatCount = 0;
  if (seatCount > 0) {
    const slots = [-0.75, -4.10, -7.45, -10.05];
    for (let s = 0; s < seatCount; s++) {
      const side = s % 2 === 0 ? -1 : 1;
      const z = slots[Math.floor(s / 2)];
      addSeat(root, side, z, s, upholstery, cushion, metal);
    }
  }

  const doors = [
    addDoor(root, -1, panelMat, glassMat, metal, accentMat),
    addDoor(root, 1, panelMat, glassMat, metal, accentMat)
  ];
  doors[0].userData.slideDirection = -1;
  doors[1].userData.slideDirection = 1;
  doors.forEach((door) => { door.userData.closedX = door.position.x; });

  if (scene && typeof scene.add === 'function') scene.add(root);
  return doors;
}

export default train;
