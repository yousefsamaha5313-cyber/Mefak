import * as THREE from 'three';
import { ProceduralTextures } from '../textures';

export interface BuildingOptions {
  x: number;
  z: number;
  width: number;
  floors: number;
  depth: number;
  facingDir: 1 | -1; // +1 faces East (+X), -1 faces West (-X)
  plasterMat: THREE.MeshStandardMaterial;
  addUnfinishedBrickTop?: boolean;
  seed?: number;
}

/** Shared reusable materials built once for the neighborhood to minimize draw state switches. */
export interface ArchSharedMats {
  brickMat: THREE.MeshStandardMaterial;
  concreteMat: THREE.MeshStandardMaterial;
  darkMetalMat: THREE.MeshStandardMaterial;
  rustMetalMat: THREE.MeshStandardMaterial;
  shutterGreenMat: THREE.MeshStandardMaterial;
  shutterBlueMat: THREE.MeshStandardMaterial;
  woodFrameMat: THREE.MeshStandardMaterial;
  corrugatedMat: THREE.MeshStandardMaterial;
  railingMat: THREE.MeshStandardMaterial;
  acBodyMat: THREE.MeshStandardMaterial;
  dishMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  tankMat: THREE.MeshStandardMaterial;
  pvcMat: THREE.MeshStandardMaterial;
  glassReflectMat: THREE.MeshStandardMaterial;
  clothColors: THREE.MeshStandardMaterial[];
}

export function createArchSharedMats(textures: ProceduralTextures): ArchSharedMats {
  return {
    brickMat: new THREE.MeshStandardMaterial({
      map: textures.brickAlbedo,
      normalMap: textures.brickNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.92,
      metalness: 0.02,
    }),
    concreteMat: new THREE.MeshStandardMaterial({
      map: textures.sidewalk,
      normalMap: textures.sidewalkNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.9,
      metalness: 0.02,
    }),
    darkMetalMat: new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.42, metalness: 0.82 }),
    rustMetalMat: new THREE.MeshStandardMaterial({ color: 0x5c3624, roughness: 0.78, metalness: 0.55 }),
    shutterGreenMat: new THREE.MeshStandardMaterial({ color: 0x2d5a46, roughness: 0.68, metalness: 0.08 }),
    shutterBlueMat: new THREE.MeshStandardMaterial({ color: 0x355c7d, roughness: 0.68, metalness: 0.08 }),
    woodFrameMat: new THREE.MeshStandardMaterial({
      map: textures.walnutWood,
      normalMap: textures.woodNormal,
      roughness: 0.62,
      metalness: 0.04,
    }),
    corrugatedMat: new THREE.MeshStandardMaterial({
      map: textures.corrugatedAlbedo,
      normalMap: textures.corrugatedNormal,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughness: 0.52,
      metalness: 0.72,
    }),
    railingMat: new THREE.MeshStandardMaterial({
      map: textures.railingAlpha,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.52,
      metalness: 0.75,
    }),
    acBodyMat: new THREE.MeshStandardMaterial({ color: 0xd8d4ca, roughness: 0.52, metalness: 0.25 }),
    dishMat: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.38, metalness: 0.45, side: THREE.DoubleSide }),
    brassMat: new THREE.MeshStandardMaterial({ color: 0xd4a437, roughness: 0.24, metalness: 0.92 }),
    chromeMat: new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.2, metalness: 0.94 }),
    tankMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.2 }),
    pvcMat: new THREE.MeshStandardMaterial({ color: 0xc9c4b9, roughness: 0.62, metalness: 0.05 }),
    glassReflectMat: new THREE.MeshStandardMaterial({
      color: 0x1a2c3d,
      roughness: 0.14,
      metalness: 0.85,
      emissive: 0xf5a623,
      emissiveIntensity: 0.06,
    }),
    clothColors: [
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.92, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.92, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.92, side: THREE.DoubleSide }),
    ],
  };
}

