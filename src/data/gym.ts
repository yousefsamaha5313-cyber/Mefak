import { FitnessStats, GameTime, GymMembershipState, GymPlanId, Language } from '../types';

export type GymEquipmentKind =
  | 'treadmill'
  | 'exercise_bike'
  | 'elliptical'
  | 'bench_press'
  | 'dumbbells'
  | 'barbell'
  | 'squat_rack'
  | 'cable_machine'
  | 'lat_pulldown'
  | 'leg_press'
  | 'leg_curl'
  | 'chest_press'
  | 'shoulder_press'
  | 'pullup_bar'
  | 'yoga_mat';

export interface GymPlanDef {
  id: GymPlanId;
  labelAr: string;
  labelEn: string;
  durationHours: number;
  priceEgp: number;
  badgeAr?: string;
  badgeEn?: string;
}

export const GYM_MEMBERSHIP_PLANS: GymPlanDef[] = [
  {
    id: '1h',
    labelAr: 'ساعة واحدة',
    labelEn: '1 Hour Pass',
    durationHours: 1,
    priceEgp: 30,
  },
  {
    id: '2h',
    labelAr: 'ساعتين',
    labelEn: '2 Hours Pass',
    durationHours: 2,
    priceEgp: 50,
  },
  {
    id: '1d',
    labelAr: 'يوم واحد (24 ساعة)',
    labelEn: '1 Day (24h)',
    durationHours: 24,
    priceEgp: 120,
    badgeAr: 'سريع',
    badgeEn: 'Quick',
  },
  {
    id: '2d',
    labelAr: 'يومين (48 ساعة)',
    labelEn: '2 Days (48h)',
    durationHours: 48,
    priceEgp: 210,
  },
  {
    id: 'monthly',
    labelAr: 'شهري (30 يوم)',
    labelEn: 'Monthly (30 Days)',
    durationHours: 30 * 24,
    priceEgp: 650,
    badgeAr: 'الأكثر طلباً',
    badgeEn: 'Popular',
  },
  {
    id: 'annual',
    labelAr: 'سنوي (365 يوم)',
    labelEn: 'Annual (365 Days)',
    durationHours: 365 * 24,
    priceEgp: 5200,
    badgeAr: 'توفير 33%',
    badgeEn: 'Save 33%',
  },
];

export function calculateCustomGymPlan(unit: 'hours' | 'days', rawQty: number): GymPlanDef {
  const qty = Math.max(1, Math.min(unit === 'hours' ? 72 : 365, Math.round(rawQty)));
  if (unit === 'hours') {
    const rate = qty >= 6 ? 20 : qty >= 3 ? 23 : 28;
    return {
      id: 'custom_hours',
      labelAr: `مدة مخصصة (${qty} ساعة)`,
      labelEn: `Custom (${qty}h)`,
      durationHours: qty,
      priceEgp: Math.max(25, Math.round(qty * rate)),
    };
  }
  const rate = qty >= 90 ? 16 : qty >= 30 ? 21 : qty >= 7 ? 55 : 95;
  return {
    id: 'custom_days',
    labelAr: `مدة مخصصة (${qty} يوم)`,
    labelEn: `Custom (${qty}d)`,
    durationHours: qty * 24,
    priceEgp: Math.max(90, Math.round(qty * rate)),
  };
}

export interface GymEquipmentRoutine {
  id: string;
  labelAr: string;
  labelEn: string;
  durationMin: number; // simulated workout minutes
  sessionSec: number;  // quick interactive animation seconds
  energyCost: number;
  thirstCost: number;
  healthGain: number;
  strengthGain: number;
  staminaGain: number;
  fitnessGain: number;
}

export interface GymEquipmentDef {
  id: GymEquipmentKind;
  nameAr: string;
  nameEn: string;
  zone: 'cardio' | 'strength' | 'functional';
  targetAr: string;
  targetEn: string;
  occupiedByDefault?: boolean;
  routines: GymEquipmentRoutine[];
}

