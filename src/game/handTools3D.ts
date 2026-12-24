import * as THREE from 'three';
import { RadioRepairState, RepairPartId, RepairTool } from '../types';

export type WorkbenchToolId =
  | 'screwdriver'
  | 'flathead'
  | 'pliers'
  | 'tweezers'
  | 'soldering'
  | 'parts_tray'
  | 'spare_cap';

export type HandGripPose =
  | 'open'
  | 'reach'
  | 'screwdriver'
  | 'pliers'
  | 'tweezers'
  | 'soldering'
  | 'tray'
  | 'probe';

export interface HandheldToolTelemetry {
  heldTool: WorkbenchToolId | null;
  restingCount: number;
  alignedPart: RepairPartId | null;
  actionKind:
    | 'none'
    | 'unscrew'
    | 'tighten'
    | 'grip_wire'
    | 'pinch_part'
    | 'solder_cap'
    | 'place_part'
    | 'tray_move';
  /** 0..1 live progress for current manual tool action (screw turns or solder heat) */
  progress: number;
  jawsClosed: boolean;
  holdingSmallPart: RepairPartId | 'spare_cap' | null;
  screwsInTray: number;
  spareCapInTray: boolean;
  canPutBack: boolean;
  hintAr: string;
  hintEn: string;
}

export interface ToolSlotDef {
  id: WorkbenchToolId;
  restPos: THREE.Vector3;
  restRot: THREE.Euler;
  gripOffset: THREE.Vector3; // local offset from hand palm to tool grip
  gripRot: THREE.Euler;
  tipLocalOffset: THREE.Vector3; // local offset from tool root to its working tip
  pose: HandGripPose;
  labelAr: string;
  labelEn: string;
}

// Physical resting positions flush on the wooden workbench / repair mat (y = -0.84)
export const TOOL_SLOTS: Record<WorkbenchToolId, ToolSlotDef> = {
  screwdriver: {
    id: 'screwdriver',
    restPos: new THREE.Vector3(1.42, -0.80, 0.36),
    restRot: new THREE.Euler(0, 0.25, Math.PI / 2),
    gripOffset: new THREE.Vector3(0, 0, 0.14),
    gripRot: new THREE.Euler(Math.PI * 0.5, 0, 0),
    tipLocalOffset: new THREE.Vector3(0, -0.44, 0),
    pose: 'screwdriver',
    labelAr: 'مفك صليبة',
    labelEn: 'Phillips Screwdriver',
  },
  flathead: {
    id: 'flathead',
    restPos: new THREE.Vector3(1.72, -0.80, 0.36),
    restRot: new THREE.Euler(0, -0.1, Math.PI / 2),
    gripOffset: new THREE.Vector3(0, 0, 0.14),
    gripRot: new THREE.Euler(Math.PI * 0.5, 0, 0),
    tipLocalOffset: new THREE.Vector3(0, -0.42, 0),
    pose: 'screwdriver',
    labelAr: 'مفك عادة',
    labelEn: 'Flathead Screwdriver',
  },
  pliers: {
    id: 'pliers',
    restPos: new THREE.Vector3(1.52, -0.81, -0.22),
    restRot: new THREE.Euler(Math.PI / 2, 0, -0.35),
    gripOffset: new THREE.Vector3(0, 0, 0.1),
    gripRot: new THREE.Euler(Math.PI * 0.5, 0, 0),
    tipLocalOffset: new THREE.Vector3(0, -0.34, 0),
    pose: 'pliers',
    labelAr: 'زرادية',
    labelEn: 'Needle-Nose Pliers',
  },
  tweezers: {
    id: 'tweezers',
    restPos: new THREE.Vector3(1.94, -0.825, -0.18),
    restRot: new THREE.Euler(Math.PI / 2, 0, -0.18),
    gripOffset: new THREE.Vector3(0, 0, 0.08),
    gripRot: new THREE.Euler(Math.PI * 0.5, 0, 0),
    tipLocalOffset: new THREE.Vector3(0, -0.28, 0),
    pose: 'tweezers',
    labelAr: 'ملقط دقيق',
    labelEn: 'Precision Tweezers',
  },
  soldering: {
    id: 'soldering',
    restPos: new THREE.Vector3(2.35, -0.78, 0.12),
    restRot: new THREE.Euler(0, -0.32, Math.PI * 0.34),
    gripOffset: new THREE.Vector3(0, 0, 0.12),
    gripRot: new THREE.Euler(Math.PI * 0.48, 0, 0),
    tipLocalOffset: new THREE.Vector3(0, -0.5, 0),
    pose: 'soldering',
    labelAr: 'كاوية لحام',
    labelEn: 'Soldering Iron',
  },
  parts_tray: {
    id: 'parts_tray',
    restPos: new THREE.Vector3(-1.62, -0.84, 0.45),
    restRot: new THREE.Euler(0, 0, 0),
    gripOffset: new THREE.Vector3(0, -0.05, 0),
    gripRot: new THREE.Euler(0, 0, 0),
    tipLocalOffset: new THREE.Vector3(0, 0.04, 0),
    pose: 'tray',
    labelAr: 'علبة المسامير',
    labelEn: 'Magnetic Parts Tray',
  },
  spare_cap: {
    id: 'spare_cap',
    restPos: new THREE.Vector3(-1.42, -0.75, 0.48),
    restRot: new THREE.Euler(0, 0, 0),
    gripOffset: new THREE.Vector3(0, 0, 0),
    gripRot: new THREE.Euler(0, 0, 0),
    tipLocalOffset: new THREE.Vector3(0, -0.08, 0),
    pose: 'tweezers',
    labelAr: 'مكثف جديد 1000µF',
    labelEn: 'New 1000µF Capacitor',
  },
};

