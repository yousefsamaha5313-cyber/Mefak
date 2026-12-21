import * as THREE from 'three';
import { ProceduralTextures } from '../textures';

export interface HomeFurnitureMats {
  walnut: THREE.MeshStandardMaterial;
  benchOak: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  whiteEnamel: THREE.MeshStandardMaterial;
  marble: THREE.MeshStandardMaterial;
  fabricBrown: THREE.MeshStandardMaterial;
  fabricNavy: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  glassDark: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
}

export function createHomeFurnitureMats(textures: ProceduralTextures): HomeFurnitureMats {
  return {
    walnut: new THREE.MeshStandardMaterial({
      map: textures.walnutWood,
      normalMap: textures.woodNormal,
      roughness: 0.56,
      metalness: 0.04,
    }),
    benchOak: new THREE.MeshStandardMaterial({
      map: textures.workbenchWood,
      normalMap: textures.woodNormal,
      roughness: 0.62,
      metalness: 0.04,
    }),
    steel: new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.44, metalness: 0.82 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdbe1e8, roughness: 0.18, metalness: 0.94 }),
    whiteEnamel: new THREE.MeshStandardMaterial({ color: 0xedf1f5, roughness: 0.28, metalness: 0.12 }),
    marble: new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.22, metalness: 0.06 }),
    fabricBrown: new THREE.MeshStandardMaterial({ color: 0x7a2f14, roughness: 0.92, metalness: 0.0 }),
    fabricNavy: new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.9, metalness: 0.0 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd4a437, roughness: 0.24, metalness: 0.9 }),
    glassDark: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.1, metalness: 0.86 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.18, metalness: 0.04 }),
  };
}

/** Realistic double-door top-freezer refrigerator with shelves, milk/jars inside & hinged lower door pivot. */
export function buildRefrigerator(mats: HomeFurnitureMats): { group: THREE.Group; doorPivot: THREE.Group } {
  const group = new THREE.Group();
  // Main insulated body (hollowed interior impression via dark back recess + glowing shelf interior)
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.98, 0.78), mats.whiteEnamel);
  body.position.set(0, 0.99, -0.04);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Dark bottom kick vent grille
  const vent = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.05), mats.steel);
  vent.position.set(0, 0.06, 0.36);
  group.add(vent);

  // Visible lit fridge interior cavity when door swings open!
  const interior = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 1.18),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, emissive: 0xdbeafe, emissiveIntensity: 0.35 })
  );
  interior.position.set(0, 0.78, 0.355);
  group.add(interior);
  [0.45, 0.78, 1.1].forEach((sy) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.025, 0.18), mats.chrome);
    shelf.position.set(0, sy, 0.42);
    group.add(shelf);
  });
  // Milk bottle & food jar on shelves
  const milk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.22, 8), mats.ceramic);
  milk.position.set(-0.2, 0.9, 0.42);
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 }));
  jar.position.set(0.18, 0.54, 0.42);
  group.add(milk, jar);

  // Top freezer door (fixed seam above lower animated door)
  const freezer = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.54, 0.08), mats.whiteEnamel);
  freezer.position.set(0, 1.69, 0.39);
  const fHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), mats.chrome);
  fHandle.position.set(0.32, 1.69, 0.46);
  group.add(freezer, fHandle);

  // Animated lower fridge door pivot (matches existing doorPivot contract!)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(0.46, 0, 0.36);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.24, 0.08), mats.whiteEnamel);
  door.position.set(-0.46, 0.76, 0.03);
  door.castShadow = true;
  // Water dispenser recess on door front
  const disp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.025), mats.steel);
  disp.position.set(-0.46, 1.04, 0.072);
  // Brushed chrome vertical handle
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 8), mats.chrome);
  handle.position.set(-0.12, 0.96, 0.11);
  doorPivot.add(door, disp, handle);
  group.add(doorPivot);

  return { group, doorPivot };
}

/** Realistic Egyptian 4-burner gas stove & oven with cast-iron grates, knobs, glass oven window & backsplash. */
export function buildGasStove(mats: HomeFurnitureMats): THREE.Group {
  const g = new THREE.Group();
  // Main enameled cabinet body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.76), mats.chrome);
  body.position.set(0, 0.44, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Dark oven door with viewing glass & tubular handle
  const ovenFrame = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.52, 0.05), mats.steel);
  ovenFrame.position.set(0, 0.34, 0.385);
  const ovenGlass = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.06), mats.glassDark);
  ovenGlass.position.set(0, 0.33, 0.39);
  const ovenHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.64, 8), mats.chrome);
  ovenHandle.rotation.z = Math.PI / 2;
  ovenHandle.position.set(0, 0.54, 0.44);
  g.add(ovenFrame, ovenGlass, ovenHandle);

  // Sloped front control panel with 6 rotary knobs
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.07), mats.steel);
  panel.position.set(0, 0.78, 0.37);
  g.add(panel);
  for (let i = 0; i < 6; i++) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.04, 10), mats.brass);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(-0.34 + i * 0.136, 0.78, 0.415);
    g.add(knob);
  }

  // Stainless cooktop tray + 4 burners + cast-iron grates
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.04, 0.78), mats.steel);
  top.position.set(0, 0.9, 0);
  g.add(top);
  [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]].forEach(([bx, bz]) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.035, 14), mats.chrome);
    ring.position.set(bx, 0.935, bz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 12), mats.steel);
    cap.position.set(bx, 0.945, bz);
    // Cross grate bars
    const g1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.024), mats.steel);
    g1.position.set(bx, 0.955, bz);
    const g2 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, 0.32), mats.steel);
    g2.position.set(bx, 0.955, bz);
    g.add(ring, cap, g1, g2);
  });

  // Raised stainless lid backsplash at back
  const splash = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.04), mats.glassDark);
  splash.position.set(0, 1.18, -0.37);
  g.add(splash);
  return g;
}