/** Builds a detailed split Air-Conditioning outdoor condenser unit with fan grille & copper pipe. */
export function buildAcUnit(mats: ArchSharedMats): THREE.Group {
  const g = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.54, 0.32), mats.acBodyMat);
  housing.castShadow = true;
  g.add(housing);
  // Fan shroud circle
  const fanRecess = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 14), mats.darkMetalMat);
  fanRecess.rotation.x = Math.PI / 2;
  fanRecess.position.set(-0.14, 0, 0.155);
  g.add(fanRecess);
  // Side louver grille slats
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.02), mats.darkMetalMat);
    slat.position.set(0.22, i * 0.08, 0.16);
    g.add(slat);
  }
  // L-shaped steel wall brackets
  [-0.26, 0.26].forEach((bx) => {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.38), mats.rustMetalMat);
    br.position.set(bx, -0.29, -0.02);
    const diag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.04), mats.rustMetalMat);
    diag.rotation.x = 0.65;
    diag.position.set(bx, -0.39, -0.1);
    g.add(br, diag);
  });
  // Copper/PVC drain pipe curling into wall
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.36, -0.12, 0.04),
    new THREE.Vector3(0.45, -0.18, -0.06),
    new THREE.Vector3(0.45, -0.65, -0.12),
  ]);
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 8, 0.022, 6, false), mats.pvcMat);
  g.add(pipe);
  return g;
}

/** Builds a realistic parabolic satellite dish mounted on a rooftop mast. */
export function buildSatelliteDish(mats: ArchSharedMats): THREE.Group {
  const g = new THREE.Group();
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.1, 8), mats.darkMetalMat);
  mast.position.y = 0.55;
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.02),
    new THREE.Vector2(0.38, 0.09),
    new THREE.Vector2(0.52, 0.21),
  ];
  const dish = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), mats.dishMat);
  dish.position.set(0, 1.05, 0.08);
  dish.rotation.x = 0.95;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), mats.darkMetalMat);
  arm.position.set(0, 1.16, 0.28);
  arm.rotation.x = 1.0;
  const lnb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.1), mats.acBodyMat);
  lnb.position.set(0, 1.28, 0.46);
  g.add(mast, dish, arm, lnb);
  return g;
}

/** Adds detailed rooftop props (parapet coping, water tank, satellite dishes, exposed brick & rebar). */
export function buildRooftopDetails(
  parent: THREE.Group,
  w: number,
  d: number,
  yTop: number,
  mats: ArchSharedMats,
  seed: number
) {
  // Perimeter parapet wall
  const pH = 0.85;
  const pT = 0.24;
  const walls: [number, number, number, number][] = [
    [w, pT, 0, -d / 2 + pT / 2],
    [w, pT, 0, d / 2 - pT / 2],
    [pT, d, -w / 2 + pT / 2, 0],
    [pT, d, w / 2 - pT / 2, 0],
  ];
  walls.forEach(([ww, wd, wx, wz]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ww, pH, wd), mats.concreteMat);
    m.position.set(wx, yTop + pH / 2, wz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
  });

  // Water tank on steel stand
  const tankGrp = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 1.1), mats.rustMetalMat);
  stand.position.y = 0.3;
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.25, 14), mats.tankMat);
  tank.position.y = 1.22;
  tank.castShadow = true;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 10), mats.darkMetalMat);
  lid.position.y = 1.88;
  tankGrp.add(stand, tank, lid);
  tankGrp.position.set((seed % 2 === 0 ? -1 : 1) * (w * 0.22), yTop, -d * 0.18);
  parent.add(tankGrp);

  // Two satellite dishes aimed south-west toward Nilesat!
  const dish1 = buildSatelliteDish(mats);
  dish1.position.set(-w * 0.25, yTop, d * 0.25);
  dish1.rotation.y = 0.6 + (seed % 3) * 0.15;
  parent.add(dish1);

  const dish2 = buildSatelliteDish(mats);
  dish2.position.set(w * 0.2, yTop, d * 0.3);
  dish2.rotation.y = 0.5;
  dish2.scale.setScalar(0.82);
  parent.add(dish2);

  // Exposed concrete column rebar rods (classic Egyptian skyline signature!)
  const corners = [
    [-w / 2 + 0.35, -d / 2 + 0.35],
    [w / 2 - 0.35, -d / 2 + 0.35],
    [-w / 2 + 0.35, d / 2 - 0.35],
    [w / 2 - 0.35, d / 2 - 0.35],
  ];
  corners.forEach(([cx, cz]) => {
    const stub = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.32), mats.concreteMat);
    stub.position.set(cx, yTop + 0.36, cz);
    parent.add(stub);
    for (let r = 0; r < 2; r++) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 5), mats.rustMetalMat);
      rod.position.set(cx + (r === 0 ? -0.08 : 0.08), yTop + 1.05, cz);
      rod.rotation.z = (r === 0 ? -1 : 1) * 0.08;
      parent.add(rod);
    }
  });
}

