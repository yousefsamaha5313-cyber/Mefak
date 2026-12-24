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
    | 'enter_taxi'
    | 'npc_talk'
    | 'city_shop'
    | 'property_visit'
    | 'atm_use'
    | 'bank_counter'
    | 'exit_interior'
    | 'gym_workout'
    | 'hospital_care'
    | 'police_desk';
  icon: string;
  distance: number;
  vehicleId?: string;
  npcId?: string;
  businessId?: string;
  propertyId?: string;
  atmId?: string;
  equipmentId?: string;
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
  // Open-world Ismailia expansion systems (all persisted in localStorage)
  transactions?: FinancialTransaction[];
  npcRelations?: Record<string, NpcRelationState>;
  activeNpcTask?: NpcActiveTask | null;
  ownedProperties?: string[];
  propertyListings?: PropertyListing[];
  soldPropertyIds?: string[];
  npcOwnedProperties?: Record<string, string>;
  ownedBusinesses?: Record<string, OwnedBusinessState>;
  shopStocks?: Record<string, Record<string, number>>;
  jobStats?: JobStats;
  // Expanded banking, employment & walk-in interiors state
  bankAccount?: BankAccountState;
  hiredBusinessIds?: string[];
  activeInteriorBusinessId?: string | null;
  // Gym membership, fitness stats & active employment system
  gymMembership?: GymMembershipState | null;
  fitness?: FitnessStats;
  gymWorkouts?: GymWorkoutLog[];
  gymReminderSentIds?: string[];
  activeEmployment?: ActiveEmploymentState | null;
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
  | 'tutorials'
  | 'npc_dialog'
  | 'shop_directory'
  | 'buyany'
  | 'sellany'
  | 'business_manager'
  | 'wallet_history'
  | 'bank_app'
  | 'atm_modal'
  | 'job_finder'
  | 'services_directory'
  | 'gym_modal';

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

export type MultimeterMode = 'dcv' | 'acv' | 'ohm' | 'cont' | 'diode';

export type MultimeterPointId =
  | 'cap_pos'
  | 'cap_neg'
  | 'bat_pos'
  | 'bat_neg'
  | 'spk_pos'
  | 'spk_neg'
  | 'pcb_vcc'
  | 'pcb_gnd'
  | 'sw_in'
  | 'sw_out';

export interface MultimeterTelemetry {
  mode: MultimeterMode;
  reading: string;
  unit: string;
  status: 'idle' | 'single' | 'valid' | 'short' | 'open' | 'invalid';
  redPoint: MultimeterPointId | null;
  blackPoint: MultimeterPointId | null;
  continuityBeep: boolean;
  hintAr: string;
  hintEn: string;
}

// =====================================================================
// OPEN-WORLD ECONOMY, NPC, BUSINESS, JOBS & REAL ESTATE TYPES
// =====================================================================

export type TransactionKind =
  | 'taxi'
  | 'shop_buy'
  | 'property_buy'
  | 'property_sell'
  | 'job_pay'
  | 'business_rev'
  | 'business_exp'
  | 'repair_job'
  | 'vehicle'
  | 'npc_trade'
  | 'bank_deposit'
  | 'bank_withdraw'
  | 'bank_transfer'
  | 'card_payment'
  | 'gym_membership'
  | 'other';

export interface FinancialTransaction {
  id: string;
  kind: TransactionKind;
  amount: number; // positive = income, negative = expense
  labelAr: string;
  labelEn: string;
  timestamp: string;
}

export type NpcOccupation =
  | 'shopkeeper'
  | 'mechanic'
  | 'barber'
  | 'chef'
  | 'barista'
  | 'taxi_driver'
  | 'doctor'
  | 'banker'
  | 'broker'
  | 'vendor'
  | 'employee'
  | 'pedestrian';

