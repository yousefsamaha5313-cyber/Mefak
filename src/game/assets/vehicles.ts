import * as THREE from 'three';
import { ProceduralTextures } from '../textures';

export interface VehicleRigHandles {
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  steeringWheel?: THREE.Object3D;
  headlightMats: THREE.MeshStandardMaterial[];
  headlightBeam?: THREE.SpotLight;
  brakeLightMats: THREE.MeshStandardMaterial[];
  leftSignalMats: THREE.MeshStandardMaterial[];
  rightSignalMats: THREE.MeshStandardMaterial[];
  leanPivot?: THREE.Group;
  bodyPivot: THREE.Group;
  seatLocalPos: THREE.Vector3;
  interiorCamPos?: THREE.Vector3;
  interiorLookAt?: THREE.Vector3;
  wheelRadius: number;
}

/** Helper to build a detailed rubber tire + alloy rim + center hub wheel. */
function makeWheel(radius: number, width: number, tireMat: THREE.Material, rimMat: THREE.Material): THREE.Group {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  tire.userData.isWheelTire = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 12), rimMat);
  rim.rotation.z = Math.PI / 2;
  rim.userData.isWheelRim = true;
  const spokeBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, radius * 1.12, radius * 0.16), rimMat);
  spokeBar.userData.isWheelRim = true;
  const spokeBar2 = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, radius * 0.16, radius * 1.12), rimMat);
  spokeBar2.userData.isWheelRim = true;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.055, 8), tireMat);
  hub.rotation.z = Math.PI / 2;
  wg.add(tire, rim, spokeBar, spokeBar2, hub);
  return wg;
}

