import * as THREE from 'three';
import { GymEquipmentKind } from '../data/gym';

export interface GymMachinePlacement {
  kind: GymEquipmentKind;
  x: number;
  z: number;
  yaw: number;
  halfW: number;
  halfD: number;
  occupied?: boolean;
}

function makeConsoleTex(label: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('08:42  128 BPM', 128, 48);
  ctx.fillStyle = accent;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(label, 128, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildGymMaterials() {
  return {
    frameDark: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.34 }),
    frameSilver: new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.14 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.05, roughness: 0.92 }),
    belt: new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.05, roughness: 0.85 }),
    leatherRed: new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.08, roughness: 0.56 }),
    leatherBlack: new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.08, roughness: 0.52 }),
    accentAmber: new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.35, roughness: 0.35 }),
    accentGreen: new THREE.MeshStandardMaterial({ color: 0x22c55e, metalness: 0.25, roughness: 0.42 }),
    plateBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.3, roughness: 0.45 }),
    plateRed: new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.3, roughness: 0.45 }),
    plateYellow: new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.28, roughness: 0.44 }),
    matBlue: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.88 }),
    matPurple: new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.88 }),
    cableMat: new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.8, roughness: 0.4 }),
    mirrorMat: new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.96, roughness: 0.06 }),
    waterBlue: new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, roughness: 0.12 }),
    screenTread: new THREE.MeshBasicMaterial({ map: makeConsoleTex('TREADMILL', '#f59e0b') }),
    screenBike: new THREE.MeshBasicMaterial({ map: makeConsoleTex('CYCLE PRO', '#22c55e') }),
    screenEllip: new THREE.MeshBasicMaterial({ map: makeConsoleTex('ELLIPTICAL', '#38bdf8') }),
  };
}

export type GymMatLib = ReturnType<typeof buildGymMaterials>;

function addBox(g: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, rx = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (rx) m.rotation.x = rx;
  if (rz) m.rotation.z = rz;
  g.add(m);
  return m;
}

function addCyl(g: THREE.Group, rt: number, rb: number, len: number, x: number, y: number, z: number, mat: THREE.Material, rx = 0, rz = 0, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, len, seg), mat);
  m.position.set(x, y, z);
  if (rx) m.rotation.x = rx;
  if (rz) m.rotation.z = rz;
  g.add(m);
  return m;
}

function addWeightPlate(g: THREE.Group, x: number, y: number, z: number, radius: number, thick: number, mat: THREE.Material, axis: 'x' | 'z' = 'x') {
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thick, 14), mat);
  outer.position.set(x, y, z);
  if (axis === 'x') outer.rotation.z = Math.PI / 2;
  else outer.rotation.x = Math.PI / 2;
  g.add(outer);
}

/**
 * Builds realistic multi-part composite PBR 3D gym equipment (never single placeholder cubes!).
 * Every asset pivots cleanly at bottom-center (y = 0).
 */
