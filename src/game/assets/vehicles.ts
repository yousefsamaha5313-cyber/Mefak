import * as THREE from 'three';
import { ProceduralTextures } from '../textures';

/** Helper to build a detailed rubber tire + alloy rim + center hub wheel. */
function makeWheel(radius: number, width: number, tireMat: THREE.Material, rimMat: THREE.Material): THREE.Group {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 12), rimMat);
  rim.rotation.z = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.05, 8), tireMat);
  hub.rotation.z = Math.PI / 2;
  wg.add(tire, rim, hub);
  return wg;
}

/** Builds a detailed classic Cairo Sedan / Taxi with contoured profile, sloped windshield, mirrors, bumpers & roof sign. */
export function buildSedanCar(colorHex: number, isTaxi: boolean): THREE.Group {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.24,
    metalness: 0.52,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
  });
  const blackTrim = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.55, metalness: 0.35 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.92, metalness: 0.02 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f1f2f, roughness: 0.1, metalness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.95 });

  // Sculpted side profile extruded along X for genuine automotive silhouette!
  const shape = new THREE.Shape();
  shape.moveTo(-2.05, 0.34);
  shape.lineTo(-2.05, 0.72); // rear bumper/trunk face
  shape.lineTo(-1.38, 0.82); // trunk lid
  shape.lineTo(-0.88, 1.38); // rear window slope
  shape.lineTo(0.45, 1.40);  // roof
  shape.lineTo(1.06, 0.84);  // windshield slope
  shape.lineTo(2.02, 0.68);  // hood slope
  shape.lineTo(2.12, 0.36);  // nose
  shape.lineTo(-2.05, 0.34);

  const carGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.66,
    bevelEnabled: true,
    bevelSize: 0.07,
    bevelThickness: 0.07,
    bevelSegments: 2,
  });
  carGeo.center();
  carGeo.rotateY(-Math.PI / 2); // Align forward along +Z
  const chassis = new THREE.Mesh(carGeo, paint);
  chassis.position.set(0, 0.86, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  // Dark cabin window glazing band
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.44, 1.65), glassMat);
  sideGlass.position.set(0, 1.13, -0.18);
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.56), glassMat);
  frontGlass.position.set(0, 1.14, 0.78);
  frontGlass.rotation.x = -0.86;
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.52), glassMat);
  rearGlass.position.set(0, 1.13, -1.16);
  rearGlass.rotation.x = Math.PI + 0.82;
  g.add(sideGlass, frontGlass, rearGlass);

  // Front & rear bumpers + radiator grille + chrome trim
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.19, 0.24), blackTrim);
  frontBumper.position.set(0, 0.4, 2.08);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.19, 0.22), blackTrim);
  rearBumper.position.set(0, 0.42, -2.02);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.08), chromeMat);
  grille.position.set(0, 0.58, 2.13);
  g.add(frontBumper, rearBumper, grille);

  // Side mirrors
  [-0.96, 0.96].forEach((mx) => {
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.12), blackTrim);
    mir.position.set(mx, 0.94, 0.56);
    g.add(mir);
  });

  // Headlights & red taillights
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfbbf24, emissiveIntensity: 0.75 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.55 });
  [-0.64, 0.64].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.06), hlMat);
    hl.position.set(hx, 0.61, 2.12);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.06), tlMat);
    tl.position.set(hx, 0.64, -2.06);
    g.add(hl, tl);
  });

  // Classic Cairo black-and-white/amber TAXI rooftop sign + checkered side stripe
  if (isTaxi) {
    const signBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.22), new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    }));
    signBase.position.set(0, 1.54, 0.02);
    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.14, 3.85), blackTrim);
    stripeL.position.set(0, 0.68, 0.02);
    g.add(signBase, stripeL);
  }

  // 4 alloy wheels grounded cleanly at y=0
  [[-0.86, 1.24], [0.86, 1.24], [-0.86, -1.2], [0.86, -1.2]].forEach(([wx, wz]) => {
    const w = makeWheel(0.33, 0.24, tireMat, rimMat);
    w.position.set(wx, 0.33, wz);
    g.add(w);
  });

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

/** Builds a parked Egyptian commuter motorcycle / scooter. */
export function buildMotorbike(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.92 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.2, metalness: 0.92 });
  const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.55 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1f1916, roughness: 0.8 });

  const wF = makeWheel(0.28, 0.12, tireMat, chromeMat);
  wF.position.set(0, 0.28, 0.65);
  const wR = makeWheel(0.28, 0.14, tireMat, chromeMat);
  wR.position.set(0, 0.28, -0.62);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.54), paint);
  tank.position.set(0, 0.78, 0.22);
  tank.userData.isVehiclePaint = true;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.62), seatMat);
  seat.position.set(0, 0.72, -0.3);
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.42), chromeMat);
  engine.position.set(0, 0.45, -0.02);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 6), chromeMat);
  fork.position.set(0, 0.62, 0.52);
  fork.rotation.x = -0.35;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 6), chromeMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, 0.96, 0.42);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.68, 8), chromeMat);
  exhaust.rotation.x = Math.PI / 2 + 0.1;
  exhaust.position.set(0.18, 0.32, -0.45);
  g.add(wF, wR, tank, seat, engine, fork, handle, exhaust);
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

/** Builds a detailed classic/mountain Egyptian Bicycle. */
export function buildBicycle(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.9 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1f1916, roughness: 0.85 });

  const makeBikeWheel = (z: number) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 8, 22), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.015, 6, 20), rimMat);
    rim.rotation.y = Math.PI / 2;
    rim.userData.isWheelRim = true;
    wg.add(tire, rim);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 4), rimMat);
      sp.rotation.x = (i / 6) * Math.PI;
      wg.add(sp);
    }
    wg.position.set(0, 0.34, z);
    return wg;
  };
  g.add(makeBikeWheel(0.56), makeBikeWheel(-0.54));

  const addTube = (p1: THREE.Vector3, p2: THREE.Vector3, r = 0.022, mat: THREE.Material = frameMat) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    mesh.userData.isVehiclePaint = mat === frameMat;
    g.add(mesh);
  };

  const bb = new THREE.Vector3(0, 0.36, -0.05);
  const seatTop = new THREE.Vector3(0, 0.84, -0.2);
  const headTop = new THREE.Vector3(0, 0.88, 0.38);
  const headBot = new THREE.Vector3(0, 0.72, 0.44);
  const rearAxle = new THREE.Vector3(0, 0.34, -0.54);
  const frontAxle = new THREE.Vector3(0, 0.34, 0.56);

  addTube(bb, seatTop);
  addTube(bb, headBot);
  addTube(seatTop, headTop);
  addTube(headBot, headTop);
  addTube(bb, rearAxle, 0.016);
  addTube(seatTop, rearAxle, 0.015);
  addTube(headBot, frontAxle, 0.018);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.24), seatMat);
  saddle.position.set(0, 0.9, -0.22);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6), rimMat);
  stem.position.set(0, 0.95, 0.36);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 6), rimMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.0, 0.36);
  g.add(saddle, stem, bar);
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

