import { RadioRepairState, RepairDeviceType, RepairJob } from '../types';

export function createInitialRadioRepairState(): RadioRepairState {
  return {
    screwsRemoved: [false, false, false, false],
    backCoverRemoved: false,
    batteryCoverRemoved: false,
    wiresDisconnected: {
      red: false,
      black: false,
      yellow: false,
    },
    antennaRemoved: false,
    batteryRemoved: false,
    speakerRemoved: false,
    pcbRemoved: false,
    inspectedFault: false,
    testedWithMultimeter: false,
    capacitorReplaced: false,
    testedPowerOn: false,
    radioPoweredOn: false,
  };
}

interface CustomerSeed {
  ar: string;
  en: string;
}

const CUSTOMERS: CustomerSeed[] = [
  { ar: 'الحاج حسين', en: 'Hag Hussein' },
  { ar: 'أم كريم', en: 'Om Karim' },
  { ar: 'الأسطى سعيد', en: 'Osta Saeed' },
  { ar: 'عم شعبان', en: 'Amm Shaaban' },
  { ar: 'أستاذ طارق', en: 'Mr. Tarek' },
  { ar: 'مدام نادية', en: 'Mrs. Nadia' },
  { ar: 'يوسف الكهربائي', en: 'Youssef' },
  { ar: 'الباشمهندس مروان', en: 'Eng. Marwan' },
  { ar: 'أبو مازن', en: 'Abu Mazen' },
  { ar: 'خالتو هدى', en: 'Aunt Hoda' },
];

interface DeviceFaultTemplate {
  deviceType: RepairDeviceType;
  key: string;
  titleAr: string;
  titleEn: string;
  complaintAr: string;
  complaintEn: string;
  faultAr: string;
  faultEn: string;
  hintAr: string;
  hintEn: string;
  baseReward: number;
  rep: number;
  difficulty: 1 | 2 | 3;
}

