import * as THREE from 'three';
import { ProceduralTextures } from '../textures';

export type HumanOutfit = 'galabeya' | 'casual' | 'mechanic' | 'waiter' | 'vendor';
export type HumanHeadwear = 'hair' | 'taqiya' | 'cap' | 'bald_sides';
export type HumanPose = 'walk' | 'sit' | 'stand' | 'talk' | 'drive_car' | 'ride_moto' | 'ride_bike';

import { PlayerAppearance } from '../../types';

export interface HumanModelOptions {
  skinHex?: number;
  topColor: number;
  bottomColor?: number;
  accentColor?: number;
  outfit: HumanOutfit;
  headwear?: HumanHeadwear;
  faceVariant?: 'A' | 'B' | 'C';
  heightScale?: number;
}

export interface ArticulatedHumanRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  torso: THREE.Group;
  headPivot: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  updatePose: (pose: HumanPose, elapsed: number, phase: number) => void;
  applyAppearance: (app: PlayerAppearance) => void;
}

/**
 * Builds a realistic-proportioned, multi-part articulated human character
 * (~1.76m tall, bottom-center pivot at y=0) with zero sphere-head/box-person shortcuts.
 */
export function createHumanModel(
  textures: ProceduralTextures,
  opts: HumanModelOptions
): ArticulatedHumanRig {
  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const skinColor = opts.skinHex ?? (opts.faceVariant === 'B' ? 0xb37a50 : opts.faceVariant === 'C' ? 0xcf9a70 : 0xc68c60);
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62, metalness: 0.02 });
  const topMat = new THREE.MeshStandardMaterial({ color: opts.topColor, roughness: 0.86, metalness: 0.02 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: opts.bottomColor ?? 0x202733, roughness: 0.9, metalness: 0.02 });
  const accentMat = new THREE.MeshStandardMaterial({ color: opts.accentColor ?? 0xb45309, roughness: 0.72, metalness: 0.08 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.52, metalness: 0.12 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x3b332d, roughness: 0.9 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.88 });
  const faceMap = opts.faceVariant === 'B' ? textures.faceToneB : opts.faceVariant === 'C' ? textures.faceToneC : textures.faceToneA;
  const faceMat = new THREE.MeshStandardMaterial({ map: faceMap, roughness: 0.58, metalness: 0.02 });

  const makeLimb = (rTop: number, rBot: number, len: number, mat: THREE.Material) => {
    const geo = new THREE.CylinderGeometry(rTop, rBot, len, 10);
    const m = new THREE.Mesh(geo, mat);
    m.position.y = -len / 2;
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // --- Pelvis / Hips (y = 0.92) ---
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.155, 0.18, 12), bottomMat);
  pelvis.scale.set(1.18, 1, 0.78);
  pelvis.position.y = 0.92;
  pelvis.castShadow = true;
  bodyRoot.add(pelvis);

  if (opts.outfit !== 'galabeya') {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.168, 0.04, 12), shoeMat);
    belt.scale.set(1.18, 1, 0.8);
    belt.position.y = 0.99;
    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.045, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xd4a437, metalness: 0.88, roughness: 0.25 })
    );
    buckle.position.set(0, 0.99, 0.14);
    bodyRoot.add(belt, buckle);
  }

  // --- Legs ---
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, 0.88, 0);
    const thigh = makeLimb(0.088, 0.068, 0.42, opts.outfit === 'galabeya' ? topMat : bottomMat);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.066, 8, 8), opts.outfit === 'galabeya' ? topMat : bottomMat);
    const shin = makeLimb(0.066, 0.05, 0.39, opts.outfit === 'galabeya' ? topMat : bottomMat);
    knee.add(kneeCap, shin);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.42, 0.03);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.028, 0.24), soleMat);
    sole.position.y = -0.026;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.068, 0.2), shoeMat);
    upper.position.set(0, 0.015, -0.01);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), shoeMat);
    toe.scale.set(0.95, 0.65, 1.25);
    toe.position.set(0, 0.008, 0.085);
    const laces = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.01, 0.075), soleMat);
    laces.position.set(0, 0.05, 0.03);
    const collarCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.054, 0.036, 10), opts.outfit === 'galabeya' ? topMat : bottomMat);
    collarCuff.position.set(0, 0.055, -0.02);
    shoeGroup.add(sole, upper, toe, laces, collarCuff);
    knee.add(shoeGroup);

    hip.add(knee);
    bodyRoot.add(hip);
    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Flowing Egyptian Galabeya robe (toggleable for live outfit updates!)
  const galabeyaRobe = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.28, 0.78, 16, 1, false), topMat);
  galabeyaRobe.scale.set(1.12, 1, 0.85);
  galabeyaRobe.position.y = 0.56;
  galabeyaRobe.castShadow = true;
  galabeyaRobe.visible = opts.outfit === 'galabeya';
  bodyRoot.add(galabeyaRobe);

  // --- Torso ---
  const torso = new THREE.Group();
  torso.position.y = 0.96;
  bodyRoot.add(torso);

  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.165, 0.02),
    new THREE.Vector2(0.158, 0.14),
    new THREE.Vector2(0.185, 0.34),
    new THREE.Vector2(0.195, 0.44),
    new THREE.Vector2(0.14, 0.50),
    new THREE.Vector2(0.072, 0.52),
  ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 16), topMat);
  torsoMesh.scale.set(1.18, 1.0, 0.74);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.018, 8, 16), opts.outfit === 'galabeya' ? accentMat : topMat);
  collar.rotation.x = Math.PI / 2 - 0.15;
  collar.position.set(0, 0.495, 0.008);
  torso.add(collar);

  // Jacket / Vest overlay (toggleable & recolorable!)
  const jacketMat = new THREE.MeshStandardMaterial({ color: opts.accentColor ?? 0x334155, roughness: 0.55, metalness: 0.12 });
  const jacketLayer = new THREE.Group();
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.182, 0.39, 14, 1, true), jacketMat);
  vest.scale.set(1.19, 1, 0.78);
  vest.position.y = 0.25;
  jacketLayer.add(vest);
  [-0.085, 0.085].forEach((px) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.07, 0.022), shoeMat);
    p.position.set(px, 0.3, 0.152);
    jacketLayer.add(p);
  });
  jacketLayer.visible = opts.outfit === 'mechanic';
  torso.add(jacketLayer);

  if (opts.outfit === 'waiter' || opts.outfit === 'vendor') {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.028), accentMat);
    apron.position.set(0, 0.16, 0.145);
    apron.castShadow = true;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 14, Math.PI), accentMat);
    strap.position.set(0, 0.47, 0.04);
    strap.rotation.y = Math.PI / 2;
    torso.add(apron, strap);
  } else if (opts.outfit !== 'mechanic') {
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.34, 0.016), accentMat);
    placket.position.set(0, 0.31, 0.142);
    torso.add(placket);
  }

  // --- Neck & Head ---
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.11, 10), skinMat);
  neck.position.set(0, 0.53, 0);
  torso.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.59, 0.008);
  torso.add(headPivot);

  const headProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.015),
    new THREE.Vector2(0.088, 0.06),
    new THREE.Vector2(0.106, 0.13),
    new THREE.Vector2(0.108, 0.19),
    new THREE.Vector2(0.088, 0.245),
    new THREE.Vector2(0.045, 0.275),
    new THREE.Vector2(0.0, 0.282),
  ];
  const headMesh = new THREE.Mesh(new THREE.LatheGeometry(headProfile, 18), skinMat);
  headMesh.scale.set(0.95, 1, 1.08);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  const facePatch = new THREE.Mesh(
    new THREE.SphereGeometry(0.107, 16, 12, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.25, Math.PI * 0.52),
    faceMat
  );
  facePatch.rotation.y = 0;
  facePatch.scale.set(1.0, 1.02, 1.04);
  facePatch.position.set(0, 0.138, 0.012);
  headPivot.add(facePatch);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.062, 6), skinMat);
  nose.rotation.x = Math.PI * 0.5 + 0.15;
  nose.position.set(0, 0.125, 0.118);
  headPivot.add(nose);

  [-0.1, 0.1].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.052, 8), skinMat);
    ear.scale.set(0.45, 1, 0.8);
    ear.position.set(ex, 0.135, -0.005);
    headPivot.add(ear);
  });

  // Dynamic hair container & beard container (swapped cleanly on barber/wardrobe updates!)
  const hairContainer = new THREE.Group();
  headPivot.add(hairContainer);
  const beardContainer = new THREE.Group();
  headPivot.add(beardContainer);

  const buildHair = (style: string) => {
    hairContainer.clear();
    if (style === 'taqiya') {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.106, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
        new THREE.MeshStandardMaterial({ color: 0xf1ece0, roughness: 0.9 })
      );
      cap.scale.set(0.99, 0.92, 1.1);
      cap.position.set(0, 0.18, -0.006);
      hairContainer.add(cap);
    } else if (style === 'cap') {
      const capDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        accentMat
      );
      capDome.scale.set(0.98, 0.88, 1.12);
      capDome.position.set(0, 0.182, -0.006);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.018, 12, 1, false, -Math.PI * 0.35, Math.PI * 0.7), accentMat);
      brim.position.set(0, 0.19, 0.068);
      brim.rotation.x = 0.12;
      hairContainer.add(capDome, brim);
    } else if (style === 'buzz') {
      const buzz = new THREE.Mesh(
        new THREE.SphereGeometry(0.108, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
        hairMat
      );
      buzz.scale.set(0.96, 0.92, 1.09);
      buzz.position.set(0, 0.172, -0.006);
      hairContainer.add(buzz);
    } else if (style === 'fade') {
      const crownTop = new THREE.Mesh(new THREE.SphereGeometry(0.106, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.44), hairMat);
      crownTop.scale.set(0.92, 0.85, 1.12);
      crownTop.position.set(0, 0.195, -0.002);
      const frontQuiff = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 0.12, 10), hairMat);
      frontQuiff.rotation.z = Math.PI / 2;
      frontQuiff.position.set(0, 0.258, 0.055);
      const napeFade = new THREE.Mesh(new THREE.SphereGeometry(0.094, 14, 8, Math.PI * 0.6, Math.PI * 0.8, Math.PI * 0.35, Math.PI * 0.45), hairMat);
      napeFade.scale.set(0.94, 0.9, 1.02);
      napeFade.position.set(0, 0.165, -0.02);
      hairContainer.add(crownTop, frontQuiff, napeFade);
    } else if (style === 'curly') {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), hairMat);
        puff.scale.set(1.0, 0.88, 1.05);
        puff.position.set(Math.cos(a) * 0.072, 0.232 + (i % 2) * 0.022, Math.sin(a) * 0.074 - 0.008);
        hairContainer.add(puff);
      }
      const centerPuff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), hairMat);
      centerPuff.scale.set(1.0, 0.85, 1.05);
      centerPuff.position.set(0, 0.265, 0.0);
      hairContainer.add(centerPuff);
    } else if (style === 'bald_sides') {
      [-0.088, 0.088].forEach((sx) => {
        const sideH = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.082, 8), hairMat);
        sideH.scale.set(0.7, 1, 1.9);
        sideH.position.set(sx, 0.168, -0.022);
        hairContainer.add(sideH);
      });
      const backH = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 8, Math.PI * 0.65, Math.PI * 0.7, Math.PI * 0.35, Math.PI * 0.42), hairMat);
      backH.position.set(0, 0.158, -0.018);
      hairContainer.add(backH);
    } else {
      // 'hair' / 'short' (sculpted rounded hair cap + contoured nape)
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.112, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat
      );
      crown.scale.set(0.98, 0.96, 1.13);
      crown.position.set(0, 0.168, -0.012);
      const backHair = new THREE.Mesh(
        new THREE.SphereGeometry(0.102, 14, 10, Math.PI * 0.55, Math.PI * 0.9, Math.PI * 0.28, Math.PI * 0.48),
        hairMat
      );
      backHair.scale.set(0.97, 1.0, 1.08);
      backHair.position.set(0, 0.152, -0.018);
      hairContainer.add(crown, backHair);
    }
  };

  const buildBeard = (style: string) => {
    beardContainer.clear();
    if (style === 'none') return;
    if (style === 'mustache') {
      [-0.022, 0.022].forEach((mx) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, 0.044, 8), hairMat);
        m.rotation.z = mx < 0 ? Math.PI * 0.44 : -Math.PI * 0.44;
        m.position.set(mx, 0.095, 0.111);
        beardContainer.add(m);
      });
    } else if (style === 'stubble') {
      const jaw = new THREE.Mesh(
        new THREE.SphereGeometry(0.098, 12, 8, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.55, Math.PI * 0.35),
        new THREE.MeshStandardMaterial({ color: hairMat.color.getHex(), roughness: 0.9, transparent: true, opacity: 0.52 })
      );
      jaw.position.set(0, 0.105, 0.016);
      beardContainer.add(jaw);
    } else if (style === 'full') {
      const chin = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), hairMat);
      chin.scale.set(1.05, 0.85, 0.92);
      chin.position.set(0, 0.048, 0.056);
      const jawL = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.088, 8), hairMat);
      jawL.rotation.z = -0.35;
      jawL.rotation.x = 0.25;
      jawL.position.set(-0.056, 0.072, 0.045);
      const jawR = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.088, 8), hairMat);
      jawR.rotation.z = 0.35;
      jawR.rotation.x = 0.25;
      jawR.position.set(0.056, 0.072, 0.045);
      [-0.022, 0.022].forEach((mx) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, 0.046, 8), hairMat);
        m.rotation.z = mx < 0 ? Math.PI * 0.44 : -Math.PI * 0.44;
        m.position.set(mx, 0.097, 0.11);
        beardContainer.add(m);
      });
      beardContainer.add(chin, jawL, jawR);
    }
  };

  buildHair(opts.headwear ?? 'hair');

  // --- Arms ---
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.235, 0.43, 0);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), topMat);
    const upper = makeLimb(0.06, 0.048, 0.28, topMat);
    shoulder.add(cap, upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    const forearm = makeLimb(0.048, 0.036, 0.24, skinMat);
    // Articulated multi-part hand: palm + 4 finger block + thumb
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.255, 0.008);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.068, 0.026), skinMat);
    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.044, 6), skinMat);
    thumb.position.set(-side * 0.034, 0.002, 0.012);
    thumb.rotation.z = side * 0.55;
    handGroup.add(palm, thumb);
    for (let f = 0; f < 4; f++) {
      const fx = -0.021 + f * 0.014;
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0058, 0.038 + (f === 1 || f === 2 ? 0.006 : 0), 5), skinMat);
      finger.position.set(fx, -0.048, 0.004);
      handGroup.add(finger);
    }
    elbow.add(forearm, handGroup);

    shoulder.add(elbow);
    torso.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  if (opts.heightScale) group.scale.setScalar(opts.heightScale);

  const updatePose = (pose: HumanPose, elapsed: number, phase: number) => {
    if (pose === 'walk') {
      const s = Math.sin(elapsed * 6.8 + phase);
      const c = Math.cos(elapsed * 6.8 + phase);
      bodyRoot.position.y = Math.abs(c) * 0.038;
      bodyRoot.rotation.x = 0.04;
      torso.rotation.y = -s * 0.09;
      torso.scale.y = 1 + Math.sin(elapsed * 2.1 + phase) * 0.012;
      headPivot.rotation.y = s * 0.04;
      headPivot.rotation.x = 0;
      leftLeg.hip.rotation.x = s * 0.52;
      leftLeg.knee.rotation.x = Math.max(0, -s) * 0.58 + 0.05;
      rightLeg.hip.rotation.x = -s * 0.52;
      rightLeg.knee.rotation.x = Math.max(0, s) * 0.58 + 0.05;
      leftArm.shoulder.rotation.x = -s * 0.44;
      leftArm.shoulder.rotation.z = -0.07;
      leftArm.elbow.rotation.x = -0.22 - Math.max(0, s) * 0.25;
      rightArm.shoulder.rotation.x = s * 0.44;
      rightArm.shoulder.rotation.z = 0.07;
      rightArm.elbow.rotation.x = -0.22 - Math.max(0, -s) * 0.25;
    } else if (pose === 'sit') {
      bodyRoot.position.y = -0.34;
      bodyRoot.rotation.x = -0.06;
      torso.rotation.y = Math.sin(elapsed * 0.9 + phase) * 0.08;
      torso.scale.y = 1 + Math.sin(elapsed * 1.9 + phase) * 0.012;
      headPivot.rotation.y = Math.sin(elapsed * 1.1 + phase) * 0.22;
      headPivot.rotation.x = 0.06 + Math.sin(elapsed * 1.6 + phase) * 0.04;
      leftLeg.hip.rotation.x = -1.48;
      leftLeg.knee.rotation.x = 1.48;
      rightLeg.hip.rotation.x = -1.48;
      rightLeg.knee.rotation.x = 1.48;
      leftArm.shoulder.rotation.x = -0.65;
      leftArm.shoulder.rotation.z = -0.14;
      leftArm.elbow.rotation.x = -0.82;
      rightArm.shoulder.rotation.x = -0.78 + Math.sin(elapsed * 2.2 + phase) * 0.12;
      rightArm.shoulder.rotation.z = 0.15;
      rightArm.elbow.rotation.x = -0.92;
    } else if (pose === 'talk') {
      bodyRoot.position.y = 0;
      bodyRoot.rotation.x = 0;
      torso.rotation.y = Math.sin(elapsed * 1.7 + phase) * 0.12;
      torso.scale.y = 1 + Math.sin(elapsed * 2.2 + phase) * 0.014;
      headPivot.rotation.y = Math.sin(elapsed * 2.1 + phase) * 0.18;
      headPivot.rotation.x = Math.sin(elapsed * 3.4 + phase) * 0.09;
      leftLeg.hip.rotation.x = 0;
      leftLeg.knee.rotation.x = 0;
      rightLeg.hip.rotation.x = 0;
      rightLeg.knee.rotation.x = 0;
      leftArm.shoulder.rotation.x = -0.45 + Math.sin(elapsed * 3.1 + phase) * 0.18;
      leftArm.shoulder.rotation.z = -0.18;
      leftArm.elbow.rotation.x = -0.85 + Math.cos(elapsed * 2.8 + phase) * 0.18;
      rightArm.shoulder.rotation.x = -0.72 + Math.cos(elapsed * 3.5 + phase) * 0.28;
      rightArm.shoulder.rotation.z = 0.24;
      rightArm.elbow.rotation.x = -0.95 + Math.sin(elapsed * 3.8 + phase) * 0.24;
    } else if (pose === 'drive_car') {
      // Seated in driver's seat, hands gripping steering wheel (phase = steer input -1..1)
      bodyRoot.position.y = -0.36;
      bodyRoot.rotation.x = -0.05;
      torso.rotation.y = 0;
      torso.scale.y = 1;
      headPivot.rotation.y = -phase * 0.18;
      headPivot.rotation.x = 0.02;
      leftLeg.hip.rotation.x = -1.32;
      leftLeg.knee.rotation.x = 1.25;
      rightLeg.hip.rotation.x = -1.25;
      rightLeg.knee.rotation.x = 1.15;
      leftArm.shoulder.rotation.x = -1.15 + phase * 0.18;
      leftArm.shoulder.rotation.z = -0.18;
      leftArm.elbow.rotation.x = -0.58;
      rightArm.shoulder.rotation.x = -1.15 - phase * 0.18;
      rightArm.shoulder.rotation.z = 0.18;
      rightArm.elbow.rotation.x = -0.58;
    } else if (pose === 'ride_moto') {
      // Straddling motorcycle, hands on handlebars, slight forward crouch
      bodyRoot.position.y = -0.18;
      bodyRoot.rotation.x = 0.18;
      torso.rotation.y = 0;
      torso.scale.y = 1;
      headPivot.rotation.y = -phase * 0.16;
      headPivot.rotation.x = -0.12;
      leftLeg.hip.rotation.x = -0.82;
      leftLeg.hip.rotation.z = -0.22;
      leftLeg.knee.rotation.x = 1.05;
      rightLeg.hip.rotation.x = -0.82;
      rightLeg.hip.rotation.z = 0.22;
      rightLeg.knee.rotation.x = 1.05;
      leftArm.shoulder.rotation.x = -1.12;
      leftArm.shoulder.rotation.z = -0.24;
      leftArm.elbow.rotation.x = -0.35;
      rightArm.shoulder.rotation.x = -1.12;
      rightArm.shoulder.rotation.z = 0.24;
      rightArm.elbow.rotation.x = -0.35;
    } else if (pose === 'ride_bike') {
      // Cycling pose with rhythmic leg pedaling (elapsed = pedal phase, phase = steer)
      const p = Math.sin(elapsed);
      bodyRoot.position.y = -0.12;
      bodyRoot.rotation.x = 0.24;
      torso.rotation.y = p * 0.04;
      torso.scale.y = 1;
      headPivot.rotation.y = -phase * 0.16;
      headPivot.rotation.x = -0.18;
      leftLeg.hip.rotation.x = -0.78 + p * 0.36;
      leftLeg.hip.rotation.z = -0.14;
      leftLeg.knee.rotation.x = 0.9 + Math.max(0, -p) * 0.45;
      rightLeg.hip.rotation.x = -0.78 - p * 0.36;
      rightLeg.hip.rotation.z = 0.14;
      rightLeg.knee.rotation.x = 0.9 + Math.max(0, p) * 0.45;
      leftArm.shoulder.rotation.x = -1.18;
      leftArm.shoulder.rotation.z = -0.2;
      leftArm.elbow.rotation.x = -0.28;
      rightArm.shoulder.rotation.x = -1.18;
      rightArm.shoulder.rotation.z = 0.2;
      rightArm.elbow.rotation.x = -0.28;
    } else {
      bodyRoot.position.y = 0;
      bodyRoot.rotation.x = 0;
      torso.rotation.y = Math.sin(elapsed * 0.55 + phase) * 0.05;
      torso.scale.y = 1 + Math.sin(elapsed * 1.8 + phase) * 0.014;
      headPivot.rotation.y = Math.sin(elapsed * 0.8 + phase) * 0.16;
      headPivot.rotation.x = 0;
      leftLeg.hip.rotation.x = 0;
      leftLeg.hip.rotation.z = 0;
      leftLeg.knee.rotation.x = 0;
      rightLeg.hip.rotation.x = 0;
      rightLeg.hip.rotation.z = 0;
      rightLeg.knee.rotation.x = 0;
      leftArm.shoulder.rotation.x = 0.04;
      leftArm.shoulder.rotation.z = -0.06;
      leftArm.elbow.rotation.x = -0.12;
      rightArm.shoulder.rotation.x = -0.04;
      rightArm.shoulder.rotation.z = 0.06;
      rightArm.elbow.rotation.x = -0.12;
    }
  };

  const applyAppearance = (app: PlayerAppearance) => {
    topMat.color.set(app.shirtColor);
    bottomMat.color.set(app.pantsColor);
    shoeMat.color.set(app.shoesColor);
    hairMat.color.set(app.hairColor);
    galabeyaRobe.visible = app.outfit === 'galabeya';
    if (app.outfit === 'mechanic') {
      jacketLayer.visible = true;
      jacketMat.color.set(app.jacketColor ?? '#d97706');
    } else if (app.jacketColor) {
      jacketLayer.visible = true;
      jacketMat.color.set(app.jacketColor);
    } else {
      jacketLayer.visible = false;
    }
    buildHair(app.hairStyle);
    buildBeard(app.beardStyle);
  };

  updatePose('stand', 0, 0);

  return {
    group,
    bodyRoot,
    torso,
    headPivot,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    updatePose,
    applyAppearance,
  };
}

