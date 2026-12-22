import * as THREE from 'three';
import { BUSINESS_CATALOG } from '../data/businesses';
import { CITY_ROADS } from '../data/cityMap';
import { NPC_PROFILES } from '../data/npcs';
import { PROPERTY_CATALOG } from '../data/properties';
import { ProceduralTextures } from './textures';
import { createHumanModel, ArticulatedHumanRig } from './assets/humanModel';
import { buildDatePalm, buildSedanCar } from './assets/vehicles';
import { ColliderBox, InteractiveSpot, TrafficVehicle } from './worldBuilder';

export interface CityExpansionHandles {
  expansionGroup: THREE.Group;
  update: (dt: number, elapsed: number, playerX: number, playerZ: number) => void;
}

interface TrafficLightRig {
  redMat: THREE.MeshStandardMaterial;
  yellowMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  phaseOffset: number;
}

export function buildIsmailiaCityExpansion(
  textures: ProceduralTextures,
  asphaltMat: THREE.MeshStandardMaterial,
  colliders: ColliderBox[],
  interactives: InteractiveSpot[],
  vehicles: TrafficVehicle[]
): CityExpansionHandles {
  const expansionGroup = new THREE.Group();

  // LOD chunk buckets grouped by district so Android GPUs cull far detail cleanly
  const detailChunks: { centerX: number; centerZ: number; group: THREE.Group; cullDist: number }[] = [];
  const makeChunk = (cx: number, cz: number, cullDist = 235) => {
    const g = new THREE.Group();
    expansionGroup.add(g);
    detailChunks.push({ centerX: cx, centerZ: cz, group: g, cullDist });
    return g;
  };

  // Shared lightweight materials tuned for smooth mobile rendering
  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xcbb899,
    roughness: 0.96,
    metalness: 0.02,
  });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x3b7a3d, roughness: 0.92 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xb7b9bc, roughness: 0.88 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x3b6f8f,
    roughness: 0.16,
    metalness: 0.65,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b7e6d, roughness: 0.9 });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const yellowPaintMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.38 });

  // 1. Extended Ground Plane (660 x 660, seated at y = -0.08 to never z-fight starter street!)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(660, 660), terrainMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  expansionGroup.add(ground);

  // 2. Green Public Parks & Navigation Gardens
  const parkBeds: [number, number, number, number][] = [
    [135, 55, 68, 56],    // Navigation Public Park (Lake Timsah)
    [120, -120, 44, 44],  // Sheikh Zayed Central Square
    [-165, 195, 54, 46],  // Suez Canal University Campus Lawn
    [140, -175, 56, 40],  // School Yard
  ];
  for (const [px, pz, pw, pd] of parkBeds) {
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), grassMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(px, -0.02, pz);
    lawn.receiveShadow = true;
    expansionGroup.add(lawn);
  }

  // 3. Lake Timsah Waterfront (shimmering animated water surface on East edge!)
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    roughness: 0.14,
    metalness: 0.52,
    transparent: true,
    opacity: 0.92,
  });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(130, 560), waterMat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(272, -0.04, 0);
  expansionGroup.add(lake);

  // Corniche seawall separating road from Lake Timsah
  const seawall = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.75, 520), concreteMat);
  seawall.position.set(206, 0.28, 0);
  seawall.receiveShadow = true;
  expansionGroup.add(seawall);
  colliders.push({ minX: 204, maxX: 208.5, minZ: -260, maxZ: 260 });

  // 4. Connected Arterial Roads across the 640m x 640m City
  for (const r of CITY_ROADS) {
    // Skip central overlapping starter segment so we don't z-fight existing avenue asphalt
    const isHorizontal = Math.abs(r.z1 - r.z2) < 0.5;
    const len = Math.hypot(r.x2 - r.x1, r.z2 - r.z1);
    const cx = (r.x1 + r.x2) * 0.5;
    const cz = (r.z1 + r.z2) * 0.5;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(isHorizontal ? len : r.width, isHorizontal ? r.width : len),
      asphaltMat
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, -0.035, cz);
    mesh.receiveShadow = true;
    expansionGroup.add(mesh);

    // Road center line stripes (batched modestly for mobile)
    const dashCount = Math.min(28, Math.floor(len / 18));
    for (let i = 0; i < dashCount; i++) {
      const t = (i + 0.5) / dashCount;
      const dx = r.x1 + (r.x2 - r.x1) * t;
      const dz = r.z1 + (r.z2 - r.z1) * t;
      if (Math.abs(dx) < 38 && Math.abs(dz) < 38) continue;
      const dash = new THREE.Mesh(
        new THREE.PlaneGeometry(isHorizontal ? 3.2 : 0.28, isHorizontal ? 0.28 : 3.2),
        yellowPaintMat
      );
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(dx, -0.015, dz);
      expansionGroup.add(dash);
    }
  }

  // 5. Crosswalks & Animated 3D Traffic Lights at Major Intersections
  const trafficLights: TrafficLightRig[] = [];
  const majorIntersections: [number, number, number][] = [
    [0, -120, 0],
    [0, 120, 2.2],
    [-120, 22, 4.4],
    [120, 22, 1.1],
    [-120, -120, 3.3],
    [120, -120, 5.1],
    [0, 190, 0.7],
  ];
  for (const [ix, iz, phase] of majorIntersections) {
    // Zebra crosswalk stripes
    for (let s = -2; s <= 2; s++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.2), stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(ix + s * 1.9, -0.01, iz + 6.4);
      expansionGroup.add(stripe);
    }
    // Traffic light mast & lamps
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.2, 8), poleMat);
    mast.position.set(ix + 6.2, 3.1, iz + 6.2);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.16), poleMat);
    arm.position.set(ix + 5.0, 6.0, iz + 6.2);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.8, 0.45), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    box.position.set(ix + 3.9, 5.4, iz + 6.2);

    const redMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0x422006, emissive: 0xfacc15, emissiveIntensity: 0 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 0 });
    const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), redMat);
    rBulb.position.set(ix + 3.9, 5.9, iz + 6.44);
    const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), yellowMat);
    yBulb.position.set(ix + 3.9, 5.4, iz + 6.44);
    const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), greenMat);
    gBulb.position.set(ix + 3.9, 4.9, iz + 6.44);

    expansionGroup.add(mast, arm, box, rBulb, yBulb, gBulb);
    trafficLights.push({ redMat, yellowMat, greenMat, phaseOffset: phase });
  }

  // 6. Bus Stops & Taxi Stand Shelters
  const transitStops: [number, number, string][] = [
    [-120, 65, 'Bus'],
    [120, 190, 'Taxi'],
    [0, 190, 'Taxi'],
    [-120, -120, 'Bus'],
    [120, -120, 'Taxi'],
    [165, 22, 'Taxi'],
  ];
  for (const [sx, sz] of transitStops) {
    const shelter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 2.2), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));
    shelter.position.set(sx + 6.8, 2.8, sz);
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.6, 0.14), glassMat);
    back.position.set(sx + 6.8, 1.4, sz - 0.9);
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8), poleMat);
    post1.position.set(sx + 4.4, 1.4, sz);
    const post2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8), poleMat);
    post2.position.set(sx + 9.2, 1.4, sz);
    expansionGroup.add(shelter, back, post1, post2);
  }

  // 7. Real 3D Exterior Buildings for ALL Expanded Shops & Businesses + Interactive Triggers!
  const makeSignTex = (text: string, bgHex: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 26), 256, 66);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  for (const biz of BUSINESS_CATALOG) {
    const inStarterCore = Math.hypot(biz.x, biz.z) < 40;
    // Register interactive spot for outer businesses (starter core keeps its specialized home/ahwa/garage prompts)
    if (!inStarterCore) {
      interactives.push({
        pos: new THREE.Vector3(biz.x, 0, biz.z + 5.5),
        radius: 9.5,
        prompt: {
          id: `shop_${biz.id}`,
          labelAr: `ادخل: ${biz.nameAr}`,
          labelEn: `Enter: ${biz.nameEn}`,
          actionType: 'city_shop',
          icon: 'store',
          distance: 0,
          businessId: biz.id,
        },
      });

      const chunk = makeChunk(biz.x, biz.z, 260);
      const isLarge = biz.category === 'industrial' || biz.category === 'entertainment' || biz.category === 'services';
      const w = isLarge ? 16 : 11;
      const h = isLarge ? 8.5 : 10.5;
      const d = isLarge ? 12 : 9.5;
      const wallColor = biz.category === 'industrial' ? 0x64748b : biz.category === 'services' ? 0xe2e8f0 : 0xdcc4a1;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.85 })
      );
      body.position.set(biz.x, h / 2, biz.z);
      body.castShadow = false;
      body.receiveShadow = true;
      chunk.add(body);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.55, d + 0.6), roofMat);
      roof.position.set(biz.x, h + 0.25, biz.z);
      chunk.add(roof);

      // Colored illuminated shop fascia signboard
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(w - 1.2, 2.2),
        new THREE.MeshStandardMaterial({
          map: makeSignTex(biz.nameAr, biz.signColor),
          emissive: new THREE.Color(biz.signColor),
          emissiveIntensity: 0.16,
          roughness: 0.4,
        })
      );
      sign.position.set(biz.x, 4.4, biz.z + d / 2 + 0.12);
      chunk.add(sign);

      // Storefront glass showcase window
      const win = new THREE.Mesh(new THREE.PlaneGeometry(w - 2.4, 2.8), glassMat);
      win.position.set(biz.x, 1.8, biz.z + d / 2 + 0.08);
      chunk.add(win);

      colliders.push({
        minX: biz.x - w / 2,
        maxX: biz.x + w / 2,
        minZ: biz.z - d / 2,
        maxZ: biz.z + d / 2,
      });
    }
  }

  // 8. Purchasable Residential Villas, Apartments & Houses outside starter core
  for (const prop of PROPERTY_CATALOG) {
    if (prop.linkedBusinessId || Math.hypot(prop.x, prop.z) < 40) continue;
    const chunk = makeChunk(prop.x, prop.z, 250);
    const isVilla = prop.type === 'villa';
    const w = isVilla ? 14 : 11;
    const h = prop.type === 'apartment' ? 14 : isVilla ? 7.8 : 6.8;
    const d = isVilla ? 12 : 10;

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: isVilla ? 0xf8fafc : 0xe6d5bc, roughness: 0.82 })
    );
    wall.position.set(prop.x, h / 2, prop.z);
    wall.receiveShadow = true;
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.7, 0.7, d + 0.7),
      new THREE.MeshStandardMaterial({ color: prop.accentColor, roughness: 0.55 })
    );
    trim.position.set(prop.x, h + 0.3, prop.z);
    chunk.add(wall, trim);

    // Simple balcony/window rows for apartments & villas
    const floors = prop.type === 'apartment' ? 3 : 2;
    for (let f = 0; f < floors; f++) {
      const wStrip = new THREE.Mesh(new THREE.BoxGeometry(w - 2.6, 1.35, 0.25), glassMat);
      wStrip.position.set(prop.x, 2.2 + f * 3.6, prop.z + d / 2 + 0.05);
      chunk.add(wStrip);
    }

    // Villa perimeter garden wall
    if (isVilla) {
      const lawn = new THREE.Mesh(new THREE.PlaneGeometry(w + 10, d + 10), grassMat);
      lawn.rotation.x = -Math.PI / 2;
      lawn.position.set(prop.x, 0.01, prop.z);
      chunk.add(lawn);
    }

    colliders.push({
      minX: prop.x - w / 2,
      maxX: prop.x + w / 2,
      minZ: prop.z - d / 2,
      maxZ: prop.z + d / 2,
    });

    interactives.push({
      pos: new THREE.Vector3(prop.x, 0, prop.z + d / 2 + 2.5),
      radius: 8.5,
      prompt: {
        id: `prop_${prop.id}`,
        labelAr: `عاين العقار: ${prop.titleAr}`,
        labelEn: `Inspect Property: ${prop.titleEn}`,
        actionType: 'property_visit',
        icon: 'home',
        distance: 0,
        propertyId: prop.id,
      },
    });
  }

  // 9. Procedural District Backdrop Skyline Blocks (gives dense Ismailia city feel without heavy draw calls!)
  const cityChunk = makeChunk(0, 0, 420);
  const blockCoords: [number, number, number, number, number, number][] = [
    // District 1 Commercial apartments
    [-85, -90, 14, 18, 12, 0xd8c3a5],
    [-150, -85, 16, 22, 12, 0xcab495],
    [-185, -165, 18, 16, 14, 0xd4ccb8],
    [-80, -165, 13, 20, 12, 0xc4b092],
    // Sheikh Zayed Residential
    [82, -88, 14, 16, 12, 0xeee5d8],
    [155, -88, 13, 14, 11, 0xf1f5f9],
    [82, -165, 15, 17, 12, 0xe7d9c4],
    // El-Salam Industrial Blocks
    [-88, 52, 14, 12, 11, 0xb8b2a6],
    [-195, 72, 18, 10, 14, 0x94a3b8],
    [-210, -68, 16, 13, 13, 0xc8b59b],
    // University & Hospital South-West
    [-85, 155, 16, 18, 12, 0xe5e0d5],
    [-195, 152, 22, 14, 14, 0xdbeafe],
    [-75, 240, 15, 17, 12, 0xd8c8b0],
    // Grand Market South-East
    [65, 152, 14, 15, 12, 0xdcc4a1],
    [72, 232, 16, 13, 12, 0xcab495],
    [155, 230, 15, 16, 12, 0xd4c3a3],
  ];
  for (const [bx, bz, bw, bh, bd, col] of blockCoords) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.88 })
    );
    m.position.set(bx, bh / 2, bz);
    m.receiveShadow = true;
    cityChunk.add(m);
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.5, 0.9, bd + 0.5),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
    );
    band.position.set(bx, bh - 0.5, bz);
    cityChunk.add(band);
    colliders.push({ minX: bx - bw / 2, maxX: bx + bw / 2, minZ: bz - bd / 2, maxZ: bz + bd / 2 });
  }

  // 10. Palm Trees lining Lake Timsah Corniche & Public Parks
  const palmSpots: [number, number][] = [];
  for (let z = -180; z <= 180; z += 36) {
    palmSpots.push([196, z]);
  }
  for (let x = -100; x <= 100; x += 50) {
    palmSpots.push([x, -128], [x, 128]);
  }
  const palmChunk = makeChunk(40, 0, 340);
  let palmIdx = 0;
  for (const [tx, tz] of palmSpots) {
    if (Math.hypot(tx, tz) < 42) continue;
    const p = buildDatePalm(textures, 6.6 + (palmIdx % 3) * 0.9, palmIdx + 1);
    p.position.set(tx, 0, tz);
    palmChunk.add(p);
    palmIdx++;
  }

  // 11. Interactive Named NPCs (all starter + outer district NPCs get real talk triggers!)
  const extraNpcRigs: { rig: ArticulatedHumanRig; phase: number }[] = [];
  for (let i = 0; i < NPC_PROFILES.length; i++) {
    const npc = NPC_PROFILES[i];
    interactives.push({
      pos: new THREE.Vector3(npc.pos.x, 0, npc.pos.z),
      radius: 3.4,
      prompt: {
        id: `npc_${npc.id}`,
        labelAr: `اتكلم مع: ${npc.nameAr}`,
        labelEn: `Talk to: ${npc.nameEn}`,
        actionType: 'npc_talk',
        icon: 'user',
        distance: 0,
        npcId: npc.id,
      },
    });
    // Spawn 3D articulated human rig for NPCs positioned outside starter core
    if (Math.hypot(npc.pos.x, npc.pos.z) > 28) {
      const rig = createHumanModel(textures, {
        outfit: npc.outfit,
        topColor: npc.colorHex,
        accentColor: 0xf5a623,
        bottomColor: 0x1e293b,
        headwear: npc.outfit === 'galabeya' ? 'taqiya' : 'hair',
        faceVariant: i % 2 === 0 ? 'A' : 'B',
      });
      rig.group.position.set(npc.pos.x, 0.08, npc.pos.z);
      rig.group.rotation.y = Math.PI;
      expansionGroup.add(rig.group);
      extraNpcRigs.push({ rig, phase: i * 1.1 });
    }
  }

  // 12. Extra Arterial Moving Traffic Cars along outer boulevards
  const outerTrafficDefs: { axis: 'x' | 'z'; fixed: number; min: number; max: number; dir: 1 | -1; color: number; speed: number }[] = [
    { axis: 'x', fixed: -122, min: -240, max: 210, dir: 1, color: 0xe2e8f0, speed: 12 },
    { axis: 'x', fixed: -118, min: -240, max: 210, dir: -1, color: 0xfacc15, speed: 11 },
    { axis: 'x', fixed: 122, min: -240, max: 195, dir: 1, color: 0x1d4ed8, speed: 13 },
    { axis: 'z', fixed: -122, min: -200, max: 230, dir: 1, color: 0xdc2626, speed: 12 },
    { axis: 'z', fixed: 122, min: -200, max: 215, dir: -1, color: 0x0f766e, speed: 11.5 },
  ];
  for (const td of outerTrafficDefs) {
    const car = buildSedanCar(td.color, td.color === 0xfacc15);
    if (td.axis === 'x') {
      car.position.set((td.min + td.max) * 0.3, 0, td.fixed);
      car.rotation.y = td.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      car.position.set(td.fixed, 0, (td.min + td.max) * 0.25);
      car.rotation.y = td.dir > 0 ? 0 : Math.PI;
    }
    expansionGroup.add(car);
    vehicles.push({
      group: car,
      axis: td.axis,
      posMin: td.min,
      posMax: td.max,
      speed: td.speed,
      baseSpeed: td.speed,
      dir: td.dir,
      halfW: td.axis === 'x' ? 2.1 : 0.95,
      halfD: td.axis === 'x' ? 0.95 : 2.1,
    });
  }

  let lastCullCheck = 0;

  return {
    expansionGroup,
    update: (_dt: number, elapsed: number, playerX: number, playerZ: number) => {
      // Shimmer Lake Timsah gently
      waterMat.emissive.setHex(0x0369a1);
      waterMat.emissiveIntensity = 0.08 + Math.sin(elapsed * 1.4) * 0.04;

      // Cycle 3D traffic lights realistically (Green 6s -> Yellow 1.8s -> Red 6s)
      for (const tl of trafficLights) {
        const cycle = (elapsed + tl.phaseOffset) % 13.8;
        tl.greenMat.emissiveIntensity = cycle < 6 ? 2.2 : 0.05;
        tl.yellowMat.emissiveIntensity = cycle >= 6 && cycle < 7.8 ? 2.4 : 0.05;
        tl.redMat.emissiveIntensity = cycle >= 7.8 ? 2.3 : 0.05;
      }

      // Animate outer district NPC rigs smoothly
      for (const e of extraNpcRigs) {
        e.rig.updatePose('stand', elapsed, e.phase);
      }

      // Distance-based LOD / chunk culling every ~0.25s for smooth Android FPS
      if (elapsed - lastCullCheck > 0.25) {
        lastCullCheck = elapsed;
        for (const ch of detailChunks) {
          const d = Math.hypot(playerX - ch.centerX, playerZ - ch.centerZ);
          ch.group.visible = d <= ch.cullDist;
        }
      }
    },
  };
}