/** Builds a detailed classic Cairo Sedan / Taxi with visible interior, rotating steering wheel, headlights, brake lights, turn signals & articulated wheels. */
export function buildSedanCar(colorHex: number, isTaxi: boolean): THREE.Group {
  const g = new THREE.Group();
  const bodyPivot = new THREE.Group();
  g.add(bodyPivot);

  const paint = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.24,
    metalness: 0.52,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });
  const blackTrim = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.55, metalness: 0.35 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x232730, roughness: 0.85, metalness: 0.08 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x3b2d23, roughness: 0.82 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.92, metalness: 0.02 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f1f2f,
    roughness: 0.1,
    metalness: 0.65,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.95 });

  // Lower sculpted body shell (below beltline so interior is open and driver is clearly visible)
  const lowerFloor = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.22, 4.12), blackTrim);
  lowerFloor.position.set(0, 0.36, 0.02);
  lowerFloor.castShadow = true;
  lowerFloor.receiveShadow = true;
  bodyPivot.add(lowerFloor);

  // Hood section (front)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.38, 1.32), paint);
  hood.position.set(0, 0.64, 1.44);
  hood.castShadow = true;
  hood.receiveShadow = true;
  hood.userData.isVehiclePaint = true;
  bodyPivot.add(hood);

  // Trunk section (rear)
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.44, 0.98), paint);
  trunk.position.set(0, 0.67, -1.52);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  trunk.userData.isVehiclePaint = true;
  bodyPivot.add(trunk);

  // Left & right side lower door panels
  [-0.81, 0.81].forEach((sx) => {
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 1.98), paint);
    sidePanel.position.set(sx, 0.64, -0.1);
    sidePanel.castShadow = true;
    sidePanel.receiveShadow = true;
    sidePanel.userData.isVehiclePaint = true;
    bodyPivot.add(sidePanel);
  });

  // Cabin roof panel + slim A/B/C pillars
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.09, 1.56), paint);
  roof.position.set(0, 1.44, -0.22);
  roof.castShadow = true;
  roof.userData.isVehiclePaint = true;
  bodyPivot.add(roof);

  [-0.76, 0.76].forEach((px) => {
    // A-pillar (front sloped)
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.09), paint);
    aPillar.position.set(px, 1.13, 0.69);
    aPillar.rotation.x = -0.45;
    aPillar.userData.isVehiclePaint = true;
    // B-pillar (center)
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.1), blackTrim);
    bPillar.position.set(px, 1.13, -0.22);
    // C-pillar (rear sloped)
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.14), paint);
    cPillar.position.set(px, 1.12, -1.04);
    cPillar.rotation.x = 0.42;
    cPillar.userData.isVehiclePaint = true;
    bodyPivot.add(aPillar, bPillar, cPillar);
  });

  // Interior floor, dashboard, console, front seats (driver Left-Hand-Drive at x = -0.36), rear bench
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.34, 0.44), interiorMat);
  dash.position.set(0, 0.84, 0.66);
  const cluster = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.14, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 0.45 })
  );
  cluster.position.set(-0.36, 0.94, 0.43);
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.9), interiorMat);
  consoleBox.position.set(0, 0.56, 0.14);
  bodyPivot.add(dash, cluster, consoleBox);

  [-0.36, 0.36].forEach((sx) => {
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.44), seatMat);
    seatBase.position.set(sx, 0.54, -0.05);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.48, 0.1), seatMat);
    seatBack.position.set(sx, 0.8, -0.24);
    seatBack.rotation.x = -0.14;
    bodyPivot.add(seatBase, seatBack);
  });
  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.14, 0.44), seatMat);
  rearBench.position.set(0, 0.56, -0.78);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.46, 0.12), seatMat);
  rearBack.position.set(0, 0.8, -0.96);
  bodyPivot.add(rearBench, rearBack);

  // Rotating steering wheel (mounted on driver side x = -0.36)
  const steeringCol = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.32, 8), blackTrim);
  steeringCol.position.set(-0.36, 0.89, 0.46);
  steeringCol.rotation.x = 1.15;
  bodyPivot.add(steeringCol);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.36, 0.95, 0.32);
  steeringWheel.rotation.x = -0.4;
  const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.02, 8, 20), blackTrim);
  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), chromeMat);
  swHub.rotation.x = Math.PI / 2;
  const swSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.022), blackTrim);
  const swSpokeV = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.16, 0.022), blackTrim);
  swSpokeV.position.y = -0.08;
  steeringWheel.add(swRim, swHub, swSpoke, swSpokeV);
  bodyPivot.add(steeringWheel);

  // Semi-transparent tinted cabin windows so seated driver is clearly visible
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.72), glassMat);
  frontGlass.position.set(0, 1.14, 0.71);
  frontGlass.rotation.x = -0.46;
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.68), glassMat);
  rearGlass.position.set(0, 1.13, -1.06);
  rearGlass.rotation.x = Math.PI + 0.42;
  [-0.79, 0.79].forEach((gx) => {
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.48), glassMat);
    sg.position.set(gx, 1.14, -0.18);
    sg.rotation.y = Math.PI / 2;
    bodyPivot.add(sg);
  });
  bodyPivot.add(frontGlass, rearGlass);

  // Front & rear bumpers + radiator grille + chrome trim
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.19, 0.22), blackTrim);
  frontBumper.position.set(0, 0.4, 2.08);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.19, 0.22), blackTrim);
  rearBumper.position.set(0, 0.42, -2.02);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.08), chromeMat);
  grille.position.set(0, 0.58, 2.12);
  bodyPivot.add(frontBumper, rearBumper, grille);

  // Curved fender wheel-arch lips, chrome door handles, twin exhausts, wipers & roof antenna
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const plateStripMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });
  [2.19, -2.13].forEach((pz, idx) => {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.025), plateMat);
    plate.position.set(0, 0.42, pz);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.028), plateStripMat);
    strip.position.set(0, 0.47, pz + (idx === 0 ? 0.002 : -0.002));
    bodyPivot.add(plate, strip);
  });
  [-0.89, 0.89].forEach((sx) => {
    [-0.1, -0.78].forEach((hz) => {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.14), chromeMat);
      handle.position.set(sx, 0.78, hz);
      bodyPivot.add(handle);
    });
    // Wheel arch flared eyebrows
    [1.24, -1.2].forEach((wz) => {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.048, 6, 14, Math.PI), blackTrim);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx, 0.34, wz);
      bodyPivot.add(arch);
    });
  });
  // Twin exhaust tailpipes + windshield wipers + roof antenna
  [-0.48, -0.34].forEach((ex) => {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.18, 10), chromeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(ex, 0.29, -2.09);
    bodyPivot.add(tip);
  });
  [-0.28, 0.28].forEach((wx) => {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.02, 0.02), blackTrim);
    wiper.position.set(wx, 0.87, 0.91);
    wiper.rotation.z = 0.08;
    bodyPivot.add(wiper);
  });
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.44, 6), blackTrim);
  antenna.position.set(0, 1.66, -0.72);
  antenna.rotation.x = -0.32;
  bodyPivot.add(antenna);

  // Side mirrors
  [-0.96, 0.96].forEach((mx) => {
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.12), blackTrim);
    mir.position.set(mx, 0.94, 0.56);
    bodyPivot.add(mir);
  });

  // Headlights, brake lights & amber turn signals
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.75 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 0.35 });
  const leftSigMat = new THREE.MeshStandardMaterial({ color: 0x92400e, emissive: 0xf59e0b, emissiveIntensity: 0.05 });
  const rightSigMat = new THREE.MeshStandardMaterial({ color: 0x92400e, emissive: 0xf59e0b, emissiveIntensity: 0.05 });

  [-0.64, 0.64].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.06), hlMat);
    hl.position.set(hx, 0.61, 2.11);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.06), tlMat);
    tl.position.set(hx, 0.64, -2.02);
    const sigMat = hx > 0 ? leftSigMat : rightSigMat; // +X is car's left when facing +Z
    const sigF = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.065), sigMat);
    sigF.position.set(hx + (hx > 0 ? 0.19 : -0.19), 0.61, 2.11);
    const sigR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.065), sigMat);
    sigR.position.set(hx + (hx > 0 ? 0.19 : -0.19), 0.64, -2.02);
    bodyPivot.add(hl, tl, sigF, sigR);
  });

  // Real dynamic headlight beam (toggled by lights button!)
  const headlightBeam = new THREE.SpotLight(0xfff4cc, 0, 26, Math.PI * 0.24, 0.55, 1.3);
  headlightBeam.position.set(0, 0.72, 2.15);
  const beamTarget = new THREE.Object3D();
  beamTarget.position.set(0, 0.2, 12.0);
  bodyPivot.add(headlightBeam, beamTarget);
  headlightBeam.target = beamTarget;

  // Classic Cairo black-and-white/amber TAXI rooftop sign + side stripe
  if (isTaxi) {
    const signBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.22), new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    }));
    signBase.position.set(0, 1.56, -0.18);
    [-0.89, 0.89].forEach((sx) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 3.85), blackTrim);
      stripe.position.set(sx, 0.68, 0.02);
      bodyPivot.add(stripe);
    });
    bodyPivot.add(signBase);
  }

  // 4 alloy wheels grounded cleanly at y=0 (front wheels steer on Y, all spin on X)
  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Object3D[] = [];
  const wheelRadius = 0.33;
  [[-0.86, 1.24, true], [0.86, 1.24, true], [-0.86, -1.2, false], [0.86, -1.2, false]].forEach(([wx, wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx as number, wheelRadius, wz as number);
    const w = makeWheel(wheelRadius, 0.24, tireMat, rimMat);
    pivot.add(w);
    g.add(pivot);
    wheels.push(w);
    if (isFront) frontSteerPivots.push(pivot);
  });

  const rig: VehicleRigHandles = {
    wheels,
    frontSteerPivots,
    steeringWheel,
    headlightMats: [hlMat],
    headlightBeam,
    brakeLightMats: [tlMat],
    leftSignalMats: [leftSigMat],
    rightSignalMats: [rightSigMat],
    bodyPivot,
    seatLocalPos: new THREE.Vector3(-0.36, 0.34, -0.06),
    interiorCamPos: new THREE.Vector3(-0.36, 1.18, -0.02),
    interiorLookAt: new THREE.Vector3(-0.22, 0.96, 3.8),
    wheelRadius,
  };
  g.userData.rig = rig;
  return g;
}