/** Builds a detailed Egyptian facade window bay with shutters, frame, sill, and reflective glass. */
export function buildWindowBay(
  mats: ArchSharedMats,
  windowGlowMeshes: THREE.Mesh[],
  withBalcony: boolean,
  shutterVariant: 'green' | 'blue',
  hasLaundry: boolean,
  seed: number
): THREE.Group {
  const g = new THREE.Group();
  const shutterMat = shutterVariant === 'green' ? mats.shutterGreenMat : mats.shutterBlueMat;

  // Stone surround frame
  const outerW = 1.48;
  const outerH = withBalcony ? 2.15 : 1.52;
  const sill = new THREE.Mesh(new THREE.BoxGeometry(outerW + 0.14, 0.1, 0.22), mats.concreteMat);
  sill.position.set(0, -outerH / 2 - 0.03, 0.07);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(outerW + 0.12, 0.14, 0.18), mats.concreteMat);
  lintel.position.set(0, outerH / 2 + 0.05, 0.05);
  g.add(sill, lintel);

  // Dark recessed window glass
  const glassMat = mats.glassReflectMat.clone();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(outerW - 0.2, outerH - 0.14), glassMat);
  glass.position.set(0, 0, -0.02);
  windowGlowMeshes.push(glass);
  g.add(glass);

  // Window wooden mullions
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.1, outerH, 0.14), mats.woodFrameMat);
  frameL.position.set(-outerW / 2 + 0.05, 0, 0.02);
  const frameR = frameL.clone();
  frameR.position.x = outerW / 2 - 0.05;
  const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, outerH - 0.1, 0.08), mats.woodFrameMat);
  midBar.position.set(0, 0, 0.02);
  const horizBar = new THREE.Mesh(new THREE.BoxGeometry(outerW - 0.1, 0.06, 0.08), mats.woodFrameMat);
  horizBar.position.set(0, 0.12, 0.02);
  g.add(frameL, frameR, midBar, horizBar);

  // Open slatted Egyptian shutters angled outward!
  [-1, 1].forEach((side) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.42, outerH - 0.08, 0.045), shutterMat);
    sh.position.set(side * (outerW / 2 + 0.19), 0, 0.09);
    sh.rotation.y = side * -0.35;
    sh.castShadow = true;
    g.add(sh);
  });

  if (withBalcony) {
    const balW = 2.15;
    const balD = 0.92;
    const floorY = -outerH / 2 - 0.05;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(balW, 0.14, balD), mats.concreteMat);
    slab.position.set(0, floorY, balD / 2);
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    // Underside concrete corbel brackets
    [-0.78, 0.78].forEach((bx) => {
      const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.62), mats.concreteMat);
      corbel.position.set(bx, floorY - 0.18, 0.34);
      g.add(corbel);
    });

    // Iron cutout balustrade railing (front + both sides)
    const railH = 0.92;
    const frontRail = new THREE.Mesh(new THREE.PlaneGeometry(balW, railH), mats.railingMat);
    frontRail.position.set(0, floorY + 0.07 + railH / 2, balD - 0.03);
    const leftRail = new THREE.Mesh(new THREE.PlaneGeometry(balD, railH), mats.railingMat);
    leftRail.rotation.y = Math.PI / 2;
    leftRail.position.set(-balW / 2 + 0.03, floorY + 0.07 + railH / 2, balD / 2);
    const rightRail = leftRail.clone();
    rightRail.position.x = balW / 2 - 0.03;
    const handrail = new THREE.Mesh(new THREE.BoxGeometry(balW + 0.06, 0.06, 0.08), mats.darkMetalMat);
    handrail.position.set(0, floorY + 0.07 + railH, balD - 0.03);
    g.add(frontRail, leftRail, rightRail, handrail);

    // Potted balcony plant for warmth
    if (seed % 2 === 0) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.22, 8), mats.rustMetalMat);
      pot.position.set(-0.68, floorY + 0.18, 0.55);
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.18, 0),
        new THREE.MeshStandardMaterial({ color: 0x2e6f32, roughness: 0.85 })
      );
      bush.position.set(-0.68, floorY + 0.38, 0.55);
      g.add(pot, bush);
    }

    // Authentic Egyptian balcony laundry line!
    if (hasLaundry) {
      const clothes = mats.clothColors;
      for (let i = 0; i < 3; i++) {
        const cloth = new THREE.Mesh(
          new THREE.PlaneGeometry(0.32, 0.42 + (i % 2) * 0.12),
          clothes[(seed + i) % clothes.length]
        );
        cloth.position.set(-0.48 + i * 0.46, floorY + 1.05, balD + 0.08);
        cloth.rotation.x = 0.08;
        g.add(cloth);
      }
    }
  }
  return g;
}