export function buildGymMachine3D(kind: GymEquipmentKind, m: GymMatLib): THREE.Group {
  const g = new THREE.Group();

  switch (kind) {
    case 'treadmill': {
      // Base rubber deck & side rails
      addBox(g, 0.96, 0.14, 2.08, 0, 0.07, 0, m.frameDark);
      addBox(g, 0.68, 0.04, 1.72, 0, 0.16, 0.08, m.belt);
      addBox(g, 0.1, 0.05, 1.85, -0.4, 0.16, 0.06, m.frameSilver);
      addBox(g, 0.1, 0.05, 1.85, 0.4, 0.16, 0.06, m.frameSilver);
      // Motor hood
      addBox(g, 0.92, 0.24, 0.42, 0, 0.24, -0.86, m.rubber);
      addBox(g, 0.86, 0.04, 0.18, 0, 0.37, -0.82, m.accentAmber);
      // Angled twin uprights & safety handrails
      addBox(g, 0.09, 1.28, 0.11, -0.41, 0.72, -0.78, m.frameDark, 0.18);
      addBox(g, 0.09, 1.28, 0.11, 0.41, 0.72, -0.78, m.frameDark, 0.18);
      addCyl(g, 0.035, 0.035, 0.65, -0.41, 0.98, -0.35, m.rubber, Math.PI / 2);
      addCyl(g, 0.035, 0.035, 0.65, 0.41, 0.98, -0.35, m.rubber, Math.PI / 2);
      // Console & LCD screen
      addBox(g, 0.86, 0.14, 0.38, 0, 1.32, -0.66, m.frameDark, -0.52);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.24), m.screenTread);
      scr.position.set(0, 1.4, -0.61);
      scr.rotation.x = -0.52;
      g.add(scr);
      break;
    }

    case 'exercise_bike': {
      // Base stabilizers
      addBox(g, 0.56, 0.08, 0.12, 0, 0.04, -0.5, m.frameDark);
      addBox(g, 0.56, 0.08, 0.12, 0, 0.04, 0.5, m.frameDark);
      addBox(g, 0.14, 0.12, 1.05, 0, 0.08, 0, m.frameSilver);
      // Flywheel & shroud
      addCyl(g, 0.26, 0.26, 0.08, 0, 0.42, -0.32, m.chrome, 0, Math.PI / 2, 16);
      addCyl(g, 0.11, 0.11, 0.12, 0, 0.42, -0.32, m.accentGreen, 0, Math.PI / 2, 12);
      // Crank & pedals
      addBox(g, 0.28, 0.05, 0.05, 0, 0.34, 0.08, m.frameDark);
      addBox(g, 0.11, 0.04, 0.18, -0.17, 0.24, 0.14, m.rubber);
      addBox(g, 0.11, 0.04, 0.18, 0.17, 0.44, 0.02, m.rubber);
      // Seat post & ergonomic saddle
      addBox(g, 0.07, 0.72, 0.09, 0, 0.52, 0.28, m.chrome, 0.16);
      addBox(g, 0.24, 0.09, 0.32, 0, 0.88, 0.34, m.leatherBlack);
      // Handlebar stem & screen
      addBox(g, 0.07, 0.88, 0.09, 0, 0.62, -0.36, m.frameDark, -0.15);
      addCyl(g, 0.028, 0.028, 0.52, 0, 1.04, -0.32, m.rubber, 0, Math.PI / 2);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), m.screenBike);
      scr.position.set(0, 1.12, -0.38);
      scr.rotation.x = -0.38;
      g.add(scr);
      break;
    }

    case 'elliptical': {
      addBox(g, 0.68, 0.09, 1.85, 0, 0.045, 0, m.frameDark);
      addCyl(g, 0.24, 0.24, 0.12, 0, 0.36, -0.58, m.frameSilver, 0, Math.PI / 2, 16);
      addCyl(g, 0.08, 0.08, 0.14, 0, 0.36, -0.58, m.accentAmber, 0, Math.PI / 2);
      // Foot rails & dual pedal platforms
      addBox(g, 0.18, 0.06, 0.44, -0.22, 0.26, 0.32, m.rubber, 0.1);
      addBox(g, 0.18, 0.06, 0.44, 0.22, 0.34, 0.12, m.rubber, -0.1);
      addCyl(g, 0.025, 0.025, 1.1, -0.22, 0.28, -0.08, m.chrome, Math.PI / 2);
      addCyl(g, 0.025, 0.025, 1.1, 0.22, 0.32, -0.18, m.chrome, Math.PI / 2);
      // Moving arm handles + center mast + LCD
      addBox(g, 0.055, 1.38, 0.065, -0.3, 0.92, -0.32, m.frameSilver, 0.16);
      addBox(g, 0.055, 1.38, 0.065, 0.3, 0.92, -0.24, m.frameSilver, -0.16);
      addBox(g, 0.09, 1.25, 0.11, 0, 0.72, -0.66, m.frameDark, -0.12);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.22), m.screenEllip);
      scr.position.set(0, 1.34, -0.58);
      scr.rotation.x = -0.38;
      g.add(scr);
      break;
    }

    case 'bench_press': {
      // Floor base & welded bench legs
      addBox(g, 0.9, 0.06, 1.65, 0, 0.03, 0, m.frameDark);
      addBox(g, 0.08, 0.44, 0.08, 0, 0.24, -0.55, m.frameDark);
      addBox(g, 0.08, 0.44, 0.08, 0, 0.24, 0.52, m.frameDark);
      // Padded red leather bench + head section
      addBox(g, 0.36, 0.09, 1.22, 0, 0.48, 0.1, m.leatherRed);
      addBox(g, 0.32, 0.09, 0.38, 0, 0.48, -0.52, m.leatherRed);
      // Tall barbell uprights + J-hooks
      addBox(g, 0.09, 1.26, 0.09, -0.58, 0.65, -0.55, m.frameSilver);
      addBox(g, 0.09, 1.26, 0.09, 0.58, 0.65, -0.55, m.frameSilver);
      addBox(g, 0.09, 0.08, 0.2, -0.58, 1.04, -0.48, m.accentAmber);
      addBox(g, 0.09, 0.08, 0.2, 0.58, 1.04, -0.48, m.accentAmber);
      // Chrome Olympic barbell + color-coded plates
      addCyl(g, 0.025, 0.025, 2.08, 0, 1.08, -0.5, m.chrome, 0, Math.PI / 2, 10);
      addWeightPlate(g, -0.78, 1.08, -0.5, 0.24, 0.06, m.plateRed);
      addWeightPlate(g, -0.86, 1.08, -0.5, 0.2, 0.05, m.plateBlue);
      addWeightPlate(g, 0.78, 1.08, -0.5, 0.24, 0.06, m.plateRed);
      addWeightPlate(g, 0.86, 1.08, -0.5, 0.2, 0.05, m.plateBlue);
      break;
    }

    case 'dumbbells': {
      // Heavy A-frame tiered steel rack
      addBox(g, 2.3, 0.08, 0.56, 0, 0.04, 0, m.frameDark);
      addBox(g, 0.1, 0.86, 0.5, -1.06, 0.46, 0, m.frameDark);
      addBox(g, 0.1, 0.86, 0.5, 1.06, 0.46, 0, m.frameDark);
      addBox(g, 2.24, 0.07, 0.36, 0, 0.48, 0.08, m.frameSilver, 0.22);
      addBox(g, 2.24, 0.07, 0.34, 0, 0.82, -0.06, m.frameSilver, 0.22);
      // 6 pairs of hex dumbbells
      for (let i = 0; i < 6; i++) {
        const dx = -0.82 + i * 0.33;
        const r = 0.055 + i * 0.008;
        // Lower heavy row
        addCyl(g, 0.018, 0.018, 0.28, dx, 0.57, 0.1, m.chrome, Math.PI / 2, 0, 8);
        addWeightPlate(g, dx, 0.57, -0.02, r + 0.015, 0.07, m.rubber, 'z');
        addWeightPlate(g, dx, 0.57, 0.22, r + 0.015, 0.07, m.rubber, 'z');
        // Upper lighter row
        addCyl(g, 0.016, 0.016, 0.24, dx, 0.91, -0.06, m.chrome, Math.PI / 2, 0, 8);
        addWeightPlate(g, dx, 0.91, -0.16, r - 0.008, 0.06, i >= 3 ? m.accentAmber : m.rubber, 'z');
        addWeightPlate(g, dx, 0.91, 0.04, r - 0.008, 0.06, i >= 3 ? m.accentAmber : m.rubber, 'z');
      }
      break;
    }

    case 'barbell': {
      // Deadlift platform rubber + wood center + Olympic bar + bumper plates
      addBox(g, 2.4, 0.05, 1.3, 0, 0.025, 0, m.rubber);
      addBox(g, 1.0, 0.06, 1.24, 0, 0.03, 0, new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 }));
      addCyl(g, 0.025, 0.025, 2.15, 0, 0.29, 0, m.chrome, 0, Math.PI / 2, 10);
      addWeightPlate(g, -0.82, 0.29, 0, 0.26, 0.075, m.plateBlue);
      addWeightPlate(g, -0.92, 0.29, 0, 0.26, 0.065, m.plateYellow);
      addWeightPlate(g, 0.82, 0.29, 0, 0.26, 0.075, m.plateBlue);
      addWeightPlate(g, 0.92, 0.29, 0, 0.26, 0.065, m.plateYellow);
      break;
    }

    case 'squat_rack': {
      // 4-post power cage with safety bars, pull-up crossbar & loaded bar
      addBox(g, 1.48, 0.07, 1.45, 0, 0.035, 0, m.rubber);
      for (const px of [-0.66, 0.66]) {
        for (const pz of [-0.58, 0.58]) {
          addBox(g, 0.09, 2.25, 0.09, px, 1.14, pz, m.frameDark);
        }
        // Lower side brace & mid safety pin
        addBox(g, 0.07, 0.07, 1.2, px, 0.09, 0, m.frameDark);
        addBox(g, 0.07, 0.07, 1.2, px, 0.84, 0, m.accentAmber);
        addBox(g, 0.07, 0.07, 1.2, px, 2.24, 0, m.frameDark);
      }
      addCyl(g, 0.028, 0.028, 1.38, 0, 2.24, 0.58, m.chrome, 0, Math.PI / 2, 10);
      addBox(g, 1.38, 0.08, 0.08, 0, 2.24, -0.58, m.frameDark);
      // Barbell resting inside cage
      addCyl(g, 0.025, 0.025, 2.1, 0, 1.38, -0.46, m.chrome, 0, Math.PI / 2, 10);
      addWeightPlate(g, -0.8, 1.38, -0.46, 0.25, 0.06, m.plateRed);
      addWeightPlate(g, -0.88, 1.38, -0.46, 0.22, 0.055, m.plateBlue);
      addWeightPlate(g, 0.8, 1.38, -0.46, 0.25, 0.06, m.plateRed);
      addWeightPlate(g, 0.88, 1.38, -0.46, 0.22, 0.055, m.plateBlue);
      break;
    }

    case 'cable_machine': {
      // Twin selectorized weight towers connected by overhead beam
      for (const tx of [-1.25, 1.25]) {
        addBox(g, 0.58, 0.08, 0.64, tx, 0.04, 0, m.frameDark);
        addBox(g, 0.1, 2.25, 0.1, tx, 1.14, -0.22, m.frameSilver);
        addBox(g, 0.1, 2.25, 0.1, tx, 1.14, 0.22, m.frameSilver);
        // Stacked weight bricks
        for (let b = 0; b < 9; b++) {
          addBox(g, 0.38, 0.09, 0.22, tx, 0.22 + b * 0.12, -0.1, m.rubber);
        }
        // Pulley head & dangling handle
        addCyl(g, 0.08, 0.08, 0.06, tx > 0 ? tx - 0.16 : tx + 0.16, 1.85, 0.24, m.accentAmber, 0, Math.PI / 2, 10);
        addCyl(g, 0.008, 0.008, 0.62, tx > 0 ? tx - 0.22 : tx + 0.22, 1.54, 0.24, m.cableMat, 0, 0, 6);
        addBox(g, 0.12, 0.04, 0.12, tx > 0 ? tx - 0.22 : tx + 0.22, 1.22, 0.24, m.rubber);
      }
      addBox(g, 2.58, 0.12, 0.22, 0, 2.26, 0, m.frameDark);
      break;
    }

    case 'lat_pulldown': {
      addBox(g, 0.72, 0.08, 1.55, 0, 0.04, 0, m.frameDark);
      addBox(g, 0.44, 1.98, 0.42, 0, 1.02, -0.52, m.frameSilver);
      for (let b = 0; b < 10; b++) {
        addBox(g, 0.34, 0.09, 0.24, 0, 0.24 + b * 0.12, -0.52, m.rubber);
      }
      // Top boom & wide lat bar
      addBox(g, 0.11, 0.11, 1.0, 0, 2.04, -0.12, m.frameDark);
      addCyl(g, 0.008, 0.008, 0.35, 0, 1.84, 0.34, m.cableMat, 0, 0, 6);
      addCyl(g, 0.022, 0.022, 1.18, 0, 1.66, 0.34, m.chrome, 0, Math.PI / 2, 10);
      // Seat & thigh pads
      addBox(g, 0.1, 0.48, 0.1, 0, 0.26, 0.35, m.frameDark);
      addBox(g, 0.42, 0.09, 0.42, 0, 0.5, 0.35, m.leatherRed);
      addCyl(g, 0.08, 0.08, 0.48, 0, 0.72, 0.12, m.rubber, 0, Math.PI / 2, 10);
      break;
    }

    case 'leg_press': {
      addBox(g, 1.18, 0.08, 2.05, 0, 0.04, 0, m.frameDark);
      // Angled rails + heavy footplate sled + weight horns
      addBox(g, 0.09, 0.09, 1.8, -0.38, 0.78, -0.15, m.chrome, 0.62);
      addBox(g, 0.09, 0.09, 1.8, 0.38, 0.78, -0.15, m.chrome, 0.62);
      addBox(g, 0.96, 0.72, 0.08, 0, 1.02, -0.42, m.rubber, 0.62);
      addWeightPlate(g, -0.56, 1.18, -0.56, 0.24, 0.07, m.plateRed);
      addWeightPlate(g, 0.56, 1.18, -0.56, 0.24, 0.07, m.plateRed);
      // Reclined padded seat & backrest
      addBox(g, 0.56, 0.11, 0.48, 0, 0.44, 0.56, m.leatherBlack);
      addBox(g, 0.56, 0.74, 0.11, 0, 0.78, 0.85, m.leatherBlack, -0.32);
      break;
    }

    case 'leg_curl':
    case 'chest_press':
    case 'shoulder_press': {
      const padColor = kind === 'leg_curl' ? m.leatherBlack : m.leatherRed;
      addBox(g, 0.96, 0.07, 1.45, 0, 0.035, 0, m.frameDark);
      // Weight stack tower
      addBox(g, 0.46, 1.72, 0.42, 0, 0.88, -0.46, m.frameSilver);
      for (let b = 0; b < 8; b++) {
        addBox(g, 0.36, 0.09, 0.26, 0, 0.24 + b * 0.12, -0.46, m.rubber);
      }
      // Seat & back pad
      addBox(g, 0.44, 0.1, 0.44, 0, 0.5, 0.28, padColor);
      addBox(g, 0.44, 0.68, 0.1, 0, 0.88, 0.02, padColor, -0.14);
      // Action arms / roller pads depending on machine type
      if (kind === 'leg_curl') {
        addCyl(g, 0.075, 0.075, 0.62, 0, 0.32, 0.58, m.rubber, 0, Math.PI / 2, 10);
        addBox(g, 0.06, 0.34, 0.06, 0.28, 0.48, 0.46, m.chrome, 0.35);
      } else if (kind === 'chest_press') {
        addBox(g, 0.06, 0.65, 0.06, -0.34, 1.0, 0.18, m.accentAmber);
        addBox(g, 0.06, 0.65, 0.06, 0.34, 1.0, 0.18, m.accentAmber);
        addCyl(g, 0.03, 0.03, 0.28, -0.34, 0.96, 0.32, m.rubber, Math.PI / 2);
        addCyl(g, 0.03, 0.03, 0.28, 0.34, 0.96, 0.32, m.rubber, Math.PI / 2);
      } else {
        addBox(g, 0.06, 0.55, 0.06, -0.32, 1.48, 0.12, m.accentGreen);
        addBox(g, 0.06, 0.55, 0.06, 0.32, 1.48, 0.12, m.accentGreen);
        addCyl(g, 0.03, 0.03, 0.32, -0.44, 1.44, 0.22, m.rubber, 0, Math.PI / 2);
        addCyl(g, 0.03, 0.03, 0.32, 0.44, 1.44, 0.22, m.rubber, 0, Math.PI / 2);
      }
      break;
    }

    case 'pullup_bar': {
      addBox(g, 1.15, 0.07, 1.05, 0, 0.035, 0, m.frameDark);
      addBox(g, 0.08, 2.22, 0.08, -0.48, 1.14, -0.25, m.frameDark);
      addBox(g, 0.08, 2.22, 0.08, 0.48, 1.14, -0.25, m.frameDark);
      addCyl(g, 0.028, 0.028, 1.32, 0, 2.18, 0.08, m.chrome, 0, Math.PI / 2, 10);
      // Dip station arms + back cushion
      addBox(g, 0.06, 0.06, 0.58, -0.36, 1.28, 0.12, m.rubber);
      addBox(g, 0.06, 0.06, 0.58, 0.36, 1.28, 0.12, m.rubber);
      addBox(g, 0.4, 0.46, 0.09, 0, 1.34, -0.18, m.leatherBlack);
      break;
    }

    case 'yoga_mat': {
      addBox(g, 0.72, 0.03, 1.75, -0.5, 0.015, 0, m.matBlue);
      addBox(g, 0.72, 0.03, 1.75, 0.5, 0.015, 0, m.matPurple);
      // Rolled spare mat & kettlebell
      addCyl(g, 0.09, 0.09, 0.7, -0.5, 0.09, -0.78, m.accentGreen, 0, Math.PI / 2, 12);
      const kb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), m.rubber);
      kb.position.set(0.5, 0.11, -0.72);
      g.add(kb);
      const kh = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 12, Math.PI), m.frameSilver);
      kh.position.set(0.5, 0.19, -0.72);
      g.add(kh);
      break;
    }
  }

  return g;
}

