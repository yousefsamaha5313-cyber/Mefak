import * as THREE from 'three';
import { RadioRepairState, RepairPartId } from '../types';
import { ProceduralTextures } from './textures';

export interface VintageRadioRig {
  root: THREE.Group;
  interactables: THREE.Object3D[];
  applyState: (state: RadioRepairState, dt: number) => void;
  setHighlight: (partId: RepairPartId | null) => void;
}

export function buildVintageRadio(textures: ProceduralTextures): VintageRadioRig {
  const root = new THREE.Group();
  root.name = 'VintageRadioHero';

  const interactables: THREE.Object3D[] = [];
  const partGroups = new Map<RepairPartId, THREE.Group>();
  const targetOffsets = new Map<RepairPartId, THREE.Vector3>();
  const targetRotations = new Map<RepairPartId, number>();

  const tagPart = (obj: THREE.Object3D, partId: RepairPartId) => {
    obj.userData.repairPartId = partId;
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.repairPartId = partId;
        interactables.push(child);
      }
    });
  };

  // Materials
  const bodyBrownMat = new THREE.MeshStandardMaterial({
    color: 0x3b2314,
    roughness: 0.58,
    metalness: 0.08,
    map: textures.walnutWood,
  });
  const frontBeigeMat = new THREE.MeshStandardMaterial({
    color: 0xdccfb4,
    roughness: 0.62,
    metalness: 0.04,
  });
  const grilleMat = new THREE.MeshStandardMaterial({
    color: 0x1c1c1e,
    map: textures.speakerGrille,
    roughness: 0.82,
    metalness: 0.25,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd4dae0,
    roughness: 0.22,
    metalness: 0.92,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x2c3036,
    roughness: 0.42,
    metalness: 0.8,
  });
  const dialMat = new THREE.MeshStandardMaterial({
    map: textures.radioDial,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.2,
    metalness: 0.1,
  });
  const pcbMat = new THREE.MeshStandardMaterial({
    map: textures.pcbBoard,
    roughness: 0.45,
    metalness: 0.22,
  });
  const batteryMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.35,
    metalness: 0.18,
  });
  const badCapMat = new THREE.MeshStandardMaterial({
    color: 0x291c18,
    roughness: 0.82,
    metalness: 0.2,
    emissive: 0x5c1a0a,
    emissiveIntensity: 0.3,
  });
  const goodCapMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.28,
    metalness: 0.3,
  });
  const backCoverMat = new THREE.MeshStandardMaterial({
    color: 0x2e1a0e,
    roughness: 0.65,
    metalness: 0.05,
  });
  const screwMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.95,
  });

  // Main Hollow-Feel Housing (Front + 4 side walls so interior is genuinely visible!)
  const W = 1.65;
  const H = 1.05;
  const D = 0.56;
  const wallT = 0.06;

  // Front face panel (facing +Z)
  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, H - 0.08, 0.05), frontBeigeMat);
  frontPanel.position.set(0, 0, D / 2 - 0.025);
  frontPanel.castShadow = true;
  frontPanel.receiveShadow = true;
  root.add(frontPanel);

  // Outer brown frame walls
  const topWall = new THREE.Mesh(new THREE.BoxGeometry(W, wallT, D), bodyBrownMat);
  topWall.position.set(0, H / 2 - wallT / 2, 0);
  topWall.castShadow = true;
  root.add(topWall);

  const bottomWall = new THREE.Mesh(new THREE.BoxGeometry(W, wallT, D), bodyBrownMat);
  bottomWall.position.set(0, -H / 2 + wallT / 2, 0);
  bottomWall.receiveShadow = true;
  root.add(bottomWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, D), bodyBrownMat);
  leftWall.position.set(-W / 2 + wallT / 2, 0, 0);
  leftWall.castShadow = true;
  root.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, D), bodyBrownMat);
  rightWall.position.set(W / 2 - wallT / 2, 0, 0);
  rightWall.castShadow = true;
  root.add(rightWall);

  // Speaker grille on front panel (left side)
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.025), grilleMat);
  grille.position.set(-0.34, -0.02, D / 2 + 0.008);
  root.add(grille);

  // Dark frequency dial on front right top
  const dialFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.03), darkMetalMat);
  dialFrame.position.set(0.4, 0.24, D / 2 + 0.006);
  root.add(dialFrame);
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.18), dialMat);
  dial.position.set(0.4, 0.24, D / 2 + 0.022);
  root.add(dial);

  // Silver tuning knob & power switch on front
  const knobGroup = new THREE.Group();
  const knobCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.075, 24), silverMat);
  knobCyl.rotation.x = Math.PI / 2;
  knobGroup.add(knobCyl);
  const knobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.085, 20), darkMetalMat);
  knobCap.rotation.x = Math.PI / 2;
  knobGroup.add(knobCap);
  knobGroup.position.set(0.49, -0.1, D / 2 + 0.03);
  root.add(knobGroup);
  partGroups.set('tuning_knob', knobGroup);
  tagPart(knobGroup, 'tuning_knob');

  const switchGroup = new THREE.Group();
  const switchBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.04), darkMetalMat);
  const switchToggle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.065), silverMat);
  switchToggle.position.z = 0.02;
  switchGroup.add(switchBase, switchToggle);
  switchGroup.position.set(0.24, -0.1, D / 2 + 0.02);
  root.add(switchGroup);
  partGroups.set('power_switch', switchGroup);
  tagPart(switchGroup, 'power_switch');

  // Silver chrome push buttons row along bottom right
  for (let i = 0; i < 4; i++) {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.045), silverMat);
    btn.position.set(0.22 + i * 0.12, -0.32, D / 2 + 0.02);
    root.add(btn);
  }

  // Carry handle on top
  const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.075), darkMetalMat);
  handleBar.position.set(0, H / 2 + 0.13, 0);
  const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.07), silverMat);
  handleL.position.set(-0.44, H / 2 + 0.07, 0);
  const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.07), silverMat);
  handleR.position.set(0.44, H / 2 + 0.07, 0);
  root.add(handleBar, handleL, handleR);

  // Power LED on front top-right
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x22c55e,
    emissiveIntensity: 0,
    roughness: 0.25,
  });
  const powerLed = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), ledMat);
  powerLed.position.set(0.65, 0.39, D / 2 + 0.015);
  root.add(powerLed);

  // Telescopic Chrome Antenna (removable!)
  const antennaGroup = new THREE.Group();
  const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.08, 12), silverMat);
  const antRod1 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.56, 12), silverMat);
  antRod1.position.y = 0.28;
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), silverMat);
  antTip.position.y = 0.57;
  antennaGroup.add(antBase, antRod1, antTip);
  antennaGroup.position.set(-0.66, H / 2 + 0.03, -0.14);
  antennaGroup.rotation.z = 0.18;
  root.add(antennaGroup);
  partGroups.set('antenna', antennaGroup);
  targetOffsets.set('antenna', new THREE.Vector3());
  tagPart(antennaGroup, 'antenna');

  // INTERIOR — Speaker (left side, facing -Z visible when back cover removed)
  const speakerGroup = new THREE.Group();
  const spkFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 24), darkMetalMat);
  spkFrame.rotation.x = Math.PI / 2;
  const spkCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 0.09, 24),
    new THREE.MeshStandardMaterial({ color: 0x202024, roughness: 0.9, metalness: 0.05 })
  );
  spkCone.rotation.x = Math.PI / 2;
  spkCone.position.z = -0.02;
  const spkMagnet = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 20), silverMat);
  spkMagnet.rotation.x = Math.PI / 2;
  spkMagnet.position.z = -0.08;
  speakerGroup.add(spkFrame, spkCone, spkMagnet);
  speakerGroup.position.set(-0.34, 0.0, 0.1);
  root.add(speakerGroup);
  partGroups.set('speaker', speakerGroup);
  targetOffsets.set('speaker', new THREE.Vector3());
  tagPart(speakerGroup, 'speaker');

  // INTERIOR — Green PCB (center-right)
  const pcbGroup = new THREE.Group();
  const pcbPlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.035), pcbMat);
  pcbGroup.add(pcbPlate);

  // Decorative IC chip & small resistors on PCB
  const ic = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.04), darkMetalMat);
  ic.position.set(-0.14, 0.1, -0.035);
  pcbGroup.add(ic);
  for (let i = 0; i < 4; i++) {
    const res = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.09, 8),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xd97706 : 0x60a5fa, roughness: 0.5 })
    );
    res.rotation.z = Math.PI / 2;
    res.position.set(-0.12, -0.14 + i * 0.05, -0.028);
    pcbGroup.add(res);
  }
  const coil = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.016, 10, 18),
    new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.85, roughness: 0.25 })
  );
  coil.position.set(0.18, -0.14, -0.035);
  pcbGroup.add(coil);

  // HERO Faulty Capacitor (individually clickable, tested with multimeter, replaced with soldering iron!)
  const capGroup = new THREE.Group();
  const capBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.15, 18), badCapMat);
  capBody.rotation.x = Math.PI / 2;
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 18), silverMat);
  capTop.rotation.x = Math.PI / 2;
  capTop.position.z = -0.078;
  capGroup.add(capBody, capTop);
  capGroup.position.set(0.14, 0.12, -0.085);
  pcbGroup.add(capGroup);
  partGroups.set('capacitor', capGroup);
  tagPart(capGroup, 'capacitor');

  pcbGroup.position.set(0.32, 0.06, 0.1);
  root.add(pcbGroup);
  partGroups.set('pcb', pcbGroup);
  targetOffsets.set('pcb', new THREE.Vector3());
  tagPart(pcbGroup, 'pcb');

  // INTERIOR — Blue Battery Pack (bottom right compartment)
  const batteryGroup = new THREE.Group();
  const batBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.17, 0.16), batteryMat);
  const batTermP = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 10), silverMat);
  batTermP.position.set(-0.24, 0.02, 0);
  batTermP.rotation.z = Math.PI / 2;
  const batLabel = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.08, 0.01),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.45 })
  );
  batLabel.position.set(0, 0.01, -0.085);
  batteryGroup.add(batBody, batTermP, batLabel);
  batteryGroup.position.set(0.34, -0.34, -0.02);
  root.add(batteryGroup);
  partGroups.set('battery', batteryGroup);
  targetOffsets.set('battery', new THREE.Vector3());
  tagPart(batteryGroup, 'battery');

  // INTERIOR — 3 Curved Wires (Red, Black, Yellow)
  const makeWire = (
    partId: 'wire_red' | 'wire_black' | 'wire_yellow',
    colorHex: number,
    pts: THREE.Vector3[]
  ) => {
    const grp = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.02, 8, false),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.48, metalness: 0.1 })
    );
    grp.add(tube);
    root.add(grp);
    partGroups.set(partId, grp);
    targetOffsets.set(partId, new THREE.Vector3());
    tagPart(grp, partId);
  };

  makeWire('wire_red', 0xdc2626, [
    new THREE.Vector3(0.14, -0.3, -0.04),
    new THREE.Vector3(0.05, -0.22, -0.16),
    new THREE.Vector3(0.22, -0.08, -0.02),
  ]);
  makeWire('wire_black', 0x1e293b, [
    new THREE.Vector3(0.55, -0.3, -0.04),
    new THREE.Vector3(0.64, -0.18, -0.15),
    new THREE.Vector3(0.54, -0.02, -0.02),
  ]);
  makeWire('wire_yellow', 0xeab308, [
    new THREE.Vector3(-0.08, 0.02, -0.02),
    new THREE.Vector3(0.0, 0.24, -0.16),
    new THREE.Vector3(0.16, 0.2, -0.02),
  ]);

  // Back Cover (facing -Z) — only removable after all 4 screws are removed!
  const backCoverGroup = new THREE.Group();
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, H - 0.1, 0.05), backCoverMat);
  const ventGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.025, 0.015),
      new THREE.MeshStandardMaterial({ color: 0x0f0a06, roughness: 0.9 })
    );
    slot.position.set(-0.32, -0.14 + i * 0.075, -0.028);
    ventGroup.add(slot);
  }
  backCoverGroup.add(backPlate, ventGroup);
  backCoverGroup.position.set(0, 0, -D / 2 + 0.025);
  backCoverGroup.castShadow = true;
  root.add(backCoverGroup);
  partGroups.set('back_cover', backCoverGroup);
  targetOffsets.set('back_cover', new THREE.Vector3());
  tagPart(backCoverGroup, 'back_cover');

  // Battery Compartment Sub-Cover on the back cover
  const batCoverGroup = new THREE.Group();
  const batCoverMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.25, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x452714, roughness: 0.55 })
  );
  const batLatch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.02), darkMetalMat);
  batLatch.position.set(0, 0.09, -0.02);
  batCoverGroup.add(batCoverMesh, batLatch);
  batCoverGroup.position.set(0.34, -0.32, -D / 2 - 0.005);
  root.add(batCoverGroup);
  partGroups.set('battery_cover', batCoverGroup);
  targetOffsets.set('battery_cover', new THREE.Vector3());
  tagPart(batCoverGroup, 'battery_cover');

  // 4 Individual Corner Steel Screws on Back Cover
  const screwPositions: [number, number][] = [
    [-0.68, 0.38],
    [0.68, 0.38],
    [-0.68, -0.38],
    [0.68, -0.38],
  ];
  screwPositions.forEach(([sx, sy], i) => {
    const id = `screw_${i}` as RepairPartId;
    const sGroup = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.028, 16), screwMat);
    head.rotation.x = Math.PI / 2;
    const slot1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.012, 0.01),
      darkMetalMat
    );
    slot1.position.z = -0.015;
    const slot2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.055, 0.01),
      darkMetalMat
    );
    slot2.position.z = -0.015;
    sGroup.add(head, slot1, slot2);
    sGroup.position.set(sx, sy, -D / 2 - 0.012);
    root.add(sGroup);
    partGroups.set(id, sGroup);
    targetOffsets.set(id, new THREE.Vector3());
    targetRotations.set(id, 0);
    tagPart(sGroup, id);
  });

  // Base resting positions for damped animation
  const basePositions = new Map<RepairPartId, THREE.Vector3>();
  partGroups.forEach((grp, key) => {
    basePositions.set(key, grp.position.clone());
  });

  // Highlighting helper (clean emissive tint, zero GC churn)
  let highlightedId: RepairPartId | null = null;
  const origEmissive = new Map<THREE.MeshStandardMaterial, { hex: number; intensity: number }>();

  const setHighlight = (partId: RepairPartId | null) => {
    if (highlightedId === partId) return;
    if (highlightedId) {
      const prev = partGroups.get(highlightedId);
      prev?.traverse((c) => {
        const m = c as THREE.Mesh;
        if (m.isMesh && m.material instanceof THREE.MeshStandardMaterial) {
          const saved = origEmissive.get(m.material);
          if (saved) {
            m.material.emissive.setHex(saved.hex);
            m.material.emissiveIntensity = saved.intensity;
          }
        }
      });
    }
    highlightedId = partId;
    if (partId) {
      const next = partGroups.get(partId);
      next?.traverse((c) => {
        const m = c as THREE.Mesh;
        if (m.isMesh && m.material instanceof THREE.MeshStandardMaterial) {
          if (!origEmissive.has(m.material)) {
            origEmissive.set(m.material, {
              hex: m.material.emissive.getHex(),
              intensity: m.material.emissiveIntensity,
            });
          }
          m.material.emissive.setHex(0xf5a623);
          m.material.emissiveIntensity = 0.55;
        }
      });
    }
  };

  const applyState = (state: RadioRepairState, dt: number) => {
    const k = 9;
    // Screws
    state.screwsRemoved.forEach((removed, idx) => {
      const id = `screw_${idx}` as RepairPartId;
      const g = partGroups.get(id)!;
      const base = basePositions.get(id)!;
      const offZ = removed ? -0.42 : 0;
      const offY = removed ? -0.32 : 0;
      g.position.x = THREE.MathUtils.damp(g.position.x, base.x, k, dt);
      g.position.y = THREE.MathUtils.damp(g.position.y, base.y + offY, k, dt);
      g.position.z = THREE.MathUtils.damp(g.position.z, base.z + offZ, k, dt);
      g.rotation.z = THREE.MathUtils.damp(g.rotation.z, removed ? Math.PI * 3 : 0, k, dt);
    });

    // Back cover lifts cleanly backwards and to the left tray
    const animatePart = (id: RepairPartId, active: boolean, dx: number, dy: number, dz: number) => {
      const g = partGroups.get(id)!;
      const base = basePositions.get(id)!;
      g.position.x = THREE.MathUtils.damp(g.position.x, base.x + (active ? dx : 0), k, dt);
      g.position.y = THREE.MathUtils.damp(g.position.y, base.y + (active ? dy : 0), k, dt);
      g.position.z = THREE.MathUtils.damp(g.position.z, base.z + (active ? dz : 0), k, dt);
    };

    animatePart('back_cover', state.backCoverRemoved, -1.65, 0.15, -0.55);
    animatePart('battery_cover', state.batteryCoverRemoved, 1.35, -0.25, -0.38);
    animatePart('wire_red', state.wiresDisconnected.red, 0.0, 0.08, -0.28);
    animatePart('wire_black', state.wiresDisconnected.black, 0.12, 0.08, -0.28);
    animatePart('wire_yellow', state.wiresDisconnected.yellow, -0.05, 0.14, -0.28);
    animatePart('antenna', state.antennaRemoved, -0.7, 0.45, -0.3);
    animatePart('battery', state.batteryRemoved, 1.25, 0.05, -0.45);
    animatePart('speaker', state.speakerRemoved, -1.15, 0.3, -0.45);
    animatePart('pcb', state.pcbRemoved, 0.0, 0.58, -0.52);

    // Capacitor swap visual
    capBody.material = state.capacitorReplaced ? goodCapMat : badCapMat;

    // Power-on feedback: warm amber dial + green LED
    const dialGlow = state.radioPoweredOn ? 1.2 : 0.0;
    dialMat.emissiveIntensity = THREE.MathUtils.damp(dialMat.emissiveIntensity, dialGlow, 7, dt);
    ledMat.emissiveIntensity = THREE.MathUtils.damp(ledMat.emissiveIntensity, state.radioPoweredOn ? 2.1 : 0, 7, dt);
    ledMat.color.setHex(state.radioPoweredOn ? 0x4ade80 : 0x334155);
  };

  return { root, interactables, applyState, setHighlight };
}