export interface NpcProfile {
  id: string;
  nameAr: string;
  nameEn: string;
  occupation: NpcOccupation;
  districtId: string;
  homeAr: string;
  homeEn: string;
  pos: { x: number; z: number };
  scheduleAr: string;
  scheduleEn: string;
  linkedBusinessId?: string;
  greetingsAr: string[];
  greetingsEn: string[];
  tipAr: string;
  tipEn: string;
  tradeItemIds?: string[];
  colorHex: number;
  outfit: 'casual' | 'galabeya' | 'mechanic';
  stationary?: boolean;
}

export interface NpcRelationState {
  affinity: number; // 0..100
  chats: number;
  tasksDone: number;
  lastTalkDay: number;
}

export interface NpcActiveTask {
  id: string;
  npcId: string;
  titleAr: string;
  titleEn: string;
  targetX: number;
  targetZ: number;
  targetLabelAr: string;
  targetLabelEn: string;
  rewardEgp: number;
  acceptedDay: number;
}

export type ShopCategoryId =
  | 'food'
  | 'electronics'
  | 'clothing'
  | 'vehicles'
  | 'home'
  | 'services'
  | 'entertainment'
  | 'industrial';

export type JobRoleType =
  | 'cashier'
  | 'kitchen'
  | 'grocery'
  | 'electronics'
  | 'mechanic'
  | 'delivery'
  | 'barber'
  | 'retail';

export interface BusinessCatalogDef {
  id: string;
  nameAr: string;
  nameEn: string;
  category: ShopCategoryId;
  districtId: string;
  x: number;
  z: number;
  signColor: string;
  openHour: number;
  closeHour: number;
  itemIds: string[];
  jobRole?: JobRoleType;
  shiftPayEgp?: number;
  linkedPropertyId?: string;
  descAr: string;
  descEn: string;
  interiorType?: InteriorType;
  buildingKind?: BuildingKind;
  minReputation?: number;
  workHoursAr?: string;
  workHoursEn?: string;
  responsibilitiesAr?: string;
  responsibilitiesEn?: string;
}

export interface HiredEmployee {
  id: string;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  dailySalaryEgp: number;
  skill: number; // 1..3
}

export interface OwnedBusinessState {
  businessId: string;
  priceMultiplier: number; // 0.8..1.5
  level: number; // 1..3
  isOpen: boolean;
  decorated: boolean;
  employees: HiredEmployee[];
  totalRevenue: number;
  totalExpenses: number;
  dailyRevenue: number;
  dailyExpenses: number;
  lastReportDay: number;
  stock: Record<string, number>;
}

export interface JobStats {
  currentBusinessId: string | null;
  shiftsCompleted: number;
  hoursWorked: number;
  totalEarned: number;
  lastShiftPay: number;
}

export type PropertyType = 'house' | 'apartment' | 'villa' | 'shop' | 'commercial' | 'workshop' | 'garage';

export interface PropertyDef {
  id: string;
  titleAr: string;
  titleEn: string;
  type: PropertyType;
  districtId: string;
  x: number;
  z: number;
  priceEgp: number;
  sizeSqm: number;
  rooms: number;
  condition: number; // 40..100
  facilitiesAr: string[];
  facilitiesEn: string[];
  descAr: string;
  descEn: string;
  accentColor: string;
  roofColor: string;
  linkedBusinessId?: string;
  interiorNoteAr: string;
  interiorNoteEn: string;
}

export interface PropertyOffer {
  id: string;
  buyerNameAr: string;
  buyerNameEn: string;
  amountEgp: number;
  messageAr: string;
  messageEn: string;
  status: 'pending' | 'accepted' | 'rejected' | 'countered';
}

export interface PropertyListing {
  propertyId: string;
  askingPriceEgp: number;
  description: string;
  photoPreset: 'exterior' | 'living' | 'street' | 'aerial';
  listedAtDay: number;
  offers: PropertyOffer[];
}

export type InteriorType =
  | 'bank'
  | 'police'
  | 'hospital'
  | 'pharmacy'
  | 'gym'
  | 'supermarket'
  | 'restaurant'
  | 'workshop'
  | 'civic'
  | 'shop';