export const GYM_EQUIPMENT_CATALOG: GymEquipmentDef[] = [
  {
    id: 'treadmill',
    nameAr: 'مشاية كهربائية (Treadmill)',
    nameEn: 'Treadmill',
    zone: 'cardio',
    targetAr: 'كارديو · لياقة وحرق دهون',
    targetEn: 'Cardio · Endurance & Burn',
    routines: [
      { id: 'walk', labelAr: 'مشي سريع (15 دقيقة)', labelEn: 'Brisk Walk (15m)', durationMin: 15, sessionSec: 4, energyCost: 6, thirstCost: 5, healthGain: 5, strengthGain: 0, staminaGain: 3, fitnessGain: 2 },
      { id: 'jog', labelAr: 'جري متوسط (25 دقيقة)', labelEn: 'Steady Jog (25m)', durationMin: 25, sessionSec: 5, energyCost: 11, thirstCost: 9, healthGain: 8, strengthGain: 1, staminaGain: 6, fitnessGain: 4 },
      { id: 'hiit', labelAr: 'سباق سرعات HIIT (30 دقيقة)', labelEn: 'HIIT Sprints (30m)', durationMin: 30, sessionSec: 6, energyCost: 16, thirstCost: 13, healthGain: 11, strengthGain: 2, staminaGain: 9, fitnessGain: 6 },
    ],
  },
  {
    id: 'exercise_bike',
    nameAr: 'عجلة تمرين ثابتة',
    nameEn: 'Exercise Bike',
    zone: 'cardio',
    targetAr: 'كارديو · رجلين ونَفَس',
    targetEn: 'Cardio · Legs & Stamina',
    routines: [
      { id: 'light', labelAr: 'تبديل خفيف (15 دقيقة)', labelEn: 'Light Ride (15m)', durationMin: 15, sessionSec: 4, energyCost: 6, thirstCost: 5, healthGain: 5, strengthGain: 1, staminaGain: 3, fitnessGain: 2 },
      { id: 'climb', labelAr: 'مقاومة مرتفعة (25 دقيقة)', labelEn: 'Hill Climb (25m)', durationMin: 25, sessionSec: 5, energyCost: 12, thirstCost: 9, healthGain: 8, strengthGain: 3, staminaGain: 6, fitnessGain: 4 },
    ],
  },
  {
    id: 'elliptical',
    nameAr: 'جهاز أوربتراك (Elliptical)',
    nameEn: 'Elliptical Trainer',
    zone: 'cardio',
    targetAr: 'جسم كامل · بدون ضغط على الركبة',
    targetEn: 'Full Body · Low Impact',
    occupiedByDefault: true,
    routines: [
      { id: 'flow', labelAr: 'إحماء متكامل (20 دقيقة)', labelEn: 'Full Flow (20m)', durationMin: 20, sessionSec: 4, energyCost: 9, thirstCost: 7, healthGain: 7, strengthGain: 1, staminaGain: 5, fitnessGain: 3 },
    ],
  },
  {
    id: 'bench_press',
    nameAr: 'بنش بار صدر (Bench Press)',
    nameEn: 'Bench Press Station',
    zone: 'strength',
    targetAr: 'صدر · كتف أمامي · تراي',
    targetEn: 'Chest · Front Delts · Triceps',
    routines: [
      { id: 'hypertrophy', labelAr: '3 مجموعات × 10 عدّات', labelEn: '3 Sets × 10 Reps', durationMin: 20, sessionSec: 5, energyCost: 12, thirstCost: 7, healthGain: 6, strengthGain: 6, staminaGain: 2, fitnessGain: 4 },
      { id: 'heavy', labelAr: 'أوزان ثقيلة (5 × 5)', labelEn: 'Heavy Strength (5 × 5)', durationMin: 30, sessionSec: 6, energyCost: 16, thirstCost: 10, healthGain: 8, strengthGain: 9, staminaGain: 3, fitnessGain: 6 },
    ],
  },
  {
    id: 'dumbbells',
    nameAr: 'دمبلز ورف أوزان حرّة',
    nameEn: 'Dumbbells & Rack',
    zone: 'strength',
    targetAr: 'ذراعين · كتف · صدر',
    targetEn: 'Arms · Shoulders · Chest',
    routines: [
      { id: 'curls', labelAr: 'بايسبس وكتف (20 دقيقة)', labelEn: 'Curls & Delts (20m)', durationMin: 20, sessionSec: 4, energyCost: 9, thirstCost: 6, healthGain: 5, strengthGain: 5, staminaGain: 2, fitnessGain: 3 },
      { id: 'upper', labelAr: 'جزء علوي شامل (30 دقيقة)', labelEn: 'Upper Body Circuit (30m)', durationMin: 30, sessionSec: 6, energyCost: 14, thirstCost: 9, healthGain: 8, strengthGain: 8, staminaGain: 4, fitnessGain: 5 },
    ],
  },
  {
    id: 'barbell',
    nameAr: 'بار أوليمبي وطارات أوزان',
    nameEn: 'Olympic Barbell & Plates',
    zone: 'strength',
    targetAr: 'قوة شاملة وظهر سفلي',
    targetEn: 'Total Power & Deadlift',
    routines: [
      { id: 'deadlift', labelAr: 'ديدليفت (4 × 6)', labelEn: 'Deadlifts (4 × 6)', durationMin: 25, sessionSec: 5, energyCost: 15, thirstCost: 9, healthGain: 7, strengthGain: 9, staminaGain: 3, fitnessGain: 5 },
    ],
  },
  {
    id: 'squat_rack',
    nameAr: 'قفص سكوات (Squat Rack)',
    nameEn: 'Squat Rack',
    zone: 'strength',
    targetAr: 'أرجل · أرداف · كور',
    targetEn: 'Quads · Glutes · Core',
    routines: [
      { id: 'squat', labelAr: 'سكوات متدرج (4 × 8)', labelEn: 'Barbell Squats (4 × 8)', durationMin: 25, sessionSec: 5, energyCost: 15, thirstCost: 10, healthGain: 8, strengthGain: 9, staminaGain: 4, fitnessGain: 6 },
    ],
  },
  {
    id: 'cable_machine',
    nameAr: 'جهاز كابل كروس أوفر',
    nameEn: 'Cable Crossover Machine',
    zone: 'strength',
    targetAr: 'صدر · ذراعين · كور',
    targetEn: 'Chest · Arms · Core',
    occupiedByDefault: true,
    routines: [
      { id: 'fly', labelAr: 'فلاي وتراي بالكابل (20 دقيقة)', labelEn: 'Cable Fly & Triceps (20m)', durationMin: 20, sessionSec: 5, energyCost: 10, thirstCost: 7, healthGain: 6, strengthGain: 6, staminaGain: 2, fitnessGain: 4 },
    ],
  },
  {
    id: 'lat_pulldown',
    nameAr: 'جهاز سحب ظهر علوي (Lat Pulldown)',
    nameEn: 'Lat Pulldown Machine',
    zone: 'strength',
    targetAr: 'عضلات الظهر والذراعين',
    targetEn: 'Lats · Upper Back',
    routines: [
      { id: 'wide', labelAr: 'سحب واسع وضيق (20 دقيقة)', labelEn: 'Wide & Close Pulls (20m)', durationMin: 20, sessionSec: 4, energyCost: 10, thirstCost: 6, healthGain: 6, strengthGain: 6, staminaGain: 2, fitnessGain: 4 },
    ],
  },
  {
    id: 'leg_press',
    nameAr: 'جهاز دفع أرجل (Leg Press)',
    nameEn: 'Leg Press Machine',
    zone: 'strength',
    targetAr: 'قوة الأرجل والفخذين',
    targetEn: 'Quadriceps · Calves',
    routines: [
      { id: 'press', labelAr: 'دفع أرجل (4 × 10)', labelEn: 'Leg Press (4 × 10)', durationMin: 22, sessionSec: 5, energyCost: 13, thirstCost: 8, healthGain: 7, strengthGain: 8, staminaGain: 3, fitnessGain: 5 },
    ],
  },
  {
    id: 'leg_curl',
    nameAr: 'جهاز رفرفة ولف أرجل',
    nameEn: 'Leg Extension & Curl',
    zone: 'strength',
    targetAr: 'أرجل أمامية وخلفية',
    targetEn: 'Quads & Hamstrings',
    routines: [
      { id: 'ext_curl', labelAr: 'أمامي وخلفي متبادل (18 دقيقة)', labelEn: 'Ext & Curl Superset (18m)', durationMin: 18, sessionSec: 4, energyCost: 9, thirstCost: 6, healthGain: 5, strengthGain: 5, staminaGain: 2, fitnessGain: 3 },
    ],
  },
  {
    id: 'chest_press',
    nameAr: 'جهاز ضغط صدر (Chest Press)',
    nameEn: 'Chest Press Machine',
    zone: 'strength',
    targetAr: 'صدر وتثبيت الكتف',
    targetEn: 'Chest & Stability',
    routines: [
      { id: 'machine_chest', labelAr: '3 مجموعات × 12 عدّة', labelEn: '3 Sets × 12 Reps', durationMin: 18, sessionSec: 4, energyCost: 10, thirstCost: 6, healthGain: 5, strengthGain: 6, staminaGain: 2, fitnessGain: 3 },
    ],
  },
  {
    id: 'shoulder_press',
    nameAr: 'جهاز ضغط كتف (Shoulder Press)',
    nameEn: 'Shoulder Press Machine',
    zone: 'strength',
    targetAr: 'أكتاف قوية وتوازن',
    targetEn: 'Shoulders & Overhead',
    routines: [
      { id: 'overhead', labelAr: 'ضغط كتف (3 × 10)', labelEn: 'Overhead Press (3 × 10)', durationMin: 18, sessionSec: 4, energyCost: 10, thirstCost: 6, healthGain: 5, strengthGain: 6, staminaGain: 2, fitnessGain: 3 },
    ],
  },
  {
    id: 'pullup_bar',
    nameAr: 'عقلة حديد (Pull-Up Bar)',
    nameEn: 'Pull-Up Bar',
    zone: 'functional',
    targetAr: 'ظهر · بطن · ذراعين',
    targetEn: 'Back · Core · Grip',
    routines: [
      { id: 'bodyweight', labelAr: 'عقلة ورفع رجلين (15 دقيقة)', labelEn: 'Pull-Ups & Leg Raises (15m)', durationMin: 15, sessionSec: 4, energyCost: 11, thirstCost: 6, healthGain: 7, strengthGain: 7, staminaGain: 4, fitnessGain: 4 },
    ],
  },
  {
    id: 'yoga_mat',
    nameAr: 'سجاد تمرين وإطالة (Mats)',
    nameEn: 'Exercise & Stretch Mats',
    zone: 'functional',
    targetAr: 'مرونة · بطن · استشفاء',
    targetEn: 'Flexibility · Core · Recovery',
    routines: [
      { id: 'stretch', labelAr: 'إطالة وتنفس (15 دقيقة)', labelEn: 'Stretch & Mobility (15m)', durationMin: 15, sessionSec: 3, energyCost: 4, thirstCost: 3, healthGain: 9, strengthGain: 1, staminaGain: 4, fitnessGain: 2 },
      { id: 'abs', labelAr: 'تحدي بطن وكور (20 دقيقة)', labelEn: 'Core & Abs Burn (20m)', durationMin: 20, sessionSec: 4, energyCost: 8, thirstCost: 5, healthGain: 6, strengthGain: 4, staminaGain: 4, fitnessGain: 3 },
    ],
  },
];

