export type Language = 'ar-eg' | 'en';
export type GameMode = 'career' | 'sandbox';
export type CameraView = 'first' | 'third';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'dusty';
export type ControlScheme = 'auto' | 'touch' | 'keyboard';
export type PlayerZone = 'street' | 'home' | 'workshop' | 'ahwa';
export type RepairTool = 'hand' | 'screwdriver' | 'pliers' | 'multimeter' | 'soldering' | 'part';
export type StoreCategory = 'furniture' | 'workshop' | 'food' | 'household';
export type InventoryCategory = 'food' | 'drinks' | 'tools' | 'parts' | 'household' | 'furniture';

export interface PlayerNeeds {
  hunger: number;    // 0-100 (100 = full)
  thirst: number;    // 0-100 (100 = hydrated)
  energy: number;    // 0-100 (100 = rested)
  tiredness: number; // 0-100 (0 = fresh, 100 = exhausted)
  health: number;    // 0-100 (100 = healthy)
}

export interface InventoryItem {
  id: string;
  category: InventoryCategory;
  quantity: number;
  durability?: number;    // 0-100 for tools
  maxDurability?: number;
}

export interface PlacedFurniture {
  itemId: string;
  zone: 'home' | 'workshop';
  slotId: string;
  placed: boolean;
}

export interface GameSettings {
  language: Language;
  wallpaperId: string;
  graphicsQuality: GraphicsQuality;
  masterVolume: number;
  musicVolume: number;
  ambienceVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  cameraSensitivity: number;
  cameraView: CameraView;
  controlScheme: ControlScheme;
  muted: boolean;
}

export interface GameTime {
  day: number;
  month: number;
  year: number;
  hour: number;   // 0-23
  minute: number; // 0-59
}

export interface GameNotification {
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  timestamp: string;
  kind: 'info' | 'money' | 'needs' | 'repair' | 'warning';
}

export interface RadioRepairState {
  screwsRemoved: boolean[];     // 4 back cover screws
  backCoverRemoved: boolean;
  batteryCoverRemoved: boolean;
  wiresDisconnected: {
    red: boolean;
    black: boolean;
    yellow: boolean;
  };
  antennaRemoved: boolean;
  batteryRemoved: boolean;
  speakerRemoved: boolean;
  pcbRemoved: boolean;
  inspectedFault: boolean;
  testedWithMultimeter: boolean;
  capacitorReplaced: boolean;
  testedPowerOn: boolean;
  radioPoweredOn: boolean;
}

export interface RepairJob {
  id: string;
  deviceType: 'vintage_radio';
  customerAr: string;
  customerEn: string;
  titleAr: string;
  titleEn: string;
  complaintAr: string;
  complaintEn: string;
  faultAr: string;
  faultEn: string;
  rewardEgp: number;
  reputationReward: number;
  difficulty: 1 | 2 | 3;
  completed: boolean;
}

export interface InteractionPrompt {
  id: string;
  labelAr: string;
  labelEn: string;
  actionType:
    | 'fridge'
    | 'stove'
    | 'cabinet'
    | 'bed'
    | 'sofa'
    | 'dining'
    | 'light_home'
    | 'light_workshop'
    | 'light_bedroom'
    | 'door_home'
    | 'door_workshop'
    | 'workbench'
    | 'ahwa'
    | 'grocery'
    | 'bathroom'
    | 'parts_drawer'
    | 'tv'
    | 'window_home'
    | 'street_vendor';
  icon: string;
  distance: number;
}

export interface LightStates {
  homeLiving: boolean;
  homeBedroom: boolean;
  homeKitchen: boolean;
  workshop: boolean;
}

export interface DoorStates {
  homeFront: boolean;
  workshopFront: boolean;
  fridge: boolean;
  cabinet: boolean;
  homeWindow: boolean;
}

export interface GameState {
  hasSave: boolean;
  mode: GameMode;
  money: number;
  reputation: number;
  jobsCompleted: number;
  zone: PlayerZone;
  playerPos: { x: number; y: number; z: number; yaw: number };
  needs: PlayerNeeds;
  inventory: InventoryItem[];
  placedFurniture: PlacedFurniture[];
  time: GameTime;
  weather: WeatherType;
  temperature: number;
  settings: GameSettings;
  lights: LightStates;
  doors: DoorStates;
  radioRepair: RadioRepairState;
  activeJobId: string;
  jobs: RepairJob[];
  workshopLevel: number;
  notifications: GameNotification[];
  cookingProgress: number;
  activeRecipeId: string | null;
  kitchenStep: 'fridge' | 'prep' | 'cook' | 'serve';
  selectedIngredients: string[];
  unlockedWallpapers: string[];
  lastNeedsWarningAt: number;
}

export interface StoreItemDef {
  id: string;
  category: StoreCategory;
  invCategory: InventoryCategory;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  priceEgp: number;
  icon: string;
  color: string;
  hungerRestore?: number;
  thirstRestore?: number;
  energyRestore?: number;
  healthRestore?: number;
  durability?: number;
  furnitureSlot?: string;
  furnitureZone?: 'home' | 'workshop';
}

export interface RecipeDef {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  ingredients: { itemId: string; qty: number }[];
  hungerRestore: number;
  energyRestore: number;
  cookSeconds: number;
  color: string;
  icon: string;
}

export interface WallpaperDef {
  id: string;
  nameAr: string;
  nameEn: string;
  cssBackground: string;
  accent: string;
}

export type ActiveModal =
  | 'none'
  | 'coffee'
  | 'phone'
  | 'store'
  | 'inventory'
  | 'kitchen'
  | 'settings'
  | 'pause'
  | 'workbench'
  | 'jobs';

export type RepairPartId =
  | 'screw_0'
  | 'screw_1'
  | 'screw_2'
  | 'screw_3'
  | 'back_cover'
  | 'battery_cover'
  | 'wire_red'
  | 'wire_black'
  | 'wire_yellow'
  | 'antenna'
  | 'battery'
  | 'speaker'
  | 'pcb'
  | 'capacitor'
  | 'power_switch'
  | 'tuning_knob';
