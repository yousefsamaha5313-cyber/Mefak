import * as THREE from 'three';
import { BusinessCatalogDef, InteriorType } from '../types';
import { createHumanModel, ArticulatedHumanRig } from './assets/humanModel';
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

/**
 * Builds a complete walk-in 3D interior room matched to the business's real function!
 * Positioned in a clean isolated stage at (1200, 0, 0) so players physically walk inside,
 * explore furniture & equipment, talk to staff, use indoor ATMs/counters, and exit back
 * to the exact street door outside.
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
  const roomH = 4.6;

  // Theme colors by real business function
  const floorHex =
    type === 'bank'
      ? 0xe2e8f0
      : type === 'hospital' || type === 'pharmacy'
      ? 0xf0fdfa
      : type === 'gym'
      ? 0x1e293b
      : type === 'workshop'
      ? 0x475569
      : type === 'police'
      ? 0xcbd5e1
      : 0xd6cfc2;
  const wallHex =
    type === 'bank'
      ? 0xf8fafc
      : type === 'police'
      ? 0xdbeafe
      : type === 'hospital'
      ? 0xecfeff
      : type === 'gym'
      ? 0x334155
      : type === 'restaurant'
      ? 0xfef3c7
      : type === 'workshop'
      ? 0x64748b
      : 0xf1f5f9;

  // Floor, ceiling, and 4 walls
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ color: floorHex, roughness: type === 'bank' || type === 'hospital' ? 0.28 : 0.72 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  group.add(ceiling);

  const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.8 });
  const addWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    group.add(m);
  };
  addWall(roomW, roomH, 0.35, 0, roomH / 2, -roomD / 2); // North back wall
  addWall(roomW, roomH, 0.35, 0, roomH / 2, roomD / 2);  // South front/exit wall
  addWall(0.35, roomH, roomD, -roomW / 2, roomH / 2, 0); // West wall
  addWall(0.35, roomH, roomD, roomW / 2, roomH / 2, 0);  // East wall

  // World-space bounding walls for physical collision
  const ox = INTERIOR_ORIGIN_X;
  const oz = INTERIOR_ORIGIN_Z;
  colliders.push(
    { minX: ox - roomW / 2 - 0.5, maxX: ox + roomW / 2 + 0.5, minZ: oz - roomD / 2 - 0.5, maxZ: oz - roomD / 2 + 0.45 },
    { minX: ox - roomW / 2 - 0.5, maxX: ox + roomW / 2 + 0.5, minZ: oz + roomD / 2 - 0.45, maxZ: oz + roomD / 2 + 0.5 },
    { minX: ox - roomW / 2 - 0.5, maxX: ox - roomW / 2 + 0.45, minZ: oz - roomD / 2, maxZ: oz + roomD / 2 },
    { minX: ox + roomW / 2 - 0.45, maxX: ox + roomW / 2 + 0.5, minZ: oz - roomD / 2, maxZ: oz + roomD / 2 }
  );

  // Warm/bright interior lighting (no castShadow for fast Android FPS)
  const roomLight1 = new THREE.PointLight(type === 'restaurant' ? 0xffe4b5 : 0xf8fafc, 2.2, 26);
  roomLight1.position.set(-roomW * 0.22, roomH - 0.45, -roomD * 0.15);
  const roomLight2 = new THREE.PointLight(0xffffff, 2.0, 26);
  roomLight2.position.set(roomW * 0.22, roomH - 0.45, roomD * 0.15);
  group.add(roomLight1, roomLight2);

  // Glowing wall banner with real building name
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.min(roomW - 3, 9), 1.9),
    new THREE.MeshBasicMaterial({ map: makeBannerTex(biz.nameAr, biz.nameEn, biz.signColor) })
  );
  banner.position.set(0, 3.2, -roomD / 2 + 0.22);
  group.add(banner);

  // Glowing Exit Door back to the street
  const exitDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.6, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  exitDoor.position.set(0, 1.3, roomD / 2 - 0.22);
  group.add(exitDoor);
  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.52),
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

  // Helper to add furnished box + collider
  const addProp = (w: number, h: number, d: number, x: number, y: number, z: number, color: number, solid = true, metal = 0.1, rough = 0.65) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough })
    );
    m.position.set(x, y, z);
    group.add(m);
    if (solid) {
      colliders.push({
        minX: ox + x - w / 2 - 0.15,
        maxX: ox + x + w / 2 + 0.15,
        minZ: oz + z - d / 2 - 0.15,
        maxZ: oz + z + d / 2 + 0.15,
      });
    }
    return m;
  };

  // Purpose-built interior furniture & interactive objects by InteriorType!
  if (type === 'bank') {
    // Teller desk with glass partition
    addProp(8.2, 1.05, 1.1, 0, 0.52, -roomD / 2 + 3.0, 0x0f172a, true, 0.35, 0.3);
    addProp(8.2, 1.0, 0.08, 0, 1.55, -roomD / 2 + 2.6, 0x7dd3fc, false, 0.6, 0.12).material =
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.32, roughness: 0.1 });
    // Indoor interactive ATM machine
    addProp(1.0, 1.9, 0.75, -roomW / 2 + 1.4, 0.95, 0.5, 0x1e293b, true, 0.55, 0.3);
    addProp(0.68, 0.5, 0.06, -roomW / 2 + 1.4, 1.35, 0.9, 0x38bdf8, false, 0.1, 0.2);
    // Customer waiting chairs
    for (let i = -2; i <= 2; i += 2) addProp(1.1, 0.55, 0.75, i * 1.4 + 2, 0.28, 2.2, 0x0369a1);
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
    // Blue-accent reception counter + officer desks + holding bench
    addProp(6.2, 1.05, 1.1, 0, 0.52, -roomD / 2 + 2.9, 0x1e3a8a, true, 0.25, 0.45);
    addProp(2.0, 0.78, 1.0, -4.4, 0.39, 0.5, 0x334155);
    addProp(2.0, 0.78, 1.0, 4.4, 0.39, 0.5, 0x334155);
    addProp(3.6, 0.5, 0.65, -3.8, 0.25, 3.0, 0x475569);
    interactives.push({
      pos: new THREE.Vector3(ox, 0, oz - roomD / 2 + 4.2),
      radius: 3.4,
      prompt: { id: `pol_desk_${biz.id}`, labelAr: 'مكتب استقبال وبلاغات الشرطة', labelEn: 'Police Reception Desk', actionType: 'police_desk', icon: 'user', distance: 0, businessId: biz.id },
    });
  } else if (type === 'hospital' || type === 'pharmacy') {
    // Reception desk + exam bed / medicine shelving
    addProp(5.6, 1.0, 1.0, -1.6, 0.5, -roomD / 2 + 2.8, 0x0d9488);
    if (type === 'hospital') {
      addProp(2.4, 0.62, 1.1, 5.2, 0.31, -1.2, 0xf8fafc); // Examination bed
      addProp(0.7, 0.9, 0.7, 6.7, 0.45, -1.2, 0x94a3b8);  // Medical cart
      for (let i = 0; i < 3; i++) addProp(1.0, 0.48, 0.75, -5.2 + i * 1.35, 0.24, 2.8, 0x0284c7);
    } else {
      for (let r = -1; r <= 1; r++) addProp(2.8, 2.2, 0.55, r * 3.8, 1.1, -roomD / 2 + 0.55, 0xffffff);
    }
    interactives.push({
      pos: new THREE.Vector3(ox - 1.6, 0, oz - roomD / 2 + 4.1),
      radius: 3.4,
      prompt: { id: `med_care_${biz.id}`, labelAr: type === 'hospital' ? 'الاستقبال والرعاية الطبية' : 'صيدلية وطلب أدوية', labelEn: type === 'hospital' ? 'Medical Care & Reception' : 'Pharmacy Counter', actionType: 'hospital_care', icon: 'store', distance: 0, businessId: biz.id },
    });
  } else if (type === 'gym') {
    // Treadmills, weight bench, dumbbell rack & reception
    addProp(4.2, 1.0, 0.9, -4.8, 0.5, 4.0, 0x16a34a); // Reception desk
    for (let i = 0; i < 3; i++) {
      addProp(1.0, 0.35, 2.2, -5.5 + i * 2.2, 0.18, -3.5, 0x0f172a, true, 0.4, 0.5); // Treadmill deck
      addProp(1.0, 1.25, 0.18, -5.5 + i * 2.2, 0.7, -4.5, 0x334155, false, 0.7, 0.3); // Console
    }
    addProp(2.2, 0.55, 0.7, 4.6, 0.28, -2.5, 0xb91c1c); // Weight bench
    addProp(2.8, 0.85, 0.55, 4.6, 0.42, 1.2, 0x334155, true, 0.8, 0.25); // Dumbbell rack
    interactives.push({
      pos: new THREE.Vector3(ox + 4.2, 0, oz - 1.0),
      radius: 3.6,
      prompt: { id: `gym_use_${biz.id}`, labelAr: 'اتمرن وطور طاقتك وصحتك', labelEn: 'Work Out (Gym Equipment)', actionType: 'gym_workout', icon: 'wrench', distance: 0, businessId: biz.id },
    });
  } else if (type === 'supermarket') {
    // Stocked product gondola aisles + checkout register
    for (let ax = -5.0; ax <= 5.0; ax += 3.3) {
      addProp(0.8, 1.9, 6.2, ax, 0.95, -1.6, ax % 2 === 0 ? 0x16a34a : 0xeab308);
    }
    addProp(4.6, 0.95, 1.0, 0, 0.48, 4.5, 0x0f172a);
    interactives.push({
      pos: new THREE.Vector3(ox, 0, oz + 3.2),
      radius: 3.6,
      prompt: { id: `sup_cnt_${biz.id}`, labelAr: 'الكاشير وتسوق المنتجات', labelEn: 'Checkout & Shop Counter', actionType: 'city_shop', icon: 'store', distance: 0, businessId: biz.id },
    });
  } else if (type === 'restaurant') {
    // Dining tables, chairs & order counter
    addProp(6.2, 1.0, 1.0, 0, 0.5, -roomD / 2 + 2.6, 0x92400e);
    for (const [tx, tz] of [[-4.0, 1.2], [0, 1.2], [4.0, 1.2], [-3.2, 3.6], [3.2, 3.6]]) {
      addProp(1.4, 0.78, 1.4, tx, 0.39, tz, 0x78350f);
    }
    interactives.push({
      pos: new THREE.Vector3(ox, 0, oz - roomD / 2 + 4.0),
      radius: 3.6,
      prompt: { id: `rst_cnt_${biz.id}`, labelAr: 'اطلب أكل أو اشتغل في المطبخ', labelEn: 'Order Food / Kitchen Shift', actionType: 'city_shop', icon: 'store', distance: 0, businessId: biz.id },
    });
  } else {
    // Workshop / Civic / General Shop counter + display shelving
    addProp(5.4, 1.0, 1.0, 0, 0.5, -roomD / 2 + 2.7, type === 'workshop' ? 0x334155 : 0x475569);
    addProp(2.4, 2.0, 0.55, -roomW / 2 + 1.1, 1.0, -1.2, 0x64748b);
    addProp(2.4, 2.0, 0.55, roomW / 2 - 1.1, 1.0, -1.2, 0x64748b);
    interactives.push({
      pos: new THREE.Vector3(ox, 0, oz - roomD / 2 + 4.0),
      radius: 3.6,
      prompt: { id: `shp_cnt_${biz.id}`, labelAr: `تفاعل مع ${biz.nameAr}`, labelEn: `Use ${biz.nameEn}`, actionType: 'city_shop', icon: 'store', distance: 0, businessId: biz.id },
    });
  }

  // Spawn an interactive staff employee behind the counter!
  const empRig = createHumanModel(textures, {
    outfit: type === 'workshop' ? 'mechanic' : type === 'bank' || type === 'police' || type === 'hospital' ? 'casual' : 'galabeya',
    topColor: type === 'police' ? 0x1e3a8a : type === 'hospital' ? 0x0d9488 : type === 'bank' ? 0x0369a1 : 0xd97706,
    accentColor: 0xf5a623,
    bottomColor: 0x0f172a,
    headwear: 'hair',
    faceVariant: 'A',
  });
  empRig.group.position.set(0, 0.04, -roomD / 2 + 1.6);
  group.add(empRig.group);
  staffRigs.push({ rig: empRig, phase: 0.4 });

  if (staffNpcId) {
    interactives.push({
      pos: new THREE.Vector3(ox + 1.9, 0, oz - roomD / 2 + 3.8),
      radius: 3.2,
      prompt: {
        id: `int_npc_${staffNpcId}`,
        labelAr: `كلم المسؤول عن الشغل والخدمة`,
        labelEn: `Talk to Staff / Apply for Job`,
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
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
    },
  };
}