export interface VirtualHandRig {
  root: THREE.Group;
  wristPivot: THREE.Group;
  fingers: THREE.Group[]; // 4 articulated fingers
  thumb: THREE.Group;
  setPose: (pose: HandGripPose, squeeze: number, dt: number) => void;
}

/** Articulated composite 3D human right hand with wrist cuff, palm, thumb, and 4 multi-segment fingers. */
function buildVirtualHandRig(): VirtualHandRig {
  const root = new THREE.Group();
  root.name = 'VirtualRepairHand';

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc8956c,
    roughness: 0.76,
    metalness: 0.02,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.85,
    metalness: 0.05,
  });
  const nailMat = new THREE.MeshStandardMaterial({
    color: 0xe6c3a8,
    roughness: 0.45,
    metalness: 0.04,
  });

  const wristPivot = new THREE.Group();
  root.add(wristPivot);

  // Subtle mechanic sleeve cuff extending slightly back behind hand
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.135, 0.24, 14), cuffMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, 0.01, 0.26);
  wristPivot.add(cuff);

  // Wrist joint
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.1, 12), skinMat);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0, 0, 0.14);
  wristPivot.add(wrist);

  // Sculpted palm (rounded box silhouette)
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.072, 0.21), skinMat);
  palm.position.set(0, 0, 0.02);
  palm.castShadow = true;
  wristPivot.add(palm);

  // 4 Articulated fingers (index, middle, ring, pinky)
  const fingers: THREE.Group[] = [];
  const fSpecs = [
    { x: -0.07, len1: 0.085, len2: 0.068, r: 0.019 },
    { x: -0.024, len1: 0.096, len2: 0.074, r: 0.02 },
    { x: 0.024, len1: 0.088, len2: 0.068, r: 0.019 },
    { x: 0.068, len1: 0.07, len2: 0.056, r: 0.016 },
  ];

  fSpecs.forEach((f) => {
    const fBase = new THREE.Group();
    fBase.position.set(f.x, 0.01, -0.082);

    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(f.r * 0.9, f.r, f.len1, 8), skinMat);
    seg1.rotation.x = Math.PI / 2;
    seg1.position.z = -f.len1 * 0.5;
    fBase.add(seg1);

    const knuckle = new THREE.Group();
    knuckle.position.z = -f.len1;
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(f.r * 0.72, f.r * 0.88, f.len2, 8), skinMat);
    seg2.rotation.x = Math.PI / 2;
    seg2.position.z = -f.len2 * 0.5;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(f.r * 0.72, 8, 8), nailMat);
    tip.position.z = -f.len2;
    knuckle.add(seg2, tip);
    fBase.add(knuckle);

    fBase.userData.knuckle = knuckle;
    wristPivot.add(fBase);
    fingers.push(fBase);
  });

  // Opposable articulated thumb
  const thumb = new THREE.Group();
  thumb.position.set(-0.105, -0.01, 0.03);
  const tSeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.025, 0.085, 8), skinMat);
  tSeg1.rotation.x = Math.PI / 2;
  tSeg1.position.z = -0.042;
  const tKnuckle = new THREE.Group();
  tKnuckle.position.z = -0.085;
  const tSeg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.068, 8), skinMat);
  tSeg2.rotation.x = Math.PI / 2;
  tSeg2.position.z = -0.034;
  tKnuckle.add(tSeg2);
  thumb.add(tSeg1, tKnuckle);
  thumb.userData.knuckle = tKnuckle;
  wristPivot.add(thumb);

  const setPose = (pose: HandGripPose, squeeze: number, dt: number) => {
    const k = 14;
    let baseCurl = 0.25;
    let tipCurl = 0.22;
    let thumbYaw = -0.45;
    let thumbCurl = 0.2;

    if (pose === 'screwdriver' || pose === 'soldering') {
      baseCurl = 1.05 + squeeze * 0.16;
      tipCurl = 1.25 + squeeze * 0.12;
      thumbYaw = -0.82;
      thumbCurl = 0.65;
    } else if (pose === 'pliers') {
      baseCurl = 0.78 + squeeze * 0.45;
      tipCurl = 0.92 + squeeze * 0.42;
      thumbYaw = -0.78;
      thumbCurl = 0.48 + squeeze * 0.3;
    } else if (pose === 'tweezers' || pose === 'probe') {
      baseCurl = 0.55 + squeeze * 0.25;
      tipCurl = 0.7 + squeeze * 0.35;
      thumbYaw = -0.92;
      thumbCurl = 0.42 + squeeze * 0.35;
    } else if (pose === 'tray') {
      baseCurl = 0.35;
      tipCurl = 0.45;
      thumbYaw = -0.6;
      thumbCurl = 0.3;
    } else if (pose === 'reach') {
      baseCurl = 0.15;
      tipCurl = 0.12;
      thumbYaw = -0.35;
      thumbCurl = 0.12;
    }

    fingers.forEach((f, idx) => {
      const targetX = -(baseCurl + (pose === 'tweezers' && idx > 1 ? 0.35 : 0));
      f.rotation.x = THREE.MathUtils.damp(f.rotation.x, targetX, k, dt);
      const kn = f.userData.knuckle as THREE.Group;
      kn.rotation.x = THREE.MathUtils.damp(kn.rotation.x, -tipCurl, k, dt);
    });
    thumb.rotation.y = THREE.MathUtils.damp(thumb.rotation.y, thumbYaw, k, dt);
    thumb.rotation.x = THREE.MathUtils.damp(thumb.rotation.x, -thumbCurl, k, dt);
  };

  return { root, wristPivot, fingers, thumb, setPose };
}

