export type Language = 'ar-eg' | 'en';
export type GameMode = 'career' | 'sandbox';
export type CameraView = 'first' | 'third';
export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'dusty';
export type ControlScheme = 'auto' | 'touch' | 'keyboard';
export type PlayerZone =
  | 'street'
  | 'home'
  | 'workshop'
  | 'ahwa'
  | 'garage'
  | 'clothing'
  | 'barber'
  | 'restaurant'
  | 'dealership'
  | 'parking';
export type RepairTool =
  | 'hand'
  | 'flathead'
  | 'screwdriver'
  | 'pliers'
  | 'tweezers'
  | 'multimeter'
  | 'soldering'
  | 'part';
export type ToolTutorialId =
  | 'flathead'
  | 'phillips'
  | 'pliers'
  | 'tweezers'
  | 'multimeter'
  | 'soldering'
  | 'parts_tray';
export type StoreCategory = 'furniture' | 'workshop' | 'food' | 'household';
export type InventoryCategory = 'food' | 'drinks' | 'tools' | 'parts' | 'household' | 'furniture';
export type FoodGroup = 'vegetable' | 'fruit' | 'meat' | 'chicken' | 'dairy' | 'eggs' | 'cooked' | 'bakery' | 'pantry';

export type VehicleType = 'car' | 'motorcycle' | 'bicycle';
export type WheelStyle = 'standard' | 'sport' | 'classic' | 'offroad';

export interface VehicleCatalogItem {
  id: string;
  type: VehicleType;
  brandAr: string;
  brandEn: string;
  modelAr: string;
  modelEn: string;
  descAr: string;
  descEn: string;
  priceEgp: number;
  maxSpeedKmh: number;
  accel: number;
  handling: number;
  fuelCapacity: number;
  defaultPaint: string;
  accentHex: string;
}

export interface OwnedVehicle {
  id: string;
  catalogId: string;
  paintHex: string;
  wheelStyle: WheelStyle;
  engineCond: number; // 0-100
  tireCond: number;   // 0-100
  bodyCond: number;   // 0-100
  perfLevel: number;  // 1-3
  fuel: number;       // 0-100
  inGarage: boolean;
  parkedPos: { x: number; z: number; yaw: number };
}

export type VehicleCameraMode = 'chase' | 'close' | 'interior';
export type TurnSignalState = 'off' | 'left' | 'right';
export type DriveTransitionState = 'none' | 'entering' | 'exiting';

export interface DriveTelemetry {
  vehicleId: string;
  vehicleType: VehicleType;
  vehicleNameAr: string;
  vehicleNameEn: string;
  speedKmh: number;
  gear: 'P' | 'R' | 'N' | '1' | '2' | '3' | '4';
  engineOn: boolean;
  fuel: number;
  headlightsOn: boolean;
  turnSignal: TurnSignalState;
  blinkerLit: boolean;
  braking: boolean;
  reverseMode: boolean;
  cameraMode: VehicleCameraMode;
  engineCond: number;
  tireCond: number;
  bodyCond: number;
  transitionState: DriveTransitionState;
}

export type HairStyleId = 'short' | 'buzz' | 'curly' | 'fade' | 'taqiya' | 'cap' | 'bald_sides';
export type BeardStyleId = 'none' | 'stubble' | 'full' | 'mustache';

export interface PlayerAppearance {
  shirtColor: string;
  pantsColor: string;
  jacketColor: string | null;
  shoesColor: string;
  outfit: 'casual' | 'galabeya' | 'mechanic';
  hairStyle: HairStyleId;
  hairColor: string;
  beardStyle: BeardStyleId;
  ownedClothingIds: string[];
  ownedHairIds: HairStyleId[];
  ownedBeardIds: BeardStyleId[];
}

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
  // Food expiration tracking
  purchasedAtHour?: number; // total elapsed game hours at purchase
  expiresInHours?: number;  // shelf life remaining when stored/bought (base hours outside fridge)
  freshness?: number;       // 0-100 live percentage
  spoiled?: boolean;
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
  sandboxUnlimitedMoney?: boolean;
  // Individual graphics quality overrides
  shadowsEnabled?: boolean;
  reflectionsEnabled?: boolean;
  cloudQuality?: 'low' | 'high';
  drawDistance?: number;
  exposure?: number;
  uiScale?: number;
}

export interface GameTime {
  day: number;
  month: number;
  year: number;
  hour: number;   // 0-23
  minute: number; // 0-59
  totalHours?: number;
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

export type RepairDeviceType =
  | 'vintage_radio'
  | 'smartphone'
  | 'headphones'
  | 'game_controller'
  | 'electric_kettle';

export interface RepairJob {
  id: string;
  hash?: string;
  deviceType: RepairDeviceType;
  customerAr: string;
  customerEn: string;
  titleAr: string;
  titleEn: string;
  complaintAr: string;
  complaintEn: string;
  faultAr: string;
  faultEn: string;
  requiredToolHintAr?: string;
  requiredToolHintEn?: string;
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
    | 'street_vendor'
    | 'clothing_shop'
    | 'barber_shop'
    | 'restaurant_shop'
    | 'dealership_shop'
    | 'garage_bay'
    | 'enter_vehicle'
    | 'enter_taxi';
  icon: string;
  distance: number;
  vehicleId?: string;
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

export type TaxiStatus = 'idle' | 'approaching' | 'waiting' | 'riding' | 'unreachable';

export interface TaxiRideState {
  status: TaxiStatus;
  destId: string | null;
  destNameAr: string;
  destNameEn: string;
  destPos: { x: number; z: number } | null;
  fareEgp: number;
  distanceM: number;
}

export interface WaypointState {
  id: string;
  labelAr: string;
  labelEn: string;
  x: number;
  z: number;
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
  fridgeStorage: InventoryItem[];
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
  jobHistoryHashes: string[];
  workshopLevel: number;
  notifications: GameNotification[];
  cookingProgress: number;
  activeRecipeId: string | null;
  kitchenStep: 'fridge' | 'prep' | 'cook' | 'serve';
  selectedIngredients: string[];
  unlockedWallpapers: string[];
  lastNeedsWarningAt: number;
  // New open-world systems
  appearance: PlayerAppearance;
  ownedVehicles: OwnedVehicle[];
  activeVehicleId: string | null; // currently driven owned vehicle ID
  waypoint: WaypointState | null;
  completedTutorials: ToolTutorialId[];
  firstRepairTutorialCompleted: boolean;
  seenRepairTools?: RepairTool[];
  lastExpiryWarningAt: number;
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
  perishable?: boolean;
  foodGroup?: FoodGroup;
  shelfLifeHours?: number; // hours before expiring outside fridge (3.5x longer in fridge)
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
  | 'fridge_storage'
  | 'settings'
  | 'pause'
  | 'workbench'
  | 'jobs'
  | 'vehicles_app'
  | 'garage'
  | 'clothing'
  | 'barber'
  | 'restaurant'
  | 'map_taxi'
  | 'tutorials';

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
