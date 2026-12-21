import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveModal,
  GameMode,
  GameNotification,
  GameSettings,
  GameState,
  InteractionPrompt,
  InventoryItem,
  PlayerZone,
  RecipeDef,
  RepairPartId,
  RepairTool,
  StoreItemDef,
  WeatherType,
} from './types';
import { ALL_ITEMS_BY_ID } from './data/catalog';
import { t } from './data/i18n';
import { createInitialJobs, createInitialRadioRepairState, isRadioReassembled } from './data/repairs';
import { MefakAudioEngine } from './game/audio';
import { MefakEngine } from './game/EngineController';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { CoffeeShopModal } from './components/CoffeeShopModal';
import { StoreModal } from './components/StoreModal';
import { InventoryModal } from './components/InventoryModal';
import { KitchenModal } from './components/KitchenModal';
import { PhoneModal } from './components/PhoneModal';
import { SettingsModal } from './components/SettingsModal';
import { PauseModal } from './components/PauseModal';
import { RepairWorkbenchHUD } from './components/RepairWorkbenchHUD';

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
};

function createStarterInventory(mode: GameMode): InventoryItem[] {
  const toolDur = 100;
  return [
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
}

function createFreshState(mode: GameMode, settingsOverride?: GameSettings): GameState {
  return {
    hasSave: true,
    mode,
    money: mode === 'sandbox' ? 999999 : 550,
    reputation: 10,
    jobsCompleted: 0,
    zone: 'street',
    playerPos: { x: 0.4, y: 0.16, z: 3.5, yaw: -Math.PI * 0.42 },
    needs: { hunger: 78, thirst: 74, energy: 86, tiredness: 18, health: 100 },
    inventory: createStarterInventory(mode),
    placedFurniture: [],
    time: { day: 1, month: 4, year: 2026, hour: 9, minute: 30 },
    weather: 'sunny',
    temperature: 26,
    settings: settingsOverride ? { ...settingsOverride } : { ...DEFAULT_SETTINGS },
    lights: { homeLiving: true, homeBedroom: true, homeKitchen: true, workshop: true },
    doors: { homeFront: true, workshopFront: true, fridge: false, cabinet: false, homeWindow: false },
    radioRepair: createInitialRadioRepairState(),
    activeJobId: 'job_radio_01',
    jobs: createInitialJobs(),
    workshopLevel: 1,
    notifications: [
      {
        id: 'welcome',
        titleAr: 'أهلاً بيك في مِفَك!',
        titleEn: 'Welcome to MEFAK!',
        bodyAr: 'عدّي على ورشة مِفَك عشان تبدأ تصليح راديو الحاج حسين.',
        bodyEn: "Head over to MEFAK Workshop to repair Hag Hussein's vintage radio.",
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
  };
}

function loadSavedState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.settings || !parsed.needs || !parsed.radioRepair) return null;
    const defaults = createFreshState(parsed.mode ?? 'career');
    return {
      ...defaults,
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
      needs: { ...defaults.needs, ...parsed.needs },
      lights: { ...defaults.lights, ...parsed.lights },
      doors: { ...defaults.doors, ...parsed.doors },
      workshopLevel: parsed.workshopLevel ?? 1,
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
  const [benchFeedback, setBenchFeedback] = useState<string>('');

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MefakEngine | null>(null);
  const audioRef = useRef<MefakAudioEngine | null>(null);
  const toastTimerRef = useRef<number>(0);

  // Latest ref so Three.js event callbacks always invoke fresh state logic
  const gameRef = useRef(game);
  gameRef.current = game;
  const activeToolRef = useRef(activeTool);
  activeToolRef.current = activeTool;

  const lang = game.settings.language;
  const isRtl = lang === 'ar-eg';

  // Keep <html lang & dir> synced with selected language
  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = isRtl ? 'ar' : 'en';
  }, [isRtl]);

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

  // Helper: deduct durability from a workshop tool (in career mode)
  const consumeToolDurability = useCallback((toolItemId: string, amount: number): boolean => {
    const curr = gameRef.current;
    if (curr.mode === 'sandbox') return true;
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

      // Screws 0..3
      if (partId.startsWith('screw_')) {
        const idx = Number(partId.split('_')[1]);
        if (tool !== 'screwdriver') {
          return say('اختار المفك الأول عشان تفك أو تربط المسامير!', 'Select the screwdriver first!', 'error');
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
        if (tool !== 'pliers' && tool !== 'soldering') {
          return say('اختار الزرادية عشان تفصل أو توصل السلك بأمان.', 'Select Pliers to safely disconnect/reconnect wires.', 'error');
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
          const capItem = curr.inventory.find((i) => i.id === 'part_capacitor');
          if (curr.mode !== 'sandbox' && (!capItem || capItem.quantity <= 0)) {
            return say('معندكش مكثف جديد! اطلب واحد من "اطلب ده".', 'No spare capacitor! Buy one from Otlob Da.', 'error');
          }
          if (!consumeToolDurability('tool_soldering', 8)) return;
          setGame((prev) => ({
            ...prev,
            inventory:
              prev.mode === 'sandbox'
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
          setActiveModal('kitchen');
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
      }
    );
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleRepairPartClick, handleInteractTrigger]);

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
    });
  }, [screen, activeModal, game.settings, game.lights, game.doors, game.placedFurniture, game.radioRepair, game.time.hour, game.time.minute, game.weather]);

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

  // In-game simulation clock, weather shifts & player needs decay
  useEffect(() => {
    if (screen !== 'playing' || activeModal === 'pause') return;
    const id = window.setInterval(() => {
      setGame((prev) => {
        let minute = prev.time.minute + 1.5;
        let hour = prev.time.hour;
        let day = prev.time.day;
        let weather: WeatherType = prev.weather;
        let temperature = prev.temperature;

        if (minute >= 60) {
          minute -= 60;
          hour += 1;
          if (hour >= 24) {
            hour = 0;
            day += 1;
          }
          // Gentle weather shift every few hours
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

        return {
          ...prev,
          time: { ...prev.time, day, hour, minute },
          weather,
          temperature,
          needs: { hunger, thirst, energy, tiredness, health },
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, activeModal]);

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
    else engineRef.current?.teleportPlayer(0.4, 3.5, -Math.PI * 0.42);
    setActiveModal('none');
  }, []);

  // Purchase handler (shared across Coffee Shop and "اطلب ده" Store)
  const handlePurchase = useCallback(
    (item: StoreItemDef, qty = 1) => {
      const total = item.priceEgp * qty;
      const curr = gameRef.current;
      if (curr.mode !== 'sandbox' && curr.money < total) {
        audioRef.current?.playSfx('error');
        showToast(t(curr.settings.language, 'notEnoughMoney'));
        return;
      }
      audioRef.current?.playSfx('coin');
      setGame((prev) => {
        const nextMoney = prev.mode === 'sandbox' ? prev.money : prev.money - total;
        const existing = prev.inventory.find((i) => i.id === item.id);
        let nextInv: InventoryItem[];
        if (existing) {
          nextInv = prev.inventory.map((i) =>
            i.id === item.id
              ? {
                  ...i,
                  quantity: i.quantity + qty,
                  durability: i.category === 'tools' ? 100 : i.durability,
                }
              : i
          );
        } else {
          nextInv = [
            ...prev.inventory,
            {
              id: item.id,
              category: item.invCategory,
              quantity: qty,
              durability: item.invCategory === 'tools' ? 100 : undefined,
              maxDurability: item.invCategory === 'tools' ? 100 : undefined,
            },
          ];
        }

        const nextFurn =
          item.invCategory === 'furniture' && item.furnitureSlot && item.furnitureZone
            ? [
                ...prev.placedFurniture.filter((f) => f.itemId !== item.id),
                { itemId: item.id, zone: item.furnitureZone, slotId: item.furnitureSlot, placed: true },
              ]
            : prev.placedFurniture;

        const nextState = { ...prev, money: nextMoney, inventory: nextInv, placedFurniture: nextFurn };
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

  // Consume food/drink/medkit
  const handleConsumeItem = useCallback(
    (itemId: string) => {
      const def = ALL_ITEMS_BY_ID[itemId];
      if (!def) return;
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
    [showToast]
  );

  // Cook Egyptian recipe (consumes real ingredients!)
  const handleCookAndEat = useCallback(
    (recipe: RecipeDef) => {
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
      if (curr.mode !== 'sandbox' && curr.money < fee) {
        audioRef.current?.playSfx('error');
        return showToast(t(curr.settings.language, 'notEnoughMoney'));
      }
      audioRef.current?.playSfx('success');
      setGame((prev) => ({
        ...prev,
        money: prev.mode === 'sandbox' ? prev.money : prev.money - fee,
        inventory: prev.inventory.map((i) => (i.id === itemId ? { ...i, durability: 100 } : i)),
      }));
      showToast(t(curr.settings.language, 'repairedTool'));
    },
    [showToast]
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
    if (curr.mode !== 'sandbox' && curr.money < cost) {
      audioRef.current?.playSfx('error');
      return showToast(t(curr.settings.language, 'notEnoughMoney'));
    }
    const nextLevel = curr.workshopLevel + 1;
    audioRef.current?.playSfx('coin');
    audioRef.current?.playSfx('success');
    setGame((prev) => {
      const nextState: GameState = {
        ...prev,
        money: prev.mode === 'sandbox' ? prev.money : prev.money - cost,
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

  // Complete job & pay out reward (with workshop level bonus)!
  const handleCompleteJob = useCallback(() => {
    const curr = gameRef.current;
    const job = curr.jobs.find((j) => j.id === curr.activeJobId);
    const baseReward = job ? job.rewardEgp : 240;
    const reward = Math.round(baseReward * (1 + (curr.workshopLevel - 1) * 0.2));
    const repGain = job ? job.reputationReward : 15;
    audioRef.current?.playSfx('coin');
    audioRef.current?.playSfx('success');

    setGame((prev) => {
      const nextJobs = prev.jobs.map((j) => (j.id === prev.activeJobId ? { ...j, completed: true } : j));
      const nextActive = nextJobs.find((j) => !j.completed)?.id ?? prev.activeJobId;
      const nextState: GameState = {
        ...prev,
        money: prev.mode === 'sandbox' ? prev.money : prev.money + reward,
        reputation: prev.reputation + repGain,
        jobsCompleted: prev.jobsCompleted + 1,
        jobs: nextJobs,
        activeJobId: nextActive,
        radioRepair: createInitialRadioRepairState(),
      };
      saveToDisk(nextState, true);
      return nextState;
    });
    setMultimeterReading('---');
    setActiveModal('none');
    showToast(
      lang === 'ar-eg'
        ? `مبروك يا معلم! قبضت ${reward} ج.م وزادت سمعتك!`
        : `Job complete! Earned ${reward} EGP & +${repGain} reputation!`,
      true
    );
    pushNotification('تم التسليم!', 'Job Delivered', `قبضت ${reward} ج.م من الزبون.`, `Collected ${reward} EGP from customer.`, 'repair');
  }, [lang, saveToDisk, showToast, pushNotification]);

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
          feedbackMsg={benchFeedback}
          onSelectTool={(tool) => {
            audioRef.current?.playSfx('click');
            setActiveTool(tool);
          }}
          onRotateLeft={() => engineRef.current?.rotateWorkbenchRadio(-0.45)}
          onRotateRight={() => engineRef.current?.rotateWorkbenchRadio(0.45)}
          onFlip={() => {
            audioRef.current?.playSfx('cover');
            engineRef.current?.flipWorkbenchRadio();
          }}
          onTestPower={handleTestPower}
          onCompleteJob={handleCompleteJob}
          onExit={() => setActiveModal('none')}
        />
      )}

      {/* Connected Modals */}
      {activeModal === 'coffee' && (
        <CoffeeShopModal
          lang={lang}
          mode={game.mode}
          money={game.money}
          onBuyDrink={(d) => handlePurchase(d, 1)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'store' && (
        <StoreModal
          lang={lang}
          mode={game.mode}
          money={game.money}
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
          onUpgradeWorkshop={handleUpgradeWorkshop}
          onSelectJob={(jobId) => {
            setGame((p) => ({ ...p, activeJobId: jobId, radioRepair: createInitialRadioRepairState() }));
            setActiveModal('none');
            handleQuickTravel('workshop');
          }}
          onOpenStore={() => setActiveModal('store')}
          onOpenInventory={() => setActiveModal('inventory')}
          onOpenSettings={() => setActiveModal('settings')}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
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
    </div>
  );
}