export interface ToolMeshEntry {
  id: WorkbenchToolId;
  group: THREE.Group;
  pickables: THREE.Object3D[];
  currentPos: THREE.Vector3;
  currentRot: THREE.Euler;
  /** Articulated parts inside specific tools */
  jawLeft?: THREE.Group;
  jawRight?: THREE.Group;
  tweezerLeft?: THREE.Group;
  tweezerRight?: THREE.Group;
  solderTipMat?: THREE.MeshStandardMaterial;
  solderLedMat?: THREE.MeshStandardMaterial;
  shaftGroup?: THREE.Group;
  /** Screws visually sitting inside the magnetic parts tray */
  trayScrews?: THREE.Mesh[];
}

function tagPickables(grp: THREE.Group, id: WorkbenchToolId): THREE.Object3D[] {
  const list: THREE.Object3D[] = [];
  grp.userData.toolId = id;
  grp.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.userData.toolId = id;
      child.castShadow = true;
      list.push(child);
    }
  });
  return list;
}

function buildScrewdriverMesh(kind: 'phillips' | 'flathead'): { group: THREE.Group; shaftGroup: THREE.Group } {
  const grp = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({
    color: kind === 'phillips' ? 0xd97706 : 0x2563eb,
    roughness: 0.42,
    metalness: 0.08,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
    metalness: 0.04,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.94,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.88,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a036,
    roughness: 0.24,
    metalness: 0.9,
  });

  // Lathe-turned fluted ergonomic handle
  const handlePts = [
    new THREE.Vector2(0.0, 0.24),
    new THREE.Vector2(0.048, 0.22),
    new THREE.Vector2(0.056, 0.15),
    new THREE.Vector2(0.042, 0.06),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.036, -0.04),
    new THREE.Vector2(0.0, -0.04),
  ];
  const handle = new THREE.Mesh(new THREE.LatheGeometry(handlePts, 16), handleMat);
  grp.add(handle);

  // Rubber grip bands along handle
  for (let i = 0; i < 3; i++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.051, 0.008, 6, 16), gripMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.03 + i * 0.065;
    grp.add(band);
  }

  // Brass bolster ferrule
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.04, 14), brassMat);
  ferrule.position.y = -0.055;
  grp.add(ferrule);

  // Rotating steel shaft + tip
  const shaftGroup = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.34, 12), chromeMat);
  shaft.position.y = -0.24;
  shaftGroup.add(shaft);

  if (kind === 'phillips') {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.004, 0.055, 4), tipMat);
    cone.position.y = -0.43;
    shaftGroup.add(cone);
  } else {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.045, 0.008), tipMat);
    blade.position.y = -0.42;
    shaftGroup.add(blade);
  }
  grp.add(shaftGroup);
  return { group: grp, shaftGroup };
}

