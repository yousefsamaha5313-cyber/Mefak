import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraView,
  DoorStates,
  GameSettings,
  InteractionPrompt,
  LightStates,
  OwnedVehicle,
  PlacedFurniture,
  PlayerAppearance,
  PlayerZone,
  RadioRepairState,
  RepairPartId,
  TaxiStatus,
  WaypointState,
  WeatherType,
} from '../types';
import { VEHICLE_BY_ID } from '../data/vehicles';
import { MefakAudioEngine } from './audio';
import { ArticulatedHumanRig, createHumanModel } from './assets/humanModel';
import { applyVehicleCustomization, buildBicycle, buildMotorbike, buildSedanCar } from './assets/vehicles';
import { buildVintageRadio, VintageRadioRig } from './radioModel';
import { createProceduralTextures, ProceduralTextures } from './textures';
import { buildEgyptianWorld, ColliderBox, WorldHandles } from './worldBuilder';

export interface EngineCallbacks {
  onInteractPromptChange: (prompt: InteractionPrompt | null) => void;
  onZoneChange: (zone: PlayerZone) => void;
  onPlayerPosChange: (pos: { x: number; y: number; z: number; yaw: number }) => void;
  onRepairPartClick: (partId: RepairPartId) => void;
  onRepairPartHover: (partId: RepairPartId | null) => void;
  onInteractTrigger: (prompt: InteractionPrompt) => void;
  onVehicleDamage?: (vehicleId: string, bodyLoss: number, engineLoss: number, tireLoss: number) => void;
  onVehiclePosUpdate?: (vehicleId: string, x: number, z: number, yaw: number) => void;
  onDriveSpeedChange?: (speedKmh: number) => void;
  onTaxiStatusChange?: (status: TaxiStatus) => void;
  onTaxiArrivedDest?: (fareEgp: number) => void;
}

export interface EngineSyncState {
  screen: 'title' | 'playing';
  workbenchActive: boolean;
  cameraView: CameraView;
  settings: GameSettings;
  lights: LightStates;
  doors: DoorStates;
  placedFurniture: PlacedFurniture[];
  radioRepair: RadioRepairState;
  hour: number;
  minute: number;
  weather: WeatherType;
  appearance: PlayerAppearance;
  ownedVehicles: OwnedVehicle[];
  activeVehicleId: string | null;
  waypoint: WaypointState | null;
}

interface SpawnedVehicleEntry {
  id: string;
  mesh: THREE.Group;
  halfW: number;
  halfD: number;
  paintHex: string;
  wheelStyle: string;
}

interface ActiveTaxiSim {
  mesh: THREE.Group;
  status: TaxiStatus;
  routeToPlayer: { x: number; z: number }[];
  routeToDest: { x: number; z: number }[];
  wpIndex: number;
  fareEgp: number;
  destPos: { x: number; z: number };
}

const _vec3 = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _pointer = new THREE.Vector2();

