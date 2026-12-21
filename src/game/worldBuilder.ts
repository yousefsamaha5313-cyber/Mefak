import * as THREE from 'three';
import { DoorStates, InteractionPrompt, LightStates, PlacedFurniture, WeatherType } from '../types';
import { ProceduralTextures } from './textures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface InteractiveSpot {
  prompt: InteractionPrompt;
  pos: THREE.Vector3;
  radius: number;
  mesh?: THREE.Object3D;
}

export interface NpcActor {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  baseX: number;
  zMin: number;
  zMax: number;
  dir: number;
  speed: number;
  phase: number;
}

export interface TrafficVehicle {
  group: THREE.Group;
  zMin: number;
  zMax: number;
  speed: number;
  dir: number;
}

export interface WorldHandles {
  worldGroup: THREE.Group;
  colliders: ColliderBox[];
  interactives: InteractiveSpot[];
  furnitureMeshes: Map<string, THREE.Object3D>;
  roomLights: {
    homeLiving: THREE.PointLight;
    homeBedroom: THREE.PointLight;
    homeKitchen: THREE.PointLight;
    workshop: THREE.PointLight;
    streetLamps: THREE.PointLight[];
  };
  doorPivots: {
    homeFront: THREE.Group;
    workshopFront: THREE.Group;
    fridge: THREE.Group;
    cabinet: THREE.Group;
    homeWindow: THREE.Group;
  };
  windowGlowMeshes: THREE.Mesh[];
  npcs: NpcActor[];
  vehicles: TrafficVehicle[];
  rainPoints: THREE.Points;
  benchRadioMount: THREE.Group;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  applyLights: (lights: LightStates) => void;
  applyDoors: (doors: DoorStates, dt: number) => void;
  applyFurniture: (placed: PlacedFurniture[]) => void;
  applyTimeAndWeather: (hour: number, minute: number, weather: WeatherType, dt: number, scene: THREE.Scene) => void;
  updateLivingWorld: (dt: number, elapsed: number) => void;
}

