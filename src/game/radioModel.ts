import * as THREE from 'three';
import { RadioRepairState, RepairPartId } from '../types';
import { ProceduralTextures } from './textures';

export interface VintageRadioRig {
  root: THREE.Group;
  interactables: THREE.Object3D[];
  applyState: (state: RadioRepairState, dt: number) => void;
  setHighlight: (partId: RepairPartId | null) => void;
  setTutorialHighlights: (partIds: RepairPartId[], elapsed: number) => void;
  setManualScrewProgress: (screwIndex: number, progress01: number | null) => void;
  getPartLocalPos: (partId: RepairPartId, out: THREE.Vector3) => THREE.Vector3;
}

export function buildVintageRadio(textures: ProceduralTextures): VintageRadioRig {
  const root = new THREE.Group();
  root.name = 'VintageRadioHero';

  const interactables: THREE.Object3D[] = [];
  const partGroups = new Map<RepairPartId, THREE.Group>();
  const basePositions = new Map<RepairPartId, THREE.Vector3>();

  const tagPart = (obj: THREE.Object3D, partId: RepairPartId) => {
    obj.userData.repairPartId = partId;
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.repairPartId = partId;
        interactables.push(child);
      }
    });
  };

  // High-fidelity PBR Materials (with normal maps & clearcoat accents)
  const bodyBrownMat = new THREE.MeshStandardMaterial({
    color: 0x5c361d,
    map: textures.walnutWood,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.48,
    metalness: 0.08,
  });
  const frontBeigeMat = new THREE.MeshStandardMaterial({
    color: 0xdfd3ba,
    roughness: 0.56,
    metalness: 0.06,
  });
  const grilleMat = new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    map: textures.speakerGrille,
    normalMap: textures.speakerNormal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.72,
    metalness: 0.35,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xdbe1e8,
    roughness: 0.18,
    metalness: 0.94,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a437,
    roughness: 0.24,
    metalness: 0.9,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x262a32,
    roughness: 0.42,
    metalness: 0.82,
  });
  const dialMat = new THREE.MeshStandardMaterial({
    map: textures.radioDial,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.18,
    metalness: 0.12,
  });
  const pcbMat = new THREE.MeshStandardMaterial({
    map: textures.pcbBoard,
    roughness: 0.42,
    metalness: 0.24,
  });
  const batteryMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.32,
    metalness: 0.2,
  });
  const badCapMat = new THREE.MeshStandardMaterial({
    color: 0x291c18,
    roughness: 0.82,
    metalness: 0.2,
    emissive: 0x6b1c0a,
    emissiveIntensity: 0.32,
  });
  const goodCapMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.25,
    metalness: 0.32,
  });
  const backCoverMat = new THREE.MeshStandardMaterial({
    color: 0x2f1c10,
    map: textures.walnutWood,
    roughness: 0.62,
    metalness: 0.05,
  });
  const screwMat = new THREE.MeshStandardMaterial({
    color: 0xe5e9f0,
    roughness: 0.16,
    metalness: 0.96,
  });

  // Main Hollow Cabinet Dimensions
  const W = 1.65;
  const H = 1.05;
  const D = 0.56;
  const wallT = 0.065;

  // Front face panel (facing +Z) with bevel trim frame
  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(W - 0.09, H - 0.09, 0.05), frontBeigeMat);
  frontPanel.position.set(0, 0, D / 2 - 0.025);
  frontPanel.castShadow = true;
  frontPanel.receiveShadow = true;
  root.add(frontPanel);

  // Outer beveled walnut cabinet frame (ExtrudeGeometry loop with inner hollow cutout!)
  const outer = new THREE.Shape();
  const r = 0.05;
  outer.moveTo(-W / 2 + r, -H / 2);
  outer.lineTo(W / 2 - r, -H / 2);
  outer.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + r);
  outer.lineTo(W / 2, H / 2 - r);
  outer.quadraticCurveTo(W / 2, H / 2, W / 2 - r, H / 2);
  outer.lineTo(-W / 2 + r, H / 2);
  outer.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - r);
  outer.lineTo(-W / 2, -H / 2 + r);
  outer.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + r, -H / 2);

  const hole = new THREE.Path();
  hole.moveTo(-W / 2 + wallT, -H / 2 + wallT);
  hole.lineTo(W / 2 - wallT, -H / 2 + wallT);
  hole.lineTo(W / 2 - wallT, H / 2 - wallT);
  hole.lineTo(-W / 2 + wallT, H / 2 - wallT);
  hole.closePath();
  outer.holes.push(hole);

  const shellGeo = new THREE.ExtrudeGeometry(outer, {
    depth: D - 0.04,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  shellGeo.center();
  const shell = new THREE.Mesh(shellGeo, bodyBrownMat);
  shell.castShadow = true;
  shell.receiveShadow = true;
  root.add(shell);

  // 4 rubber chassis feet so radio sits grounded flush
  [[-0.64, -0.18], [0.64, -0.18], [-0.64, 0.18], [0.64, 0.18]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.045, 12), darkMetalMat);
    foot.position.set(fx, -H / 2 - 0.025, fz);
    root.add(foot);
  });

  // Speaker grille with sculpted brass surround bezel
  const grilleBezel = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.77, 0.032), brassMat);
  grilleBezel.position.set(-0.34, -0.02, D / 2 + 0.005);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.71, 0.028), grilleMat);
  grille.position.set(-0.34, -0.02, D / 2 + 0.014);
  root.add(grilleBezel, grille);

  // Dark frequency dial recessed behind glossy clear glass pane
  const dialFrame = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.26, 0.035), darkMetalMat);
  dialFrame.position.set(0.4, 0.24, D / 2 + 0.006);
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.18), dialMat);
  dial.position.set(0.4, 0.24, D / 2 + 0.025);
  const dialGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.59, 0.21),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, roughness: 0.06, clearcoat: 1.0 })
  );
  dialGlass.position.set(0.4, 0.24, D / 2 + 0.031);
  root.add(dialFrame, dial, dialGlass);

  // Lathe-turned knurled tuning knob
  const knobGroup = new THREE.Group();
  const knobPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.102, 0.028),
    new THREE.Vector2(0.088, 0.078),
    new THREE.Vector2(0.068, 0.086),
    new THREE.Vector2(0.0, 0.086),
  ];
  const knobCyl = new THREE.Mesh(new THREE.LatheGeometry(knobPts, 24), silverMat);
  knobCyl.rotation.x = Math.PI / 2;
  const knobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.09, 20), darkMetalMat);
  knobCap.rotation.x = Math.PI / 2;
  const knobMarker = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.045, 0.02), brassMat);
  knobMarker.position.set(0, 0.035, 0.085);
  knobGroup.add(knobCyl, knobCap, knobMarker);
  knobGroup.position.set(0.49, -0.1, D / 2 + 0.015);
  root.add(knobGroup);
  partGroups.set('tuning_knob', knobGroup);
  tagPart(knobGroup, 'tuning_knob');

  // Toggle power switch
  const switchGroup = new THREE.Group();
  const switchBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.095, 0.04), darkMetalMat);
  const switchToggle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.07), silverMat);
  switchToggle.position.z = 0.025;
  switchGroup.add(switchBase, switchToggle);
  switchGroup.position.set(0.24, -0.1, D / 2 + 0.02);
  root.add(switchGroup);
  partGroups.set('power_switch', switchGroup);
  tagPart(switchGroup, 'power_switch');

  // Chrome push-button presets row
  for (let i = 0; i < 4; i++) {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.046, 0.048), silverMat);
    btn.position.set(0.22 + i * 0.12, -0.32, D / 2 + 0.022);
    root.add(btn);
  }

  // Sculpted tubular carry handle on top
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.46, H / 2 + 0.02, 0),
    new THREE.Vector3(-0.42, H / 2 + 0.15, 0),
    new THREE.Vector3(0.42, H / 2 + 0.15, 0),
    new THREE.Vector3(0.46, H / 2 + 0.02, 0),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 18, 0.028, 10, false), darkMetalMat);
  root.add(handle);
  [-0.46, 0.46].forEach((hx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.055, 12), silverMat);
    post.position.set(hx, H / 2 + 0.028, 0);
    root.add(post);
  });

  // Power LED
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x22c55e,
    emissiveIntensity: 0,
    roughness: 0.2,
  });
  const powerLed = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), ledMat);
  powerLed.position.set(0.65, 0.39, D / 2 + 0.015);
  root.add(powerLed);

  // Articulated 3-stage Telescopic Chrome Antenna
  const antennaGroup = new THREE.Group();
  const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.08, 12), silverMat);
  const antRod1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.24, 12), silverMat);
  antRod1.position.y = 0.14;
  const antRod2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.24, 12), silverMat);
  antRod2.position.y = 0.36;
  const antRod3 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.013, 0.2, 12), silverMat);
  antRod3.position.y = 0.56;
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), silverMat);
  antTip.position.y = 0.67;
  antennaGroup.add(antBase, antRod1, antRod2, antRod3, antTip);
  antennaGroup.position.set(-0.66, H / 2 + 0.03, -0.14);
  antennaGroup.rotation.z = 0.18;
  root.add(antennaGroup);
  partGroups.set('antenna', antennaGroup);
  tagPart(antennaGroup, 'antenna');

  // INTERIOR — Detailed Speaker Assembly
  const speakerGroup = new THREE.Group();
  const spkFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 24), darkMetalMat);
  spkFrame.rotation.x = Math.PI / 2;
  const spkCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.29, 0.1, 24),
    new THREE.MeshStandardMaterial({ color: 0x1d1d22, roughness: 0.92, metalness: 0.04 })
  );
  spkCone.rotation.x = Math.PI / 2;
  spkCone.position.z = -0.025;
  const spkMagnet = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 20), silverMat);
  spkMagnet.rotation.x = Math.PI / 2;
  spkMagnet.position.z = -0.085;
  speakerGroup.add(spkFrame, spkCone, spkMagnet);
  speakerGroup.position.set(-0.34, 0.0, 0.1);
  root.add(speakerGroup);
  partGroups.set('speaker', speakerGroup);
  tagPart(speakerGroup, 'speaker');

  // INTERIOR — Richly Populated Green PCB
  const pcbGroup = new THREE.Group();
  const pcbPlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.035), pcbMat);
  pcbGroup.add(pcbPlate);

  // Audio IC chip + pins + mini transformer + resistors + copper inductor coil
  const ic = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.095, 0.04), darkMetalMat);
  ic.position.set(-0.14, 0.11, -0.036);
  const transformer = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.11), brassMat);
  transformer.position.set(-0.16, -0.14, -0.07);
  pcbGroup.add(ic, transformer);
  for (let i = 0; i < 4; i++) {
    const res = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.095, 8),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xd97706 : 0x60a5fa, roughness: 0.5 })
    );
    res.rotation.z = Math.PI / 2;
    res.position.set(0.12, -0.16 + i * 0.055, -0.028);
    pcbGroup.add(res);
  }
  const coil = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.016, 10, 18),
    new THREE.MeshStandardMaterial({ color: 0xc26d29, metalness: 0.88, roughness: 0.24 })
  );
  coil.position.set(0.2, -0.02, -0.04);
  pcbGroup.add(coil);

  // HERO Faulty 1000µF Capacitor
  const capGroup = new THREE.Group();
  const capBody = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.155, 20), badCapMat);
  capBody.rotation.x = Math.PI / 2;
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.014, 20), silverMat);
  capTop.rotation.x = Math.PI / 2;
  capTop.position.z = -0.08;
  capGroup.add(capBody, capTop);
  capGroup.position.set(0.14, 0.13, -0.085);
  pcbGroup.add(capGroup);
  partGroups.set('capacitor', capGroup);
  tagPart(capGroup, 'capacitor');

  pcbGroup.position.set(0.32, 0.06, 0.1);
  root.add(pcbGroup);
  partGroups.set('pcb', pcbGroup);
  tagPart(pcbGroup, 'pcb');

  // INTERIOR — Blue Battery Pack
  const batteryGroup = new THREE.Group();
  const batBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.17, 0.16), batteryMat);
  const batTermP = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 10), silverMat);
  batTermP.position.set(-0.24, 0.02, 0);
  batTermP.rotation.z = Math.PI / 2;
  const batLabel = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.08, 0.01),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 })
  );
  batLabel.position.set(0, 0.01, -0.085);
  batteryGroup.add(batBody, batTermP, batLabel);
  batteryGroup.position.set(0.34, -0.34, -0.02);
  root.add(batteryGroup);
  partGroups.set('battery', batteryGroup);
  tagPart(batteryGroup, 'battery');

  // 3 Curved Wires (Red, Black, Yellow)
  const makeWire = (partId: 'wire_red' | 'wire_black' | 'wire_yellow', colorHex: number, pts: THREE.Vector3[]) => {
    const grp = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.02, 8, false),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.46, metalness: 0.08 })
    );
    grp.add(tube);
    root.add(grp);
    partGroups.set(partId, grp);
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

  // Back Cover with molded cooling vents
  const backCoverGroup = new THREE.Group();
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(W - 0.11, H - 0.11, 0.05), backCoverMat);
  for (let i = 0; i < 6; i++) {
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.025, 0.015),
      new THREE.MeshStandardMaterial({ color: 0x0f0a06, roughness: 0.9 })
    );
    slot.position.set(-0.32, -0.14 + i * 0.075, -0.028);
    backCoverGroup.add(slot);
  }
  backCoverGroup.add(backPlate);
  backCoverGroup.position.set(0, 0, -D / 2 + 0.025);
  backCoverGroup.castShadow = true;
  root.add(backCoverGroup);
  partGroups.set('back_cover', backCoverGroup);
  tagPart(backCoverGroup, 'back_cover');

  // Battery Compartment Sub-Cover
  const batCoverGroup = new THREE.Group();
  const batCoverMesh = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.25, 0.03), backCoverMat);
  const batLatch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.02), darkMetalMat);
  batLatch.position.set(0, 0.09, -0.02);
  batCoverGroup.add(batCoverMesh, batLatch);
  batCoverGroup.position.set(0.34, -0.32, -D / 2 - 0.005);
  root.add(batCoverGroup);
  partGroups.set('battery_cover', batCoverGroup);
  tagPart(batCoverGroup, 'battery_cover');

  // 4 Corner Steel Phillips Screws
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
    const slot1 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, 0.01), darkMetalMat);
    slot1.position.z = -0.015;
    const slot2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.055, 0.01), darkMetalMat);
    slot2.position.z = -0.015;
    sGroup.add(head, slot1, slot2);
    sGroup.position.set(sx, sy, -D / 2 - 0.012);
    root.add(sGroup);
    partGroups.set(id, sGroup);
    tagPart(sGroup, id);
  });

  partGroups.forEach((grp, key) => basePositions.set(key, grp.position.clone()));

  // Highlight helper (supports both user hover glow and pulsing first-mission tutorial target glow)
  let highlightedId: RepairPartId | null = null;
  let tutorialIds = new Set<RepairPartId>();
  const origEmissive = new Map<THREE.MeshStandardMaterial, { hex: number; intensity: number }>();

  const captureMaterial = (m: THREE.MeshStandardMaterial) => {
    if (!origEmissive.has(m)) {
      origEmissive.set(m, { hex: m.emissive.getHex(), intensity: m.emissiveIntensity });
    }
  };

  const restorePart = (id: RepairPartId) => {
    partGroups.get(id)?.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh && m.material instanceof THREE.MeshStandardMaterial) {
        const saved = origEmissive.get(m.material);
        if (saved) {
          m.material.emissive.setHex(saved.hex);
          m.material.emissiveIntensity = saved.intensity;
        }
      }
    });
  };

  const applyGlow = (id: RepairPartId, hex: number, intensity: number) => {
    partGroups.get(id)?.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh && m.material instanceof THREE.MeshStandardMaterial) {
        captureMaterial(m.material);
        m.material.emissive.setHex(hex);
        m.material.emissiveIntensity = intensity;
      }
    });
  };

  const setHighlight = (partId: RepairPartId | null) => {
    if (highlightedId === partId) return;
    if (highlightedId && !tutorialIds.has(highlightedId)) {
      restorePart(highlightedId);
    }
    highlightedId = partId;
    if (partId) {
      applyGlow(partId, 0xf5a623, 0.65);
    }
  };

  const setTutorialHighlights = (partIds: RepairPartId[], elapsed: number) => {
    const nextSet = new Set(partIds);
    // Restore any part that left tutorialIds (unless currently hovered)
    tutorialIds.forEach((oldId) => {
      if (!nextSet.has(oldId) && oldId !== highlightedId) {
        restorePart(oldId);
      }
    });
    tutorialIds = nextSet;
    const pulse = 0.42 + 0.42 * (0.5 + 0.5 * Math.sin(elapsed * 5.2));
    tutorialIds.forEach((id) => {
      if (id === highlightedId) {
        applyGlow(id, 0xfacc15, 0.85);
      } else {
        applyGlow(id, 0x22d3ee, pulse);
      }
    });
  };

  const manualScrewOverride: (number | null)[] = [null, null, null, null];

  const setManualScrewProgress = (screwIndex: number, progress01: number | null) => {
    if (screwIndex < 0 || screwIndex > 3) return;
    manualScrewOverride[screwIndex] = progress01 === null ? null : THREE.MathUtils.clamp(progress01, 0, 1);
  };

  const getPartLocalPos = (partId: RepairPartId, out: THREE.Vector3): THREE.Vector3 => {
    const grp = partGroups.get(partId);
    if (!grp) return out.set(0, 0, 0);
    // For nested capacitor inside pcbGroup, compute position relative to radio root
    if (partId === 'capacitor') {
      const pcb = partGroups.get('pcb');
      out.copy(grp.position);
      if (pcb) out.add(pcb.position);
      return out;
    }
    return out.copy(grp.position);
  };

  const applyState = (state: RadioRepairState, dt: number) => {
    const k = 9;
    state.screwsRemoved.forEach((removed, idx) => {
      const id = `screw_${idx}` as RepairPartId;
      const g = partGroups.get(id)!;
      const base = basePositions.get(id)!;
      const ov = manualScrewOverride[idx];
      if (ov !== null) {
        // Active manual screwdriver turn: screw spins & physically backs out / threads in!
        g.visible = true;
        g.position.x = THREE.MathUtils.damp(g.position.x, base.x, 18, dt);
        g.position.y = THREE.MathUtils.damp(g.position.y, base.y, 18, dt);
        g.position.z = THREE.MathUtils.damp(g.position.z, base.z - ov * 0.28, 18, dt);
        g.rotation.z = THREE.MathUtils.damp(g.rotation.z, ov * Math.PI * 6, 18, dt);
      } else {
        // Once fully removed, hide from radio frame because it sits physically in the Parts Tray!
        g.visible = !removed;
        g.position.x = THREE.MathUtils.damp(g.position.x, base.x, k, dt);
        g.position.y = THREE.MathUtils.damp(g.position.y, base.y, k, dt);
        g.position.z = THREE.MathUtils.damp(g.position.z, base.z + (removed ? -0.35 : 0), k, dt);
        g.rotation.z = THREE.MathUtils.damp(g.rotation.z, removed ? Math.PI * 6 : 0, k, dt);
      }
    });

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

    capBody.material = state.capacitorReplaced ? goodCapMat : badCapMat;
    dialMat.emissiveIntensity = THREE.MathUtils.damp(dialMat.emissiveIntensity, state.radioPoweredOn ? 1.25 : 0.0, 7, dt);
    ledMat.emissiveIntensity = THREE.MathUtils.damp(ledMat.emissiveIntensity, state.radioPoweredOn ? 2.1 : 0, 7, dt);
    ledMat.color.setHex(state.radioPoweredOn ? 0x4ade80 : 0x334155);
  };

  return {
    root,
    interactables,
    applyState,
    setHighlight,
    setTutorialHighlights,
    setManualScrewProgress,
    getPartLocalPos,
  };
}
