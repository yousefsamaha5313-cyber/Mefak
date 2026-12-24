import * as THREE from 'three';
import { DoorStates, InteractionPrompt, LightStates, PlacedFurniture, WeatherType } from '../types';
import { ProceduralTextures } from './textures';
import {
  buildCoffeeShop,
  buildEgyptianBuilding,
  buildRooftopDetails,
  buildWindowBay,
  createArchSharedMats,
} from './assets/buildings';
import { ArticulatedHumanRig, createHumanModel, HumanPose } from './assets/humanModel';
import { buildDatePalm, buildFoulCart, buildMotorbike, buildSedanCar, buildTokTok } from './assets/vehicles';
import {
  buildBathroomVanity,
  buildBed,
  buildDiningTable,
  buildGasStove,
  buildKitchenCounter,
  buildRefrigerator,
  buildSofa,
  buildWorkshopBench,
  createHomeFurnitureMats,
} from './assets/furniture';
import { buildIsmailiaCityExpansion } from './cityExpansion';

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
  rig: ArticulatedHumanRig;
  pose: HumanPose;
  baseX: number;
  zMin: number;
  zMax: number;
  dir: number;
  speed: number;
  phase: number;
  stationary: boolean;
}

export interface TrafficVehicle {
  group: THREE.Group;
  axis: 'z' | 'x';
  posMin: number;
  posMax: number;
  speed: number;
  baseSpeed: number;
  dir: number;
  halfW: number;
  halfD: number;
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
  waypointBeacon: THREE.Group;
  asphaltMat: THREE.MeshStandardMaterial;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  applyLights: (lights: LightStates) => void;
  applyDoors: (doors: DoorStates, dt: number) => void;
  applyFurniture: (placed: PlacedFurniture[]) => void;
  applyTimeAndWeather: (hour: number, minute: number, weather: WeatherType, dt: number, scene: THREE.Scene) => void;
  updateLivingWorld: (dt: number, elapsed: number, blockedRects?: ColliderBox[], playerX?: number, playerZ?: number) => void;
  setGraphicsOverrides?: (opts: { cloudQuality?: 'low' | 'high'; reflectionsEnabled?: boolean }) => void;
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

  const archMats = createArchSharedMats(textures);
  const furnMats = createHomeFurnitureMats(textures);

