import { useEffect, useMemo, useState } from 'react';
import {
  X,
  Dumbbell,
  Clock,
  CreditCard,
  Banknote,
  CheckCircle2,
  Lock,
  Activity,
  History,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  calculateCustomGymPlan,
  formatGameTimestamp,
  formatRemainingGymTime,
  getTotalGameHours,
  GYM_EQUIPMENT_CATALOG,
  GYM_MEMBERSHIP_PLANS,
  GymEquipmentDef,
  GymEquipmentKind,
  GymEquipmentRoutine,
  GymPlanDef,
  isGymMembershipActive,
} from '../data/gym';
import {
  BankAccountState,
  BusinessCatalogDef,
  FitnessStats,
  GameTime,
  GymMembershipState,
  GymWorkoutLog,
  Language,
} from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

interface GymModalProps {
  lang: Language;
  gymBiz: BusinessCatalogDef;
  initialEquipmentId?: string | null;
  money: number;
  isUnlimitedMoney: boolean;
  bankAccount?: BankAccountState;
  time: GameTime;
  energy: number;
  thirst: number;
  membership: GymMembershipState | null;
  fitness: FitnessStats;
  workouts: GymWorkoutLog[];
  onBuyMembership: (gymBiz: BusinessCatalogDef, plan: GymPlanDef, useCard: boolean) => void;
  onCompleteWorkout: (eq: GymEquipmentDef, routine: GymEquipmentRoutine) => void;
  onClose: () => void;
}