/** Builds bank of gym lockers + full-height mirrors + water dispenser */
export function buildGymFixtures(group: THREE.Group, roomW: number, roomD: number, m: GymMatLib): void {
  // Full-wall mirror panels along West wall
  for (const mz of [-4.2, -1.2, 1.8]) {
    addBox(group, 0.06, 2.3, 2.6, -roomW / 2 + 0.22, 1.65, mz, m.mirrorMat);
    addBox(group, 0.08, 0.08, 2.7, -roomW / 2 + 0.21, 0.5, mz, m.frameSilver);
    addBox(group, 0.08, 0.08, 2.7, -roomW / 2 + 0.21, 2.82, mz, m.frameSilver);
  }
  // Steel lockers bank on East front corner
  for (let i = 0; i < 4; i++) {
    addBox(group, 0.56, 1.95, 0.62, roomW / 2 - 0.55, 0.98, 2.8 + i * 0.68, m.frameDark);
    addBox(group, 0.04, 1.82, 0.52, roomW / 2 - 0.84, 0.98, 2.8 + i * 0.68, i % 2 === 0 ? m.frameSilver : m.accentAmber);
  }
  // Chilled water dispenser near reception
  addBox(group, 0.42, 1.05, 0.42, -roomW / 2 + 3.8, 0.52, roomD / 2 - 2.6, new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
  addCyl(group, 0.16, 0.16, 0.46, -roomW / 2 + 3.8, 1.28, roomD / 2 - 2.6, m.waterBlue, 0, 0, 12);
}

/** Floor layout for a full realistic MEFAK gym interior */
export const GYM_FLOOR_LAYOUT: GymMachinePlacement[] = [
  // Cardio line (West-North)
  { kind: 'treadmill', x: -6.4, z: -5.4, yaw: 0, halfW: 0.55, halfD: 1.05 },
  { kind: 'treadmill', x: -4.4, z: -5.4, yaw: 0, halfW: 0.55, halfD: 1.05 },
  { kind: 'exercise_bike', x: -2.4, z: -5.4, yaw: 0, halfW: 0.45, halfD: 0.6 },
  { kind: 'elliptical', x: -0.6, z: -5.4, yaw: 0, halfW: 0.45, halfD: 0.95, occupied: true },
  // Strength & racks (North-East & Center-East)
  { kind: 'squat_rack', x: 2.2, z: -5.2, yaw: 0, halfW: 1.05, halfD: 0.8 },
  { kind: 'cable_machine', x: 6.2, z: -4.8, yaw: 0, halfW: 1.45, halfD: 0.5, occupied: true },
  { kind: 'bench_press', x: 5.8, z: -1.4, yaw: -Math.PI / 2, halfW: 1.05, halfD: 0.65 },
  { kind: 'dumbbells', x: -6.8, z: -1.2, yaw: Math.PI / 2, halfW: 0.45, halfD: 1.2 },
  { kind: 'barbell', x: 1.8, z: -1.4, yaw: 0, halfW: 1.2, halfD: 0.65 },
  { kind: 'lat_pulldown', x: 6.0, z: 1.4, yaw: -Math.PI / 2, halfW: 0.85, halfD: 0.5 },
  { kind: 'leg_press', x: 2.4, z: 1.6, yaw: 0, halfW: 0.7, halfD: 1.1 },
  { kind: 'leg_curl', x: -0.6, z: 1.6, yaw: 0, halfW: 0.55, halfD: 0.75 },
  { kind: 'chest_press', x: -2.9, z: 1.6, yaw: 0, halfW: 0.55, halfD: 0.75 },
  { kind: 'shoulder_press', x: -4.9, z: 1.6, yaw: 0, halfW: 0.55, halfD: 0.75 },
  { kind: 'pullup_bar', x: -6.7, z: 2.4, yaw: Math.PI / 2, halfW: 0.6, halfD: 0.65 },
  { kind: 'yoga_mat', x: 2.4, z: 4.5, yaw: 0, halfW: 1.0, halfD: 0.9 },
];