export type BuildingKind =
  | 'bank'
  | 'police'
  | 'fire'
  | 'ambulance'
  | 'hospital'
  | 'clinic'
  | 'pharmacy'
  | 'lab'
  | 'gym'
  | 'sports'
  | 'supermarket'
  | 'bakery'
  | 'restaurant'
  | 'cafe'
  | 'gas_station'
  | 'dealership'
  | 'workshop'
  | 'civic'
  | 'school'
  | 'university'
  | 'post_office'
  | 'library'
  | 'shop';

export interface BankTransaction {
  id: string;
  kind: 'deposit' | 'withdraw' | 'transfer_out' | 'transfer_in' | 'card_purchase' | 'salary';
  amount: number;
  labelAr: string;
  labelEn: string;
  timestamp: string;
  counterparty?: string;
}

export interface BankAccountState {
  hasAccount: boolean;
  bankBranchId: string | null;
  accountNumber: string;
  cardNumber: string;
  cardLast4: string;
  cardExpiry: string;
  holderName: string;
  pin: string;
  balance: number;
  cardFrozen: boolean;
  transactions: BankTransaction[];
}

export interface AtmLocationDef {
  id: string;
  nameAr: string;
  nameEn: string;
  districtId: string;
  x: number;
  z: number;
  bankNameAr: string;
  bankNameEn: string;
  acceptsDeposit: boolean;
  linkedBusinessId?: string;
}

// =====================================================================
// GYM MEMBERSHIP, FITNESS & EQUIPMENT SYSTEM
// =====================================================================

export type GymPlanId = '1h' | '2h' | '1d' | '2d' | 'monthly' | 'annual' | 'custom_hours' | 'custom_days';

export interface GymMembershipState {
  id: string;
  gymBusinessId: string;
  gymNameAr: string;
  gymNameEn: string;
  planId: GymPlanId;
  planLabelAr: string;
  planLabelEn: string;
  pricePaidEgp: number;
  startTotalHours: number;
  expiresTotalHours: number;
  startLabel: string;
  expiresLabel: string;
  active: boolean;
  expiredNotified?: boolean;
}

export interface FitnessStats {
  level: number;     // 1..100
  strength: number;  // 0..100
  stamina: number;   // 0..100
  totalMinutes: number;
  sessionsCompleted: number;
}

export interface GymWorkoutLog {
  id: string;
  equipmentId: string;
  equipmentNameAr: string;
  equipmentNameEn: string;
  routineLabelAr: string;
  routineLabelEn: string;
  durationMin: number;
  fitnessGain: number;
  timestamp: string;
}

// =====================================================================
// REAL POSITION-BASED EMPLOYMENT SYSTEM
// =====================================================================

export type JobPaySchedule = 'hourly' | 'daily' | 'weekly' | 'monthly';

export interface JobShiftTask {
  id: string;
  promptAr: string;
  promptEn: string;
  optionsAr: string[];
  optionsEn: string[];
  correctIdx: number;
}

export interface JobPositionDef {
  id: string;
  businessId: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  responsibilitiesAr: string[];
  responsibilitiesEn: string[];
  workHoursAr: string;
  workHoursEn: string;
  shiftDurationHours: number;
  paySchedule: JobPaySchedule;
  salaryEgp: number;
  shiftPayEgp: number;
  requirements: {
    minReputation: number;
    minFitness: number;
    minShifts: number;
  };
  tasks: JobShiftTask[];
}

export interface ActiveEmploymentState {
  businessId: string;
  businessNameAr: string;
  businessNameEn: string;
  positionId: string;
  positionTitleAr: string;
  positionTitleEn: string;
  paySchedule: JobPaySchedule;
  salaryEgp: number;
  shiftPayEgp: number;
  shiftDurationHours: number;
  hiredAtDay: number;
  nextPayDay: number;
  hoursWorked: number;
  shiftsCompleted: number;
  totalEarned: number;
}
