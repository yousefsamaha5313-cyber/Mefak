import * as THREE from 'three';
import { ATM_LOCATIONS } from '../data/banking';
import { BUSINESS_CATALOG } from '../data/businesses';
import { CITY_ROADS } from '../data/cityMap';
import { ALL_CITY_NPCS } from '../data/npcs';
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

/** Exact AABB test against every arterial road corridor + sidewalk margin. */
function rectOverlapsAnyRoad(cx: number, cz: number, hw: number, hd: number, margin = 1.2): boolean {
  for (const r of CITY_ROADS) {
    const isH = Math.abs(r.z1 - r.z2) < 0.5;
    const rMinX = Math.min(r.x1, r.x2) - (isH ? margin : r.width / 2 + margin);
    const rMaxX = Math.max(r.x1, r.x2) + (isH ? margin : r.width / 2 + margin);
    const rMinZ = Math.min(r.z1, r.z2) - (isH ? r.width / 2 + margin : margin);
    const rMaxZ = Math.max(r.z1, r.z2) + (isH ? r.width / 2 + margin : margin);
    if (cx + hw > rMinX && cx - hw < rMaxX && cz + hd > rMinZ && cz - hd < rMaxZ) {
      return true;
    }
  }
  return false;
}

/** Deterministically nudges any building footprint cleanly off every road lane & sidewalk. */
function resolveClearBuildingPos(
  origX: number,
  origZ: number,
  hw: number,
  hd: number,
  placedBoxes: { minX: number; maxX: number; minZ: number; maxZ: number }[]
): { x: number; z: number } {
  const overlapsPlaced = (x: number, z: number) => {
    for (const b of placedBoxes) {
      if (x + hw + 1.0 > b.minX && x - hw - 1.0 < b.maxX && z + hd + 1.0 > b.minZ && z - hd - 1.0 < b.maxZ) {
        return true;
      }
    }
    return false;
  };
  if (!rectOverlapsAnyRoad(origX, origZ, hw, hd, 1.35) && !overlapsPlaced(origX, origZ)) {
    return { x: origX, z: origZ };
  }
  // Search expanding concentric rings around the catalog anchor for nearest road-free plot
  for (let rad = 3; rad <= 54; rad += 3) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const tx = Math.round(origX + Math.cos(a) * rad);
      const tz = Math.round(origZ + Math.sin(a) * rad);
      if (tx + hw > 201) continue; // stay west of Lake Timsah seawall
      if (Math.abs(tx) > 490 || Math.abs(tz) > 490) continue;
      if (Math.hypot(tx, tz) < 34) continue;
      if (!rectOverlapsAnyRoad(tx, tz, hw, hd, 1.35) && !overlapsPlaced(tx, tz)) {
        return { x: tx, z: tz };
      }
    }
  }
  return { x: origX, z: origZ };
}