export const DEFAULT_FITNESS_STATS: FitnessStats = {
  level: 10,
  strength: 12,
  stamina: 14,
  totalMinutes: 0,
  sessionsCompleted: 0,
};

export function getTotalGameHours(time: GameTime): number {
  return time.totalHours ?? time.day * 24 + time.hour + time.minute / 60;
}

export function formatGameTimestamp(totalHours: number, baseMonth = 1, baseYear = 2026): string {
  const day = Math.max(1, Math.floor(totalHours / 24));
  const rem = Math.max(0, totalHours - day * 24);
  const hour = Math.floor(rem);
  const minute = Math.floor((rem - hour) * 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `D${day} (${pad(day)}/${pad(baseMonth)}/${baseYear}) ${pad(hour)}:${pad(minute)}`;
}

export function isGymMembershipActive(mem: GymMembershipState | null | undefined, nowTotalHours: number): boolean {
  if (!mem || !mem.active) return false;
  return nowTotalHours < mem.expiresTotalHours;
}

export function formatRemainingGymTime(remHours: number, lang: Language): string {
  const ar = lang === 'ar-eg';
  if (remHours <= 0) return ar ? 'منتهي' : 'Expired';
  if (remHours >= 48) {
    const days = Math.floor(remHours / 24);
    const hrs = Math.floor(remHours % 24);
    return ar ? `${days} يوم و ${hrs} ساعة` : `${days}d ${hrs}h`;
  }
  const hrs = Math.floor(remHours);
  const mins = Math.max(1, Math.round((remHours - hrs) * 60));
  if (hrs === 0) return ar ? `${mins} دقيقة` : `${mins}m`;
  return ar ? `${hrs} س ${mins} د` : `${hrs}h ${mins}m`;
}

/**
 * Returns the reminder key to fire BEFORE expiry, or null if not yet near expiry.
 * Fires once per stage (stored in `game.gymReminderSentIds`).
 */
export function getGymReminderStage(
  mem: GymMembershipState | null | undefined,
  nowTotalHours: number
): { key: string; ar: string; en: string } | null {
  if (!mem || !mem.active) return null;
  const rem = mem.expiresTotalHours - nowTotalHours;
  if (rem <= 0) return null;
  const totalDur = Math.max(1, mem.expiresTotalHours - mem.startTotalHours);
  if (totalDur >= 48 && rem <= 12) {
    return {
      key: `${mem.id}_12h`,
      ar: `تذكير: اشتراكك في ${mem.gymNameAr} هينتهي خلال أقل من 12 ساعة.`,
      en: `Reminder: Your membership at ${mem.gymNameEn} expires in under 12 hours.`,
    };
  }
  if (totalDur >= 12 && rem <= 2) {
    return {
      key: `${mem.id}_2h`,
      ar: `تذكير: باقي أقل من ساعتين على انتهاء اشتراك ${mem.gymNameAr}!`,
      en: `Reminder: Less than 2 hours left on your ${mem.gymNameEn} pass!`,
    };
  }
  if (rem <= 0.35) {
    return {
      key: `${mem.id}_20m`,
      ar: `تنبيه: باقي حوالي 20 دقيقة على انتهاء اشتراك الجيم (${mem.gymNameAr}).`,
      en: `Alert: About 20 minutes left on your gym pass (${mem.gymNameEn}).`,
    };
  }
  return null;
}