export function buildEgyptianWorld(
  textures: ProceduralTextures,
  isSoftwareGl: boolean
): WorldHandles {
  const worldGroup = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const interactives: InteractiveSpot[] = [];
  const furnitureMeshes = new Map<string, THREE.Object3D>();
  const windowGlowMeshes: THREE.Mesh[] = [];
  const streetLamps: THREE.PointLight[] = [];
  const npcs: NpcActor[] = [];
  const vehicles: TrafficVehicle[] = [];

  const addCollider = (cx: number, cz: number, w: number, d: number) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
    });
  };

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    collide = false,
    shadow = true
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    worldGroup.add(m);
    if (collide) addCollider(x, z, w, d);
    return m;
  };

  const addContactShadow = (x: number, z: number, sx: number, sz: number, y = 0.025) => {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sz),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
      })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, y, z);
    worldGroup.add(plane);
  };

  // Shared Materials
  const asphaltMat = new THREE.MeshStandardMaterial({ map: textures.asphalt, roughness: 0.9, metalness: 0.05 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: textures.sidewalk, roughness: 0.88, metalness: 0.02 });
  const ochreMat = new THREE.MeshStandardMaterial({ map: textures.plasterOchre, roughness: 0.85, metalness: 0.02 });
  const warmMat = new THREE.MeshStandardMaterial({ map: textures.plasterWarm, roughness: 0.84, metalness: 0.02 });
  const tealMat = new THREE.MeshStandardMaterial({ map: textures.plasterTeal, roughness: 0.82, metalness: 0.04 });
  const terraMat = new THREE.MeshStandardMaterial({ map: textures.plasterTerracotta, roughness: 0.85, metalness: 0.02 });
  const walnutMat = new THREE.MeshStandardMaterial({ map: textures.walnutWood, roughness: 0.55, metalness: 0.06 });
  const benchMat = new THREE.MeshStandardMaterial({ map: textures.workbenchWood, roughness: 0.52, metalness: 0.05 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.42, metalness: 0.82 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.12 });
  const innerWallMat = new THREE.MeshStandardMaterial({ color: 0xe7dec8, roughness: 0.9, metalness: 0.0 });
  const wsWallMat = new THREE.MeshStandardMaterial({ color: 0xc2c8cc, roughness: 0.86, metalness: 0.05 });

  // =========================================================================
  // 1. GROUND & EGYPTIAN STREET (شارع شعبي مصري)
  // =========================================================================
  // Huge sand/urban base plane so outdoor world never ends in a void
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ color: 0x9c8b70, roughness: 0.95 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = true;
  worldGroup.add(outerGround);

  // Main street asphalt running along Z (X from -4 to +4)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 92), asphaltMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, 0);
  road.receiveShadow = true;
  worldGroup.add(road);

  // East & West sidewalks
  addBox(3.4, 0.16, 92, -5.7, 0, 0, sidewalkMat, false, false);
  addBox(3.4, 0.16, 92, 5.7, 0, 0, sidewalkMat, false, false);

  // Distant Egyptian skyline blocks (atmospheric silhouette background)
  const skylineColors = [0xc9a26d, 0xb88b63, 0x8ea0a4, 0xa87654];
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 42 + (i % 3) * 7;
    const h = 11 + (i % 4) * 4.5;
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(8 + (i % 3) * 3, h, 8),
      new THREE.MeshStandardMaterial({ color: skylineColors[i % skylineColors.length], roughness: 0.9 })
    );
    b.position.set(Math.cos(angle) * dist, h / 2, Math.sin(angle) * dist);
    worldGroup.add(b);
  }

  // Iconic distant mosque minaret silhouette
  const minaret = new THREE.Group();
  minaret.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 14, 2.6), ochreMat));
  const minMid = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 6, 8), warmMat);
  minMid.position.y = 10;
  const minDome = new THREE.Mesh(new THREE.ConeGeometry(1.0, 3.8, 8), tealMat);
  minDome.position.y = 14.8;
  minaret.add(minMid, minDome);
  minaret.position.set(22, 7, -38);
  worldGroup.add(minaret);

  // Street lamps along sidewalks
  const lampPositions = [
    [-4.3, -12], [-4.3, 4], [-4.3, 20],
    [4.3, -12], [4.3, 4], [4.3, 20],
  ];
  lampPositions.forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8), darkMetalMat);
    pole.position.set(lx, 2.6, lz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.08), darkMetalMat);
    arm.position.set(lx > 0 ? lx - 0.35 : lx + 0.35, 5.15, lz);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf5a623, emissiveIntensity: 0.25 })
    );
    bulb.position.set(lx > 0 ? lx - 0.72 : lx + 0.72, 5.0, lz);
    windowGlowMeshes.push(bulb);
    worldGroup.add(pole, arm, bulb);

    if (streetLamps.length < 3) {
      const pl = new THREE.PointLight(0xffb84d, 0, 16, 1.7);
      pl.position.set(bulb.position.x, 4.7, lz);
      worldGroup.add(pl);
      streetLamps.push(pl);
    }
  });

  // Palm trees for authentic Egyptian street skyline
  const addPalmTree = (x: number, z: number) => {
    const palm = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 6.2, 8), new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.92 }));
    trunk.position.y = 3.1;
    palm.add(trunk);
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.8 });
    for (let i = 0; i < 7; i++) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.09, 2.9), frondMat);
      const a = (i / 7) * Math.PI * 2;
      f.position.set(Math.sin(a) * 1.15, 6.0, Math.cos(a) * 1.15);
      f.rotation.y = a;
      f.rotation.x = 0.42;
      palm.add(f);
    }
    palm.position.set(x, 0, z);
    worldGroup.add(palm);
  };
  addPalmTree(-8.2, -16);
  addPalmTree(8.5, 16.5);
  addPalmTree(-9.0, 22);

  // Neighboring Egyptian Apartment Buildings (West & East street walls)
  const addApartmentFacade = (x: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
    addBox(w, h, d, x, 0, z, mat, true, true);
    const faceX = x < 0 ? x + w / 2 + 0.05 : x - w / 2 - 0.05;
    for (let floor = 1; floor < Math.floor(h / 3.4); floor++) {
      const wy = floor * 3.4 + 1.4;
      for (let dz = -d * 0.3; dz <= d * 0.3 + 0.1; dz += d * 0.3) {
        const winMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          emissive: 0xf5a623,
          emissiveIntensity: 0.08,
          roughness: 0.3,
        });
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 1.1), winMat);
        win.position.set(faceX, wy, z + dz);
        windowGlowMeshes.push(win);
        worldGroup.add(win);

        // Classic Egyptian balcony railing
        const balc = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 1.6), sidewalkMat);
        balc.position.set(faceX + (x < 0 ? 0.3 : -0.3), wy - 0.72, z + dz);
        worldGroup.add(balc);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 1.6), darkMetalMat);
        rail.position.set(faceX + (x < 0 ? 0.65 : -0.65), wy - 0.35, z + dz);
        worldGroup.add(rail);
      }
    }
  };

  addApartmentFacade(-13.5, -18, 12, 13.5, 11, ochreMat);
  addApartmentFacade(-13.5, 18, 12, 12.0, 12, terraMat);
  addApartmentFacade(13.5, -18, 12, 14.0, 11, warmMat);
  addApartmentFacade(13.5, 18, 12, 12.5, 11, tealMat);

  // =========================================================================
  // 2. WEST SIDE — PLAYER HOME (X: -15.5 to -7.4, Z: -10 to +0.5)
  // =========================================================================
  const homeFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(8.1, 10.5),
    new THREE.MeshStandardMaterial({ map: textures.tileFloor, roughness: 0.7 })
  );
  homeFloor.rotation.x = -Math.PI / 2;
  homeFloor.position.set(-11.45, 0.17, -4.75);
  homeFloor.receiveShadow = true;
  worldGroup.add(homeFloor);

  // Kitchen area tile patch (north-west corner)
  const kFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 4.2),
    new THREE.MeshStandardMaterial({ map: textures.kitchenTile, roughness: 0.45 })
  );
  kFloor.rotation.x = -Math.PI / 2;
  kFloor.position.set(-13.5, 0.185, -7.8);
  kFloor.receiveShadow = true;
  worldGroup.add(kFloor);

  // Egyptian living room rug
  const baseRug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.3),
    new THREE.MeshStandardMaterial({ map: textures.egyptianRug, roughness: 0.92 })
  );
  baseRug.rotation.x = -Math.PI / 2;
  baseRug.position.set(-10.2, 0.19, -3.2);
  worldGroup.add(baseRug);

  // Home Walls (with open front door gap at X=-7.4, Z=-4.8..-3.0)
  const homeH = 3.5;
  addBox(8.2, homeH, 0.25, -11.45, 0.16, -9.95, innerWallMat, true); // North back wall
  addBox(8.2, homeH, 0.25, -11.45, 0.16, 0.45, innerWallMat, true);  // South wall
  addBox(0.25, homeH, 10.5, -15.45, 0.16, -4.75, innerWallMat, true); // West wall
  addBox(0.25, homeH, 4.9, -7.45, 0.16, -7.5, warmMat, true);        // Front north segment
  addBox(0.25, homeH, 3.6, -7.45, 0.16, -1.35, warmMat, true);       // Front south segment
  addBox(0.28, 0.9, 2.0, -7.45, 2.76, -4.05, warmMat, false);        // Door lintel

  // Upper floor above player home so from street it looks like a real Egyptian apartment building!
  addBox(8.4, 7.2, 10.8, -11.45, 3.66, -4.75, warmMat, false, true);
  // Roof slab (ceiling) inside home
  addBox(8.2, 0.2, 10.5, -11.45, 3.56, -4.75, innerWallMat, false, false);

  // Home Front Door (animated pivot!)
  const homeDoorPivot = new THREE.Group();
  homeDoorPivot.position.set(-7.45, 0.16, -3.15);
  const homeDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.55, 1.75), walnutMat);
  homeDoorLeaf.position.set(0, 1.275, -0.88);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 }));
  knob.position.set(0.1, 1.1, -1.52);
  homeDoorPivot.add(homeDoorLeaf, knob);
  worldGroup.add(homeDoorPivot);
  interactives.push({
    prompt: { id: 'door_home', labelAr: 'باب البيت', labelEn: 'Home Door', actionType: 'door_home', icon: 'door', distance: 0 },
    pos: new THREE.Vector3(-7.45, 1.2, -4.05),
    radius: 2.3,
    mesh: homeDoorPivot,
  });

  // Home Interior Light Switches
  const homeLivingLight = new THREE.PointLight(0xffdca8, 2.4, 14, 1.4);
  homeLivingLight.position.set(-10.2, 3.1, -3.0);
  worldGroup.add(homeLivingLight);
  const homeBedroomLight = new THREE.PointLight(0xffd28a, 1.8, 10, 1.4);
  homeBedroomLight.position.set(-13.8, 3.1, -1.8);
  worldGroup.add(homeBedroomLight);
  const homeKitchenLight = new THREE.PointLight(0xf1f5f9, 1.9, 10, 1.4);
  homeKitchenLight.position.set(-13.3, 3.1, -7.8);
  worldGroup.add(homeKitchenLight);

  // Light switch plaque on wall near front door
  const swPlate = addBox(0.08, 0.24, 0.16, -7.62, 1.35, -2.55, whiteMat, false, false);
  interactives.push({
    prompt: { id: 'light_home', labelAr: 'مفتاح نور البيت', labelEn: 'Living Room Light', actionType: 'light_home', icon: 'lamp', distance: 0 },
    pos: new THREE.Vector3(-7.75, 1.3, -2.55),
    radius: 2.0,
    mesh: swPlate,
  });

  // --- KITCHEN (NW corner of home) ---
  // Refrigerator with animated door
  const fridgeBase = addBox(0.92, 1.95, 0.84, -14.75, 0.18, -9.2, whiteMat, true);
  const fridgeDoorPivot = new THREE.Group();
  fridgeDoorPivot.position.set(-14.29, 0.18, -8.78);
  const fridgeDoor = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.08), whiteMat);
  fridgeDoor.position.set(-0.45, 0.96, 0.04);
  const fridgeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.09), darkMetalMat);
  fridgeHandle.position.set(-0.12, 1.15, 0.11);
  fridgeDoorPivot.add(fridgeDoor, fridgeHandle);
  worldGroup.add(fridgeDoorPivot);
  interactives.push({
    prompt: { id: 'fridge', labelAr: 'التلاجة والمقادير', labelEn: 'Refrigerator & Food', actionType: 'fridge', icon: 'fridge', distance: 0 },
    pos: new THREE.Vector3(-14.5, 1.1, -8.4),
    radius: 2.3,
    mesh: fridgeBase,
  });

  // Kitchen counter + animated cabinet doors
  addBox(2.4, 0.9, 0.78, -12.6, 0.18, -9.35, benchMat, true);
  const counterTop = addBox(2.46, 0.08, 0.84, -12.6, 1.08, -9.35, whiteMat, false, false);
  const cabinetDoorPivot = new THREE.Group();
  cabinetDoorPivot.position.set(-13.15, 0.24, -8.94);
  const cabLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.74, 0.06), walnutMat);
  cabLeaf.position.set(0.48, 0.37, 0);
  const cabKnob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 }));
  cabKnob.position.set(0.84, 0.48, 0.05);
  cabinetDoorPivot.add(cabLeaf, cabKnob);
  worldGroup.add(cabinetDoorPivot);

  // Stove with 4 burners
  const stove = addBox(0.92, 0.92, 0.78, -10.85, 0.18, -9.35, darkMetalMat, true);
  for (let bx = -0.22; bx <= 0.23; bx += 0.44) {
    for (let bz = -0.18; bz <= 0.19; bz += 0.36) {
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      burner.position.set(-10.85 + bx, 1.12, -9.35 + bz);
      worldGroup.add(burner);
    }
  }
  interactives.push({
    prompt: { id: 'stove', labelAr: 'البوتاجاز والطبخ', labelEn: 'Stove & Cooking', actionType: 'stove', icon: 'stove', distance: 0 },
    pos: new THREE.Vector3(-10.85, 1.0, -8.7),
    radius: 2.3,
    mesh: stove,
  });
  interactives.push({
    prompt: { id: 'cabinet', labelAr: 'دولاب المطبخ', labelEn: 'Kitchen Cabinet', actionType: 'cabinet', icon: 'cabinet', distance: 0 },
    pos: new THREE.Vector3(-12.6, 1.1, -8.7),
    radius: 2.1,
    mesh: counterTop,
  });

  // Animated Home Window facing the street
  const winPivot = new THREE.Group();
  winPivot.position.set(-7.58, 1.65, -6.2);
  const winShutter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.95), tealMat);
  winShutter.position.set(0, 0, 0.475);
  winPivot.add(winShutter);
  worldGroup.add(winPivot);
  interactives.push({
    prompt: { id: 'window_home', labelAr: 'شباك الصالة (افتح/اقفل)', labelEn: 'Living Room Window', actionType: 'window_home', icon: 'door', distance: 0 },
    pos: new THREE.Vector3(-7.9, 1.4, -5.8),
    radius: 2.1,
    mesh: winPivot,
  });

  // Dining table
  addContactShadow(-12.2, -6.4, 1.7, 1.2, 0.19);
  const diningTop = addBox(1.45, 0.08, 0.95, -12.2, 0.92, -6.4, walnutMat, true);
  addBox(0.1, 0.74, 0.1, -12.82, 0.18, -6.78, walnutMat, false);
  addBox(0.1, 0.74, 0.1, -11.58, 0.18, -6.78, walnutMat, false);
  addBox(0.1, 0.74, 0.1, -12.82, 0.18, -6.02, walnutMat, false);
  addBox(0.1, 0.74, 0.1, -11.58, 0.18, -6.02, walnutMat, false);
  interactives.push({
    prompt: { id: 'dining', labelAr: 'السفرة (أكل وشرب)', labelEn: 'Dining Table', actionType: 'dining', icon: 'dining', distance: 0 },
    pos: new THREE.Vector3(-12.2, 0.9, -6.4),
    radius: 2.1,
    mesh: diningTop,
  });

  // --- BEDROOM (SW corner of home) ---
  const bedFrame = addBox(1.75, 0.38, 2.25, -14.15, 0.18, -1.25, walnutMat, true);
  addBox(1.62, 0.2, 2.08, -14.15, 0.56, -1.25, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 }));
  addBox(1.64, 0.12, 1.25, -14.15, 0.76, -1.62, new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 }));
  addBox(0.75, 0.16, 0.45, -14.15, 0.76, -0.48, whiteMat);
  interactives.push({
    prompt: { id: 'bed', labelAr: 'السرير (نوم وراحة)', labelEn: 'Bed (Sleep)', actionType: 'bed', icon: 'bed', distance: 0 },
    pos: new THREE.Vector3(-13.7, 0.75, -1.3),
    radius: 2.4,
    mesh: bedFrame,
  });

  // Separate bedroom light switch plaque
  const bedSw = addBox(0.08, 0.24, 0.16, -15.28, 1.35, -2.9, whiteMat, false, false);
  interactives.push({
    prompt: { id: 'light_bedroom', labelAr: 'مفتاح نور الأوضة', labelEn: 'Bedroom Light Switch', actionType: 'light_bedroom', icon: 'lamp', distance: 0 },
    pos: new THREE.Vector3(-14.7, 1.3, -2.9),
    radius: 1.9,
    mesh: bedSw,
  });

  // --- BATHROOM SINK CORNER (West center) ---
  const sink = addBox(0.68, 0.88, 0.52, -14.95, 0.18, -4.6, whiteMat, true);
  interactives.push({
    prompt: { id: 'bathroom', labelAr: 'الحمام (اغسل وشك)', labelEn: 'Bathroom Sink', actionType: 'bathroom', icon: 'water', distance: 0 },
    pos: new THREE.Vector3(-14.6, 1.0, -4.6),
    radius: 2.0,
    mesh: sink,
  });

  // --- LIVING ROOM (East side inside home) ---
  const sofaSeat = addBox(2.2, 0.44, 0.88, -10.2, 0.18, -0.85, new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.88 }), true);
  addBox(2.2, 0.56, 0.22, -10.2, 0.62, -0.52, new THREE.MeshStandardMaterial({ color: 0x6b2510, roughness: 0.9 }));
  interactives.push({
    prompt: { id: 'sofa', labelAr: 'الكنبة (ريّح شوية)', labelEn: 'Sofa (Rest)', actionType: 'sofa', icon: 'sofa', distance: 0 },
    pos: new THREE.Vector3(-10.2, 0.65, -1.2),
    radius: 2.2,
    mesh: sofaSeat,
  });

  // Coffee table in living room
  addBox(1.15, 0.4, 0.65, -10.2, 0.18, -2.55, walnutMat, true);

  // Living room TV console
  addBox(1.5, 0.52, 0.45, -10.2, 0.18, -4.45, darkMetalMat, true);
  const tvScreen = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.7, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x1d4ed8, emissiveIntensity: 0.28, roughness: 0.2 })
  );
  tvScreen.position.set(-10.2, 1.12, -4.45);
  worldGroup.add(tvScreen);
  windowGlowMeshes.push(tvScreen);
  interactives.push({
    prompt: { id: 'tv', labelAr: 'التلفزيون', labelEn: 'Television', actionType: 'tv', icon: 'tv', distance: 0 },
    pos: new THREE.Vector3(-10.2, 1.0, -3.7),
    radius: 2.2,
    mesh: tvScreen,
  });

  // =========================================================================
  // 3. EAST SIDE — ELECTRONICS WORKSHOP "ورشة مِفَك" (X: +7.4 to +15.4, Z: -9.5 to -0.5)
  // =========================================================================
  const wsFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(8.0, 9.0),
    new THREE.MeshStandardMaterial({ map: textures.workshopFloor, roughness: 0.85 })
  );
  wsFloor.rotation.x = -Math.PI / 2;
  wsFloor.position.set(11.4, 0.17, -5.0);
  wsFloor.receiveShadow = true;
  worldGroup.add(wsFloor);

  // Workshop walls (front door gap facing West toward street at X=+7.4, Z=-6.0..-4.0)
  addBox(8.0, homeH, 0.25, 11.4, 0.16, -9.5, wsWallMat, true); // North
  addBox(8.0, homeH, 0.25, 11.4, 0.16, -0.5, wsWallMat, true); // South
  addBox(0.25, homeH, 9.0, 15.4, 0.16, -5.0, wsWallMat, true); // East
  addBox(0.25, homeH, 3.6, 7.4, 0.16, -7.75, tealMat, true);   // Front north
  addBox(0.25, homeH, 3.6, 7.4, 0.16, -2.25, tealMat, true);   // Front south
  addBox(0.28, 0.9, 2.0, 7.4, 2.76, -5.0, tealMat, false);     // Door lintel
  addBox(8.2, 7.2, 9.2, 11.4, 3.66, -5.0, ochreMat, false, true); // Floors above workshop
  addBox(8.0, 0.2, 9.0, 11.4, 3.56, -5.0, wsWallMat, false, false); // Ceiling

  // Workshop Arabic shop sign above door
  const wsSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.15, 4.4),
    new THREE.MeshStandardMaterial({ map: textures.signWorkshop, roughness: 0.4 })
  );
  wsSign.position.set(7.1, 3.55, -5.0);
  worldGroup.add(wsSign);

  // Workshop Front Door
  const wsDoorPivot = new THREE.Group();
  wsDoorPivot.position.set(7.4, 0.16, -5.9);
  const wsDoorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 2.55, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.5, metalness: 0.4 })
  );
  wsDoorLeaf.position.set(0, 1.275, 0.9);
  wsDoorPivot.add(wsDoorLeaf);
  worldGroup.add(wsDoorPivot);
  interactives.push({
    prompt: { id: 'door_workshop', labelAr: 'باب الورشة', labelEn: 'Workshop Door', actionType: 'door_workshop', icon: 'door', distance: 0 },
    pos: new THREE.Vector3(7.4, 1.2, -5.0),
    radius: 2.3,
    mesh: wsDoorPivot,
  });

  // Workshop Lighting
  const workshopLight = new THREE.PointLight(0xfff1d6, 2.8, 16, 1.3);
  workshopLight.position.set(11.6, 3.1, -5.0);
  worldGroup.add(workshopLight);

  // Workshop light switch
  const wsSw = addBox(0.08, 0.24, 0.16, 7.6, 1.35, -3.5, whiteMat, false, false);
  interactives.push({
    prompt: { id: 'light_workshop', labelAr: 'مفتاح نور الورشة', labelEn: 'Workshop Light', actionType: 'light_workshop', icon: 'lamp', distance: 0 },
    pos: new THREE.Vector3(7.8, 1.3, -3.5),
    radius: 2.0,
    mesh: wsSw,
  });

  // Wooden Repair Workbench (Hero spot in Workshop!)
  const bench = addBox(1.4, 0.12, 3.4, 13.7, 0.98, -5.0, benchMat, true);
  addBox(0.12, 0.82, 0.12, 13.1, 0.18, -6.55, darkMetalMat);
  addBox(0.12, 0.82, 0.12, 14.3, 0.18, -6.55, darkMetalMat);
  addBox(0.12, 0.82, 0.12, 13.1, 0.18, -3.45, darkMetalMat);
  addBox(0.12, 0.82, 0.12, 14.3, 0.18, -3.45, darkMetalMat);

  // Repair mat on workbench
  const repairMat = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.02, 1.45),
    new THREE.MeshStandardMaterial({ color: 0x164e63, roughness: 0.72 })
  );
  repairMat.position.set(13.65, 1.11, -5.0);
  worldGroup.add(repairMat);

  // Mount for the Hero 3D Vintage Radio!
  const benchRadioMount = new THREE.Group();
  benchRadioMount.position.set(13.65, 1.39, -5.0);
  benchRadioMount.rotation.y = -Math.PI / 2;
  benchRadioMount.scale.setScalar(0.5);
  worldGroup.add(benchRadioMount);

  // Spare parts shelf behind workbench
  addBox(0.55, 2.1, 2.8, 15.0, 0.18, -5.0, darkMetalMat, true);
  for (let sy = 0.7; sy <= 1.9; sy += 0.55) {
    addBox(0.52, 0.05, 2.7, 14.96, sy, -5.0, benchMat, false, false);
    for (let sz = -6.0; sz <= -4.0; sz += 0.45) {
      addBox(0.32, 0.22, 0.3, 14.94, sy + 0.05, sz, new THREE.MeshStandardMaterial({ color: sz > -5 ? 0xd97706 : 0x1d4ed8, roughness: 0.5 }), false, false);
    }
  }

  // Tool props on bench (screwdriver + multimeter silhouette)
  const benchMeter = addBox(0.24, 0.06, 0.34, 13.55, 1.1, -6.1, new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }), false, false);
  benchMeter.rotation.y = 0.2;

  interactives.push({
    prompt: { id: 'workbench', labelAr: 'تربيزة التصليح (الراديو)', labelEn: 'Repair Workbench (Radio)', actionType: 'workbench', icon: 'wrench', distance: 0 },
    pos: new THREE.Vector3(12.9, 1.1, -5.0),
    radius: 2.5,
    mesh: bench,
  });

  // Screw drawers on side wall
  const drawer = addBox(1.8, 1.0, 0.65, 11.4, 0.18, -8.9, darkMetalMat, true);
  interactives.push({
    prompt: { id: 'parts_drawer', labelAr: 'أدراج قطع الغيار والشنطة', labelEn: 'Parts Drawer & Inventory', actionType: 'parts_drawer', icon: 'cabinet', distance: 0 },
    pos: new THREE.Vector3(11.4, 1.0, -8.2),
    radius: 2.1,
    mesh: drawer,
  });

  // =========================================================================
  // 4. STREET SHOPS — COFFEE SHOP (قهوة المعلم) & GROCERY (بقالة البركة) & BAKERY
  // =========================================================================
  // Coffee Shop "قهوة المعلم" (East sidewalk, south of Workshop Z: +1.5 to +9.5)
  addBox(4.8, 3.6, 8.0, 9.8, 0.16, 5.5, terraMat, true);
  const ahwaSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.1, 4.8),
    new THREE.MeshStandardMaterial({ map: textures.signAhwa, roughness: 0.45 })
  );
  ahwaSign.position.set(7.32, 3.35, 5.5);
  worldGroup.add(ahwaSign);

  // Striped red/cream awning over ahwa outdoor tables
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.12, 7.6),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 })
  );
  awning.position.set(6.2, 2.75, 5.5);
  awning.rotation.z = -0.18;
  worldGroup.add(awning);

  // Classic Ahwa outdoor round tables & chairs
  [3.4, 5.6, 7.8].forEach((tz) => {
    const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45, metalness: 0.3 }));
    tTop.position.set(5.9, 0.9, tz);
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.72, 10), darkMetalMat);
    tLeg.position.set(5.9, 0.52, tz);
    worldGroup.add(tTop, tLeg);
    // Two little stools
    [-0.65, 0.65].forEach((dz) => {
      addBox(0.38, 0.46, 0.38, 5.9, 0.16, tz + dz, walnutMat, false, false);
    });
  });
  interactives.push({
    prompt: { id: 'ahwa', labelAr: 'قهوة المعلم (اطلب شاي وقهوة)', labelEn: "El-Moallem's Coffee Shop", actionType: 'ahwa', icon: 'coffee', distance: 0 },
    pos: new THREE.Vector3(5.8, 1.0, 5.5),
    radius: 3.0,
  });

  // Grocery Shop "بقالة البركة" (West sidewalk, south of Home Z: +2.0 to +10.0)
  addBox(5.2, 3.8, 7.6, -10.0, 0.16, 6.0, ochreMat, true);
  const grocSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.1, 4.6),
    new THREE.MeshStandardMaterial({ map: textures.signGrocery, roughness: 0.45 })
  );
  grocSign.position.set(-7.32, 3.45, 6.0);
  worldGroup.add(grocSign);
  interactives.push({
    prompt: { id: 'grocery', labelAr: 'بقالة البركة (اطلب ده)', labelEn: 'El-Baraka Grocery (Store)', actionType: 'grocery', icon: 'store', distance: 0 },
    pos: new THREE.Vector3(-6.2, 1.0, 6.0),
    radius: 2.9,
  });

  // Bakery "فرن بلدي" next to grocery
  addBox(5.0, 3.4, 4.2, -10.0, 0.16, -12.8, warmMat, true);
  const bakSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.95, 3.4),
    new THREE.MeshStandardMaterial({ map: textures.signBakery, roughness: 0.5 })
  );
  bakSign.position.set(-7.42, 3.1, -12.8);
  worldGroup.add(bakSign);

  // Wooden street vendor cart (عربية فول/فاكهة)
  const cart = new THREE.Group();
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 1.85), walnutMat);
  cBody.position.y = 0.72;
  const cPot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.36, 14), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.25 }));
  cPot.position.set(0, 1.28, -0.3);
  [-0.56, 0.56].forEach((wx) => {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 14), darkMetalMat);
    wh.rotation.z = Math.PI / 2;
    wh.position.set(wx, 0.32, 0);
    cart.add(wh);
  });
  cart.add(cBody, cPot);
  cart.position.set(-4.6, 0.16, 10.6);
  worldGroup.add(cart);
  addCollider(-4.6, 10.6, 1.3, 2.0);
  interactives.push({
    prompt: { id: 'street_vendor', labelAr: 'عربية الفول (أكل سريع)', labelEn: 'Street Foul Cart', actionType: 'street_vendor', icon: 'beans', distance: 0 },
    pos: new THREE.Vector3(-4.2, 0.9, 10.6),
    radius: 2.4,
    mesh: cart,
  });

  // =========================================================================
  // 5. BUYABLE & PLACEABLE FURNITURE ("اطلب ده" real 3D unlocks!)
  // =========================================================================
  const regFurn = (id: string, obj: THREE.Object3D) => {
    obj.visible = false;
    worldGroup.add(obj);
    furnitureMeshes.set(id, obj);
  };

  // Living extra sofa
  const fSofa = new THREE.Group();
  const fs1 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.44, 1.9), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.78 }));
  fs1.position.y = 0.22;
  const fs2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 1.9), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.85 }));
  fs2.position.set(-0.33, 0.6, 0);
  fSofa.add(fs1, fs2);
  fSofa.position.set(-12.2, 0.18, -3.2);
  regFurn('furn_sofa_classic', fSofa);

  // Leather armchair
  const fChair = new THREE.Group();
  const fc1 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.82), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.45 }));
  fc1.position.y = 0.21;
  const fc2 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.52, 0.2), new THREE.MeshStandardMaterial({ color: 0x6b2410, roughness: 0.5 }));
  fc2.position.set(0, 0.58, 0.31);
  fChair.add(fc1, fc2);
  fChair.position.set(-8.6, 0.18, -1.8);
  regFurn('furn_armchair', fChair);

  // Floor lamp
  const fLamp = new THREE.Group();
  const flPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.75, 10), darkMetalMat);
  flPole.position.y = 0.875;
  const flShade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.38, 16), new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.85, roughness: 0.6 }));
  flShade.position.y = 1.78;
  fLamp.add(flPole, flShade);
  fLamp.position.set(-8.4, 0.18, -0.9);
  regFurn('furn_lamp_floor', fLamp);

  // Display shelf
  const fShelf = new THREE.Group();
  const fshMain = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.0, 1.6), walnutMat);
  fshMain.position.y = 1.0;
  fShelf.add(fshMain);
  fShelf.position.set(-8.2, 0.18, -7.8);
  regFurn('furn_shelf_decor', fShelf);

  // Kilim rug upgrade
  const fRug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 2.9),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, map: textures.egyptianRug, roughness: 0.9 })
  );
  fRug.rotation.x = -Math.PI / 2;
  fRug.position.set(-10.2, 0.2, -3.2);
  regFurn('furn_rug_egypt', fRug);

  // Potted plant
  const fPlant = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 12), terraMat);
  pot.position.y = 0.21;
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 }));
  leaf.position.y = 0.7;
  fPlant.add(pot, leaf);
  fPlant.position.set(-8.3, 0.18, -5.6);
  regFurn('furn_plant', fPlant);

  // Workshop storage cabinet
  const fWsCab = new THREE.Group();
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.85, 0.7), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 }));
  cabBody.position.y = 0.925;
  fWsCab.add(cabBody);
  fWsCab.position.set(14.5, 0.18, -1.7);
  regFurn('furn_ws_cabinet', fWsCab);

  // Workshop LED bench lamp
  const fWsLamp = new THREE.Group();
  const wArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), darkMetalMat);
  wArm.position.y = 0.36;
  const wHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.42), new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 1.2 }));
  wHead.position.set(-0.18, 0.72, 0);
  fWsLamp.add(wArm, wHead);
  fWsLamp.position.set(14.1, 1.1, -4.1);
  regFurn('furn_ws_lamp', fWsLamp);

  // New Buyable Furniture & Workshop Upgrades
  const fBedDeluxe = new THREE.Group();
  const bdBase = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.52, 2.38), new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.45 }));
  bdBase.position.y = 0.26;
  const bdBlanket = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.16, 1.4), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.85 }));
  bdBlanket.position.set(0, 0.58, -0.35);
  fBedDeluxe.add(bdBase, bdBlanket);
  fBedDeluxe.position.set(-14.15, 0.18, -1.25);
  regFurn('furn_bed_deluxe', fBedDeluxe);

  const fChairs = new THREE.Group();
  [-1.0, 1.0].forEach((dx) => {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.45), walnutMat);
    ch.position.set(-12.2 + dx, 0.42, -6.4);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.45), walnutMat);
    back.position.set(-12.2 + dx * 1.18, 0.84, -6.4);
    fChairs.add(ch, back);
  });
  regFurn('furn_dining_table', fChairs);

  const fArt = new THREE.Group();
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 1.65), new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.5, roughness: 0.35 }));
  const artCanvas = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.85, 1.45), new THREE.MeshStandardMaterial({ map: textures.egyptianRug, roughness: 0.6 }));
  fArt.add(artFrame, artCanvas);
  fArt.position.set(-15.26, 2.05, -4.2);
  regFurn('furn_wall_art', fArt);

  const fToolbox = new THREE.Group();
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.32), new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.55, roughness: 0.35 }));
  tb.position.y = 0.15;
  fToolbox.add(tb);
  fToolbox.position.set(13.6, 1.1, -3.7);
  regFurn('furn_ws_toolbox', fToolbox);

  const fPsu = new THREE.Group();
  const psuBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.46), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4, metalness: 0.35 }));
  psuBody.position.y = 0.14;
  const psuScreen = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 0.18), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.9 }));
  psuScreen.position.set(-0.22, 0.18, 0);
  fPsu.add(psuBody, psuScreen);
  fPsu.position.set(13.85, 1.1, -6.0);
  regFurn('furn_ws_bench_pro', fPsu);

  // Overhead Egyptian festival string lights across the street
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.85 });
  [-10, -2, 6, 14].forEach((sz) => {
    for (let i = -3; i <= 3; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), bulbMat);
      const sag = Math.cos((i / 3) * (Math.PI / 2)) * 0.55;
      b.position.set(i * 2.1, 6.2 - sag, sz);
      worldGroup.add(b);
    }
  });

  // =========================================================================
  // 6. LIVING NEIGHBORS (NPCs) & PASSING EGYPTIAN TRAFFIC
  // =========================================================================
  const makeNpc = (shirtColor: number, x: number, z: number, zMin: number, zMax: number, speed: number) => {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb98258, roughness: 0.7 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.85 });
    const pantMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 0.2), pantMat);
    leftLeg.position.set(-0.12, 0.375, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 0.2), pantMat);
    rightLeg.position.set(0.12, 0.375, 0);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.26), shirtMat);
    torso.position.set(0, 1.09, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), skinMat);
    head.position.set(0, 1.62, 0);
    g.add(leftLeg, rightLeg, torso, head);
    g.position.set(x, 0.16, z);
    worldGroup.add(g);
    npcs.push({ group: g, leftLeg, rightLeg, baseX: x, zMin, zMax, dir: 1, speed, phase: Math.random() * 6.28 });
  };

  makeNpc(0x1d4ed8, -5.2, -2, -20, 18, 1.35);
  makeNpc(0xb45309, 5.1, 4, -18, 18, 1.15);
  makeNpc(0x047857, -5.6, 12, -16, 20, 1.0);
  makeNpc(0x7c2d12, 4.9, -10, -22, 16, 1.45);

  // Simple composite Egyptian microbus / sedan / parked cars
  const makeCar = (colorHex: number, x: number, z: number, moving: boolean, dir = 1, speed = 4.5) => {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.55 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 3.8), paint);
    body.position.y = 0.64;
    body.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.62, 1.95), paint);
    cabin.position.set(0, 1.26, -0.15);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 2.02), glass);
    wind.position.set(0, 1.24, -0.15);
    g.add(body, cabin, wind);

    // 4 wheels
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    [[-0.86, 1.15], [0.86, 1.15], [-0.86, -1.15], [0.86, -1.15]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.32, wz);
      g.add(w);
    });

    // Headlights
    const hlMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfbbf24, emissiveIntensity: 0.6 });
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), hlMat);
    hlL.position.set(-0.56, 0.68, dir > 0 ? 1.9 : -1.9);
    const hlR = hlL.clone();
    hlR.position.x = 0.56;
    g.add(hlL, hlR);

    g.position.set(x, 0, z);
    if (dir < 0) g.rotation.y = Math.PI;
    worldGroup.add(g);
    if (moving) {
      vehicles.push({ group: g, zMin: -44, zMax: 44, speed, dir });
    } else {
      addCollider(x, z, 1.9, 4.0);
    }
  };

  makeCar(0xd97706, -1.95, -18, true, 1, 5.2);   // Classic taxi amber-yellow
  makeCar(0x1e40af, 1.95, 22, true, -1, 4.6);    // Blue sedan
  makeCar(0xe5e7eb, -3.1, -13.5, false, 1, 0);   // Parked white car on edge

  // Classic Egyptian Tok-Tok / Motorcycle passing through the street
  const makeTokTok = (x: number, z: number, dir: number, speed: number) => {
    const g = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 1.85), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
    chassis.position.y = 0.48;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 1.75), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 }));
    canopy.position.set(0, 1.48, -0.05);
    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.68, 0.25), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5 }));
    frontPost.position.set(0, 1.05, 0.72);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 1.0 }));
    hl.position.set(0, 0.75, 0.95);
    g.add(chassis, canopy, frontPost, hl);
    g.position.set(x, 0, z);
    if (dir < 0) g.rotation.y = Math.PI;
    worldGroup.add(g);
    vehicles.push({ group: g, zMin: -44, zMax: 44, speed, dir });
  };
  makeTokTok(0.45, -8, 1, 6.1);

  // Standing Street Vendor beside Foul Cart & Ahwa Waiter
  makeNpc(0x991b1b, -5.5, 10.6, 10.4, 10.8, 0.08);
  makeNpc(0xf59e0b, 6.6, 5.5, 5.0, 6.2, 0.22);

  // =========================================================================
  // 7. RAIN WEATHER PARTICLE SYSTEM
  // =========================================================================
  const rainCount = isSoftwareGl ? 300 : 750;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 42;
    rainPos[i * 3 + 1] = Math.random() * 18;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 42;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainPoints = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({ color: 0x93c5fd, size: 0.14, transparent: true, opacity: 0.65 })
  );
  rainPoints.visible = false;
  worldGroup.add(rainPoints);

  // =========================================================================
  // 8. LIGHTING RIG (Warm Sun Key + Cool Hemisphere Fill)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0xc2dcff, 0x7b5c3e, 0.78);
  worldGroup.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff0cc, 1.9);
  sunLight.position.set(16, 28, 12);
  sunLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.camera.left = -26;
    sunLight.shadow.camera.right = 26;
    sunLight.shadow.camera.top = 26;
    sunLight.shadow.camera.bottom = -26;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
  }
  worldGroup.add(sunLight);

  const skyColor = new THREE.Color();
  const dayCol = new THREE.Color(0x88b4dc);
  const sunsetCol = new THREE.Color(0xd98a5f);
  const nightCol = new THREE.Color(0x0c1b33);
  const rainCol = new THREE.Color(0x4a5b6e);

  return {
    worldGroup,
    colliders,
    interactives,
    furnitureMeshes,
    roomLights: {
      homeLiving: homeLivingLight,
      homeBedroom: homeBedroomLight,
      homeKitchen: homeKitchenLight,
      workshop: workshopLight,
      streetLamps,
    },
    doorPivots: {
      homeFront: homeDoorPivot,
      workshopFront: wsDoorPivot,
      fridge: fridgeDoorPivot,
      cabinet: cabinetDoorPivot,
      homeWindow: winPivot,
    },
    windowGlowMeshes,
    npcs,
    vehicles,
    rainPoints,
    benchRadioMount,
    sunLight,
    hemiLight,
    applyLights: (lights: LightStates) => {
      homeLivingLight.intensity = lights.homeLiving ? 2.6 : 0.12;
      homeBedroomLight.intensity = lights.homeBedroom ? 1.8 : 0.08;
      homeKitchenLight.intensity = lights.homeKitchen ? 1.9 : 0.08;
      workshopLight.intensity = lights.workshop ? 2.9 : 0.18;
    },
    applyDoors: (doors: DoorStates, dt: number) => {
      homeDoorPivot.rotation.y = THREE.MathUtils.damp(homeDoorPivot.rotation.y, doors.homeFront ? 1.45 : 0, 6, dt);
      wsDoorPivot.rotation.y = THREE.MathUtils.damp(wsDoorPivot.rotation.y, doors.workshopFront ? -1.45 : 0, 6, dt);
      fridgeDoorPivot.rotation.y = THREE.MathUtils.damp(fridgeDoorPivot.rotation.y, doors.fridge ? -1.35 : 0, 7, dt);
      cabinetDoorPivot.rotation.y = THREE.MathUtils.damp(cabinetDoorPivot.rotation.y, doors.cabinet ? -1.35 : 0, 7, dt);
      winPivot.rotation.y = THREE.MathUtils.damp(winPivot.rotation.y, doors.homeWindow ? -1.25 : 0, 6, dt);
    },
    applyFurniture: (placed: PlacedFurniture[]) => {
      furnitureMeshes.forEach((mesh) => {
        mesh.visible = false;
      });
      placed.forEach((p) => {
        if (p.placed) {
          const m = furnitureMeshes.get(p.itemId);
          if (m) m.visible = true;
        }
      });
    },
    applyTimeAndWeather: (hour: number, minute: number, weather: WeatherType, dt: number, scene: THREE.Scene) => {
      const t = hour + minute / 60;
      const isNight = t < 6 || t > 19.2;
      const isSunset = (t >= 16.8 && t <= 19.2) || (t >= 5.5 && t <= 7.2);

      if (weather === 'rainy') {
        skyColor.copy(rainCol);
        rainPoints.visible = true;
        const arr = rainPoints.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < arr.count; i++) {
          let y = arr.getY(i) - 16 * dt;
          if (y < 0) y = 18;
          arr.setY(i, y);
        }
        arr.needsUpdate = true;
      } else {
        rainPoints.visible = false;
        if (isNight) skyColor.copy(nightCol);
        else if (isSunset) skyColor.copy(sunsetCol);
        else skyColor.copy(dayCol);
      }

      if (weather === 'dusty') {
        skyColor.lerp(new THREE.Color(0xc4a47a), 0.55);
      } else if (weather === 'cloudy') {
        skyColor.lerp(new THREE.Color(0x8899aa), 0.45);
      }

      scene.background = skyColor.clone();
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(skyColor);
        scene.fog.density = weather === 'dusty' ? 0.032 : weather === 'rainy' ? 0.025 : 0.014;
      }

      // Sun arc & intensity
      const sunAngle = ((t - 6) / 12) * Math.PI;
      sunLight.position.set(Math.cos(sunAngle) * 28, Math.max(4, Math.sin(sunAngle) * 32), 12);
      const dayFactor = isNight ? 0.25 : weather === 'rainy' ? 0.55 : isSunset ? 0.85 : 1.0;
      sunLight.intensity = 1.95 * dayFactor;
      sunLight.color.setHex(isNight ? 0x6b8fd4 : isSunset ? 0xffa65c : 0xfff0cc);
      hemiLight.intensity = isNight ? 0.34 : 0.78;

      // Street lamps turn on at dusk/night
      streetLamps.forEach((pl) => {
        pl.intensity = isNight || weather === 'rainy' ? 3.2 : 0;
      });
      windowGlowMeshes.forEach((wm) => {
        const m = wm.material as THREE.MeshStandardMaterial;
        if (m && m.emissive) m.emissiveIntensity = isNight ? 0.95 : 0.1;
      });
    },
    updateLivingWorld: (dt: number, elapsed: number) => {
      npcs.forEach((n) => {
        n.group.position.z += n.dir * n.speed * dt;
        if (n.group.position.z > n.zMax) n.dir = -1;
        if (n.group.position.z < n.zMin) n.dir = 1;
        n.group.rotation.y = n.dir > 0 ? 0 : Math.PI;
        const swing = Math.sin(elapsed * 6.5 + n.phase) * 0.42;
        n.leftLeg.rotation.x = swing;
        n.rightLeg.rotation.x = -swing;
      });
      vehicles.forEach((v) => {
        v.group.position.z += v.dir * v.speed * dt;
        if (v.dir > 0 && v.group.position.z > v.zMax) v.group.position.z = v.zMin;
        if (v.dir < 0 && v.group.position.z < v.zMin) v.group.position.z = v.zMax;
      });
    },
  };
}
