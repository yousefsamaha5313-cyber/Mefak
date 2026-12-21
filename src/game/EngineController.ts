import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraView,
  DoorStates,
  GameSettings,
  InteractionPrompt,
  LightStates,
  PlacedFurniture,
  PlayerZone,
  RadioRepairState,
  RepairPartId,
  WeatherType,
} from '../types';
import { MefakAudioEngine } from './audio';
import { buildVintageRadio, VintageRadioRig } from './radioModel';
import { createProceduralTextures, ProceduralTextures } from './textures';
import { buildEgyptianWorld, WorldHandles } from './worldBuilder';

export interface EngineCallbacks {
  onInteractPromptChange: (prompt: InteractionPrompt | null) => void;
  onZoneChange: (zone: PlayerZone) => void;
  onPlayerPosChange: (pos: { x: number; y: number; z: number; yaw: number }) => void;
  onRepairPartClick: (partId: RepairPartId) => void;
  onRepairPartHover: (partId: RepairPartId | null) => void;
  onInteractTrigger: (prompt: InteractionPrompt) => void;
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
}

// Pre-allocated math helpers (zero GC inside render loop)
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
  private playerAvatar: THREE.Group;
  private avatarLeftLeg: THREE.Mesh;
  private avatarRightLeg: THREE.Mesh;
  private audio: MefakAudioEngine;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private raycaster = new THREE.Raycaster();

  private state: EngineSyncState;
  private playerPos = new THREE.Vector3(0, 0.16, 4.5);
  private playerYaw = Math.PI * 0.1;
  private playerPitch = -0.05;
  private keys = new Set<string>();
  private joyVec = { x: 0, y: 0 };
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private workbenchYaw = Math.PI; // Start facing back of radio so screws & cover are immediately ready!
  private workbenchPitch = 0.22;
  private workbenchZoom = 2.65;
  private footstepTimer = 0;
  private lastPromptId: string | null = null;
  private lastZone: PlayerZone = 'street';
  private lastPosReport = 0;
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private hoveredPart: RepairPartId | null = null;
  private lastHoverCheck = 0;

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

    // Detect software WebGL via renderer string only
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
    this.renderer.toneMappingExposure = 1.08;
    this.applyPixelRatio();
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && initialState.settings.graphicsQuality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x88b4dc);
    this.scene.fog = new THREE.FogExp2(0x88b4dc, 0.014);

    // Mandatory studio environment map for PBR metal/glass reflections
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.12, 160);

    // Build textures & main living Egyptian world
    this.textures = createProceduralTextures(this.renderer);
    this.world = buildEgyptianWorld(this.textures, this.isSoftwareGl);
    this.scene.add(this.world.worldGroup);

    // Small radio sitting physically on the workshop wooden workbench
    this.radioRig = buildVintageRadio(this.textures);
    this.world.benchRadioMount.add(this.radioRig.root);

    // Dedicated close-up repair workbench stage (positioned high above world, seamlessly framed when inspecting)
    this.workbenchStage = new THREE.Group();
    this.workbenchStage.position.set(0, 68, 0);
    const deskSlab = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.3, 4.4),
      new THREE.MeshStandardMaterial({ map: this.textures.workbenchWood, roughness: 0.56, metalness: 0.05 })
    );
    deskSlab.position.set(0, -1.05, 0);
    deskSlab.receiveShadow = true;
    const repairMat = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.04, 2.5),
      new THREE.MeshStandardMaterial({ color: 0x0f3d56, roughness: 0.72 })
    );
    repairMat.position.set(0, -0.88, 0);
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(10, 6, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x1e2c3e, roughness: 0.85 })
    );
    backWall.position.set(0, 1.8, -2.2);
    const benchKey = new THREE.PointLight(0xfff1d6, 9, 14, 1.2);
    benchKey.position.set(1.6, 2.8, 2.8);
    const benchFill = new THREE.PointLight(0x93c5fd, 4.5, 14, 1.2);
    benchFill.position.set(-2.4, 1.4, -2.2);
    this.benchRadio = buildVintageRadio(this.textures);
    this.benchRadio.root.position.set(0, 0.02, 0);

    // Physical magnetic screw/parts tray & ambient repair tools on the bench
    const trayMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.25 });
    const trayBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.62), trayMat);
    trayBase.position.set(-1.62, -0.84, 0.45);
    const trayLip = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.09, 0.66), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 }));
    trayLip.position.set(-1.62, -0.85, 0.45);
    const benchDmm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.85), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }));
    benchDmm.position.set(1.65, -0.8, 0.35);
    benchDmm.rotation.y = -0.25;
    const benchDmmScreen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.24), new THREE.MeshStandardMaterial({ color: 0x86efac, emissive: 0x22c55e, emissiveIntensity: 0.45 }));
    benchDmmScreen.position.set(1.61, -0.72, 0.12);
    benchDmmScreen.rotation.y = -0.25;
    const spareCapProp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.3 }));
    spareCapProp.position.set(-1.55, -0.76, 0.45);

    this.workbenchStage.add(
      deskSlab,
      repairMat,
      backWall,
      benchKey,
      benchFill,
      trayLip,
      trayBase,
      benchDmm,
      benchDmmScreen,
      spareCapProp,
      this.benchRadio.root
    );
    this.workbenchStage.visible = false;
    this.scene.add(this.workbenchStage);

    // Build Player Avatar (for 3rd-person view)
    this.playerAvatar = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0xc28b60, roughness: 0.68 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.8 });
    const vest = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 });
    this.avatarLeftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.2), pants);
    this.avatarLeftLeg.position.set(-0.12, 0.36, 0);
    this.avatarRightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.2), pants);
    this.avatarRightLeg.position.set(0.12, 0.36, 0);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.66, 0.26), shirt);
    torso.position.set(0, 1.05, 0);
    const pocketVest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.28), vest);
    pocketVest.position.set(0, 1.0, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), skin);
    head.position.set(0, 1.56, 0);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.9 }));
    hair.position.set(0, 1.59, 0);
    this.playerAvatar.add(this.avatarLeftLeg, this.avatarRightLeg, torso, pocketVest, head, hair);
    this.scene.add(this.playerAvatar);

    // Apply initial visual states
    this.world.applyLights(initialState.lights);
    this.world.applyFurniture(initialState.placedFurniture);
    this.radioRig.applyState(initialState.radioRepair, 1);
    this.benchRadio.applyState(initialState.radioRepair, 1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.tick();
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

  public syncState(next: EngineSyncState): void {
    const prevQ = this.state.settings.graphicsQuality;
    this.state = next;
    if (prevQ !== next.settings.graphicsQuality) {
      this.applyPixelRatio();
      this.renderer.shadowMap.enabled = !this.isSoftwareGl && next.settings.graphicsQuality !== 'low';
    }
    this.world.applyLights(next.lights);
    this.world.applyFurniture(next.placedFurniture);
    this.workbenchStage.visible = next.workbenchActive;
  }

  public setJoystick(x: number, y: number): void {
    this.joyVec.x = x;
    this.joyVec.y = y;
  }

  public teleportPlayer(x: number, z: number, yaw = 0): void {
    this.playerPos.set(x, 0.16, z);
    this.playerYaw = yaw;
    this.playerPitch = -0.05;
    this.reportZone(true);
    this.callbacks.onPlayerPosChange({ x, y: 0.16, z, yaw });
  }

  public rotateWorkbenchRadio(deltaYaw: number): void {
    this.workbenchYaw += deltaYaw;
  }

  public flipWorkbenchRadio(): void {
    // Smoothly snap toward opposite side
    const norm = ((this.workbenchYaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    this.workbenchYaw = Math.abs(norm - Math.PI) < Math.PI / 2 ? 0 : Math.PI;
  }

  public triggerNearestInteraction(): void {
    const nearest = this.findNearestInteractive();
    if (nearest) {
      this.callbacks.onInteractTrigger(nearest);
    }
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

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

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

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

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

    // Throttled hover raycast on workbench radio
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
      if (hit) {
        this.callbacks.onRepairPartClick(hit);
      }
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
    if (hits.length > 0) {
      return (hits[0].object.userData.repairPartId as RepairPartId) || null;
    }
    return null;
  }

  private detectZone(): PlayerZone {
    const { x, z } = this.playerPos;
    if (x < -7.5 && z >= -10.2 && z <= 0.6) return 'home';
    if (x > 7.5 && z >= -9.6 && z <= -0.4) return 'workshop';
    if (x > 3.5 && z >= 1.2 && z <= 9.8) return 'ahwa';
    return 'street';
  }

  private reportZone(force = false): void {
    const z = this.detectZone();
    if (force || z !== this.lastZone) {
      this.lastZone = z;
      this.audio.setEnvironment(z, this.state.weather);
      this.callbacks.onZoneChange(z);
    }
  }

  private collides(nx: number, nz: number): boolean {
    if (nx < -15.0 || nx > 15.0 || nz < -34 || nz > 34) return true;
    const pad = 0.42;
    for (let i = 0; i < this.world.colliders.length; i++) {
      const c = this.world.colliders[i];
      if (nx + pad > c.minX && nx - pad < c.maxX && nz + pad > c.minZ && nz - pad < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  private findNearestInteractive(): InteractionPrompt | null {
    let best: InteractionPrompt | null = null;
    let bestDist = Infinity;
    for (const item of this.world.interactives) {
      const d = Math.hypot(this.playerPos.x - item.pos.x, this.playerPos.z - item.pos.z);
      if (d <= item.radius && d < bestDist) {
        bestDist = d;
        best = { ...item.prompt, distance: d };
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
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    // Living Egyptian street (NPCs + traffic + doors + weather + radio parts)
    this.world.updateLivingWorld(dt, this.elapsed);
    this.world.applyDoors(this.state.doors, dt);
    this.world.applyTimeAndWeather(this.state.hour, this.state.minute, this.state.weather, dt, this.scene);
    this.radioRig.applyState(this.state.radioRepair, dt);
    this.benchRadio.applyState(this.state.radioRepair, dt);
    this.audio.tick(dt, this.state.screen === 'playing');

    if (this.state.screen === 'title') {
      // Atmospheric live Cairo street sweep for the Title Screen
      const t = this.elapsed * 0.14;
      this.playerAvatar.visible = false;
      this.camera.position.set(
        Math.sin(t) * 3.8,
        4.2 + Math.sin(t * 0.7) * 0.6,
        15.5 + Math.cos(t) * 5.0
      );
      this.camera.lookAt(0, 2.2, -5.0);
    } else if (this.state.workbenchActive) {
      // Smooth orbit framing around the close-up Vintage Radio workbench
      this.playerAvatar.visible = false;
      const center = _vec3.set(0, 68.02, 0);
      const r = this.workbenchZoom;
      const targetX = center.x + Math.sin(this.workbenchYaw) * Math.cos(this.workbenchPitch) * r;
      const targetY = center.y + Math.sin(this.workbenchPitch) * r;
      const targetZ = center.z + Math.cos(this.workbenchYaw) * Math.cos(this.workbenchPitch) * r;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 10, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetY, 10, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 10, dt);
      this.camera.lookAt(center);
    } else {
      // Normal street / home / workshop exploration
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
        const speed = 4.6 * dt;
        _forward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
        _right.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));
        const dx = (_forward.x * moveF + _right.x * moveR) * speed;
        const dz = (_forward.z * moveF + _right.z * moveR) * speed;

        if (!this.collides(this.playerPos.x + dx, this.playerPos.z)) this.playerPos.x += dx;
        if (!this.collides(this.playerPos.x, this.playerPos.z + dz)) this.playerPos.z += dz;

        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.audio.playFootstep();
          this.footstepTimer = 0.42;
        }
      }

      // Sync Player Avatar for 3rd-person view
      const isThird = this.state.cameraView === 'third';
      this.playerAvatar.visible = isThird;
      this.playerAvatar.position.set(this.playerPos.x, 0.16, this.playerPos.z);
      this.playerAvatar.rotation.y = this.playerYaw + Math.PI;
      const swing = moving ? Math.sin(this.elapsed * 10) * 0.48 : 0;
      this.avatarLeftLeg.rotation.x = swing;
      this.avatarRightLeg.rotation.x = -swing;

      // Camera placement (1st-person or 3rd-person with smooth damping)
      if (isThird) {
        const dist = 3.6;
        const camX = this.playerPos.x + Math.sin(this.playerYaw) * dist;
        const camZ = this.playerPos.z + Math.cos(this.playerYaw) * dist;
        const camY = 2.65 - this.playerPitch * 1.4;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 9, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY, 9, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 9, dt);
        this.camera.lookAt(this.playerPos.x, 1.35, this.playerPos.z);
      } else {
        const bob = moving ? Math.sin(this.elapsed * 10) * 0.035 : 0;
        this.camera.position.set(this.playerPos.x, 1.72 + bob, this.playerPos.z);
        const lookDist = 4;
        this.camera.lookAt(
          this.playerPos.x - Math.sin(this.playerYaw) * Math.cos(this.playerPitch) * lookDist,
          1.72 + Math.sin(this.playerPitch) * lookDist,
          this.playerPos.z - Math.cos(this.playerYaw) * Math.cos(this.playerPitch) * lookDist
        );
      }

      this.reportZone(false);

      // Update nearest interactive prompt
      const prompt = this.findNearestInteractive();
      const pid = prompt ? prompt.id : null;
      if (pid !== this.lastPromptId) {
        this.lastPromptId = pid;
        this.callbacks.onInteractPromptChange(prompt);
      }

      // Periodically report position for auto-save
      if (now - this.lastPosReport > 2500) {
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

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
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