/** Builds a complete multi-story realistic Egyptian apartment building along the street. */
export function buildEgyptianBuilding(
  opts: BuildingOptions,
  mats: ArchSharedMats,
  windowGlowMeshes: THREE.Mesh[]
): THREE.Group {
  const g = new THREE.Group();
  const seed = opts.seed ?? 1;
  const floorH = 3.35;
  const totalH = opts.floors * floorH;
  const baseH = floorH;

  // Ground base plinth with weathered darker concrete skirting
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(opts.width + 0.16, 0.55, opts.depth + 0.16), mats.concreteMat);
  plinth.position.y = 0.275;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main plastered floors
  const mainFloors = opts.addUnfinishedBrickTop ? opts.floors - 1 : opts.floors;
  const mainH = mainFloors * floorH;
  const body = new THREE.Mesh(new THREE.BoxGeometry(opts.width, mainH, opts.depth), opts.plasterMat);
  body.position.y = mainH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Subtle horizontal concrete floor slab cornice bands between stories
  for (let f = 1; f <= opts.floors; f++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(opts.width + 0.26, 0.22, opts.depth + 0.26), mats.concreteMat);
    band.position.y = f * floorH;
    band.receiveShadow = true;
    g.add(band);
  }

  // Optional iconic unfinished Egyptian red-brick upper floor
  if (opts.addUnfinishedBrickTop) {
    const topBody = new THREE.Mesh(new THREE.BoxGeometry(opts.width - 0.12, floorH, opts.depth - 0.12), mats.brickMat);
    topBody.position.y = mainH + floorH / 2;
    topBody.castShadow = true;
    topBody.receiveShadow = true;
    g.add(topBody);
  }

  // Vertical corner concrete pilasters
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, totalH, 0.42), mats.concreteMat);
      col.position.set(sx * (opts.width / 2 - 0.08), totalH / 2, sz * (opts.depth / 2 - 0.08));
      g.add(col);
    });
  });

  // Facade windows, balconies, AC units & vertical plumbing pipe facing the street
  const faceX = opts.facingDir * (opts.width / 2 + 0.02);
  const cols = Math.max(2, Math.floor(opts.depth / 3.4));
  for (let f = 1; f < opts.floors; f++) {
    const wy = f * floorH + floorH * 0.48;
    for (let c = 0; c < cols; c++) {
      const wz = -opts.depth * 0.34 + (c / Math.max(1, cols - 1)) * (opts.depth * 0.68);
      const isBalcony = (f + c + seed) % 2 === 0;
      const bay = buildWindowBay(
        mats,
        windowGlowMeshes,
        isBalcony,
        (c + seed) % 2 === 0 ? 'green' : 'blue',
        isBalcony && (f + c) % 3 === 1,
        seed + f * 3 + c
      );
      bay.position.set(faceX, wy, wz);
      bay.rotation.y = opts.facingDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(bay);

      // Exterior AC condenser unit next to selected windows
      if (!isBalcony && (f + seed) % 2 === 1 && c === 0) {
        const ac = buildAcUnit(mats);
        ac.position.set(faceX + opts.facingDir * 0.19, wy - 0.38, wz + 1.08);
        ac.rotation.y = opts.facingDir > 0 ? Math.PI / 2 : -Math.PI / 2;
        g.add(ac);
      }
    }
  }

  // Ground-floor corrugated roll-up shopfront shutter on facade
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 2.7), mats.corrugatedMat);
  shutter.position.set(faceX + opts.facingDir * 0.04, 1.32, 0);
  g.add(shutter);

  // Exterior vertical drainage pipe running down corner
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, totalH, 8), mats.pvcMat);
  pipe.position.set(faceX + opts.facingDir * 0.1, totalH / 2, opts.depth / 2 - 0.45);
  g.add(pipe);

  // Rooftop tanks, parapet, dishes & rebar
  buildRooftopDetails(g, opts.width, opts.depth, totalH, mats, seed);

  // Decorative base step right on street
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 3.0), mats.concreteMat);
  step.position.set(faceX + opts.facingDir * 0.28, baseH * 0.025, 0);
  g.add(step);

  g.position.set(opts.x, 0, opts.z);
  return g;
}

