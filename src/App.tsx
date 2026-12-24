import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveModal,
  BeardStyleId,
  BusinessCatalogDef,
  DriveTelemetry,
  FinancialTransaction,
  GameMode,
  GameNotification,
  GameSettings,
  GameState,
  HairStyleId,
  HiredEmployee,
  InteractionPrompt,
  InventoryItem,
  JobPositionDef,
  MultimeterMode,
  MultimeterTelemetry,
  NpcActiveTask,
  OwnedBusinessState,
  PlayerAppearance,
  PlayerZone,
  PropertyDef,
  PropertyOffer,
  RecipeDef,
  RepairPartId,
  RepairTool,
  StoreItemDef,
  TaxiRideState,
  ToolTutorialId,
  TransactionKind,
  WeatherType,
  WheelStyle,
} from './types';
import { ALL_ITEMS_BY_ID } from './data/catalog';
import {
  CityLocationDef,
  findNearestRoadNode,
  findRoadPath,
  PARKING_SPOTS,
} from './data/cityMap';
import { ATM_BY_ID, ATM_LOCATIONS, createEmptyBankAccount, openNewBankAccount } from './data/banking';
import { BUSINESS_BY_ID, BUSINESS_CATALOG, createInitialShopStocks, isBusinessOpen } from './data/businesses';
import {
  DEFAULT_FITNESS_STATS,
  formatGameTimestamp,
  getGymReminderStage,
  getTotalGameHours,
  GymEquipmentDef,
  GymEquipmentRoutine,
  GymPlanDef,
  isGymMembershipActive,
} from './data/gym';
import { getNextPayIntervalDays } from './data/jobs';
import { ALL_NPC_BY_ID } from './data/npcs';
import { generateNpcOfferForListing, PROPERTY_BY_ID } from './data/properties';
import { t } from './data/i18n';
import { createInitialJobs, createInitialRadioRepairState, generateProceduralJob, isRadioReassembled } from './data/repairs';
import { getFirstRepairTutorialStep, TOOL_TUTORIALS } from './data/tutorials';
import { ClothingItemDef } from './data/shops';
import { calculateResaleValue, createOwnedVehicle, VEHICLE_BY_ID } from './data/vehicles';
import { MefakAudioEngine } from './game/audio';
import { MefakEngine } from './game/EngineController';
import { HandheldToolTelemetry } from './game/handTools3D';
import { TitleScreen } from './components/TitleScreen';
import { MefakBrandLogo } from './components/MefakBrandLogo';
import { GameHUD } from './components/GameHUD';
import { CoffeeShopModal } from './components/CoffeeShopModal';
import { StoreModal } from './components/StoreModal';
import { InventoryModal } from './components/InventoryModal';
import { KitchenModal } from './components/KitchenModal';
import { PhoneModal } from './components/PhoneModal';
import { SettingsModal } from './components/SettingsModal';
import { PauseModal } from './components/PauseModal';
import { RepairWorkbenchHUD } from './components/RepairWorkbenchHUD';
import { CityMapModal } from './components/CityMapModal';
import { VehiclesAppModal } from './components/VehiclesAppModal';
import { GarageModal } from './components/GarageModal';
import { BarbershopModal, ClothingStoreModal, RestaurantModal } from './components/ShopModals';
import { FridgeStorageModal } from './components/FridgeStorageModal';
import { ToolTutorialModal } from './components/ToolTutorialModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { DrivingControlsHUD } from './components/DrivingControlsHUD';
import { NpcInteractModal } from './components/NpcInteractModal';
import { ShopDirectoryModal } from './components/ShopDirectoryModal';
import { RealEstateAppsModal } from './components/RealEstateAppsModal';
import { BusinessManagerModal, WalletHistoryModal } from './components/BusinessManagerModal';
import { BankAppModal } from './components/BankAppModal';
import { AtmModal } from './components/AtmModal';
import { CityServicesDirectoryModal, JobFinderModal } from './components/CityServicesModals';
import { GymModal } from './components/GymModal';

const SAVE_KEY = 'mefak_save_v1';

const DEFAULT_SETTINGS: GameSettings = {
  language: 'ar-eg',
  wallpaperId: 'cairo_night',
  graphicsQuality: 'medium',
  masterVolume: 0.75,
  musicVolume: 0.45,
  ambienceVolume: 0.65,
  sfxVolume: 0.85,
  voiceVolume: 0.65,
  cameraSensitivity: 1.0,
  cameraView: 'first',
  controlScheme: 'auto',
  muted: false,
  sandboxUnlimitedMoney: true,
};

const DEFAULT_APPEARANCE: PlayerAppearance = {
  shirtColor: '#2b4a68',
  pantsColor: '#1e293b',
  jacketColor: '#d97706',
  shoesColor: '#2b1b12',
  outfit: 'mechanic',
  hairStyle: 'short',
  hairColor: '#1a1410',
  beardStyle: 'stubble',
  ownedClothingIds: ['shirt_navy', 'pants_charcoal', 'jacket_amber', 'shoes_leather', 'outfit_mechanic', 'jacket_none'],
  ownedHairIds: ['short'],
  ownedBeardIds: ['none', 'stubble'],
};

const IDLE_TAXI: TaxiRideState = {
  status: 'idle',
  destId: null,
  destNameAr: '',
  destNameEn: '',
  destPos: null,
  distanceM: 0,
  fareEgp: 0,
};

function isMoneyUnlimited(state: Pick<GameState, 'mode' | 'settings'>): boolean {
  return state.mode === 'sandbox' && (state.settings.sandboxUnlimitedMoney ?? true);
}

function appendTx(
  prev: GameState,
  kind: TransactionKind,
  amount: number,
  labelAr: string,
  labelEn: string
): FinancialTransaction[] {
  const ts = `D${prev.time.day} ${String(Math.floor(prev.time.hour)).padStart(2, '0')}:${String(Math.floor(prev.time.minute)).padStart(2, '0')}`;
  const tx: FinancialTransaction = {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    amount: Math.round(amount),
    labelAr,
    labelEn,
    timestamp: ts,
  };
  return [tx, ...(prev.transactions ?? [])].slice(0, 80);
}

function attachPerishableMeta(item: InventoryItem, totalHours: number): InventoryItem {
  const def = ALL_ITEMS_BY_ID[item.id];
  if (!def?.perishable) return item;
  return {
    ...item,
    purchasedAtHour: item.purchasedAtHour ?? totalHours,
    expiresInHours: item.expiresInHours ?? def.shelfLifeHours ?? 24,
    freshness: item.freshness ?? 100,
    spoiled: item.spoiled ?? false,
  };
}

function mapToolToTutorialId(tool: RepairTool): ToolTutorialId | null {
  switch (tool) {
    case 'screwdriver': return 'phillips';
    case 'flathead': return 'flathead';
    case 'pliers': return 'pliers';
    case 'tweezers': return 'tweezers';
    case 'multimeter': return 'multimeter';
    case 'soldering': return 'soldering';
    case 'part': return 'parts_tray';
    default: return null;
  }
}

function createStarterInventory(mode: GameMode, totalHours = 9.5): InventoryItem[] {
  const toolDur = 100;
  const raw: InventoryItem[] = [
    { id: 'tool_screwdriver', category: 'tools', quantity: 1, durability: toolDur, maxDurability: 100 },
    { id: 'tool_pliers', category: 'tools', quantity: 1, durability: toolDur, maxDurability: 100 },
    { id: 'tool_multimeter', category: 'tools', quantity: 1, durability: toolDur, maxDurability: 100 },
    { id: 'tool_soldering', category: 'tools', quantity: 1, durability: toolDur, maxDurability: 100 },
    { id: 'part_capacitor', category: 'parts', quantity: mode === 'sandbox' ? 99 : 3 },
    { id: 'part_screws_pack', category: 'parts', quantity: mode === 'sandbox' ? 99 : 2 },
    { id: 'ing_beans', category: 'food', quantity: 2 },
    { id: 'ing_eggs', category: 'food', quantity: 2 },
    { id: 'ing_cheese', category: 'food', quantity: 2 },
    { id: 'ing_tomato', category: 'food', quantity: 3 },
    { id: 'ing_onion', category: 'food', quantity: 2 },
    { id: 'ing_bread', category: 'food', quantity: 4 },
    { id: 'ing_oil', category: 'food', quantity: 2 },
    { id: 'ing_spices', category: 'food', quantity: 3 },
    { id: 'cold_water', category: 'drinks', quantity: 2 },
    { id: 'tea_koshary', category: 'drinks', quantity: 1 },
  ];
  return raw.map((it) => attachPerishableMeta(it, totalHours));
}

function createFreshState(mode: GameMode, settingsOverride?: GameSettings): GameState {
  const initialTotalHours = 9.5;
  const initJobs = createInitialJobs();
  return {
    hasSave: true,
    mode,
    money: mode === 'sandbox' ? 999999 : 0,
    reputation: 10,
    jobsCompleted: 0,
    zone: 'street',
    playerPos: { x: 0.4, y: 0.16, z: 3.5, yaw: -Math.PI * 0.42 },
    needs: { hunger: 78, thirst: 74, energy: 86, tiredness: 18, health: 100 },
    inventory: createStarterInventory(mode, initialTotalHours),
    fridgeStorage: [],
    placedFurniture: [],
    time: { day: 1, month: 4, year: 2026, hour: 9, minute: 30, totalHours: initialTotalHours },
    weather: 'sunny',
    temperature: 26,
    settings: settingsOverride ? { ...settingsOverride } : { ...DEFAULT_SETTINGS },
    lights: { homeLiving: true, homeBedroom: true, homeKitchen: true, workshop: true },
    doors: { homeFront: true, workshopFront: true, fridge: false, cabinet: false, homeWindow: false },
    radioRepair: createInitialRadioRepairState(),
    activeJobId: initJobs[0]?.id ?? 'job_radio_01',
    jobs: initJobs,
    jobHistoryHashes: initJobs.map((j) => j.hash).filter((h): h is string => Boolean(h)),
    workshopLevel: 1,
    appearance: {
      ...DEFAULT_APPEARANCE,
      ownedClothingIds: [...DEFAULT_APPEARANCE.ownedClothingIds],
      ownedHairIds: [...DEFAULT_APPEARANCE.ownedHairIds],
      ownedBeardIds: [...DEFAULT_APPEARANCE.ownedBeardIds],
    },
    ownedVehicles: [],
    activeVehicleId: null,
    waypoint: null,
    completedTutorials: [],
    firstRepairTutorialCompleted: false,
    seenRepairTools: [],
    notifications: [
      {
        id: 'welcome',
        titleAr: 'أهلاً بيك في مِفَك!',
        titleEn: 'Welcome to MEFAK!',
        bodyAr: 'عدّي على ورشة مِفَك عشان تبدأ تصليح جهاز الزبون أو لف في المدينة الجديدة.',
        bodyEn: 'Visit MEFAK Workshop to start repairing or explore the expanded city.',
        timestamp: '09:30',
        kind: 'info',
      },
    ],
    cookingProgress: 0,
    activeRecipeId: null,
    kitchenStep: 'fridge',
    selectedIngredients: [],
    unlockedWallpapers: ['cairo_night', 'nile_sunset', 'emerald_pcb', 'vintage_wood', 'desert_dawn'],
    lastNeedsWarningAt: 0,
    lastExpiryWarningAt: 0,
    transactions: [],
    npcRelations: {},
    activeNpcTask: null,
    ownedProperties: [],
    propertyListings: [],
    soldPropertyIds: [],
    npcOwnedProperties: {},
    ownedBusinesses: {},
    shopStocks: createInitialShopStocks(),
    jobStats: { currentBusinessId: null, shiftsCompleted: 0, hoursWorked: 0, totalEarned: 0, lastShiftPay: 0 },
    bankAccount: createEmptyBankAccount(),
    hiredBusinessIds: [],
    activeInteriorBusinessId: null,
  };
}