const FAULT_POOL: DeviceFaultTemplate[] = [
  // Vintage Radio
  {
    deviceType: 'vintage_radio',
    key: 'radio_cap_dead',
    titleAr: 'راديو قديم قاطع صوت',
    titleEn: 'Vintage Radio — No Sound',
    complaintAr: 'الراديو بتاع أبويا فصل فجأة ومش بيطلع غير وش خفيف. شوفهولي يا أسطى!',
    complaintEn: "My father's old radio suddenly died and only buzzes. Can you fix it?",
    faultAr: 'مكثف تنعيم 1000µF تالف على البوردة الخضراء',
    faultEn: 'Blown 1000µF filter capacitor on the green PCB',
    hintAr: 'مفك ← غطاء ← زرادية ← أفوميتر ← كاوية لحام',
    hintEn: 'Screwdriver → Cover → Pliers → Multimeter → Soldering Iron',
    baseReward: 240,
    rep: 18,
    difficulty: 1,
  },
  {
    deviceType: 'vintage_radio',
    key: 'radio_hum_swollen',
    titleAr: 'راديو المطبخ بيقطع وبيزنّ',
    titleEn: 'Kitchen Radio — Hum & Static',
    complaintAr: 'كل ما أسمع إذاعة القرآن الصبح يعمل صوت زنة ويطفي.',
    complaintEn: 'Every morning it hums loudly and cuts out after a minute.',
    faultAr: 'مكثف باور منتفخ يحتاج قياس وتغيير',
    faultEn: 'Swollen power capacitor needs testing & replacement',
    hintAr: 'افحص بالأفوميتر قبل ما تغيّر المكثف',
    hintEn: 'Verify the shorted cap with multimeter before soldering',
    baseReward: 320,
    rep: 25,
    difficulty: 2,
  },
  {
    deviceType: 'vintage_radio',
    key: 'radio_ahwa_burnt',
    titleAr: 'راديو القهوة الكلاسيك',
    titleEn: 'Ahwa Classic Portable Radio',
    complaintAr: 'الراديو ده روح القهوة.. عايزه يرجع يصدح زي زمان!',
    complaintEn: 'This radio is the soul of the coffee shop. Bring it back to life!',
    faultAr: 'مكثف دخل محروق بالكامل — فك واختبر ولحّم',
    faultEn: 'Burned input capacitor — disassemble, test & solder',
    hintAr: 'فصل كل الأسلاك قبل ما ترفع البوردة',
    hintEn: 'Disconnect all 3 wires before lifting the PCB',
    baseReward: 420,
    rep: 35,
    difficulty: 3,
  },
  // Smartphone
  {
    deviceType: 'smartphone',
    key: 'phone_charge_cap',
    titleAr: 'موبايل بيفصل عند الشحن',
    titleEn: 'Smartphone — Charging Fault',
    complaintAr: 'الشاحن راكب والموبايل بيسخن ومش بيزيد ولا في المية!',
    complaintEn: 'Phone gets hot on the charger and refuses to gain battery!',
    faultAr: 'مكثف حماية دائرة الشحن عامل قفلة',
    faultEn: 'Shorted charging protection capacitor on mainboard',
    hintAr: 'مفك دقيق ← أفوميتر ← كاوية ومكثف جديد',
    hintEn: 'Screwdriver → Multimeter → Soldering Iron & new cap',
    baseReward: 360,
    rep: 26,
    difficulty: 2,
  },
  {
    deviceType: 'smartphone',
    key: 'phone_speaker_buzz',
    titleAr: 'سماعة موبايل بتوشّش',
    titleEn: 'Smartphone — Audio Static',
    complaintAr: 'المكالمات صوتها بيخرخش ومش سامع الزباين.',
    complaintEn: 'Call audio crackles heavily during every conversation.',
    faultAr: 'عطل مكثف فلترة الصوت الداخلي',
    faultEn: 'Damaged audio filter capacitor near speaker rail',
    hintAr: 'استخدم الزرادية لفصل الكابلات برفق',
    hintEn: 'Use pliers gently when disconnecting internal leads',
    baseReward: 300,
    rep: 22,
    difficulty: 2,
  },
  // Headphones
  {
    deviceType: 'headphones',
    key: 'hp_left_dead',
    titleAr: 'سماعة هيدفون ناحية فاصلة',
    titleEn: 'Headphones — One Side Dead',
    complaintAr: 'الناحية الشمال قطعت صوت خالص بعد ما وقعت.',
    complaintEn: 'Left earcup went completely silent after a drop.',
    faultAr: 'لحام مفكوك ومكثف فصل تردد تالف',
    faultEn: 'Loose lead & blown crossover capacitor',
    hintAr: 'قيس بالأفوميتر وأعد اللحام بالكاوية',
    hintEn: 'Test continuity then resolder with iron',
    baseReward: 260,
    rep: 20,
    difficulty: 1,
  },
  // Game Controller
  {
    deviceType: 'game_controller',
    key: 'pad_power_drop',
    titleAr: 'دراع ألعاب بيفصل فجأة',
    titleEn: 'Game Controller — Power Drop',
    complaintAr: 'الدراع بيطفي وسط الجيم حتى والبطارية مليانة.',
    complaintEn: 'Controller shuts off mid-match even with a full battery.',
    faultAr: 'مكثف استقرار البطارية ضعيف ومحتاج تبديل',
    faultEn: 'Weak battery stabilization capacitor needs replacement',
    hintAr: 'فك المسامير وجرّب الباور بعد التقفيل',
    hintEn: 'Remove back screws, swap cap, reassemble & power test',
    baseReward: 340,
    rep: 24,
    difficulty: 2,
  },
  // Household Kettle
  {
    deviceType: 'electric_kettle',
    key: 'kettle_thermal_cap',
    titleAr: 'كاتل كهربا مش بيقوم',
    titleEn: 'Electric Kettle — Dead Switch',
    complaintAr: 'بدوس على الزرار ومفيش أي لمبة ولا تسخين.',
    complaintEn: 'Switch clicks but power indicator stays completely dead.',
    faultAr: 'مكثف دائرة التحكم في الباور محروق',
    faultEn: 'Burnt power control board capacitor',
    hintAr: 'اختبر القطعة الأول وبعدين غيّرها بالكاوية',
    hintEn: 'Probe first with multimeter, then solder replacement',
    baseReward: 290,
    rep: 22,
    difficulty: 1,
  },
];