/** Builds a detailed classic Egyptian 3-wheeled Tok-Tok with rounded canopy, handlebar, seats & cowl. */
export function buildTokTok(): THREE.Group {
  const g = new THREE.Group();
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.36, metalness: 0.45 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48, metalness: 0.12 });
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.88, side: THREE.DoubleSide });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.28, metalness: 0.85 });

  // Lower body shell + passenger bench
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.48, 1.65), blackMat);
  base.position.set(0, 0.46, -0.18);
  base.castShadow = true;
  const frontCowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.78, 12, 1, false, -Math.PI / 2, Math.PI), yellowMat);
  frontCowl.position.set(0, 0.62, 0.65);
  frontCowl.castShadow = true;
  const windshield = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.42, roughness: 0.1 })
  );
  windshield.position.set(0, 1.24, 0.66);
  windshield.rotation.x = -0.25;
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 0.44), seatMat);
  bench.position.set(0, 0.74, -0.65);
  const backRest = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.36, 0.12), seatMat);
  backRest.position.set(0, 0.96, -0.84);
  g.add(base, frontCowl, windshield, bench, backRest);

  // Curved arched canopy roof + 4 slim tubular steel posts
  const roofCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.56, -0.95),
    new THREE.Vector3(0, 1.62, 0.0),
    new THREE.Vector3(0, 1.52, 0.72),
  ]);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.1, 1.72), canvasMat);
  canopy.position.set(0, 1.58, -0.1);
  canopy.castShadow = true;
  g.add(canopy);
  void roofCurve;
  [[-0.56, 0.62], [0.56, 0.62], [-0.56, -0.88], [0.56, -0.88]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.96, 6), blackMat);
    p.position.set(px, 1.1, pz);
    g.add(p);
  });

  // Headlight & front handlebars
  const hl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.08, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 1.0 })
  );
  hl.rotation.x = Math.PI / 2;
  hl.position.set(0, 0.66, 1.14);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 6), rimMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.95, 0.56);
  g.add(hl, bar);

  // 3 realistic small rubber tires (1 front, 2 rear)
  const fWheel = makeWheel(0.24, 0.16, tireMat, rimMat);
  fWheel.position.set(0, 0.24, 0.85);
  const rlWheel = makeWheel(0.24, 0.16, tireMat, rimMat);
  rlWheel.position.set(-0.62, 0.24, -0.68);
  const rrWheel = makeWheel(0.24, 0.16, tireMat, rimMat);
  rrWheel.position.set(0.62, 0.24, -0.68);
  g.add(fWheel, rlWheel, rrWheel);
  return g;
}