function loadSavedState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || !parsed.settings || !parsed.needs || !parsed.radioRepair) return null;
    const defaults = createFreshState(parsed.mode ?? 'career');
    const totalHours = parsed.time?.totalHours ?? ((parsed.time?.day ?? 1) - 1) * 24 + (parsed.time?.hour ?? 9) + (parsed.time?.minute ?? 30) / 60;
    return {
      ...defaults,
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
      needs: { ...defaults.needs, ...parsed.needs },
      lights: { ...defaults.lights, ...parsed.lights },
      doors: { ...defaults.doors, ...parsed.doors },
      time: { ...defaults.time, ...(parsed.time ?? {}), totalHours },
      inventory: (parsed.inventory ?? defaults.inventory).map((it) => attachPerishableMeta(it, totalHours)),
      fridgeStorage: (parsed.fridgeStorage ?? []).map((it) => attachPerishableMeta(it, totalHours)),
      appearance: {
        ...DEFAULT_APPEARANCE,
        ...(parsed.appearance ?? {}),
        ownedClothingIds: parsed.appearance?.ownedClothingIds ?? [...DEFAULT_APPEARANCE.ownedClothingIds],
        ownedHairIds: parsed.appearance?.ownedHairIds ?? [...DEFAULT_APPEARANCE.ownedHairIds],
        ownedBeardIds: parsed.appearance?.ownedBeardIds ?? [...DEFAULT_APPEARANCE.ownedBeardIds],
      },
      ownedVehicles: parsed.ownedVehicles ?? [],
      activeVehicleId: null,
      waypoint: parsed.waypoint ?? null,
      jobHistoryHashes: parsed.jobHistoryHashes ?? defaults.jobHistoryHashes,
      completedTutorials: parsed.completedTutorials ?? [],
      firstRepairTutorialCompleted: parsed.firstRepairTutorialCompleted ?? ((parsed.jobsCompleted ?? 0) > 0),
      seenRepairTools: parsed.seenRepairTools ?? [],
      workshopLevel: parsed.workshopLevel ?? 1,
      lastExpiryWarningAt: parsed.lastExpiryWarningAt ?? 0,
      transactions: parsed.transactions ?? [],
      npcRelations: parsed.npcRelations ?? {},
      activeNpcTask: parsed.activeNpcTask ?? null,
      ownedProperties: parsed.ownedProperties ?? [],
      propertyListings: parsed.propertyListings ?? [],
      soldPropertyIds: parsed.soldPropertyIds ?? [],
      npcOwnedProperties: parsed.npcOwnedProperties ?? {},
      ownedBusinesses: parsed.ownedBusinesses ?? {},
      shopStocks: parsed.shopStocks ?? createInitialShopStocks(),
      jobStats: parsed.jobStats ?? defaults.jobStats,
      bankAccount: parsed.bankAccount ?? createEmptyBankAccount(),
      hiredBusinessIds: parsed.hiredBusinessIds ?? [],
      activeInteriorBusinessId: null,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const saved = useMemo(() => loadSavedState(), []);
  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [game, setGame] = useState<GameState>(() => saved ?? createFreshState('career'));
  const [hasSaveFile, setHasSaveFile] = useState<boolean>(Boolean(saved));
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [interactPrompt, setInteractPrompt] = useState<InteractionPrompt | null>(null);
  const [toast, setToast] = useState<string>('');
  const [activeTool, setActiveTool] = useState<RepairTool>('screwdriver');
  const [hoveredPart, setHoveredPart] = useState<RepairPartId | null>(null);
  const [multimeterReading, setMultimeterReading] = useState<string>('---');
  const [multimeterMode, setMultimeterMode] = useState<MultimeterMode>('dcv');
  const [multimeterTelemetry, setMultimeterTelemetry] = useState<MultimeterTelemetry | null>(null);
  const [handToolTel, setHandToolTel] = useState<HandheldToolTelemetry | null>(null);
  const [benchFeedback, setBenchFeedback] = useState<string>('');
  const [driveSpeedKmh, setDriveSpeedKmh] = useState<number>(0);
  const [driveTelemetry, setDriveTelemetry] = useState<DriveTelemetry | null>(null);
  const [taxiRide, setTaxiRide] = useState<TaxiRideState>(IDLE_TAXI);
  const [garageVehicleId, setGarageVehicleId] = useState<string | null>(null);
  const [mapInitialTab, setMapInitialTab] = useState<'map' | 'taxi'>('taxi');
  const [tutorialToolId, setTutorialToolId] = useState<ToolTutorialId | undefined>(undefined);
  const [tutorialReturnModal, setTutorialReturnModal] = useState<ActiveModal>('none');
  const [hasInspectedRadioBack, setHasInspectedRadioBack] = useState<boolean>(false);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [activeShopId, setActiveShopId] = useState<string | null>(null);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [activeAtmId, setActiveAtmId] = useState<string | null>(null);
  const [activeGymBizId, setActiveGymBizId] = useState<string | null>(null);
  const [activeGymEqId, setActiveGymEqId] = useState<string | null>(null);
  const [bankInitialTab, setBankInitialTab] = useState<'overview' | 'transfer' | 'atm_locator'>('overview');
  const [optionalToolTip, setOptionalToolTip] = useState<{
    tool: RepairTool;
    titleAr: string;
    titleEn: string;
    textAr: string;
    textEn: string;
  } | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MefakEngine | null>(null);
  const audioRef = useRef<MefakAudioEngine | null>(null);
  const toastTimerRef = useRef<number>(0);
  const lastSpokenTutKeyRef = useRef<string>('');

  // Latest ref so Three.js event callbacks always invoke fresh state logic
  const gameRef = useRef(game);
  gameRef.current = game;
  const activeToolRef = useRef(activeTool);
  activeToolRef.current = activeTool;
  const manualBypassRef = useRef(false);

  const lang = game.settings.language;
  const isRtl = lang === 'ar-eg';

  // Keep <html lang & dir> and UI scale synced with selected settings
  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = isRtl ? 'ar' : 'en';
    document.documentElement.style.setProperty('--ui-scale', String(game.settings.uiScale ?? 1));
  }, [isRtl, game.settings.uiScale]);

  const showToast = useCallback((msg: string, speak = false) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3400);
    if (speak && audioRef.current) {
      audioRef.current.speakLine(msg, gameRef.current.settings.language);
    }
  }, []);

  const pushNotification = useCallback(
    (titleAr: string, titleEn: string, bodyAr: string, bodyEn: string, kind: GameNotification['kind']) => {
      setGame((prev) => {
        const ts = `${String(Math.floor(prev.time.hour)).padStart(2, '0')}:${String(Math.floor(prev.time.minute)).padStart(2, '0')}`;
        const nextNotif: GameNotification = {
          id: `${Date.now()}_${Math.random()}`,
          titleAr,
          titleEn,
          bodyAr,
          bodyEn,
          timestamp: ts,
          kind,
        };
        return { ...prev, notifications: [nextNotif, ...prev.notifications].slice(0, 18) };
      });
    },
    []
  );

  const saveToDisk = useCallback(
    (state: GameState, silent = false) => {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
        setHasSaveFile(true);
        if (!silent) showToast(t(state.settings.language, 'savedToast'));
      } catch {
        // Storage quota full or unavailable
      }
    },
    [showToast]
  );

  // Initialize audio engine once
  useEffect(() => {
    audioRef.current = new MefakAudioEngine(gameRef.current.settings);
  }, []);

  useEffect(() => {
    audioRef.current?.updateSettings(game.settings);
  }, [game.settings]);

  // Helper: deduct durability from a workshop tool (strictly enforced in career mode)
  const consumeToolDurability = useCallback((toolItemId: string, amount: number): boolean => {
    const curr = gameRef.current;
    if (isMoneyUnlimited(curr)) return true;
    const tool = curr.inventory.find((i) => i.id === toolItemId);
    const dur = tool?.durability ?? 0;
    if (!tool || dur <= 0) {
      audioRef.current?.playSfx('error');
      const msg = t(curr.settings.language, 'toolBroken');
      setBenchFeedback(msg);
      showToast(msg);
      return false;
    }
    setGame((prev) => ({
      ...prev,
      inventory: prev.inventory.map((it) =>
        it.id === toolItemId ? { ...it, durability: Math.max(0, (it.durability ?? 100) - amount) } : it
      ),
    }));
    return true;
  }, [showToast]);

  // Handle manual 3D Vintage Radio repair interactions with real physical dependencies!
  const handleRepairPartClick = useCallback(
    (partId: RepairPartId) => {
      const curr = gameRef.current;
      const r = curr.radioRepair;
      const tool = activeToolRef.current;
      const ar = curr.settings.language === 'ar-eg';
      const say = (msgAr: string, msgEn: string, sfx?: Parameters<MefakAudioEngine['playSfx']>[0]) => {
        if (sfx) audioRef.current?.playSfx(sfx);
        setBenchFeedback(ar ? msgAr : msgEn);
      };

      const updateRadio = (patch: Partial<typeof r>) => {
        setGame((prev) => ({ ...prev, radioRepair: { ...prev.radioRepair, ...patch } }));
      };

      // Screws 0..3 (must be operated manually with the physical 3D screwdriver)
      if (partId.startsWith('screw_')) {
        setHasInspectedRadioBack(true);
        const idx = Number(partId.split('_')[1]);
        if (tool !== 'screwdriver' && tool !== 'flathead') {
          return say('امسك المفك من الترابيزة الأول عشان تفك أو تربط المسامير!', 'Grab the physical screwdriver first!', 'error');
        }
        if (!manualBypassRef.current) {
          return say(
            'حرّك سن المفك على المسمار واستخدم أزرار "فك" أو "ربط" بإيدك!',
            'Move the screwdriver tip onto the screw and hold Loosen/Tighten!',
            'click'
          );
        }
        if (r.backCoverRemoved && !r.screwsRemoved[idx]) {
          return say('رجّع الغطاء الخلفي الأول.', 'Put the back cover back first.', 'error');
        }
        if (!consumeToolDurability('tool_screwdriver', 4)) return;
        const nextScrews = [...r.screwsRemoved];
        nextScrews[idx] = !nextScrews[idx];
        updateRadio({ screwsRemoved: nextScrews });
        return say(
          nextScrews[idx] ? `اتّفك المسمار رقم ${idx + 1}.` : `اترّبط المسمار رقم ${idx + 1}.`,
          nextScrews[idx] ? `Screw ${idx + 1} removed.` : `Screw ${idx + 1} tightened.`,
          'screw'
        );
      }

      // Back Cover
      if (partId === 'back_cover') {
        if (tool !== 'hand') {
          return say('استخدم اليد عشان تشيل أو تركّب الغطاء.', 'Use your Hand to remove/replace the cover.', 'error');
        }
        const allOut = r.screwsRemoved.every(Boolean);
        if (!r.backCoverRemoved && !allOut) {
          return say('فك الـ 4 مسامير الأول يا أسطى!', 'Remove all 4 screws first!', 'error');
        }
        updateRadio({ backCoverRemoved: !r.backCoverRemoved });
        return say(
          !r.backCoverRemoved ? 'اتفتح الغطاء الخلفي.. البوردة والسماعة باينين!' : 'ركّبت الغطاء الخلفي تمام.',
          !r.backCoverRemoved ? 'Back cover lifted — PCB & speaker exposed!' : 'Back cover installed.',
          'cover'
        );
      }

      // Battery Cover
      if (partId === 'battery_cover') {
        if (tool !== 'hand') {
          return say('استخدم اليد عشان تفتح غطاء البطارية.', 'Use Hand to toggle battery cover.', 'error');
        }
        updateRadio({ batteryCoverRemoved: !r.batteryCoverRemoved });
        return say(
          !r.batteryCoverRemoved ? 'فتحت غطاء البطارية.' : 'قفلت غطاء البطارية.',
          !r.batteryCoverRemoved ? 'Battery cover opened.' : 'Battery cover closed.',
          'cover'
        );
      }

      // Wires (Red, Black, Yellow)
      if (partId === 'wire_red' || partId === 'wire_black' || partId === 'wire_yellow') {
        if (!r.backCoverRemoved) {
          return say('شيل الغطاء الخلفي الأول.', 'Remove the back cover first.', 'error');
        }
        if (tool !== 'pliers' && tool !== 'tweezers' && tool !== 'soldering') {
          return say('امسك الزرادية أو الملقط عشان تفصل السلك بأمان.', 'Grab Pliers or Tweezers to safely handle wires.', 'error');
        }
        if (!manualBypassRef.current) {
          return say(
            'قرّب سن الزرادية أو الملقط من السلك واقفل الفك واسحبه!',
            'Align the pliers/tweezers tip on the wire, grip, and pull!',
            'click'
          );
        }
        if (!consumeToolDurability('tool_pliers', 3)) return;
        const key = partId === 'wire_red' ? 'red' : partId === 'wire_black' ? 'black' : 'yellow';
        const nextVal = !r.wiresDisconnected[key];
        updateRadio({ wiresDisconnected: { ...r.wiresDisconnected, [key]: nextVal } });
        return say(
          nextVal ? 'فصلت السلك بأمان.' : 'وصّلت السلك تمام.',
          nextVal ? 'Wire disconnected safely.' : 'Wire reconnected.',
          'wire'
        );
      }

      // Antenna
      if (partId === 'antenna') {
        if (tool !== 'hand' && tool !== 'pliers') {
          return say('استخدم اليد أو الزرادية لفك الإريال.', 'Use Hand or Pliers for the antenna.', 'error');
        }
        updateRadio({ antennaRemoved: !r.antennaRemoved });
        return say(
          !r.antennaRemoved ? 'شلت الإريال.' : 'ركّبت الإريال.',
          !r.antennaRemoved ? 'Antenna removed.' : 'Antenna mounted.',
          'cover'
        );
      }

      // Battery (connected by red & black wires)
      if (partId === 'battery') {
        if (!r.backCoverRemoved && !r.batteryCoverRemoved) {
          return say('افتح غطاء البطارية أو الغطاء الخلفي الأول.', 'Open the battery or back cover first.', 'error');
        }
        if (!r.batteryRemoved && (!r.wiresDisconnected.red || !r.wiresDisconnected.black)) {
          return say('افصل السلك الأحمر والأسود الأول قبل ما تشيل البطارية!', 'Disconnect red & black wires before pulling the battery!', 'error');
        }
        updateRadio({ batteryRemoved: !r.batteryRemoved });
        return say(
          !r.batteryRemoved ? 'خرجت البطارية الزرقاء.' : 'ركّبت البطارية الزرقاء.',
          !r.batteryRemoved ? 'Blue battery removed.' : 'Blue battery installed.',
          'cover'
        );
      }

      // Speaker (connected by yellow wire)
      if (partId === 'speaker') {
        if (!r.backCoverRemoved) return say('شيل الغطاء الخلفي الأول.', 'Remove back cover first.', 'error');
        if (!r.speakerRemoved && !r.wiresDisconnected.yellow) {
          return say('افصل السلك الأصفر الأول قبل ما تسحب السماعة!', 'Disconnect the yellow wire before removing the speaker!', 'error');
        }
        updateRadio({ speakerRemoved: !r.speakerRemoved });
        return say(
          !r.speakerRemoved ? 'خرجت السماعة.' : 'ركّبت السماعة.',
          !r.speakerRemoved ? 'Speaker removed.' : 'Speaker installed.',
          'cover'
        );
      }

      // PCB
      if (partId === 'pcb') {
        if (!r.backCoverRemoved) return say('شيل الغطاء الخلفي الأول.', 'Remove back cover first.', 'error');
        const allWiresOff = r.wiresDisconnected.red && r.wiresDisconnected.black && r.wiresDisconnected.yellow;
        if (!r.pcbRemoved && !allWiresOff) {
          return say('السلك لسه راكب في البوردة! افصل الـ 3 أسلاك الأول.', 'Wires are still attached! Disconnect all 3 wires first.', 'error');
        }
        updateRadio({ pcbRemoved: !r.pcbRemoved });
        return say(
          !r.pcbRemoved ? 'طلّعت البوردة الخضراء على المات.' : 'رجّعت البوردة الخضراء مكانها.',
          !r.pcbRemoved ? 'Green PCB lifted out.' : 'Green PCB seated back in.',
          'cover'
        );
      }

      // HERO Faulty Capacitor!
      if (partId === 'capacitor') {
        if (!r.backCoverRemoved) return say('شيل الغطاء الخلفي الأول عشان توصل للبوردة.', 'Remove back cover first.', 'error');
        if (tool === 'multimeter') {
          if (!consumeToolDurability('tool_multimeter', 5)) return;
          updateRadio({ inspectedFault: true, testedWithMultimeter: true });
          if (r.capacitorReplaced) {
            setMultimeterReading('1004 µF OK');
            return say('المكثف الجديد سليم 100% — قرايته ممتازة!', 'New capacitor reads 1004 µF — Healthy!', 'multimeter');
          } else {
            setMultimeterReading('0.0 µF SHORT');
            return say('لقينا العطل! المكثف 1000µF بايظ وعامل قفلة.', 'Fault confirmed! Capacitor is shorted (0.0 µF).', 'multimeter');
          }
        }
        if (tool === 'soldering' || tool === 'part') {
          if (r.capacitorReplaced) {
            return say('المكثف ده اتغيّر خلاص وبقى جديد!', 'This capacitor is already replaced!', 'click');
          }
          if (!manualBypassRef.current) {
            return say(
              tool === 'soldering'
                ? 'اسحب سن الكاوية السخنة وثبّتها على أرجل المكثف لحد ما اللحام يكتمل!'
                : 'امسك المكثف الجديد من علبة المسامير وحطّه فوق مكان المكثف البايظ!',
              tool === 'soldering'
                ? 'Hold the heated soldering iron tip on the capacitor leads until soldered!'
                : 'Grab the spare capacitor from the tray and place it over the slot!',
              'click'
            );
          }
          const capItem = curr.inventory.find((i) => i.id === 'part_capacitor');
          if (!isMoneyUnlimited(curr) && (!capItem || capItem.quantity <= 0)) {
            return say('معندكش مكثف جديد! اطلب واحد من "اطلب ده".', 'No spare capacitor! Buy one from Otlob Da.', 'error');
          }
          if (!consumeToolDurability('tool_soldering', 8)) return;
          setGame((prev) => ({
            ...prev,
            inventory: isMoneyUnlimited(prev)
              ? prev.inventory
              : prev.inventory.map((it) =>
                  it.id === 'part_capacitor' ? { ...it, quantity: Math.max(0, it.quantity - 1) } : it
                ),
            radioRepair: { ...prev.radioRepair, capacitorReplaced: true, testedWithMultimeter: true },
          }));
          setMultimeterReading('1000 µF OK');
          return say('الله ينور! لحمت المكثف الجديد. قفّل الجهاز وجرّب التشغيل.', 'Soldered in the new capacitor! Reassemble & test power.', 'solder');
        }
        return say('استخدم الأفوميتر للقياس أو كاوية اللحام لتغيير المكثف.', 'Use Multimeter to test or Soldering Iron to replace.', 'error');
      }

      // Front Power Switch or Tuning Knob
      if (partId === 'power_switch' || partId === 'tuning_knob') {
        if (r.capacitorReplaced && isRadioReassembled(r)) {
          updateRadio({ testedPowerOn: true, radioPoweredOn: true });
          setMultimeterReading('6.1V FM ON');
          return say('يا سلام! الراديو نور واشتغل بصوت صافي!', 'Success! Vintage radio powered on loud & clear!', 'radio_on');
        }
        updateRadio({ testedPowerOn: true, radioPoweredOn: false });
        return say('بيطلع وشّ بس! صلّح المكثف وقفّل الجهاز الأول.', 'Just static! Replace the faulty capacitor & reassemble first.', 'radio_static');
      }
    },
    [consumeToolDurability]
  );

  // Trigger interactive object in the 3D world
  const handleInteractTrigger = useCallback(
    (prompt: InteractionPrompt) => {
      audioRef.current?.unlock();
      const ar = gameRef.current.settings.language === 'ar-eg';

      switch (prompt.actionType) {
        case 'workbench':
          audioRef.current?.playSfx('click');
          setBenchFeedback('');
          setActiveModal('workbench');
          break;
        case 'ahwa':
          audioRef.current?.playSfx('click');
          showToast(
            ar ? 'أهلاً يا معلم! تشرب إيه النهاردة على القهوة؟' : 'Welcome boss! What can I bring you from the ahwa?',
            true
          );
          setActiveModal('coffee');
          break;
        case 'grocery':
          audioRef.current?.playSfx('click');
          showToast(ar ? 'اتفضل يا أسطى، كل الطلبات طازة عندنا!' : 'Welcome! Everything is fresh in the shop.', true);
          setActiveModal('store');
          break;
        case 'street_vendor':
          audioRef.current?.playSfx('click');
          showToast(
            ar ? 'أحلى طبق فول سخن بالزيت الحار يا أسطى! تحب تطلب حاجة؟' : 'Hot foul with flaxseed oil, boss! Need anything?',
            true
          );
          setActiveModal('store');
          break;
        case 'fridge':
          setGame((p) => ({ ...p, doors: { ...p.doors, fridge: !p.doors.fridge } }));
          audioRef.current?.playSfx('fridge');
          setActiveModal('fridge_storage');
          break;
        case 'clothing_shop':
          audioRef.current?.playSfx('click');
          showToast(ar ? 'أهلاً بيك في محل هدوم الحارة! اتفرج على التشكيلة.' : 'Welcome to Harah Clothing Store!', true);
          setActiveModal('clothing');
          break;
        case 'barber_shop':
          audioRef.current?.playSfx('click');
          showToast(ar ? 'نعيماً مقدماً يا أسطى! عايز قصة إيه النهاردة؟' : 'Welcome to the barbershop! Pick a fresh cut.', true);
          setActiveModal('barber');
          break;
        case 'restaurant_shop':
          audioRef.current?.playSfx('click');
          showToast(ar ? 'أهلاً في مطعم أبو علي! أحلى مشويات وكشري سخن.' : 'Welcome to Abu Ali Restaurant!', true);
          setActiveModal('restaurant');
          break;
        case 'dealership_shop':
          audioRef.current?.playSfx('click');
          setActiveModal('vehicles_app');
          break;
        case 'garage_bay':
          audioRef.current?.playSfx('click');
          setActiveModal('garage');
          break;
        case 'enter_vehicle':
          if (prompt.vehicleId) {
            const ov = gameRef.current.ownedVehicles.find((v) => v.id === prompt.vehicleId);
            if (!ov) {
              audioRef.current?.playSfx('error');
              showToast(ar ? 'دي مش عربيتك! اشتري مركبة من تطبيق "عربيتي".' : 'Not your vehicle! Buy one from My Ride.');
              break;
            }
            const cat = VEHICLE_BY_ID[ov.catalogId];
            audioRef.current?.playSfx('door');
            setGame((p) => ({ ...p, activeVehicleId: prompt.vehicleId ?? null }));
            showToast(
              ar
                ? cat?.type === 'bicycle'
                  ? 'ركبت العجلة! بدّل وانطلق.'
                  : cat?.type === 'motorcycle'
                  ? 'ركبت الموتوسيكل! استمتع بالمشوار.'
                  : 'ركبت العربية! شغّل واستمتع بالسواقة.'
                : `Entered ${cat?.modelEn ?? 'vehicle'}!`
            );
          }
          break;
        case 'enter_taxi':
          audioRef.current?.playSfx('door');
          engineRef.current?.boardTaxi();
          break;
        case 'stove':
          audioRef.current?.playSfx('click');
          setActiveModal('kitchen');
          break;
        case 'cabinet':
          audioRef.current?.playSfx('door');
          setGame((p) => ({ ...p, doors: { ...p.doors, cabinet: !p.doors.cabinet } }));
          setActiveModal('kitchen');
          break;
        case 'window_home':
          audioRef.current?.playSfx('door');
          setGame((p) => {
            const nextOpen = !p.doors.homeWindow;
            showToast(
              ar
                ? nextOpen
                  ? 'فتحت الشباك، الهوا حلو!'
                  : 'قفلت الشباك.'
                : nextOpen
                ? 'Opened the window for fresh air!'
                : 'Closed the window.'
            );
            return { ...p, doors: { ...p.doors, homeWindow: nextOpen } };
          });
          break;
        case 'dining':
          audioRef.current?.playSfx('click');
          setActiveModal('inventory');
          break;
        case 'parts_drawer':
          audioRef.current?.playSfx('click');
          setActiveModal('inventory');
          break;
        case 'door_home':
          audioRef.current?.playSfx('door');
          setGame((p) => ({ ...p, doors: { ...p.doors, homeFront: !p.doors.homeFront } }));
          break;
        case 'door_workshop':
          audioRef.current?.playSfx('door');
          setGame((p) => ({ ...p, doors: { ...p.doors, workshopFront: !p.doors.workshopFront } }));
          break;
        case 'light_home':
          audioRef.current?.playSfx('switch');
          setGame((p) => ({
            ...p,
            lights: {
              ...p.lights,
              homeLiving: !p.lights.homeLiving,
              homeKitchen: !p.lights.homeKitchen,
            },
          }));
          break;
        case 'light_bedroom':
          audioRef.current?.playSfx('switch');
          setGame((p) => {
            const nextOn = !p.lights.homeBedroom;
            showToast(ar ? (nextOn ? 'نوّرت الأوضة.' : 'طفيت نور الأوضة.') : nextOn ? 'Bedroom light on.' : 'Bedroom light off.');
            return { ...p, lights: { ...p.lights, homeBedroom: nextOn } };
          });
          break;
        case 'tv':
          audioRef.current?.playSfx('switch');
          setGame((p) => ({
            ...p,
            needs: {
              ...p.needs,
              energy: Math.min(100, p.needs.energy + 8),
              tiredness: Math.max(0, p.needs.tiredness - 10),
            },
          }));
          showToast(
            ar ? 'اتفرجت شوية على التلفزيون والمسلسل شغّال.. مزاج عالي!' : 'Watched a bit of Egyptian TV and relaxed!'
          );
          break;
        case 'light_workshop':
          audioRef.current?.playSfx('switch');
          setGame((p) => ({ ...p, lights: { ...p.lights, workshop: !p.lights.workshop } }));
          break;
        case 'bed':
          audioRef.current?.playSfx('success');
          setGame((p) => {
            const newHour = (p.time.hour + 6) % 24;
            const addDay = p.time.hour + 6 >= 24 ? 1 : 0;
            return {
              ...p,
              time: { ...p.time, hour: newHour, day: p.time.day + addDay },
              needs: { ...p.needs, energy: 100, tiredness: 0, health: Math.min(100, p.needs.health + 15) },
            };
          });
          showToast(t(gameRef.current.settings.language, 'sleepMsg'), true);
          break;
        case 'sofa':
          audioRef.current?.playSfx('click');
          setGame((p) => ({
            ...p,
            needs: { ...p.needs, energy: Math.min(100, p.needs.energy + 25), tiredness: Math.max(0, p.needs.tiredness - 30) },
          }));
          showToast(t(gameRef.current.settings.language, 'restMsg'));
          break;
        case 'bathroom':
          audioRef.current?.playSfx('drink');
          setGame((p) => ({
            ...p,
            needs: { ...p.needs, health: Math.min(100, p.needs.health + 10), thirst: Math.min(100, p.needs.thirst + 15) },
          }));
          showToast(t(gameRef.current.settings.language, 'washMsg'));
          break;
        case 'npc_talk':
          if (prompt.npcId && ALL_NPC_BY_ID[prompt.npcId]) {
            audioRef.current?.playSfx('click');
            setActiveNpcId(prompt.npcId);
            setActiveModal('npc_dialog');
          }
          break;
        case 'city_shop':
          if (prompt.businessId && BUSINESS_BY_ID[prompt.businessId]) {
            const biz = BUSINESS_BY_ID[prompt.businessId];
            audioRef.current?.playSfx('click');
            const alreadyInside = engineRef.current?.isInsideInterior() && gameRef.current.activeInteriorBusinessId === biz.id;
            if (!alreadyInside) {
              const staffNpc = Object.values(ALL_NPC_BY_ID).find((n) => n.linkedBusinessId === biz.id);
              engineRef.current?.enterBuildingInterior(biz, staffNpc?.id);
              setGame((p) => ({ ...p, activeInteriorBusinessId: biz.id }));
              showToast(ar ? `دخلت ${biz.nameAr}!` : `Entered ${biz.nameEn}!`, true);
            } else {
              setActiveShopId(biz.id);
              setActiveModal('shop_directory');
            }
          }
          break;
        case 'exit_interior':
          engineRef.current?.exitBuildingInterior();
          setGame((p) => ({ ...p, activeInteriorBusinessId: null }));
          showToast(ar ? 'خرجت إلى الشارع.' : 'Exited to the street.');
          break;
        case 'atm_use':
          audioRef.current?.playSfx('click');
          setActiveAtmId(prompt.atmId ?? ATM_LOCATIONS[0].id);
          setActiveModal('atm_modal');
          break;
        case 'bank_counter':
          audioRef.current?.playSfx('click');
          setBankInitialTab('overview');
          setActiveModal('bank_app');
          break;
        case 'police_desk': {
          const stationNpc = Object.values(ALL_NPC_BY_ID).find(
            (n) => prompt.businessId && n.linkedBusinessId === prompt.businessId
          );
          if (stationNpc) {
            audioRef.current?.playSfx('click');
            setActiveNpcId(stationNpc.id);
            setActiveModal('npc_dialog');
          } else {
            showToast(ar ? 'أهلاً بك في قسم الشرطة — المدينة آمنة!' : 'Welcome to the Police Station — city is safe!');
          }
          break;
        }
        case 'hospital_care': {
          const fee = 50;
          const curr = gameRef.current;
          if (!isMoneyUnlimited(curr) && curr.money < fee) {
            audioRef.current?.playSfx('error');
            showToast(ar ? `الكشف الطبي محتاج ${fee} ج.م.` : `Medical checkup costs ${fee} EGP.`);
            break;
          }
          audioRef.current?.playSfx('success');
          setGame((p) => ({
            ...p,
            money: isMoneyUnlimited(p) ? p.money : p.money - fee,
            needs: { ...p.needs, health: Math.min(100, p.needs.health + 45), energy: Math.min(100, p.needs.energy + 20) },
            transactions: appendTx(p, 'shop_buy', -fee, 'كشف ورعاية طبية', 'Hospital Medical Checkup'),
          }));
          showToast(ar ? 'تم الفحص الطبي وصحتك اتحسنت (+45%)!' : 'Medical care complete! Health +45%.', true);
          break;
        }
        case 'gym_workout': {
          const gymBiz =
            (prompt.businessId && BUSINESS_BY_ID[prompt.businessId]) ||
            BUSINESS_CATALOG.find((b) => b.interiorType === 'gym' || b.buildingKind === 'gym') ||
            BUSINESS_CATALOG[0];
          audioRef.current?.playSfx('click');
          setActiveGymBizId(gymBiz.id);
          setActiveGymEqId(prompt.equipmentId ?? null);
          setActiveModal('gym_modal');
          break;
        }
        case 'property_visit':
          if (prompt.propertyId) {
            const pDef = PROPERTY_BY_ID[prompt.propertyId];
            audioRef.current?.playSfx('click');
            if (pDef && gameRef.current.ownedProperties?.includes(pDef.id)) {
              setActiveModal('sellany');
            } else {
              setActiveModal('buyany');
            }
          }
          break;
        default:
          showToast(ar ? prompt.labelAr : prompt.labelEn);
      }
    },
    [showToast]
  );

  // Mount isolated Three.js engine once
  useEffect(() => {
    if (!mountRef.current || !audioRef.current) return;
    const engine = new MefakEngine(
      mountRef.current,
      {
        screen: 'title',
        workbenchActive: false,
        cameraView: gameRef.current.settings.cameraView,
        settings: gameRef.current.settings,
        lights: gameRef.current.lights,
        doors: gameRef.current.doors,
        placedFurniture: gameRef.current.placedFurniture,
        radioRepair: gameRef.current.radioRepair,
        hour: gameRef.current.time.hour,
        minute: gameRef.current.time.minute,
        weather: gameRef.current.weather,
        appearance: gameRef.current.appearance,
        ownedVehicles: gameRef.current.ownedVehicles,
        activeVehicleId: gameRef.current.activeVehicleId,
        waypoint: gameRef.current.waypoint,
        activeTool: activeToolRef.current,
        multimeterMode: 'dcv',
      },
      gameRef.current.playerPos,
      audioRef.current,
      {
        onInteractPromptChange: (p) => setInteractPrompt(p),
        onZoneChange: (z) => setGame((prev) => (prev.zone === z ? prev : { ...prev, zone: z })),
        onPlayerPosChange: (pos) => setGame((prev) => ({ ...prev, playerPos: pos })),
        onRepairPartClick: handleRepairPartClick,
        onRepairPartHover: (part) => setHoveredPart(part),
        onInteractTrigger: handleInteractTrigger,
        onMultimeterTelemetry: (tel) => {
          setMultimeterTelemetry(tel);
          setMultimeterReading(`${tel.reading} ${tel.unit}`);
        },
        onMultimeterFaultDiagnosed: () => {
          const ar = gameRef.current.settings.language === 'ar-eg';
          setGame((prev) => ({
            ...prev,
            radioRepair: { ...prev.radioRepair, inspectedFault: true, testedWithMultimeter: true },
          }));
          setBenchFeedback(
            ar
              ? 'لقينا العطل بالقياس الفعلي! المكثف 1000µF عامل قفلة — غيّره بالكاوية.'
              : 'Fault confirmed by live probe contact! The 1000µF capacitor is shorted — replace it.'
          );
        },
        onHandToolTelemetry: (tel) => setHandToolTel(tel),
        onWorkbenchToolGrabbed: (tool) => {
          audioRef.current?.playSfx('click');
          setActiveTool(tool);
        },
        onManualToolActionComplete: (partId, tool) => {
          const prevTool = activeToolRef.current;
          manualBypassRef.current = true;
          activeToolRef.current = tool;
          try {
            handleRepairPartClick(partId);
          } finally {
            manualBypassRef.current = false;
            activeToolRef.current = prevTool;
          }
        },
        onDriveSpeedChange: (spd) => setDriveSpeedKmh(spd),
        onDriveTelemetry: (tel) => setDriveTelemetry(tel),
        onVehicleFuelUpdate: (vehId, fuel) => {
          setGame((prev) => ({
            ...prev,
            ownedVehicles: prev.ownedVehicles.map((v) =>
              v.id === vehId ? { ...v, fuel } : v
            ),
          }));
        },
        onExitVehicleComplete: (vehId, x, z) => {
          setDriveTelemetry(null);
          setDriveSpeedKmh(0);
          setGame((prev) => {
            const nextState: GameState = {
              ...prev,
              activeVehicleId: prev.activeVehicleId === vehId ? null : prev.activeVehicleId,
              playerPos: { ...prev.playerPos, x, y: 0.16, z },
            };
            saveToDisk(nextState, true);
            return nextState;
          });
        },
        onVehicleDamage: (vehId, bodyLoss, engineLoss, tireLoss) => {
          setGame((prev) => ({
            ...prev,
            ownedVehicles: prev.ownedVehicles.map((v) =>
              v.id === vehId
                ? {
                    ...v,
                    bodyCond: Math.max(0, v.bodyCond - bodyLoss),
                    engineCond: Math.max(0, v.engineCond - engineLoss),
                    tireCond: Math.max(0, v.tireCond - tireLoss),
                  }
                : v
            ),
          }));
        },
        onVehiclePosUpdate: (vehId, x, z, yaw) => {
          setGame((prev) => ({
            ...prev,
            ownedVehicles: prev.ownedVehicles.map((v) =>
              v.id === vehId ? { ...v, parkedPos: { x, z, yaw } } : v
            ),
          }));
        },
        onTaxiStatusChange: (status) => {
          setTaxiRide((prev) => ({ ...prev, status }));
          const ar = gameRef.current.settings.language === 'ar-eg';
          if (status === 'waiting') {
            audioRef.current?.playSfx('coin');
            showToast(ar ? 'التاكسي وصل ومستنيك قدامك!' : 'Your taxi has arrived and is waiting!', true);
          }
        },
        onTaxiArrivedDest: (fareEgp) => {
          setTaxiRide(IDLE_TAXI);
          const curr = gameRef.current;
          const ar = curr.settings.language === 'ar-eg';
          setGame((prev) => {
            const nextMoney = isMoneyUnlimited(prev) ? prev.money : Math.max(0, prev.money - fareEgp);
            const nextState: GameState = {
              ...prev,
              money: nextMoney,
              waypoint: null,
              transactions: appendTx(prev, 'taxi', -fareEgp, 'أجرة تاكسي (5 ج.م/كم)', 'Taxi Fare (5 EGP/km)'),
            };
            saveToDisk(nextState, true);
            return nextState;
          });
          audioRef.current?.playSfx('coin');
          showToast(
            ar ? `وصلنا بالسلامة! الأجرة ${fareEgp} ج.م.` : `Arrived safely! Fare: ${fareEgp} EGP.`,
            true
          );
          pushNotification('رحلة تاكسي', 'Taxi Ride', `دفعت ${fareEgp} ج.م أجرة المشوار.`, `Paid ${fareEgp} EGP taxi fare.`, 'money');
        },
      }
    );
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleRepairPartClick, handleInteractTrigger, showToast, pushNotification, saveToDisk]);

  // Active first-repair-mission guided step (strictly disabled once first mission is completed!)
  const isFirstRepairTutorial = !game.firstRepairTutorialCompleted;
  const firstRepairStep = useMemo(() => {
    if (!isFirstRepairTutorial || activeModal !== 'workbench') return null;
    return getFirstRepairTutorialStep(game.radioRepair, activeTool, hasInspectedRadioBack);
  }, [isFirstRepairTutorial, activeModal, game.radioRepair, activeTool, hasInspectedRadioBack]);

  // Automatically speak Egyptian Arabic voice instructions ONLY during the first repair mission
  useEffect(() => {
    if (activeModal !== 'workbench' || !isFirstRepairTutorial || !firstRepairStep) {
      lastSpokenTutKeyRef.current = '';
      return;
    }
    const voiceKey = `${firstRepairStep.id}__${firstRepairStep.requiredTool ?? ''}__${activeTool}`;
    const stepBase = `${firstRepairStep.id}__${firstRepairStep.requiredTool === activeTool ? 'ready' : 'pick'}`;
    if (lastSpokenTutKeyRef.current !== stepBase) {
      lastSpokenTutKeyRef.current = stepBase;
      audioRef.current?.speakLine(
        lang === 'ar-eg' ? firstRepairStep.voiceAr : firstRepairStep.voiceEn,
        lang
      );
    }
    void voiceKey;
  }, [activeModal, isFirstRepairTutorial, firstRepairStep, activeTool, lang]);

  // Push lightweight state sync to engine whenever relevant state changes
  useEffect(() => {
    engineRef.current?.syncState({
      screen,
      workbenchActive: activeModal === 'workbench',
      cameraView: game.settings.cameraView,
      settings: game.settings,
      lights: game.lights,
      doors: game.doors,
      placedFurniture: game.placedFurniture,
      radioRepair: game.radioRepair,
      hour: game.time.hour,
      minute: game.time.minute,
      weather: game.weather,
      appearance: game.appearance,
      ownedVehicles: game.ownedVehicles,
      activeVehicleId: game.activeVehicleId,
      waypoint: game.waypoint,
      tutorialHighlightParts: firstRepairStep?.targetParts ?? [],
      activeTool,
      multimeterMode,
    });
  }, [
    screen,
    activeModal,
    game.settings,
    game.lights,
    game.doors,
    game.placedFurniture,
    game.radioRepair,
    game.time.hour,
    game.time.minute,
    game.weather,
    game.appearance,
    game.ownedVehicles,
    game.activeVehicleId,
    game.waypoint,
    firstRepairStep,
    activeTool,
    multimeterMode,
  ]);

  // Keep the physical spare 1000uF capacitor in the magnetic parts tray synced with inventory & repair state
  useEffect(() => {
    const hasCap =
      isMoneyUnlimited(game) ||
      (game.inventory.find((x) => x.id === 'part_capacitor')?.quantity ?? 0) > 0;
    engineRef.current?.setSpareCapAvailable(hasCap && !game.radioRepair.capacitorReplaced);
  }, [game.mode, game.inventory, game.radioRepair.capacitorReplaced]);

  // Global keyboard shortcuts (C = switch camera, Esc = pause/close)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen !== 'playing') return;
      if (e.code === 'KeyC' && activeModal === 'none') {
        setGame((p) => ({
          ...p,
          settings: { ...p.settings, cameraView: p.settings.cameraView === 'first' ? 'third' : 'first' },
        }));
      } else if (e.code === 'Escape') {
        setActiveModal((m) => (m === 'none' ? 'pause' : 'none'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, activeModal]);

  // In-game simulation clock, weather shifts, player needs & REAL food expiration decay!
  useEffect(() => {
    if (screen !== 'playing' || activeModal === 'pause') return;
    const id = window.setInterval(() => {
      const deltaGameHours = 1.5 / 60;
      setGame((prev) => {
        let minute = prev.time.minute + 1.5;
        let hour = prev.time.hour;
        let day = prev.time.day;
        const totalHours = (prev.time.totalHours ?? day * 24 + hour + minute / 60) + deltaGameHours;
        let weather: WeatherType = prev.weather;
        let temperature = prev.temperature;

        if (minute >= 60) {
          minute -= 60;
          hour += 1;
          if (hour >= 24) {
            hour = 0;
            day += 1;
          }
          if (hour % 4 === 0 && Math.random() < 0.45) {
            const list: WeatherType[] = ['sunny', 'cloudy', 'rainy', 'dusty'];
            weather = list[Math.floor(Math.random() * list.length)];
          }
          temperature = weather === 'rainy' ? 19 : weather === 'cloudy' ? 23 : hour < 7 || hour > 20 ? 20 : 28;
        }

        const hunger = Math.max(0, prev.needs.hunger - 0.14);
        const thirst = Math.max(0, prev.needs.thirst - 0.18);
        const energy = Math.max(0, prev.needs.energy - 0.1);
        const tiredness = Math.min(100, prev.needs.tiredness + 0.08);
        const health = hunger < 10 || thirst < 10 ? Math.max(0, prev.needs.health - 0.25) : prev.needs.health;

        const decayList = (items: InventoryItem[], chilled: boolean) =>
          items.map((it) => {
            const def = ALL_ITEMS_BY_ID[it.id];
            if (!def?.perishable || it.spoiled) return it;
            const shelf = it.expiresInHours ?? def.shelfLifeHours ?? 24;
            const ratePerHr = 100 / Math.max(1, shelf);
            const effRate = chilled ? ratePerHr / 3.5 : ratePerHr;
            const nextFresh = Math.max(0, (it.freshness ?? 100) - effRate * deltaGameHours);
            return {
              ...it,
              freshness: nextFresh,
              spoiled: nextFresh <= 0,
            };
          });

        let nextMoney = prev.money;
        let nextOwnedBiz = prev.ownedBusinesses ?? {};
        let nextTx = prev.transactions ?? [];

        // Hourly passive business simulation for open owned commercial shops!
        if (Math.floor(hour) !== Math.floor(prev.time.hour)) {
          const bizIds = Object.keys(nextOwnedBiz);
          if (bizIds.length > 0) {
            const updatedBiz: Record<string, OwnedBusinessState> = { ...nextOwnedBiz };
            let totalNetHour = 0;
            for (const bid of bizIds) {
              const bDef = BUSINESS_BY_ID[bid];
              const bState = updatedBiz[bid];
              if (!bDef || !bState || !bState.isOpen) continue;
              const openByHours = isBusinessOpen(bDef, hour);
              if (!openByHours) continue;
              const wagePerHour = bState.employees.reduce((sum, e) => sum + e.dailySalaryEgp / 12, 0);
              const staffFactor = 0.65 + bState.employees.length * 0.4;
              const levelFactor = 1 + (bState.level - 1) * 0.45;
              const priceFactor = bState.priceMultiplier <= 1.15 ? 1.05 : Math.max(0.45, 1.6 - bState.priceMultiplier * 0.5);
              const baseRev = Math.max(120, (bDef.shiftPayEgp ?? 80) * 4);
              const rev = Math.round((baseRev / 10) * staffFactor * levelFactor * priceFactor);
              const exp = Math.round(wagePerHour);
              const net = rev - exp;
              totalNetHour += net;
              updatedBiz[bid] = {
                ...bState,
                totalRevenue: bState.totalRevenue + rev,
                totalExpenses: bState.totalExpenses + exp,
                dailyRevenue: bState.dailyRevenue + rev,
                dailyExpenses: bState.dailyExpenses + exp,
                lastReportDay: day,
              };
            }
            nextOwnedBiz = updatedBiz;
            if (totalNetHour !== 0) {
              nextMoney = isMoneyUnlimited(prev) ? prev.money : Math.max(0, prev.money + totalNetHour);
              nextTx = appendTx(
                { ...prev, transactions: nextTx },
                totalNetHour >= 0 ? 'business_rev' : 'business_exp',
                totalNetHour,
                totalNetHour >= 0 ? 'أرباح محلاتك (الساعة)' : 'رواتب موظفين ومصاريف',
                totalNetHour >= 0 ? 'Hourly Shop Revenue' : 'Staff Wages & Expenses'
              );
            }
          }
        }

        return {
          ...prev,
          money: nextMoney,
          ownedBusinesses: nextOwnedBiz,
          transactions: nextTx,
          time: { ...prev.time, day, hour, minute, totalHours },
          weather,
          temperature,
          needs: { hunger, thirst, energy, tiredness, health },
          inventory: decayList(prev.inventory, false),
          fridgeStorage: decayList(prev.fridgeStorage, true),
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, activeModal]);

  // Gym membership pre-expiry reminder & automatic expiration notifications
  useEffect(() => {
    if (screen !== 'playing') return;
    const mem = game.gymMembership;
    if (!mem || !mem.active) return;
    const nowH = getTotalGameHours(game.time);
    if (nowH >= mem.expiresTotalHours && !mem.expiredNotified) {
      pushNotification(
        'انتهى اشتراك الجيم!',
        'Gym Membership Expired',
        `انتهى اشتراكك في ${mem.gymNameAr}. جدد من الاستقبال لمواصلة التمرين.`,
        `Your pass at ${mem.gymNameEn} expired. Renew at reception to continue.`,
        'warning'
      );
      showToast(lang === 'ar-eg' ? `انتهى اشتراكك في ${mem.gymNameAr}!` : `Gym membership expired at ${mem.gymNameEn}!`, true);
      setGame((prev) => {
        if (!prev.gymMembership) return prev;
        const nextState: GameState = {
          ...prev,
          gymMembership: { ...prev.gymMembership, active: false, expiredNotified: true },
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      return;
    }
    const remStage = getGymReminderStage(mem, nowH);
    const sent = game.gymReminderSentIds ?? [];
    if (remStage && !sent.includes(remStage.key)) {
      pushNotification('تذكير الجيم', 'Gym Reminder', remStage.ar, remStage.en, 'warning');
      showToast(lang === 'ar-eg' ? remStage.ar : remStage.en);
      setGame((prev) => {
        const nextState: GameState = {
          ...prev,
          gymReminderSentIds: [...(prev.gymReminderSentIds ?? []), remStage.key].slice(-40),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
    }
  }, [screen, game.time, game.gymMembership, game.gymReminderSentIds, lang, pushNotification, saveToDisk, showToast]);

  // Food expiration & spoilage warning notification (throttled)
  useEffect(() => {
    if (screen !== 'playing') return;
    const now = Date.now();
    if (now - (game.lastExpiryWarningAt ?? 0) < 45000) return;
    const spoiledAny = [...game.inventory, ...game.fridgeStorage].find((it) => ALL_ITEMS_BY_ID[it.id]?.perishable && it.spoiled);
    const soonAny = [...game.inventory, ...game.fridgeStorage].find(
      (it) => ALL_ITEMS_BY_ID[it.id]?.perishable && !it.spoiled && (it.freshness ?? 100) < 28
    );
    if (spoiledAny) {
      const def = ALL_ITEMS_BY_ID[spoiledAny.id];
      const msg = lang === 'ar-eg' ? `انتبه! ${def?.nameAr ?? 'أكل'} باظ.. ارميه عشان صحتك!` : `Warning: ${def?.nameEn ?? 'Food'} spoiled! Discard it.`;
      showToast(msg, true);
      pushNotification('أكل باظ', 'Food Spoiled', msg, msg, 'needs');
      setGame((p) => ({ ...p, lastExpiryWarningAt: now }));
    } else if (soonAny) {
      const def = ALL_ITEMS_BY_ID[soonAny.id];
      const msg = lang === 'ar-eg' ? `خلّي بالك: ${def?.nameAr ?? 'أكل'} قريب يبوظ، حطه في التلاجة!` : `${def?.nameEn ?? 'Food'} is expiring soon — put it in the fridge!`;
      showToast(msg);
      pushNotification('صلاحية قريبة', 'Expiring Soon', msg, msg, 'needs');
      setGame((p) => ({ ...p, lastExpiryWarningAt: now }));
    }
  }, [screen, game.inventory, game.fridgeStorage, game.lastExpiryWarningAt, lang, showToast, pushNotification]);

  // Sensible needs notifications (never spams!)
  useEffect(() => {
    if (screen !== 'playing') return;
    const now = Date.now();
    if (now - game.lastNeedsWarningAt < 35000) return;
    if (game.needs.hunger < 25) {
      showToast(lang === 'ar-eg' ? 'جعان أوي يا معلم.. روح المطبخ أو اطلب أكل!' : "You're very hungry! Cook something or buy food.", true);
      pushNotification('تنبيه جوع', 'Hungry', 'معدتك بتصرخ.. افتح التلاجة واطبخ أكلة!', 'Open your fridge and cook a meal!', 'needs');
      setGame((p) => ({ ...p, lastNeedsWarningAt: now }));
    } else if (game.needs.thirst < 25) {
      showToast(lang === 'ar-eg' ? 'عطشان أوي.. هات كوباية شاي أو مية من القهوة!' : "You're thirsty! Grab water or tea from the coffee shop.", true);
      pushNotification('تنبيه عطش', 'Thirsty', 'اشرب مية أو شاي من قهوة المعلم.', 'Have water or tea from the coffee shop.', 'needs');
      setGame((p) => ({ ...p, lastNeedsWarningAt: now }));
    } else if (game.needs.energy < 20) {
      showToast(lang === 'ar-eg' ? 'تعبان ومحتاج تنام.. ارجع السرير في البيت.' : 'Low energy! Rest on the sofa or sleep in bed.', true);
      pushNotification('محتاج نوم', 'Low Energy', 'طاقتك قليلة.. ريّح شوية.', 'Your energy is low. Get some sleep.', 'needs');
      setGame((p) => ({ ...p, lastNeedsWarningAt: now }));
    }
  }, [screen, game.needs, game.lastNeedsWarningAt, lang, showToast, pushNotification]);

  // Auto-save every 15 seconds while playing
  useEffect(() => {
    if (screen !== 'playing') return;
    const id = window.setInterval(() => saveToDisk(gameRef.current, true), 15000);
    return () => window.clearInterval(id);
  }, [screen, saveToDisk]);

  // Quick travel helper
  const handleQuickTravel = useCallback((zone: PlayerZone) => {
    audioRef.current?.playSfx('click');
    if (zone === 'home') engineRef.current?.teleportPlayer(-10.2, -4.0, Math.PI * 0.5);
    else if (zone === 'workshop') engineRef.current?.teleportPlayer(10.6, -5.0, -Math.PI * 0.5);
    else if (zone === 'ahwa') engineRef.current?.teleportPlayer(3.8, 5.5, -Math.PI * 0.5);
    else if (zone === 'garage') engineRef.current?.teleportPlayer(-12.5, -24.5, 0);
    else if (zone === 'dealership') engineRef.current?.teleportPlayer(14.5, -24.5, 0);
    else if (zone === 'clothing') engineRef.current?.teleportPlayer(-12.5, 24.5, Math.PI);
    else if (zone === 'barber') engineRef.current?.teleportPlayer(-24.0, 24.5, Math.PI);
    else if (zone === 'restaurant') engineRef.current?.teleportPlayer(12.5, 24.5, Math.PI);
    else if (zone === 'parking') engineRef.current?.teleportPlayer(24.0, 24.0, Math.PI);
    else engineRef.current?.teleportPlayer(0.4, 3.5, -Math.PI * 0.42);
    setActiveModal('none');
  }, []);

  // Purchase handler (shared across Coffee Shop, Restaurant, and "اطلب ده" Store)
  const handlePurchase = useCallback(
    (item: StoreItemDef, qty = 1) => {
      const total = item.priceEgp * qty;
      const curr = gameRef.current;
      if (!isMoneyUnlimited(curr) && curr.money < total) {
        audioRef.current?.playSfx('error');
        showToast(t(curr.settings.language, 'notEnoughMoney'));
        return;
      }
      audioRef.current?.playSfx('coin');
      setGame((prev) => {
        const nextMoney = isMoneyUnlimited(prev) ? prev.money : prev.money - total;
        const nowH = prev.time.totalHours ?? prev.time.day * 24 + prev.time.hour;
        const existing = prev.inventory.find((i) => i.id === item.id && !i.spoiled);
        let nextInv: InventoryItem[];
        if (existing) {
          nextInv = prev.inventory.map((i) =>
            i === existing
              ? {
                  ...i,
                  quantity: i.quantity + qty,
                  durability: i.category === 'tools' ? 100 : i.durability,
                  freshness: item.perishable ? 100 : i.freshness,
                  purchasedAtHour: item.perishable ? nowH : i.purchasedAtHour,
                }
              : i
          );
        } else {
          nextInv = [
            ...prev.inventory,
            attachPerishableMeta(
              {
                id: item.id,
                category: item.invCategory,
                quantity: qty,
                durability: item.invCategory === 'tools' ? 100 : undefined,
                maxDurability: item.invCategory === 'tools' ? 100 : undefined,
              },
              nowH
            ),
          ];
        }

        const nextFurn =
          item.invCategory === 'furniture' && item.furnitureSlot && item.furnitureZone
            ? [
                ...prev.placedFurniture.filter((f) => f.itemId !== item.id),
                { itemId: item.id, zone: item.furnitureZone, slotId: item.furnitureSlot, placed: true },
              ]
            : prev.placedFurniture;

        const nextState: GameState = {
          ...prev,
          money: nextMoney,
          inventory: nextInv,
          placedFurniture: nextFurn,
          transactions: appendTx(prev, 'shop_buy', -total, `شراء: ${item.nameAr}`, `Bought: ${item.nameEn}`),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(t(curr.settings.language, 'purchased'));
      pushNotification(
        'عملية شراء',
        'Purchase',
        `اشتريت ${item.nameAr} بـ ${total} ج.م.`,
        `Bought ${item.nameEn} for ${total} EGP.`,
        'money'
      );
    },
    [showToast, pushNotification, saveToDisk]
  );

  // Consume food/drink/medkit (blocks spoiled food!)
  const handleConsumeItem = useCallback(
    (itemId: string) => {
      const def = ALL_ITEMS_BY_ID[itemId];
      if (!def) return;
      const entry = gameRef.current.inventory.find((i) => i.id === itemId);
      if (entry?.spoiled) {
        audioRef.current?.playSfx('error');
        showToast(lang === 'ar-eg' ? 'الأكل ده باظ ومينفعش يتاكل! ارميه.' : 'This food is spoiled and unsafe! Discard it.');
        return;
      }
      audioRef.current?.playSfx(def.invCategory === 'drinks' ? 'drink' : 'eat');
      setGame((prev) => ({
        ...prev,
        needs: {
          hunger: Math.min(100, prev.needs.hunger + (def.hungerRestore ?? 0)),
          thirst: Math.min(100, prev.needs.thirst + (def.thirstRestore ?? 0)),
          energy: Math.min(100, prev.needs.energy + (def.energyRestore ?? 0)),
          tiredness: Math.max(0, prev.needs.tiredness - (def.energyRestore ?? 0) * 0.6),
          health: Math.min(100, prev.needs.health + (def.healthRestore ?? 0)),
        },
        inventory: prev.inventory
          .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0),
      }));
      showToast(t(gameRef.current.settings.language, 'consumed'));
    },
    [lang, showToast]
  );

  // Fridge storage handlers
  const handleMoveToFridge = useCallback((itemId: string, qty: number) => {
    audioRef.current?.playSfx('fridge');
    setGame((prev) => {
      const src = prev.inventory.find((i) => i.id === itemId);
      if (!src) return prev;
      const moveQty = Math.min(src.quantity, qty);
      const nextInv = prev.inventory
        .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - moveQty } : i))
        .filter((i) => i.quantity > 0);
      const existing = prev.fridgeStorage.find((i) => i.id === itemId);
      const nextFridge = existing
        ? prev.fridgeStorage.map((i) =>
            i.id === itemId ? { ...i, quantity: i.quantity + moveQty, freshness: Math.min(i.freshness ?? 100, src.freshness ?? 100) } : i
          )
        : [...prev.fridgeStorage, { ...src, quantity: moveQty }];
      return { ...prev, inventory: nextInv, fridgeStorage: nextFridge };
    });
  }, []);

  const handleMoveToInventory = useCallback((itemId: string, qty: number) => {
    audioRef.current?.playSfx('click');
    setGame((prev) => {
      const src = prev.fridgeStorage.find((i) => i.id === itemId);
      if (!src) return prev;
      const moveQty = Math.min(src.quantity, qty);
      const nextFridge = prev.fridgeStorage
        .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - moveQty } : i))
        .filter((i) => i.quantity > 0);
      const existing = prev.inventory.find((i) => i.id === itemId);
      const nextInv = existing
        ? prev.inventory.map((i) =>
            i.id === itemId ? { ...i, quantity: i.quantity + moveQty } : i
          )
        : [...prev.inventory, { ...src, quantity: moveQty }];
      return { ...prev, inventory: nextInv, fridgeStorage: nextFridge };
    });
  }, []);

  const handleDiscardSpoiled = useCallback(
    (location: 'fridge' | 'inventory', itemId: string) => {
      audioRef.current?.playSfx('cover');
      setGame((prev) =>
        location === 'fridge'
          ? { ...prev, fridgeStorage: prev.fridgeStorage.filter((i) => i.id !== itemId) }
          : { ...prev, inventory: prev.inventory.filter((i) => i.id !== itemId) }
      );
      showToast(lang === 'ar-eg' ? 'رميت الأكل البايظ.' : 'Discarded spoiled item.');
    },
    [lang, showToast]
  );

  // Cook Egyptian recipe (blocks spoiled ingredients & consumes real fresh items!)
  const handleCookAndEat = useCallback(
    (recipe: RecipeDef) => {
      const curr = gameRef.current;
      const missingOrBad = recipe.ingredients.some((req) => {
        const it = curr.inventory.find((i) => i.id === req.itemId);
        return !it || it.spoiled || it.quantity < req.qty;
      });
      if (missingOrBad) {
        audioRef.current?.playSfx('error');
        showToast(lang === 'ar-eg' ? 'في مكون ناقص أو باظ! جيب طازة الأول.' : 'Missing or spoiled ingredient! Use fresh food.');
        return;
      }
      audioRef.current?.playSfx('sizzle');
      setGame((prev) => {
        const nextInv = prev.inventory
          .map((it) => {
            const need = recipe.ingredients.find((r) => r.itemId === it.id);
            return need ? { ...it, quantity: Math.max(0, it.quantity - need.qty) } : it;
          })
          .filter((it) => it.quantity > 0);
        return {
          ...prev,
          inventory: nextInv,
          needs: {
            ...prev.needs,
            hunger: Math.min(100, prev.needs.hunger + recipe.hungerRestore),
            energy: Math.min(100, prev.needs.energy + recipe.energyRestore),
            health: Math.min(100, prev.needs.health + 8),
          },
        };
      });
      showToast(lang === 'ar-eg' ? `بالهنا والشفا! أكلت ${recipe.nameAr}` : `Delicious! Enjoyed ${recipe.nameEn}`, true);
    },
    [lang, showToast]
  );

  // Repair tool durability
  const handleRepairTool = useCallback(
    (itemId: string) => {
      const fee = 30;
      const curr = gameRef.current;
      if (!isMoneyUnlimited(curr) && curr.money < fee) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('success');
      setGame((prev) => ({
        ...prev,
        money: isMoneyUnlimited(prev) ? prev.money : prev.money - fee,
        inventory: prev.inventory.map((i) => (i.id === itemId ? { ...i, durability: 100 } : i)),
      }));
      showToast(t(curr.settings.language, 'repairedTool'));
    },
    [showToast]
  );

  // --- Vehicles & Garage Handlers ---
  const findFreeParkingSpot = useCallback((existing: GameState['ownedVehicles']) => {
    for (const spot of PARKING_SPOTS) {
      const taken = existing.some(
        (v) => !v.inGarage && Math.hypot(v.parkedPos.x - spot.x, v.parkedPos.z - spot.z) < 3.0
      );
      if (!taken) return spot;
    }
    return PARKING_SPOTS[0];
  }, []);

  const handleBuyVehicle = useCallback(
    (catalogId: string) => {
      const cat = VEHICLE_BY_ID[catalogId];
      if (!cat) return;
      const curr = gameRef.current;
      if (!isMoneyUnlimited(curr) && curr.money < cat.priceEgp) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      const spot = findFreeParkingSpot(curr.ownedVehicles);
      const created = createOwnedVehicle(catalogId, spot);
      audioRef.current?.playSfx('coin');
      audioRef.current?.playSfx('success');
      setGame((prev) => {
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money - cat.priceEgp,
          ownedVehicles: [...prev.ownedVehicles, created],
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(
        lang === 'ar-eg'
          ? `مبروك! اشتريت ${cat.brandAr} ${cat.modelAr} وواقفة في الباركنج.`
          : `Bought ${cat.brandEn} ${cat.modelEn}! Parked in the city lot.`,
        true
      );
      pushNotification('مركبة جديدة', 'New Vehicle', `تم شراء ${cat.brandAr} ${cat.modelAr}.`, `Purchased ${cat.brandEn} ${cat.modelEn}.`, 'money');
    },
    [findFreeParkingSpot, lang, pushNotification, saveToDisk, showToast]
  );

  const handleRetrieveVehicle = useCallback(
    (vehId: string) => {
      const curr = gameRef.current;
      const spot = findFreeParkingSpot(curr.ownedVehicles);
      audioRef.current?.playSfx('click');
      setGame((prev) => ({
        ...prev,
        ownedVehicles: prev.ownedVehicles.map((v) =>
          v.id === vehId ? { ...v, inGarage: false, parkedPos: { ...spot } } : v
        ),
        waypoint: { id: `veh_${vehId}`, x: spot.x, z: spot.z, labelAr: 'مركبتك', labelEn: 'Your Vehicle' },
      }));
      showToast(lang === 'ar-eg' ? 'خرجت مركبتك للباركنج واتحطلك علامة عليها!' : 'Vehicle retrieved to the parking lot with a waypoint!');
      setActiveModal('none');
    },
    [findFreeParkingSpot, lang, showToast]
  );

  const handleStoreInGarage = useCallback(
    (vehId: string) => {
      audioRef.current?.playSfx('door');
      setGame((prev) => ({
        ...prev,
        activeVehicleId: prev.activeVehicleId === vehId ? null : prev.activeVehicleId,
        ownedVehicles: prev.ownedVehicles.map((v) => (v.id === vehId ? { ...v, inGarage: true } : v)),
      }));
      showToast(lang === 'ar-eg' ? 'دخلت المركبة الجراج.' : 'Stored vehicle in garage.');
    },
    [lang, showToast]
  );

  const handleSellVehicle = useCallback(
    (vehId: string) => {
      const curr = gameRef.current;
      const veh = curr.ownedVehicles.find((v) => v.id === vehId);
      if (!veh) return;
      const val = calculateResaleValue(veh);
      audioRef.current?.playSfx('coin');
      setGame((prev) => {
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money + val,
          activeVehicleId: prev.activeVehicleId === vehId ? null : prev.activeVehicleId,
          ownedVehicles: prev.ownedVehicles.filter((v) => v.id !== vehId),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? `بعت المركبة بـ ${val.toLocaleString()} ج.م!` : `Sold vehicle for ${val.toLocaleString()} EGP!`, true);
    },
    [lang, saveToDisk, showToast]
  );

  const handleRepairVehicle = useCallback(
    (vehId: string, kind: 'engine' | 'tire' | 'body' | 'all', cost: number) => {
      const curr = gameRef.current;
      if (!isMoneyUnlimited(curr) && curr.money < cost) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('success');
      setGame((prev) => ({
        ...prev,
        money: isMoneyUnlimited(prev) ? prev.money : prev.money - cost,
        ownedVehicles: prev.ownedVehicles.map((v) =>
          v.id === vehId
            ? {
                ...v,
                engineCond: kind === 'engine' || kind === 'all' ? 100 : v.engineCond,
                tireCond: kind === 'tire' || kind === 'all' ? 100 : v.tireCond,
                bodyCond: kind === 'body' || kind === 'all' ? 100 : v.bodyCond,
              }
            : v
        ),
      }));
      showToast(lang === 'ar-eg' ? 'تمام! اتصلّحت وبقت فبريكة.' : 'Repaired back to peak condition!');
    },
    [lang, showToast]
  );

  const handlePaintVehicle = useCallback(
    (vehId: string, hex: string, cost: number) => {
      const curr = gameRef.current;
      if (!isMoneyUnlimited(curr) && curr.money < cost) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('click');
      setGame((prev) => ({
        ...prev,
        money: isMoneyUnlimited(prev) ? prev.money : prev.money - cost,
        ownedVehicles: prev.ownedVehicles.map((v) => (v.id === vehId ? { ...v, paintHex: hex } : v)),
      }));
      showToast(lang === 'ar-eg' ? 'اللون الجديد يجنن!' : 'Fresh paint applied!');
    },
    [lang, showToast]
  );

  const handleWheelChange = useCallback(
    (vehId: string, wheel: WheelStyle, cost: number) => {
      const curr = gameRef.current;
      if (!isMoneyUnlimited(curr) && curr.money < cost) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('click');
      setGame((prev) => ({
        ...prev,
        money: isMoneyUnlimited(prev) ? prev.money : prev.money - cost,
        ownedVehicles: prev.ownedVehicles.map((v) => (v.id === vehId ? { ...v, wheelStyle: wheel } : v)),
      }));
      showToast(lang === 'ar-eg' ? 'الجنوط الجديدة ركبت!' : 'New wheels installed!');
    },
    [lang, showToast]
  );

  const handleUpgradeVehiclePerf = useCallback(
    (vehId: string, cost: number) => {
      const curr = gameRef.current;
      if (!isMoneyUnlimited(curr) && curr.money < cost) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('success');
      setGame((prev) => ({
        ...prev,
        money: isMoneyUnlimited(prev) ? prev.money : prev.money - cost,
        ownedVehicles: prev.ownedVehicles.map((v) =>
          v.id === vehId && v.perfLevel < 3
            ? { ...v, perfLevel: v.perfLevel + 1 }
            : v
        ),
      }));
      showToast(lang === 'ar-eg' ? 'الموتور اتظبط والسرعة زادت!' : 'Engine tuned — performance upgraded!');
    },
    [lang, showToast]
  );

  const handleRefuelVehicle = useCallback(
    (vehId: string, cost: number) => {
      const curr = gameRef.current;
      if (!isMoneyUnlimited(curr) && curr.money < cost) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('success');
      setGame((prev) => {
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money - cost,
          ownedVehicles: prev.ownedVehicles.map((v) => (v.id === vehId ? { ...v, fuel: 100 } : v)),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? 'فوّلت التانك بنزين على الآخر!' : 'Tank refueled to 100%!');
    },
    [lang, saveToDisk, showToast]
  );

  const handleExitVehicle = useCallback(() => {
    const curr = gameRef.current;
    if (!curr.activeVehicleId) return;
    engineRef.current?.requestExitVehicle();
  }, []);

  // --- Taxi Dispatch Handler ---
  const handleRequestTaxi = useCallback(
    (dest: CityLocationDef, fareEgp: number, distanceM: number) => {
      const curr = gameRef.current;
      if (!isMoneyUnlimited(curr) && curr.money < fareEgp) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      // Spawn taxi from an adjacent connected road node near the player (never off-graph)
      const nearNode = findNearestRoadNode(curr.playerPos.x, curr.playerPos.z);
      const farCandidate = nearNode.neighbors.length > 0
        ? findRoadPath(nearNode.x, nearNode.z, curr.playerPos.x < 0 ? 120 : -120, curr.playerPos.z < 0 ? 120 : -120)
        : null;
      const spawnNode = farCandidate && farCandidate.waypoints.length >= 2
        ? farCandidate.waypoints[Math.min(2, farCandidate.waypoints.length - 1)]
        : { x: nearNode.x, z: nearNode.z };
      const spawnPt = spawnNode;
      const toPlayer = findRoadPath(spawnPt.x, spawnPt.z, curr.playerPos.x, curr.playerPos.z);
      const toDest = findRoadPath(curr.playerPos.x, curr.playerPos.z, dest.roadStop.x, dest.roadStop.z);

      setTaxiRide({
        status: 'approaching',
        destId: dest.id,
        destNameAr: dest.nameAr,
        destNameEn: dest.nameEn,
        destPos: { x: dest.roadStop.x, z: dest.roadStop.z },
        distanceM,
        fareEgp,
      });
      setGame((prev) => ({
        ...prev,
        waypoint: { id: dest.id, x: dest.x, z: dest.z, labelAr: dest.nameAr, labelEn: dest.nameEn },
      }));
      engineRef.current?.dispatchTaxi(
        toPlayer.waypoints.length > 0 ? toPlayer.waypoints : [spawnPt, { x: curr.playerPos.x, z: curr.playerPos.z }],
        toDest.waypoints.length > 0 ? toDest.waypoints : [{ x: curr.playerPos.x, z: curr.playerPos.z }, dest.roadStop],
        { x: dest.roadStop.x, z: dest.roadStop.z },
        fareEgp
      );
      audioRef.current?.playSfx('click');
      setActiveModal('none');
      showToast(lang === 'ar-eg' ? `التاكسي جاي في الطريق ليك (${fareEgp} ج.م)!` : `Taxi dispatched (${fareEgp} EGP)!`, true);
    },
    [lang, showToast]
  );

  const handleCancelTaxi = useCallback(() => {
    engineRef.current?.cancelTaxi();
    setTaxiRide(IDLE_TAXI);
    showToast(lang === 'ar-eg' ? 'تم إلغاء التاكسي.' : 'Taxi cancelled.');
  }, [lang, showToast]);

  // --- Clothing & Barber Shop Handlers ---
  const handleClothingSelectOrBuy = useCallback(
    (item: ClothingItemDef) => {
      const curr = gameRef.current;
      const owned = item.priceEgp === 0 || curr.appearance.ownedClothingIds.includes(item.id);
      if (!owned && !isMoneyUnlimited(curr) && curr.money < item.priceEgp) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx(owned ? 'click' : 'coin');
      setGame((prev) => {
        const nextApp: PlayerAppearance = {
          ...prev.appearance,
          ownedClothingIds: owned ? prev.appearance.ownedClothingIds : [...prev.appearance.ownedClothingIds, item.id],
        };
        if (item.slot === 'shirt' && item.color) nextApp.shirtColor = item.color;
        if (item.slot === 'pants' && item.color) nextApp.pantsColor = item.color;
        if (item.slot === 'shoes' && item.color) nextApp.shoesColor = item.color;
        if (item.slot === 'jacket') nextApp.jacketColor = item.id === 'jacket_none' ? null : item.color ?? null;
        if (item.slot === 'outfit' && item.outfitType) nextApp.outfit = item.outfitType;
        const nextState = {
          ...prev,
          money: owned || isMoneyUnlimited(prev) ? prev.money : prev.money - item.priceEgp,
          appearance: nextApp,
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? `نعيماً اللوك الجديد (${item.nameAr})!` : `Equipped ${item.nameEn}!`);
    },
    [lang, saveToDisk, showToast]
  );

  const handleSelectHair = useCallback(
    (style: HairStyleId, cost: number) => {
      const curr = gameRef.current;
      if (cost > 0 && !isMoneyUnlimited(curr) && curr.money < cost) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx(cost > 0 ? 'coin' : 'click');
      setGame((prev) => {
        const nextState: GameState = {
          ...prev,
          money: cost > 0 && !isMoneyUnlimited(prev) ? prev.money - cost : prev.money,
          appearance: {
            ...prev.appearance,
            hairStyle: style,
            ownedHairIds: prev.appearance.ownedHairIds.includes(style)
              ? prev.appearance.ownedHairIds
              : [...prev.appearance.ownedHairIds, style],
          },
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? 'نعيماً يا معلم!' : 'Looking sharp!');
    },
    [lang, saveToDisk, showToast]
  );

  const handleSelectBeard = useCallback(
    (style: BeardStyleId, cost: number) => {
      const curr = gameRef.current;
      if (cost > 0 && !isMoneyUnlimited(curr) && curr.money < cost) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx(cost > 0 ? 'coin' : 'click');
      setGame((prev) => {
        const nextState: GameState = {
          ...prev,
          money: cost > 0 && !isMoneyUnlimited(prev) ? prev.money - cost : prev.money,
          appearance: {
            ...prev.appearance,
            beardStyle: style,
            ownedBeardIds: prev.appearance.ownedBeardIds.includes(style)
              ? prev.appearance.ownedBeardIds
              : [...prev.appearance.ownedBeardIds, style],
          },
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? 'نعيماً يا أسطى!' : 'Fresh trim!');
    },
    [lang, saveToDisk, showToast]
  );

  // Toggle placed furniture in 3D home/workshop
  const handleToggleFurniture = useCallback((itemId: string) => {
    audioRef.current?.playSfx('click');
    const def = ALL_ITEMS_BY_ID[itemId];
    setGame((prev) => {
      const existing = prev.placedFurniture.find((f) => f.itemId === itemId);
      if (existing) {
        return {
          ...prev,
          placedFurniture: prev.placedFurniture.map((f) =>
            f.itemId === itemId ? { ...f, placed: !f.placed } : f
          ),
        };
      }
      return {
        ...prev,
        placedFurniture: [
          ...prev.placedFurniture,
          {
            itemId,
            zone: def?.furnitureZone ?? 'home',
            slotId: def?.furnitureSlot ?? itemId,
            placed: true,
          },
        ],
      };
    });
  }, []);

  // Power test button on repair bench
  const handleTestPower = useCallback(() => {
    const r = gameRef.current.radioRepair;
    const ar = gameRef.current.settings.language === 'ar-eg';
    if (r.capacitorReplaced && isRadioReassembled(r)) {
      audioRef.current?.playSfx('radio_on');
      setMultimeterReading('6.1V FM ON');
      setGame((prev) => ({ ...prev, radioRepair: { ...prev.radioRepair, testedPowerOn: true, radioPoweredOn: true } }));
      setBenchFeedback(ar ? 'الراديو نور واشتغل بصوت عالي ونقي! سلّمه واقبض.' : 'Radio powered on crisp and clear! Deliver it now.');
    } else {
      audioRef.current?.playSfx('radio_static');
      setMultimeterReading('ERR / STATIC');
      setGame((prev) => ({ ...prev, radioRepair: { ...prev.radioRepair, testedPowerOn: true, radioPoweredOn: false } }));
      setBenchFeedback(
        ar
          ? 'لسه فيه مشكلة! تأكد إنك غيّرت المكثف وقفّلت كل المسامير والأسلاك.'
          : 'Static only! Make sure the capacitor is replaced & everything is reassembled.'
      );
    }
  }, []);

  // Upgrade workshop level for higher repair payout bonuses
  const handleUpgradeWorkshop = useCallback(() => {
    const curr = gameRef.current;
    if (curr.workshopLevel >= 3) return;
    const cost = curr.workshopLevel * 450;
    if (!isMoneyUnlimited(curr) && curr.money < cost) {
      audioRef.current?.playSfx('error');
      return showToast(t(curr.settings.language, 'notEnoughMoney'));
    }
    const nextLevel = curr.workshopLevel + 1;
    audioRef.current?.playSfx('coin');
    audioRef.current?.playSfx('success');
    setGame((prev) => {
      const nextState: GameState = {
        ...prev,
        money: isMoneyUnlimited(prev) ? prev.money : prev.money - cost,
        workshopLevel: nextLevel,
      };
      saveToDisk(nextState, true);
      return nextState;
    });
    showToast(
      lang === 'ar-eg'
        ? `مبروك! طوّرت الورشة لمستوى ${nextLevel} وأجرك زاد +${(nextLevel - 1) * 20}%!`
        : `Workshop upgraded to Level ${nextLevel}! Repair bonus +${(nextLevel - 1) * 20}%!`,
      true
    );
    pushNotification(
      'تطوير الورشة',
      'Workshop Upgraded',
      `ورشتك وصلت مستوى ${nextLevel}.`,
      `Your workshop is now Level ${nextLevel}.`,
      'repair'
    );
  }, [lang, saveToDisk, showToast, pushNotification]);

  // Complete job, pay reward & spawn a fresh non-repeating procedural repair job!
  const handleCompleteJob = useCallback(() => {
    const curr = gameRef.current;
    const job = curr.jobs.find((j) => j.id === curr.activeJobId);
    const baseReward = job ? job.rewardEgp : 240;
    const reward = Math.round(baseReward * (1 + (curr.workshopLevel - 1) * 0.2));
    const repGain = job ? job.reputationReward : 15;
    audioRef.current?.playSfx('coin');
    audioRef.current?.playSfx('success');

    setGame((prev) => {
      const nextHistory = job?.hash && !prev.jobHistoryHashes.includes(job.hash)
        ? [...prev.jobHistoryHashes, job.hash]
        : [...prev.jobHistoryHashes];
      let nextJobs = prev.jobs.map((j) => (j.id === prev.activeJobId ? { ...j, completed: true } : j));
      const pendingCount = nextJobs.filter((j) => !j.completed).length;
      if (pendingCount < 2) {
        const freshJob = generateProceduralJob(nextHistory, prev.jobsCompleted + 10);
        if (freshJob.hash) nextHistory.push(freshJob.hash);
        nextJobs = [...nextJobs, freshJob];
      }
      const nextActive = nextJobs.find((j) => !j.completed)?.id ?? prev.activeJobId;
      const wasFirstTutorial = !prev.firstRepairTutorialCompleted;
      const nextState: GameState = {
        ...prev,
        money: isMoneyUnlimited(prev) ? prev.money : prev.money + reward,
        reputation: prev.reputation + repGain,
        jobsCompleted: prev.jobsCompleted + 1,
        jobs: nextJobs,
        jobHistoryHashes: nextHistory,
        activeJobId: nextActive,
        radioRepair: createInitialRadioRepairState(),
        firstRepairTutorialCompleted: true,
        seenRepairTools: wasFirstTutorial
          ? Array.from(new Set([...(prev.seenRepairTools ?? []), 'hand', 'screwdriver', 'pliers', 'multimeter', 'soldering', 'part']))
          : (prev.seenRepairTools ?? []),
        transactions: appendTx(
          prev,
          'repair_job',
          reward,
          `أجر تصليح: ${job?.titleAr ?? 'راديو'}`,
          `Repair Pay: ${job?.titleEn ?? 'Radio'}`
        ),
      };
      saveToDisk(nextState, true);
      return nextState;
    });
    setHasInspectedRadioBack(false);
    setOptionalToolTip(null);
    setMultimeterReading('---');
    setMultimeterTelemetry(null);
    engineRef.current?.putBackWorkbenchTool();
    engineRef.current?.resetMultimeterProbes();
    engineRef.current?.resetWorkbenchCamera();
    setActiveModal('none');
    showToast(
      lang === 'ar-eg'
        ? `مبروك يا معلم! قبضت ${reward} ج.م وزبون جديد بعتلك جهاز!`
        : `Job complete! Earned ${reward} EGP & a new repair order arrived!`,
      true
    );
    pushNotification('تم التسليم!', 'Job Delivered', `قبضت ${reward} ج.م من الزبون.`, `Collected ${reward} EGP from customer.`, 'repair');
  }, [lang, saveToDisk, showToast, pushNotification]);

  // --- Ismailia Open-World Economy Handlers (NPCs, Shops & Jobs, BUYANY/SELLANY, Businesses) ---
  const handleNpcChatBoost = useCallback((npcId: string) => {
    audioRef.current?.playSfx('click');
    setGame((prev) => {
      const rel = prev.npcRelations?.[npcId] ?? { affinity: 10, chats: 0, tasksDone: 0, lastTalkDay: prev.time.day };
      const nextState: GameState = {
        ...prev,
        npcRelations: {
          ...(prev.npcRelations ?? {}),
          [npcId]: { ...rel, affinity: Math.min(100, rel.affinity + 6), chats: rel.chats + 1, lastTalkDay: prev.time.day },
        },
      };
      saveToDisk(nextState, true);
      return nextState;
    });
  }, [saveToDisk]);

  const handleBuyFromNpc = useCallback(
    (itemId: string, priceEgp: number, npcNameAr: string, npcNameEn: string) => {
      const curr = gameRef.current;
      const itemDef = ALL_ITEMS_BY_ID[itemId];
      if (!itemDef) return;
      if (!isMoneyUnlimited(curr) && curr.money < priceEgp) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('coin');
      setGame((prev) => {
        const nowH = prev.time.totalHours ?? prev.time.day * 24 + prev.time.hour;
        const existing = prev.inventory.find((i) => i.id === itemId && !i.spoiled);
        const nextInv = existing
          ? prev.inventory.map((i) => (i === existing ? { ...i, quantity: i.quantity + 1 } : i))
          : [...prev.inventory, attachPerishableMeta({ id: itemId, category: itemDef.invCategory, quantity: 1 }, nowH)];
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money - priceEgp,
          inventory: nextInv,
          transactions: appendTx(prev, 'npc_trade', -priceEgp, `شراء من ${npcNameAr}: ${itemDef.nameAr}`, `Bought from ${npcNameEn}: ${itemDef.nameEn}`),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? `اشتريت ${itemDef.nameAr} بـ ${priceEgp} ج.م!` : `Bought ${itemDef.nameEn} for ${priceEgp} EGP!`);
    },
    [lang, saveToDisk, showToast]
  );

  const handleAcceptNpcTask = useCallback((task: NpcActiveTask) => {
    audioRef.current?.playSfx('click');
    setGame((prev) => {
      const nextState = { ...prev, activeNpcTask: task };
      saveToDisk(nextState, true);
      return nextState;
    });
    showToast(lang === 'ar-eg' ? `قبلت مهمة: ${task.titleAr}` : `Accepted task: ${task.titleEn}`);
  }, [lang, saveToDisk, showToast]);

  const handleCompleteNpcTask = useCallback((task: NpcActiveTask) => {
    audioRef.current?.playSfx('success');
    audioRef.current?.playSfx('coin');
    setGame((prev) => {
      const rel = prev.npcRelations?.[task.npcId] ?? { affinity: 10, chats: 0, tasksDone: 0, lastTalkDay: prev.time.day };
      const nextState: GameState = {
        ...prev,
        money: isMoneyUnlimited(prev) ? prev.money : prev.money + task.rewardEgp,
        reputation: prev.reputation + 10,
        activeNpcTask: null,
        npcRelations: {
          ...(prev.npcRelations ?? {}),
          [task.npcId]: { ...rel, affinity: Math.min(100, rel.affinity + 12), tasksDone: rel.tasksDone + 1, lastTalkDay: prev.time.day },
        },
        transactions: appendTx(prev, 'job_pay', task.rewardEgp, `مكافأة مهمة: ${task.titleAr}`, `NPC Task: ${task.titleEn}`),
      };
      saveToDisk(nextState, true);
      return nextState;
    });
    showToast(lang === 'ar-eg' ? `مبروك! كسبت ${task.rewardEgp} ج.م وسمعة +10` : `Completed! Earned ${task.rewardEgp} EGP!`);
  }, [lang, saveToDisk, showToast]);

  const handleShopBuyItem = useCallback(
    (biz: BusinessCatalogDef, itemId: string, priceEgp: number) => {
      const curr = gameRef.current;
      const itemDef = ALL_ITEMS_BY_ID[itemId];
      if (!itemDef) return;
      if (!isBusinessOpen(biz, curr.time.hour)) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'المحل مغلق حالياً!' : 'This shop is currently closed!');
      }
      const ownedBiz = curr.ownedBusinesses?.[biz.id];
      const stockMap = ownedBiz?.stock ?? curr.shopStocks?.[biz.id] ?? {};
      const currentQty = stockMap[itemId] ?? 0;
      if (currentQty <= 0) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'الصنف ده خلص من المخزون!' : 'Out of stock!');
      }
      if (!isMoneyUnlimited(curr) && curr.money < priceEgp) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('coin');
      setGame((prev) => {
        const nowH = prev.time.totalHours ?? prev.time.day * 24 + prev.time.hour;
        const existing = prev.inventory.find((i) => i.id === itemId && !i.spoiled);
        const nextInv = existing
          ? prev.inventory.map((i) => (i === existing ? { ...i, quantity: i.quantity + 1 } : i))
          : [...prev.inventory, attachPerishableMeta({ id: itemId, category: itemDef.invCategory, quantity: 1 }, nowH)];
        const prevStock = prev.shopStocks?.[biz.id] ?? {};
        const nextShopStocks = {
          ...(prev.shopStocks ?? {}),
          [biz.id]: { ...prevStock, [itemId]: Math.max(0, (prevStock[itemId] ?? 0) - 1) },
        };
        const nextOwnedBiz = prev.ownedBusinesses?.[biz.id]
          ? {
              ...(prev.ownedBusinesses ?? {}),
              [biz.id]: {
                ...prev.ownedBusinesses[biz.id],
                stock: {
                  ...prev.ownedBusinesses[biz.id].stock,
                  [itemId]: Math.max(0, (prev.ownedBusinesses[biz.id].stock[itemId] ?? 0) - 1),
                },
              },
            }
          : prev.ownedBusinesses;
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money - priceEgp,
          inventory: nextInv,
          shopStocks: nextShopStocks,
          ownedBusinesses: nextOwnedBiz,
          transactions: appendTx(prev, 'shop_buy', -priceEgp, `${biz.nameAr}: ${itemDef.nameAr}`, `${biz.nameEn}: ${itemDef.nameEn}`),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? `تم شراء ${itemDef.nameAr}!` : `Purchased ${itemDef.nameEn}!`);
    },
    [lang, saveToDisk, showToast]
  );

  const handleCompleteJobShift = useCallback(
    (biz: BusinessCatalogDef, payEgp: number, pos?: JobPositionDef) => {
      audioRef.current?.playSfx('coin');
      audioRef.current?.playSfx('success');
      const shiftHours = pos?.shiftDurationHours ?? 2;
      setGame((prev) => {
        const js = prev.jobStats ?? { currentBusinessId: null, shiftsCompleted: 0, hoursWorked: 0, totalEarned: 0, lastShiftPay: 0 };
        // If player also owns this business, record salary as real business expense
        const nextOwnedBiz = { ...(prev.ownedBusinesses ?? {}) };
        if (nextOwnedBiz[biz.id]) {
          const ob = nextOwnedBiz[biz.id];
          nextOwnedBiz[biz.id] = {
            ...ob,
            totalExpenses: ob.totalExpenses + payEgp,
            dailyExpenses: ob.dailyExpenses + payEgp,
          };
        }
        const curEmp = prev.activeEmployment;
        const nextEmp =
          curEmp && curEmp.businessId === biz.id
            ? {
                ...curEmp,
                hoursWorked: curEmp.hoursWorked + shiftHours,
                shiftsCompleted: curEmp.shiftsCompleted + 1,
                totalEarned: curEmp.totalEarned + payEgp,
                nextPayDay: prev.time.day + getNextPayIntervalDays(curEmp.paySchedule),
              }
            : curEmp;
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money + payEgp,
          ownedBusinesses: nextOwnedBiz,
          needs: {
            ...prev.needs,
            energy: Math.max(5, prev.needs.energy - 9),
            tiredness: Math.min(100, prev.needs.tiredness + 11),
          },
          activeEmployment: nextEmp,
          jobStats: {
            currentBusinessId: biz.id,
            shiftsCompleted: js.shiftsCompleted + 1,
            hoursWorked: js.hoursWorked + shiftHours,
            totalEarned: js.totalEarned + payEgp,
            lastShiftPay: payEgp,
          },
          transactions: appendTx(
            prev,
            'job_pay',
            payEgp,
            `راتب/شيفت (${pos ? pos.titleAr : biz.nameAr})`,
            `Shift Pay (${pos ? pos.titleEn : biz.nameEn})`
          ),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? `عاش يا بطل! قبضت ${payEgp} ج.م من ${biz.nameAr}` : `Shift complete! Earned ${payEgp} EGP!`);
    },
    [lang, saveToDisk, showToast]
  );

  const handleApplyForPosition = useCallback(
    (biz: BusinessCatalogDef, pos: JobPositionDef): boolean => {
      const curr = gameRef.current;
      const fitLvl = (curr.fitness ?? DEFAULT_FITNESS_STATS).level;
      const shiftsDone = curr.jobStats?.shiftsCompleted ?? 0;
      if (
        curr.reputation < pos.requirements.minReputation ||
        fitLvl < pos.requirements.minFitness ||
        shiftsDone < pos.requirements.minShifts
      ) {
        audioRef.current?.playSfx('error');
        showToast(
          lang === 'ar-eg'
            ? `طلبك مرفوض — المطلوب: سمعة ${pos.requirements.minReputation}، لياقة ${pos.requirements.minFitness}، ورديات ${pos.requirements.minShifts}.`
            : `Declined — Req: Rep ${pos.requirements.minReputation}, Fit ${pos.requirements.minFitness}, Shifts ${pos.requirements.minShifts}.`
        );
        return false;
      }
      audioRef.current?.playSfx('success');
      setGame((prev) => {
        const nextState: GameState = {
          ...prev,
          hiredBusinessIds: Array.from(new Set([...(prev.hiredBusinessIds ?? []), biz.id])),
          activeEmployment: {
            businessId: biz.id,
            businessNameAr: biz.nameAr,
            businessNameEn: biz.nameEn,
            positionId: pos.id,
            positionTitleAr: pos.titleAr,
            positionTitleEn: pos.titleEn,
            paySchedule: pos.paySchedule,
            salaryEgp: pos.salaryEgp,
            shiftPayEgp: pos.shiftPayEgp,
            shiftDurationHours: pos.shiftDurationHours,
            hiredAtDay: prev.time.day,
            nextPayDay: prev.time.day + getNextPayIntervalDays(pos.paySchedule),
            hoursWorked: 0,
            shiftsCompleted: 0,
            totalEarned: 0,
          },
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      pushNotification(
        'تم تعيينك!',
        'Job Accepted!',
        `أصبحت "${pos.titleAr}" في ${biz.nameAr}.`,
        `Hired as ${pos.titleEn} at ${biz.nameEn}.`,
        'info'
      );
      showToast(lang === 'ar-eg' ? `مبروك! اتعيّنت ${pos.titleAr} في ${biz.nameAr}!` : `Hired as ${pos.titleEn}!`, true);
      return true;
    },
    [lang, pushNotification, saveToDisk, showToast]
  );

  const handleResignJob = useCallback(() => {
    audioRef.current?.playSfx('switch');
    setGame((prev) => {
      const nextState: GameState = { ...prev, activeEmployment: null };
      saveToDisk(nextState, true);
      return nextState;
    });
    showToast(lang === 'ar-eg' ? 'تم تقديم الاستقالة من وظيفتك الحالية.' : 'Resigned from your current job.');
  }, [lang, saveToDisk, showToast]);

  const handleBuyGymMembership = useCallback(
    (gymBiz: BusinessCatalogDef, plan: GymPlanDef, useCard: boolean) => {
      const curr = gameRef.current;
      const unlimited = isMoneyUnlimited(curr);
      if (useCard) {
        const ba = curr.bankAccount;
        if (!ba?.hasAccount || ba.cardFrozen) {
          audioRef.current?.playSfx('error');
          return showToast(lang === 'ar-eg' ? 'البطاقة البنكية غير مفعلة أو مجمدة!' : 'Card inactive or frozen!');
        }
        if (!unlimited && ba.balance < plan.priceEgp) {
          audioRef.current?.playSfx('error');
          return showToast(lang === 'ar-eg' ? 'رصيد البطاقة غير كافٍ لاشتراك الجيم!' : 'Insufficient card balance!');
        }
      } else if (!unlimited && curr.money < plan.priceEgp) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'الكاش غير كافٍ لاشتراك الجيم!' : 'Insufficient cash!');
      }
      audioRef.current?.playSfx('coin');
      audioRef.current?.playSfx('success');
      setGame((prev) => {
        const nowH = getTotalGameHours(prev.time);
        const startH =
          prev.gymMembership && isGymMembershipActive(prev.gymMembership, nowH) && prev.gymMembership.gymBusinessId === gymBiz.id
            ? prev.gymMembership.expiresTotalHours
            : nowH;
        const endH = startH + plan.durationHours;
        const startLabel = formatGameTimestamp(nowH, prev.time.month, prev.time.year);
        const expiresLabel = formatGameTimestamp(endH, prev.time.month, prev.time.year);
        const curBa = prev.bankAccount ?? createEmptyBankAccount();
        const ts = `D${prev.time.day} ${String(Math.floor(prev.time.hour)).padStart(2, '0')}:${String(Math.floor(prev.time.minute)).padStart(2, '0')}`;
        const nextState: GameState = {
          ...prev,
          money: !useCard && !unlimited ? prev.money - plan.priceEgp : prev.money,
          bankAccount: useCard
            ? {
                ...curBa,
                balance: unlimited ? curBa.balance : curBa.balance - plan.priceEgp,
                transactions: [
                  { id: `btx_${Date.now()}`, kind: 'card_purchase' as const, amount: -plan.priceEgp, labelAr: `اشتراك جيم: ${plan.labelAr}`, labelEn: `Gym: ${plan.labelEn}`, timestamp: ts },
                  ...curBa.transactions,
                ].slice(0, 60),
              }
            : prev.bankAccount,
          gymMembership: {
            id: `gym_${Date.now()}`,
            gymBusinessId: gymBiz.id,
            gymNameAr: gymBiz.nameAr,
            gymNameEn: gymBiz.nameEn,
            planId: plan.id,
            planLabelAr: plan.labelAr,
            planLabelEn: plan.labelEn,
            pricePaidEgp: plan.priceEgp,
            startTotalHours: nowH,
            expiresTotalHours: endH,
            startLabel,
            expiresLabel,
            active: true,
            expiredNotified: false,
          },
          transactions: appendTx(
            prev,
            'gym_membership',
            -plan.priceEgp,
            `اشتراك جيم (${gymBiz.nameAr}): ${plan.labelAr}`,
            `Gym Pass (${gymBiz.nameEn}): ${plan.labelEn}`
          ),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      pushNotification(
        'تم تفعيل اشتراك الجيم',
        'Gym Membership Active',
        `${plan.labelAr} في ${gymBiz.nameAr}.`,
        `${plan.labelEn} activated at ${gymBiz.nameEn}.`,
        'info'
      );
      showToast(lang === 'ar-eg' ? `تم تفعيل اشتراك الجيم: ${plan.labelAr}!` : `Gym pass activated: ${plan.labelEn}!`, true);
    },
    [lang, pushNotification, saveToDisk, showToast]
  );

  const handleCompleteGymWorkout = useCallback(
    (eq: GymEquipmentDef, routine: GymEquipmentRoutine) => {
      audioRef.current?.playSfx('success');
      setGame((prev) => {
        const curFit = prev.fitness ?? DEFAULT_FITNESS_STATS;
        const ts = `D${prev.time.day} ${String(Math.floor(prev.time.hour)).padStart(2, '0')}:${String(Math.floor(prev.time.minute)).padStart(2, '0')}`;
        const nextState: GameState = {
          ...prev,
          needs: {
            ...prev.needs,
            health: Math.min(100, prev.needs.health + routine.healthGain),
            energy: Math.max(5, prev.needs.energy - routine.energyCost),
            thirst: Math.max(5, prev.needs.thirst - routine.thirstCost),
            tiredness: Math.min(100, prev.needs.tiredness + Math.round(routine.energyCost * 0.7)),
          },
          fitness: {
            level: Math.min(100, curFit.level + routine.fitnessGain),
            strength: Math.min(100, curFit.strength + routine.strengthGain),
            stamina: Math.min(100, curFit.stamina + routine.staminaGain),
            totalMinutes: curFit.totalMinutes + routine.durationMin,
            sessionsCompleted: curFit.sessionsCompleted + 1,
          },
          gymWorkouts: [
            {
              id: `wo_${Date.now()}`,
              equipmentId: eq.id,
              equipmentNameAr: eq.nameAr,
              equipmentNameEn: eq.nameEn,
              routineLabelAr: routine.labelAr,
              routineLabelEn: routine.labelEn,
              durationMin: routine.durationMin,
              fitnessGain: routine.fitnessGain,
              timestamp: ts,
            },
            ...(prev.gymWorkouts ?? []),
          ].slice(0, 30),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
    },
    [saveToDisk]
  );

  // --- Fictional In-Game Banking, Card & ATM Handlers (strictly synced with cash wallet) ---
  const handleOpenBankAccount = useCallback(
    (branchId: string, holderName: string, pin: string) => {
      audioRef.current?.playSfx('success');
      setGame((prev) => {
        const nextState: GameState = {
          ...prev,
          bankAccount: openNewBankAccount(branchId, holderName, pin),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? 'تم فتح حسابك البنكي وإصدار بطاقة الصراف بنجاح!' : 'Bank account & debit card issued!', true);
    },
    [lang, saveToDisk, showToast]
  );

  const handleBankDeposit = useCallback(
    (amount: number) => {
      const amt = Math.round(amount);
      if (amt <= 0) return;
      const curr = gameRef.current;
      if (!curr.bankAccount?.hasAccount) return;
      if (!isMoneyUnlimited(curr) && curr.money < amt) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'الكاش غير كافٍ للإيداع!' : 'Insufficient cash for deposit!');
      }
      audioRef.current?.playSfx('coin');
      setGame((prev) => {
        const ba = prev.bankAccount ?? createEmptyBankAccount();
        const ts = `D${prev.time.day} ${String(Math.floor(prev.time.hour)).padStart(2, '0')}:${String(Math.floor(prev.time.minute)).padStart(2, '0')}`;
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money - amt,
          bankAccount: {
            ...ba,
            balance: ba.balance + amt,
            transactions: [
              { id: `btx_${Date.now()}`, kind: 'deposit' as const, amount: amt, labelAr: 'إيداع نقدي', labelEn: 'Cash Deposit', timestamp: ts },
              ...ba.transactions,
            ].slice(0, 60),
          },
          transactions: appendTx(prev, 'bank_deposit', -amt, 'إيداع في البنك', 'Bank Deposit'),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? `تم إيداع ${amt.toLocaleString()} ج.م في حسابك البنكي.` : `Deposited ${amt.toLocaleString()} EGP to bank.`);
    },
    [lang, saveToDisk, showToast]
  );

  const handleBankWithdraw = useCallback(
    (amount: number) => {
      const amt = Math.round(amount);
      if (amt <= 0) return;
      const curr = gameRef.current;
      const ba = curr.bankAccount;
      if (!ba?.hasAccount || ba.cardFrozen) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'البطاقة غير نشطة أو مجمدة!' : 'Card inactive or frozen!');
      }
      if (ba.balance < amt) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'رصيد البنك غير كافٍ!' : 'Insufficient bank balance!');
      }
      audioRef.current?.playSfx('coin');
      setGame((prev) => {
        const curBa = prev.bankAccount ?? createEmptyBankAccount();
        const ts = `D${prev.time.day} ${String(Math.floor(prev.time.hour)).padStart(2, '0')}:${String(Math.floor(prev.time.minute)).padStart(2, '0')}`;
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money + amt,
          bankAccount: {
            ...curBa,
            balance: curBa.balance - amt,
            transactions: [
              { id: `btx_${Date.now()}`, kind: 'withdraw' as const, amount: -amt, labelAr: 'سحب نقدي (ATM/فرع)', labelEn: 'Cash Withdrawal', timestamp: ts },
              ...curBa.transactions,
            ].slice(0, 60),
          },
          transactions: appendTx(prev, 'bank_withdraw', amt, 'سحب من البنك', 'Bank Withdrawal'),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? `تم سحب ${amt.toLocaleString()} ج.م نقداً.` : `Withdrew ${amt.toLocaleString()} EGP cash.`);
    },
    [lang, saveToDisk, showToast]
  );

  const handleBankTransfer = useCallback(
    (amount: number, recipientNameAr: string, recipientNameEn: string, account: string) => {
      const amt = Math.round(amount);
      if (amt <= 0) return;
      const curr = gameRef.current;
      const ba = curr.bankAccount;
      if (!ba?.hasAccount || ba.balance < amt) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'رصيد البنك غير كافٍ للتحويل!' : 'Insufficient bank balance!');
      }
      audioRef.current?.playSfx('success');
      setGame((prev) => {
        const curBa = prev.bankAccount ?? createEmptyBankAccount();
        const ts = `D${prev.time.day} ${String(Math.floor(prev.time.hour)).padStart(2, '0')}:${String(Math.floor(prev.time.minute)).padStart(2, '0')}`;
        const nextState: GameState = {
          ...prev,
          bankAccount: {
            ...curBa,
            balance: curBa.balance - amt,
            transactions: [
              {
                id: `btx_${Date.now()}`,
                kind: 'transfer_out' as const,
                amount: -amt,
                labelAr: `تحويل إلى ${recipientNameAr}`,
                labelEn: `Transfer to ${recipientNameEn}`,
                timestamp: ts,
                counterparty: account,
              },
              ...curBa.transactions,
            ].slice(0, 60),
          },
          transactions: appendTx(prev, 'bank_transfer', -amt, `تحويل بنكي: ${recipientNameAr}`, `Bank Transfer: ${recipientNameEn}`),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? `تم تحويل ${amt.toLocaleString()} ج.م إلى ${recipientNameAr}!` : `Transferred ${amt.toLocaleString()} EGP!`);
    },
    [lang, saveToDisk, showToast]
  );

  const handleToggleCardFreeze = useCallback(() => {
    audioRef.current?.playSfx('switch');
    setGame((prev) => {
      const curBa = prev.bankAccount ?? createEmptyBankAccount();
      const nextState: GameState = {
        ...prev,
        bankAccount: { ...curBa, cardFrozen: !curBa.cardFrozen },
      };
      saveToDisk(nextState, true);
      return nextState;
    });
  }, [saveToDisk]);

  const handleChangeCardPin = useCallback(
    (newPin: string) => {
      if (newPin.length !== 4) return;
      audioRef.current?.playSfx('click');
      setGame((prev) => {
        const curBa = prev.bankAccount ?? createEmptyBankAccount();
        const nextState: GameState = {
          ...prev,
          bankAccount: { ...curBa, pin: newPin },
        };
        saveToDisk(nextState, true);
        return nextState;
      });
    },
    [saveToDisk]
  );

  const handleShopBuyItemWithCard = useCallback(
    (biz: BusinessCatalogDef, itemId: string, priceEgp: number) => {
      const curr = gameRef.current;
      const itemDef = ALL_ITEMS_BY_ID[itemId];
      if (!itemDef) return;
      const ba = curr.bankAccount;
      if (!ba?.hasAccount || ba.cardFrozen) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'بطاقتك غير مفعلة أو مجمدة!' : 'Card inactive or frozen!');
      }
      if (!isMoneyUnlimited(curr) && ba.balance < priceEgp) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'رصيد البطاقة البنكية غير كافٍ!' : 'Insufficient bank card balance!');
      }
      const stockMap = curr.ownedBusinesses?.[biz.id]?.stock ?? curr.shopStocks?.[biz.id] ?? {};
      if ((stockMap[itemId] ?? 0) <= 0) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'الصنف ده خلص!' : 'Out of stock!');
      }
      audioRef.current?.playSfx('coin');
      setGame((prev) => {
        const curBa = prev.bankAccount ?? createEmptyBankAccount();
        const ts = `D${prev.time.day} ${String(Math.floor(prev.time.hour)).padStart(2, '0')}:${String(Math.floor(prev.time.minute)).padStart(2, '0')}`;
        const nowH = prev.time.totalHours ?? prev.time.day * 24 + prev.time.hour;
        const existing = prev.inventory.find((i) => i.id === itemId && !i.spoiled);
        const nextInv = existing
          ? prev.inventory.map((i) => (i === existing ? { ...i, quantity: i.quantity + 1 } : i))
          : [...prev.inventory, attachPerishableMeta({ id: itemId, category: itemDef.invCategory, quantity: 1 }, nowH)];
        const prevStock = prev.shopStocks?.[biz.id] ?? {};
        const nextState: GameState = {
          ...prev,
          inventory: nextInv,
          shopStocks: {
            ...(prev.shopStocks ?? {}),
            [biz.id]: { ...prevStock, [itemId]: Math.max(0, (prevStock[itemId] ?? 0) - 1) },
          },
          bankAccount: {
            ...curBa,
            balance: isMoneyUnlimited(prev) ? curBa.balance : curBa.balance - priceEgp,
            transactions: [
              { id: `btx_${Date.now()}`, kind: 'card_purchase' as const, amount: -priceEgp, labelAr: `شراء بالبطاقة: ${itemDef.nameAr}`, labelEn: `Card: ${itemDef.nameEn}`, timestamp: ts },
              ...curBa.transactions,
            ].slice(0, 60),
          },
          transactions: appendTx(prev, 'card_payment', -priceEgp, `بطاقة (${biz.nameAr}): ${itemDef.nameAr}`, `Card (${biz.nameEn}): ${itemDef.nameEn}`),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? `تم الدفع بالبطاقة لشراء ${itemDef.nameAr}!` : `Paid by card for ${itemDef.nameEn}!`);
    },
    [lang, saveToDisk, showToast]
  );

  const handleApplyForJob = useCallback(
    (biz: BusinessCatalogDef) => {
      const curr = gameRef.current;
      const already = curr.hiredBusinessIds ?? [];
      if (already.includes(biz.id)) {
        showToast(lang === 'ar-eg' ? 'أنت متعيّن بالفعل في هذا المكان!' : 'Already hired here!');
        return;
      }
      const reqRep = biz.minReputation ?? 0;
      if (curr.reputation < reqRep) {
        audioRef.current?.playSfx('error');
        showToast(
          lang === 'ar-eg'
            ? `طلبك مرفوض مؤقتاً — الوظيفة محتاجة سمعة ${reqRep} (سمعتك ${curr.reputation}).`
            : `Not accepted yet — requires reputation ${reqRep} (yours: ${curr.reputation}).`
        );
        return;
      }
      audioRef.current?.playSfx('success');
      setGame((prev) => {
        const nextState: GameState = {
          ...prev,
          hiredBusinessIds: Array.from(new Set([...(prev.hiredBusinessIds ?? []), biz.id])),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(
        lang === 'ar-eg'
          ? `ألف مبروك! تم قبولك في وظيفة ${biz.nameAr}!`
          : `Congratulations! You are hired at ${biz.nameEn}!`,
        true
      );
      pushNotification('تم قبولك!', 'Hired!', `أصبحت موظفاً في ${biz.nameAr}.`, `You joined ${biz.nameEn}.`, 'info');
    },
    [lang, pushNotification, saveToDisk, showToast]
  );

  const handleEnterInterior = useCallback(
    (biz: BusinessCatalogDef) => {
      const staffNpc = Object.values(ALL_NPC_BY_ID).find((n) => n.linkedBusinessId === biz.id);
      engineRef.current?.enterBuildingInterior(biz, staffNpc?.id);
      setGame((p) => ({ ...p, activeInteriorBusinessId: biz.id }));
      setActiveModal('none');
      showToast(lang === 'ar-eg' ? `دخلت ${biz.nameAr} — استمتع بالاستكشاف!` : `Entered ${biz.nameEn}!`, true);
    },
    [lang, showToast]
  );

  const handleBuyProperty = useCallback(
    (prop: PropertyDef, priceEgp: number) => {
      const curr = gameRef.current;
      if ((curr.ownedProperties ?? []).includes(prop.id)) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'أنت تملك هذا العقار بالفعل!' : 'You already own this property!');
      }
      if (!isMoneyUnlimited(curr) && curr.money < priceEgp) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('coin');
      audioRef.current?.playSfx('success');
      setGame((prev) => {
        const nextOwnedBiz = { ...(prev.ownedBusinesses ?? {}) };
        if (prop.linkedBusinessId && !nextOwnedBiz[prop.linkedBusinessId]) {
          const bDef = BUSINESS_BY_ID[prop.linkedBusinessId];
          const initStock: Record<string, number> = {};
          bDef?.itemIds.forEach((id) => { initStock[id] = 10; });
          nextOwnedBiz[prop.linkedBusinessId] = {
            businessId: prop.linkedBusinessId,
            level: 1,
            isOpen: true,
            decorated: false,
            priceMultiplier: 1.0,
            stock: initStock,
            employees: [],
            totalRevenue: 0,
            totalExpenses: 0,
            dailyRevenue: 0,
            dailyExpenses: 0,
            lastReportDay: prev.time.day,
          };
        }
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money - priceEgp,
          ownedProperties: [...(prev.ownedProperties ?? []), prop.id],
          soldPropertyIds: (prev.soldPropertyIds ?? []).filter((id) => id !== prop.id),
          ownedBusinesses: nextOwnedBiz,
          transactions: appendTx(prev, 'property_buy', -priceEgp, `شراء عقار: ${prop.titleAr}`, `Bought Property: ${prop.titleEn}`),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? `مبروك! اشتريت ${prop.titleAr}` : `Congratulations! You bought ${prop.titleEn}`, true);
    },
    [lang, saveToDisk, showToast]
  );

  const handlePublishListing = useCallback(
    (propertyId: string, askingPrice: number, description: string, photoPreset: 'exterior' | 'living' | 'street' | 'aerial') => {
      const curr = gameRef.current;
      if (!(curr.ownedProperties ?? []).includes(propertyId)) {
        audioRef.current?.playSfx('error');
        return showToast(lang === 'ar-eg' ? 'لا يمكنك بيع عقار لا تملكه!' : 'You cannot sell a property you do not own!');
      }
      const initialOffer = generateNpcOfferForListing(askingPrice, curr.time.day + askingPrice);
      audioRef.current?.playSfx('click');
      setGame((prev) => {
        const others = (prev.propertyListings ?? []).filter((l) => l.propertyId !== propertyId);
        const nextState: GameState = {
          ...prev,
          propertyListings: [
            {
              propertyId,
              askingPriceEgp: askingPrice,
              description,
              photoPreset,
              listedAtDay: prev.time.day,
              offers: [initialOffer],
            },
            ...others,
          ],
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? 'تم نشر إعلانك على بيعني ووصلك أول عرض!' : 'Listing published on SELLANY with an initial offer!');
    },
    [lang, saveToDisk, showToast]
  );

  const handleAcceptPropertyOffer = useCallback(
    (propertyId: string, offer: PropertyOffer) => {
      const curr = gameRef.current;
      if (!(curr.ownedProperties ?? []).includes(propertyId)) return;
      const pDef = PROPERTY_BY_ID[propertyId];
      audioRef.current?.playSfx('coin');
      audioRef.current?.playSfx('success');
      setGame((prev) => {
        const nextOwnedBiz = { ...(prev.ownedBusinesses ?? {}) };
        if (pDef?.linkedBusinessId) delete nextOwnedBiz[pDef.linkedBusinessId];
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money + offer.amountEgp,
          ownedProperties: (prev.ownedProperties ?? []).filter((id) => id !== propertyId),
          propertyListings: (prev.propertyListings ?? []).filter((l) => l.propertyId !== propertyId),
          soldPropertyIds: Array.from(new Set([...(prev.soldPropertyIds ?? []), propertyId])),
          ownedBusinesses: nextOwnedBiz,
          transactions: appendTx(
            prev,
            'property_sell',
            offer.amountEgp,
            `بيع عقار: ${pDef?.titleAr ?? propertyId}`,
            `Sold Property: ${pDef?.titleEn ?? propertyId}`
          ),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
      showToast(lang === 'ar-eg' ? `تم البيع! استلمت ${offer.amountEgp.toLocaleString()} ج.م` : `Sold for ${offer.amountEgp.toLocaleString()} EGP!`, true);
    },
    [lang, saveToDisk, showToast]
  );

  const handleRejectPropertyOffer = useCallback((propertyId: string, offerId: string) => {
    audioRef.current?.playSfx('click');
    setGame((prev) => ({
      ...prev,
      propertyListings: (prev.propertyListings ?? []).map((l) =>
        l.propertyId === propertyId ? { ...l, offers: l.offers.filter((o) => o.id !== offerId) } : l
      ),
    }));
  }, []);

  const handleSimulateNewOffer = useCallback((propertyId: string) => {
    audioRef.current?.playSfx('click');
    setGame((prev) => {
      const target = (prev.propertyListings ?? []).find((l) => l.propertyId === propertyId);
      if (!target) return prev;
      const offer = generateNpcOfferForListing(target.askingPriceEgp, Date.now() % 997);
      return {
        ...prev,
        propertyListings: (prev.propertyListings ?? []).map((l) =>
          l.propertyId === propertyId ? { ...l, offers: [offer, ...l.offers].slice(0, 5) } : l
        ),
      };
    });
  }, []);

  const handleBizRestock = useCallback(
    (bizId: string, itemId: string, qty: number, costEgp: number) => {
      const curr = gameRef.current;
      if (!isMoneyUnlimited(curr) && curr.money < costEgp) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('coin');
      setGame((prev) => {
        const b = prev.ownedBusinesses?.[bizId];
        if (!b) return prev;
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money - costEgp,
          ownedBusinesses: {
            ...(prev.ownedBusinesses ?? {}),
            [bizId]: {
              ...b,
              totalExpenses: b.totalExpenses + costEgp,
              stock: { ...b.stock, [itemId]: (b.stock[itemId] ?? 0) + qty },
            },
          },
          transactions: appendTx(prev, 'business_exp', -costEgp, `تزويد مخزون محل`, `Business Restock`),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
    },
    [saveToDisk, showToast]
  );

  const handleBizToggleOpen = useCallback((bizId: string) => {
    audioRef.current?.playSfx('switch');
    setGame((prev) => {
      const b = prev.ownedBusinesses?.[bizId];
      if (!b) return prev;
      return {
        ...prev,
        ownedBusinesses: { ...(prev.ownedBusinesses ?? {}), [bizId]: { ...b, isOpen: !b.isOpen } },
      };
    });
  }, []);

  const handleBizPriceMult = useCallback((bizId: string, mult: number) => {
    setGame((prev) => {
      const b = prev.ownedBusinesses?.[bizId];
      if (!b) return prev;
      return {
        ...prev,
        ownedBusinesses: { ...(prev.ownedBusinesses ?? {}), [bizId]: { ...b, priceMultiplier: mult } },
      };
    });
  }, []);

  const handleBizHire = useCallback((bizId: string, emp: HiredEmployee) => {
    audioRef.current?.playSfx('success');
    setGame((prev) => {
      const b = prev.ownedBusinesses?.[bizId];
      if (!b || b.employees.some((e) => e.id === emp.id)) return prev;
      return {
        ...prev,
        ownedBusinesses: { ...(prev.ownedBusinesses ?? {}), [bizId]: { ...b, employees: [...b.employees, emp] } },
      };
    });
  }, []);

  const handleBizFire = useCallback((bizId: string, empId: string) => {
    audioRef.current?.playSfx('click');
    setGame((prev) => {
      const b = prev.ownedBusinesses?.[bizId];
      if (!b) return prev;
      return {
        ...prev,
        ownedBusinesses: {
          ...(prev.ownedBusinesses ?? {}),
          [bizId]: { ...b, employees: b.employees.filter((e) => e.id !== empId) },
        },
      };
    });
  }, []);

  const handleBizUpgrade = useCallback(
    (bizId: string, costEgp: number) => {
      const curr = gameRef.current;
      if (!isMoneyUnlimited(curr) && curr.money < costEgp) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('success');
      setGame((prev) => {
        const b = prev.ownedBusinesses?.[bizId];
        if (!b || b.level >= 3) return prev;
        const nextState: GameState = {
          ...prev,
          money: isMoneyUnlimited(prev) ? prev.money : prev.money - costEgp,
          ownedBusinesses: {
            ...(prev.ownedBusinesses ?? {}),
            [bizId]: { ...b, level: b.level + 1, totalExpenses: b.totalExpenses + costEgp },
          },
          transactions: appendTx(prev, 'business_exp', -costEgp, `تطوير محل تجاري`, `Shop Upgrade`),
        };
        saveToDisk(nextState, true);
        return nextState;
      });
    },
    [saveToDisk, showToast]
  );

  // Objective helper
  const activeJob = game.jobs.find((j) => j.id === game.activeJobId);
  const objectiveText = useMemo(() => {
    if (game.needs.hunger < 25) return lang === 'ar-eg' ? 'اطبخ أكلة في البيت' : 'Cook food at home';
    if (game.needs.thirst < 25) return lang === 'ar-eg' ? 'اشرب من قهوة المعلم' : 'Get a drink at Ahwa';
    if (activeJob && !activeJob.completed) {
      return lang === 'ar-eg' ? `صلّح: ${activeJob.titleAr}` : `Repair: ${activeJob.titleEn}`;
    }
    return lang === 'ar-eg' ? 'اتمشّى في الشارع أو جدّد بيتك من اطلب ده' : 'Explore the street or upgrade home';
  }, [game.needs.hunger, game.needs.thirst, activeJob, lang]);

  const showTouchJoystick =
    game.settings.controlScheme === 'touch' ||
    (game.settings.controlScheme === 'auto' &&
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0));

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#081221]">
      {/* Isolated WebGL 3D Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Title Screen */}
      {screen === 'title' && activeModal !== 'settings' && (
        <TitleScreen
          lang={lang}
          hasSave={hasSaveFile}
          onContinue={() => {
            audioRef.current?.unlock();
            audioRef.current?.playSfx('click');
            setScreen('playing');
          }}
          onStartNew={(mode) => {
            audioRef.current?.unlock();
            audioRef.current?.playSfx('click');
            const fresh = createFreshState(mode, game.settings);
            setGame(fresh);
            saveToDisk(fresh, true);
            engineRef.current?.teleportPlayer(fresh.playerPos.x, fresh.playerPos.z, fresh.playerPos.yaw);
            setScreen('playing');
          }}
          onOpenSettings={() => setActiveModal('settings')}
          onToggleLanguage={() =>
            setGame((p) => ({
              ...p,
              settings: { ...p.settings, language: p.settings.language === 'ar-eg' ? 'en' : 'ar-eg' },
            }))
          }
        />
      )}

      {/* Active Gameplay HUD */}
      {screen === 'playing' && activeModal !== 'workbench' && (
        <GameHUD
          lang={lang}
          mode={game.mode}
          money={game.money}
          zone={game.zone}
          needs={game.needs}
          time={game.time}
          weather={game.weather}
          temperature={game.temperature}
          objectiveText={objectiveText}
          cameraView={game.settings.cameraView}
          muted={game.settings.muted}
          interactPrompt={activeModal === 'none' ? interactPrompt : null}
          showTouchJoystick={showTouchJoystick}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          isDriving={Boolean(game.activeVehicleId)}
          drivingSpeedKmh={driveSpeedKmh}
          activeVehicleName={(() => {
            const v = game.ownedVehicles.find((x) => x.id === game.activeVehicleId);
            const cat = v ? VEHICLE_BY_ID[v.catalogId] : null;
            return cat ? (isRtl ? `${cat.brandAr} ${cat.modelAr}` : `${cat.brandEn} ${cat.modelEn}`) : undefined;
          })()}
          taxiRide={taxiRide}
          waypoint={game.waypoint}
          waypointDistanceM={
            game.waypoint ? Math.hypot(game.waypoint.x - game.playerPos.x, game.waypoint.z - game.playerPos.z) : null
          }
          onExitVehicle={handleExitVehicle}
          onBoardTaxi={() => engineRef.current?.boardTaxi()}
          onCancelTaxi={handleCancelTaxi}
          onOpenMap={() => {
            audioRef.current?.playSfx('click');
            setMapInitialTab('map');
            setActiveModal('map_taxi');
          }}
          onJoystickMove={(x, y) => engineRef.current?.setJoystick(x, y)}
          onInteract={() => engineRef.current?.triggerNearestInteraction()}
          onOpenCoffee={() => {
            audioRef.current?.playSfx('click');
            setActiveModal('coffee');
          }}
          onOpenPhone={() => {
            audioRef.current?.playSfx('click');
            setActiveModal('phone');
          }}
          onOpenInventory={() => {
            audioRef.current?.playSfx('click');
            setActiveModal('inventory');
          }}
          onOpenStore={() => {
            audioRef.current?.playSfx('click');
            setActiveModal('store');
          }}
          onOpenPause={() => setActiveModal('pause')}
          onToggleCamera={() =>
            setGame((p) => ({
              ...p,
              settings: { ...p.settings, cameraView: p.settings.cameraView === 'first' ? 'third' : 'first' },
            }))
          }
          onToggleMute={() =>
            setGame((p) => ({ ...p, settings: { ...p.settings, muted: !p.settings.muted } }))
          }
          onQuickTravel={handleQuickTravel}
        />
      )}

      {/* Vehicle-specific Android Landscape Driving Controls (Bicycle / Motorcycle / Car) */}
      {screen === 'playing' && activeModal === 'none' && game.activeVehicleId && driveTelemetry && (
        <DrivingControlsHUD
          lang={lang}
          telemetry={driveTelemetry}
          onDriveInput={(patch) => engineRef.current?.setDriveInput(patch)}
          onToggleEngine={() => engineRef.current?.toggleEngine()}
          onToggleHeadlights={() => engineRef.current?.toggleHeadlights()}
          onSetTurnSignal={(dir) => engineRef.current?.setTurnSignal(dir)}
          onToggleReverse={() => engineRef.current?.toggleReverseGear()}
          onHorn={() => engineRef.current?.honkHorn()}
          onCycleCamera={() => engineRef.current?.cycleVehicleCamera()}
          onExit={handleExitVehicle}
        />
      )}

      {/* Manual 3D Repair Workbench Overlay */}
      {screen === 'playing' && activeModal === 'workbench' && (
        <RepairWorkbenchHUD
          lang={lang}
          activeTool={activeTool}
          radioState={game.radioRepair}
          activeJob={activeJob}
          hoveredPart={hoveredPart}
          inventory={game.inventory}
          multimeterReading={multimeterReading}
          multimeterMode={multimeterMode}
          multimeterTelemetry={multimeterTelemetry}
          feedbackMsg={benchFeedback}
          isFirstRepairTutorial={isFirstRepairTutorial}
          tutorialStep={firstRepairStep}
          optionalToolTip={optionalToolTip}
          onDismissToolTip={() => setOptionalToolTip(null)}
          onReplayVoice={() => {
            if (firstRepairStep) {
              audioRef.current?.speakLine(
                lang === 'ar-eg' ? firstRepairStep.voiceAr : firstRepairStep.voiceEn,
                lang
              );
            }
          }}
          onSelectTool={(tool) => {
            audioRef.current?.playSfx('click');
            setActiveTool(tool);
            engineRef.current?.syncDockToolSelection(tool);
            if (tool === 'multimeter') {
              setBenchFeedback(
                lang === 'ar-eg'
                  ? 'اسحب السلك الأحمر (+) والأسود (-) بإصبعك ولمّس النقط النحاسية المنورة.'
                  : 'Drag the Red (+) & Black (-) 3D probes onto the glowing metal pads.'
              );
            }
            // After the first repair mission, never force a full tutorial modal!
            // Show only a short optional non-blocking tip the very first time a brand-new tool is selected.
            if (game.firstRepairTutorialCompleted) {
              const seen = game.seenRepairTools ?? [];
              if (!seen.includes(tool)) {
                const tutId = mapToolToTutorialId(tool);
                const def = tutId ? TOOL_TUTORIALS.find((x) => x.id === tutId) : undefined;
                setGame((prev) => {
                  const nextSeen = Array.from(new Set([...(prev.seenRepairTools ?? []), tool]));
                  const nextState = { ...prev, seenRepairTools: nextSeen };
                  saveToDisk(nextState, false);
                  return nextState;
                });
                if (def && (tool === 'flathead' || tool === 'tweezers')) {
                  setOptionalToolTip({
                    tool,
                    titleAr: def.nameAr,
                    titleEn: def.nameEn,
                    textAr: def.whatAr,
                    textEn: def.whatEn,
                  });
                } else {
                  setOptionalToolTip(null);
                }
              }
            }
          }}
          onRotateLeft={() => engineRef.current?.rotateWorkbenchRadio(-0.45)}
          onRotateRight={() => engineRef.current?.rotateWorkbenchRadio(0.45)}
          onZoomIn={() => engineRef.current?.zoomWorkbenchRadio(-0.42)}
          onZoomOut={() => engineRef.current?.zoomWorkbenchRadio(0.42)}
          onResetCamera={() => engineRef.current?.resetWorkbenchCamera()}
          onSetMultimeterMode={(m) => {
            audioRef.current?.playSfx('click');
            setMultimeterMode(m);
            engineRef.current?.setMultimeterMode(m);
          }}
          onResetProbes={() => {
            audioRef.current?.playSfx('click');
            engineRef.current?.resetMultimeterProbes();
          }}
          onFlip={() => {
            audioRef.current?.playSfx('cover');
            setHasInspectedRadioBack(true);
            engineRef.current?.flipWorkbenchRadio();
          }}
          onTestPower={handleTestPower}
          onCompleteJob={handleCompleteJob}
          onOpenTutorial={(toolId) => {
            setTutorialToolId(toolId);
            setTutorialReturnModal('workbench');
            setActiveModal('tutorials');
          }}
          handToolTel={handToolTel}
          onTwistStart={(dir) => engineRef.current?.setToolTwistDirection(dir)}
          onTwistStop={() => engineRef.current?.setToolTwistDirection(0)}
          onToggleSqueeze={() => {
            audioRef.current?.playSfx('click');
            engineRef.current?.toggleToolSqueeze();
          }}
          onManualAction={() => engineRef.current?.triggerManualToolAction()}
          onPutBackTool={() => {
            audioRef.current?.playSfx('click');
            engineRef.current?.putBackWorkbenchTool();
          }}
          onPickUpTray={() => {
            audioRef.current?.playSfx('click');
            engineRef.current?.pickUpWorkbenchTool('parts_tray');
          }}
          onExit={() => {
            setOptionalToolTip(null);
            engineRef.current?.putBackWorkbenchTool();
            setActiveModal('none');
          }}
        />
      )}

      {/* Connected Modals */}
      {activeModal === 'coffee' && (
        <CoffeeShopModal
          lang={lang}
          mode={game.mode}
          money={game.money}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          onBuyDrink={(d) => handlePurchase(d, 1)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'store' && (
        <StoreModal
          lang={lang}
          mode={game.mode}
          money={game.money}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          ownedFurnitureIds={game.placedFurniture.map((f) => f.itemId)}
          onBuy={handlePurchase}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'inventory' && (
        <InventoryModal
          lang={lang}
          inventory={game.inventory}
          placedFurniture={game.placedFurniture}
          onConsumeItem={handleConsumeItem}
          onRepairTool={handleRepairTool}
          onToggleFurniture={handleToggleFurniture}
          onDiscardSpoiled={(id) => handleDiscardSpoiled('inventory', id)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'fridge_storage' && (
        <FridgeStorageModal
          lang={lang}
          inventory={game.inventory}
          fridgeStorage={game.fridgeStorage}
          onMoveToFridge={handleMoveToFridge}
          onMoveToInventory={handleMoveToInventory}
          onDiscardSpoiled={handleDiscardSpoiled}
          onOpenKitchen={() => setActiveModal('kitchen')}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'kitchen' && (
        <KitchenModal
          lang={lang}
          inventory={game.inventory}
          onCookAndEat={handleCookAndEat}
          onOpenStore={() => setActiveModal('store')}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'clothing' && (
        <ClothingStoreModal
          lang={lang}
          mode={isMoneyUnlimited(game) ? 'sandbox' : 'career'}
          money={game.money}
          appearance={game.appearance}
          onSelectOrBuy={handleClothingSelectOrBuy}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'barber' && (
        <BarbershopModal
          lang={lang}
          mode={isMoneyUnlimited(game) ? 'sandbox' : 'career'}
          money={game.money}
          appearance={game.appearance}
          onSelectHair={handleSelectHair}
          onSelectBeard={handleSelectBeard}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'restaurant' && (
        <RestaurantModal
          lang={lang}
          mode={isMoneyUnlimited(game) ? 'sandbox' : 'career'}
          money={game.money}
          onBuyMeal={(item) => handlePurchase(item, 1)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'vehicles_app' && (
        <VehiclesAppModal
          lang={lang}
          mode={isMoneyUnlimited(game) ? 'sandbox' : 'career'}
          money={game.money}
          ownedVehicles={game.ownedVehicles}
          onBuyVehicle={handleBuyVehicle}
          onRetrieveVehicle={handleRetrieveVehicle}
          onStoreInGarage={handleStoreInGarage}
          onOpenGarage={(id) => {
            setGarageVehicleId(id);
            setActiveModal('garage');
          }}
          onSellVehicle={handleSellVehicle}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'garage' && (
        <GarageModal
          lang={lang}
          mode={isMoneyUnlimited(game) ? 'sandbox' : 'career'}
          money={game.money}
          ownedVehicles={game.ownedVehicles}
          selectedVehicleId={garageVehicleId}
          onSelectVehicle={(id) => setGarageVehicleId(id)}
          onRepairVehicle={handleRepairVehicle}
          onRefuelVehicle={handleRefuelVehicle}
          onPaintVehicle={handlePaintVehicle}
          onWheelChange={handleWheelChange}
          onUpgradePerf={handleUpgradeVehiclePerf}
          onSellVehicle={handleSellVehicle}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'map_taxi' && (
        <CityMapModal
          lang={lang}
          mode={isMoneyUnlimited(game) ? 'sandbox' : 'career'}
          money={game.money}
          playerPos={{ x: game.playerPos.x, z: game.playerPos.z }}
          ownedVehicles={game.ownedVehicles}
          ownedProperties={game.ownedProperties ?? []}
          waypoint={game.waypoint}
          taxiRide={taxiRide}
          initialTab={mapInitialTab}
          onSetWaypoint={(wp) => setGame((p) => ({ ...p, waypoint: wp }))}
          onRequestTaxi={handleRequestTaxi}
          onCancelTaxi={handleCancelTaxi}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'tutorials' && (
        <ToolTutorialModal
          lang={lang}
          initialToolId={tutorialToolId}
          completedTutorials={game.completedTutorials}
          onComplete={(id) => {
            setGame((prev) => {
              if (prev.completedTutorials.includes(id)) return prev;
              const nextState = { ...prev, completedTutorials: [...prev.completedTutorials, id] };
              saveToDisk(nextState, true);
              return nextState;
            });
          }}
          onClose={() => setActiveModal(tutorialReturnModal)}
        />
      )}

      {activeModal === 'phone' && (
        <PhoneModal
          lang={lang}
          mode={game.mode}
          money={game.money}
          time={game.time}
          weather={game.weather}
          temperature={game.temperature}
          wallpaperId={game.settings.wallpaperId}
          notifications={game.notifications}
          jobs={game.jobs}
          activeJobId={game.activeJobId}
          workshopLevel={game.workshopLevel}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          gymMembership={game.gymMembership ?? null}
          activeEmployment={game.activeEmployment ?? null}
          onOpenGymStatus={() => {
            const defaultGym =
              BUSINESS_CATALOG.find((b) => b.interiorType === 'gym' || b.buildingKind === 'gym') ?? BUSINESS_CATALOG[0];
            setActiveGymBizId(game.gymMembership?.gymBusinessId ?? defaultGym.id);
            setActiveGymEqId(null);
            setActiveModal('gym_modal');
          }}
          onUpgradeWorkshop={handleUpgradeWorkshop}
          onSelectJob={(jobId) => {
            setGame((p) => ({ ...p, activeJobId: jobId, radioRepair: createInitialRadioRepairState() }));
            setActiveModal('none');
            handleQuickTravel('workshop');
          }}
          onOpenStore={() => setActiveModal('store')}
          onOpenInventory={() => setActiveModal('inventory')}
          onOpenVehicles={() => setActiveModal('vehicles_app')}
          onOpenMapTaxi={() => {
            setMapInitialTab('taxi');
            setActiveModal('map_taxi');
          }}
          onOpenBuyAny={() => setActiveModal('buyany')}
          onOpenSellAny={() => setActiveModal('sellany')}
          onOpenShopDirectory={() => {
            setActiveShopId(null);
            setActiveModal('shop_directory');
          }}
          onOpenBusinessManager={() => setActiveModal('business_manager')}
          onOpenWalletHistory={() => setActiveModal('wallet_history')}
          onOpenBankApp={() => {
            setBankInitialTab('overview');
            setActiveModal('bank_app');
          }}
          onOpenAtmLocator={() => {
            setBankInitialTab('atm_locator');
            setActiveModal('bank_app');
          }}
          onOpenJobFinder={() => setActiveModal('job_finder')}
          onOpenServicesDirectory={() => setActiveModal('services_directory')}
          onOpenTutorials={() => {
            setTutorialToolId(undefined);
            setTutorialReturnModal('phone');
            setActiveModal('tutorials');
          }}
          onOpenSettings={() => setActiveModal('settings')}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'npc_dialog' && activeNpcId && ALL_NPC_BY_ID[activeNpcId] && (
        <NpcInteractModal
          lang={lang}
          npc={ALL_NPC_BY_ID[activeNpcId]}
          money={game.money}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          day={game.time.day}
          relation={game.npcRelations?.[activeNpcId] ?? { affinity: 10, chats: 0, tasksDone: 0, lastTalkDay: game.time.day }}
          activeTask={game.activeNpcTask ?? null}
          hiredBusinessIds={game.hiredBusinessIds ?? []}
          onApplyForJob={(bizId) => {
            const b = BUSINESS_BY_ID[bizId];
            if (b) handleApplyForJob(b);
          }}
          onOpenBankApp={() => {
            setBankInitialTab('overview');
            setActiveModal('bank_app');
          }}
          onChatBoost={handleNpcChatBoost}
          onSetWaypoint={(wp) => {
            setGame((p) => ({ ...p, waypoint: wp }));
            showToast(lang === 'ar-eg' ? `تم تحديد الاتجاه: ${wp.labelAr}` : `Waypoint set: ${wp.labelEn}`);
          }}
          onBuyFromNpc={handleBuyFromNpc}
          onAcceptTask={handleAcceptNpcTask}
          onCompleteTask={handleCompleteNpcTask}
          onOpenBusiness={(bizId) => {
            setActiveShopId(bizId);
            setActiveModal('shop_directory');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'shop_directory' && (
        <ShopDirectoryModal
          lang={lang}
          money={game.money}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          hour={game.time.hour}
          initialBusinessId={activeShopId}
          shopStocks={game.shopStocks ?? {}}
          ownedBusinesses={game.ownedBusinesses ?? {}}
          jobStats={game.jobStats ?? { currentBusinessId: null, shiftsCompleted: 0, hoursWorked: 0, totalEarned: 0, lastShiftPay: 0 }}
          reputation={game.reputation}
          fitnessLevel={(game.fitness ?? DEFAULT_FITNESS_STATS).level}
          activeEmployment={game.activeEmployment ?? null}
          hiredBusinessIds={game.hiredBusinessIds ?? []}
          bankAccount={game.bankAccount ?? createEmptyBankAccount()}
          onBuyItem={handleShopBuyItem}
          onBuyItemWithCard={handleShopBuyItemWithCard}
          onApplyForJob={handleApplyForJob}
          onApplyForPosition={handleApplyForPosition}
          onResignJob={handleResignJob}
          onEnterInterior={handleEnterInterior}
          onCompleteJobShift={handleCompleteJobShift}
          onSetWaypoint={(wp) => {
            setGame((p) => ({ ...p, waypoint: wp }));
            setActiveModal('none');
            showToast(lang === 'ar-eg' ? `تم تحديد الاتجاه: ${wp.labelAr}` : `Waypoint set: ${wp.labelEn}`);
          }}
          onOpenBusinessManager={(bizId) => {
            setSelectedBusinessId(bizId);
            setActiveModal('business_manager');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'bank_app' && (
        <BankAppModal
          lang={lang}
          money={game.money}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          bankAccount={game.bankAccount ?? createEmptyBankAccount()}
          initialTab={bankInitialTab}
          onOpenAccount={handleOpenBankAccount}
          onDeposit={handleBankDeposit}
          onWithdraw={handleBankWithdraw}
          onTransfer={handleBankTransfer}
          onToggleFreeze={handleToggleCardFreeze}
          onChangePin={handleChangeCardPin}
          onSetWaypoint={(wp) => {
            setGame((p) => ({ ...p, waypoint: wp }));
            setActiveModal('none');
            showToast(lang === 'ar-eg' ? `تم تحديد ماكينة الصراف: ${wp.labelAr}` : `ATM pinned: ${wp.labelEn}`);
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'atm_modal' && (
        <AtmModal
          lang={lang}
          atm={ATM_BY_ID[activeAtmId ?? ATM_LOCATIONS[0].id] ?? ATM_LOCATIONS[0]}
          money={game.money}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          bankAccount={game.bankAccount ?? createEmptyBankAccount()}
          onDeposit={handleBankDeposit}
          onWithdraw={handleBankWithdraw}
          onOpenBankApp={() => {
            setBankInitialTab('overview');
            setActiveModal('bank_app');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'job_finder' && (
        <JobFinderModal
          lang={lang}
          reputation={game.reputation}
          hiredBusinessIds={game.hiredBusinessIds ?? []}
          onApplyForJob={handleApplyForJob}
          onStartJobAtBusiness={(biz) => {
            setActiveShopId(biz.id);
            setActiveModal('shop_directory');
          }}
          onSetWaypoint={(wp) => {
            setGame((p) => ({ ...p, waypoint: wp }));
            setActiveModal('none');
            showToast(lang === 'ar-eg' ? `تم تحديد مقر العمل: ${wp.labelAr}` : `Workplace pinned: ${wp.labelEn}`);
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'gym_modal' && (
        <GymModal
          lang={lang}
          gymBiz={
            (activeGymBizId && BUSINESS_BY_ID[activeGymBizId]) ||
            BUSINESS_CATALOG.find((b) => b.interiorType === 'gym' || b.buildingKind === 'gym') ||
            BUSINESS_CATALOG[0]
          }
          initialEquipmentId={activeGymEqId}
          money={game.money}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          bankAccount={game.bankAccount ?? createEmptyBankAccount()}
          time={game.time}
          energy={game.needs.energy}
          thirst={game.needs.thirst}
          membership={game.gymMembership ?? null}
          fitness={game.fitness ?? DEFAULT_FITNESS_STATS}
          workouts={game.gymWorkouts ?? []}
          onBuyMembership={handleBuyGymMembership}
          onCompleteWorkout={handleCompleteGymWorkout}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'services_directory' && (
        <CityServicesDirectoryModal
          lang={lang}
          hour={game.time.hour}
          onSetWaypoint={(wp) => {
            setGame((p) => ({ ...p, waypoint: wp }));
            setActiveModal('none');
            showToast(lang === 'ar-eg' ? `تم تحديد المكان: ${wp.labelAr}` : `Pinned: ${wp.labelEn}`);
          }}
          onEnterInterior={handleEnterInterior}
          onOpenBankApp={() => {
            setBankInitialTab('overview');
            setActiveModal('bank_app');
          }}
          onOpenAtm={(atmId) => {
            setActiveAtmId(atmId);
            setActiveModal('atm_modal');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {(activeModal === 'buyany' || activeModal === 'sellany') && (
        <RealEstateAppsModal
          lang={lang}
          appMode={activeModal === 'sellany' ? 'sellany' : 'buyany'}
          money={game.money}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          ownedProperties={game.ownedProperties ?? []}
          propertyListings={game.propertyListings ?? []}
          soldPropertyIds={game.soldPropertyIds ?? []}
          onSwitchApp={(m) => setActiveModal(m)}
          onBuyProperty={handleBuyProperty}
          onPublishListing={handlePublishListing}
          onAcceptOffer={handleAcceptPropertyOffer}
          onRejectOffer={handleRejectPropertyOffer}
          onSimulateNewOffer={handleSimulateNewOffer}
          onSetWaypoint={(wp) => {
            setGame((p) => ({ ...p, waypoint: wp }));
            setActiveModal('none');
            showToast(lang === 'ar-eg' ? `تم تحديد العقار على الخريطة: ${wp.labelAr}` : `Property pinned: ${wp.labelEn}`);
          }}
          onOpenBusinessManager={(bizId) => {
            setSelectedBusinessId(bizId);
            setActiveModal('business_manager');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'business_manager' && (
        <BusinessManagerModal
          lang={lang}
          money={game.money}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          ownedBusinesses={game.ownedBusinesses ?? {}}
          selectedBusinessId={selectedBusinessId}
          onSelectBusiness={(id) => setSelectedBusinessId(id)}
          onRestock={handleBizRestock}
          onUpdatePriceMult={handleBizPriceMult}
          onToggleOpen={handleBizToggleOpen}
          onHireEmployee={handleBizHire}
          onFireEmployee={handleBizFire}
          onUpgradeShop={handleBizUpgrade}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'wallet_history' && (
        <WalletHistoryModal
          lang={lang}
          money={game.money}
          isUnlimitedMoney={isMoneyUnlimited(game)}
          transactions={game.transactions ?? []}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          mode={game.mode}
          settings={game.settings}
          onChange={(next) => setGame((p) => ({ ...p, settings: next }))}
          onResetSave={() => {
            localStorage.removeItem(SAVE_KEY);
            const fresh = createFreshState('career');
            setGame(fresh);
            setHasSaveFile(false);
            setActiveModal('none');
            setScreen('title');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'pause' && (
        <PauseModal
          lang={lang}
          reputation={game.reputation}
          jobsCompleted={game.jobsCompleted}
          onResume={() => setActiveModal('none')}
          onSave={() => saveToDisk(game, false)}
          onQuickTravel={handleQuickTravel}
          onOpenSettings={() => setActiveModal('settings')}
          onMainMenu={() => {
            saveToDisk(game, true);
            setActiveModal('none');
            setScreen('title');
          }}
        />
      )}

      {/* Toast Notification Banner */}
      {toast && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl bg-[#0b182d]/95 border-2 border-[#f5a623] text-[#fef3c7] text-xs sm:text-sm font-bold shadow-2xl pointer-events-none max-w-[90vw] text-center"
        >
          {toast}
        </div>
      )}

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator lang={lang} />

      {/* Landscape-Only Guard (shown strictly if device is physically held upright) */}
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="rotate-device-overlay fixed inset-0 z-[100] bg-[#081221] flex-col items-center justify-center gap-4 p-6 text-center"
      >
        <MefakBrandLogo size="lg" />
        <h2 className="text-xl font-extrabold text-[#fef3c7]">
          {isRtl ? 'لف الموبايل بالعرض للعب' : 'Rotate Device to Landscape'}
        </h2>
        <p className="text-xs text-[#cbd5e1] max-w-xs leading-relaxed">
          {isRtl
            ? 'لعبة مِفَك مصممة للشاشة العرضية (Landscape) بالكامل عشان تشوف المدينة والورشة والتحكم بوضوح.'
            : 'MEFAK is designed strictly for full-screen landscape play on phones and tablets.'}
        </p>
        <button
          type="button"
          onClick={async () => {
            try {
              await document.documentElement.requestFullscreen?.();
              const orient = window.screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
              await orient?.lock?.('landscape');
            } catch {
              // User can still physically rotate device
            }
          }}
          className="min-h-[44px] px-5 rounded-xl bg-[#f5a623] text-[#0a1628] text-sm font-extrabold cursor-pointer"
        >
          {isRtl ? 'افتح بالعرض (ملء الشاشة)' : 'Lock Landscape Fullscreen'}
        </button>
      </div>
    </div>
  );
}
