import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BusinessCatalogDef,
  CameraView,
  DoorStates,
  DriveTelemetry,
  DriveTransitionState,
  GameSettings,
  InteractionPrompt,
  LightStates,
  MultimeterMode,
  MultimeterPointId,
  MultimeterTelemetry,
  OwnedVehicle,
  PlacedFurniture,
  PlayerAppearance,
  PlayerZone,
  RadioRepairState,
  RepairPartId,
  RepairTool,
  TaxiStatus,
  TurnSignalState,
  VehicleCameraMode,
  WaypointState,
  WeatherType,
} from '../types';
import { VEHICLE_BY_ID } from '../data/vehicles';
import { MefakAudioEngine } from './audio';
import { ArticulatedHumanRig, createHumanModel } from './assets/humanModel';
import {
  applyVehicleCustomization,
  buildBicycle,
  buildMotorbike,
  buildSedanCar,
  VehicleRigHandles,
} from './assets/vehicles';
import {
  buildInteractiveMultimeter,
  evaluateMultimeter,
  InteractiveMultimeterRig,
  MULTIMETER_POINT_BY_ID,
} from './multimeter3D';
import {
  buildWorkbenchToolsRig,
  HandheldToolTelemetry,
  HandGripPose,
  mapRepairToolToWorkbenchTool,
  mapWorkbenchToolToRepairTool,
  TOOL_SLOTS,
  WorkbenchToolId,
  WorkbenchToolsRig,
} from './handTools3D';
import { buildVintageRadio, VintageRadioRig } from './radioModel';
import { createProceduralTextures, ProceduralTextures } from './textures';
import { ActiveInteriorHandle, buildWalkInInterior } from './interiors';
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
  onVehicleFuelUpdate?: (vehicleId: string, fuel: number) => void;
  onDriveSpeedChange?: (speedKmh: number) => void;
  onDriveTelemetry?: (telemetry: DriveTelemetry | null) => void;
  onExitVehicleComplete?: (vehicleId: string, x: number, z: number) => void;
  onTaxiStatusChange?: (status: TaxiStatus) => void;
  onTaxiArrivedDest?: (fareEgp: number) => void;
  onMultimeterTelemetry?: (telemetry: MultimeterTelemetry) => void;
  onMultimeterFaultDiagnosed?: () => void;
  onHandToolTelemetry?: (telemetry: HandheldToolTelemetry) => void;
  onManualToolActionComplete?: (partId: RepairPartId, tool: RepairTool) => void;
  onWorkbenchToolGrabbed?: (tool: RepairTool) => void;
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
  tutorialHighlightParts?: RepairPartId[];
  activeTool?: RepairTool;
  multimeterMode?: MultimeterMode;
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
  private multimeterRig: InteractiveMultimeterRig;
  private handToolsRig: WorkbenchToolsRig;
  private playerRig: ArticulatedHumanRig;
  private audio: MefakAudioEngine;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private raycaster = new THREE.Raycaster();

  // Physical handheld 3D workshop tool state
  private heldTool: WorkbenchToolId | null = null;
  private draggingHeldTool = false;
  private handTargetPos = new THREE.Vector3(1.1, 0.3, -0.75);
  private toolSqueeze = 0; // 0=open, 1=closed/clamped
  private toolTwistDir: -1 | 0 | 1 = 0;
  private toolTwistAngle = 0;
  private screwManualProgress = [0, 0, 0, 0];
  private activeScrewIdx: number | null = null;
  private solderHeatProgress = 0;
  private alignedPart: RepairPartId | null = null;
  private holdingSmallPart: RepairPartId | 'spare_cap' | null = null;
  private lastHandTelSig = '';
  private lastScrewTickAudio = 0;
  private spareCapAvailable = true;

  private state: EngineSyncState;
  private playerPos = new THREE.Vector3(0, 0.16, 4.5);
  private playerYaw = Math.PI * 0.1;
  private playerPitch = -0.04;
  private keys = new Set<string>();
  private joyVec = { x: 0, y: 0 };
  private draggingLook = false;
  private panningBench = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private activePointers = new Map<number, { x: number; y: number }>();
  private pinchPrevDist = 0;
  private pinchPrevMid = { x: 0, y: 0 };
  private lastTapAt = 0;
  private lastTapPart: RepairPartId | null = null;
  private workbenchYaw = Math.PI;
  private workbenchPitch = 0.22;
  private workbenchZoom = 2.65;
  private workbenchTarget = new THREE.Vector3(0, 0.02, 0);
  private workbenchTargetGoal = new THREE.Vector3(0, 0.02, 0);
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.12);
  private lastDmmSig = '';
  private continuityBeepTimer = 0;
  private lastInvalidBeepAt = 0;
  private currentDmmTelemetry: MultimeterTelemetry | null = null;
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
  private drivePitch = 0;
  private driveSteerAngle = 0; // smoothed -1..1
  private wheelSpinAngle = 0;
  private pedalPhase = 0;
  private driveInput = { throttle: 0, brake: 0, steer: 0 };
  private engineOn = false;
  private headlightsOn = false;
  private turnSignal: TurnSignalState = 'off';
  private blinkerTimer = 0;
  private blinkerLit = false;
  private reverseMode = false;
  private vehicleCamMode: VehicleCameraMode = 'chase';
  private driveTransition: DriveTransitionState = 'none';
  private transitionTimer = 0;
  private transitionStartPos = new THREE.Vector3();
  private transitionEndPos = new THREE.Vector3();
  private exitGraceVehId: string | null = null;
  private exitGraceTimer = 0;
  private lastFuelReport = 0;
  private lastTelemetryReport = 0;
  private liveFuel = 100;
  private lastActiveVehId: string | null = null;
  private playerAttachedToVehId: string | null = null;
  private lastAppearanceSig = '';

  // Physical road-following taxi
  private taxiSim: ActiveTaxiSim | null = null;

  // Walk-in furnished 3D building interior stage
  private activeInterior: ActiveInteriorHandle | null = null;
  private exteriorReturnPos: { x: number; z: number; yaw: number } | null = null;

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
    this.scene.fog = new THREE.FogExp2(0xdcd0be, 0.0022);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.12, 620);

    this.textures = createProceduralTextures(this.renderer);
    this.world = buildEgyptianWorld(this.textures, this.isSoftwareGl);
    this.applyQualityShadowScale(initialState.settings);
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

    this.multimeterRig = buildInteractiveMultimeter(this.benchRadio.root, -0.86);
    this.handToolsRig = buildWorkbenchToolsRig();

    this.workbenchStage.add(
      deskSlab,
      repairMat,
      backWall,
      benchKey,
      benchFill,
      this.multimeterRig.root,
      this.handToolsRig.root,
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

  private applyQualityShadowScale(settings: GameSettings): void {
    const q = settings.graphicsQuality;
    const targetFar = settings.drawDistance ?? (q === 'low' ? 340 : q === 'medium' ? 480 : q === 'high' ? 600 : 740);
    if (this.camera.far !== targetFar) {
      this.camera.far = targetFar;
      this.camera.updateProjectionMatrix();
    }
    this.renderer.toneMappingExposure = settings.exposure ?? (q === 'ultra' ? 1.12 : 1.06);
    this.world.setGraphicsOverrides?.({
      cloudQuality: settings.cloudQuality ?? (q === 'low' || this.isSoftwareGl ? 'low' : 'high'),
      reflectionsEnabled: settings.reflectionsEnabled ?? (q !== 'low'),
    });
    if (this.isSoftwareGl) return;
    const shadowsOn = settings.shadowsEnabled ?? (q !== 'low');
    this.renderer.shadowMap.enabled = shadowsOn;
    this.world.sunLight.castShadow = shadowsOn;
    const maxTex = this.renderer.capabilities.maxTextureSize || 2048;
    const size = q === 'ultra' ? Math.min(4096, maxTex) : q === 'high' ? Math.min(2048, maxTex) : 1024;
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
    const prevSettings = this.state.settings;
    const prevActiveVeh = this.state.activeVehicleId;
    this.state = next;
    const gfxChanged =
      prevSettings.graphicsQuality !== next.settings.graphicsQuality ||
      prevSettings.shadowsEnabled !== next.settings.shadowsEnabled ||
      prevSettings.reflectionsEnabled !== next.settings.reflectionsEnabled ||
      prevSettings.cloudQuality !== next.settings.cloudQuality ||
      prevSettings.drawDistance !== next.settings.drawDistance ||
      prevSettings.exposure !== next.settings.exposure;
    if (gfxChanged) {
      this.applyPixelRatio();
      this.applyQualityShadowScale(next.settings);
    }
    if (!prevActiveVeh && next.activeVehicleId) {
      this.onEnterVehicleInternal(next.activeVehicleId);
    } else if (prevActiveVeh && !next.activeVehicleId) {
      this.detachPlayerFromVehicle();
      this.driveSpeed = 0;
      this.driveSteerAngle = 0;
      this.driveInput = { throttle: 0, brake: 0, steer: 0 };
      this.engineOn = false;
      this.turnSignal = 'off';
      this.reverseMode = false;
      this.driveTransition = 'none';
      this.lastActiveVehId = null;
      this.audio.updateEngineSound(null, false, 0);
      this.callbacks.onDriveSpeedChange?.(0);
      this.callbacks.onDriveTelemetry?.(null);
    } else if (next.activeVehicleId) {
      const ov = next.ownedVehicles.find((v) => v.id === next.activeVehicleId);
      if (ov && Math.abs(ov.fuel - this.liveFuel) > 5) {
        // Sync externally refueled tank
        this.liveFuel = ov.fuel;
      }
    }
    if (next.multimeterMode) {
      this.multimeterRig.setMode(next.multimeterMode);
    }
    if (!next.workbenchActive) {
      this.multimeterRig.grabbed = null;
      this.activePointers.clear();
      this.draggingLook = false;
      this.panningBench = false;
    }
    this.world.applyLights(next.lights);
    this.world.applyFurniture(next.placedFurniture);
    this.syncAppearance(next.appearance);
    this.syncOwnedVehicles(next.ownedVehicles);
    this.syncWaypoint(next.waypoint);
    this.workbenchStage.visible = next.workbenchActive;
  }

  private onEnterVehicleInternal(vehId: string): void {
    const ov = this.state.ownedVehicles.find((v) => v.id === vehId);
    const cat = ov ? VEHICLE_BY_ID[ov.catalogId] : null;
    this.lastActiveVehId = vehId;
    this.driveSpeed = 0;
    this.driveSteerAngle = 0;
    this.drivePitch = 0;
    this.driveRoll = 0;
    this.driveInput = { throttle: 0, brake: 0, steer: 0 };
    this.reverseMode = false;
    this.turnSignal = 'off';
    this.blinkerLit = false;
    this.vehicleCamMode = 'chase';
    this.liveFuel = ov?.fuel ?? 100;
    // Bicycles are always ready; cars & motorcycles auto-start ignition if fuel > 0
    this.engineOn = cat?.type === 'bicycle' ? true : this.liveFuel > 0.5;
    if (cat?.type !== 'bicycle' && this.engineOn) {
      this.audio.playSfx('engine_start');
    }
    // Start realistic entering animation from player's current position to vehicle seat
    this.driveTransition = 'entering';
    this.transitionTimer = 0;
    this.transitionStartPos.copy(this.playerPos);
    const entry = this.spawnedVehicles.get(vehId);
    if (entry) {
      const rig = entry.mesh.userData.rig as VehicleRigHandles | undefined;
      if (rig) {
        this.transitionEndPos.copy(rig.seatLocalPos).applyMatrix4(entry.mesh.matrixWorld);
      } else {
        this.transitionEndPos.copy(entry.mesh.position);
      }
    }
    this.emitTelemetry(true);
  }

  private attachPlayerToVehicle(vehId: string): void {
    if (this.playerAttachedToVehId === vehId) return;
    const entry = this.spawnedVehicles.get(vehId);
    if (!entry) return;
    const rig = entry.mesh.userData.rig as VehicleRigHandles | undefined;
    const parent = rig?.bodyPivot ?? entry.mesh;
    parent.add(this.playerRig.group);
    if (rig) {
      this.playerRig.group.position.copy(rig.seatLocalPos);
    } else {
      this.playerRig.group.position.set(0, 0.35, -0.1);
    }
    this.playerRig.group.rotation.set(0, 0, 0);
    this.playerRig.group.visible = true;
    this.playerAttachedToVehId = vehId;
  }

  private detachPlayerFromVehicle(): void {
    if (!this.playerAttachedToVehId) return;
    this.scene.add(this.playerRig.group);
    this.playerRig.group.rotation.set(0, this.playerYaw + Math.PI, 0);
    this.playerRig.group.position.copy(this.playerPos);
    this.playerAttachedToVehId = null;
  }

  // --- PUBLIC IMPERATIVE DRIVING CONTROLS (instant response, zero React lag!) ---
  public setDriveInput(patch: Partial<{ throttle: number; brake: number; steer: number }>): void {
    if (patch.throttle !== undefined) this.driveInput.throttle = THREE.MathUtils.clamp(patch.throttle, 0, 1);
    if (patch.brake !== undefined) this.driveInput.brake = THREE.MathUtils.clamp(patch.brake, 0, 1);
    if (patch.steer !== undefined) this.driveInput.steer = THREE.MathUtils.clamp(patch.steer, -1, 1);
  }

  public toggleEngine(): void {
    const vehId = this.state.activeVehicleId;
    if (!vehId) return;
    const ov = this.state.ownedVehicles.find((v) => v.id === vehId);
    const cat = ov ? VEHICLE_BY_ID[ov.catalogId] : null;
    if (!cat || cat.type === 'bicycle') return;
    if (!this.engineOn && this.liveFuel <= 0.2) {
      this.audio.playSfx('error');
      this.emitTelemetry(true);
      return;
    }
    this.engineOn = !this.engineOn;
    this.audio.playSfx(this.engineOn ? 'engine_start' : 'engine_stop');
    this.emitTelemetry(true);
  }

  public toggleHeadlights(): void {
    this.headlightsOn = !this.headlightsOn;
    this.audio.playSfx('switch');
    this.emitTelemetry(true);
  }

  public setTurnSignal(dir: TurnSignalState): void {
    this.turnSignal = this.turnSignal === dir ? 'off' : dir;
    this.blinkerTimer = 0;
    this.blinkerLit = this.turnSignal !== 'off';
    if (this.turnSignal !== 'off') this.audio.playSfx('blinker');
    this.emitTelemetry(true);
  }

  public toggleReverseGear(): void {
    this.reverseMode = !this.reverseMode;
    this.audio.playSfx('switch');
    this.emitTelemetry(true);
  }

  public honkHorn(): void {
    const vehId = this.state.activeVehicleId;
    if (!vehId) return;
    const ov = this.state.ownedVehicles.find((v) => v.id === vehId);
    const cat = ov ? VEHICLE_BY_ID[ov.catalogId] : null;
    this.audio.playSfx(cat?.type === 'bicycle' ? 'bike_bell' : 'horn');
  }

  public cycleVehicleCamera(): void {
    const order: VehicleCameraMode[] = ['chase', 'close', 'interior'];
    const idx = order.indexOf(this.vehicleCamMode);
    this.vehicleCamMode = order[(idx + 1) % order.length];
    this.audio.playSfx('click');
    this.emitTelemetry(true);
  }

  public requestExitVehicle(): void {
    const vehId = this.state.activeVehicleId;
    if (!vehId || this.driveTransition !== 'none') return;
    const entry = this.spawnedVehicles.get(vehId);
    this.driveSpeed = 0;
    this.driveInput = { throttle: 0, brake: 0, steer: 0 };
    this.joyVec.x = 0;
    this.joyVec.y = 0;
    this.engineOn = false;
    this.reverseMode = false;
    this.audio.updateEngineSound(null, false, 0);
    this.audio.playSfx('door');
    const exitSpot = this.getSafeExitSpot(vehId);
    if (entry) {
      // Begin smoothly from the bike/car seat toward the verified clear spot outside
      this.transitionStartPos.set(entry.mesh.position.x, 0.22, entry.mesh.position.z);
      this.playerPos.set(exitSpot.x, 0.16, exitSpot.z);
      this.detachPlayerFromVehicle();
      this.playerRig.group.position.copy(this.transitionStartPos);
      // Face player gently outward from vehicle
      const outAngle = Math.atan2(exitSpot.x - entry.mesh.position.x, exitSpot.z - entry.mesh.position.z);
      this.playerYaw = outAngle + Math.PI;
      this.playerRig.group.rotation.y = outAngle;
      this.callbacks.onVehiclePosUpdate?.(vehId, entry.mesh.position.x, entry.mesh.position.z, entry.mesh.rotation.y);
    } else {
      this.detachPlayerFromVehicle();
      this.transitionStartPos.copy(this.playerPos);
    }
    this.callbacks.onVehicleFuelUpdate?.(vehId, this.liveFuel);
    this.transitionEndPos.set(exitSpot.x, 0.16, exitSpot.z);
    this.driveTransition = 'exiting';
    this.transitionTimer = 0;
    this.emitTelemetry(true);
  }

  private computeGear(vehicleType: 'car' | 'motorcycle' | 'bicycle'): DriveTelemetry['gear'] {
    if (vehicleType === 'bicycle') {
      if (Math.abs(this.driveSpeed) < 0.1) return 'N';
      return this.driveSpeed < 0 ? 'R' : '1';
    }
    if (!this.engineOn && Math.abs(this.driveSpeed) < 0.1) return 'P';
    if (this.reverseMode || this.driveSpeed < -0.25) return 'R';
    const spdKmh = Math.abs(this.driveSpeed) * 8.5;
    if (spdKmh < 1.5) return 'N';
    if (spdKmh < 24) return '1';
    if (spdKmh < 52) return '2';
    if (spdKmh < 86) return '3';
    return '4';
  }

  private emitTelemetry(force = false): void {
    const vehId = this.state.activeVehicleId;
    if (!vehId) {
      if (force) this.callbacks.onDriveTelemetry?.(null);
      return;
    }
    const ov = this.state.ownedVehicles.find((v) => v.id === vehId);
    const cat = ov ? VEHICLE_BY_ID[ov.catalogId] : null;
    if (!ov || !cat) return;
    this.callbacks.onDriveTelemetry?.({
      vehicleId: ov.id,
      vehicleType: cat.type,
      vehicleNameAr: `${cat.brandAr} ${cat.modelAr}`,
      vehicleNameEn: `${cat.brandEn} ${cat.modelEn}`,
      speedKmh: Math.round(Math.abs(this.driveSpeed) * 8.5),
      gear: this.computeGear(cat.type),
      engineOn: this.engineOn,
      fuel: this.liveFuel,
      headlightsOn: this.headlightsOn,
      turnSignal: this.turnSignal,
      blinkerLit: this.blinkerLit,
      braking: this.driveInput.brake > 0.1 || this.keys.has('Space'),
      reverseMode: this.reverseMode,
      cameraMode: this.vehicleCamMode,
      engineCond: ov.engineCond,
      tireCond: ov.tireCond,
      bodyCond: ov.bodyCond,
      transitionState: this.driveTransition,
    });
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
    const cx = e.mesh.position.x;
    const cz = e.mesh.position.z;
    const yaw = e.mesh.rotation.y;
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);

    const sideNear = Math.max(1.25, e.halfW + 0.88);
    const sideFar = Math.max(1.9, e.halfW + 1.45);
    const fbNear = Math.max(1.75, e.halfD + 0.95);

    // Check side/rear/front/diagonal spots against static walls AND all other vehicles/traffic!
    const candidates: { x: number; z: number }[] = [
      { x: cx - rightX * sideNear, z: cz - rightZ * sideNear }, // Left side (standard dismount)
      { x: cx + rightX * sideNear, z: cz + rightZ * sideNear }, // Right side
      { x: cx - rightX * sideFar, z: cz - rightZ * sideFar },
      { x: cx + rightX * sideFar, z: cz + rightZ * sideFar },
      { x: cx - fwdX * fbNear, z: cz - fwdZ * fbNear }, // Rear
      { x: cx + fwdX * fbNear, z: cz + fwdZ * fbNear }, // Front
      { x: cx - rightX * sideNear - fwdX * 1.1, z: cz - rightZ * sideNear - fwdZ * 1.1 },
      { x: cx + rightX * sideNear - fwdX * 1.1, z: cz + rightZ * sideNear - fwdZ * 1.1 },
      { x: cx - rightX * sideNear + fwdX * 1.1, z: cz - rightZ * sideNear + fwdZ * 1.1 },
      { x: cx + rightX * sideNear + fwdX * 1.1, z: cz + rightZ * sideNear + fwdZ * 1.1 },
    ];

    for (const c of candidates) {
      if (!this.collidesAny(c.x, c.z, 0.44, 0.44, vehId)) return c;
    }

    // Expanding radial ring search up to 4.8m so player can never spawn inside walls/vehicles/bike
    for (let radius = 2.4; radius <= 4.8; radius += 0.8) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const tx = cx + Math.cos(a) * radius;
        const tz = cz + Math.sin(a) * radius;
        if (!this.collidesAny(tx, tz, 0.44, 0.44, vehId)) return { x: tx, z: tz };
      }
    }

    // Last resort: check static-only clearance outside vehicle body
    for (const c of candidates) {
      if (!this.collidesStatic(c.x, c.z, 0.4)) return c;
    }
    return { x: cx - rightX * sideNear, z: cz - rightZ * sideNear };
  }

  /** Enter a furnished walk-in 3D interior matched to a real building function. */
  public enterBuildingInterior(biz: BusinessCatalogDef, staffNpcId?: string): void {
    if (this.state.activeVehicleId) return;
    if (!this.exteriorReturnPos) {
      this.exteriorReturnPos = {
        x: this.playerPos.x,
        z: this.playerPos.z,
        yaw: this.playerYaw,
      };
    }
    if (this.activeInterior) {
      this.scene.remove(this.activeInterior.group);
      this.activeInterior.dispose();
      this.activeInterior = null;
    }
    const handle = buildWalkInInterior(biz, this.textures, staffNpcId);
    this.activeInterior = handle;
    this.scene.add(handle.group);
    this.playerPos.set(handle.spawnPos.x, 0.16, handle.spawnPos.z);
    this.playerYaw = handle.spawnPos.yaw;
    this.playerPitch = -0.04;
    this.lastPromptId = null;
    this.callbacks.onInteractPromptChange(null);
    this.audio.playSfx('door');
  }

  /** Exit the active walk-in 3D interior back to the exact street door outside. */
  public exitBuildingInterior(): void {
    if (this.activeInterior) {
      this.scene.remove(this.activeInterior.group);
      this.activeInterior.dispose();
      this.activeInterior = null;
    }
    const ret = this.exteriorReturnPos ?? { x: 0, z: 3.5, yaw: 0 };
    this.exteriorReturnPos = null;
    this.playerPos.set(ret.x, 0.16, ret.z);
    this.playerYaw = ret.yaw;
    this.playerPitch = -0.04;
    this.lastPromptId = null;
    this.callbacks.onInteractPromptChange(null);
    this.audio.playSfx('door');
  }

  public isInsideInterior(): boolean {
    return this.activeInterior !== null;
  }

  public rotateWorkbenchRadio(deltaYaw: number): void {
    this.workbenchYaw += deltaYaw;
  }

  public flipWorkbenchRadio(): void {
    const norm = ((this.workbenchYaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    this.workbenchYaw = Math.abs(norm - Math.PI) < Math.PI / 2 ? 0 : Math.PI;
  }

  public zoomWorkbenchRadio(delta: number): void {
    this.workbenchZoom = THREE.MathUtils.clamp(this.workbenchZoom + delta, 0.62, 4.2);
  }

  public resetWorkbenchCamera(): void {
    this.workbenchYaw = Math.PI;
    this.workbenchPitch = 0.22;
    this.workbenchZoom = 2.65;
    this.workbenchTargetGoal.set(0, 0.02, 0);
  }

  public focusWorkbenchPart(partId: RepairPartId): void {
    const focusMap: Partial<Record<RepairPartId, [number, number, number]>> = {
      capacitor: [0.46, 0.19, -0.05],
      pcb: [0.32, 0.06, -0.02],
      battery: [0.34, -0.32, -0.05],
      speaker: [-0.34, 0.0, -0.02],
      wire_red: [0.12, -0.2, -0.08],
      wire_black: [0.58, -0.18, -0.08],
      wire_yellow: [0.02, 0.18, -0.08],
      screw_0: [-0.68, 0.38, -0.28],
      screw_1: [0.68, 0.38, -0.28],
      screw_2: [-0.68, -0.38, -0.28],
      screw_3: [0.68, -0.38, -0.28],
      power_switch: [0.24, -0.1, 0.28],
      tuning_knob: [0.49, -0.1, 0.28],
    };
    const p = focusMap[partId];
    if (!p) return;
    this.workbenchTargetGoal.set(p[0], p[1], p[2]);
    this.workbenchZoom = Math.min(this.workbenchZoom, 1.35);
  }

  public setMultimeterMode(mode: MultimeterMode): void {
    this.multimeterRig.setMode(mode);
    this.evaluateAndEmitMultimeter(false, false);
  }

  public resetMultimeterProbes(): void {
    this.multimeterRig.resetProbes();
    this.evaluateAndEmitMultimeter(false, false);
  }

  // --- Physical 3D Handheld Workshop Tools Public Controls ---
  public setSpareCapAvailable(available: boolean): void {
    this.spareCapAvailable = available;
  }

  public pickUpWorkbenchTool(toolId: WorkbenchToolId): void {
    if (this.heldTool === toolId) return;
    if (toolId === 'spare_cap' && (!this.spareCapAvailable || this.state.radioRepair.capacitorReplaced)) return;
    this.heldTool = toolId;
    this.toolSqueeze = 0;
    this.toolTwistDir = 0;
    this.solderHeatProgress = 0;
    this.activeScrewIdx = null;
    this.holdingSmallPart = toolId === 'spare_cap' ? 'spare_cap' : null;
    // Lift smoothly from the tool's ACTUAL resting location on the workbench (never teleport onto the radio!)
    const slot = TOOL_SLOTS[toolId];
    this.handTargetPos.set(
      slot.restPos.x * 0.85,
      Math.max(-0.35, slot.restPos.y + 0.45),
      Math.max(-0.55, slot.restPos.z - 0.15)
    );
    // Sync dock selection if it maps to a RepairTool
    const dockTool = mapWorkbenchToolToRepairTool(toolId);
    if (dockTool) this.callbacks.onWorkbenchToolGrabbed?.(dockTool);
    this.audio.playSfx('click');
    this.emitHandToolTelemetry(true);
  }

  public putBackWorkbenchTool(): void {
    if (!this.heldTool) return;
    // Clear any partial screw twist override
    if (this.activeScrewIdx !== null) {
      this.benchRadio.setManualScrewProgress(this.activeScrewIdx, null);
    }
    this.heldTool = null;
    this.draggingHeldTool = false;
    this.toolSqueeze = 0;
    this.toolTwistDir = 0;
    this.solderHeatProgress = 0;
    this.activeScrewIdx = null;
    this.alignedPart = null;
    this.holdingSmallPart = null;
    this.audio.playSfx('click');
    this.emitHandToolTelemetry(true);
  }

  public setToolTwistDirection(dir: -1 | 0 | 1): void {
    this.toolTwistDir = dir;
  }

  public setToolSqueeze(closed: boolean): void {
    this.toolSqueeze = closed ? 1 : 0;
    if (closed && this.heldTool) {
      this.audio.playSfx('click');
      // If pinching with tweezers over the spare capacitor inside the tray, grip it!
      if (this.heldTool === 'tweezers' && this.spareCapAvailable && !this.state.radioRepair.capacitorReplaced) {
        const tip = new THREE.Vector3();
        this.handToolsRig.getToolTipStagePos('tweezers', tip);
        const capDist = tip.distanceTo(TOOL_SLOTS.spare_cap.restPos);
        if (capDist < 0.38) {
          this.holdingSmallPart = 'spare_cap';
          this.emitHandToolTelemetry(true);
          return;
        }
      }
      // If gripping with pliers or tweezers over an aligned wire, allow manual pull/push action
      if (this.alignedPart && (this.heldTool === 'pliers' || this.heldTool === 'tweezers')) {
        this.triggerManualToolAction();
      }
    } else if (!closed) {
      // Releasing tweezers over the capacitor pads installs it!
      if (this.heldTool === 'tweezers' && this.holdingSmallPart === 'spare_cap' && this.alignedPart === 'capacitor') {
        this.callbacks.onManualToolActionComplete?.('capacitor', 'part');
        this.holdingSmallPart = null;
      }
    }
    this.emitHandToolTelemetry(true);
  }

  public toggleToolSqueeze(): void {
    this.setToolSqueeze(this.toolSqueeze < 0.5);
  }

  public triggerManualToolAction(): void {
    if (!this.heldTool) return;
    const part = this.alignedPart;
    if (!part) return;
    if (this.heldTool === 'pliers' && (part === 'wire_red' || part === 'wire_black' || part === 'wire_yellow' || part === 'antenna')) {
      this.callbacks.onManualToolActionComplete?.(part, 'pliers');
      this.toolSqueeze = 0;
      this.emitHandToolTelemetry(true);
      return;
    }
    if (this.heldTool === 'tweezers' && (part === 'wire_red' || part === 'wire_black' || part === 'wire_yellow')) {
      this.callbacks.onManualToolActionComplete?.(part, 'tweezers');
      this.toolSqueeze = 0;
      this.emitHandToolTelemetry(true);
      return;
    }
    if (this.heldTool === 'spare_cap' && part === 'capacitor') {
      this.callbacks.onManualToolActionComplete?.('capacitor', 'part');
      this.putBackWorkbenchTool();
    }
  }

  /** Guide the virtual hand to smoothly grab the tool corresponding to dock selection (never teleporting to radio!). */
  public syncDockToolSelection(tool: RepairTool): void {
    const wbTool = mapRepairToolToWorkbenchTool(tool);
    if (!wbTool) {
      if (this.heldTool && this.heldTool !== 'parts_tray') {
        this.putBackWorkbenchTool();
      }
      return;
    }
    if (this.heldTool !== wbTool) {
      this.pickUpWorkbenchTool(wbTool);
    }
  }

  private raycastWorkbenchTool(clientX: number, clientY: number): WorkbenchToolId | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.handToolsRig.allPickables, false);
    if (hits.length > 0) {
      return (hits[0].object.userData.toolId as WorkbenchToolId) || null;
    }
    return null;
  }

  private emitHandToolTelemetry(force = false): void {
    const r = this.state.radioRepair;
    const screwsInTray = r.screwsRemoved.filter(Boolean).length;
    let actionKind: HandheldToolTelemetry['actionKind'] = 'none';
    let progress = 0;
    let hintAr = 'المس أي عدة على الترابيزة عشان تمسكها بإيدك.';
    let hintEn = 'Tap any tool on the workbench to pick it up by hand.';

    if (this.heldTool === 'parts_tray') {
      actionKind = 'tray_move';
      hintAr = `اسحب العلبة لنقلها على الترابيزة (${screwsInTray} مسامير جواها).`;
      hintEn = `Drag the magnetic tray across the bench (${screwsInTray} screws inside).`;
    } else if (this.heldTool === 'screwdriver' || this.heldTool === 'flathead') {
      if (this.alignedPart && this.alignedPart.startsWith('screw_')) {
        const idx = Number(this.alignedPart.split('_')[1]);
        const isOut = r.screwsRemoved[idx];
        actionKind = isOut ? 'tighten' : 'unscrew';
        progress = isOut ? 1 - this.screwManualProgress[idx] : this.screwManualProgress[idx];
        hintAr = isOut
          ? 'لف المفك يمين (ربط) لحد ما المسمار يرجع مكانه!'
          : 'لف المفك شمال (فك) لحد ما المسمار يخرج في العلبة!';
        hintEn = isOut
          ? 'Hold Tighten (CW) until the screw seats back in!'
          : 'Hold Loosen (CCW) until the screw backs out into the tray!';
      } else {
        hintAr = 'اسحب طرف المفك وحطه على أحد المسامير الـ 4.';
        hintEn = 'Drag the screwdriver tip onto one of the 4 screws.';
      }
    } else if (this.heldTool === 'pliers') {
      if (this.alignedPart && (this.alignedPart.startsWith('wire_') || this.alignedPart === 'antenna')) {
        actionKind = 'grip_wire';
        hintAr = 'اقفل فك الزرادية عشان تمسك السلك وتفصله أو توصله!';
        hintEn = 'Close the pliers jaws to grip and pull the wire!';
      } else {
        hintAr = 'قرّب الزرادية من أي سلك (أحمر/أسود/أصفر) أو الإريال.';
        hintEn = 'Move the pliers jaws to a wire or antenna.';
      }
    } else if (this.heldTool === 'tweezers') {
      if (this.alignedPart === 'capacitor' && this.holdingSmallPart === 'spare_cap') {
        actionKind = 'place_part';
        hintAr = 'افتح الملقط عشان تركّب المكثف الجديد على البوردة!';
        hintEn = 'Release tweezers to place the new capacitor onto the PCB!';
      } else if (this.alignedPart) {
        actionKind = 'pinch_part';
        hintAr = 'اضغط "قفل/فتح" للتحكم في سن الملقط.';
        hintEn = 'Use Pinch/Release to grip tiny components.';
      } else {
        hintAr = 'اسحب الملقط لالتقاط المكثف من العلبة أو سحب الأسلاك الدقيقة.';
        hintEn = 'Move tweezers to pick small parts or grip delicate wires.';
      }
    } else if (this.heldTool === 'soldering') {
      if (this.alignedPart === 'capacitor') {
        actionKind = 'solder_cap';
        progress = this.solderHeatProgress;
        hintAr = 'ثبّت سن الكاوية السخنة على أطراف المكثف لحد ما يكتمل اللحام 100%!';
        hintEn = 'Hold hot soldering tip steadily on the capacitor leads until 100%!';
      } else if (!r.backCoverRemoved) {
        hintAr = 'شيل الغطاء الخلفي الأول عشان توصل للبوردة وأطراف اللحام.';
        hintEn = 'Remove the back cover first to reach the PCB solder joints.';
      } else {
        hintAr = 'قرّب سن الكاوية السخنة من المكثف الأزرق/البايظ على البوردة.';
        hintEn = 'Bring the heated tip to the capacitor leads on the green PCB.';
      }
    } else if (this.heldTool === 'spare_cap') {
      if (this.alignedPart === 'capacitor') {
        actionKind = 'place_part';
        hintAr = 'اضغط "تركيب" أو سيب المكثف فوق مكانه على البوردة.';
        hintEn = 'Tap Place or release directly over the PCB capacitor slot.';
      } else {
        hintAr = 'اسحب المكثف الجديد لمكانه على البوردة الخضراء.';
        hintEn = 'Drag the spare capacitor onto the PCB slot.';
      }
    }

    const sig = `${this.heldTool}|${this.alignedPart}|${actionKind}|${Math.round(progress * 20)}|${this.toolSqueeze}|${this.holdingSmallPart}|${screwsInTray}|${this.spareCapAvailable}`;
    if (!force && sig === this.lastHandTelSig) return;
    this.lastHandTelSig = sig;
    this.callbacks.onHandToolTelemetry?.({
      heldTool: this.heldTool,
      restingCount: this.heldTool ? 6 : 7,
      alignedPart: this.alignedPart,
      actionKind,
      progress,
      jawsClosed: this.toolSqueeze > 0.5,
      holdingSmallPart: this.holdingSmallPart,
      screwsInTray,
      spareCapInTray: this.spareCapAvailable && !r.capacitorReplaced && this.heldTool !== 'spare_cap',
      canPutBack: this.heldTool !== null,
      hintAr,
      hintEn,
    });
  }

  private evaluateAndEmitMultimeter(playBeepOnContact: boolean, invalidContact: boolean): void {
    const mode = this.state.multimeterMode ?? 'dcv';
    const red = this.multimeterRig.redPinned;
    const black = this.multimeterRig.blackPinned;
    const tel = evaluateMultimeter(mode, red, black, this.state.radioRepair, invalidContact);
    this.currentDmmTelemetry = tel;
    this.multimeterRig.setActiveDisplay(tel);

    const sig = `${tel.mode}|${tel.reading}|${tel.unit}|${tel.status}|${red ?? ''}|${black ?? ''}`;
    if (sig !== this.lastDmmSig) {
      this.lastDmmSig = sig;
      this.callbacks.onMultimeterTelemetry?.(tel);

      if (playBeepOnContact) {
        if (tel.status === 'short') {
          this.audio.playMultimeterBeep('fault');
        } else if (tel.continuityBeep) {
          this.audio.playMultimeterBeep('continuity');
        } else if (tel.status === 'valid' || tel.status === 'single') {
          this.audio.playMultimeterBeep('contact');
        }
      }

      // Auto-diagnose the faulty capacitor when both probes touch cap_pos & cap_neg!
      const capPair =
        (red === 'cap_pos' && black === 'cap_neg') || (red === 'cap_neg' && black === 'cap_pos');
      if (capPair && !this.state.radioRepair.testedWithMultimeter) {
        this.callbacks.onMultimeterFaultDiagnosed?.();
      }
    } else if (invalidContact) {
      const now = performance.now();
      if (now - this.lastInvalidBeepAt > 450) {
        this.lastInvalidBeepAt = now;
        this.audio.playSfx('error');
        this.callbacks.onMultimeterTelemetry?.(tel);
      }
    }
  }

  public triggerNearestInteraction(): void {
    const nearest = this.findNearestInteractive();
    if (nearest) this.callbacks.onInteractTrigger(nearest);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onOrientationChange);
    window.visualViewport?.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextMenu = (e: Event) => {
    if (this.state.workbenchActive) e.preventDefault();
  };

  private onContextLost = (e: Event) => e.preventDefault();

  private onOrientationChange = () => {
    window.setTimeout(this.onResize, 120);
    window.setTimeout(this.onResize, 320);
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.visualViewport?.width || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.visualViewport?.height || window.innerHeight);
    this.camera.aspect = w / h;
    // Keep narrow/wide landscape phones properly framed without stretching or cropping
    this.camera.fov = w / h > 2.0 ? 54 : w / h < 1.5 ? 62 : 58;
    this.camera.updateProjectionMatrix();
    this.applyPixelRatio();
    this.renderer.setSize(w, h);
  };

  private onBlur = () => {
    this.keys.clear();
    this.draggingLook = false;
    this.panningBench = false;
    this.multimeterRig.grabbed = null;
    this.activePointers.clear();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keys.add(e.code);
    if (this.state.screen !== 'playing' || this.state.workbenchActive) return;
    if (this.state.activeVehicleId) {
      if (e.code === 'KeyH') this.honkHorn();
      else if (e.code === 'KeyL') this.toggleHeadlights();
      else if (e.code === 'KeyV') this.cycleVehicleCamera();
      else if (e.code === 'KeyR') this.toggleReverseGear();
      else if (e.code === 'KeyI') this.toggleEngine();
      else if (e.code === 'KeyQ') this.setTurnSignal('left');
      else if (e.code === 'KeyE') this.setTurnSignal('right');
      else if (e.code === 'KeyF') this.requestExitVehicle();
      return;
    }
    if (e.code === 'KeyE') {
      this.triggerNearestInteraction();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code);

  private raycastProbe(clientX: number, clientY: number): 'red' | 'black' | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.multimeterRig.probePickables, false);
    if (hits.length > 0) return (hits[0].object.userData.probeId as 'red' | 'black') || null;
    return null;
  }

  private pointerToStageLocal(clientX: number, clientY: number, out: THREE.Vector3): boolean {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_pointer, this.camera);

    // 1. Prefer hitting a glowing contact pad ring or radio component directly
    const padObjs = Array.from(this.multimeterRig.padMeshes.values()).filter((m) => m.visible);
    const padHits = this.raycaster.intersectObjects(padObjs, false);
    if (padHits.length > 0) {
      out.copy(padHits[0].point);
      this.workbenchStage.worldToLocal(out);
      return true;
    }
    const radioHits = this.raycaster.intersectObjects(this.benchRadio.interactables, false);
    if (radioHits.length > 0) {
      out.copy(radioHits[0].point);
      this.workbenchStage.worldToLocal(out);
      return true;
    }

    // 2. Fallback: project onto camera-facing plane through the radio back surface
    const normal = new THREE.Vector3();
    this.camera.getWorldDirection(normal).negate();
    this.dragPlane.setFromNormalAndCoplanarPoint(normal, new THREE.Vector3(0, 68.02, -0.1));
    if (this.raycaster.ray.intersectPlane(this.dragPlane, out)) {
      this.workbenchStage.worldToLocal(out);
      out.x = THREE.MathUtils.clamp(out.x, -1.9, 1.9);
      out.y = THREE.MathUtils.clamp(out.y, -0.84, 0.85);
      out.z = THREE.MathUtils.clamp(out.z, -1.1, 0.9);
      return true;
    }
    return false;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pinch zoom / pan on repair workbench (always wins cleanly!)
    if (this.state.workbenchActive && this.activePointers.size === 2) {
      this.draggingLook = false;
      this.draggingHeldTool = false;
      this.panningBench = false;
      this.multimeterRig.grabbed = null;
      const pts = Array.from(this.activePointers.values());
      this.pinchPrevDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      this.pinchPrevMid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
      return;
    }

    // Multimeter physical probe grabbing
    if (this.state.workbenchActive && this.state.activeTool === 'multimeter' && e.button === 0 && !e.shiftKey) {
      const hitProbe = this.raycastProbe(e.clientX, e.clientY);
      if (hitProbe) {
        this.multimeterRig.grabbed = hitProbe;
        if (hitProbe === 'red') this.multimeterRig.redPinned = null;
        else this.multimeterRig.blackPinned = null;
        this.draggingLook = false;
        this.renderer.domElement.style.cursor = 'grabbing';
        const pLocal = new THREE.Vector3();
        if (this.pointerToStageLocal(e.clientX, e.clientY, pLocal)) {
          this.multimeterRig.setProbeWorldPos(hitProbe, pLocal);
          this.handTargetPos.copy(pLocal);
        }
        return;
      }
    }

    // Physical 3D Workbench Tool grabbing / dragging (direct touch on any tool OR dragging held tool!)
    if (this.state.workbenchActive && e.button === 0 && !e.shiftKey) {
      const hitTool = this.raycastWorkbenchTool(e.clientX, e.clientY);
      if (hitTool && hitTool !== this.heldTool) {
        this.pickUpWorkbenchTool(hitTool);
        this.draggingHeldTool = true;
        this.draggingLook = false;
        this.renderer.domElement.style.cursor = 'grabbing';
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
        return;
      }
      if (this.heldTool) {
        // Grab the held tool directly OR drag near the radio to position its working tip precisely!
        const hitRadio = this.raycastRadio(e.clientX, e.clientY);
        if (hitTool === this.heldTool || hitRadio) {
          this.draggingHeldTool = true;
          this.draggingLook = false;
          this.renderer.domElement.style.cursor = 'grabbing';
          const pLocal = new THREE.Vector3();
          if (this.pointerToStageLocal(e.clientX, e.clientY, pLocal)) {
            const slot = TOOL_SLOTS[this.heldTool];
            this.handTargetPos.set(
              pLocal.x,
              Math.max(-0.74, pLocal.y),
              THREE.MathUtils.clamp(pLocal.z - slot.tipLocalOffset.y * 0.25, -0.95, 0.85)
            );
          }
          this.pointerDownPos = { x: e.clientX, y: e.clientY };
          return;
        }
      }
    }

    this.draggingLook = true;
    this.panningBench = this.state.workbenchActive && (e.button === 2 || e.button === 1 || e.shiftKey);
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (this.state.screen !== 'playing') return;

    // 1. Two-finger pinch zoom & pan on workbench
    if (this.state.workbenchActive && this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const mid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
      if (this.pinchPrevDist > 0) {
        const ratio = this.pinchPrevDist / dist;
        this.workbenchZoom = THREE.MathUtils.clamp(this.workbenchZoom * ratio, 0.62, 4.2);
      }
      const dx = mid.x - this.pinchPrevMid.x;
      const dy = mid.y - this.pinchPrevMid.y;
      this.applyWorkbenchPan(dx, dy);
      this.pinchPrevDist = dist;
      this.pinchPrevMid = mid;
      return;
    }

    // 2. Active physical handheld 3D tool dragging (anti-clipping bounds keep tool out of desk!)
    if (this.state.workbenchActive && this.draggingHeldTool && this.heldTool) {
      const pLocal = new THREE.Vector3();
      if (this.pointerToStageLocal(e.clientX, e.clientY, pLocal)) {
        if (this.heldTool === 'parts_tray') {
          this.handTargetPos.set(
            THREE.MathUtils.clamp(pLocal.x, -2.6, 1.0),
            -0.78,
            THREE.MathUtils.clamp(pLocal.z, -0.5, 1.15)
          );
          TOOL_SLOTS.parts_tray.restPos.set(this.handTargetPos.x, -0.84, this.handTargetPos.z);
        } else {
          this.handTargetPos.set(
            THREE.MathUtils.clamp(pLocal.x, -2.2, 2.4),
            THREE.MathUtils.clamp(pLocal.y, -0.74, 0.92),
            THREE.MathUtils.clamp(pLocal.z - 0.14, -1.0, 0.88)
          );
        }
      }
      return;
    }

    // 3. Active multimeter probe dragging with live auto-detection when tip touches a valid pad!
    if (this.state.workbenchActive && this.multimeterRig.grabbed) {
      const probe = this.multimeterRig.grabbed;
      const pLocal = new THREE.Vector3();
      if (this.pointerToStageLocal(e.clientX, e.clientY, pLocal)) {
        this.handTargetPos.copy(pLocal);
        const nearPad = this.multimeterRig.getNearestPad(pLocal, this.state.radioRepair, 0.16);
        if (nearPad) {
          const def = MULTIMETER_POINT_BY_ID[nearPad];
          const snapPos = def.localPos.clone().add(this.benchRadio.root.position);
          snapPos.z -= 0.01;
          this.multimeterRig.setProbeWorldPos(probe, snapPos);
          this.handTargetPos.copy(snapPos);
          // Preview live reading right on contact (no button needed!)
          const previewRed = probe === 'red' ? nearPad : this.multimeterRig.redPinned;
          const previewBlack = probe === 'black' ? nearPad : this.multimeterRig.blackPinned;
          const tel = evaluateMultimeter(this.state.multimeterMode ?? 'dcv', previewRed, previewBlack, this.state.radioRepair);
          this.multimeterRig.setActiveDisplay(tel);
          if (tel.continuityBeep) {
            this.continuityBeepTimer = 0.05;
          }
          if (this.currentDmmTelemetry?.redPoint !== previewRed || this.currentDmmTelemetry?.blackPoint !== previewBlack) {
            this.currentDmmTelemetry = tel;
            this.callbacks.onMultimeterTelemetry?.(tel);
            if (tel.status === 'short') this.audio.playMultimeterBeep('fault');
            else if (tel.continuityBeep) this.audio.playMultimeterBeep('continuity');
            else this.audio.playMultimeterBeep('contact');
          }
        } else {
          this.multimeterRig.setProbeWorldPos(probe, pLocal);
        }
      }
      return;
    }

    if (this.draggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      const sens = 0.0045 * this.state.settings.cameraSensitivity;
      if (this.state.workbenchActive) {
        if (this.panningBench) {
          this.applyWorkbenchPan(dx, dy);
        } else {
          this.workbenchYaw -= dx * sens * 1.4;
          this.workbenchPitch = THREE.MathUtils.clamp(this.workbenchPitch + dy * sens * 1.1, -0.35, 1.05);
        }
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
        if (this.state.activeTool === 'multimeter') {
          const hp = this.raycastProbe(e.clientX, e.clientY);
          if (hp) {
            this.renderer.domElement.style.cursor = 'grab';
            return;
          }
        }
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

  private applyWorkbenchPan(dx: number, dy: number): void {
    const scale = this.workbenchZoom * 0.0018;
    _right.set(Math.cos(this.workbenchYaw), 0, -Math.sin(this.workbenchYaw));
    this.workbenchTargetGoal.x = THREE.MathUtils.clamp(this.workbenchTargetGoal.x - _right.x * dx * scale, -1.25, 1.25);
    this.workbenchTargetGoal.z = THREE.MathUtils.clamp(this.workbenchTargetGoal.z - _right.z * dx * scale, -0.65, 0.65);
    this.workbenchTargetGoal.y = THREE.MathUtils.clamp(this.workbenchTargetGoal.y + dy * scale, -0.68, 0.78);
  }

  private onPointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.pinchPrevDist = 0;
    }

    // Release multimeter probe: pin on valid pad, or return smoothly to cradle!
    if (this.multimeterRig.grabbed) {
      const probe = this.multimeterRig.grabbed;
      this.multimeterRig.grabbed = null;
      this.renderer.domElement.style.cursor = 'grab';
      const pLocal = new THREE.Vector3();
      if (this.pointerToStageLocal(e.clientX, e.clientY, pLocal)) {
        const pad = this.multimeterRig.getNearestPad(pLocal, this.state.radioRepair, 0.21);
        if (pad) {
          this.multimeterRig.pinProbeToPad(probe, pad);
          this.evaluateAndEmitMultimeter(true, false);
          return;
        }
        // Check if player dropped tip directly onto non-conductive radio plastic/body
        const hitRadio = this.raycastRadio(e.clientX, e.clientY);
        this.multimeterRig.pinProbeToPad(probe, null);
        this.evaluateAndEmitMultimeter(false, Boolean(hitRadio));
        return;
      }
      this.multimeterRig.pinProbeToPad(probe, null);
      this.evaluateAndEmitMultimeter(false, false);
      return;
    }

    // Release held tool drag (if returned close to its resting rack slot, set it down gently!)
    if (this.draggingHeldTool && this.heldTool) {
      this.draggingHeldTool = false;
      this.renderer.domElement.style.cursor = 'grab';
      const slot = TOOL_SLOTS[this.heldTool];
      if (this.heldTool === 'spare_cap' && this.alignedPart === 'capacitor') {
        this.callbacks.onManualToolActionComplete?.('capacitor', 'part');
        this.putBackWorkbenchTool();
        return;
      }
      if (this.heldTool !== 'parts_tray' && this.handTargetPos.distanceTo(slot.restPos) < 0.42) {
        this.putBackWorkbenchTool();
        return;
      }
      if (this.heldTool === 'parts_tray') {
        this.putBackWorkbenchTool();
        return;
      }
      this.emitHandToolTelemetry(true);
      return;
    }

    if (!this.draggingLook) return;
    this.draggingLook = false;
    this.panningBench = false;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (this.state.workbenchActive && dist < 9) {
      const hit = this.raycastRadio(e.clientX, e.clientY);
      if (hit) {
        const now = performance.now();
        // Double-tap / double-click focuses smoothly on that exact component
        if (this.lastTapPart === hit && now - this.lastTapAt < 320) {
          this.focusWorkbenchPart(hit);
          this.lastTapPart = null;
        } else {
          this.lastTapPart = hit;
          this.lastTapAt = now;
        }
        this.callbacks.onRepairPartClick(hit);
      }
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.state.workbenchActive) {
      this.workbenchZoom = THREE.MathUtils.clamp(this.workbenchZoom + e.deltaY * 0.0016, 0.62, 4.2);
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
    if (this.activeInterior) {
      for (let i = 0; i < this.activeInterior.colliders.length; i++) {
        const c = this.activeInterior.colliders[i];
        if (nx + pad > c.minX && nx - pad < c.maxX && nz + pad > c.minZ && nz - pad < c.maxZ) return true;
      }
      return false;
    }
    if (nx < -512.0 || nx > 512.0 || nz < -512.0 || nz > 512.0) return true;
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

    // 0. If inside a furnished walk-in 3D interior, prioritize interior doors/ATMs/counters/staff
    if (this.activeInterior) {
      for (const item of this.activeInterior.interactives) {
        const d = Math.hypot(this.playerPos.x - item.pos.x, this.playerPos.z - item.pos.z);
        if (d <= item.radius && d < bestDist) {
          bestDist = d;
          best = { ...item.prompt, distance: d };
        }
      }
      return best;
    }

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
        const dropX = Math.max(-505, Math.min(505, ts.destPos.x + (ts.destPos.x >= 0 ? -1.8 : 1.8)));
        const dropZ = Math.max(-505, Math.min(505, ts.destPos.z));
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

    this.world.updateLivingWorld(dt, this.elapsed, blocked, this.playerPos.x, this.playerPos.z);
    if (this.activeInterior) {
      for (const s of this.activeInterior.staffRigs) {
        s.rig.updatePose('stand', this.elapsed + s.phase, 0);
      }
      if (this.scene.fog && 'density' in this.scene.fog) {
        (this.scene.fog as THREE.FogExp2).density = 0.002;
      }
    }
    this.world.applyDoors(this.state.doors, dt);
    this.world.applyTimeAndWeather(this.state.hour, this.state.minute, this.state.weather, dt, this.scene);
    this.radioRig.applyState(this.state.radioRepair, dt);
    this.benchRadio.applyState(this.state.radioRepair, dt);
    this.benchRadio.setTutorialHighlights(
      this.state.workbenchActive ? (this.state.tutorialHighlightParts ?? []) : [],
      this.elapsed
    );
    this.audio.tick(dt, this.state.screen === 'playing');

    if (this.state.screen === 'title') {
      if (this.camera.near !== 0.12) {
        this.camera.near = 0.12;
        this.camera.updateProjectionMatrix();
      }
      const t = this.elapsed * 0.13;
      this.playerRig.group.visible = false;
      this.camera.position.set(Math.sin(t) * 3.4, 3.65 + Math.sin(t * 0.7) * 0.45, 16.5 + Math.cos(t) * 4.5);
      this.camera.lookAt(0, 2.35, -4.5);
    } else if (this.state.workbenchActive) {
      this.playerRig.group.visible = false;
      // Tighter near plane during close-up repair inspection so tiny screws/wires never clip!
      if (this.camera.near !== 0.04) {
        this.camera.near = 0.04;
        this.camera.updateProjectionMatrix();
      }
      this.workbenchTarget.lerp(this.workbenchTargetGoal, 1 - Math.exp(-10 * dt));
      const center = _vec3.set(
        this.workbenchTarget.x,
        68 + this.workbenchTarget.y,
        this.workbenchTarget.z
      );
      const r = this.workbenchZoom;
      const targetX = center.x + Math.sin(this.workbenchYaw) * Math.cos(this.workbenchPitch) * r;
      // Anti-clipping clamp: never allow camera beneath workbench desk/mat surface
      const targetY = Math.max(67.34, center.y + Math.sin(this.workbenchPitch) * r);
      const targetZ = center.z + Math.cos(this.workbenchYaw) * Math.cos(this.workbenchPitch) * r;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 11, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetY, 11, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 11, dt);
      this.camera.lookAt(center);

      // Update sculpted 3D multimeter, flexible probe wires & glowing contact pads
      this.multimeterRig.update(dt, this.elapsed, this.state.activeTool === 'multimeter', this.state.radioRepair);

      // Update physical 3D handheld tools, articulated virtual hand, alignment detection & manual actions
      const radioR = this.state.radioRepair;
      const tipPos = _vec3;
      let nextAligned: RepairPartId | null = null;
      let solderGlowPos: THREE.Vector3 | null = null;
      const tmpPartPos = _forward;

      if (this.heldTool) {
        this.handToolsRig.getToolTipStagePos(this.heldTool, tipPos);
        // Also check hand target center for ergonomic tolerance at zoomed angles
        const checkPos = this.handTargetPos;

        if (this.heldTool === 'screwdriver' || this.heldTool === 'flathead') {
          let bestScrew: number | null = null;
          let bestD = 0.28;
          for (let si = 0; si < 4; si++) {
            this.benchRadio.getPartLocalPos(`screw_${si}` as RepairPartId, tmpPartPos);
            tmpPartPos.add(this.benchRadio.root.position);
            const d = Math.min(tipPos.distanceTo(tmpPartPos), checkPos.distanceTo(tmpPartPos));
            if (d < bestD) {
              bestD = d;
              bestScrew = si;
            }
          }
          if (bestScrew !== null) {
            nextAligned = `screw_${bestScrew}` as RepairPartId;
            if (this.activeScrewIdx !== bestScrew) {
              if (this.activeScrewIdx !== null) this.benchRadio.setManualScrewProgress(this.activeScrewIdx, null);
              this.activeScrewIdx = bestScrew;
              this.screwManualProgress[bestScrew] = radioR.screwsRemoved[bestScrew] ? 1 : 0;
            }
            // Apply real manual continuous turning when holding Twist CCW / CW!
            if (this.toolTwistDir !== 0) {
              this.toolTwistAngle += this.toolTwistDir * dt * 8.5;
              const prevP = this.screwManualProgress[bestScrew];
              // CCW (-1) loosens (0 -> 1), CW (+1) tightens (1 -> 0)
              const delta = this.toolTwistDir === -1 ? dt * 0.72 : -dt * 0.72;
              const nextP = THREE.MathUtils.clamp(prevP + delta, 0, 1);
              this.screwManualProgress[bestScrew] = nextP;
              this.benchRadio.setManualScrewProgress(bestScrew, nextP);
              if (this.elapsed - this.lastScrewTickAudio > 0.14) {
                this.lastScrewTickAudio = this.elapsed;
                this.audio.playSfx('screw');
              }
              if (!radioR.screwsRemoved[bestScrew] && nextP >= 1) {
                this.toolTwistDir = 0;
                this.benchRadio.setManualScrewProgress(bestScrew, null);
                this.callbacks.onManualToolActionComplete?.(`screw_${bestScrew}` as RepairPartId, this.heldTool);
              } else if (radioR.screwsRemoved[bestScrew] && nextP <= 0) {
                this.toolTwistDir = 0;
                this.benchRadio.setManualScrewProgress(bestScrew, null);
                this.callbacks.onManualToolActionComplete?.(`screw_${bestScrew}` as RepairPartId, this.heldTool);
              }
            }
          } else if (this.activeScrewIdx !== null) {
            this.benchRadio.setManualScrewProgress(this.activeScrewIdx, null);
            this.activeScrewIdx = null;
          }
        } else if (this.heldTool === 'pliers' || this.heldTool === 'tweezers') {
          const candidates: RepairPartId[] = ['wire_red', 'wire_black', 'wire_yellow', 'antenna'];
          if (this.heldTool === 'tweezers' && this.holdingSmallPart === 'spare_cap') {
            candidates.push('capacitor');
          }
          let bestD = 0.28;
          for (const cid of candidates) {
            if (!radioR.backCoverRemoved && cid !== 'antenna') continue;
            this.benchRadio.getPartLocalPos(cid, tmpPartPos);
            tmpPartPos.add(this.benchRadio.root.position);
            const d = Math.min(tipPos.distanceTo(tmpPartPos), checkPos.distanceTo(tmpPartPos));
            if (d < bestD) {
              bestD = d;
              nextAligned = cid;
            }
          }
        } else if (this.heldTool === 'soldering') {
          if (radioR.backCoverRemoved && !radioR.capacitorReplaced) {
            this.benchRadio.getPartLocalPos('capacitor', tmpPartPos);
            tmpPartPos.add(this.benchRadio.root.position);
            const d = Math.min(tipPos.distanceTo(tmpPartPos), checkPos.distanceTo(tmpPartPos));
            if (d < 0.26) {
              nextAligned = 'capacitor';
              solderGlowPos = tmpPartPos.clone();
              this.solderHeatProgress = Math.min(1, this.solderHeatProgress + dt * 0.72);
              if (this.elapsed - this.lastScrewTickAudio > 0.22) {
                this.lastScrewTickAudio = this.elapsed;
                this.audio.playSfx('sizzle');
              }
              if (this.solderHeatProgress >= 1) {
                this.solderHeatProgress = 0;
                this.callbacks.onManualToolActionComplete?.('capacitor', 'soldering');
              }
            } else {
              this.solderHeatProgress = Math.max(0, this.solderHeatProgress - dt * 0.85);
            }
          } else {
            this.solderHeatProgress = Math.max(0, this.solderHeatProgress - dt * 1.2);
          }
        } else if (this.heldTool === 'spare_cap') {
          if (radioR.backCoverRemoved && !radioR.capacitorReplaced) {
            this.benchRadio.getPartLocalPos('capacitor', tmpPartPos);
            tmpPartPos.add(this.benchRadio.root.position);
            if (checkPos.distanceTo(tmpPartPos) < 0.28) {
              nextAligned = 'capacitor';
            }
          }
        }
      } else {
        this.solderHeatProgress = 0;
      }

      if (nextAligned !== this.alignedPart) {
        this.alignedPart = nextAligned;
        this.benchRadio.setHighlight(nextAligned);
        this.callbacks.onRepairPartHover(nextAligned);
      }

      const handPose: HandGripPose = this.multimeterRig.grabbed
        ? 'probe'
        : this.heldTool
        ? TOOL_SLOTS[this.heldTool].pose
        : 'open';

      this.handToolsRig.update(
        dt,
        this.elapsed,
        this.heldTool,
        this.handTargetPos,
        handPose,
        this.toolSqueeze,
        this.toolTwistAngle,
        radioR,
        this.solderHeatProgress,
        solderGlowPos,
        this.spareCapAvailable
      );
      this.emitHandToolTelemetry(false);

      // Periodic realistic continuity beep while both probes hold a shorted/continuous path
      if (this.currentDmmTelemetry?.continuityBeep && this.state.activeTool === 'multimeter') {
        this.continuityBeepTimer -= dt;
        if (this.continuityBeepTimer <= 0) {
          this.continuityBeepTimer = 0.34;
          this.audio.playMultimeterBeep(this.currentDmmTelemetry.status === 'short' ? 'fault' : 'continuity');
        }
      }
    } else if (this.taxiSim && this.taxiSim.status === 'riding') {
      if (this.camera.near !== 0.12) {
        this.camera.near = 0.12;
        this.camera.updateProjectionMatrix();
      }
      this.playerRig.group.visible = false;
      this.updateTaxi(dt);
    } else if (this.state.activeVehicleId) {
      // --- COMPLETE REALISTIC DRIVING SYSTEM (Car / Motorcycle / Bicycle) ---
      this.updateTaxi(dt);
      const veh = this.state.ownedVehicles.find((v) => v.id === this.state.activeVehicleId);
      const entry = veh ? this.spawnedVehicles.get(veh.id) : undefined;
      if (veh && entry) {
        const cat = VEHICLE_BY_ID[veh.catalogId];
        const vType = cat?.type ?? 'car';
        const rig = entry.mesh.userData.rig as VehicleRigHandles | undefined;

        // Handle smooth entering/exiting animations
        if (this.driveTransition === 'entering') {
          this.transitionTimer += dt;
          const p = Math.min(1, this.transitionTimer / 0.42);
          const ease = p * (2 - p);
          this.detachPlayerFromVehicle();
          this.playerRig.group.visible = true;
          this.playerRig.group.position.lerpVectors(this.transitionStartPos, entry.mesh.position, ease);
          this.playerRig.group.position.y = 0.16 + Math.sin(p * Math.PI) * 0.25;
          this.playerRig.group.rotation.y = entry.mesh.rotation.y;
          this.playerRig.updatePose('walk', this.elapsed * 1.4, 0);
          if (p >= 1) {
            this.driveTransition = 'none';
            this.attachPlayerToVehicle(veh.id);
            this.emitTelemetry(true);
          }
        } else if (this.driveTransition === 'exiting') {
          this.transitionTimer += dt;
          const p = Math.min(1, this.transitionTimer / 0.36);
          const ease = p * (2 - p);
          this.playerRig.group.visible = true;
          this.playerRig.group.position.lerpVectors(this.transitionStartPos, this.transitionEndPos, ease);
          this.playerRig.group.position.y = 0.16 + Math.sin(p * Math.PI) * 0.2;
          this.playerRig.updatePose('walk', this.elapsed * 1.4, 0);
          this.playerPos.copy(this.transitionEndPos);
          if (p >= 1) {
            const doneId = veh.id;
            const ex = this.transitionEndPos.x;
            const ez = this.transitionEndPos.z;
            this.driveTransition = 'none';
            this.playerPos.set(ex, 0.16, ez);
            this.playerRig.group.position.set(ex, 0.16, ez);
            this.exitGraceVehId = doneId;
            this.exitGraceTimer = 2.0;
            this.state.activeVehicleId = null;
            this.driveSpeed = 0;
            this.driveInput = { throttle: 0, brake: 0, steer: 0 };
            this.joyVec.x = 0;
            this.joyVec.y = 0;
            this.callbacks.onDriveTelemetry?.(null);
            this.callbacks.onPlayerPosChange({ x: ex, y: 0.16, z: ez, yaw: this.playerYaw });
            this.callbacks.onExitVehicleComplete?.(doneId, ex, ez);
          }
        } else {
          // Ensure player stays visibly seated inside/on the vehicle!
          this.attachPlayerToVehicle(veh.id);
        }

        // Compute vehicle specs (mass, condition, upgrades, fuel)
        const perfMult = 1 + (veh.perfLevel - 1) * 0.16;
        const condFactor = 0.55 + ((veh.engineCond + veh.tireCond) / 200) * 0.45;
        const maxSpeedMs = ((cat?.maxSpeedKmh ?? 95) / 8.5) * perfMult * condFactor;
        const accelRate = (cat?.accel ?? 8) * perfMult * (vType === 'bicycle' ? 1.15 : 1.0);
        const steerRate = (cat?.handling ?? 2.5) * condFactor;

        // Combine touch driving buttons + keyboard + optional joystick
        let throttleCmd = this.driveInput.throttle;
        let brakeCmd = this.driveInput.brake;
        let steerCmd = this.driveInput.steer;

        if (Math.abs(this.joyVec.y) > 0.05) {
          if (this.joyVec.y > 0) throttleCmd = Math.max(throttleCmd, this.joyVec.y);
          else brakeCmd = Math.max(brakeCmd, -this.joyVec.y);
        }
        if (Math.abs(this.joyVec.x) > 0.05) steerCmd = this.joyVec.x;

        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) throttleCmd = 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) brakeCmd = 1;
        if (this.keys.has('Space')) brakeCmd = 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steerCmd = 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steerCmd = -1;

        const isDrivingActive = this.driveTransition === 'none';
        const canThrottle = isDrivingActive && (vType === 'bicycle' || (this.engineOn && this.liveFuel > 0.05));

        if (!isDrivingActive) {
          this.driveSpeed = THREE.MathUtils.damp(this.driveSpeed, 0, 5.0, dt);
        } else if (brakeCmd > 0.1) {
          // If nearly stopped and NOT pressing throttle, allow natural reverse on S/brake hold
          if (Math.abs(this.driveSpeed) < 0.35 && this.reverseMode && throttleCmd < 0.1) {
            this.driveSpeed = THREE.MathUtils.damp(this.driveSpeed, 0, 6.0, dt);
          } else if (this.driveSpeed > 0.18) {
            // Braking from forward motion
            this.driveSpeed = Math.max(0, this.driveSpeed - accelRate * 1.95 * brakeCmd * dt);
            this.drivePitch = THREE.MathUtils.damp(this.drivePitch, 0.032, 8, dt);
          } else if (this.driveSpeed < -0.18 && !this.reverseMode) {
            // Braking from reverse motion
            this.driveSpeed = Math.min(0, this.driveSpeed + accelRate * 1.8 * brakeCmd * dt);
            this.drivePitch = THREE.MathUtils.damp(this.drivePitch, -0.024, 8, dt);
          } else if (canThrottle && (this.keys.has('KeyS') || this.keys.has('ArrowDown') || vType === 'bicycle' || this.reverseMode)) {
            // Push backwards / reverse gear
            this.driveSpeed = THREE.MathUtils.clamp(this.driveSpeed - accelRate * 0.55 * brakeCmd * dt, -maxSpeedMs * 0.4, maxSpeedMs);
          } else {
            this.driveSpeed = THREE.MathUtils.damp(this.driveSpeed, 0, 6.0, dt);
          }
        } else if (throttleCmd > 0.05 && canThrottle) {
          const dir = this.reverseMode ? -1 : 1;
          const cap = this.reverseMode ? maxSpeedMs * 0.42 : maxSpeedMs;
          this.driveSpeed = THREE.MathUtils.clamp(this.driveSpeed + dir * throttleCmd * accelRate * dt, -maxSpeedMs * 0.42, cap);
          this.drivePitch = THREE.MathUtils.damp(this.drivePitch, dir > 0 ? -0.022 : 0.018, 6, dt);
        } else {
          // Coasting drag (heavier resistance for bicycles)
          const drag = vType === 'bicycle' ? 2.4 : 1.45;
          this.driveSpeed = THREE.MathUtils.damp(this.driveSpeed, 0, drag, dt);
          this.drivePitch = THREE.MathUtils.damp(this.drivePitch, 0, 6, dt);
        }

        // Fuel consumption for cars & motorcycles (bicycles burn ZERO fuel!)
        if (vType !== 'bicycle' && this.engineOn && isDrivingActive) {
          const burnRate = (0.04 + Math.abs(this.driveSpeed) * 0.075 + throttleCmd * 0.14) * (vType === 'motorcycle' ? 0.65 : 1.0);
          this.liveFuel = Math.max(0, this.liveFuel - burnRate * dt);
          if (this.liveFuel <= 0.01) {
            this.liveFuel = 0;
            this.engineOn = false;
            this.audio.playSfx('engine_stop');
            this.callbacks.onVehicleFuelUpdate?.(veh.id, 0);
            this.emitTelemetry(true);
          }
        }

        // Speed-sensitive steering & visual smoothing
        this.driveSteerAngle = THREE.MathUtils.damp(this.driveSteerAngle, steerCmd, 9, dt);
        if (Math.abs(this.driveSpeed) > 0.12) {
          const dirSign = this.driveSpeed >= 0 ? 1 : -1;
          const speedRatio = Math.min(1, Math.abs(this.driveSpeed) / 3.2);
          const highSpeedDamp = 1 / (1 + Math.abs(this.driveSpeed) * 0.055);
          entry.mesh.rotation.y -= this.driveSteerAngle * steerRate * speedRatio * highSpeedDamp * dirSign * dt;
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
          if (impact > 2.0) {
            this.driveBounce = Math.min(0.18, impact * 0.022);
            this.audio.playSfx('error');
            const bodyLoss = Math.min(12, Math.round(impact * 1.15));
            const engLoss = Math.min(6, Math.round(impact * 0.52));
            const tireLoss = Math.min(4, Math.round(impact * 0.35));
            this.callbacks.onVehicleDamage?.(veh.id, bodyLoss, engLoss, tireLoss);
          }
          this.driveSpeed = -this.driveSpeed * 0.28;
        }

        // Suspension bounce, pitch & body roll / two-wheeler leaning
        this.driveBounce = THREE.MathUtils.damp(this.driveBounce, 0, 8, dt);
        const speedNorm = Math.min(1, Math.abs(this.driveSpeed) / Math.max(1, maxSpeedMs));
        const targetRoll =
          vType === 'car'
            ? -this.driveSteerAngle * 0.05 * speedNorm
            : -this.driveSteerAngle * (vType === 'motorcycle' ? 0.34 : 0.26) * Math.min(1, Math.abs(this.driveSpeed) / 3.0);
        this.driveRoll = THREE.MathUtils.damp(this.driveRoll, targetRoll, 7, dt);
        const roadVibration = Math.abs(this.driveSpeed) > 0.5 ? Math.sin(this.elapsed * 20) * 0.01 : 0;
        entry.mesh.position.y = Math.abs(this.driveBounce) + roadVibration;

        // Update articulated rig: wheel spin, front steering, steering wheel, lean, headlights, brake lights, blinkers
        const wheelRadius = rig?.wheelRadius ?? 0.33;
        this.wheelSpinAngle += (this.driveSpeed * dt) / wheelRadius;
        if (rig) {
          for (const w of rig.wheels) {
            w.rotation.x = this.wheelSpinAngle;
          }
          for (const p of rig.frontSteerPivots) {
            p.rotation.y = -this.driveSteerAngle * (vType === 'car' ? 0.42 : 0.5);
          }
          if (rig.steeringWheel) {
            rig.steeringWheel.rotation.z = this.driveSteerAngle * 1.45;
          }
          if (rig.leanPivot) {
            rig.leanPivot.rotation.z = this.driveRoll;
            rig.leanPivot.rotation.x = this.drivePitch * 0.5;
          } else {
            rig.bodyPivot.rotation.z = this.driveRoll;
            rig.bodyPivot.rotation.x = this.drivePitch;
          }

          // Headlights + SpotLight beam
          for (const hl of rig.headlightMats) {
            hl.emissiveIntensity = this.headlightsOn ? 2.4 : 0.25;
          }
          if (rig.headlightBeam) {
            rig.headlightBeam.intensity = this.headlightsOn ? 34 : 0;
          }

          // Brake lights brighten when braking or reversing
          const brakingNow = brakeCmd > 0.1 || this.reverseMode;
          for (const bl of rig.brakeLightMats) {
            bl.emissiveIntensity = brakingNow ? 2.6 : this.headlightsOn ? 0.9 : 0.25;
          }

          // Turn signals blinking logic + tick sound
          if (this.turnSignal !== 'off') {
            this.blinkerTimer += dt;
            if (this.blinkerTimer >= 0.42) {
              this.blinkerTimer = 0;
              this.blinkerLit = !this.blinkerLit;
              if (this.blinkerLit) this.audio.playSfx('blinker');
            }
          } else {
            this.blinkerLit = false;
          }
          for (const lm of rig.leftSignalMats) {
            lm.emissiveIntensity = this.turnSignal === 'left' && this.blinkerLit ? 2.6 : 0.05;
          }
          for (const rm of rig.rightSignalMats) {
            rm.emissiveIntensity = this.turnSignal === 'right' && this.blinkerLit ? 2.6 : 0.05;
          }
        }

        // Update seated player pose (car steering / motorcycle crouch / bicycle pedaling!)
        if (this.driveTransition === 'none') {
          if (vType === 'bicycle') {
            this.pedalPhase += this.driveSpeed * dt * 2.4;
            this.playerRig.updatePose('ride_bike', this.pedalPhase, this.driveSteerAngle);
          } else if (vType === 'motorcycle') {
            this.playerRig.updatePose('ride_moto', this.elapsed, this.driveSteerAngle);
          } else {
            this.playerRig.updatePose('drive_car', this.elapsed, this.driveSteerAngle);
          }
        }

        // Keep engine sound synced
        this.audio.updateEngineSound(vType, this.engineOn && this.driveTransition === 'none', speedNorm);

        // Keep player coordinates synced with vehicle ONLY while actively riding/entering (never overwrite exit spot!)
        if (this.driveTransition !== 'exiting' && this.state.activeVehicleId === veh.id) {
          this.playerPos.set(entry.mesh.position.x, 0.2, entry.mesh.position.z);
          this.playerYaw = entry.mesh.rotation.y + Math.PI;
        }

        // 3-Mode collision-safe vehicle camera: chase | close | interior
        if (this.vehicleCamMode === 'interior' && rig?.interiorCamPos && rig?.interiorLookAt && this.driveTransition === 'none') {
          const camWorld = rig.interiorCamPos.clone().applyMatrix4(entry.mesh.matrixWorld);
          const lookWorld = rig.interiorLookAt.clone().applyMatrix4(entry.mesh.matrixWorld);
          this.camera.position.copy(camWorld);
          this.camera.lookAt(lookWorld);
          // Hide own player head mesh only in interior car view so windshield stays clear
          this.playerRig.group.visible = vType !== 'car';
        } else {
          this.playerRig.group.visible = true;
          const baseBack =
            this.vehicleCamMode === 'close'
              ? vType === 'car'
                ? 4.4
                : 3.1
              : vType === 'car'
              ? 6.6
              : 4.4;
          const camUp =
            this.vehicleCamMode === 'close'
              ? vType === 'car'
                ? 2.2
                : 1.85
              : vType === 'car'
              ? 3.05
              : 2.35;
          // Ray-step backwards from vehicle to pull camera in before walls
          let safeBack = baseBack;
          for (let step = 1.1; step <= baseBack; step += 0.45) {
            if (this.collidesStatic(entry.mesh.position.x - fx * step, entry.mesh.position.z - fz * step, 0.35)) {
              safeBack = Math.max(1.8, step - 0.45);
              break;
            }
          }
          const targetCamX = entry.mesh.position.x - fx * safeBack;
          const targetCamZ = entry.mesh.position.z - fz * safeBack;
          this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 8, dt);
          this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camUp, 8, dt);
          this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 8, dt);
          this.camera.lookAt(entry.mesh.position.x + fx * 2.4, vType === 'car' ? 1.05 : 1.18, entry.mesh.position.z + fz * 2.4);
        }

        if (now - this.lastSpeedReport > 120) {
          this.lastSpeedReport = now;
          this.callbacks.onDriveSpeedChange?.(Math.round(Math.abs(this.driveSpeed) * 8.5));
        }
        if (now - this.lastTelemetryReport > 110) {
          this.lastTelemetryReport = now;
          this.emitTelemetry(false);
        }
        if (now - this.lastVehPosReport > 650) {
          this.lastVehPosReport = now;
          this.callbacks.onVehiclePosUpdate?.(veh.id, entry.mesh.position.x, entry.mesh.position.z, entry.mesh.rotation.y);
        }
        if (vType !== 'bicycle' && now - this.lastFuelReport > 1400) {
          this.lastFuelReport = now;
          this.callbacks.onVehicleFuelUpdate?.(veh.id, Math.round(this.liveFuel * 10) / 10);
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

        // Temporary grace ignore for the just-exited vehicle so player can never snag on its collider
        if (this.exitGraceTimer > 0) {
          this.exitGraceTimer = Math.max(0, this.exitGraceTimer - dt);
          if (this.exitGraceVehId) {
            const gVeh = this.spawnedVehicles.get(this.exitGraceVehId);
            if (!gVeh || Math.hypot(this.playerPos.x - gVeh.mesh.position.x, this.playerPos.z - gVeh.mesh.position.z) > gVeh.halfW + 1.55) {
              this.exitGraceVehId = null;
              this.exitGraceTimer = 0;
            }
          }
        }
        const ignoreVehId = this.exitGraceTimer > 0 ? (this.exitGraceVehId ?? undefined) : undefined;
        if (!this.collidesAny(this.playerPos.x + dx, this.playerPos.z, 0.42, 0.42, ignoreVehId)) this.playerPos.x += dx;
        if (!this.collidesAny(this.playerPos.x, this.playerPos.z + dz, 0.42, 0.42, ignoreVehId)) this.playerPos.z += dz;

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
    window.removeEventListener('orientationchange', this.onOrientationChange);
    window.visualViewport?.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.audio.updateEngineSound(null, false, 0);
    this.multimeterRig.dispose();
    this.handToolsRig.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