/** Builds an articulated Egyptian commuter motorcycle / sport bike with steerable front fork, leaning body, spinning wheels, headlight & brake light. */
export function buildMotorbike(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const leanPivot = new THREE.Group();
  g.add(leanPivot);

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.92 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.2, metalness: 0.92 });
  const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.55 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1f1916, roughness: 0.8 });
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.7 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 0.35 });
  const wheelRadius = 0.28;

  // Rear wheel (fixed yaw, spins on X)
  const wR = makeWheel(wheelRadius, 0.14, tireMat, chromeMat);
  wR.position.set(0, wheelRadius, -0.62);
  leanPivot.add(wR);

  // Front steering assembly pivot (turns fork + handlebar + front wheel + headlight together!)
  const frontSteer = new THREE.Group();
  frontSteer.position.set(0, 0, 0.45);
  leanPivot.add(frontSteer);

  const wF = makeWheel(wheelRadius, 0.12, tireMat, chromeMat);
  wF.position.set(0, wheelRadius, 0.2);
  frontSteer.add(wF);

  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 6), chromeMat);
  fork.position.set(0, 0.62, 0.07);
  fork.rotation.x = -0.35;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 6), chromeMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, 0.96, -0.03);
  const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.09, 12), hlMat);
  hl.rotation.x = Math.PI / 2;
  hl.position.set(0, 0.84, 0.11);
  frontSteer.add(fork, handle, hl);

  const headlightBeam = new THREE.SpotLight(0xfff4cc, 0, 22, Math.PI * 0.22, 0.55, 1.3);
  headlightBeam.position.set(0, 0.84, 0.16);
  const beamTarget = new THREE.Object3D();
  beamTarget.position.set(0, 0.2, 10.0);
  frontSteer.add(headlightBeam, beamTarget);
  headlightBeam.target = beamTarget;

  const tankPts = [
    new THREE.Vector2(0.0, -0.26),
    new THREE.Vector2(0.11, -0.22),
    new THREE.Vector2(0.16, -0.02),
    new THREE.Vector2(0.17, 0.14),
    new THREE.Vector2(0.1, 0.25),
    new THREE.Vector2(0.0, 0.28),
  ];
  const tank = new THREE.Mesh(new THREE.LatheGeometry(tankPts, 14), paint);
  tank.rotation.x = Math.PI / 2;
  tank.scale.set(0.95, 1.0, 0.88);
  tank.position.set(0, 0.8, 0.16);
  tank.castShadow = true;
  tank.userData.isVehiclePaint = true;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.62), seatMat);
  seat.position.set(0, 0.72, -0.3);
  seat.castShadow = true;
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.42), chromeMat);
  engine.position.set(0, 0.45, -0.02);
  const rearFender = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 6, 12, Math.PI * 0.85), paint);
  rearFender.rotation.y = Math.PI / 2;
  rearFender.position.set(0, wheelRadius, -0.62);
  rearFender.userData.isVehiclePaint = true;
  const frontFender = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.048, 6, 12, Math.PI * 0.72), paint);
  frontFender.rotation.y = Math.PI / 2;
  frontFender.position.set(0, wheelRadius, 0.2);
  frontFender.userData.isVehiclePaint = true;
  frontSteer.add(frontFender);
  // Dual rear shock springs, mirrors, footpegs, license plate
  [-0.14, 0.14].forEach((sx) => {
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 8), chromeMat);
    shock.position.set(sx, 0.5, -0.48);
    shock.rotation.x = 0.28;
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 6), tireMat);
    peg.rotation.z = Math.PI / 2;
    peg.position.set(sx * 1.45, 0.34, -0.14);
    const mirrorStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), chromeMat);
    mirrorStem.position.set(sx * 2.2, 1.07, -0.03);
    mirrorStem.rotation.z = sx > 0 ? -0.25 : 0.25;
    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.028), tireMat);
    mirrorHead.position.set(sx * 2.55, 1.18, -0.03);
    leanPivot.add(shock, peg);
    frontSteer.add(mirrorStem, mirrorHead);
  });
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.72, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2 + 0.1;
  exhaust.position.set(0.18, 0.32, -0.45);
  const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.32, 8, 1, true, 0, Math.PI), tireMat);
  heatShield.rotation.x = Math.PI / 2 + 0.1;
  heatShield.position.set(0.19, 0.33, -0.35);
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), tlMat);
  tailLight.position.set(0, 0.7, -0.64);
  const motoPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.02), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
  motoPlate.position.set(0, 0.54, -0.78);
  leanPivot.add(tank, seat, engine, rearFender, exhaust, heatShield, tailLight, motoPlate);

  const rig: VehicleRigHandles = {
    wheels: [wF, wR],
    frontSteerPivots: [frontSteer],
    headlightMats: [hlMat],
    headlightBeam,
    brakeLightMats: [tlMat],
    leftSignalMats: [],
    rightSignalMats: [],
    leanPivot,
    bodyPivot: leanPivot,
    seatLocalPos: new THREE.Vector3(0, 0.42, -0.22),
    interiorCamPos: new THREE.Vector3(0, 1.52, -0.15),
    interiorLookAt: new THREE.Vector3(0, 1.12, 4.2),
    wheelRadius,
  };
  g.userData.rig = rig;
  return g;
}