export function GymModal({
  lang,
  gymBiz,
  initialEquipmentId,
  money,
  isUnlimitedMoney,
  bankAccount,
  time,
  energy,
  thirst,
  membership,
  fitness,
  workouts,
  onBuyMembership,
  onCompleteWorkout,
  onClose,
}: GymModalProps) {
  const isRtl = lang === 'ar-eg';
  const nowHours = getTotalGameHours(time);
  const memActive = isGymMembershipActive(membership, nowHours);
  const remHours = memActive && membership ? membership.expiresTotalHours - nowHours : 0;

  const [tab, setTab] = useState<'membership' | 'equipment' | 'status'>(memActive ? 'equipment' : 'membership');
  const [payWithCard, setPayWithCard] = useState(false);
  const [customUnit, setCustomUnit] = useState<'hours' | 'days'>('hours');
  const [customQty, setCustomQty] = useState(4);
  const [selectedEqId, setSelectedEqId] = useState<GymEquipmentKind>(
    (initialEquipmentId as GymEquipmentKind) || 'treadmill'
  );
  const [selectedRoutineIdx, setSelectedRoutineIdx] = useState(0);
  const [activeSession, setActiveSession] = useState<{ eq: GymEquipmentDef; routine: GymEquipmentRoutine; progress: number } | null>(null);
  const [msg, setMsg] = useState('');

  const canUseCard = Boolean(bankAccount?.hasAccount && !bankAccount.cardFrozen);
  const usingCard = payWithCard && canUseCard;
  const customPlan = useMemo(() => calculateCustomGymPlan(customUnit, customQty), [customUnit, customQty]);
  const selectedEq = GYM_EQUIPMENT_CATALOG.find((e) => e.id === selectedEqId) ?? GYM_EQUIPMENT_CATALOG[0];
  const activeRoutine = selectedEq.routines[Math.min(selectedRoutineIdx, selectedEq.routines.length - 1)] ?? selectedEq.routines[0];

  useEffect(() => {
    if (!activeSession) return;
    const stepMs = 120;
    const totalMs = activeSession.routine.sessionSec * 1000;
    const id = window.setInterval(() => {
      setActiveSession((curr) => {
        if (!curr) return null;
        const nextP = Math.min(100, curr.progress + (stepMs / totalMs) * 100);
        if (nextP >= 100) {
          onCompleteWorkout(curr.eq, curr.routine);
          setMsg(
            isRtl
              ? `عاش يا وحش! خلّصت ${curr.routine.labelAr} — اللياقة +${curr.routine.fitnessGain}، القوة +${curr.routine.strengthGain}!`
              : `Workout complete! ${curr.routine.labelEn} — Fitness +${curr.routine.fitnessGain}, Strength +${curr.routine.strengthGain}!`
          );
          return null;
        }
        return { ...curr, progress: nextP };
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [activeSession, isRtl, onCompleteWorkout]);

  const handleStartWorkout = () => {
    if (!memActive) {
      setTab('membership');
      setMsg(isRtl ? 'لازم اشتراك ساري عشان تستخدم الأجهزة!' : 'Active membership required to use equipment!');
      return;
    }
    if (selectedEq.occupiedByDefault) {
      setMsg(isRtl ? 'الجهاز ده مشغول حالياً بمتدرب تاني — اختار جهاز فاضي!' : 'This machine is occupied by an NPC — choose another!');
      return;
    }
    if (energy < activeRoutine.energyCost + 2) {
      setMsg(isRtl ? 'طاقتك قليلة — اشرب أو ارتاح الأول!' : 'Low energy — rest or eat first!');
      return;
    }
    if (thirst < activeRoutine.thirstCost + 2) {
      setMsg(isRtl ? 'عطشان جداً — اشرب ميه الأول!' : 'Too thirsty — drink water first!');
      return;
    }
    setMsg('');
    setActiveSession({ eq: selectedEq, routine: activeRoutine, progress: 0 });
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center safe-pad-modal bg-black/78">
      <div className="w-full max-w-5xl h-[min(92dvh,640px)] flex flex-col rounded-2xl bg-[#0b1829] border-2 border-[#22c55e]/60 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#0f2438] border-b border-white/10 gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <MefakBrandLogo size="sm" />
            <Dumbbell className="w-5 h-5 text-[#4ade80] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-[#fef3c7] truncate">
                {isRtl ? gymBiz.nameAr : gymBiz.nameEn}
              </h2>
              <div className="text-[10px] text-[#93c5fd] font-num flex items-center gap-2">
                <span>
                  {memActive
                    ? isRtl
                      ? `اشتراك ساري · متبقي ${formatRemainingGymTime(remHours, lang)}`
                      : `Active · ${formatRemainingGymTime(remHours, lang)} left`
                    : isRtl
                    ? 'غير مشترك — يلزم اشتراك للاستخدام'
                    : 'No Active Pass'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-lg bg-[#091525] border border-[#f5a623]/40 font-num text-xs font-bold text-[#fbbf24]">
              {isUnlimitedMoney ? '∞' : money.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#fef3c7] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="flex items-center gap-2 px-4 py-2 bg-[#0d1c30] border-b border-white/10 shrink-0 flex-wrap">
          {(
            [
              { id: 'membership', ar: 'الاستقبال والاشتراكات', en: 'Reception & Plans', icon: UserCheck },
              { id: 'equipment', ar: 'الأجهزة والتمارين (15)', en: 'Equipment (15)', icon: Dumbbell },
              { id: 'status', ar: 'اللياقة والسجل', en: 'Fitness & History', icon: Activity },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  tab === t.id ? 'bg-[#22c55e] text-[#052e16]' : 'bg-white/10 text-white/80'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{isRtl ? t.ar : t.en}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto mefak-scroll p-3.5">
          {msg && (
            <div className="mb-3 p-2.5 rounded-xl bg-[#102e23] border border-[#4ade80]/55 text-xs font-bold text-[#bbf7d0] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{msg}</span>
            </div>
          )}

          {tab === 'membership' && (
            <div className="flex flex-col gap-3">
              {/* Current status banner */}
              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                  memActive
                    ? 'bg-[#102e23] border-[#4ade80]/50 text-[#bbf7d0]'
                    : 'bg-[#3b1515]/60 border-[#ef4444]/50 text-[#fecaca]'
                }`}
              >
                <div className="flex items-center gap-2">
                  {memActive ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                  <div>
                    <div className="font-extrabold">
                      {memActive && membership
                        ? isRtl
                          ? `اشتراكك نشط: ${membership.planLabelAr}`
                          : `Active Pass: ${membership.planLabelEn}`
                        : isRtl
                        ? 'ليس لديك اشتراك جيم ساري حالياً'
                        : 'No active gym membership'}
                    </div>
                    {memActive && membership && (
                      <div className="font-num text-[10px] opacity-90 mt-0.5">
                        {isRtl ? 'ينتهي:' : 'Expires:'} {membership.expiresLabel} · {formatRemainingGymTime(remHours, lang)}
                      </div>
                    )}
                  </div>
                </div>
                {canUseCard && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPayWithCard(false)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                        !usingCard ? 'bg-[#f5a623] text-[#0a1628]' : 'bg-white/10 text-white/80'
                      }`}
                    >
                      <Banknote className="w-3 h-3" />
                      <span>{isRtl ? 'كاش' : 'Cash'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayWithCard(true)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                        usingCard ? 'bg-[#38bdf8] text-[#0a1628]' : 'bg-white/10 text-white/80'
                      }`}
                    >
                      <CreditCard className="w-3 h-3" />
                      <span>{isRtl ? 'بطاقة' : 'Card'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Preset Plans */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                {GYM_MEMBERSHIP_PLANS.map((plan) => {
                  const avail = usingCard ? (bankAccount?.balance ?? 0) : money;
                  const canAfford = isUnlimitedMoney || avail >= plan.priceEgp;
                  const expLabel = formatGameTimestamp(nowHours + plan.durationHours, time.month, time.year);
                  return (
                    <div key={plan.id} className="p-3 rounded-xl bg-[#10243d] border border-white/12 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-extrabold text-[#fef3c7]">
                          {isRtl ? plan.labelAr : plan.labelEn}
                        </div>
                        {plan.badgeAr && (
                          <span className="px-1.5 py-0.5 rounded bg-[#f5a623]/25 text-[#fbbf24] text-[9px] font-bold shrink-0">
                            {isRtl ? plan.badgeAr : plan.badgeEn}
                          </span>
                        )}
                      </div>
                      <div className="font-num text-lg font-black text-[#4ade80]">
                        {plan.priceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                      </div>
                      <div className="text-[10px] text-[#94a3b8] font-num flex items-center gap-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span className="truncate">{isRtl ? `حتى ${expLabel}` : `Until ${expLabel}`}</span>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyMembership(gymBiz, plan, usingCard)}
                        className={`mt-auto min-h-[36px] rounded-lg text-xs font-extrabold ${
                          canAfford
                            ? 'bg-[#22c55e] hover:bg-[#4ade80] text-[#052e16] cursor-pointer'
                            : 'bg-white/10 text-white/35 cursor-not-allowed'
                        }`}
                      >
                        {memActive ? (isRtl ? 'تمديد / استبدال' : 'Activate') : isRtl ? 'اشترك الآن' : 'Subscribe'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Custom Duration */}
              <div className="p-3.5 rounded-xl bg-[#11243d] border border-[#38bdf8]/40 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-[#bae6fd]">
                    {isRtl ? 'اشتراك بمدة مخصصة (ساعات أو أيام)' : 'Custom Duration Membership'}
                  </div>
                  <div className="text-[10px] text-[#94a3b8] mt-0.5 font-num">
                    {isRtl ? `الإجمالي: ${customPlan.priceEgp.toLocaleString()} ج.م` : `Total: ${customPlan.priceEgp.toLocaleString()} EGP`}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value as 'hours' | 'days')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#091525] border border-white/15 text-xs text-white"
                  >
                    <option value="hours">{isRtl ? 'ساعات' : 'Hours'}</option>
                    <option value="days">{isRtl ? 'أيام' : 'Days'}</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={customUnit === 'hours' ? 72 : 365}
                    value={customQty}
                    onChange={(e) => setCustomQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-20 px-2.5 py-1.5 rounded-lg bg-[#091525] border border-white/15 text-xs text-white font-num"
                  />
                  <button
                    type="button"
                    disabled={!isUnlimitedMoney && (usingCard ? (bankAccount?.balance ?? 0) : money) < customPlan.priceEgp}
                    onClick={() => onBuyMembership(gymBiz, customPlan, usingCard)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#0a1628] text-xs font-extrabold cursor-pointer disabled:opacity-40"
                  >
                    {isRtl ? 'اشترك بالمدة دي' : 'Buy Custom'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'equipment' && (
            <div className="grid grid-cols-5 gap-3 h-full min-h-[340px]">
              {/* Machine list */}
              <div className="col-span-2 flex flex-col gap-1.5 overflow-y-auto mefak-scroll pe-1">
                {GYM_EQUIPMENT_CATALOG.map((eq) => {
                  const sel = eq.id === selectedEq.id;
                  return (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() => {
                        setSelectedEqId(eq.id);
                        setSelectedRoutineIdx(0);
                        setMsg('');
                      }}
                      className={`p-2.5 rounded-xl border text-start cursor-pointer transition-colors ${
                        sel ? 'bg-[#173552] border-[#4ade80]' : 'bg-[#10243d] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#fef3c7] truncate">
                          {isRtl ? eq.nameAr : eq.nameEn}
                        </span>
                        {eq.occupiedByDefault ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#ef4444]/25 text-[#fca5a5] text-[9px] font-bold shrink-0">
                            {isRtl ? 'مشغول' : 'In Use'}
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-[#22c55e]/20 text-[#86efac] text-[9px] font-bold shrink-0">
                            {isRtl ? 'متاح' : 'Free'}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#94a3b8] mt-0.5 truncate">
                        {isRtl ? eq.targetAr : eq.targetEn}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Machine & Routine Controls */}
              <div className="col-span-3 p-3.5 rounded-xl bg-[#0e2036] border border-white/12 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-base font-extrabold text-[#fef3c7]">
                      {isRtl ? selectedEq.nameAr : selectedEq.nameEn}
                    </div>
                    <div className="text-xs text-[#93c5fd] mt-0.5">
                      {isRtl ? selectedEq.targetAr : selectedEq.targetEn}
                    </div>
                  </div>
                  {selectedEq.occupiedByDefault && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#7f1d1d]/60 border border-[#ef4444]/50 text-[10px] font-bold text-[#fecaca]">
                      <Lock className="w-3 h-3" />
                      {isRtl ? 'مشغول بمتدرب' : 'NPC Using'}
                    </span>
                  )}
                </div>

                {!memActive && (
                  <div className="p-2.5 rounded-xl bg-[#3b1515]/70 border border-[#ef4444]/50 text-xs font-bold text-[#fecaca] flex items-center justify-between gap-2">
                    <span>{isRtl ? 'لا يمكنك استخدام الأجهزة بدون اشتراك ساري.' : 'Subscribe at Reception to unlock gym machines.'}</span>
                    <button
                      type="button"
                      onClick={() => setTab('membership')}
                      className="px-2.5 py-1 rounded-lg bg-[#f5a623] text-[#0a1628] text-[10px] font-extrabold shrink-0 cursor-pointer"
                    >
                      {isRtl ? 'اشترك' : 'Plans'}
                    </button>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <div className="text-[11px] font-bold text-[#cbd5e1]">
                    {isRtl ? 'اختر التمرين / البرنامج:' : 'Choose Workout Routine:'}
                  </div>
                  {selectedEq.routines.map((rt, idx) => (
                    <button
                      key={rt.id}
                      type="button"
                      onClick={() => setSelectedRoutineIdx(idx)}
                      className={`p-2.5 rounded-xl border text-start cursor-pointer ${
                        selectedRoutineIdx === idx
                          ? 'bg-[#102e23] border-[#4ade80] text-[#fef3c7]'
                          : 'bg-[#091525] border-white/10 text-[#cbd5e1]'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{isRtl ? rt.labelAr : rt.labelEn}</div>
                      <div className="text-[10px] text-[#94a3b8] font-num mt-0.5">
                        +{rt.fitnessGain} {isRtl ? 'لياقة' : 'Fit'} · +{rt.strengthGain} {isRtl ? 'قوة' : 'Str'} · +{rt.staminaGain} {isRtl ? 'تحمّل' : 'Stam'} · -{rt.energyCost} {isRtl ? 'طاقة' : 'Energy'}
                      </div>
                    </button>
                  ))}
                </div>

                {activeSession ? (
                  <div className="mt-auto p-3.5 rounded-xl bg-[#102e23] border border-[#4ade80]/55 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs font-extrabold text-[#bbf7d0]">
                      <span>{isRtl ? 'جاري التمرين...' : 'Working Out...'}</span>
                      <span className="font-num">{Math.round(activeSession.progress)}%</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-black/40 overflow-hidden">
                      <div
                        className="h-full bg-[#22c55e] transition-all duration-100"
                        style={{ width: `${activeSession.progress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!memActive || Boolean(selectedEq.occupiedByDefault)}
                    onClick={handleStartWorkout}
                    className={`mt-auto min-h-[44px] rounded-xl text-sm font-extrabold ${
                      memActive && !selectedEq.occupiedByDefault
                        ? 'bg-[#22c55e] hover:bg-[#4ade80] text-[#052e16] cursor-pointer'
                        : 'bg-white/10 text-white/35 cursor-not-allowed'
                    }`}
                  >
                    {selectedEq.occupiedByDefault
                      ? isRtl
                        ? 'الجهاز مشغول بمتدرب حالياً'
                        : 'Occupied by NPC'
                      : !memActive
                      ? isRtl
                        ? 'مغلق — يتطلب اشتراك ساري'
                        : 'Locked — Membership Required'
                      : isRtl
                      ? 'ابدأ التمرين الآن'
                      : 'Start Workout Now'}
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === 'status' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: isRtl ? 'مستوى اللياقة' : 'Fitness', val: `${fitness.level}/100`, col: 'text-[#4ade80]' },
                  { label: isRtl ? 'القوة العضلية' : 'Strength', val: `${fitness.strength}/100`, col: 'text-[#fbbf24]' },
                  { label: isRtl ? 'قوة التحمل' : 'Stamina', val: `${fitness.stamina}/100`, col: 'text-[#38bdf8]' },
                  { label: isRtl ? 'الجلسات المكتملة' : 'Sessions', val: `${fitness.sessionsCompleted}`, col: 'text-[#f472b6]' },
                ].map((s) => (
                  <div key={s.label} className="p-3 rounded-xl bg-[#10243d] border border-white/10 text-center">
                    <div className="text-[10px] text-[#94a3b8] font-bold">{s.label}</div>
                    <div className={`font-num text-xl font-black mt-1 ${s.col}`}>{s.val}</div>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-[#10243d] border border-white/10">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#fef3c7] mb-2">
                  <History className="w-4 h-4 text-[#fbbf24]" />
                  <span>{isRtl ? 'سجل آخر التمارين' : 'Recent Workouts'}</span>
                </div>
                {workouts.length === 0 ? (
                  <div className="text-xs text-[#94a3b8] py-4 text-center">
                    {isRtl ? 'لسه ما بدأتش أي تمرين في الجيم!' : 'No workout sessions logged yet.'}
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto mefak-scroll">
                    {workouts.map((w) => (
                      <div key={w.id} className="flex items-center justify-between text-xs p-2 rounded-lg bg-[#091525] border border-white/8">
                        <div>
                          <div className="font-bold text-[#fef3c7]">{isRtl ? w.equipmentNameAr : w.equipmentNameEn}</div>
                          <div className="text-[10px] text-[#94a3b8]">{isRtl ? w.routineLabelAr : w.routineLabelEn}</div>
                        </div>
                        <div className="text-end font-num text-[10px]">
                          <div className="text-[#4ade80] font-bold">+{w.fitnessGain} {isRtl ? 'لياقة' : 'Fit'}</div>
                          <div className="text-[#94a3b8]">{w.timestamp}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