function buildPliersMesh(): { group: THREE.Group; jawLeft: THREE.Group; jawRight: THREE.Group } {
  const grp = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.92 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72, metalness: 0.06 });
  const pivotMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.85 });

  const pivotPin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.044, 14), pivotMat);
  pivotPin.rotation.x = Math.PI / 2;
  pivotPin.position.y = -0.1;
  grp.add(pivotPin);

  const makeHalf = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(0, -0.1, 0);
    // Curved handle extending +Y
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.26, 0.028), gripMat);
    h.position.set(side * 0.052, 0.14, 0);
    h.rotation.z = -side * 0.18;
    // Tapered needle jaw extending -Y
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.21, 0.022), steelMat);
    jaw.position.set(side * 0.024, -0.11, 0);
    jaw.rotation.z = side * 0.09;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.065, 0.018), pivotMat);
    tip.position.set(side * 0.013, -0.22, 0);
    g.add(h, jaw, tip);
    return g;
  };

  const jawLeft = makeHalf(-1);
  const jawRight = makeHalf(1);
  grp.add(jawLeft, jawRight);
  return { group: grp, jawLeft, jawRight };
}

function buildTweezersMesh(): { group: THREE.Group; tweezerLeft: THREE.Group; tweezerRight: THREE.Group } {
  const grp = new THREE.Group();
  const ssMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.96 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.45, metalness: 0.2 });

  const heel = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.05, 0.012), ssMat);
  heel.position.y = 0.12;
  grp.add(heel);

  const makeArm = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.016, 0.1, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.34, 0.012), ssMat);
    arm.position.set(0, -0.17, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.11, 0.016), accentMat);
    sleeve.position.set(0, -0.1, 0);
    const fineTip = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.07, 6), ssMat);
    fineTip.rotation.x = Math.PI;
    fineTip.position.set(-side * 0.004, -0.36, 0);
    g.add(arm, sleeve, fineTip);
    return g;
  };

  const tweezerLeft = makeArm(-1);
  const tweezerRight = makeArm(1);
  grp.add(tweezerLeft, tweezerRight);
  return { group: grp, tweezerLeft, tweezerRight };
}