/** Builds a detailed classic Egyptian bentwood Ahwa chair (legs, stretchers, woven seat, curved backrest). */
export function buildAhwaChair(mats: ArchSharedMats): THREE.Group {
  const g = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.72 });
  const caneMat = new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.88 });

  // Seat rim & woven insert
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.036, 12), seatMat);
  seat.position.y = 0.44;
  seat.castShadow = true;
  const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 12), caneMat);
  cane.position.y = 0.442;
  g.add(seat, cane);

  // 4 tapered splayed legs
  [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.013, 0.44, 6), mats.woodFrameMat);
    leg.position.set(lx, 0.22, lz);
    leg.castShadow = true;
    g.add(leg);
  });
  // Stretcher ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 14), mats.woodFrameMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.17;
  g.add(ring);

  // Curved bentwood backrest
  [-0.14, 0.14].forEach((bx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 6), mats.woodFrameMat);
    post.position.set(bx, 0.66, -0.17);
    post.rotation.x = -0.1;
    g.add(post);
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 6, 14, Math.PI), mats.woodFrameMat);
  arch.position.set(0, 0.85, -0.2);
  arch.rotation.x = -0.12;
  g.add(arch);
  return g;
}

/** Builds a detailed brass-rimmed Egyptian Ahwa round table populated with tea glasses, coffee cups & serving tray. */
export function buildAhwaTable(mats: ArchSharedMats, withDrinks = true): THREE.Group {
  const g = new THREE.Group();
  // Cast-iron tripod pedestal base
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.34), mats.darkMetalMat);
    foot.rotation.y = a;
    foot.position.set(Math.sin(a) * 0.16, 0.025, Math.cos(a) * 0.16);
    g.add(foot);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.048, 0.72, 10), mats.darkMetalMat);
  stem.position.y = 0.38;
  stem.castShadow = true;
  // Marble-cream tabletop wrapped in spun brass rim
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.48, 0.042, 20), mats.brassMat);
  rim.position.y = 0.74;
  rim.castShadow = true;
  rim.receiveShadow = true;
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.046, 20),
    new THREE.MeshStandardMaterial({ color: 0xeae2d2, roughness: 0.25, metalness: 0.05 })
  );
  top.position.y = 0.742;
  g.add(stem, rim, top);

  if (withDrinks) {
    // Round silver serving tray
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.018, 16), mats.chromeMat);
    tray.position.set(0.05, 0.775, 0.02);
    g.add(tray);

    // Classic Egyptian glass tea cups (استكانة شاي) with amber tea inside!
    const teaGlassMat = new THREE.MeshStandardMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.55, roughness: 0.08 });
    const teaLiquidMat = new THREE.MeshStandardMaterial({ color: 0x8b2e0e, roughness: 0.15 });
    [[-0.08, -0.05], [0.16, 0.09]].forEach(([gx, gz]) => {
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.09, 10), teaGlassMat);
      glass.position.set(gx, 0.825, gz);
      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.023, 0.068, 10), teaLiquidMat);
      liquid.position.set(gx, 0.816, gz);
      g.add(glass, liquid);
    });

    // White porcelain Turkish coffee cup on saucer
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.012, 12), mats.acBodyMat);
    saucer.position.set(-0.14, 0.77, 0.14);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.052, 12), mats.acBodyMat);
    cup.position.set(-0.14, 0.80, 0.14);
    const coffee = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.008, 10),
      new THREE.MeshStandardMaterial({ color: 0x2c1508, roughness: 0.2 })
    );
    coffee.position.set(-0.14, 0.822, 0.14);
    g.add(saucer, cup, coffee);

    // Tall white Sahlab mug with nuts rim
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.095, 10), mats.acBodyMat);
    mug.position.set(0.2, 0.81, -0.13);
    const sahlab = new THREE.Mesh(
      new THREE.CylinderGeometry(0.031, 0.031, 0.01, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3 })
    );
    sahlab.position.set(0.2, 0.855, -0.13);
    g.add(mug, sahlab);
  }
  return g;
}

