import * as THREE from 'three';
import { BusinessCatalogDef, InteriorType } from '../types';
import { createHumanModel, ArticulatedHumanRig } from './assets/humanModel';
import { buildGymFixtures, buildGymMachine3D, buildGymMaterials, GYM_FLOOR_LAYOUT } from './gymEquipment3D';
import { ProceduralTextures } from './textures';
import { ColliderBox, InteractiveSpot } from './worldBuilder';

export const INTERIOR_ORIGIN_X = 1200;
export const INTERIOR_ORIGIN_Z = 0;

export interface ActiveInteriorHandle {
  group: THREE.Group;
  colliders: ColliderBox[];
  interactives: InteractiveSpot[];
  staffRigs: { rig: ArticulatedHumanRig; phase: number }[];
  spawnPos: { x: number; z: number; yaw: number };
  dispose: () => void;
}

function makeBannerTex(title: string, subtitle: string, bg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.slice(0, 26), 256, 48);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(subtitle.slice(0, 34), 256, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCheckerFloorTex(c1: string, c2: string, reps = 8): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = c2;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(reps, reps);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a complete walk-in 3D interior room matched to the business's real function!
 * Upgraded with detailed composite PBR furniture, stocked supermarket aisles & fridges,
 * café/restaurant espresso bars & tableware, clothing racks, barber chairs, pegboard workshops,
 * and a full 15-machine realistic Gym with animated NPC exercisers.
 */
export function buildWalkInInterior(
  biz: BusinessCatalogDef,
  textures: ProceduralTextures,
  staffNpcId?: string
): ActiveInteriorHandle {
  const group = new THREE.Group();
  group.position.set(INTERIOR_ORIGIN_X, 0, INTERIOR_ORIGIN_Z);

  const colliders: ColliderBox[] = [];
  const interactives: InteractiveSpot[] = [];
  const staffRigs: { rig: ArticulatedHumanRig; phase: number }[] = [];

  const type: InteriorType = biz.interiorType ?? 'shop';
  const roomW = type === 'supermarket' || type === 'gym' || type === 'hospital' ? 18 : 14;
  const roomD = type === 'supermarket' || type === 'gym' ? 16 : 12;
  const roomH = type === 'gym' ? 5.0 : 4.6;

  // Floor textures & theme palettes matched to business function
  const floorTex =
    type === 'gym'
      ? makeCheckerFloorTex('#18202c', '#1f2937', 9)
      : type === 'supermarket'
      ? makeCheckerFloorTex('#f1f5f9', '#e2e8f0', 10)
      : type === 'restaurant'
      ? makeCheckerFloorTex('#f3e8d2', '#d6c3a5', 8)
      : type === 'bank' || type === 'hospital' || type === 'pharmacy'
      ? makeCheckerFloorTex('#f8fafc', '#e2e8f0', 8)
      : undefined;

  const floorMat = new THREE.MeshStandardMaterial({
    color: floorTex ? 0xffffff : type === 'workshop' ? 0x475569 : type === 'police' ? 0xcbd5e1 : 0xd6cfc2,
    map: floorTex,
    roughness: type === 'bank' || type === 'hospital' || type === 'supermarket' ? 0.28 : 0.72,
    metalness: type === 'gym' ? 0.12 : 0.04,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ color: type === 'gym' ? 0x0f172a : 0xf8fafc, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  group.add(ceiling);

  const wallHex =
    type === 'bank'
      ? 0xf8fafc
      : type === 'police'
      ? 0xdbeafe
      : type === 'hospital'
      ? 0xecfeff
      : type === 'gym'
      ? 0x1e293b
      : type === 'restaurant'
      ? 0xfef3c7
      : type === 'workshop'
      ? 0x475569
      : 0xf1f5f9;

  const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.8 });
  const addWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    group.add(m);
  };
  addWall(roomW, roomH, 0.35, 0, roomH / 2, -roomD / 2);
  addWall(roomW, roomH, 0.35, 0, roomH / 2, roomD / 2);
  addWall(0.35, roomH, roomD, -roomW / 2, roomH / 2, 0);
  addWall(0.35, roomH, roomD, roomW / 2, roomH / 2, 0);

  // Decorative baseboard & ceiling LED strip lighting
  const trimMat = new THREE.MeshStandardMaterial({
    color: type === 'gym' ? 0xf59e0b : type === 'bank' ? 0x0f172a : 0x334155,
    metalness: 0.5,
    roughness: 0.4,
  });
  const baseN = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.16, 0.4), trimMat);
  baseN.position.set(0, 0.08, -roomD / 2 + 0.02);
  group.add(baseN);

  const ledMat = new THREE.MeshBasicMaterial({ color: type === 'restaurant' ? 0xfde68a : 0xf8fafc });
  for (const lx of [-roomW * 0.25, roomW * 0.25]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, roomD * 0.65), ledMat);
    strip.position.set(lx, roomH - 0.08, 0);
    group.add(strip);
  }

  // World-space bounding walls for physical collision
  const ox = INTERIOR_ORIGIN_X;
  const oz = INTERIOR_ORIGIN_Z;
  colliders.push(
    { minX: ox - roomW / 2 - 0.5, maxX: ox + roomW / 2 + 0.5, minZ: oz - roomD / 2 - 0.5, maxZ: oz - roomD / 2 + 0.45 },
    { minX: ox - roomW / 2 - 0.5, maxX: ox + roomW / 2 + 0.5, minZ: oz + roomD / 2 - 0.45, maxZ: oz + roomD / 2 + 0.5 },
    { minX: ox - roomW / 2 - 0.5, maxX: ox - roomW / 2 + 0.45, minZ: oz - roomD / 2, maxZ: oz + roomD / 2 },
    { minX: ox + roomW / 2 - 0.45, maxX: ox + roomW / 2 + 0.5, minZ: oz - roomD / 2, maxZ: oz + roomD / 2 }
  );

  // Balanced interior lighting (zero castShadow for smooth Android FPS)
  const roomLight1 = new THREE.PointLight(type === 'restaurant' ? 0xffe4b5 : 0xf8fafc, 2.5, 28);
  roomLight1.position.set(-roomW * 0.22, roomH - 0.45, -roomD * 0.15);
  const roomLight2 = new THREE.PointLight(type === 'gym' ? 0xbae6fd : 0xffffff, 2.3, 28);
  roomLight2.position.set(roomW * 0.22, roomH - 0.45, roomD * 0.15);
  group.add(roomLight1, roomLight2);

  // Wall signage banner
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.min(roomW - 3, 9), 1.9),
    new THREE.MeshBasicMaterial({ map: makeBannerTex(biz.nameAr, biz.nameEn, biz.signColor) })
  );
  banner.position.set(0, roomH - 1.35, -roomD / 2 + 0.22);
  group.add(banner);

  // Exit Door back to the street
  const exitDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.6, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.4 })
  );
  exitDoor.position.set(0, 1.3, roomD / 2 - 0.22);
  const doorHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.38, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 })
  );
  doorHandle.position.set(0.72, 1.25, roomD / 2 - 0.34);
  group.add(exitDoor, doorHandle);

  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 0.54),
    new THREE.MeshBasicMaterial({ map: makeBannerTex('خروج للشارع', 'EXIT TO STREET', '#15803d') })
  );
  exitSign.position.set(0, 2.95, roomD / 2 - 0.24);
  exitSign.rotation.y = Math.PI;
  group.add(exitSign);

  interactives.push({
    pos: new THREE.Vector3(ox, 0, oz + roomD / 2 - 1.3),
    radius: 3.1,
    prompt: {
      id: `exit_int_${biz.id}`,
      labelAr: 'اخرج للشارع',
      labelEn: 'Exit to Street',
      actionType: 'exit_interior',
      icon: 'door',
      distance: 0,
      businessId: biz.id,
    },
  });

  // Helper to add furnished box + optional collider
  const addProp = (w: number, h: number, d: number, x: number, y: number, z: number, color: number, solid = true, metal = 0.1, rough = 0.65) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough })
    );
    m.position.set(x, y, z);
    group.add(m);
    if (solid) {
      colliders.push({
        minX: ox + x - w / 2 - 0.12,
        maxX: ox + x + w / 2 + 0.12,
        minZ: oz + z - d / 2 - 0.12,
        maxZ: oz + z + d / 2 + 0.12,
      });
    }
    return m;
  };

  const glassPaneMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.55,
  });

  const addCollider = (x: number, z: number, hw: number, hd: number) => {
    colliders.push({ minX: ox + x - hw, maxX: ox + x + hw, minZ: oz + z - hd, maxZ: oz + z + hd });
  };

  // =========================================================================
  // 1. REALISTIC GYM INTERIOR (15 composite PBR equipment pieces + NPCs!)
  // =========================================================================
  if (type === 'gym') {
    const gymMats = buildGymMaterials();
    buildGymFixtures(group, roomW, roomD, gymMats);

    // Reception desk & sign near entrance
    addProp(3.8, 1.0, 0.85, -4.4, 0.5, 5.2, 0x0f172a, true, 0.35, 0.32);
    addProp(3.84, 0.08, 0.9, -4.4, 1.02, 5.2, 0xf59e0b, false, 0.4, 0.3);
    addProp(0.6, 0.42, 0.08, -4.4, 1.28, 5.15, 0x38bdf8, false, 0.2, 0.25);

    interactives.push({
      pos: new THREE.Vector3(ox - 4.4, 0, oz + 3.9),
      radius: 3.4,
      prompt: {
        id: `gym_rec_${biz.id}`,
        labelAr: 'الاستقبال واشتراكات الجيم',
        labelEn: 'Gym Reception & Memberships',
        actionType: 'gym_workout',
        icon: 'wrench',
        distance: 0,
        businessId: biz.id,
      },
    });

    // Place all 16 realistic gym stations
    for (let i = 0; i < GYM_FLOOR_LAYOUT.length; i++) {
      const slot = GYM_FLOOR_LAYOUT[i];
      const machine = buildGymMachine3D(slot.kind, gymMats);
      machine.position.set(slot.x, 0, slot.z);
      machine.rotation.y = slot.yaw;
      group.add(machine);
      addCollider(slot.x, slot.z, slot.halfW, slot.halfD);

      if (slot.occupied) {
        // Spawn an animated NPC actively working out on this occupied machine!
        const npcGym = createHumanModel(textures, {
          outfit: 'casual',
          topColor: i % 2 === 0 ? 0xef4444 : 0x0ea5e9,
          accentColor: 0xf8fafc,
          bottomColor: 0x0f172a,
          headwear: 'hair',
          faceVariant: i % 2 === 0 ? 'A' : 'B',
        });
        npcGym.group.position.set(slot.x, 0.14, slot.z + (slot.kind === 'cable_machine' ? 0.55 : 0.25));
        npcGym.group.rotation.y = slot.yaw + Math.PI;
        group.add(npcGym.group);
        staffRigs.push({ rig: npcGym, phase: i * 1.3 });
      }

      interactives.push({
        pos: new THREE.Vector3(ox + slot.x, 0, oz + slot.z + slot.halfD + 0.8),
        radius: 2.3,
        prompt: {
          id: `gym_eq_${biz.id}_${slot.kind}_${i}`,
          labelAr: slot.occupied ? 'الجهاز مشغول بمتدرب (اختر آخر)' : `استخدم: ${slot.kind.replace('_', ' ')}`,
          labelEn: slot.occupied ? 'Occupied by NPC (Open Gym)' : `Use ${slot.kind.replace('_', ' ')}`,
          actionType: 'gym_workout',
          icon: 'wrench',
          distance: 0,
          businessId: biz.id,
          equipmentId: slot.kind,
        },
      });
    }
  } else if (type === 'bank') {
    addProp(8.2, 1.05, 1.1, 0, 0.52, -roomD / 2 + 3.0, 0x0f172a, true, 0.35, 0.3);
    addProp(8.24, 0.08, 1.14, 0, 1.06, -roomD / 2 + 3.0, 0xfacc15, false, 0.8, 0.2);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.0, 0.08), glassPaneMat);
    glass.position.set(0, 1.55, -roomD / 2 + 2.6);
    group.add(glass);
    // ATM machine + monitor
    addProp(1.0, 1.9, 0.75, -roomW / 2 + 1.4, 0.95, 0.5, 0x1e293b, true, 0.55, 0.3);
    addProp(0.68, 0.5, 0.06, -roomW / 2 + 1.4, 1.35, 0.9, 0x38bdf8, false, 0.1, 0.2);
    for (let i = -2; i <= 2; i += 2) {
      addProp(1.1, 0.45, 0.7, i * 1.4 + 2, 0.23, 2.2, 0x0369a1);
      addProp(1.1, 0.48, 0.12, i * 1.4 + 2, 0.62, 2.5, 0x0c4a6e, false);
    }
    interactives.push({
      pos: new THREE.Vector3(ox, 0, oz - roomD / 2 + 4.4),
      radius: 3.4,
      prompt: { id: `bank_cnt_${biz.id}`, labelAr: 'خدمة العملاء والحساب البنكي', labelEn: 'Bank Teller & Account', actionType: 'bank_counter', icon: 'store', distance: 0, businessId: biz.id },
    });
    interactives.push({
      pos: new THREE.Vector3(ox - roomW / 2 + 1.4, 0, oz + 1.6),
      radius: 2.8,
      prompt: { id: `bank_atm_${biz.id}`, labelAr: 'استخدم ماكينة الصراف (ATM)', labelEn: 'Use Indoor ATM', actionType: 'atm_use', icon: 'store', distance: 0, atmId: 'atm_mahatta_main' },
    });
  } else if (type === 'police') {
    addProp(6.2, 1.05, 1.1, 0, 0.52, -roomD / 2 + 2.9, 0x1e3a8a, true, 0.25, 0.45);
    addProp(2.0, 0.78, 1.0, -4.4, 0.39, 0.5, 0x334155);
    addProp(0.56, 0.36, 0.06, -4.4, 0.98, 0.25, 0x0f172a, false);
    addProp(2.0, 0.78, 1.0, 4.4, 0.39, 0.5, 0x334155);
    addProp(0.56, 0.36, 0.06, 4.4, 0.98, 0.25, 0x0f172a, false);
    addProp(3.6, 0.5, 0.65, -3.8, 0.25, 3.0, 0x475569);
    interactives.push({
      pos: new THREE.Vector3(ox, 0, oz - roomD / 2 + 4.2),
      radius: 3.4,
      prompt: { id: `pol_desk_${biz.id}`, labelAr: 'مكتب استقبال وبلاغات الشرطة', labelEn: 'Police Reception Desk', actionType: 'police_desk', icon: 'user', distance: 0, businessId: biz.id },
    });
  } else if (type === 'hospital' || type === 'pharmacy') {
    addProp(5.6, 1.0, 1.0, -1.6, 0.5, -roomD / 2 + 2.8, 0x0d9488);
    addProp(5.64, 0.08, 1.04, -1.6, 1.02, -roomD / 2 + 2.8, 0xf8fafc, false);
    if (type === 'hospital') {
      // Exam bed with mattress, pillow & monitor cart
      addProp(2.3, 0.52, 1.05, 5.2, 0.26, -1.2, 0xe2e8f0);
      addProp(2.26, 0.14, 1.0, 5.2, 0.58, -1.2, 0xf8fafc, false);
      addProp(0.55, 0.12, 0.62, 6.0, 0.68, -1.2, 0xbae6fd, false);
      addProp(0.7, 0.95, 0.68, 6.8, 0.48, -1.2, 0x94a3b8);
      addProp(0.45, 0.34, 0.08, 6.8, 1.15, -1.1, 0x0f172a, false);
      for (let i = 0; i < 3; i++) addProp(1.0, 0.48, 0.75, -5.2 + i * 1.35, 0.24, 2.8, 0x0284c7);
    } else {
      // Detailed stocked medicine shelving behind counter
      const medColors = [0xef4444, 0x22c55e, 0x3b82f6, 0xf59e0b, 0xec4899];
      for (let r = -1; r <= 1; r++) {
        addProp(3.0, 2.4, 0.55, r * 3.6, 1.2, -roomD / 2 + 0.55, 0xf8fafc);
        for (let row = 0; row < 4; row++) {
          for (let box = 0; box < 5; box++) {
            addProp(0.42, 0.32, 0.22, r * 3.6 - 1.0 + box * 0.5, 0.48 + row * 0.52, -roomD / 2 + 0.85, medColors[(box + row) % medColors.length], false);
          }
        }
      }
    }
    interactives.push({
      pos: new THREE.Vector3(ox - 1.6, 0, oz - roomD / 2 + 4.1),
      radius: 3.4,
      prompt: { id: `med_care_${biz.id}`, labelAr: type === 'hospital' ? 'الاستقبال والرعاية الطبية' : 'صيدلية وطلب أدوية', labelEn: type === 'hospital' ? 'Medical Care & Reception' : 'Pharmacy Counter', actionType: 'hospital_care', icon: 'store', distance: 0, businessId: biz.id },
    });
  } else if (type === 'supermarket') {
    // Stocked multi-shelf gondola aisles with colorful products!
    const prodColors = [0xef4444, 0xf59e0b, 0x22c55e, 0x3b82f6, 0xa855f7, 0xfacc15];
    for (let ax = -5.2; ax <= 2.2; ax += 3.6) {
      addProp(0.75, 2.05, 6.4, ax, 1.02, -1.6, 0xf1f5f9, true, 0.15, 0.55);
      for (let side of [-0.4, 0.4]) {
        for (let sh = 0; sh < 4; sh++) {
          for (let p = 0; p < 8; p++) {
            addProp(0.14, 0.28, 0.52, ax + side, 0.38 + sh * 0.45, -4.3 + p * 0.78, prodColors[(p + sh + Math.abs(Math.round(ax))) % prodColors.length], false);
          }
        }
      }
    }
    // Glass-front beverage refrigerators along East wall
    for (let f = 0; f < 3; f++) {
      const fz = -4.2 + f * 2.3;
      addProp(0.9, 2.2, 1.9, roomW / 2 - 0.75, 1.1, fz, 0x0f172a, true, 0.5, 0.3);
      const frGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.8, 1.65), glassPaneMat);
      frGlass.position.set(roomW / 2 - 1.22, 1.15, fz);
      group.add(frGlass);
      for (let sh = 0; sh < 3; sh++) {
        addProp(0.28, 0.28, 1.4, roomW / 2 - 1.02, 0.65 + sh * 0.48, fz, sh === 0 ? 0x22c55e : sh === 1 ? 0x0284c7 : 0xf97316, false);
      }
    }
    // Shopping basket stack + Checkout conveyor counter & register
    addProp(0.85, 0.6, 0.65, -4.2, 0.3, 4.8, 0xdc2626);
    addProp(4.8, 0.96, 1.05, 0, 0.48, 4.6, 0x0f172a, true, 0.35, 0.35);
    addProp(2.6, 0.06, 0.55, -0.7, 0.98, 4.6, 0x1e293b, false); // conveyor belt
    addProp(0.5, 0.4, 0.36, 1.4, 1.18, 4.5, 0x334155, false); // POS terminal
    addProp(0.36, 0.24, 0.04, 1.4, 1.28, 4.7, 0x38bdf8, false);
    interactives.push({
      pos: new THREE.Vector3(ox, 0, oz + 3.2),
      radius: 3.6,
      prompt: { id: `sup_cnt_${biz.id}`, labelAr: 'الكاشير وتسوق المنتجات والوظائف', labelEn: 'Checkout, Shop & Jobs', actionType: 'city_shop', icon: 'store', distance: 0, businessId: biz.id },
    });
  } else if (type === 'restaurant') {
    const isCafe = biz.buildingKind === 'cafe';
    // Service counter + espresso machine / food glass display case
    addProp(6.8, 1.02, 1.05, 0, 0.51, -roomD / 2 + 2.6, 0x78350f, true, 0.12, 0.5);
    addProp(6.84, 0.08, 1.1, 0, 1.04, -roomD / 2 + 2.6, 0xd6cfc2, false);
    const displayCase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 0.72), glassPaneMat);
    displayCase.position.set(-1.6, 1.44, -roomD / 2 + 2.6);
    group.add(displayCase);
    addProp(1.9, 0.14, 0.46, -1.6, 1.18, -roomD / 2 + 2.6, 0xf59e0b, false); // pastries / trays
    // Espresso / tea machine
    addProp(0.9, 0.62, 0.58, 1.8, 1.38, -roomD / 2 + 2.5, isCafe ? 0x991b1b : 0x94a3b8, false, 0.7, 0.25);

    // Dining tables with 4 chairs & plate settings!
    const tables: [number, number][] = [[-4.0, 1.0], [0, 1.0], [4.0, 1.0], [-3.2, 3.6], [3.2, 3.6]];
    for (const [tx, tz] of tables) {
      addProp(1.3, 0.08, 1.1, tx, 0.76, tz, 0x92400e, true);
      addProp(0.12, 0.74, 0.12, tx, 0.37, tz, 0x1e293b, false);
      addProp(0.32, 0.04, 0.32, tx - 0.3, 0.82, tz, 0xf8fafc, false); // plates
      addProp(0.32, 0.04, 0.32, tx + 0.3, 0.82, tz, 0xf8fafc, false);
      // Paired chairs
      for (const cz of [-0.72, 0.72]) {
        addProp(0.42, 0.45, 0.42, tx, 0.22, tz + cz, 0x451a03, false);
        addProp(0.42, 0.42, 0.08, tx, 0.65, tz + cz + (cz > 0 ? 0.18 : -0.18), 0x451a03, false);
      }
    }
    interactives.push({
      pos: new THREE.Vector3(ox, 0, oz - roomD / 2 + 4.0),
      radius: 3.6,
      prompt: {
        id: `rst_cnt_${biz.id}`,
        labelAr: isCafe ? 'اطلب مشروب أو اشتغل كباريستا' : 'اطلب أكل أو اشتغل في المطبخ',
        labelEn: isCafe ? 'Order Drinks / Barista Jobs' : 'Order Food / Kitchen Jobs',
        actionType: 'city_shop',
        icon: 'store',
        distance: 0,
        businessId: biz.id,
      },
    });
  } else {
    // Rich tailored interiors for Electronics, Clothing, Barber, Workshop & General Shops!
    const isElec = biz.category === 'electronics';
    const isCloth = biz.category === 'clothing';
    const isBarber = biz.id.includes('barber') || biz.id.includes('salon');
    const isWorkshop = type === 'workshop' || biz.category === 'industrial' || biz.category === 'vehicles';

    // Main counter
    addProp(5.6, 1.0, 1.05, 0, 0.5, -roomD / 2 + 2.7, isWorkshop ? 0x334155 : isElec ? 0x0f172a : 0x475569, true, 0.3, 0.35);

    if (isElec) {
      // Wall TVs + glass phone/laptop showcase counter
      for (let i = -1; i <= 1; i++) {
        addProp(2.2, 1.25, 0.12, i * 3.0, 2.2, -roomD / 2 + 0.35, 0x020617, false);
        addProp(2.0, 1.08, 0.04, i * 3.0, 2.2, -roomD / 2 + 0.43, i === 0 ? 0x38bdf8 : 0x22c55e, false);
      }
      const showcase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.38, 1.05), glassPaneMat);
      showcase.position.set(0, 1.2, -roomD / 2 + 2.7);
      group.add(showcase);
      for (let p = -2; p <= 2; p++) addProp(0.28, 0.04, 0.45, p * 0.9, 1.04, -roomD / 2 + 2.7, 0x94a3b8, false);
    } else if (isCloth) {
      // Clothing racks with hanging colorful garments + fitting room
      const shirtCols = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xa855f7];
      for (const rx of [-4.0, 4.0]) {
        addProp(0.08, 1.75, 2.8, rx, 0.88, 0.2, 0x94a3b8, true, 0.85, 0.2);
        for (let s = 0; s < 5; s++) {
          addProp(0.42, 0.85, 0.16, rx, 1.15, -0.9 + s * 0.45, shirtCols[s % shirtCols.length], false);
        }
      }
      addProp(1.8, 2.3, 1.8, roomW / 2 - 1.2, 1.15, 3.0, 0x334155); // fitting room booth
    } else if (isBarber) {
      // Barber mirrors & swivel chairs
      for (const bx of [-3.0, 0, 3.0]) {
        addProp(1.6, 1.7, 0.08, bx, 1.9, -roomD / 2 + 0.32, 0xbae6fd, false, 0.95, 0.08);
        addProp(0.75, 0.52, 0.72, bx, 0.52, -1.0, 0x991b1b, true);
        addProp(0.72, 0.65, 0.14, bx, 0.96, -1.32, 0x991b1b, false);
      }
    } else if (isWorkshop) {
      // Heavy steel tool pegboard wall, spare parts bins & workbench
      addProp(6.2, 1.8, 0.12, 0, 2.0, -roomD / 2 + 0.28, 0x1e293b, false, 0.7, 0.4);
      for (let t = -2; t <= 2; t++) {
        addProp(0.14, 0.72, 0.08, t * 0.9, 2.0, -roomD / 2 + 0.38, t % 2 === 0 ? 0xf59e0b : 0x94a3b8, false);
      }
      addProp(2.6, 2.1, 0.6, -roomW / 2 + 1.0, 1.05, -1.2, 0x475569, true, 0.6, 0.45);
      addProp(2.6, 2.1, 0.6, roomW / 2 - 1.0, 1.05, -1.2, 0x475569, true, 0.6, 0.45);
    } else {
      addProp(2.4, 2.1, 0.55, -roomW / 2 + 1.1, 1.05, -1.2, 0x64748b);
      addProp(2.4, 2.1, 0.55, roomW / 2 - 1.1, 1.05, -1.2, 0x64748b);
    }

    interactives.push({
      pos: new THREE.Vector3(ox, 0, oz - roomD / 2 + 4.0),
      radius: 3.6,
      prompt: { id: `shp_cnt_${biz.id}`, labelAr: `تفاعل مع ${biz.nameAr}`, labelEn: `Use ${biz.nameEn}`, actionType: 'city_shop', icon: 'store', distance: 0, businessId: biz.id },
    });
  }

  // Spawn an interactive staff employee behind the reception/counter
  const empRig = createHumanModel(textures, {
    outfit: type === 'workshop' ? 'mechanic' : type === 'bank' || type === 'police' || type === 'hospital' || type === 'gym' ? 'casual' : 'galabeya',
    topColor: type === 'police' ? 0x1e3a8a : type === 'hospital' ? 0x0d9488 : type === 'bank' ? 0x0369a1 : type === 'gym' ? 0x16a34a : 0xd97706,
    accentColor: 0xf5a623,
    bottomColor: 0x0f172a,
    headwear: 'hair',
    faceVariant: 'A',
  });
  empRig.group.position.set(type === 'gym' ? -4.4 : 0, 0.04, type === 'gym' ? 6.1 : -roomD / 2 + 1.6);
  if (type === 'gym') empRig.group.rotation.y = Math.PI;
  group.add(empRig.group);
  staffRigs.push({ rig: empRig, phase: 0.4 });

  if (staffNpcId) {
    interactives.push({
      pos: new THREE.Vector3(ox + (type === 'gym' ? -2.2 : 1.9), 0, oz + (type === 'gym' ? 4.2 : -roomD / 2 + 3.8)),
      radius: 3.2,
      prompt: {
        id: `int_npc_${staffNpcId}`,
        labelAr: 'كلم المسؤول عن الشغل والوظائف',
        labelEn: 'Talk to Manager / Apply for Jobs',
        actionType: 'npc_talk',
        icon: 'user',
        distance: 0,
        npcId: staffNpcId,
      },
    });
  }

  return {
    group,
    colliders,
    interactives,
    staffRigs,
    spawnPos: { x: ox, z: oz + roomD / 2 - 2.3, yaw: Math.PI },
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((mat) => mat.dispose());
          else obj.material?.dispose();
        }
      });
      if (floorTex) floorTex.dispose();
    },
  };
}