/** Builds a detailed traditional Egyptian wooden Foul Cart (عربية فول) with brass qedra pot & striped canopy. */
export function buildFoulCart(textures: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.walnutWood, normalMap: textures.woodNormal, roughness: 0.62 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.48, metalness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a437, roughness: 0.25, metalness: 0.9 });
  const awningMat = new THREE.MeshStandardMaterial({ map: textures.awningStripe, roughness: 0.85, side: THREE.DoubleSide });

  // Paneled wagon box
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.78, 1.92), woodMat);
  body.position.y = 0.78;
  body.castShadow = true;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 2.02), new THREE.MeshStandardMaterial({ color: 0xd4dae0, roughness: 0.35, metalness: 0.75 }));
  counter.position.y = 1.19;
  g.add(body, counter);

  // Sculpted Brass Foul Pot (قدرة فول) using LatheGeometry!
  const qedraPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.02),
    new THREE.Vector2(0.28, 0.14),
    new THREE.Vector2(0.24, 0.30),
    new THREE.Vector2(0.15, 0.38),
    new THREE.Vector2(0.18, 0.44),
  ];
  const qedra = new THREE.Mesh(new THREE.LatheGeometry(qedraPts, 16), brassMat);
  qedra.position.set(0, 1.22, -0.35);
  qedra.castShadow = true;
  g.add(qedra);

  // Pickle/salad jars & stack of Egyptian Baladi bread
  const jarMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.18, transparent: true, opacity: 0.85 });
  [-0.28, 0.28].forEach((jx) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 10), jarMat);
    jar.position.set(jx, 1.31, 0.28);
    g.add(jar);
  });
  for (let i = 0; i < 4; i++) {
    const loaf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.025, 12),
      new THREE.MeshStandardMaterial({ color: 0xc2935a, roughness: 0.92 })
    );
    loaf.position.set(0, 1.23 + i * 0.028, 0.62);
    g.add(loaf);
  }

  // Overhead canopy posts & striped cloth roof
  [[-0.54, -0.92], [0.54, -0.92], [-0.54, 0.92], [0.54, 0.92]].forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.15, 6), ironMat);
    pole.position.set(px, 1.76, pz);
    g.add(pole);
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 2.22), awningMat);
  roof.position.y = 2.34;
  roof.castShadow = true;
  g.add(roof);

  // Spoked wooden wheels
  [-0.62, 0.62].forEach((wx) => {
    const wg = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 18), ironMat);
    rim.rotation.y = Math.PI / 2;
    wg.add(rim);
    for (let s = 0; s < 6; s++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 6), woodMat);
      sp.rotation.x = (s / 6) * Math.PI;
      wg.add(sp);
    }
    wg.position.set(wx, 0.4, 0);
    g.add(wg);
  });
  return g;
}