/** Builds a detailed brass Egyptian lantern (Fanous / pendant lamp). */
export function buildBrassLantern(mats: ArchSharedMats, windowGlowMeshes: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6), mats.darkMetalMat);
  cord.position.y = 0.28;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 6), mats.brassMat);
  cap.position.y = 0.02;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.085, 0.24, 6),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.2 })
  );
  glass.position.y = -0.16;
  windowGlowMeshes.push(glass);
  const base = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.1, 6), mats.brassMat);
  base.rotation.x = Math.PI;
  base.position.y = -0.32;
  g.add(cord, cap, glass, base);
  return g;
}

/** Builds the complete realistic open-front "قهوة المعلم" café with counter, kanaka pots, drink cooler & menu board. */
export function buildCoffeeShop(
  textures: ProceduralTextures,
  mats: ArchSharedMats,
  windowGlowMeshes: THREE.Mesh[]
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.plasterTerracotta,
    normalMap: textures.plasterNormal,
    roughness: 0.86,
  });

  // Interior ceramic tile floor pad
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 8.0),
    new THREE.MeshStandardMaterial({ map: textures.tileFloor, normalMap: textures.tileNormal, roughness: 0.58 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(9.8, 0.18, 5.5);
  floor.receiveShadow = true;
  g.add(floor);

  // Open-front back/side walls so players clearly see the café counter & interior!
  const backW = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 8.0), wallMat);
  backW.position.set(12.15, 1.96, 5.5);
  backW.castShadow = true;
  backW.receiveShadow = true;
  const sideN = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.6, 0.3), wallMat);
  sideN.position.set(9.8, 1.96, 1.65);
  sideN.castShadow = true;
  const sideS = sideN.clone();
  sideS.position.z = 9.35;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.35, 8.2), mats.concreteMat);
  roof.position.set(9.8, 3.85, 5.5);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(backW, sideN, sideS, roof);

  // Upper residential floor above café with balcony
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(4.9, 6.7, 8.0), new THREE.MeshStandardMaterial({
    map: textures.plasterOchre,
    normalMap: textures.plasterNormal,
    roughness: 0.86,
  }));
  upperBody.position.set(9.8, 7.35, 5.5);
  upperBody.castShadow = true;
  g.add(upperBody);
  [3.9, 7.1].forEach((wz, idx) => {
    const bay = buildWindowBay(mats, windowGlowMeshes, true, 'green', idx === 0, 12 + idx);
    bay.position.set(7.32, 5.7, wz);
    bay.rotation.y = -Math.PI / 2;
    g.add(bay);
  });
  const cafeRoof = new THREE.Group();
  cafeRoof.position.set(9.8, 0, 5.5);
  buildRooftopDetails(cafeRoof, 4.9, 8.0, 10.7, mats, 4);
  g.add(cafeRoof);

  // Illuminated Arabic Shop Sign "قهوة المعلم" on steel brackets
  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.24, 5.1), mats.darkMetalMat);
  signFrame.position.set(7.24, 3.55, 5.5);
  const signFace = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 1.12, 4.92),
    new THREE.MeshStandardMaterial({
      map: textures.signAhwa,
      roughness: 0.35,
      emissive: 0xf59e0b,
      emissiveMap: textures.signAhwa,
      emissiveIntensity: 0.32,
    })
  );
  signFace.position.set(7.22, 3.55, 5.5);
  g.add(signFrame, signFace);

  // Scalloped red/cream striped awning with angled steel support arms
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.09, 7.8),
    new THREE.MeshStandardMaterial({ map: textures.awningStripe, roughness: 0.85 })
  );
  awning.position.set(6.05, 2.75, 5.5);
  awning.rotation.z = -0.22;
  awning.castShadow = true;
  g.add(awning);
  [2.0, 5.5, 9.0].forEach((pz) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.38, 8), mats.darkMetalMat);
    post.position.set(4.82, 1.35, pz);
    g.add(post);
  });

  // Interior wooden service counter + marble top + brass Kanaka Turkish coffee pots
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.05, 4.4), mats.woodFrameMat);
  counter.position.set(10.55, 0.69, 5.2);
  counter.castShadow = true;
  counter.receiveShadow = true;
  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.08, 4.55),
    new THREE.MeshStandardMaterial({ color: 0xeae2d2, roughness: 0.25 })
  );
  counterTop.position.set(10.55, 1.24, 5.2);
  g.add(counter, counterTop);

  // Brass tea samovar & Turkish coffee kanaka pots on counter
  const samovar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.52, 14), mats.brassMat);
  samovar.position.set(10.5, 1.54, 4.1);
  const samDome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), mats.brassMat);
  samDome.position.set(10.5, 1.82, 4.1);
  g.add(samovar, samDome);
  [4.8, 5.1, 5.4].forEach((kz) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.068, 0.14, 10), mats.brassMat);
    pot.position.set(10.52, 1.35, kz);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), mats.woodFrameMat);
    handle.rotation.z = 1.25;
    handle.position.set(10.42, 1.39, kz);
    g.add(pot, handle);
  });

  // Glass-front beverage refrigerator behind counter with glowing shelves & colored bottles
  const coolerBody = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.05, 1.15), mats.acBodyMat);
  coolerBody.position.set(11.6, 1.2, 8.2);
  const coolerGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.75),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xbae6fd, emissiveIntensity: 0.35, roughness: 0.1 })
  );
  coolerGlass.rotation.y = -Math.PI / 2;
  coolerGlass.position.set(11.18, 1.24, 8.2);
  g.add(coolerBody, coolerGlass);

  // Chalkboard menu mounted on interior side wall
  const menu = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.55, 0.06),
    new THREE.MeshStandardMaterial({ map: textures.menuChalkboard, roughness: 0.72 })
  );
  menu.position.set(11.88, 2.15, 3.8);
  menu.rotation.y = -Math.PI / 2;
  g.add(menu);

  // Hanging brass lanterns under the café roof
  [3.5, 5.5, 7.5].forEach((lz) => {
    const l = buildBrassLantern(mats, windowGlowMeshes);
    l.position.set(8.6, 3.32, lz);
    g.add(l);
  });

  // Outdoor round marble/brass tables populated with drinks & bentwood chairs!
  [3.3, 5.5, 7.7].forEach((tz) => {
    const table = buildAhwaTable(mats, true);
    table.position.set(6.0, 0.16, tz);
    g.add(table);
    [-0.74, 0.74].forEach((dz) => {
      const ch = buildAhwaChair(mats);
      ch.position.set(6.0, 0.16, tz + dz);
      ch.rotation.y = dz > 0 ? Math.PI : 0;
      g.add(ch);
    });
  });

  // Interior corner pillar supporting front awning edge
  [2.1, 8.9].forEach((pz) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.55, 0.28), mats.concreteMat);
    col.position.set(7.55, 1.94, pz);
    g.add(col);
  });

  return g;
}