export class MefakEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextures;
  private world: WorldHandles;
  private radioRig: VintageRadioRig;
  private workbenchStage: THREE.Group;
  private benchRadio: VintageRadioRig;
  private playerRig: ArticulatedHumanRig;
  private audio: MefakAudioEngine;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private raycaster = new THREE.Raycaster();

  private state: EngineSyncState;
  private playerPos = new THREE.Vector3(0, 0.16, 4.5);
  private playerYaw = Math.PI * 0.1;
  private playerPitch = -0.04;
  private keys = new Set<string>();
  private joyVec = { x: 0, y: 0 };
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private workbenchYaw = Math.PI;
  private workbenchPitch = 0.22;
  private workbenchZoom = 2.65;
  private footstepTimer = 0;
  private lastPromptId: string | null = null;
  private lastZone: PlayerZone = 'street';
  private lastPosReport = 0;
  private lastSpeedReport = 0;
  private lastVehPosReport = 0;
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private hoveredPart: RepairPartId | null = null;
  private lastHoverCheck = 0;

  // Dynamic owned vehicles & driving physics
  private spawnedVehicles = new Map<string, SpawnedVehicleEntry>();
  private driveSpeed = 0; // m/s signed
  private driveBounce = 0;
  private driveRoll = 0;
  private lastAppearanceSig = '';

  // Physical road-following taxi
  private taxiSim: ActiveTaxiSim | null = null;

  constructor(
    container: HTMLElement,
    initialState: EngineSyncState,
    initialPos: { x: number; y: number; z: number; yaw: number },
    audio: MefakAudioEngine,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.state = initialState;
    this.audio = audio;
    this.callbacks = callbacks;
    this.playerPos.set(initialPos.x, initialPos.y, initialPos.z);
    this.playerYaw = initialPos.yaw;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.applyPixelRatio();
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && initialState.settings.graphicsQuality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdcd0be);
    this.scene.fog = new THREE.FogExp2(0xdcd0be, 0.008);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.12, 260);

    this.textures = createProceduralTextures(this.renderer);
    this.world = buildEgyptianWorld(this.textures, this.isSoftwareGl);
    this.applyQualityShadowScale(initialState.settings.graphicsQuality);
    this.scene.add(this.world.worldGroup);

    this.radioRig = buildVintageRadio(this.textures);
    this.world.benchRadioMount.add(this.radioRig.root);

    // Elevated close-up repair workbench stage
    this.workbenchStage = new THREE.Group();
    this.workbenchStage.position.set(0, 68, 0);
    const deskSlab = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.3, 4.6),
      new THREE.MeshStandardMaterial({
        map: this.textures.workbenchWood,
        normalMap: this.textures.woodNormal,
        roughness: 0.56,
        metalness: 0.05,
      })
    );
    deskSlab.position.set(0, -1.05, 0);
    deskSlab.receiveShadow = true;
    const repairMat = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.04, 2.5),
      new THREE.MeshStandardMaterial({ color: 0x0f3d56, roughness: 0.72 })
    );
    repairMat.position.set(0, -0.88, 0);
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 6.2, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x1e2b3c, roughness: 0.85 })
    );
    backWall.position.set(0, 1.8, -2.3);
    const benchKey = new THREE.PointLight(0xfff1d6, 9.5, 16, 1.2);
    benchKey.position.set(1.6, 2.8, 2.8);
    const benchFill = new THREE.PointLight(0x93c5fd, 4.5, 15, 1.2);
    benchFill.position.set(-2.4, 1.4, -2.2);

    this.benchRadio = buildVintageRadio(this.textures);
    this.benchRadio.root.position.set(0, 0.02, 0);

    const trayMat = new THREE.MeshStandardMaterial({ color: 0xd0d7e2, metalness: 0.92, roughness: 0.22 });
    const trayBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.64), trayMat);
    trayBase.position.set(-1.62, -0.84, 0.45);
    const trayLip = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.09, 0.7), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.38 }));
    trayLip.position.set(-1.62, -0.85, 0.45);
    [-0.25, -0.05, 0.14].forEach((ox, i) => {
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 10), trayMat);
      sc.position.set(-1.62 + ox, -0.805, 0.38 + (i % 2) * 0.12);
      this.workbenchStage.add(sc);
    });
    const benchDmm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.88), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38 }));
    benchDmm.position.set(1.66, -0.8, 0.35);
    benchDmm.rotation.y = -0.25;
    const benchDmmDial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
    benchDmmDial.position.set(1.69, -0.71, 0.45);
    const benchDmmScreen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.24), new THREE.MeshStandardMaterial({ color: 0x86efac, emissive: 0x22c55e, emissiveIntensity: 0.45 }));
    benchDmmScreen.position.set(1.61, -0.72, 0.12);
    benchDmmScreen.rotation.y = -0.25;
    const spareCapProp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.32 }));
    spareCapProp.position.set(-1.55, -0.75, 0.48);

    this.workbenchStage.add(
      deskSlab,
      repairMat,
      backWall,
      benchKey,
      benchFill,
      trayLip,
      trayBase,
      benchDmm,
      benchDmmDial,
      benchDmmScreen,
      spareCapProp,
      this.benchRadio.root
    );
    this.workbenchStage.visible = false;
    this.scene.add(this.workbenchStage);

    // Player articulated human avatar (customizable via Clothing Store & Barbershop!)
    this.playerRig = createHumanModel(this.textures, {
      outfit: 'mechanic',
      topColor: 0x1e3a8a,
      accentColor: 0xd97706,
      bottomColor: 0x1f2937,
      headwear: 'hair',
      faceVariant: 'A',
    });
    this.syncAppearance(initialState.appearance);
    this.scene.add(this.playerRig.group);

    this.world.applyLights(initialState.lights);
    this.world.applyFurniture(initialState.placedFurniture);
    this.syncOwnedVehicles(initialState.ownedVehicles);
    this.syncWaypoint(initialState.waypoint);
    this.radioRig.applyState(initialState.radioRepair, 1);
    this.benchRadio.applyState(initialState.radioRepair, 1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.tick();
  }

  private applyQualityShadowScale(q: GameSettings['graphicsQuality']): void {
    if (this.isSoftwareGl) return;
    const size = q === 'ultra' || q === 'high' ? 2048 : 1024;
    this.world.sunLight.castShadow = q !== 'low';
    this.renderer.toneMappingExposure = q === 'ultra' ? 1.12 : 1.06;
    if (this.world.sunLight.shadow.mapSize.width !== size) {
      this.world.sunLight.shadow.mapSize.width = size;
      this.world.sunLight.shadow.mapSize.height = size;
      this.world.sunLight.shadow.map?.dispose();
      this.world.sunLight.shadow.map = null;
    }
  }

  private applyPixelRatio(): void {
    const q = this.state.settings.graphicsQuality;
    const target = this.isSoftwareGl
      ? 1
      : q === 'low'
      ? 1
      : q === 'medium'
      ? Math.min(window.devicePixelRatio, 1.5)
      : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(target);
  }

  private syncAppearance(app: PlayerAppearance): void {
    const sig = `${app.shirtColor}|${app.pantsColor}|${app.jacketColor ?? ''}|${app.shoesColor}|${app.outfit}|${app.hairStyle}|${app.beardStyle}|${app.hairColor}`;
    if (sig !== this.lastAppearanceSig) {
      this.lastAppearanceSig = sig;
      this.playerRig.applyAppearance(app);
    }
  }

  private syncOwnedVehicles(list: OwnedVehicle[]): void {
    const keepIds = new Set<string>();
    for (const v of list) {
      if (v.inGarage) continue;
      keepIds.add(v.id);
      const cat = VEHICLE_BY_ID[v.catalogId];
      let entry = this.spawnedVehicles.get(v.id);
      if (!entry) {
        let mesh: THREE.Group;
        let halfW = 0.95;
        let halfD = 2.1;
        if (cat?.type === 'motorcycle') {
          mesh = buildMotorbike(new THREE.Color(v.paintHex).getHex());
          halfW = 0.42;
          halfD = 0.95;
        } else if (cat?.type === 'bicycle') {
          mesh = buildBicycle(new THREE.Color(v.paintHex).getHex());
          halfW = 0.35;
          halfD = 0.8;
        } else {
          mesh = buildSedanCar(new THREE.Color(v.paintHex).getHex(), v.catalogId === 'car_taxi_edition');
        }
        mesh.position.set(v.parkedPos.x, 0.0, v.parkedPos.z);
        mesh.rotation.y = v.parkedPos.yaw;
        this.scene.add(mesh);
        entry = { id: v.id, mesh, halfW, halfD, paintHex: v.paintHex, wheelStyle: v.wheelStyle };
        this.spawnedVehicles.set(v.id, entry);
        applyVehicleCustomization(mesh, v.paintHex, v.wheelStyle);
      } else {
        if (entry.paintHex !== v.paintHex || entry.wheelStyle !== v.wheelStyle) {
          entry.paintHex = v.paintHex;
          entry.wheelStyle = v.wheelStyle;
          applyVehicleCustomization(entry.mesh, v.paintHex, v.wheelStyle);
        }
        // Only overwrite world transform if player is NOT actively driving it right now
        if (this.state.activeVehicleId !== v.id) {
          entry.mesh.position.set(v.parkedPos.x, 0, v.parkedPos.z);
          entry.mesh.rotation.y = v.parkedPos.yaw;
        }
      }
    }
    // Clean up vehicles stored back in garage or sold
    this.spawnedVehicles.forEach((entry, id) => {
      if (!keepIds.has(id)) {
        this.scene.remove(entry.mesh);
        this.spawnedVehicles.delete(id);
      }
    });
  }

  private syncWaypoint(wp: WaypointState | null): void {
    if (!wp) {
      this.world.waypointBeacon.visible = false;
      return;
    }
    this.world.waypointBeacon.visible = true;
    this.world.waypointBeacon.position.set(wp.x, 0, wp.z);
  }

  public syncState(next: EngineSyncState): void {
    const prevQ = this.state.settings.graphicsQuality;
    const prevActiveVeh = this.state.activeVehicleId;
    this.state = next;
    if (prevQ !== next.settings.graphicsQuality) {
      this.applyPixelRatio();
      this.renderer.shadowMap.enabled = !this.isSoftwareGl && next.settings.graphicsQuality !== 'low';
      this.applyQualityShadowScale(next.settings.graphicsQuality);
    }
    if (prevActiveVeh && !next.activeVehicleId) {
      // Exited vehicle cleanly
      this.driveSpeed = 0;
      this.callbacks.onDriveSpeedChange?.(0);
    }
    this.world.applyLights(next.lights);
    this.world.applyFurniture(next.placedFurniture);
    this.syncAppearance(next.appearance);
    this.syncOwnedVehicles(next.ownedVehicles);
    this.syncWaypoint(next.waypoint);
    this.workbenchStage.visible = next.workbenchActive;
  }

  /** Spawns a real physical Taxi that drives along road waypoints to pick up the player! */
  public dispatchTaxi(
    routeToPlayer: { x: number; z: number }[],
    routeToDest: { x: number; z: number }[],
    destPos: { x: number; z: number },
    fareEgp: number
  ): void {
    if (this.taxiSim) {
      this.scene.remove(this.taxiSim.mesh);
      this.taxiSim = null;
    }
    const mesh = buildSedanCar(0xfacc15, true);
    const startPt = routeToPlayer[0] ?? { x: 0, z: -36 };
    mesh.position.set(startPt.x, 0, startPt.z);
    this.scene.add(mesh);

    this.taxiSim = {
      mesh,
      status: 'approaching',
      routeToPlayer,
      routeToDest,
      wpIndex: 1,
      fareEgp,
      destPos,
    };
    this.callbacks.onTaxiStatusChange?.('approaching');
  }

  public boardTaxi(): void {
    if (!this.taxiSim || this.taxiSim.status !== 'waiting') return;
    this.taxiSim.status = 'riding';
    this.taxiSim.wpIndex = 0;
    this.callbacks.onTaxiStatusChange?.('riding');
  }

  public cancelTaxi(): void {
    if (!this.taxiSim) return;
    this.scene.remove(this.taxiSim.mesh);
    this.taxiSim = null;
    this.callbacks.onTaxiStatusChange?.('idle');
  }

  public setJoystick(x: number, y: number): void {
    this.joyVec.x = x;
    this.joyVec.y = y;
  }

  public teleportPlayer(x: number, z: number, yaw = 0): void {
    this.playerPos.set(x, 0.16, z);
    this.playerYaw = yaw;
    this.playerPitch = -0.04;
    this.driveSpeed = 0;
    this.reportZone(true);
    this.callbacks.onPlayerPosChange({ x, y: 0.16, z, yaw });
  }

  public getSafeExitSpot(vehId: string): { x: number; z: number } {
    const e = this.spawnedVehicles.get(vehId);
    if (!e) return { x: this.playerPos.x, z: this.playerPos.z };
    const sideDist = e.halfW + 0.95;
    const candidates = [
      { x: e.mesh.position.x + Math.cos(e.mesh.rotation.y) * sideDist, z: e.mesh.position.z - Math.sin(e.mesh.rotation.y) * sideDist },
      { x: e.mesh.position.x - Math.cos(e.mesh.rotation.y) * sideDist, z: e.mesh.position.z + Math.sin(e.mesh.rotation.y) * sideDist },
      { x: e.mesh.position.x, z: e.mesh.position.z + e.halfD + 1.0 },
    ];
    for (const c of candidates) {
      if (!this.collidesStatic(c.x, c.z, 0.4)) return c;
    }
    return { x: e.mesh.position.x, z: e.mesh.position.z };
  }

  public rotateWorkbenchRadio(deltaYaw: number): void {
    this.workbenchYaw += deltaYaw;
  }

  public flipWorkbenchRadio(): void {
    const norm = ((this.workbenchYaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    this.workbenchYaw = Math.abs(norm - Math.PI) < Math.PI / 2 ? 0 : Math.PI;
  }

  public triggerNearestInteraction(): void {
    const nearest = this.findNearestInteractive();
    if (nearest) this.callbacks.onInteractTrigger(nearest);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event) => e.preventDefault();

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onBlur = () => {
    this.keys.clear();
    this.draggingLook = false;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keys.add(e.code);
    if (e.code === 'KeyE' && this.state.screen === 'playing' && !this.state.workbenchActive) {
      this.triggerNearestInteraction();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code);

  private onPointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    this.draggingLook = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.state.screen !== 'playing') return;
    if (this.draggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      const sens = 0.0045 * this.state.settings.cameraSensitivity;
      if (this.state.workbenchActive) {
        this.workbenchYaw -= dx * sens * 1.4;
        this.workbenchPitch = THREE.MathUtils.clamp(this.workbenchPitch + dy * sens * 1.1, -0.55, 0.95);
      } else {
        this.playerYaw -= dx * sens;
        this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * sens, -0.68, 0.65);
      }
      return;
    }
    if (this.state.workbenchActive) {
      const now = performance.now();
      if (now - this.lastHoverCheck > 60) {
        this.lastHoverCheck = now;
        const hit = this.raycastRadio(e.clientX, e.clientY);
        if (hit !== this.hoveredPart) {
          this.hoveredPart = hit;
          this.benchRadio.setHighlight(hit);
          this.callbacks.onRepairPartHover(hit);
          this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
        }
      }
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.draggingLook) return;
    this.draggingLook = false;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (this.state.workbenchActive && dist < 9) {
      const hit = this.raycastRadio(e.clientX, e.clientY);
      if (hit) this.callbacks.onRepairPartClick(hit);
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.state.workbenchActive) {
      this.workbenchZoom = THREE.MathUtils.clamp(this.workbenchZoom + e.deltaY * 0.0018, 1.55, 4.1);
    }
  };

  private raycastRadio(clientX: number, clientY: number): RepairPartId | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.benchRadio.interactables, false);
    if (hits.length > 0) return (hits[0].object.userData.repairPartId as RepairPartId) || null;
    return null;
  }

  private detectZone(): PlayerZone {
    const { x, z } = this.playerPos;
    if (x < -7.5 && z >= -10.2 && z <= 0.6) return 'home';
    if (x > 7.5 && z >= -9.6 && z <= -0.4) return 'workshop';
    if (x > 7.0 && z >= -16.0 && z < -9.6) return 'garage';
    if (x > 3.5 && z >= 1.2 && z <= 9.8) return 'ahwa';
    if (x < -7.0 && z >= -16.0 && z < -10.2) return 'restaurant';
    if (x < -7.0 && z >= 10.4 && z <= 16.0) return 'clothing';
    if (x > 7.0 && z >= 10.4 && z <= 16.0) return 'barber';
    if (x < -6.5 && z >= 27.0) return 'dealership';
    if (x > 6.5 && z >= 27.0) return 'parking';
    return 'street';
  }

  private reportZone(force = false): void {
    const z = this.detectZone();
    if (force || z !== this.lastZone) {
      this.lastZone = z;
      this.audio.setEnvironment(z === 'garage' || z === 'clothing' || z === 'barber' || z === 'restaurant' ? 'home' : z === 'dealership' || z === 'parking' ? 'street' : z, this.state.weather);
      this.callbacks.onZoneChange(z);
    }
  }

  private collidesStatic(nx: number, nz: number, pad = 0.42): boolean {
    if (nx < -38.0 || nx > 38.0 || nz < -38.0 || nz > 38.0) return true;
    for (let i = 0; i < this.world.colliders.length; i++) {
      const c = this.world.colliders[i];
      if (nx + pad > c.minX && nx - pad < c.maxX && nz + pad > c.minZ && nz - pad < c.maxZ) return true;
    }
    return false;
  }

  /** Unified collision against buildings, static parked cars, moving traffic, owned vehicles & taxi! */
  private collidesAny(nx: number, nz: number, padX = 0.42, padZ = 0.42, ignoreVehicleId?: string): boolean {
    if (this.collidesStatic(nx, nz, Math.max(padX, padZ))) return true;
    // Moving traffic vehicles
    for (const v of this.world.vehicles) {
      if (
        Math.abs(nx - v.group.position.x) < padX + v.halfW &&
        Math.abs(nz - v.group.position.z) < padZ + v.halfD
      ) {
        return true;
      }
    }
    // Owned spawned vehicles
    for (const entry of this.spawnedVehicles.values()) {
      if (entry.id === ignoreVehicleId) continue;
      if (
        Math.abs(nx - entry.mesh.position.x) < padX + entry.halfW &&
        Math.abs(nz - entry.mesh.position.z) < padZ + entry.halfD
      ) {
        return true;
      }
    }
    // Active physical Taxi
    if (this.taxiSim && this.taxiSim.status !== 'riding') {
      if (
        Math.abs(nx - this.taxiSim.mesh.position.x) < padX + 0.95 &&
        Math.abs(nz - this.taxiSim.mesh.position.z) < padZ + 2.1
      ) {
        return true;
      }
    }
    return false;
  }

  private findNearestInteractive(): InteractionPrompt | null {
    if (this.state.activeVehicleId) return null;
    let best: InteractionPrompt | null = null;
    let bestDist = Infinity;

    // 1. World buildings & furniture
    for (const item of this.world.interactives) {
      const d = Math.hypot(this.playerPos.x - item.pos.x, this.playerPos.z - item.pos.z);
      if (d <= item.radius && d < bestDist) {
        bestDist = d;
        best = { ...item.prompt, distance: d };
      }
    }
    // 2. Waiting Taxi boarding prompt
    if (this.taxiSim && this.taxiSim.status === 'waiting') {
      const d = Math.hypot(this.playerPos.x - this.taxiSim.mesh.position.x, this.playerPos.z - this.taxiSim.mesh.position.z);
      if (d < 4.5 && d < bestDist) {
        bestDist = d;
        best = {
          id: 'enter_taxi',
          labelAr: 'اركب التاكسي (وصل!)',
          labelEn: 'Board Taxi (Arrived!)',
          actionType: 'enter_taxi',
          icon: 'wrench',
          distance: d,
        };
      }
    }
    // 3. Owned Vehicles boarding prompt
    for (const entry of this.spawnedVehicles.values()) {
      const d = Math.hypot(this.playerPos.x - entry.mesh.position.x, this.playerPos.z - entry.mesh.position.z);
      const ov = this.state.ownedVehicles.find((v) => v.id === entry.id);
      const cat = ov ? VEHICLE_BY_ID[ov.catalogId] : null;
      if (d < 3.1 && d < bestDist) {
        bestDist = d;
        best = {
          id: `veh_${entry.id}`,
          labelAr: cat ? `اركب ${cat.modelAr}` : 'اركب مركبتك',
          labelEn: cat ? `Drive ${cat.modelEn}` : 'Drive Vehicle',
          actionType: 'enter_vehicle',
          icon: 'wrench',
          distance: d,
          vehicleId: entry.id,
        };
      }
    }
    return best;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTaxi(dt: number): void {
    const ts = this.taxiSim;
    if (!ts) return;

    if (ts.status === 'waiting') {
      return;
    }
    const route = ts.status === 'approaching' ? ts.routeToPlayer : ts.routeToDest;
    const target = route[ts.wpIndex];
    if (!target) {
      if (ts.status === 'approaching') {
        ts.status = 'waiting';
        this.callbacks.onTaxiStatusChange?.('waiting');
      } else {
        // Arrived physically at destination!
        const dropX = Math.max(-34, Math.min(34, ts.destPos.x + (ts.destPos.x >= 0 ? -1.8 : 1.8)));
        const dropZ = Math.max(-34, Math.min(34, ts.destPos.z));
        this.playerPos.set(dropX, 0.16, dropZ);
        this.scene.remove(ts.mesh);
        const fare = ts.fareEgp;
        this.taxiSim = null;
        this.callbacks.onTaxiArrivedDest?.(fare);
        this.callbacks.onTaxiStatusChange?.('idle');
      }
      return;
    }

    const dx = target.x - ts.mesh.position.x;
    const dz = target.z - ts.mesh.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.3) {
      ts.wpIndex++;
      return;
    }
    const speed = ts.status === 'riding' ? 11.5 : 9.2;
    const nx = dx / dist;
    const nz = dz / dist;
    ts.mesh.position.x += nx * speed * dt;
    ts.mesh.position.z += nz * speed * dt;
    ts.mesh.rotation.y = Math.atan2(nx, nz);

    if (ts.status === 'riding') {
      this.playerPos.set(ts.mesh.position.x, 0.2, ts.mesh.position.z);
      this.camera.position.set(ts.mesh.position.x - nx * 5.8, 3.6, ts.mesh.position.z - nz * 5.8);
      this.camera.lookAt(ts.mesh.position.x + nx * 2, 1.2, ts.mesh.position.z + nz * 2);
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    // Collect dynamic obstacle rectangles so AI traffic stops for the player & parked owned cars
    const blocked: ColliderBox[] = [
      { minX: this.playerPos.x - 0.5, maxX: this.playerPos.x + 0.5, minZ: this.playerPos.z - 0.5, maxZ: this.playerPos.z + 0.5 },
    ];
    this.spawnedVehicles.forEach((e) => {
      blocked.push({
        minX: e.mesh.position.x - e.halfW,
        maxX: e.mesh.position.x + e.halfW,
        minZ: e.mesh.position.z - e.halfD,
        maxZ: e.mesh.position.z + e.halfD,
      });
    });

    this.world.updateLivingWorld(dt, this.elapsed, blocked);
    this.world.applyDoors(this.state.doors, dt);
    this.world.applyTimeAndWeather(this.state.hour, this.state.minute, this.state.weather, dt, this.scene);
    this.radioRig.applyState(this.state.radioRepair, dt);
    this.benchRadio.applyState(this.state.radioRepair, dt);
    this.audio.tick(dt, this.state.screen === 'playing');

    if (this.state.screen === 'title') {
      const t = this.elapsed * 0.13;
      this.playerRig.group.visible = false;
      this.camera.position.set(Math.sin(t) * 3.4, 3.65 + Math.sin(t * 0.7) * 0.45, 16.5 + Math.cos(t) * 4.5);
      this.camera.lookAt(0, 2.35, -4.5);
    } else if (this.state.workbenchActive) {
      this.playerRig.group.visible = false;
      const center = _vec3.set(0, 68.02, 0);
      const r = this.workbenchZoom;
      const targetX = center.x + Math.sin(this.workbenchYaw) * Math.cos(this.workbenchPitch) * r;
      const targetY = center.y + Math.sin(this.workbenchPitch) * r;
      const targetZ = center.z + Math.cos(this.workbenchYaw) * Math.cos(this.workbenchPitch) * r;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 10, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetY, 10, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 10, dt);
      this.camera.lookAt(center);
    } else if (this.taxiSim && this.taxiSim.status === 'riding') {
      this.playerRig.group.visible = false;
      this.updateTaxi(dt);
    } else if (this.state.activeVehicleId) {
      // --- REALISTIC DRIVING PHYSICS ---
      this.updateTaxi(dt);
      this.playerRig.group.visible = false;
      const veh = this.state.ownedVehicles.find((v) => v.id === this.state.activeVehicleId);
      const entry = veh ? this.spawnedVehicles.get(veh.id) : undefined;
      if (veh && entry) {
        const cat = VEHICLE_BY_ID[veh.catalogId];
        const perfMult = 1 + (veh.perfLevel - 1) * 0.16;
        const condFactor = 0.55 + ((veh.engineCond + veh.tireCond) / 200) * 0.45;
        const maxSpeedMs = ((cat?.maxSpeedKmh ?? 95) / 8.5) * perfMult * condFactor;
        const accelRate = (cat?.accel ?? 8) * perfMult;
        const steerRate = (cat?.handling ?? 2.5) * condFactor;

        let throttle = this.joyVec.y;
        let steer = this.joyVec.x;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) throttle += 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) throttle -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steer += 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steer -= 1;

        if (Math.abs(throttle) > 0.05) {
          this.driveSpeed = THREE.MathUtils.clamp(this.driveSpeed + throttle * accelRate * dt, -maxSpeedMs * 0.45, maxSpeedMs);
        } else {
          this.driveSpeed = THREE.MathUtils.damp(this.driveSpeed, 0, 2.8, dt);
        }

        if (Math.abs(this.driveSpeed) > 0.15) {
          const dirSign = this.driveSpeed >= 0 ? 1 : -1;
          const speedRatio = Math.min(1, Math.abs(this.driveSpeed) / 3.5);
          entry.mesh.rotation.y -= steer * steerRate * speedRatio * dirSign * dt;
          this.driveRoll = THREE.MathUtils.damp(this.driveRoll, -steer * 0.055 * speedRatio, 6, dt);
        } else {
          this.driveRoll = THREE.MathUtils.damp(this.driveRoll, 0, 6, dt);
        }

        const fx = Math.sin(entry.mesh.rotation.y);
        const fz = Math.cos(entry.mesh.rotation.y);
        const nx = entry.mesh.position.x + fx * this.driveSpeed * dt;
        const nz = entry.mesh.position.z + fz * this.driveSpeed * dt;

        // Collision check against buildings, parked cars, and moving traffic!
        if (!this.collidesAny(nx, nz, entry.halfW, entry.halfD, veh.id)) {
          entry.mesh.position.x = nx;
          entry.mesh.position.z = nz;
        } else {
          const impact = Math.abs(this.driveSpeed);
          if (impact > 2.2) {
            this.driveBounce = Math.min(0.18, impact * 0.02);
            this.audio.playSfx('error');
            const bodyLoss = Math.min(12, Math.round(impact * 1.1));
            const engLoss = Math.min(6, Math.round(impact * 0.5));
            const tireLoss = Math.min(4, Math.round(impact * 0.35));
            this.callbacks.onVehicleDamage?.(veh.id, bodyLoss, engLoss, tireLoss);
          }
          this.driveSpeed = -this.driveSpeed * 0.28;
        }

        // Suspension bounce & body roll
        this.driveBounce = THREE.MathUtils.damp(this.driveBounce, 0, 8, dt);
        const roadVibration = Math.abs(this.driveSpeed) > 0.5 ? Math.sin(this.elapsed * 18) * 0.012 : 0;
        entry.mesh.position.y = Math.abs(this.driveBounce) + roadVibration;
        entry.mesh.rotation.z = this.driveRoll;

        // Keep player coordinates synced with vehicle
        this.playerPos.set(entry.mesh.position.x, 0.2, entry.mesh.position.z);
        this.playerYaw = entry.mesh.rotation.y + Math.PI;

        // Dynamic chase camera
        const camBack = cat?.type === 'car' ? 6.2 : 4.2;
        const camUp = cat?.type === 'car' ? 2.9 : 2.2;
        const targetCamX = entry.mesh.position.x - fx * camBack;
        const targetCamZ = entry.mesh.position.z - fz * camBack;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 8, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camUp, 8, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 8, dt);
        this.camera.lookAt(entry.mesh.position.x + fx * 2.5, 1.0, entry.mesh.position.z + fz * 2.5);

        if (now - this.lastSpeedReport > 140) {
          this.lastSpeedReport = now;
          this.callbacks.onDriveSpeedChange?.(Math.round(Math.abs(this.driveSpeed) * 8.5));
        }
        if (now - this.lastVehPosReport > 600) {
          this.lastVehPosReport = now;
          this.callbacks.onVehiclePosUpdate?.(veh.id, entry.mesh.position.x, entry.mesh.position.z, entry.mesh.rotation.y);
        }
        this.reportZone(false);
      }
    } else {
      // --- ON-FOOT MOVEMENT WITH FULL COLLISIONS ---
      this.updateTaxi(dt);
      let moveF = this.joyVec.y;
      let moveR = this.joyVec.x;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveF += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveF -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveR += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveR -= 1;

      const moving = Math.hypot(moveF, moveR) > 0.05;
      if (moving) {
        const len = Math.max(1, Math.hypot(moveF, moveR));
        moveF /= len;
        moveR /= len;
        const speed = 4.9 * dt;
        _forward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
        _right.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));
        const dx = (_forward.x * moveF + _right.x * moveR) * speed;
        const dz = (_forward.z * moveF + _right.z * moveR) * speed;

        if (!this.collidesAny(this.playerPos.x + dx, this.playerPos.z)) this.playerPos.x += dx;
        if (!this.collidesAny(this.playerPos.x, this.playerPos.z + dz)) this.playerPos.z += dz;

        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.audio.playFootstep();
          this.footstepTimer = 0.42;
        }
      }

      const isThird = this.state.cameraView === 'third';
      this.playerRig.group.visible = isThird;
      this.playerRig.group.position.set(this.playerPos.x, 0.16, this.playerPos.z);
      this.playerRig.group.rotation.y = this.playerYaw + Math.PI;
      this.playerRig.updatePose(moving ? 'walk' : 'stand', this.elapsed, 0);

      if (isThird) {
        let safeDist = 3.4;
        const sinY = Math.sin(this.playerYaw);
        const cosY = Math.cos(this.playerYaw);
        for (let step = 0.6; step <= 3.4; step += 0.35) {
          if (this.collidesStatic(this.playerPos.x + sinY * step, this.playerPos.z + cosY * step, 0.22)) {
            safeDist = Math.max(0.85, step - 0.32);
            break;
          }
        }
        const camX = this.playerPos.x + sinY * safeDist;
        const camZ = this.playerPos.z + cosY * safeDist;
        const camY = 2.48 - this.playerPitch * 1.25;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 10, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY, 10, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 10, dt);
        this.camera.lookAt(this.playerPos.x, 1.48, this.playerPos.z);
      } else {
        const bob = moving ? Math.sin(this.elapsed * 9.5) * 0.03 : 0;
        this.camera.position.set(this.playerPos.x, 1.72 + bob, this.playerPos.z);
        const lookDist = 4;
        this.camera.lookAt(
          this.playerPos.x - Math.sin(this.playerYaw) * Math.cos(this.playerPitch) * lookDist,
          1.72 + Math.sin(this.playerPitch) * lookDist,
          this.playerPos.z - Math.cos(this.playerYaw) * Math.cos(this.playerPitch) * lookDist
        );
      }

      this.reportZone(false);

      const prompt = this.findNearestInteractive();
      const pid = prompt ? prompt.id : null;
      if (pid !== this.lastPromptId) {
        this.lastPromptId = pid;
        this.callbacks.onInteractPromptChange(prompt);
      }

      if (now - this.lastPosReport > 2200) {
        this.lastPosReport = now;
        this.callbacks.onPlayerPosChange({
          x: this.playerPos.x,
          y: this.playerPos.y,
          z: this.playerPos.z,
          yaw: this.playerYaw,
        });
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) this.afterDraw(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