/** Builds a realistic Egyptian Date Palm tree with curved fibrous trunk & arching ribbed fronds. */
export function buildDatePalm(textures: ProceduralTextures, height = 6.8, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.palmBark,
    normalMap: textures.palmBarkNormal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.95,
  });
  const bendX = ((seed % 3) - 1) * 0.45;
  const bendZ = ((seed % 2) - 0.5) * 0.4;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(bendX * 0.5, height * 0.35, bendZ * 0.4),
    new THREE.Vector3(bendX, height * 0.72, bendZ * 0.7),
    new THREE.Vector3(bendX * 0.85, height, bendZ),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.24, 9, false);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const top = curve.getPoint(1);
  // Date clusters beneath crown
  const dateMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
  for (let d = 0; d < 3; d++) {
    const a = (d / 3) * Math.PI * 2;
    const cl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), dateMat);
    cl.scale.set(0.8, 1.4, 0.8);
    cl.position.set(top.x + Math.sin(a) * 0.32, top.y - 0.24, top.z + Math.cos(a) * 0.32);
    g.add(cl);
  }

  // Arching sculpted palm fronds using tapered curved Extrude/Tube leaf blades!
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x36662c,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const frondCount = 10;
  for (let i = 0; i < frondCount; i++) {
    const a = (i / frondCount) * Math.PI * 2 + (seed * 0.4);
    const tier = i % 2 === 0 ? 0.3 : 0.75;
    const fGrp = new THREE.Group();
    fGrp.position.copy(top);
    fGrp.rotation.y = a;

    // Arching blade built from 3 angled tapered segments for realistic palm droop
    let py = 0;
    let pz = 0;
    const segLens = [1.05, 1.05, 0.95];
    const segAngles = [-0.25 + tier * 0.35, 0.15 + tier * 0.25, 0.58 + tier * 0.15];
    const segWidths = [0.42, 0.62, 0.3];
    for (let s = 0; s < 3; s++) {
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(segWidths[s], segLens[s]), frondMat);
      blade.rotation.x = Math.PI / 2 + segAngles[s];
      blade.position.set(0, py - Math.sin(segAngles[s]) * (segLens[s] * 0.5), pz + Math.cos(segAngles[s]) * (segLens[s] * 0.5));
      blade.castShadow = true;
      fGrp.add(blade);
      py -= Math.sin(segAngles[s]) * segLens[s];
      pz += Math.cos(segAngles[s]) * segLens[s];
    }
    g.add(fGrp);
  }
  return g;
}