/** Realistic kitchen counter with marble countertop, recessed sink, curved chrome gooseneck faucet & hanging pan. */
export function buildKitchenCounter(mats: HomeFurnitureMats): { group: THREE.Group; cabinetPivot: THREE.Group } {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.88, 0.76), mats.benchOak);
  base.position.set(0, 0.44, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.08, 0.84), mats.marble);
  counterTop.position.set(0, 0.92, 0);
  counterTop.receiveShadow = true;
  group.add(base, counterTop);

  // Recessed stainless sink & curved gooseneck faucet
  const sinkRim = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.03, 0.48), mats.chrome);
  sinkRim.position.set(0.62, 0.965, 0);
  const sinkWell = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.035, 0.38), mats.steel);
  sinkWell.position.set(0.62, 0.97, 0);
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.62, 0.96, -0.25),
    new THREE.Vector3(0.62, 1.24, -0.24),
    new THREE.Vector3(0.62, 1.28, -0.06),
    new THREE.Vector3(0.62, 1.16, -0.02),
  ]);
  const faucet = new THREE.Mesh(new THREE.TubeGeometry(faucetCurve, 12, 0.02, 8, false), mats.chrome);
  group.add(sinkRim, sinkWell, faucet);

  // Upper wall cabinets
  const upper = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 0.38), mats.walnut);
  upper.position.set(0, 2.08, -0.18);
  upper.castShadow = true;
  group.add(upper);
  [-0.55, 0.55].forEach((ux) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.64, 0.04), mats.benchOak);
    door.position.set(ux, 2.08, 0.025);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), mats.brass);
    knob.position.set(ux > 0 ? ux - 0.38 : ux + 0.38, 1.88, 0.06);
    group.add(door, knob);
  });

  // Animated lower cabinet door pivot
  const cabinetPivot = new THREE.Group();
  cabinetPivot.position.set(-0.55, 0.06, 0.39);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.74, 0.05), mats.walnut);
  leaf.position.set(0.48, 0.37, 0);
  const cKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), mats.brass);
  cKnob.position.set(0.84, 0.46, 0.05);
  cabinetPivot.add(leaf, cKnob);
  group.add(cabinetPivot);

  return { group, cabinetPivot };
}

/** Realistic plush sofa with wooden legs, rolled armrests, tufted backrest & throw pillows. */
export function buildSofa(mats: HomeFurnitureMats, mainMat?: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const fab = mainMat ?? mats.fabricBrown;
  // Base wooden frame & 4 tapered feet
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.16, 0.86), mats.walnut);
  deck.position.y = 0.2;
  g.add(deck);
  [[-0.96, -0.34], [0.96, -0.34], [-0.96, 0.34], [0.96, 0.34]].forEach(([fx, fz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.022, 0.14, 8), mats.walnut);
    leg.position.set(fx, 0.07, fz);
    g.add(leg);
  });
  // 3 plump seat cushions
  [-0.68, 0, 0.68].forEach((cx) => {
    const cush = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.18, 0.74), fab);
    cush.position.set(cx, 0.36, -0.02);
    cush.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.48, 0.2), fab);
    back.position.set(cx, 0.68, 0.3);
    back.rotation.x = -0.1;
    back.castShadow = true;
    g.add(cush, back);
  });
  // Rolled padded armrests
  [-1.06, 1.06].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.86), fab);
    arm.position.set(ax, 0.44, 0);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.86, 12), fab);
    roll.rotation.x = Math.PI / 2;
    roll.position.set(ax, 0.62, 0);
    g.add(arm, roll);
  });
  // Accent throw pillow
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.28, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 })
  );
  pillow.position.set(-0.74, 0.56, 0.14);
  pillow.rotation.set(-0.22, 0.35, 0.15);
  g.add(pillow);
  return g;
}