  const addCollider = (cx: number, cz: number, w: number, d: number) => {
    colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });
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
        opacity: 0.48,
      })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, y, z);
    worldGroup.add(plane);
  };

  // Shared PBR Plasters with Normal & Roughness maps (zero flat colors!)
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    normalMap: textures.asphaltNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.asphaltRough,
    roughness: 0.94,
    metalness: 0.04,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    normalMap: textures.sidewalkNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.9,
    metalness: 0.02,
  });
  const ochreMat = new THREE.MeshStandardMaterial({
    map: textures.plasterOchre,
    normalMap: textures.plasterNormal,
    roughnessMap: textures.plasterRough,
    roughness: 0.88,
    metalness: 0.02,
  });
  const warmMat = new THREE.MeshStandardMaterial({
    map: textures.plasterWarm,
    normalMap: textures.plasterNormal,
    roughnessMap: textures.plasterRough,
    roughness: 0.86,
    metalness: 0.02,
  });
  const tealMat = new THREE.MeshStandardMaterial({
    map: textures.plasterTeal,
    normalMap: textures.plasterNormal,
    roughnessMap: textures.plasterRough,
    roughness: 0.85,
    metalness: 0.04,
  });
  const terraMat = new THREE.MeshStandardMaterial({
    map: textures.plasterTerracotta,
    normalMap: textures.plasterNormal,
    roughnessMap: textures.plasterRough,
    roughness: 0.88,
    metalness: 0.02,
  });
  const curbMat = new THREE.MeshStandardMaterial({ map: textures.curbStripe, roughness: 0.85 });
  const innerWallMat = new THREE.MeshStandardMaterial({
    map: textures.plasterWarm,
    color: 0xf4ead8,
    normalMap: textures.plasterNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.9,
  });
  const wsWallMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    color: 0xbac0c4,
    normalMap: textures.sidewalkNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.86,
  });

  // =========================================================================
  // 0. ATMOSPHERIC SKY DOME (Scattering + moving procedural clouds + night stars)
  // =========================================================================
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x2f6ba8) },
    uHorizonColor: { value: new THREE.Color(0xdccbb4) },
    uSunDir: { value: new THREE.Vector3(0.4, 0.55, 0.3).normalize() },
    uSunColor: { value: new THREE.Color(0xfff1c4) },
    uTime: { value: 0 },
    uCloudCover: { value: 0.38 },
    uNightAmount: { value: 0.0 },
    uCloudDetail: { value: isSoftwareGl ? 0.0 : 1.0 },
  };
  let reflectionsEnabled = true;
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(580, 36, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uTime;
        uniform float uCloudCover;
        uniform float uNightAmount;
        uniform float uCloudDetail;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm(vec2 p, float detail) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
          for (int i = 0; i < 5; i++) {
            float w = i >= 3 ? mix(0.35, 1.0, detail) : 1.0;
            v += a * noise(p) * w;
            p = rot * p * 2.04 + vec2(1.7, 9.2);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.52));

          // Warm Cairo dust/horizon Rayleigh band near horizon
          float horBand = pow(1.0 - h, 4.2);
          col = mix(col, uHorizonColor * (1.06 - uNightAmount * 0.25), horBand * 0.45);

          // Sun disc + Mie atmospheric scattering halo
          vec3 sDir = normalize(uSunDir);
          float sunDot = max(dot(dir, sDir), 0.0);
          float mie = pow(sunDot, 12.0) * 0.28 + pow(sunDot, 52.0) * 0.46;
          float sunDisc = smoothstep(0.9985, 0.9994, sunDot);
          col += uSunColor * (mie + sunDisc * 1.45) * (1.0 - uNightAmount * 0.85);

          // Cratered Moon disc opposite the sun at night
          vec3 mDir = normalize(vec3(-sDir.x, max(0.28, -sDir.y * 0.7 + 0.52), -sDir.z));
          float moonDot = dot(dir, mDir);
          if (uNightAmount > 0.12 && moonDot > 0.994) {
            float moonMask = smoothstep(0.9962, 0.9970, moonDot);
            float moonHalo = pow(max(moonDot, 0.0), 160.0) * 0.42;
            vec3 local = dir - mDir;
            float crater = noise(local.xy * 120.0 + local.z * 85.0);
            vec3 moonCol = mix(vec3(0.70, 0.74, 0.80), vec3(0.96, 0.95, 0.90), crater);
            col += vec3(0.62, 0.74, 0.94) * moonHalo * uNightAmount;
            col = mix(col, moonCol, moonMask * uNightAmount);
          }

          // Domain-warped procedural clouds with sunlit silver rims & dark undersides
          if (dir.y > 0.03) {
            vec2 baseUv = dir.xz / (dir.y + 0.2) * 1.35 + vec2(uTime * 0.011, uTime * 0.004);
            vec2 warp = vec2(fbm(baseUv * 0.6 + vec2(3.1, 1.4), uCloudDetail), fbm(baseUv * 0.6 + vec2(7.3, 4.9), uCloudDetail));
            vec2 cuv = baseUv + (warp - 0.5) * 0.55;
            float c = fbm(cuv, uCloudDetail);
            float cLight = fbm(cuv + sDir.xz * 0.12, uCloudDetail);
            float density = smoothstep(0.63 - uCloudCover * 0.34, 0.86, c) * smoothstep(0.03, 0.22, dir.y);
            float selfShade = clamp((c - cLight) * 2.8 + 0.55, 0.0, 1.0);
            vec3 darkUnder = mix(vec3(0.50, 0.55, 0.64), vec3(0.14, 0.17, 0.25), uNightAmount);
            vec3 litTop = mix(vec3(0.99, 0.97, 0.94), uSunColor * 1.12, pow(sunDot, 3.0) * 0.62);
            litTop = mix(litTop, vec3(0.28, 0.35, 0.48), uNightAmount * 0.72);
            vec3 cloudCol = mix(darkUnder, litTop, selfShade);
            float silverRim = pow(sunDot, 6.0) * (1.0 - density * 0.65) * smoothstep(0.0, 0.45, density);
            cloudCol += uSunColor * silverRim * 0.45 * (1.0 - uNightAmount * 0.7);
            col = mix(col, cloudCol, density * 0.84);
          }

          // Twinkling layered night star field
          if (uNightAmount > 0.1 && dir.y > 0.1) {
            vec2 suv1 = floor(dir.xz / dir.y * 145.0);
            float s1 = hash(suv1);
            if (s1 > 0.9958) {
              float tw = 0.55 + 0.45 * sin(uTime * 3.2 + s1 * 120.0);
              col += mix(vec3(0.86, 0.92, 1.0), vec3(1.0, 0.94, 0.82), fract(s1 * 37.0)) * tw * uNightAmount * smoothstep(0.1, 0.38, dir.y);
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  worldGroup.add(skyDome);

  // =========================================================================
  // 1. REALISTIC EGYPTIAN STREET (Asphalt, striped curbs, crosswalks, cables, lamps)
  // =========================================================================
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ map: textures.sidewalk, color: 0xa29176, roughness: 0.96 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  worldGroup.add(outerGround);

  // Weathered asphalt Main Avenue running along Z
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 108), asphaltMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, 0);
  road.receiveShadow = true;
  worldGroup.add(road);

  // North Cross Street (Z = -22) & South Cross Street (Z = +22) with real intersections!
  [-22, 22].forEach((cz) => {
    const cross = new THREE.Mesh(new THREE.PlaneGeometry(92, 8.2), asphaltMat);
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(0, 0.004, cz);
    cross.receiveShadow = true;
    worldGroup.add(cross);
  });

  // Dashed lane divider along cross streets
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd6d3cb, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1 });
  for (let x = -38; x <= 38; x += 4.8) {
    if (Math.abs(x) < 5.5) continue;
    [-22, 22].forEach((cz) => {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.16), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.016, cz);
      worldGroup.add(dash);
    });
  }

  // Zebra crosswalk stripes near the Ahwa / Grocery crossing & both intersections
  [1.2, -17.5, 17.5].forEach((cz) => {
    for (let s = -3.0; s <= 3.0; s += 1.0) {
      const st = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 2.2), stripeMat);
      st.rotation.x = -Math.PI / 2;
      st.position.set(s, 0.016, cz);
      worldGroup.add(st);
    }
  });
  // Cast-iron manhole covers on road
  [[-1.1, -6], [1.2, 9], [-12, -22], [14, 22]].forEach(([mx, mz]) => {
    const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 14), archMats.rustMetalMat);
    mh.position.set(mx, 0.008, mz);
    worldGroup.add(mh);
  });

  // East & West raised concrete sidewalks (split cleanly at cross streets Z = -22 and Z = +22)
  const swSegments: [number, number][] = [[-36.5, 11], [0, 35.6], [36.5, 11]];
  swSegments.forEach(([sz, sLen]) => {
    addBox(3.4, 0.16, sLen, -5.8, 0, sz, sidewalkMat, false, false);
    addBox(3.4, 0.16, sLen, 5.8, 0, sz, sidewalkMat, false, false);
    const cW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.17, sLen), curbMat);
    cW.position.set(-4.06, 0.085, sz);
    const cE = cW.clone();
    cE.position.x = 4.06;
    worldGroup.add(cW, cE);
  });
  // Sidewalks lining North & South cross streets
  [-27.8, -16.2, 16.2, 27.8].forEach((sz) => {
    addBox(36, 0.16, 2.8, -25.5, 0, sz, sidewalkMat, false, false);
    addBox(36, 0.16, 2.8, 25.5, 0, sz, sidewalkMat, false, false);
  });

  // Instanced metal street bollards along sidewalks for crisp repetition without extra draw calls
  const bollardGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.72, 10);
  const bollardPositions: [number, number][] = [];
  for (let bz = -20; bz <= 20; bz += 8) {
    bollardPositions.push([-4.28, bz], [4.28, bz]);
  }
  const bollards = new THREE.InstancedMesh(bollardGeo, archMats.darkMetalMat, bollardPositions.length);
  const dummy = new THREE.Object3D();
  bollardPositions.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0.52, bz);
    dummy.updateMatrix();
    bollards.setMatrixAt(i, dummy.matrix);
  });
  bollards.instanceMatrix.needsUpdate = true;
  bollards.computeBoundingSphere();
  worldGroup.add(bollards);

  // Street lamps with curved gooseneck arms & brass lantern heads
  const lampPositions: [number, number][] = [
    [-4.3, -14], [-4.3, 2], [-4.3, 18],
    [4.3, -14], [4.3, 2], [4.3, 18],
  ];
  lampPositions.forEach(([lx, lz]) => {
    const dir = lx > 0 ? -1 : 1;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.65, 10), archMats.darkMetalMat);
    base.position.set(lx, 0.48, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 5.2, 10), archMats.darkMetalMat);
    pole.position.set(lx, 2.75, lz);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 5.2, lz),
      new THREE.Vector3(lx + dir * 0.45, 5.55, lz),
      new THREE.Vector3(lx + dir * 0.95, 5.38, lz),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.04, 6, false), archMats.darkMetalMat);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.14, 10), archMats.darkMetalMat);
    hood.position.set(lx + dir * 0.95, 5.32, lz);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf5a623, emissiveIntensity: 0.35 })
    );
    bulb.position.set(lx + dir * 0.95, 5.18, lz);
    windowGlowMeshes.push(bulb);
    worldGroup.add(base, pole, arm, hood, bulb);

    if (streetLamps.length < 3) {
      const pl = new THREE.PointLight(0xffb84d, 0, 18, 1.6);
      pl.position.set(bulb.position.x, 4.9, lz);
      worldGroup.add(pl);
      streetLamps.push(pl);
    }
  });

  // Overhead sagging power cables & festive Egyptian festival bulbs (InstancedMesh!)
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.95 });
  const bulbPositions: THREE.Vector3[] = [];
  [-11, -3, 5, 13].forEach((sz) => {
    const cablePts = [
      new THREE.Vector3(-7.4, 6.4, sz),
      new THREE.Vector3(-3.0, 5.65, sz),
      new THREE.Vector3(0.0, 5.42, sz),
      new THREE.Vector3(3.0, 5.65, sz),
      new THREE.Vector3(7.4, 6.4, sz),
    ];
    const curve = new THREE.CatmullRomCurve3(cablePts);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.022, 5, false), archMats.darkMetalMat);
    worldGroup.add(cable);
    for (let i = 1; i <= 7; i++) {
      bulbPositions.push(curve.getPoint(i / 8).add(new THREE.Vector3(0, -0.09, 0)));
    }
  });
  const bulbsInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 8, 8), bulbMat, bulbPositions.length);
  bulbPositions.forEach((p, idx) => {
    dummy.position.copy(p);
    dummy.updateMatrix();
    bulbsInst.setMatrixAt(idx, dummy.matrix);
  });
  bulbsInst.instanceMatrix.needsUpdate = true;
  bulbsInst.computeBoundingSphere();
  worldGroup.add(bulbsInst);

  // Utility poles with cross-arms anchoring street cables + sidewalk garbage bins
  const binGeo = new THREE.CylinderGeometry(0.24, 0.2, 0.72, 12);
  const binLidGeo = new THREE.SphereGeometry(0.245, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const binMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.65, metalness: 0.5 });
  const binAccentMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55, metalness: 0.25 });
  [[-4.55, -7.2], [4.55, 8.6], [-4.55, 15.2], [4.55, -16.8]].forEach(([bx, bz]) => {
    const binGrp = new THREE.Group();
    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 12), archMats.darkMetalMat);
    basePlate.position.y = 0.03;
    const drum = new THREE.Mesh(binGeo, binMat);
    drum.position.y = 0.4;
    drum.castShadow = !isSoftwareGl;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 6, 14), binAccentMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.75;
    const lid = new THREE.Mesh(binLidGeo, binAccentMat);
    lid.position.y = 0.74;
    binGrp.add(basePlate, drum, rim, lid);
    binGrp.position.set(bx, 0.16, bz);
    worldGroup.add(binGrp);
  });

  // Concrete overhead utility poles along both curbs with sagging feeder wire
  const poleCoords: [number, number][] = [[-7.35, -11], [-7.35, 5], [7.35, -3], [7.35, 13]];
  poleCoords.forEach(([px, pz]) => {
    const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.0, 10), archMats.concreteMat);
    uPole.position.set(px, 3.66, pz);
    uPole.castShadow = !isSoftwareGl;
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.35), archMats.darkMetalMat);
    crossBar.position.set(px, 6.85, pz);
    worldGroup.add(uPole, crossBar);
    [-0.5, 0, 0.5].forEach((oz) => {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.12, 8), archMats.pvcMat);
      ins.position.set(px, 6.97, pz + oz);
      worldGroup.add(ins);
    });
  });
  const sideCableW = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.35, 6.95, -11),
    new THREE.Vector3(-7.35, 6.42, -3),
    new THREE.Vector3(-7.35, 6.95, 5),
  ]);
  worldGroup.add(new THREE.Mesh(new THREE.TubeGeometry(sideCableW, 14, 0.018, 5, false), archMats.darkMetalMat));
  const sideCableE = new THREE.CatmullRomCurve3([
    new THREE.Vector3(7.35, 6.95, -3),
    new THREE.Vector3(7.35, 6.42, 5),
    new THREE.Vector3(7.35, 6.95, 13),
  ]);
  worldGroup.add(new THREE.Mesh(new THREE.TubeGeometry(sideCableE, 14, 0.018, 5, false), archMats.darkMetalMat));

  // Realistic arching Egyptian Date Palm Trees
  worldGroup.add(buildDatePalm(textures, 7.2, 1).translateX(-8.2).translateZ(-15.5));
  worldGroup.add(buildDatePalm(textures, 6.6, 2).translateX(8.4).translateZ(16.2));
  worldGroup.add(buildDatePalm(textures, 7.6, 3).translateX(-9.0).translateZ(21.5));

  // Distant Cairo skyline silhouette buildings + multi-tiered mosque minaret
  const skylineMats = [ochreMat, terraMat, warmMat, tealMat];
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const dist = 46 + (i % 3) * 8;
    const h = 13 + (i % 4) * 5;
    const w = 9 + (i % 3) * 3;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 9), skylineMats[i % skylineMats.length]);
    b.position.set(Math.cos(angle) * dist, h / 2, Math.sin(angle) * dist);
    worldGroup.add(b);
  }
  const minaret = new THREE.Group();
  const minBase = new THREE.Mesh(new THREE.BoxGeometry(3.0, 14, 3.0), ochreMat);
  minBase.position.y = 7;
  const minBalc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.4, 0.9, 10), archMats.concreteMat);
  minBalc.position.y = 14.3;
  const minMid = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 7.5, 10), warmMat);
  minMid.position.y = 18.2;
  const minDome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), tealMat);
  minDome.position.y = 22.3;
  const minSpire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.8, 8), archMats.brassMat);
  minSpire.position.y = 24.4;
  minaret.add(minBase, minBalc, minMid, minDome, minSpire);
  minaret.position.set(24, 0, -40);
  worldGroup.add(minaret);

  // =========================================================================
  // 2. RESTORED & EXPANDED EGYPTIAN CITY BLOCKS, SHOPS, GARAGE & DEALERSHIP
  // =========================================================================
  // Helper to paint crisp Arabic shop signs on canvas textures
  const makeShopSignTex = (title: string, sub: string, bg: string, fg: string) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 140;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
    ctx.fillStyle = fg;
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 56);
    ctx.font = '600 24px sans-serif';
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(sub, 256, 104);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // --- OUTER RESIDENTIAL APARTMENT BUILDINGS (North, South, East, West avenues) ---
  const outerBuildings: Parameters<typeof buildEgyptianBuilding>[0][] = [
    { x: -13.5, z: -34.0, width: 12, floors: 4, depth: 10, facingDir: 1, plasterMat: ochreMat, addUnfinishedBrickTop: true, seed: 11 },
    { x: 13.5, z: -34.0, width: 12, floors: 5, depth: 10, facingDir: -1, plasterMat: terraMat, seed: 12 },
    { x: -27.5, z: -34.0, width: 12, floors: 4, depth: 10, facingDir: 1, plasterMat: warmMat, seed: 13 },
    { x: 27.5, z: -34.0, width: 12, floors: 4, depth: 10, facingDir: -1, plasterMat: tealMat, seed: 14 },
    { x: -27.5, z: -10.0, width: 11, floors: 4, depth: 12, facingDir: 1, plasterMat: terraMat, addUnfinishedBrickTop: true, seed: 15 },
    { x: -27.5, z: 7.5, width: 11, floors: 4, depth: 12, facingDir: 1, plasterMat: ochreMat, seed: 16 },
    { x: 27.5, z: -10.0, width: 11, floors: 5, depth: 12, facingDir: -1, plasterMat: warmMat, seed: 17 },
    { x: 27.5, z: 7.5, width: 11, floors: 4, depth: 12, facingDir: -1, plasterMat: tealMat, addUnfinishedBrickTop: true, seed: 18 },
    { x: -28.0, z: 33.5, width: 11, floors: 4, depth: 10, facingDir: 1, plasterMat: ochreMat, seed: 19 },
    { x: 28.5, z: 33.5, width: 11, floors: 4, depth: 10, facingDir: -1, plasterMat: terraMat, seed: 20 },
  ];
  outerBuildings.forEach((cfg) => {
    worldGroup.add(buildEgyptianBuilding(cfg, archMats, windowGlowMeshes));
    addCollider(cfg.x, cfg.z, cfg.width, cfg.depth);
  });

  // --- ENTERABLE RESTAURANT: "مطعم أبو علي" (West side, Z: -16.2 to -10.4) ---
  const restFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 5.4),
    new THREE.MeshStandardMaterial({ map: textures.tileFloor, roughness: 0.5 })
  );
  restFloor.rotation.x = -Math.PI / 2;
  restFloor.position.set(-10.8, 0.17, -13.2);
  worldGroup.add(restFloor);
  addBox(7.2, 3.6, 0.25, -10.8, 0.16, -15.9, terraMat, true);
  addBox(0.25, 3.6, 5.6, -14.4, 0.16, -13.2, terraMat, true);
  addBox(0.25, 0.9, 5.6, -7.25, 2.86, -13.2, terraMat, false);
  const restSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 1.05, 4.4),
    new THREE.MeshStandardMaterial({
      map: makeShopSignTex('مطعم أبو علي', 'كشري • حواوشي • مشويات', '#7f1d1d', '#fbbf24'),
      emissive: 0xf59e0b,
      emissiveIntensity: 0.18,
      roughness: 0.4,
    })
  );
  restSign.position.set(-7.1, 3.55, -13.2);
  const restCounter = addBox(1.1, 1.0, 3.8, -12.8, 0.18, -13.2, furnMats.walnut, true);
  const restTable = buildDiningTable(furnMats);
  restTable.position.set(-9.6, 0.18, -13.2);
  restTable.scale.set(0.85, 0.95, 0.85);
  worldGroup.add(restSign, restTable);
  const restLight = new THREE.PointLight(0xffcb80, 2.2, 10, 1.5);
  restLight.position.set(-10.5, 3.1, -13.2);
  worldGroup.add(restLight);
  interactives.push({
    prompt: { id: 'restaurant_shop', labelAr: 'مطعم أبو علي (أكل مصري سخن)', labelEn: 'Abu Ali Restaurant', actionType: 'restaurant_shop', icon: 'beans', distance: 0 },
    pos: new THREE.Vector3(-8.4, 1.0, -13.2),
    radius: 3.1,
    mesh: restCounter,
  });

  // --- ENTERABLE CLOTHING STORE: "محل هدوم الحارة" (West side, Z: 10.6 to 15.8) ---
  const clothFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 5.2),
    new THREE.MeshStandardMaterial({ map: textures.tileFloor, color: 0xebe6df, roughness: 0.4 })
  );
  clothFloor.rotation.x = -Math.PI / 2;
  clothFloor.position.set(-10.8, 0.17, 13.2);
  worldGroup.add(clothFloor);
  addBox(7.2, 3.6, 0.25, -10.8, 0.16, 15.8, innerWallMat, true);
  addBox(7.2, 3.6, 0.25, -10.8, 0.16, 10.6, innerWallMat, true);
  addBox(0.25, 3.6, 5.2, -14.4, 0.16, 13.2, innerWallMat, true);
  addBox(0.25, 0.9, 5.2, -7.25, 2.86, 13.2, tealMat, false);
  const clothSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 1.05, 4.4),
    new THREE.MeshStandardMaterial({
      map: makeShopSignTex('هدوم الحارة', 'ملابس رجالي • ستايل وجلاليب', '#4c1d95', '#f5d0fe'),
      emissive: 0xa855f7,
      emissiveIntensity: 0.18,
    })
  );
  clothSign.position.set(-7.1, 3.55, 13.2);
  worldGroup.add(clothSign);
  // Clothing racks with hanging shirts inside store
  [11.6, 14.8].forEach((rz, ri) => {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.06), furnMats.chrome);
    rack.position.set(-11.2, 1.7, rz);
    worldGroup.add(rack);
    [0x1d4ed8, 0xb91c1c, 0x15803d, 0xf59e0b].forEach((col, ci) => {
      const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }));
      shirt.position.set(-12.0 + ci * 0.56 + ri * 0.04, 1.32, rz);
      worldGroup.add(shirt);
    });
  });
  const clothMirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 1.0), new THREE.MeshStandardMaterial({ color: 0xbae6fd, metalness: 0.95, roughness: 0.08 }));
  clothMirror.position.set(-14.2, 1.25, 13.2);
  worldGroup.add(clothMirror);
  const clothLight = new THREE.PointLight(0xfff6e5, 2.3, 10, 1.4);
  clothLight.position.set(-10.6, 3.1, 13.2);
  worldGroup.add(clothLight);
  interactives.push({
    prompt: { id: 'clothing_shop', labelAr: 'محل هدوم الحارة (تغيير اللبس)', labelEn: 'Clothing Store & Wardrobe', actionType: 'clothing_shop', icon: 'store', distance: 0 },
    pos: new THREE.Vector3(-9.2, 1.0, 13.2),
    radius: 3.1,
  });

  // --- ENTERABLE BARBERSHOP: "حلاق المعلم" (East side, Z: 10.6 to 15.8) ---
  const barberFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 5.2),
    new THREE.MeshStandardMaterial({ map: textures.kitchenTile, roughness: 0.36 })
  );
  barberFloor.rotation.x = -Math.PI / 2;
  barberFloor.position.set(10.8, 0.17, 13.2);
  worldGroup.add(barberFloor);
  addBox(7.0, 3.6, 0.25, 10.8, 0.16, 15.8, innerWallMat, true);
  addBox(7.0, 3.6, 0.25, 10.8, 0.16, 10.6, innerWallMat, true);
  addBox(0.25, 3.6, 5.2, 14.3, 0.16, 13.2, innerWallMat, true);
  addBox(0.25, 0.9, 5.2, 7.3, 2.86, 13.2, ochreMat, false);
  const barberSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 1.05, 4.2),
    new THREE.MeshStandardMaterial({
      map: makeShopSignTex('حلاق المعلم', 'قص شعر • دقن • حلاقة', '#831843', '#fbcfe8'),
      emissive: 0xec4899,
      emissiveIntensity: 0.18,
    })
  );
  barberSign.position.set(7.15, 3.55, 13.2);
  // Iconic rotating barber pole
  const bPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.95, 12),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0xf43f5e, emissiveIntensity: 0.25, roughness: 0.2 })
  );
  bPole.position.set(7.12, 2.1, 10.95);
  // Barber chair + vanity mirror inside
  const bChairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.45, 12), furnMats.chrome);
  bChairBase.position.set(11.4, 0.4, 13.2);
  const bChairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 }));
  bChairSeat.position.set(11.4, 0.68, 13.2);
  const bChairBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.6), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 }));
  bChairBack.position.set(11.12, 1.05, 13.2);
  const bMirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 1.8), new THREE.MeshStandardMaterial({ color: 0xbae6fd, metalness: 0.95, roughness: 0.08 }));
  bMirror.position.set(14.12, 1.6, 13.2);
  worldGroup.add(barberSign, bPole, bChairBase, bChairSeat, bChairBack, bMirror);
  const barberLight = new THREE.PointLight(0xffffff, 2.2, 10, 1.4);
  barberLight.position.set(10.8, 3.1, 13.2);
  worldGroup.add(barberLight);
  interactives.push({
    prompt: { id: 'barber_shop', labelAr: 'حلاق المعلم (قصة شعر ودقن)', labelEn: "El-Moallem's Barbershop", actionType: 'barber_shop', icon: 'water', distance: 0 },
    pos: new THREE.Vector3(9.6, 1.0, 13.2),
    radius: 3.1,
  });

  // --- REPAIR GARAGE BAY (East side, Z: -16.0 to -9.8 — next to MEFAK workshop!) ---
  const garageFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 6.0),
    new THREE.MeshStandardMaterial({ map: textures.workshopFloor, roughness: 0.78 })
  );
  garageFloor.rotation.x = -Math.PI / 2;
  garageFloor.position.set(11.4, 0.17, -12.8);
  worldGroup.add(garageFloor);
  addBox(8.6, 3.8, 0.25, 11.4, 0.16, -15.9, wsWallMat, true);
  addBox(0.25, 3.8, 6.2, 15.6, 0.16, -12.8, wsWallMat, true);
  addBox(8.6, 0.25, 6.2, 11.4, 3.85, -12.8, wsWallMat, false, false);
  const garageSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 1.05, 5.2),
    new THREE.MeshStandardMaterial({
      map: makeShopSignTex('جراج وميكانيكا مِفَك', 'صيانة • دهان • جنوط • تعديل', '#7c2d12', '#fbbf24'),
      emissive: 0xf97316,
      emissiveIntensity: 0.22,
    })
  );
  garageSign.position.set(7.1, 3.55, -12.8);
  // Hydraulic lift posts
  [[-11.2, 11.2], [-14.4, 11.2]].forEach(([lz, lx]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.9, 0.32), new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.55, roughness: 0.38 }));
    post.position.set(lx, 1.6, lz);
    worldGroup.add(post);
  });
  const garageLogoFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.12, 1.12),
    archMats.darkMetalMat
  );
  garageLogoFrame.position.set(7.09, 3.55, -9.55);
  const garageLogoFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 1.02),
    new THREE.MeshStandardMaterial({
      map: textures.officialLogo,
      emissive: 0xffffff,
      emissiveMap: textures.officialLogo,
      emissiveIntensity: 0.16,
      roughness: 0.3,
    })
  );
  garageLogoFace.rotation.y = -Math.PI / 2;
  garageLogoFace.position.set(6.99, 3.55, -9.55);
  worldGroup.add(garageSign, garageLogoFrame, garageLogoFace);
  interactives.push({
    prompt: { id: 'garage_bay', labelAr: 'جراج مِفَك (صيانة وتعديل عربيتك)', labelEn: 'Repair Garage & Custom Shop', actionType: 'garage_bay', icon: 'wrench', distance: 0 },
    pos: new THREE.Vector3(8.5, 1.0, -12.8),
    radius: 3.4,
  });

  // --- VEHICLE DEALERSHIP: "معرض عربيات النيل" (South-West block, facing South Cross Street) ---
  const dealerPad = new THREE.Mesh(
    new THREE.BoxGeometry(15.5, 0.22, 9.2),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.1 })
  );
  dealerPad.position.set(-14.5, 0.11, 32.0);
  dealerPad.receiveShadow = true;
  worldGroup.add(dealerPad);
  addBox(15.5, 4.2, 0.35, -14.5, 0.22, 36.4, wsWallMat, true);
  addBox(15.5, 0.3, 9.2, -14.5, 4.2, 32.0, archMats.darkMetalMat, false, false);
  const dealerSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 1.25, 0.3),
    new THREE.MeshStandardMaterial({
      map: makeShopSignTex('معرض عربيات النيل', 'سيارات • موتوسيكلات • عجل', '#0e7490', '#e0f2fe'),
      emissive: 0x06b6d4,
      emissiveIntensity: 0.25,
    })
  );
  dealerSign.position.set(-14.5, 4.65, 27.6);
  // Display showroom car on pad
  const showCar = buildSedanCar(0xb91c1c, false);
  showCar.position.set(-14.5, 0.24, 31.8);
  showCar.rotation.y = 0.35;
  worldGroup.add(dealerSign, showCar);
  addCollider(-14.5, 31.8, 2.2, 4.3);
  const showMoto = buildMotorbike(0xf59e0b);
  showMoto.position.set(-10.2, 0.24, 31.4);
  showMoto.rotation.y = -0.3;
  worldGroup.add(showMoto);
  interactives.push({
    prompt: { id: 'dealership_shop', labelAr: 'معرض عربيات النيل (شراء مركبات)', labelEn: 'Nile Motors Dealership', actionType: 'dealership_shop', icon: 'store', distance: 0 },
    pos: new THREE.Vector3(-14.5, 1.0, 28.4),
    radius: 3.8,
  });

  // --- PARKING LOT & TAXI STAND (South-East block) ---
  const parkLot = new THREE.Mesh(
    new THREE.PlaneGeometry(15.5, 10.0),
    new THREE.MeshStandardMaterial({ map: textures.asphalt, roughness: 0.9 })
  );
  parkLot.rotation.x = -Math.PI / 2;
  parkLot.position.set(14.0, 0.03, 32.6);
  parkLot.receiveShadow = true;
  worldGroup.add(parkLot);
  [8.2, 12.0, 15.8, 19.6].forEach((px) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 4.4), stripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(px, 0.045, 30.2);
    worldGroup.add(line);
  });
  const parkSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.95, 0.2),
    new THREE.MeshStandardMaterial({ map: makeShopSignTex('باركينج وموقف تاكسي', 'مخصص لمركباتك', '#1e3a8a', '#facc15') })
  );
  parkSign.position.set(14.0, 2.8, 27.6);
  const pPoleL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), archMats.darkMetalMat);
  pPoleL.position.set(12.2, 1.4, 27.6);
  const pPoleR = pPoleL.clone();
  pPoleR.position.x = 15.8;
  worldGroup.add(parkSign, pPoleL, pPoleR);

  // =========================================================================
  // 3. WEST SIDE — PLAYER HOME (X: -15.5 to -7.4, Z: -10 to +0.5)
  // =========================================================================
  const homeFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(8.1, 10.5),
    new THREE.MeshStandardMaterial({ map: textures.tileFloor, normalMap: textures.tileNormal, roughness: 0.65 })
  );
  homeFloor.rotation.x = -Math.PI / 2;
  homeFloor.position.set(-11.45, 0.17, -4.75);
  homeFloor.receiveShadow = true;
  worldGroup.add(homeFloor);

  const kFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 4.2),
    new THREE.MeshStandardMaterial({ map: textures.kitchenTile, normalMap: textures.tileNormal, roughness: 0.42 })
  );
  kFloor.rotation.x = -Math.PI / 2;
  kFloor.position.set(-13.5, 0.185, -7.8);
  kFloor.receiveShadow = true;
  worldGroup.add(kFloor);

  const baseRug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.3),
    new THREE.MeshStandardMaterial({ map: textures.egyptianRug, roughness: 0.94 })
  );
  baseRug.rotation.x = -Math.PI / 2;
  baseRug.position.set(-10.2, 0.19, -3.2);
  worldGroup.add(baseRug);

  // Home Walls (preserving exact door gap!)
  const homeH = 3.5;
  addBox(8.2, homeH, 0.25, -11.45, 0.16, -9.95, innerWallMat, true);
  addBox(8.2, homeH, 0.25, -11.45, 0.16, 0.45, innerWallMat, true);
  addBox(0.25, homeH, 10.5, -15.45, 0.16, -4.75, innerWallMat, true);
  addBox(0.25, homeH, 4.9, -7.45, 0.16, -7.5, warmMat, true);
  addBox(0.25, homeH, 3.6, -7.45, 0.16, -1.35, warmMat, true);
  addBox(0.28, 0.9, 2.0, -7.45, 2.76, -4.05, warmMat, false);

  // Detailed upper apartment stories + balconies + rooftop tanks above player home!
  const homeUpper = new THREE.Group();
  const upBody = new THREE.Mesh(new THREE.BoxGeometry(8.4, 7.0, 10.8), warmMat);
  upBody.position.set(-11.45, 7.16, -4.75);
  upBody.castShadow = true;
  upBody.receiveShadow = true;
  homeUpper.add(upBody);
  addBox(8.2, 0.2, 10.5, -11.45, 3.56, -4.75, innerWallMat, false, false);
  [-7.2, -2.3].forEach((wz, idx) => {
    const bay = buildWindowBay(archMats, windowGlowMeshes, true, idx === 0 ? 'blue' : 'green', idx === 1, 20 + idx);
    bay.position.set(-7.22, 5.8, wz);
    bay.rotation.y = Math.PI / 2;
    homeUpper.add(bay);
  });
  const homeRoofGroup = new THREE.Group();
  homeRoofGroup.position.set(-11.45, 0, -4.75);
  buildRooftopDetails(homeRoofGroup, 8.4, 10.8, 10.66, archMats, 2);
  homeUpper.add(homeRoofGroup);
  worldGroup.add(homeUpper);

  // Home Front Door (paneled wood + brass handle)
  const homeDoorPivot = new THREE.Group();
  homeDoorPivot.position.set(-7.45, 0.16, -3.15);
  const homeDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.55, 1.75), furnMats.walnut);
  homeDoorLeaf.position.set(0, 1.275, -0.88);
  homeDoorLeaf.castShadow = true;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), furnMats.brass);
  knob.position.set(0.1, 1.1, -1.52);
  homeDoorPivot.add(homeDoorLeaf, knob);
  worldGroup.add(homeDoorPivot);
  interactives.push({
    prompt: { id: 'door_home', labelAr: 'باب البيت', labelEn: 'Home Door', actionType: 'door_home', icon: 'door', distance: 0 },
    pos: new THREE.Vector3(-7.45, 1.2, -4.05),
    radius: 2.3,
    mesh: homeDoorPivot,
  });

  // Home Interior Lights
  const homeLivingLight = new THREE.PointLight(0xffdca8, 2.6, 15, 1.35);
  homeLivingLight.position.set(-10.2, 3.15, -3.0);
  worldGroup.add(homeLivingLight);
  const homeBedroomLight = new THREE.PointLight(0xffd28a, 1.9, 10, 1.4);
  homeBedroomLight.position.set(-13.8, 3.15, -1.8);
  worldGroup.add(homeBedroomLight);
  const homeKitchenLight = new THREE.PointLight(0xf1f5f9, 2.0, 10, 1.4);
  homeKitchenLight.position.set(-13.3, 3.15, -7.8);
  worldGroup.add(homeKitchenLight);

  const swPlate = addBox(0.08, 0.24, 0.16, -7.62, 1.35, -2.55, furnMats.ceramic, false, false);
  interactives.push({
    prompt: { id: 'light_home', labelAr: 'مفتاح نور البيت', labelEn: 'Living Room Light', actionType: 'light_home', icon: 'lamp', distance: 0 },
    pos: new THREE.Vector3(-7.75, 1.3, -2.55),
    radius: 2.0,
    mesh: swPlate,
  });

  // --- REALISTIC KITCHEN APPLIANCES ---
  const fridgeBuilt = buildRefrigerator(furnMats);
  fridgeBuilt.group.position.set(-14.75, 0.18, -9.2);
  worldGroup.add(fridgeBuilt.group);
  addCollider(-14.75, -9.2, 0.94, 0.84);
  const fridgeDoorPivot = fridgeBuilt.doorPivot;
  interactives.push({
    prompt: { id: 'fridge', labelAr: 'التلاجة والمقادير', labelEn: 'Refrigerator & Food', actionType: 'fridge', icon: 'fridge', distance: 0 },
    pos: new THREE.Vector3(-14.5, 1.1, -8.4),
    radius: 2.3,
    mesh: fridgeBuilt.group,
  });

  const counterBuilt = buildKitchenCounter(furnMats);
  counterBuilt.group.position.set(-12.6, 0.18, -9.35);
  worldGroup.add(counterBuilt.group);
  addCollider(-12.6, -9.35, 2.4, 0.8);
  const cabinetDoorPivot = counterBuilt.cabinetPivot;
  interactives.push({
    prompt: { id: 'cabinet', labelAr: 'دولاب المطبخ', labelEn: 'Kitchen Cabinet', actionType: 'cabinet', icon: 'cabinet', distance: 0 },
    pos: new THREE.Vector3(-12.6, 1.1, -8.7),
    radius: 2.1,
    mesh: counterBuilt.group,
  });

  const stoveBuilt = buildGasStove(furnMats);
  stoveBuilt.position.set(-10.85, 0.18, -9.35);
  worldGroup.add(stoveBuilt);
  addCollider(-10.85, -9.35, 0.92, 0.78);
  interactives.push({
    prompt: { id: 'stove', labelAr: 'البوتاجاز والطبخ', labelEn: 'Stove & Cooking', actionType: 'stove', icon: 'stove', distance: 0 },
    pos: new THREE.Vector3(-10.85, 1.0, -8.7),
    radius: 2.3,
    mesh: stoveBuilt,
  });

  // Animated Home Window facing street
  const winPivot = new THREE.Group();
  winPivot.position.set(-7.58, 1.65, -6.2);
  const winShutter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.95), archMats.shutterGreenMat);
  winShutter.position.set(0, 0, 0.475);
  winPivot.add(winShutter);
  worldGroup.add(winPivot);
  interactives.push({
    prompt: { id: 'window_home', labelAr: 'شباك الصالة (افتح/اقفل)', labelEn: 'Living Room Window', actionType: 'window_home', icon: 'door', distance: 0 },
    pos: new THREE.Vector3(-7.9, 1.4, -5.8),
    radius: 2.1,
    mesh: winPivot,
  });

  // Realistic Dining Table
  addContactShadow(-12.2, -6.4, 1.75, 1.25, 0.19);
  const diningBuilt = buildDiningTable(furnMats);
  diningBuilt.position.set(-12.2, 0.18, -6.4);
  worldGroup.add(diningBuilt);
  addCollider(-12.2, -6.4, 1.5, 0.95);
  interactives.push({
    prompt: { id: 'dining', labelAr: 'السفرة (أكل وشرب)', labelEn: 'Dining Table', actionType: 'dining', icon: 'dining', distance: 0 },
    pos: new THREE.Vector3(-12.2, 0.9, -6.4),
    radius: 2.1,
    mesh: diningBuilt,
  });

  // Realistic Slatted Wooden Bed
  const bedBuilt = buildBed(furnMats, 1.75);
  bedBuilt.position.set(-14.15, 0.18, -1.25);
  worldGroup.add(bedBuilt);
  addCollider(-14.15, -1.25, 1.75, 2.25);
  interactives.push({
    prompt: { id: 'bed', labelAr: 'السرير (نوم وراحة)', labelEn: 'Bed (Sleep)', actionType: 'bed', icon: 'bed', distance: 0 },
    pos: new THREE.Vector3(-13.7, 0.75, -1.3),
    radius: 2.4,
    mesh: bedBuilt,
  });

  const bedSw = addBox(0.08, 0.24, 0.16, -15.28, 1.35, -2.9, furnMats.ceramic, false, false);
  interactives.push({
    prompt: { id: 'light_bedroom', labelAr: 'مفتاح نور الأوضة', labelEn: 'Bedroom Light Switch', actionType: 'light_bedroom', icon: 'lamp', distance: 0 },
    pos: new THREE.Vector3(-14.7, 1.3, -2.9),
    radius: 1.9,
    mesh: bedSw,
  });

  // Realistic Ceramic Bathroom Vanity & Mirror
  const vanityBuilt = buildBathroomVanity(furnMats);
  vanityBuilt.position.set(-14.95, 0.18, -4.6);
  worldGroup.add(vanityBuilt);
  addCollider(-14.95, -4.6, 0.7, 0.65);
  interactives.push({
    prompt: { id: 'bathroom', labelAr: 'الحمام (اغسل وشك)', labelEn: 'Bathroom Sink', actionType: 'bathroom', icon: 'water', distance: 0 },
    pos: new THREE.Vector3(-14.6, 1.0, -4.6),
    radius: 2.0,
    mesh: vanityBuilt,
  });

  // Plush Tufted Living Room Sofa
  const sofaBuilt = buildSofa(furnMats);
  sofaBuilt.position.set(-10.2, 0.18, -0.85);
  worldGroup.add(sofaBuilt);
  addCollider(-10.2, -0.85, 2.2, 0.88);
  interactives.push({
    prompt: { id: 'sofa', labelAr: 'الكنبة (ريّح شوية)', labelEn: 'Sofa (Rest)', actionType: 'sofa', icon: 'sofa', distance: 0 },
    pos: new THREE.Vector3(-10.2, 0.65, -1.2),
    radius: 2.2,
    mesh: sofaBuilt,
  });

  // Coffee table + thin-bezel TV Console broadcasting Cairo evening screen!
  const coffeeTbl = buildDiningTable(furnMats);
  coffeeTbl.scale.set(0.76, 0.55, 0.68);
  coffeeTbl.position.set(-10.2, 0.18, -2.55);
  worldGroup.add(coffeeTbl);
  addCollider(-10.2, -2.55, 1.15, 0.65);

  const tvCredenza = addBox(1.55, 0.5, 0.44, -10.2, 0.18, -4.45, furnMats.walnut, true);
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.76, 0.06), furnMats.steel);
  tvFrame.position.set(-10.2, 1.12, -4.45);
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.66),
    new THREE.MeshStandardMaterial({
      map: textures.tvBroadcast,
      emissiveMap: textures.tvBroadcast,
      emissive: 0xffffff,
      emissiveIntensity: 0.55,
      roughness: 0.18,
    })
  );
  tvScreen.position.set(-10.2, 1.12, -4.415);
  const tvScreenBack = tvScreen.clone();
  tvScreenBack.rotation.y = Math.PI;
  tvScreenBack.position.z = -4.485;
  worldGroup.add(tvFrame, tvScreen, tvScreenBack);
  interactives.push({
    prompt: { id: 'tv', labelAr: 'التلفزيون', labelEn: 'Television', actionType: 'tv', icon: 'tv', distance: 0 },
    pos: new THREE.Vector3(-10.2, 1.0, -3.7),
    radius: 2.2,
    mesh: tvCredenza,
  });

  // =========================================================================
  // 4. EAST SIDE — ELECTRONICS WORKSHOP "ورشة مِفَك"
  // =========================================================================
  const wsFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(8.0, 9.0),
    new THREE.MeshStandardMaterial({ map: textures.workshopFloor, normalMap: textures.sidewalkNormal, roughness: 0.85 })
  );
  wsFloor.rotation.x = -Math.PI / 2;
  wsFloor.position.set(11.4, 0.17, -5.0);
  wsFloor.receiveShadow = true;
  worldGroup.add(wsFloor);

  addBox(8.0, homeH, 0.25, 11.4, 0.16, -9.5, wsWallMat, true);
  addBox(8.0, homeH, 0.25, 11.4, 0.16, -0.5, wsWallMat, true);
  addBox(0.25, homeH, 9.0, 15.4, 0.16, -5.0, wsWallMat, true);
  addBox(0.25, homeH, 3.6, 7.4, 0.16, -7.75, tealMat, true);
  addBox(0.25, homeH, 3.6, 7.4, 0.16, -2.25, tealMat, true);
  addBox(0.28, 0.9, 2.0, 7.4, 2.76, -5.0, tealMat, false);

  // Upper residential building floors above workshop
  const wsUpperBody = new THREE.Mesh(new THREE.BoxGeometry(8.2, 7.0, 9.2), ochreMat);
  wsUpperBody.position.set(11.4, 7.16, -5.0);
  wsUpperBody.castShadow = true;
  worldGroup.add(wsUpperBody);
  addBox(8.0, 0.2, 9.0, 11.4, 3.56, -5.0, wsWallMat, false, false);
  [-7.2, -2.8].forEach((wz, idx) => {
    const bay = buildWindowBay(archMats, windowGlowMeshes, true, idx === 0 ? 'green' : 'blue', idx === 0, 30 + idx);
    bay.position.set(7.24, 5.8, wz);
    bay.rotation.y = -Math.PI / 2;
    worldGroup.add(bay);
  });
  const wsRoofGrp = new THREE.Group();
  wsRoofGrp.position.set(11.4, 0, -5.0);
  buildRooftopDetails(wsRoofGrp, 8.2, 9.2, 10.66, archMats, 5);
  worldGroup.add(wsRoofGrp);

  // Illuminated Arabic workshop sign "ورشة مِفَك"
  const wsSignFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.26, 4.6), archMats.darkMetalMat);
  wsSignFrame.position.set(7.1, 3.55, -5.0);
  const wsSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 1.15, 4.4),
    new THREE.MeshStandardMaterial({
      map: textures.signWorkshop,
      emissive: 0xf59e0b,
      emissiveMap: textures.signWorkshop,
      emissiveIntensity: 0.28,
      roughness: 0.35,
    })
  );
  wsSign.position.set(7.08, 3.55, -5.0);
  // Official MEFAK emblem plaque beside main workshop entrance sign (1:1 aspect ratio)
  const wsLogoFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.26, 1.26), archMats.darkMetalMat);
  wsLogoFrame.position.set(7.1, 3.55, -2.08);
  const wsLogoFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.14, 1.14),
    new THREE.MeshStandardMaterial({
      map: textures.officialLogo,
      emissive: 0xffffff,
      emissiveMap: textures.officialLogo,
      emissiveIntensity: 0.2,
      roughness: 0.28,
    })
  );
  wsLogoFace.rotation.y = -Math.PI / 2;
  wsLogoFace.position.set(6.97, 3.55, -2.08);
  // Official MEFAK framed wall emblem inside workshop above the workbench
  const wsWallLogoFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.42, 1.42), archMats.darkMetalMat);
  wsWallLogoFrame.position.set(15.22, 2.38, -5.0);
  const wsWallLogoFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshStandardMaterial({
      map: textures.officialLogo,
      emissive: 0xffffff,
      emissiveMap: textures.officialLogo,
      emissiveIntensity: 0.14,
      roughness: 0.32,
    })
  );
  wsWallLogoFace.rotation.y = -Math.PI / 2;
  wsWallLogoFace.position.set(15.17, 2.38, -5.0);
  worldGroup.add(wsSignFrame, wsSign, wsLogoFrame, wsLogoFace, wsWallLogoFrame, wsWallLogoFace);

  const wsDoorPivot = new THREE.Group();
  wsDoorPivot.position.set(7.4, 0.16, -5.9);
  const wsDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.55, 1.8), archMats.corrugatedMat);
  wsDoorLeaf.position.set(0, 1.275, 0.9);
  wsDoorPivot.add(wsDoorLeaf);
  worldGroup.add(wsDoorPivot);
  interactives.push({
    prompt: { id: 'door_workshop', labelAr: 'باب الورشة', labelEn: 'Workshop Door', actionType: 'door_workshop', icon: 'door', distance: 0 },
    pos: new THREE.Vector3(7.4, 1.2, -5.0),
    radius: 2.3,
    mesh: wsDoorPivot,
  });

  const workshopLight = new THREE.PointLight(0xfff1d6, 3.0, 16, 1.3);
  workshopLight.position.set(11.6, 3.1, -5.0);
  worldGroup.add(workshopLight);

  const wsSw = addBox(0.08, 0.24, 0.16, 7.6, 1.35, -3.5, furnMats.ceramic, false, false);
  interactives.push({
    prompt: { id: 'light_workshop', labelAr: 'مفتاح نور الورشة', labelEn: 'Workshop Light', actionType: 'light_workshop', icon: 'lamp', distance: 0 },
    pos: new THREE.Vector3(7.8, 1.3, -3.5),
    radius: 2.0,
    mesh: wsSw,
  });

  // Hero Pegboard Workshop Workbench
  const benchBuilt = buildWorkshopBench(furnMats);
  benchBuilt.position.set(13.7, 0.18, -5.0);
  worldGroup.add(benchBuilt);
  addCollider(13.7, -5.0, 1.42, 3.44);

  const repairMat = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.02, 1.45),
    new THREE.MeshStandardMaterial({ color: 0x164e63, roughness: 0.72 })
  );
  repairMat.position.set(13.65, 1.16, -5.0);
  worldGroup.add(repairMat);

  const benchRadioMount = new THREE.Group();
  benchRadioMount.position.set(13.65, 1.45, -5.0);
  benchRadioMount.rotation.y = -Math.PI / 2;
  benchRadioMount.scale.setScalar(0.5);
  worldGroup.add(benchRadioMount);

  interactives.push({
    prompt: { id: 'workbench', labelAr: 'تربيزة التصليح (الراديو)', labelEn: 'Repair Workbench (Radio)', actionType: 'workbench', icon: 'wrench', distance: 0 },
    pos: new THREE.Vector3(12.9, 1.1, -5.0),
    radius: 2.5,
    mesh: benchBuilt,
  });

  // Metal rolling workshop stool
  const stoolGrp = new THREE.Group();
  const stSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 14), furnMats.steel);
  stSeat.position.y = 0.56;
  const stPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.48, 8), furnMats.chrome);
  stPost.position.y = 0.3;
  const stBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 10), furnMats.steel);
  stBase.position.y = 0.08;
  stoolGrp.add(stSeat, stPost, stBase);
  stoolGrp.position.set(12.5, 0.18, -5.1);
  worldGroup.add(stoolGrp);

  const drawer = addBox(1.8, 1.0, 0.65, 11.4, 0.18, -8.9, archMats.darkMetalMat, true);
  interactives.push({
    prompt: { id: 'parts_drawer', labelAr: 'أدراج قطع الغيار والشنطة', labelEn: 'Parts Drawer & Inventory', actionType: 'parts_drawer', icon: 'cabinet', distance: 0 },
    pos: new THREE.Vector3(11.4, 1.0, -8.2),
    radius: 2.1,
    mesh: drawer,
  });

  // =========================================================================
  // 5. COFFEE SHOP ("قهوة المعلم"), GROCERY ("بقالة البركة"), BAKERY & FOUL CART
  // =========================================================================
  const ahwaGroup = buildCoffeeShop(textures, archMats, windowGlowMeshes);
  worldGroup.add(ahwaGroup);
  addCollider(10.6, 5.5, 2.8, 7.6);
  interactives.push({
    prompt: { id: 'ahwa', labelAr: 'قهوة المعلم (اطلب شاي وقهوة)', labelEn: "El-Moallem's Coffee Shop", actionType: 'ahwa', icon: 'coffee', distance: 0 },
    pos: new THREE.Vector3(6.2, 1.0, 5.5),
    radius: 3.1,
  });

  // Grocery Shop "بقالة البركة" with awning, corrugated roll shutter, poster & wooden produce crates!
  addBox(5.2, 3.8, 7.6, -10.0, 0.16, 6.0, ochreMat, true);
  const grocSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 1.15, 4.7),
    new THREE.MeshStandardMaterial({ map: textures.signGrocery, roughness: 0.4, emissive: 0x16a34a, emissiveMap: textures.signGrocery, emissiveIntensity: 0.22 })
  );
  grocSign.position.set(-7.32, 3.45, 6.0);
  const grocAwning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 7.2), new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85 }));
  grocAwning.position.set(-6.4, 2.75, 6.0);
  grocAwning.rotation.z = 0.2;
  const grocShutter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 3.2), archMats.corrugatedMat);
  grocShutter.position.set(-7.34, 1.36, 5.9);
  const grocPoster = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.2), new THREE.MeshStandardMaterial({ map: textures.posterEgypt, roughness: 0.72 }));
  grocPoster.rotation.y = Math.PI / 2;
  grocPoster.position.set(-7.37, 1.75, 3.5);
  worldGroup.add(grocSign, grocAwning, grocShutter, grocPoster);
  // Outdoor produce crates packed with sculpted tomatoes, oranges & limes
  const fruitGeo = new THREE.SphereGeometry(0.068, 8, 6);
  const fruitColors = [0xdc2626, 0xf97316, 0x65a30d];
  [4.8, 5.7, 6.6].forEach((cz, idx) => {
    addBox(0.62, 0.36, 0.72, -6.65, 0.16, cz, furnMats.benchOak, false, true);
    const fMat = new THREE.MeshStandardMaterial({ color: fruitColors[idx], roughness: 0.42, metalness: 0.02 });
    const inst = new THREE.InstancedMesh(fruitGeo, fMat, 18);
    let fi = 0;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        for (let l = 0; l < 2; l++) {
          dummy.position.set(
            -6.82 + r * 0.16 + l * 0.04,
            0.54 + l * 0.085,
            cz - 0.21 + c * 0.2 + l * 0.03
          );
          dummy.scale.set(1, 0.92, 1);
          dummy.updateMatrix();
          inst.setMatrixAt(fi++, dummy.matrix);
        }
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    worldGroup.add(inst);
  });
  dummy.scale.set(1, 1, 1);
  interactives.push({
    prompt: { id: 'grocery', labelAr: 'بقالة البركة (اطلب ده)', labelEn: 'El-Baraka Grocery (Store)', actionType: 'grocery', icon: 'store', distance: 0 },
    pos: new THREE.Vector3(-6.2, 1.0, 6.0),
    radius: 2.9,
  });

  // Small Baladi Bakery Kiosk (relocated slightly south beside grocery so Restaurant occupies Z:-13.2 cleanly)
  addBox(4.0, 3.2, 3.0, -17.6, 0.16, 4.0, warmMat, true);
  const bakSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.9, 2.6),
    new THREE.MeshStandardMaterial({ map: textures.signBakery, roughness: 0.48 })
  );
  bakSign.position.set(-15.5, 2.9, 4.0);
  worldGroup.add(bakSign);

  // Detailed Foul Cart (عربية فول)
  const cartBuilt = buildFoulCart(textures);
  cartBuilt.position.set(-4.6, 0.16, 10.6);
  worldGroup.add(cartBuilt);
  addCollider(-4.6, 10.6, 1.3, 2.1);
  interactives.push({
    prompt: { id: 'street_vendor', labelAr: 'عربية الفول (أكل سريع)', labelEn: 'Street Foul Cart', actionType: 'street_vendor', icon: 'beans', distance: 0 },
    pos: new THREE.Vector3(-4.2, 0.9, 10.6),
    radius: 2.4,
    mesh: cartBuilt,
  });

  // =========================================================================
  // 6. BUYABLE & PLACEABLE 3D FURNITURE ("اطلب ده" unlocks!)
  // =========================================================================
  const regFurn = (id: string, obj: THREE.Object3D) => {
    obj.visible = false;
    worldGroup.add(obj);
    furnitureMeshes.set(id, obj);
  };

  const fSofa = buildSofa(furnMats, furnMats.fabricNavy);
  fSofa.rotation.y = Math.PI / 2;
  fSofa.position.set(-12.2, 0.18, -3.2);
  regFurn('furn_sofa_classic', fSofa);

  const fChair = buildSofa(furnMats);
  fChair.scale.set(0.45, 1, 1);
  fChair.position.set(-8.6, 0.18, -1.8);
  regFurn('furn_armchair', fChair);

  const fLamp = new THREE.Group();
  const flPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 1.75, 10), archMats.brassMat);
  flPole.position.y = 0.875;
  const flShade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.38, 16), new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.85, roughness: 0.6 }));
  flShade.position.y = 1.78;
  fLamp.add(flPole, flShade);
  fLamp.position.set(-8.4, 0.18, -0.9);
  regFurn('furn_lamp_floor', fLamp);

  const fShelf = new THREE.Group();
  for (let sy = 0.2; sy <= 1.8; sy += 0.5) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 1.55), furnMats.walnut);
    sh.position.y = sy;
    fShelf.add(sh);
  }
  [-0.75, 0.75].forEach((sz) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.9, 0.05), furnMats.walnut);
    side.position.set(0, 0.95, sz);
    fShelf.add(side);
  });
  fShelf.position.set(-8.2, 0.18, -7.8);
  regFurn('furn_shelf_decor', fShelf);

  const fRug = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.9), new THREE.MeshStandardMaterial({ map: textures.egyptianRug, roughness: 0.92 }));
  fRug.rotation.x = -Math.PI / 2;
  fRug.position.set(-10.2, 0.2, -3.2);
  regFurn('furn_rug_egypt', fRug);

  const fPlant = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 12), terraMat);
  pot.position.y = 0.21;
  const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 }));
  leaf.position.y = 0.72;
  fPlant.add(pot, leaf);
  fPlant.position.set(-8.3, 0.18, -5.6);
  regFurn('furn_plant', fPlant);

  const fWsCab = new THREE.Group();
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.85, 0.7), furnMats.steel);
  cabBody.position.y = 0.925;
  fWsCab.add(cabBody);
  fWsCab.position.set(14.5, 0.18, -1.7);
  regFurn('furn_ws_cabinet', fWsCab);

  const fWsLamp = new THREE.Group();
  const wArm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), archMats.darkMetalMat);
  wArm.position.y = 0.36;
  const wHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.42), new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 1.2 }));
  wHead.position.set(-0.18, 0.72, 0);
  fWsLamp.add(wArm, wHead);
  fWsLamp.position.set(14.1, 1.15, -4.1);
  regFurn('furn_ws_lamp', fWsLamp);

  const fBedDeluxe = buildBed(furnMats, 2.15);
  fBedDeluxe.position.set(-14.15, 0.18, -1.25);
  regFurn('furn_bed_deluxe', fBedDeluxe);

  const fChairs = new THREE.Group();
  [-1.0, 1.0].forEach((dx) => {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.45), furnMats.walnut);
    ch.position.set(-12.2 + dx, 0.42, -6.4);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.45), furnMats.walnut);
    back.position.set(-12.2 + dx * 1.18, 0.84, -6.4);
    fChairs.add(ch, back);
  });
  regFurn('furn_dining_table', fChairs);

  const fArt = new THREE.Group();
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 1.65), archMats.brassMat);
  const artCanvas = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.85, 1.45), new THREE.MeshStandardMaterial({ map: textures.egyptianRug, roughness: 0.6 }));
  fArt.add(artFrame, artCanvas);
  fArt.position.set(-15.26, 2.05, -4.2);
  regFurn('furn_wall_art', fArt);

  const fToolbox = new THREE.Group();
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.32), new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.55, roughness: 0.35 }));
  tb.position.y = 0.15;
  const tbH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), furnMats.chrome);
  tbH.position.y = 0.32;
  fToolbox.add(tb, tbH);
  fToolbox.position.set(13.6, 1.15, -3.7);
  regFurn('furn_ws_toolbox', fToolbox);

  const fPsu = new THREE.Group();
  const psuBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.46), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4, metalness: 0.35 }));
  psuBody.position.y = 0.14;
  const psuScreen = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 0.18), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.9 }));
  psuScreen.position.set(-0.22, 0.18, 0);
  fPsu.add(psuBody, psuScreen);
  fPsu.position.set(13.85, 1.15, -6.0);
  regFurn('furn_ws_bench_pro', fPsu);

  // =========================================================================
  // 7. REALISTIC ARTICULATED EGYPTIAN NPCs & PASSING/PARKED VEHICLES
  // =========================================================================
  const addNpc = (
    opts: Parameters<typeof createHumanModel>[1],
    x: number,
    z: number,
    zMin: number,
    zMax: number,
    speed: number,
    pose: HumanPose,
    stationary = false,
    yaw = 0
  ) => {
    const rig = createHumanModel(textures, opts);
    rig.group.position.set(x, 0.16, z);
    rig.group.rotation.y = yaw;
    worldGroup.add(rig.group);
    npcs.push({ rig, pose, baseX: x, zMin, zMax, dir: 1, speed, phase: Math.random() * 6.28, stationary });
  };

  // Walking neighborhood residents in authentic galabeyas & casual clothing
  addNpc({ outfit: 'galabeya', topColor: 0xe6dfd1, accentColor: 0x92400e, headwear: 'taqiya', faceVariant: 'A', heightScale: 1.02 }, -5.2, -2, -20, 18, 1.32, 'walk');
  addNpc({ outfit: 'casual', topColor: 0x1e40af, bottomColor: 0x1f2937, headwear: 'hair', faceVariant: 'C', heightScale: 0.98 }, 5.0, 12, -18, 22, 1.18, 'walk');
  addNpc({ outfit: 'galabeya', topColor: 0x3b5978, accentColor: 0xd6c7ab, headwear: 'bald_sides', faceVariant: 'B', heightScale: 1.0 }, -5.5, 14, -18, 20, 0.95, 'walk');
  addNpc({ outfit: 'casual', topColor: 0x7c2d12, bottomColor: 0x334155, headwear: 'cap', faceVariant: 'A', heightScale: 1.03 }, 4.9, -12, -22, 16, 1.4, 'walk');

  // Standing animated Foul Vendor & Ahwa Waiter (talking gestures!)
  addNpc({ outfit: 'vendor', topColor: 0xf1ece0, accentColor: 0x991b1b, headwear: 'taqiya', faceVariant: 'A' }, -5.45, 10.6, 10.6, 10.6, 0, 'talk', true, Math.PI / 2);
  addNpc({ outfit: 'waiter', topColor: 0xe5e7eb, accentColor: 0x14532d, headwear: 'hair', faceVariant: 'B' }, 6.75, 5.5, 5.5, 5.5, 0, 'talk', true, -Math.PI / 2);

  // Two SEATED patrons drinking tea at "قهوة المعلم" tables!
  addNpc({ outfit: 'galabeya', topColor: 0xc2b299, accentColor: 0x451a03, headwear: 'taqiya', faceVariant: 'B' }, 6.0, 2.55, 2.55, 2.55, 0, 'sit', true, 0);
  addNpc({ outfit: 'casual', topColor: 0x0f766e, bottomColor: 0x1e293b, headwear: 'bald_sides', faceVariant: 'C' }, 6.0, 6.24, 6.24, 6.24, 0, 'sit', true, Math.PI);

  // Soft feathered radial contact shadow decal builder so vehicles feel firmly grounded on asphalt
  const contactShadowTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
    grad.addColorStop(0, 'rgba(5,7,10,0.68)');
    grad.addColorStop(0.55, 'rgba(5,7,10,0.36)');
    grad.addColorStop(1, 'rgba(5,7,10,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const makeContactShadow = (w: number, l: number) => {
    const cs = new THREE.Mesh(new THREE.PlaneGeometry(w, l), contactShadowMat);
    cs.rotation.x = -Math.PI / 2;
    cs.position.y = 0.015;
    return cs;
  };

  // Contoured Cairo Taxi, Sedan, Cross-Street Traffic, Parked Car, Tok-Tok & Sidewalk Motorbike
  const taxi = buildSedanCar(0xfacc15, true);
  taxi.add(makeContactShadow(2.2, 4.7));
  taxi.position.set(-2.0, 0, -18);
  worldGroup.add(taxi);
  vehicles.push({ group: taxi, axis: 'z', posMin: -44, posMax: 44, speed: 5.2, baseSpeed: 5.2, dir: 1, halfW: 0.98, halfD: 2.15 });

  const blueSedan = buildSedanCar(0x1e3a8a, false);
  blueSedan.add(makeContactShadow(2.2, 4.7));
  blueSedan.position.set(2.0, 0, 20);
  blueSedan.rotation.y = Math.PI;
  worldGroup.add(blueSedan);
  vehicles.push({ group: blueSedan, axis: 'z', posMin: -44, posMax: 44, speed: 4.5, baseSpeed: 4.5, dir: -1, halfW: 0.98, halfD: 2.15 });

  const crossCar = buildSedanCar(0x0f766e, false);
  crossCar.add(makeContactShadow(2.2, 4.7));
  crossCar.position.set(-30, 0, -20.0);
  crossCar.rotation.y = Math.PI / 2;
  worldGroup.add(crossCar);
  vehicles.push({ group: crossCar, axis: 'x', posMin: -44, posMax: 44, speed: 5.4, baseSpeed: 5.4, dir: 1, halfW: 2.15, halfD: 0.98 });

  const parkedCar = buildSedanCar(0xe5e7eb, false);
  parkedCar.add(makeContactShadow(2.2, 4.7));
  parkedCar.position.set(-3.1, 0, -13.5);
  worldGroup.add(parkedCar);
  addCollider(-3.1, -13.5, 2.0, 4.3);

  const toktok = buildTokTok();
  toktok.add(makeContactShadow(1.6, 2.5));
  toktok.position.set(-1.95, 0, 4.5);
  worldGroup.add(toktok);
  vehicles.push({ group: toktok, axis: 'z', posMin: -44, posMax: 44, speed: 4.8, baseSpeed: 4.8, dir: 1, halfW: 0.72, halfD: 1.1 });

  const bike = buildMotorbike(0xb91c1c);
  bike.add(makeContactShadow(0.95, 2.1));
  bike.position.set(4.95, 0.16, -9.2);
  bike.rotation.y = 0.28;
  worldGroup.add(bike);
  addCollider(4.95, -9.2, 0.75, 1.55);

  // Glowing 3D Waypoint Beacon (for open-world map navigation!)
  const waypointBeacon = new THREE.Group();
  const beaconRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.08, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.1 })
  );
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.y = 0.25;
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.45, 26, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide })
  );
  beaconBeam.position.y = 13.0;
  const beaconDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.52, 0),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.25 })
  );
  beaconDiamond.position.y = 3.2;
  waypointBeacon.add(beaconRing, beaconBeam, beaconDiamond);
  waypointBeacon.visible = false;
  worldGroup.add(waypointBeacon);

  // =========================================================================
  // 8. RAIN PARTICLES & BALANCED LIGHTING RIG
  // =========================================================================
  const rainCount = isSoftwareGl ? 320 : 820;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 44;
    rainPos[i * 3 + 1] = Math.random() * 19;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainPoints = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({ color: 0x93c5fd, size: 0.13, transparent: true, opacity: 0.65 })
  );
  rainPoints.visible = false;
  worldGroup.add(rainPoints);

  const hemiLight = new THREE.HemisphereLight(0xc4ddff, 0x7a5c3d, 0.82);
  worldGroup.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff0cc, 2.0);
  sunLight.position.set(18, 28, 12);
  sunLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 85;
    sunLight.shadow.camera.left = -28;
    sunLight.shadow.camera.right = 28;
    sunLight.shadow.camera.top = 28;
    sunLight.shadow.camera.bottom = -28;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    sunLight.shadow.radius = 3.0;
  }
  worldGroup.add(sunLight);

  const skyTop = new THREE.Color();
  const skyHor = new THREE.Color();
  const dayTop = new THREE.Color(0x2d69a8);
  const dayHor = new THREE.Color(0xdcd0be);
  const sunsetTop = new THREE.Color(0x4a3052);
  const sunsetHor = new THREE.Color(0xe58a54);
  const nightTop = new THREE.Color(0x060d1c);
  const nightHor = new THREE.Color(0x16243d);
  const rainTop = new THREE.Color(0x36414f);
  const rainHor = new THREE.Color(0x6b7785);

  // Attach modular Ismailia-scale open-world city expansion with LOD chunk culling
  const cityExpansion = buildIsmailiaCityExpansion(
    textures,
    asphaltMat,
    colliders,
    interactives,
    vehicles
  );
  worldGroup.add(cityExpansion.expansionGroup);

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
    waypointBeacon,
    asphaltMat,
    sunLight,
    hemiLight,
    applyLights: (lights: LightStates) => {
      homeLivingLight.intensity = lights.homeLiving ? 2.6 : 0.12;
      homeBedroomLight.intensity = lights.homeBedroom ? 1.9 : 0.08;
      homeKitchenLight.intensity = lights.homeKitchen ? 2.0 : 0.08;
      workshopLight.intensity = lights.workshop ? 3.0 : 0.18;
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
        skyTop.copy(rainTop);
        skyHor.copy(rainHor);
        rainPoints.visible = true;
        const arr = rainPoints.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < arr.count; i++) {
          let y = arr.getY(i) - 16 * dt;
          if (y < 0) y = 19;
          arr.setY(i, y);
        }
        arr.needsUpdate = true;
      } else {
        rainPoints.visible = false;
        if (isNight) {
          skyTop.copy(nightTop);
          skyHor.copy(nightHor);
        } else if (isSunset) {
          skyTop.copy(sunsetTop);
          skyHor.copy(sunsetHor);
        } else {
          skyTop.copy(dayTop);
          skyHor.copy(dayHor);
        }
      }

      if (weather === 'dusty') {
        skyHor.lerp(new THREE.Color(0xc8a472), 0.65);
        skyTop.lerp(new THREE.Color(0xb89c78), 0.45);
      } else if (weather === 'cloudy') {
        skyTop.lerp(new THREE.Color(0x6c7d8f), 0.5);
        skyHor.lerp(new THREE.Color(0xa6b0ba), 0.5);
      }

      skyUniforms.uTopColor.value.copy(skyTop);
      skyUniforms.uHorizonColor.value.copy(skyHor);
      skyUniforms.uNightAmount.value = isNight ? 1.0 : isSunset ? 0.22 : 0.0;
      skyUniforms.uCloudCover.value = weather === 'rainy' ? 0.92 : weather === 'cloudy' ? 0.72 : weather === 'dusty' ? 0.48 : 0.34;
      scene.background = skyHor.clone();
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(skyHor);
        scene.fog.density = weather === 'dusty' ? 0.011 : weather === 'rainy' ? 0.0085 : 0.0022;
      }

      // Wet rain road surface reflection upgrade (honors reflectionsEnabled override)
      const isWet = weather === 'rainy' && reflectionsEnabled;
      const targetRough = isWet ? 0.22 : reflectionsEnabled ? 0.88 : 0.96;
      const targetMetal = isWet ? 0.28 : reflectionsEnabled ? 0.05 : 0.02;
      asphaltMat.roughness = THREE.MathUtils.damp(asphaltMat.roughness, targetRough, 1.5, dt);
      asphaltMat.metalness = THREE.MathUtils.damp(asphaltMat.metalness, targetMetal, 1.5, dt);

      const sunAngle = ((t - 6) / 12) * Math.PI;
      sunLight.position.set(Math.cos(sunAngle) * 32, Math.max(4, Math.sin(sunAngle) * 36), 14);
      skyUniforms.uSunDir.value.copy(sunLight.position).normalize();
      skyUniforms.uSunColor.value.setHex(isNight ? 0x6b8fd4 : isSunset ? 0xffa454 : 0xfff2cc);

      const dayFactor = isNight ? 0.28 : weather === 'rainy' ? 0.58 : isSunset ? 0.88 : 1.0;
      sunLight.intensity = 2.0 * dayFactor;
      sunLight.color.setHex(isNight ? 0x6b8fd4 : isSunset ? 0xffa65c : 0xfff0cc);
      hemiLight.intensity = isNight ? 0.36 : 0.82;
      hemiLight.color.setHex(isNight ? 0x2c446e : isSunset ? 0xf2b58e : weather === 'rainy' ? 0x9aa8b8 : 0xc4ddff);
      hemiLight.groundColor.setHex(isNight ? 0x1c1e24 : isSunset ? 0x5c3e2e : 0x7a5c3d);

      streetLamps.forEach((pl) => {
        pl.intensity = isNight || weather === 'rainy' ? 3.5 : 0;
      });
      windowGlowMeshes.forEach((wm) => {
        const m = wm.material as THREE.MeshStandardMaterial;
        if (m && m.emissive) m.emissiveIntensity = isNight ? 1.05 : 0.1;
      });
    },
    updateLivingWorld: (dt: number, elapsed: number, blockedRects: ColliderBox[] = [], playerX = 0, playerZ = 0) => {
      skyUniforms.uTime.value = elapsed;
      cityExpansion.update(dt, elapsed, playerX, playerZ);
      if (waypointBeacon.visible) {
        waypointBeacon.children[2].rotation.y = elapsed * 1.8;
        waypointBeacon.children[2].position.y = 3.2 + Math.sin(elapsed * 3.0) * 0.35;
      }

      npcs.forEach((n) => {
        if (!n.stationary) {
          n.rig.group.position.z += n.dir * n.speed * dt;
          if (n.rig.group.position.z > n.zMax) n.dir = -1;
          if (n.rig.group.position.z < n.zMin) n.dir = 1;
          n.rig.group.rotation.y = n.dir > 0 ? 0 : Math.PI;
        }
        n.rig.updatePose(n.pose, elapsed, n.phase);
      });

      // Traffic AI with obstacle & vehicle-to-vehicle yielding so cars NEVER clip through each other or player!
      vehicles.forEach((v, idx) => {
        const step = v.dir * v.baseSpeed * dt;
        const nx = v.axis === 'x' ? v.group.position.x + step : v.group.position.x;
        const nz = v.axis === 'z' ? v.group.position.z + step : v.group.position.z;
        const lookPad = 1.65;
        let blocked = false;

        // Check against other moving traffic vehicles
        for (let j = 0; j < vehicles.length; j++) {
          if (idx === j) continue;
          const o = vehicles[j];
          if (
            Math.abs(nx - o.group.position.x) < v.halfW + o.halfW + (v.axis === 'x' ? lookPad : 0.25) &&
            Math.abs(nz - o.group.position.z) < v.halfD + o.halfD + (v.axis === 'z' ? lookPad : 0.25)
          ) {
            blocked = true;
            break;
          }
        }
        // Check against dynamic blocked rects (player, owned car, taxi)
        if (!blocked) {
          for (let b = 0; b < blockedRects.length; b++) {
            const r = blockedRects[b];
            const frontX = v.axis === 'x' ? nx + v.dir * (v.halfW + 1.2) : nx;
            const frontZ = v.axis === 'z' ? nz + v.dir * (v.halfD + 1.2) : nz;
            if (
              frontX + v.halfW > r.minX &&
              frontX - v.halfW < r.maxX &&
              frontZ + v.halfD > r.minZ &&
              frontZ - v.halfD < r.maxZ
            ) {
              blocked = true;
              break;
            }
          }
        }

        if (!blocked) {
          if (v.axis === 'z') {
            v.group.position.z += step;
            if (v.dir > 0 && v.group.position.z > v.posMax) v.group.position.z = v.posMin;
            if (v.dir < 0 && v.group.position.z < v.posMin) v.group.position.z = v.posMax;
          } else {
            v.group.position.x += step;
            if (v.dir > 0 && v.group.position.x > v.posMax) v.group.position.x = v.posMin;
            if (v.dir < 0 && v.group.position.x < v.posMin) v.group.position.x = v.posMax;
          }
          v.speed = v.baseSpeed;
        } else {
          v.speed = 0;
        }
      });
    },
    setGraphicsOverrides: (opts) => {
      if (opts.cloudQuality) {
        skyUniforms.uCloudDetail.value = opts.cloudQuality === 'high' ? 1.0 : 0.0;
      }
      if (typeof opts.reflectionsEnabled === 'boolean') {
        reflectionsEnabled = opts.reflectionsEnabled;
      }
    },
  };
}