export function generateProceduralJob(
  existingHistoryHashes: string[],
  sequenceNumber: number
): RepairJob {
  const used = new Set(existingHistoryHashes);
  // Build candidate combinations (fault + customer) not yet used
  const candidates: { tpl: DeviceFaultTemplate; cust: CustomerSeed; hash: string }[] = [];

  for (const tpl of FAULT_POOL) {
    for (const cust of CUSTOMERS) {
      const hash = `${tpl.key}__${cust.en.toLowerCase().replace(/\s+/g, '_')}`;
      if (!used.has(hash)) {
        candidates.push({ tpl, cust, hash });
      }
    }
  }

  // If the entire pool of 80 unique combinations was ever completed, expand with a fresh revision suffix
  const poolCycle = Math.floor(existingHistoryHashes.length / (FAULT_POOL.length * CUSTOMERS.length));
  let chosen: { tpl: DeviceFaultTemplate; cust: CustomerSeed; hash: string };
  if (candidates.length > 0) {
    chosen = candidates[Math.floor(Math.random() * candidates.length)];
  } else {
    const tpl = FAULT_POOL[sequenceNumber % FAULT_POOL.length];
    const cust = CUSTOMERS[(sequenceNumber * 3) % CUSTOMERS.length];
    chosen = { tpl, cust, hash: `${tpl.key}__${cust.en.toLowerCase().replace(/\s+/g, '_')}_rev${poolCycle}` };
  }

  const bonus = Math.min(180, sequenceNumber * 15);
  return {
    id: `job_gen_${Date.now()}_${sequenceNumber}`,
    hash: chosen.hash,
    deviceType: chosen.tpl.deviceType,
    customerAr: chosen.cust.ar,
    customerEn: chosen.cust.en,
    titleAr: poolCycle > 0 ? `${chosen.tpl.titleAr} (#${sequenceNumber})` : chosen.tpl.titleAr,
    titleEn: poolCycle > 0 ? `${chosen.tpl.titleEn} (#${sequenceNumber})` : chosen.tpl.titleEn,
    complaintAr: chosen.tpl.complaintAr,
    complaintEn: chosen.tpl.complaintEn,
    faultAr: chosen.tpl.faultAr,
    faultEn: chosen.tpl.faultEn,
    requiredToolHintAr: chosen.tpl.hintAr,
    requiredToolHintEn: chosen.tpl.hintEn,
    rewardEgp: chosen.tpl.baseReward + bonus,
    reputationReward: chosen.tpl.rep,
    difficulty: chosen.tpl.difficulty,
    completed: false,
  };
}

export function createInitialJobs(): RepairJob[] {
  const j1 = generateProceduralJob([], 1);
  const j2 = generateProceduralJob([j1.hash ?? ''], 2);
  const j3 = generateProceduralJob([j1.hash ?? '', j2.hash ?? ''], 3);
  return [
    {
      ...j1,
      id: 'job_radio_01',
      deviceType: 'vintage_radio',
      titleAr: 'راديو قديم قاطع صوت',
      titleEn: 'Vintage Radio — No Sound',
      customerAr: 'الحاج حسين',
      customerEn: 'Hag Hussein',
      complaintAr: 'الراديو بتاع أبويا فصل فجأة ومش بيطلع غير وش خفيف. شوفهولي يا أسطى!',
      complaintEn: "My father's old radio suddenly died and only buzzes. Can you fix it?",
      faultAr: 'مكثف تنعيم 1000µF تالف على البوردة الخضراء',
      faultEn: 'Blown 1000µF filter capacitor on the green PCB',
      rewardEgp: 240,
      reputationReward: 18,
      difficulty: 1,
      hash: 'radio_cap_dead__hag_hussein',
    },
    j2,
    j3,
  ];
}

export function isRadioReassembled(r: RadioRepairState): boolean {
  return (
    !r.backCoverRemoved &&
    !r.batteryCoverRemoved &&
    r.screwsRemoved.every((s) => !s) &&
    !r.wiresDisconnected.red &&
    !r.wiresDisconnected.black &&
    !r.wiresDisconnected.yellow &&
    !r.batteryRemoved &&
    !r.speakerRemoved &&
    !r.pcbRemoved &&
    !r.antennaRemoved
  );
}