/** Builds an articulated classic/mountain Egyptian Bicycle with leaning body, steerable fork/handlebars, spinning spoked wheels & lamp/reflector. */
export function buildBicycle(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const leanPivot = new THREE.Group();
  g.add(leanPivot);

  const frameMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.9 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1f1916, roughness: 0.85 });
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.45 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 0.3 });
  const wheelRadius = 0.32;

  const makeBikeWheel = (z: number) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius, 0.036, 8, 22), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    tire.userData.isWheelTire = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.015, 6, 20), rimMat);
    rim.rotation.y = Math.PI / 2;
    rim.userData.isWheelRim = true;
    wg.add(tire, rim);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 4), rimMat);
      sp.rotation.x = (i / 6) * Math.PI;
      wg.add(sp);
    }
    wg.position.set(0, wheelRadius + 0.02, z);
    return wg;
  };

  const rearWheel = makeBikeWheel(-0.54);
  leanPivot.add(rearWheel);

  const addTube = (parent: THREE.Object3D, p1: THREE.Vector3, p2: THREE.Vector3, r = 0.022, mat: THREE.Material = frameMat) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    mesh.userData.isVehiclePaint = mat === frameMat;
    parent.add(mesh);
  };

  const bb = new THREE.Vector3(0, 0.36, -0.05);
  const seatTop = new THREE.Vector3(0, 0.84, -0.2);
  const headTop = new THREE.Vector3(0, 0.88, 0.38);
  const headBot = new THREE.Vector3(0, 0.72, 0.44);
  const rearAxle = new THREE.Vector3(0, 0.34, -0.54);

  addTube(leanPivot, bb, seatTop);
  addTube(leanPivot, bb, headBot);
  addTube(leanPivot, seatTop, headTop);
  addTube(leanPivot, headBot, headTop);
  addTube(leanPivot, bb, rearAxle, 0.016);
  addTube(leanPivot, seatTop, rearAxle, 0.015);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.24), seatMat);
  saddle.position.set(0, 0.9, -0.22);
  const tailReflector = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.03), tlMat);
  tailReflector.position.set(0, 0.82, -0.34);
  // Crankset, chainring, chain guard, pedals, water bottle & kickstand
  const chainring = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.015, 16), rimMat);
  chainring.rotation.z = Math.PI / 2;
  chainring.position.set(0.055, 0.36, -0.05);
  const chain = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.52), tireMat);
  chain.position.set(0.055, 0.35, -0.3);
  [-0.085, 0.085].forEach((px, idx) => {
    const crank = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.15, 0.02), rimMat);
    crank.position.set(px, 0.36 + (idx === 0 ? -0.06 : 0.06), -0.05);
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.065), tireMat);
    pedal.position.set(px + (idx === 0 ? -0.04 : 0.04), 0.36 + (idx === 0 ? -0.13 : 0.13), -0.05);
    leanPivot.add(crank, pedal);
  });
  const bottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.16, 10),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
  );
  bottle.position.set(0, 0.58, 0.12);
  bottle.rotation.x = 0.65;
  leanPivot.add(saddle, tailReflector, chainring, chain, bottle);

  // Steerable front fork + handlebars + rubber grips + brass bell + front wheel + headlamp
  const frontSteer = new THREE.Group();
  frontSteer.position.set(0, 0, 0.41);
  leanPivot.add(frontSteer);

  const frontWheel = makeBikeWheel(0.15);
  frontSteer.add(frontWheel);
  addTube(frontSteer, new THREE.Vector3(0, 0.72, 0.03), new THREE.Vector3(0, 0.34, 0.15), 0.018);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6), rimMat);
  stem.position.set(0, 0.95, -0.05);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 6), rimMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.0, -0.05);
  [-0.25, 0.25].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), tireMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 1.0, -0.05);
    frontSteer.add(grip);
  });
  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 })
  );
  bell.position.set(0.13, 1.02, -0.05);
  const frontLamp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.06), hlMat);
  frontLamp.position.set(0, 0.92, 0.03);
  frontSteer.add(stem, bar, bell, frontLamp);

  const rig: VehicleRigHandles = {
    wheels: [frontWheel, rearWheel],
    frontSteerPivots: [frontSteer],
    headlightMats: [hlMat],
    brakeLightMats: [tlMat],
    leftSignalMats: [],
    rightSignalMats: [],
    leanPivot,
    bodyPivot: leanPivot,
    seatLocalPos: new THREE.Vector3(0, 0.48, -0.22),
    interiorCamPos: new THREE.Vector3(0, 1.56, -0.18),
    interiorLookAt: new THREE.Vector3(0, 1.15, 4.0),
    wheelRadius,
  };
  g.userData.rig = rig;
  return g;
}

/** Updates vehicle paint color & wheel rim style live when customized in the Repair Garage! */
export function applyVehicleCustomization(group: THREE.Group, paintHex: string, wheelStyle: string): void {
  const paintCol = new THREE.Color(paintHex);
  const rimCol =
    wheelStyle === 'sport'
      ? 0xf5a623
      : wheelStyle === 'classic'
      ? 0xf8fafc
      : wheelStyle === 'offroad'
      ? 0x334155
      : 0xcbd5e1;

  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mat = obj.material;
    if (!(mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial)) return;
    if (obj.userData.isVehiclePaint) {
      mat.color.copy(paintCol);
    } else if (mat instanceof THREE.MeshPhysicalMaterial && mat.clearcoat > 0.5) {
      // Sedan extruded chassis material
      mat.color.copy(paintCol);
    } else if (obj.userData.isWheelRim || (mat.metalness > 0.85 && mat.roughness < 0.3 && obj.geometry instanceof THREE.CylinderGeometry)) {
      mat.color.setHex(rimCol);
    }
    if (obj.userData.isWheelTire) {
      obj.scale.setScalar(wheelStyle === 'offroad' ? 1.12 : 1.0);
    }
  });
}