function buildSolderingIronMesh(): {
  group: THREE.Group;
  solderTipMat: THREE.MeshStandardMaterial;
  solderLedMat: THREE.MeshStandardMaterial;
} {
  const grp = new THREE.Group();
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.48, metalness: 0.08 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.04 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.94 });
  const solderTipMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xff4500,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.88,
  });
  const solderLedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff2200,
    emissiveIntensity: 1.8,
  });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.26, 14), gripMat);
  handle.position.y = 0.08;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.045, 14), rubberMat);
  collar.position.y = -0.06;
  const strainRelief = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.08, 10), rubberMat);
  strainRelief.position.y = 0.24;
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), solderLedMat);
  led.position.set(0, 0.08, -0.042);

  // Vented stainless steel heater tube + glowing tapered tip
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.023, 0.28, 14), steelMat);
  barrel.position.y = -0.22;
  const heaterNut = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.035, 12), steelMat);
  heaterNut.position.y = -0.1;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.14, 12), solderTipMat);
  tip.rotation.x = Math.PI;
  tip.position.y = -0.43;

  grp.add(handle, collar, strainRelief, led, barrel, heaterNut, tip);
  return { group: grp, solderTipMat, solderLedMat };
}

function buildPartsTrayMesh(): { group: THREE.Group; trayScrews: THREE.Mesh[] } {
  const grp = new THREE.Group();
  const trayMat = new THREE.MeshStandardMaterial({ color: 0xd0d7e2, metalness: 0.92, roughness: 0.22 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.4 });
  const screwMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.96, roughness: 0.18 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.04, 0.62), trayMat);
  const rimF = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.045), rimMat);
  rimF.position.set(0, 0.025, 0.31);
  const rimB = rimF.clone();
  rimB.position.z = -0.31;
  const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.66), rimMat);
  rimL.position.set(-0.48, 0.025, 0);
  const rimR = rimL.clone();
  rimR.position.x = 0.48;

  grp.add(base, rimF, rimB, rimL, rimR);

  // 4 removable screw slots physically inside the magnetic tray (shown as player removes screws from radio!)
  const trayScrews: THREE.Mesh[] = [];
  const offsets: [number, number][] = [
    [-0.28, -0.12],
    [-0.08, -0.12],
    [-0.28, 0.1],
    [-0.08, 0.1],
  ];
  offsets.forEach(([ox, oz]) => {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.028, 12), screwMat);
    sc.position.set(ox, 0.036, oz);
    sc.visible = false;
    grp.add(sc);
    trayScrews.push(sc);
  });

  return { group: grp, trayScrews };
}

function buildSpareCapacitorMesh(): THREE.Group {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.056, 0.16, 18),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.32 })
  );
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.155, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 })
  );
  stripe.position.set(0.05, 0, 0);
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.012, 16),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.94, roughness: 0.18 })
  );
  top.position.y = 0.082;
  const lead1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.2 })
  );
  lead1.position.set(-0.022, -0.11, 0);
  const lead2 = lead1.clone();
  lead2.position.x = 0.022;
  grp.add(body, stripe, top, lead1, lead2);
  return grp;
}

export interface WorkbenchToolsRig {
  root: THREE.Group;
  hand: VirtualHandRig;
  tools: Map<WorkbenchToolId, ToolMeshEntry>;
  allPickables: THREE.Object3D[];
  /** Live molten solder heat glow ring & spark particles */
  solderGlowRing: THREE.Mesh;
  sparkGroup: THREE.Group;
  /** Iron resting stand on right side of desk */
  solderStand: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    heldTool: WorkbenchToolId | null,
    handTargetPos: THREE.Vector3,
    handTargetPose: HandGripPose,
    squeeze: number,
    twistAngle: number,
    radioState: RadioRepairState,
    solderProgress: number,
    solderPos: THREE.Vector3 | null,
    spareCapAvailable: boolean
  ) => void;
  getToolTipStagePos: (id: WorkbenchToolId, out: THREE.Vector3) => THREE.Vector3;
  dispose: () => void;
}