/** Realistic Egyptian bedroom wooden slatted bed with mattress, folded duvet, 2 pillows & nightstand lamp. */
export function buildBed(mats: HomeFurnitureMats, width = 1.75): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.28, 2.24), mats.walnut);
  base.position.y = 0.2;
  base.castShadow = true;
  // Carved slatted headboard
  const head = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 1.05, 0.12), mats.walnut);
  head.position.set(0, 0.58, 1.1);
  head.castShadow = true;
  const foot = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.52, 0.1), mats.walnut);
  foot.position.set(0, 0.32, -1.1);
  g.add(base, head, foot);
  // Mattress
  const matt = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.12, 0.22, 2.08),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.92 })
  );
  matt.position.y = 0.45;
  g.add(matt);
  // Navy blanket with folded sheet lip
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.14, 1.38), mats.fabricNavy);
  blanket.position.set(0, 0.59, -0.34);
  const sheetLip = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.06, 0.08, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.92 })
  );
  sheetLip.position.set(0, 0.64, 0.32);
  g.add(blanket, sheetLip);
  // Two plump pillows
  [-0.36, 0.36].forEach((px) => {
    const pil = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), mats.ceramic);
    pil.scale.set(1.15, 0.38, 0.72);
    pil.position.set(px, 0.62, 0.76);
    g.add(pil);
  });
  return g;
}

/** Realistic wooden workshop repair workbench with steel legs, pegboard, hanging tools, vise & swing-arm lamp! */
export function buildWorkshopBench(mats: HomeFurnitureMats): THREE.Group {
  const g = new THREE.Group();
  // Heavy thick oak top
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 3.44), mats.benchOak);
  top.position.set(0, 0.92, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);
  // Lower steel shelf
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.05, 3.16), mats.steel);
  shelf.position.set(0, 0.24, 0);
  g.add(shelf);
  // 4 angle-iron legs with rubber feet
  [[-0.6, -1.56], [0.6, -1.56], [-0.6, 1.56], [0.6, 1.56]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.9, 0.09), mats.steel);
    leg.position.set(lx, 0.45, lz);
    leg.castShadow = true;
    g.add(leg);
  });
  // Vertical tool pegboard rising behind the bench (+X is against the workshop wall)
  const peg = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 1.12, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x3f4752, roughness: 0.75, metalness: 0.35 })
  );
  peg.position.set(0.65, 1.52, 0);
  g.add(peg);
  // Hanging wrenches & screwdrivers on pegboard
  for (let i = 0; i < 6; i++) {
    const z = -1.1 + i * 0.42;
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xdc2626 : 0xf59e0b, roughness: 0.45 })
    );
    handle.position.set(0.6, 1.72, z);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.24, 6), mats.chrome);
    shaft.position.set(0.6, 1.52, z);
    g.add(handle, shaft);
  }
  // Bench vise clamped to south corner
  const vise = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.28), new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.45, metalness: 0.55 }));
  vise.position.set(-0.46, 1.07, 1.25);
  const vHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 6), mats.chrome);
  vHandle.rotation.z = Math.PI / 2;
  vHandle.position.set(-0.62, 1.08, 1.25);
  g.add(vise, vHandle);
  // Articulated swing-arm bench lamp
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.05, 12), mats.steel);
  lampBase.position.set(0.32, 1.0, -1.1);
  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.55, 6), mats.steel);
  arm1.position.set(0.24, 1.24, -1.04);
  arm1.rotation.z = 0.28;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 12), mats.steel);
  shade.position.set(0.02, 1.48, -0.96);
  shade.rotation.z = -0.35;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 1.4 })
  );
  bulb.position.set(0.0, 1.42, -0.96);
  g.add(lampBase, arm1, shade, bulb);
  return g;
}

/** Realistic ceramic bathroom pedestal vanity & framed mirror. */
export function buildBathroomVanity(mats: HomeFurnitureMats): THREE.Group {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.68, 12), mats.ceramic);
  ped.position.y = 0.34;
  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.02),
    new THREE.Vector2(0.3, 0.12),
    new THREE.Vector2(0.32, 0.18),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 16), mats.ceramic);
  bowl.position.y = 0.68;
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, 0.84, 0),
    new THREE.Vector3(-0.18, 1.0, 0),
    new THREE.Vector3(-0.04, 1.02, 0),
  ]);
  const faucet = new THREE.Mesh(new THREE.TubeGeometry(faucetCurve, 10, 0.018, 8, false), mats.chrome);
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 0.64), mats.walnut);
  mirrorFrame.position.set(-0.28, 1.56, 0);
  const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.74), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.05, metalness: 0.96 }));
  mirrorGlass.rotation.y = Math.PI / 2;
  mirrorGlass.position.set(-0.24, 1.56, 0);
  g.add(ped, bowl, faucet, mirrorFrame, mirrorGlass);
  return g;
}

/** Realistic wooden dining table with beveled top, apron frame & 4 tapered legs. */
export function buildDiningTable(mats: HomeFurnitureMats): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.07, 0.98), mats.walnut);
  top.position.y = 0.76;
  top.castShadow = true;
  top.receiveShadow = true;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.1, 0.78), mats.walnut);
  apron.position.y = 0.68;
  g.add(top, apron);
  [[-0.62, -0.36], [0.62, -0.36], [-0.62, 0.36], [0.62, 0.36]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, 0.72, 8), mats.walnut);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    g.add(leg);
  });
  return g;
}