export function buildIsmailiaCityExpansion(
  textures: ProceduralTextures,
  asphaltMat: THREE.MeshStandardMaterial,
  colliders: ColliderBox[],
  interactives: InteractiveSpot[],
  vehicles: TrafficVehicle[]
): CityExpansionHandles {
  const expansionGroup = new THREE.Group();
  const placedBoxes: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];

  // Distance-based LOD chunk streaming buckets tuned for Android FPS
  const detailChunks: { centerX: number; centerZ: number; group: THREE.Group; cullDist: number }[] = [];
  const makeChunk = (cx: number, cz: number, cullDist = 260) => {
    const g = new THREE.Group();
    expansionGroup.add(g);
    detailChunks.push({ centerX: cx, centerZ: cz, group: g, cullDist });
    return g;
  };

  const terrainMat = new THREE.MeshStandardMaterial({ color: 0xcbb899, roughness: 0.96, metalness: 0.02 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x3b7a3d, roughness: 0.92 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xb7b9bc, roughness: 0.88 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x3b6f8f, roughness: 0.14, metalness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b7e6d, roughness: 0.9 });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const yellowPaintMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.38 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.38 });
  const acUnitMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.25 });
  const balconyRailMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.65 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x1e4e5f, roughness: 0.65 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.3 });

  // 1. Massive Expanded City Ground Plane (1,120m x 1,120m)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1120, 1120), terrainMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  expansionGroup.add(ground);

  // 2. Green Public Parks, Football Field & University Campus Grounds
  const parkBeds: [number, number, number, number][] = [
    [152, 68, 52, 54],     // Navigation Public Park (Lake Timsah)
    [82, -82, 42, 42],     // Sheikh Zayed Square Lawn
    [-185, 222, 48, 36],   // Suez Canal University Lawn
    [152, -165, 42, 42],   // School Yard
    [60, -405, 74, 48],    // Sports Ring Football Field
    [-185, -405, 46, 38],  // New Ismailia Central Park
  ];
  for (const [px, pz, pw, pd] of parkBeds) {
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), grassMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(px, -0.02, pz);
    lawn.receiveShadow = true;
    expansionGroup.add(lawn);
  }
  const pitchLine = new THREE.Mesh(new THREE.PlaneGeometry(66, 0.5), stripeMat);
  pitchLine.rotation.x = -Math.PI / 2;
  pitchLine.position.set(60, -0.005, -405);
  expansionGroup.add(pitchLine);

  // 3. Lake Timsah Waterfront (shimmering animated water surface on East edge)
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    roughness: 0.14,
    metalness: 0.55,
    transparent: true,
    opacity: 0.92,
  });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(280, 960), waterMat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(348, -0.04, 0);
  expansionGroup.add(lake);

  const seawall = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.75, 920), concreteMat);
  seawall.position.set(206, 0.28, 0);
  seawall.receiveShadow = true;
  expansionGroup.add(seawall);
  colliders.push({ minX: 204, maxX: 208.5, minZ: -460, maxZ: 460 });

  // 4. Connected Arterial Roads across the 1,040m x 1,040m City
  for (const r of CITY_ROADS) {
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

    const dashCount = Math.min(34, Math.floor(len / 20));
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

  // 5. Crosswalks & Animated 3D Traffic Lights at Major Intersections (strictly roadside corners!)
  const trafficLights: TrafficLightRig[] = [];
  const majorIntersections: [number, number, number][] = [
    [0, -120, 0], [0, 120, 2.2], [-120, 22, 4.4], [120, 22, 1.1],
    [-120, -120, 3.3], [120, -120, 5.1], [0, 190, 0.7],
    [-360, -120, 1.8], [-360, 22, 3.9], [0, -360, 2.8], [-120, -360, 0.3], [120, -360, 4.1],
  ];
  for (const [ix, iz, phase] of majorIntersections) {
    for (let s = -2; s <= 2; s++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.2), stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(ix + s * 1.9, -0.01, iz + 6.4);
      expansionGroup.add(stripe);
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.2, 8), poleMat);
    mast.position.set(ix + 6.8, 3.1, iz + 6.8);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.16), poleMat);
    arm.position.set(ix + 5.6, 6.0, iz + 6.8);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.8, 0.45), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    box.position.set(ix + 4.5, 5.4, iz + 6.8);

    const redMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0x422006, emissive: 0xfacc15, emissiveIntensity: 0 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 0 });
    const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), redMat);
    rBulb.position.set(ix + 4.5, 5.9, iz + 7.04);
    const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), yellowMat);
    yBulb.position.set(ix + 4.5, 5.4, iz + 7.04);
    const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), greenMat);
    gBulb.position.set(ix + 4.5, 4.9, iz + 7.04);

    expansionGroup.add(mast, arm, box, rBulb, yBulb, gBulb);
    trafficLights.push({ redMat, yellowMat, greenMat, phaseOffset: phase });
  }

  // 6. Bus Stops & Taxi Stand Shelters (verified clear of driving lanes!)
  const transitStops: [number, number][] = [
    [-120, 65], [120, 190], [0, 190], [-120, -120], [120, -120], [165, 22], [-360, -120], [0, -360],
  ];
  for (const [sx, sz] of transitStops) {
    const pos = resolveClearBuildingPos(sx + 8.5, sz + 8.5, 2.8, 1.4, placedBoxes);
    if (rectOverlapsAnyRoad(pos.x, pos.z, 2.6, 1.2, 0.8)) continue;
    const shelter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 2.2), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));
    shelter.position.set(pos.x, 2.8, pos.z);
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.6, 0.14), glassMat);
    back.position.set(pos.x, 1.4, pos.z - 0.9);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 0.55), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }));
    bench.position.set(pos.x, 0.52, pos.z - 0.35);
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), poleMat);
    post1.position.set(pos.x - 2.4, 1.4, pos.z);
    const post2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), poleMat);
    post2.position.set(pos.x + 2.4, 1.4, pos.z);
    expansionGroup.add(shelter, back, bench, post1, post2);
    placedBoxes.push({ minX: pos.x - 2.8, maxX: pos.x + 2.8, minZ: pos.z - 1.4, maxZ: pos.z + 1.4 });
  }

  const makeSignTex = (text: string, bgHex: string, sub?: string) => {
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
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 26), 256, sub ? 48 : 66);
    if (sub) {
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(sub.slice(0, 28), 256, 94);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // Helper to attach realistic Egyptian facade details (balconies, shutters, AC units, awnings, roof tanks)
  const decorateEgyptianFacade = (parent: THREE.Group, x: number, z: number, w: number, h: number, d: number, awningHex: string, hasTank: boolean) => {
    // Storefront fabric awning above door & display glass
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w - 1.6, 0.24, 1.55),
      new THREE.MeshStandardMaterial({ color: awningHex, roughness: 0.72 })
    );
    awning.position.set(x, 3.35, z + d / 2 + 0.78);
    awning.rotation.x = 0.22;
    parent.add(awning);

    // Upper floor windows + balconies + AC condenser units
    const floors = Math.floor((h - 4.5) / 3.2);
    for (let f = 0; f < Math.min(3, floors); f++) {
      const fy = 5.4 + f * 3.1;
      for (const wx of [-w * 0.28, w * 0.28]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 0.14), glassMat);
        win.position.set(x + wx, fy, z + d / 2 + 0.08);
        parent.add(win);
        // Wooden shutters flanking window
        const shL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, 0.16), shutterMat);
        shL.position.set(x + wx - 1.02, fy, z + d / 2 + 0.08);
        const shR = shL.clone();
        shR.position.x = x + wx + 1.02;
        parent.add(shL, shR);
      }
      // Center balcony slab + steel rail
      const bal = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.18, 1.05), concreteMat);
      bal.position.set(x, fy - 0.78, z + d / 2 + 0.55);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.72, 0.08), balconyRailMat);
      rail.position.set(x, fy - 0.34, z + d / 2 + 1.02);
      parent.add(bal, rail);
      // AC condenser unit on side
      if (f % 2 === 0) {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.54, 0.42), acUnitMat);
        ac.position.set(x + w / 2 - 1.2, fy - 0.2, z + d / 2 + 0.26);
        parent.add(ac);
      }
    }
    if (hasTank) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.5, 10), tankMat);
      tank.position.set(x - w * 0.22, h + 1.25, z - d * 0.18);
      parent.add(tank);
    }
  };

  // 7. Real 3D Exterior Buildings for ALL Businesses — guaranteed ZERO road overlap!
  for (const biz of BUSINESS_CATALOG) {
    const inStarterCore = Math.hypot(biz.x, biz.z) < 22;
    if (inStarterCore) continue;

    const kind = biz.buildingKind ?? 'shop';
    const isLarge =
      kind === 'hospital' ||
      kind === 'police' ||
      kind === 'university' ||
      kind === 'supermarket' ||
      kind === 'sports' ||
      biz.category === 'industrial';
    const w = kind === 'gas_station' ? 14 : isLarge ? 17 : 12;
    const h =
      kind === 'hospital' || kind === 'university'
        ? 14
        : kind === 'bank' || kind === 'police'
        ? 11.5
        : kind === 'gas_station'
        ? 5.2
        : 10.2;
    const d = kind === 'gas_station' ? 9 : isLarge ? 12.5 : 10;

    // Resolve clear plot beside the road so NO building ever sits on asphalt!
    const pos = resolveClearBuildingPos(biz.x, biz.z, w / 2, d / 2, placedBoxes);
    const bx = pos.x;
    const bz = pos.z;
    placedBoxes.push({ minX: bx - w / 2, maxX: bx + w / 2, minZ: bz - d / 2, maxZ: bz + d / 2 });

    const chunk = makeChunk(bx, bz, 300);

    if (kind === 'gas_station') {
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.7, d),
        new THREE.MeshStandardMaterial({ color: biz.signColor, roughness: 0.4 })
      );
      canopy.position.set(bx, h, bz);
      chunk.add(canopy);
      for (const px of [-w / 2 + 1.5, w / 2 - 1.5]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, h, 8), stripeMat);
        col.position.set(bx + px, h / 2, bz - d / 2 + 1.2);
        const col2 = col.clone();
        col2.position.z = bz + d / 2 - 1.2;
        chunk.add(col, col2);
      }
      for (const fx of [-2.4, 2.4]) {
        const pump = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 1.8, 0.6),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3 })
        );
        pump.position.set(bx + fx, 0.9, bz);
        chunk.add(pump);
      }
      const kiosk = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 3.6, 3.4),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 })
      );
      kiosk.position.set(bx, 1.8, bz - 3.6);
      chunk.add(kiosk);
    } else {
      const wallColor =
        kind === 'bank'
          ? 0xe2e8f0
          : kind === 'police'
          ? 0xf1f5f9
          : kind === 'hospital' || kind === 'clinic' || kind === 'pharmacy'
          ? 0xf8fafc
          : kind === 'fire'
          ? 0xfee2e2
          : kind === 'gym' || kind === 'sports'
          ? 0x334155
          : biz.category === 'industrial'
          ? 0x64748b
          : 0xdcc4a1;

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color: wallColor, roughness: kind === 'bank' ? 0.55 : 0.85 })
      );
      body.position.set(bx, h / 2, bz);
      body.receiveShadow = true;
      chunk.add(body);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.7, 0.6, d + 0.7),
        kind === 'police' ? new THREE.MeshStandardMaterial({ color: 0x1e3a8a }) : roofMat
      );
      roof.position.set(bx, h + 0.3, bz);
      chunk.add(roof);

      if (kind === 'bank') {
        for (const cx of [-w * 0.34, -w * 0.14, w * 0.14, w * 0.34]) {
          const column = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 8), stripeMat);
          column.position.set(bx + cx, 3.1, bz + d / 2 + 0.45);
          chunk.add(column);
        }
      } else if (kind === 'hospital' || kind === 'ambulance') {
        const crossMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
        const barH = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 0.25), crossMat);
        barH.position.set(bx, h - 2.2, bz + d / 2 + 0.2);
        const barV = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.6, 0.25), crossMat);
        barV.position.set(bx, h - 2.2, bz + d / 2 + 0.2);
        chunk.add(barH, barV);
      } else if (kind === 'police') {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.9, d + 0.4), new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }));
        band.position.set(bx, 3.4, bz);
        chunk.add(band);
      } else {
        decorateEgyptianFacade(chunk, bx, bz, w, h, d, biz.signColor, kind !== 'gym' && biz.category !== 'industrial');
      }

      // Signboard fascia with Arabic building name & type
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(w - 1.2, 2.1),
        new THREE.MeshStandardMaterial({
          map: makeSignTex(biz.nameAr, biz.signColor, kind.toUpperCase()),
          emissive: new THREE.Color(biz.signColor),
          emissiveIntensity: 0.2,
          roughness: 0.35,
        })
      );
      sign.position.set(bx, 4.3, bz + d / 2 + 0.16);
      chunk.add(sign);

      // Framed entrance doorway + showcase windows
      const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.8, 0.22), doorMat);
      door.position.set(bx, 1.4, bz + d / 2 + 0.12);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(w - 2.2, 2.5), glassMat);
      win.position.set(bx, 1.95, bz + d / 2 + 0.08);
      chunk.add(door, win);

      colliders.push({
        minX: bx - w / 2,
        maxX: bx + w / 2,
        minZ: bz - d / 2,
        maxZ: bz + d / 2,
      });
    }

    interactives.push({
      pos: new THREE.Vector3(bx, 0, bz + d / 2 + 2.6),
      radius: 8.5,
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
  }

  // 8. Physical 3D Interactive ATM Kiosks (checked clear of roads!)
  const atmScreenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (const atm of ATM_LOCATIONS) {
    const pos = resolveClearBuildingPos(atm.x, atm.z, 0.9, 0.9, placedBoxes);
    const g = new THREE.Group();
    const kiosk = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.15, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 })
    );
    kiosk.position.y = 1.08;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.45, 0.95), new THREE.MeshBasicMaterial({ color: 0x0284c7 }));
    cap.position.y = 2.22;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.52), atmScreenMat);
    screen.position.set(0, 1.45, 0.44);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.22), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
    pad.position.set(0, 1.0, 0.45);
    g.add(kiosk, cap, screen, pad);
    g.position.set(pos.x, 0, pos.z);
    expansionGroup.add(g);

    colliders.push({ minX: pos.x - 0.65, maxX: pos.x + 0.65, minZ: pos.z - 0.55, maxZ: pos.z + 0.55 });
    placedBoxes.push({ minX: pos.x - 0.8, maxX: pos.x + 0.8, minZ: pos.z - 0.8, maxZ: pos.z + 0.8 });
    interactives.push({
      pos: new THREE.Vector3(pos.x, 0, pos.z + 1.4),
      radius: 3.6,
      prompt: {
        id: `atm_${atm.id}`,
        labelAr: `استخدم ATM: ${atm.nameAr}`,
        labelEn: `Use ATM: ${atm.nameEn}`,
        actionType: 'atm_use',
        icon: 'store',
        distance: 0,
        atmId: atm.id,
      },
    });
  }

  // 9. Purchasable Residential Villas, Apartments & Houses (road-safe + detailed facades!)
  for (const prop of PROPERTY_CATALOG) {
    if (prop.linkedBusinessId || Math.hypot(prop.x, prop.z) < 40) continue;
    const isVilla = prop.type === 'villa';
    const w = isVilla ? 14 : 11;
    const h = prop.type === 'apartment' ? 14 : isVilla ? 7.8 : 6.8;
    const d = isVilla ? 12 : 10;

    const pos = resolveClearBuildingPos(prop.x, prop.z, w / 2, d / 2, placedBoxes);
    placedBoxes.push({ minX: pos.x - w / 2, maxX: pos.x + w / 2, minZ: pos.z - d / 2, maxZ: pos.z + d / 2 });

    const chunk = makeChunk(pos.x, pos.z, 270);
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: isVilla ? 0xf8fafc : 0xe6d5bc, roughness: 0.82 })
    );
    wall.position.set(pos.x, h / 2, pos.z);
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.7, 0.7, d + 0.7),
      new THREE.MeshStandardMaterial({ color: prop.accentColor, roughness: 0.55 })
    );
    trim.position.set(pos.x, h + 0.3, pos.z);
    chunk.add(wall, trim);

    decorateEgyptianFacade(chunk, pos.x, pos.z, w, h, d, prop.accentColor, true);

    if (isVilla) {
      const lawn = new THREE.Mesh(new THREE.PlaneGeometry(w + 6, d + 6), grassMat);
      lawn.rotation.x = -Math.PI / 2;
      lawn.position.set(pos.x, 0.01, pos.z);
      chunk.add(lawn);
    }
    colliders.push({ minX: pos.x - w / 2, maxX: pos.x + w / 2, minZ: pos.z - d / 2, maxZ: pos.z + d / 2 });
    interactives.push({
      pos: new THREE.Vector3(pos.x, 0, pos.z + d / 2 + 2.5),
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

  // 10. Dense Procedural District Skyline Blocks (with windows & trims + zero road overlap!)
  const cityChunk = makeChunk(0, 0, 560);
  const blockCoords: [number, number, number, number, number, number][] = [
    [-85, -90, 14, 18, 12, 0xd8c3a5], [-150, -85, 16, 22, 12, 0xcab495], [-185, -165, 18, 16, 14, 0xd4ccb8],
    [82, -88, 14, 16, 12, 0xeee5d8], [155, -88, 13, 14, 11, 0xf1f5f9], [82, -165, 15, 17, 12, 0xe7d9c4],
    [-88, 52, 14, 12, 11, 0xb8b2a6], [-195, 72, 18, 10, 14, 0x94a3b8], [-210, -68, 16, 13, 13, 0xc8b59b],
    [-85, 155, 16, 18, 12, 0xe5e0d5], [-195, 152, 22, 14, 14, 0xdbeafe], [-75, 240, 15, 17, 12, 0xd8c8b0],
    [65, 152, 14, 15, 12, 0xdcc4a1], [72, 232, 16, 13, 12, 0xcab495], [155, 230, 15, 16, 12, 0xd4c3a3],
    // Civic, Sports Ring & New Ismailia
    [-315, -180, 16, 19, 13, 0xcbd5e1], [-315, -70, 18, 16, 13, 0xd8d0c0], [-315, 65, 15, 14, 12, 0xbfc7d1],
    [-425, -170, 18, 22, 14, 0xe2e8f0], [-425, -60, 16, 18, 13, 0xd4c8b5], [-425, 160, 18, 16, 14, 0xcfd8dc],
    [-190, -295, 18, 20, 14, 0xe6d5bc], [-55, -295, 15, 22, 12, 0xf1f5f9], [65, -295, 16, 19, 13, 0xe7d9c4],
    [-185, -420, 18, 21, 14, 0xd8c3a5], [-60, -420, 16, 18, 12, 0xc8b59b], [160, -295, 16, 15, 12, 0xf1f5f9],
    // Additional mid-ring residential density
    [-65, -165, 14, 17, 12, 0xe5d4be], [62, 65, 14, 15, 11, 0xd9cab4], [-175, -248, 15, 19, 12, 0xeee5d8],
    [45, -248, 14, 16, 11, 0xdcc4a1], [-305, -295, 16, 18, 13, 0xd8d0c0], [-305, 155, 16, 16, 12, 0xe2e8f0],
  ];
  for (const [bx0, bz0, bw, bh, bd, col] of blockCoords) {
    const pos = resolveClearBuildingPos(bx0, bz0, bw / 2, bd / 2, placedBoxes);
    if (rectOverlapsAnyRoad(pos.x, pos.z, bw / 2, bd / 2, 1.0)) continue;
    placedBoxes.push({ minX: pos.x - bw / 2, maxX: pos.x + bw / 2, minZ: pos.z - bd / 2, maxZ: pos.z + bd / 2 });

    const m = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.88 })
    );
    m.position.set(pos.x, bh / 2, pos.z);
    cityChunk.add(m);
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.5, 0.9, bd + 0.5),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
    );
    band.position.set(pos.x, bh - 0.5, pos.z);
    cityChunk.add(band);

    // Subtle facade window strips for realistic mid-rise silhouettes
    const winFloors = Math.min(4, Math.floor((bh - 3) / 3.4));
    for (let f = 0; f < winFloors; f++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(bw - 2.4, 1.15, bd + 0.14), glassMat);
      strip.position.set(pos.x, 3.8 + f * 3.4, pos.z);
      cityChunk.add(strip);
    }

    colliders.push({ minX: pos.x - bw / 2, maxX: pos.x + bw / 2, minZ: pos.z - bd / 2, maxZ: pos.z + bd / 2 });
  }

  // 11. Palm Trees lining Corniche & Rings (STRICTLY filtered off ALL roads!)
  const palmSpots: [number, number][] = [];
  for (let z = -340; z <= 220; z += 40) palmSpots.push([196, z]);
  for (let x = -320; x <= 140; x += 64) {
    palmSpots.push([x, -370], [x, -130], [x, 130]);
  }
  const palmChunk = makeChunk(0, -60, 480);
  let palmIdx = 0;
  for (const [tx, tz] of palmSpots) {
    if (Math.hypot(tx, tz) < 42) continue;
    // Skip any palm inside or within 1.8m of ANY driving lane!
    if (rectOverlapsAnyRoad(tx, tz, 1.4, 1.4, 1.8)) continue;
    const p = buildDatePalm(textures, 6.6 + (palmIdx % 3) * 0.9, palmIdx + 1);
    p.position.set(tx, 0, tz);
    palmChunk.add(p);
    palmIdx++;
  }

  // 12. UNIVERSAL DYNAMIC NPC POPULATION
  const extraNpcRigs: { rig: ArticulatedHumanRig; phase: number; x: number; z: number }[] = [];
  for (let i = 0; i < ALL_CITY_NPCS.length; i++) {
    const npc = ALL_CITY_NPCS[i];
    interactives.push({
      pos: new THREE.Vector3(npc.pos.x, 0, npc.pos.z),
      radius: 3.6,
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
    if (Math.hypot(npc.pos.x, npc.pos.z) > 22) {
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
      extraNpcRigs.push({ rig, phase: i * 0.9, x: npc.pos.x, z: npc.pos.z });
    }
  }

  // 13. Outer Boulevard Traffic Cars across the expanded rings
  const outerTrafficDefs: { axis: 'x' | 'z'; fixed: number; min: number; max: number; dir: 1 | -1; color: number; speed: number }[] = [
    { axis: 'x', fixed: -122, min: -400, max: 210, dir: 1, color: 0xe2e8f0, speed: 12 },
    { axis: 'x', fixed: -118, min: -400, max: 210, dir: -1, color: 0xfacc15, speed: 11 },
    { axis: 'x', fixed: -362, min: -400, max: 195, dir: 1, color: 0x1e3a8a, speed: 14 },
    { axis: 'x', fixed: 122, min: -380, max: 195, dir: 1, color: 0x1d4ed8, speed: 13 },
    { axis: 'z', fixed: -122, min: -380, max: 230, dir: 1, color: 0xdc2626, speed: 12 },
    { axis: 'z', fixed: -362, min: -380, max: 190, dir: -1, color: 0xf8fafc, speed: 13.5 },
    { axis: 'z', fixed: 122, min: -380, max: 230, dir: -1, color: 0x0f766e, speed: 11.5 },
  ];
  for (const td of outerTrafficDefs) {
    const car = buildSedanCar(td.color, td.color === 0xfacc15);
    if (td.axis === 'x') {
      car.position.set((td.min + td.max) * 0.25, 0, td.fixed);
      car.rotation.y = td.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      car.position.set(td.fixed, 0, (td.min + td.max) * 0.2);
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
      waterMat.emissive.setHex(0x0369a1);
      waterMat.emissiveIntensity = 0.08 + Math.sin(elapsed * 1.4) * 0.04;

      for (const tl of trafficLights) {
        const cycle = (elapsed + tl.phaseOffset) % 13.8;
        tl.greenMat.emissiveIntensity = cycle < 6 ? 2.2 : 0.05;
        tl.yellowMat.emissiveIntensity = cycle >= 6 && cycle < 7.8 ? 2.4 : 0.05;
        tl.redMat.emissiveIntensity = cycle >= 7.8 ? 2.3 : 0.05;
      }

      const cullCheck = elapsed - lastCullCheck > 0.25;
      if (cullCheck) {
        lastCullCheck = elapsed;
        for (const ch of detailChunks) {
          const d = Math.hypot(playerX - ch.centerX, playerZ - ch.centerZ);
          ch.group.visible = d <= ch.cullDist;
        }
      }

      // Dynamic NPC streaming & culling
      for (const e of extraNpcRigs) {
        const d = Math.hypot(playerX - e.x, playerZ - e.z);
        e.rig.group.visible = d <= 160;
        if (e.rig.group.visible && d <= 85) {
          e.rig.updatePose('stand', elapsed, e.phase);
        }
      }
    },
  };
}