export function buildWorkbenchToolsRig(): WorkbenchToolsRig {
  const root = new THREE.Group();
  root.name = 'WorkbenchPhysicalTools';

  const hand = buildVirtualHandRig();
  hand.root.position.set(1.2, 0.45, -1.2);
  hand.root.visible = false;
  root.add(hand.root);

  const tools = new Map<WorkbenchToolId, ToolMeshEntry>();
  const allPickables: THREE.Object3D[] = [];

  const registerTool = (
    id: WorkbenchToolId,
    group: THREE.Group,
    extra: Partial<ToolMeshEntry> = {}
  ) => {
    const slot = TOOL_SLOTS[id];
    group.position.copy(slot.restPos);
    group.rotation.copy(slot.restRot);
    root.add(group);
    const pickables = tagPickables(group, id);
    allPickables.push(...pickables);
    tools.set(id, {
      id,
      group,
      pickables,
      currentPos: slot.restPos.clone(),
      currentRot: slot.restRot.clone(),
      ...extra,
    });
  };

  // 1. Phillips & Flathead Screwdrivers
  const ph = buildScrewdriverMesh('phillips');
  registerTool('screwdriver', ph.group, { shaftGroup: ph.shaftGroup });

  const fl = buildScrewdriverMesh('flathead');
  registerTool('flathead', fl.group, { shaftGroup: fl.shaftGroup });

  // 2. Articulated Needle-Nose Pliers
  const pl = buildPliersMesh();
  registerTool('pliers', pl.group, { jawLeft: pl.jawLeft, jawRight: pl.jawRight });

  // 3. Articulated Precision Tweezers
  const tw = buildTweezersMesh();
  registerTool('tweezers', tw.group, { tweezerLeft: tw.tweezerLeft, tweezerRight: tw.tweezerRight });

  // 4. Heated Soldering Iron + resting holder stand
  const si = buildSolderingIronMesh();
  registerTool('soldering', si.group, { solderTipMat: si.solderTipMat, solderLedMat: si.solderLedMat });

  const solderStand = new THREE.Group();
  const standBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.055, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.72 })
  );
  const standHolder = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.012, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.9 })
  );
  standHolder.rotation.x = Math.PI * 0.26;
  standHolder.position.set(-0.08, 0.14, 0);
  const sponge = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.035, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.95 })
  );
  sponge.position.set(0.11, 0.04, 0.06);
  solderStand.add(standBase, standHolder, sponge);
  solderStand.position.set(2.42, -0.84, 0.12);
  root.add(solderStand);

  // 5. Magnetic Stainless Parts Tray (holds removed screws physically!)
  const tray = buildPartsTrayMesh();
  registerTool('parts_tray', tray.group, { trayScrews: tray.trayScrews });

  // 6. Spare 1000µF Capacitor sitting in the tray
  const spareCap = buildSpareCapacitorMesh();
  registerTool('spare_cap', spareCap);

  // Subtle molten heat glow ring & spark particles for real timed soldering
  const solderGlowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.025, 0.08, 20),
    new THREE.MeshBasicMaterial({
      color: 0xff7700,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthTest: false,
    })
  );
  solderGlowRing.renderOrder = 25;
  root.add(solderGlowRing);

  const sparkGroup = new THREE.Group();
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), sparkMat);
    sp.visible = false;
    sparkGroup.add(sp);
  }
  root.add(sparkGroup);

  const _tmpOffset = new THREE.Vector3();
  const _tmpQuat = new THREE.Quaternion();
  const _restQuat = new THREE.Quaternion();
  const _targetQuat = new THREE.Quaternion();

  const update = (
    dt: number,
    elapsed: number,
    heldTool: WorkbenchToolId | null,
    handTargetPos: THREE.Vector3,
    handTargetPose: HandGripPose,
    squeeze: number,
    twistAngle: number,
    radioState: RadioRepairState,
    solderProgress: number,
    solderPos: THREE.Vector3 | null,
    spareCapAvailable: boolean
  ) => {
    const k = 15;

    // Show removed screws physically inside the magnetic tray!
    const trayEntry = tools.get('parts_tray');
    if (trayEntry?.trayScrews) {
      radioState.screwsRemoved.forEach((removed, idx) => {
        if (trayEntry.trayScrews![idx]) {
          trayEntry.trayScrews![idx].visible = removed;
        }
      });
    }

    // Show spare capacitor only when available in inventory & not yet soldered in
    const spareEntry = tools.get('spare_cap');
    if (spareEntry) {
      spareEntry.group.visible = spareCapAvailable && !radioState.capacitorReplaced;
      // Keep spare capacitor riding physically inside the parts tray when resting!
      if (heldTool !== 'spare_cap' && trayEntry) {
        TOOL_SLOTS.spare_cap.restPos.set(
          trayEntry.group.position.x + 0.22,
          trayEntry.group.position.y + 0.1,
          trayEntry.group.position.z + 0.04
        );
      }
    }

    // Hand visibility & smooth tracking
    hand.root.visible = heldTool !== null || handTargetPose === 'probe';
    if (hand.root.visible) {
      hand.root.position.x = THREE.MathUtils.damp(hand.root.position.x, handTargetPos.x, 18, dt);
      hand.root.position.y = THREE.MathUtils.damp(hand.root.position.y, handTargetPos.y, 18, dt);
      hand.root.position.z = THREE.MathUtils.damp(hand.root.position.z, handTargetPos.z, 18, dt);
      hand.setPose(handTargetPose, squeeze, dt);

      // Gentle hand wrist twist when manually operating a screwdriver!
      hand.wristPivot.rotation.z = THREE.MathUtils.damp(
        hand.wristPivot.rotation.z,
        heldTool === 'screwdriver' || heldTool === 'flathead' ? twistAngle * 0.25 : 0,
        16,
        dt
      );
    }

    // Update each physical tool position (held in hand vs resting on its workbench slot!)
    tools.forEach((entry, id) => {
      const slot = TOOL_SLOTS[id];
      const isHeld = heldTool === id;

      if (isHeld) {
        // Attach tool tightly to virtual hand palm with proper ergonomic grip offset
        _tmpOffset.copy(slot.gripOffset);
        _targetQuat.setFromEuler(slot.gripRot);
        if (id === 'parts_tray') {
          entry.group.position.x = THREE.MathUtils.damp(entry.group.position.x, hand.root.position.x, 20, dt);
          entry.group.position.y = THREE.MathUtils.damp(entry.group.position.y, -0.82, 20, dt);
          entry.group.position.z = THREE.MathUtils.damp(entry.group.position.z, hand.root.position.z, 20, dt);
          entry.group.quaternion.slerp(_targetQuat, 1 - Math.exp(-16 * dt));
        } else {
          // Point working tip directly at handTargetPos so precision repairs line up 1:1!
          const tx = hand.root.position.x + _tmpOffset.x;
          const ty = hand.root.position.y + _tmpOffset.y;
          const tz = hand.root.position.z + _tmpOffset.z;
          // Anti-clipping floor clamp so tools never sink through the wooden desk
          const safeY = Math.max(-0.76, ty);
          entry.group.position.x = THREE.MathUtils.damp(entry.group.position.x, tx, 22, dt);
          entry.group.position.y = THREE.MathUtils.damp(entry.group.position.y, safeY, 22, dt);
          entry.group.position.z = THREE.MathUtils.damp(entry.group.position.z, tz, 22, dt);
          entry.group.quaternion.slerp(_targetQuat, 1 - Math.exp(-18 * dt));
        }
      } else {
        // Smoothly glide back to physical resting slot on the workbench
        entry.group.position.x = THREE.MathUtils.damp(entry.group.position.x, slot.restPos.x, k, dt);
        entry.group.position.y = THREE.MathUtils.damp(entry.group.position.y, slot.restPos.y, k, dt);
        entry.group.position.z = THREE.MathUtils.damp(entry.group.position.z, slot.restPos.z, k, dt);
        _restQuat.setFromEuler(slot.restRot);
        entry.group.quaternion.slerp(_restQuat, 1 - Math.exp(-k * dt));
      }

      // Per-tool moving parts animation
      if (entry.shaftGroup) {
        entry.shaftGroup.rotation.y = THREE.MathUtils.damp(
          entry.shaftGroup.rotation.y,
          isHeld ? twistAngle : 0,
          18,
          dt
        );
      }
      if (entry.jawLeft && entry.jawRight) {
        const openAngle = isHeld ? (1 - squeeze) * 0.28 : 0.14;
        entry.jawLeft.rotation.z = THREE.MathUtils.damp(entry.jawLeft.rotation.z, -openAngle, 18, dt);
        entry.jawRight.rotation.z = THREE.MathUtils.damp(entry.jawRight.rotation.z, openAngle, 18, dt);
      }
      if (entry.tweezerLeft && entry.tweezerRight) {
        const pinchAngle = isHeld ? squeeze * 0.085 : -0.025;
        entry.tweezerLeft.rotation.z = THREE.MathUtils.damp(entry.tweezerLeft.rotation.z, pinchAngle, 20, dt);
        entry.tweezerRight.rotation.z = THREE.MathUtils.damp(entry.tweezerRight.rotation.z, -pinchAngle, 20, dt);
      }
      if (entry.solderTipMat && entry.solderLedMat) {
        const hotBoost = isHeld ? 1.15 + solderProgress * 1.4 : 0.45 + 0.12 * Math.sin(elapsed * 2.5);
        entry.solderTipMat.emissiveIntensity = THREE.MathUtils.damp(
          entry.solderTipMat.emissiveIntensity,
          hotBoost,
          10,
          dt
        );
        entry.solderLedMat.emissiveIntensity = isHeld ? 2.6 : 1.0;
      }
    });

    // Live Soldering Contact Glow Ring & Tiny Rising Heat Sparks
    const ringMat = solderGlowRing.material as THREE.MeshBasicMaterial;
    if (solderProgress > 0.02 && solderPos) {
      solderGlowRing.position.copy(solderPos);
      solderGlowRing.position.z -= 0.02;
      const sc = 0.75 + solderProgress * 0.9;
      solderGlowRing.scale.set(sc, sc, 1);
      ringMat.opacity = Math.min(0.92, 0.35 + solderProgress * 0.6);
      sparkGroup.position.copy(solderPos);
      sparkGroup.children.forEach((child, i) => {
        child.visible = true;
        const a = elapsed * 6.5 + i * 1.05;
        const rad = 0.03 + ((elapsed * 0.4 + i * 0.17) % 0.11);
        child.position.set(Math.cos(a) * rad, Math.sin(a * 1.3) * rad + 0.04, -0.04);
      });
    } else {
      ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, 0, 12, dt);
      sparkGroup.children.forEach((c) => {
        c.visible = false;
      });
    }
    void _tmpQuat;
  };

  const getToolTipStagePos = (id: WorkbenchToolId, out: THREE.Vector3): THREE.Vector3 => {
    const entry = tools.get(id);
    if (!entry) return out.set(0, 0, 0);
    const slot = TOOL_SLOTS[id];
    out.copy(slot.tipLocalOffset).applyQuaternion(entry.group.quaternion).add(entry.group.position);
    return out;
  };

  const dispose = () => {
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else m.material?.dispose();
      }
    });
  };

  return {
    root,
    hand,
    tools,
    allPickables,
    solderGlowRing,
    sparkGroup,
    solderStand,
    update,
    getToolTipStagePos,
    dispose,
  };
}

/** Utility mapping RepairTool dock ID to its physical 3D tool on the workbench */
export function mapRepairToolToWorkbenchTool(tool: RepairTool): WorkbenchToolId | null {
  switch (tool) {
    case 'screwdriver':
      return 'screwdriver';
    case 'flathead':
      return 'flathead';
    case 'pliers':
      return 'pliers';
    case 'tweezers':
      return 'tweezers';
    case 'soldering':
      return 'soldering';
    case 'part':
      return 'spare_cap';
    default:
      return null;
  }
}

/** Utility mapping physical 3D tool back to RepairTool dock ID */
export function mapWorkbenchToolToRepairTool(id: WorkbenchToolId): RepairTool | null {
  switch (id) {
    case 'screwdriver':
      return 'screwdriver';
    case 'flathead':
      return 'flathead';
    case 'pliers':
      return 'pliers';
    case 'tweezers':
      return 'tweezers';
    case 'soldering':
      return 'soldering';
    case 'spare_cap':
      return 'part';
    default:
      return null;
  }
}
