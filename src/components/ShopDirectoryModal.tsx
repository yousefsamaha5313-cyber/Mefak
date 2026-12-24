import { useMemo, useState } from 'react';
import {
  X,
  Store,
  Briefcase,
  Search,
  MapPin,
  Clock,
  CheckCircle2,
  Building2,
  CreditCard,
  Banknote,
  DoorOpen,
  LogOut,
  AlertCircle,
} from 'lucide-react';
import { ALL_ITEMS_BY_ID } from '../data/catalog';
import {
  BUSINESS_CATALOG,
  isBusinessOpen,
  SHOP_CATEGORIES,
} from '../data/businesses';
import { CITY_DISTRICTS } from '../data/cityMap';
import { formatPaySchedule, getPositionsForBusiness } from '../data/jobs';
import {
  ActiveEmploymentState,
  BankAccountState,
  BusinessCatalogDef,
  JobPositionDef,
  JobStats,
  Language,
  OwnedBusinessState,
  ShopCategoryId,
  WaypointState,
} from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

interface ShopDirectoryModalProps {
  lang: Language;
  money: number;
  isUnlimitedMoney: boolean;
  hour: number;
  initialBusinessId?: string | null;
  shopStocks: Record<string, Record<string, number>>;
  ownedBusinesses: Record<string, OwnedBusinessState>;
  jobStats: JobStats;
  reputation?: number;
  fitnessLevel?: number;
  activeEmployment?: ActiveEmploymentState | null;
  hiredBusinessIds?: string[];
  bankAccount?: BankAccountState;
  onBuyItem: (biz: BusinessCatalogDef, itemId: string, priceEgp: number) => void;
  onBuyItemWithCard?: (biz: BusinessCatalogDef, itemId: string, priceEgp: number) => void;
  onApplyForJob?: (biz: BusinessCatalogDef) => void;
  onApplyForPosition?: (biz: BusinessCatalogDef, pos: JobPositionDef) => boolean;
  onResignJob?: () => void;
  onEnterInterior?: (biz: BusinessCatalogDef) => void;
  onCompleteJobShift: (biz: BusinessCatalogDef, payEgp: number, pos?: JobPositionDef) => void;
  onSetWaypoint: (wp: WaypointState) => void;
  onOpenBusinessManager: (bizId: string) => void;
  onClose: () => void;
}

export function ShopDirectoryModal({
  lang,
  money,
  isUnlimitedMoney,
  hour,
  initialBusinessId,
  shopStocks,
  ownedBusinesses,
  jobStats,
  reputation = 0,
  fitnessLevel = 10,
  activeEmployment,
  bankAccount,
  onBuyItem,
  onBuyItemWithCard,
  onApplyForJob,
  onApplyForPosition,
  onResignJob,
  onEnterInterior,
  onCompleteJobShift,
  onSetWaypoint,
  onOpenBusinessManager,
  onClose,
}: ShopDirectoryModalProps) {
  const isRtl = lang === 'ar-eg';
  const [selectedId, setSelectedId] = useState<string>(initialBusinessId || BUSINESS_CATALOG[0].id);
  const [categoryFilter, setCategoryFilter] = useState<ShopCategoryId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'shop' | 'work'>('shop');
  const [payWithCard, setPayWithCard] = useState(false);

  // Position-based shift state (3 real tasks per shift!)
  const [selectedPosId, setSelectedPosId] = useState<string | null>(null);
  const [shiftPos, setShiftPos] = useState<JobPositionDef | null>(null);
  const [shiftTaskIdx, setShiftTaskIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [shiftMsg, setShiftMsg] = useState('');
  const [shiftOk, setShiftOk] = useState(true);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BUSINESS_CATALOG.filter((b) => {
      if (categoryFilter !== 'all' && b.category !== categoryFilter) return false;
      if (!q) return true;
      return b.nameAr.toLowerCase().includes(q) || b.nameEn.toLowerCase().includes(q) || b.descAr.includes(q);
    });
  }, [categoryFilter, search]);

  const biz = BUSINESS_CATALOG.find((b) => b.id === selectedId) ?? BUSINESS_CATALOG[0];
  const positions = useMemo(() => getPositionsForBusiness(biz), [biz]);
  const selectedPos = positions.find((p) => p.id === selectedPosId) ?? positions[0];
  const openNow = isBusinessOpen(biz, hour);
  const ownedState = ownedBusinesses[biz.id];
  const stockMap = ownedState?.stock ?? shopStocks[biz.id] ?? {};
  const district = CITY_DISTRICTS.find((d) => d.id === biz.districtId);
  const canUseCard = Boolean(bankAccount?.hasAccount && !bankAccount.cardFrozen && onBuyItemWithCard);
  const usingCard = payWithCard && canUseCard;

  const isEmployedHereAtPos = (posId: string) =>
    Boolean(activeEmployment && activeEmployment.businessId === biz.id && activeEmployment.positionId === posId);

  const handleApplyClick = (pos: JobPositionDef) => {
    if (onApplyForPosition) {
      const accepted = onApplyForPosition(biz, pos);
      setShiftOk(accepted);
      setShiftMsg(
        accepted
          ? isRtl
            ? `ألف مبروك! صاحب العمل قبلك في وظيفة: ${pos.titleAr}.`
            : `Accepted! You are hired as ${pos.titleEn}.`
          : isRtl
          ? 'طلبك اترفض مؤقتاً لأن الشروط غير مكتملة.'
          : 'Application declined — requirements not yet met.'
      );
    } else if (onApplyForJob) {
      onApplyForJob(biz);
    }
  };

  const handleSubmitTask = () => {
    if (!shiftPos || selectedAnswer === null) return;
    const task = shiftPos.tasks[shiftTaskIdx];
    if (selectedAnswer !== task.correctIdx) {
      setShiftOk(false);
      setShiftMsg(isRtl ? 'إجابة غلط! راجع المهمة وجرّب تاني.' : 'Incorrect choice — review and try again!');
      return;
    }
    if (shiftTaskIdx + 1 < shiftPos.tasks.length) {
      setShiftTaskIdx((i) => i + 1);
      setSelectedAnswer(null);
      setShiftOk(true);
      setShiftMsg(
        isRtl
          ? `مهمة صح (${shiftTaskIdx + 1}/${shiftPos.tasks.length})! كمّل المهمة اللي بعدها.`
          : `Task done (${shiftTaskIdx + 1}/${shiftPos.tasks.length})! Continue.`
      );
    } else {
      onCompleteJobShift(biz, shiftPos.shiftPayEgp, shiftPos);
      setShiftOk(true);
      setShiftMsg(
        isRtl
          ? `عاش! خلّصت الوردية بالكامل وقبضت ${shiftPos.shiftPayEgp} ج.م!`
          : `Shift complete! Earned ${shiftPos.shiftPayEgp} EGP!`
      );
      setShiftPos(null);
      setShiftTaskIdx(0);
      setSelectedAnswer(null);
    }
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center safe-pad-modal bg-black/75">
      <div className="w-full max-w-5xl h-[min(92dvh,640px)] flex flex-col rounded-2xl bg-[#0b1829] border-2 border-[#f5a623]/55 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#122644] border-b border-white/10 gap-2">
          <div className="flex items-center gap-2">
            <MefakBrandLogo size="sm" />
            <Store className="w-5 h-5 text-[#f5a623]" />
            <h2 className="text-sm sm:text-base font-extrabold text-[#fef3c7]">
              {isRtl ? 'محلات ووظائف مدينة الإسماعيلية' : 'Ismailia Shops & Real Jobs'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-[#0a1628] border border-[#f5a623]/40 font-num text-xs font-bold text-[#fbbf24]">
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

        {/* Landscape split */}
        <div className="flex-1 grid grid-cols-5 overflow-hidden">
          {/* Directory list */}
          <div className="col-span-2 border-e border-white/10 flex flex-col min-h-0 bg-[#0d1d33]">
            <div className="p-2.5 flex flex-col gap-2 border-b border-white/10">
              <div className="flex items-center gap-1.5 bg-[#091322] border border-white/15 rounded-lg px-2.5 py-1.5">
                <Search className="w-3.5 h-3.5 text-[#94a3b8]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isRtl ? 'ابحث عن محل أو خدمة...' : 'Search shops & services...'}
                  className="bg-transparent text-xs text-white outline-none w-full"
                />
              </div>
              <div className="flex gap-1 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                    categoryFilter === 'all' ? 'bg-[#f5a623] text-[#0a1628]' : 'bg-white/10 text-white/75'
                  }`}
                >
                  {isRtl ? 'الكل' : 'All'} ({BUSINESS_CATALOG.length})
                </button>
                {SHOP_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryFilter(c.id)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                      categoryFilter === c.id ? 'bg-[#f5a623] text-[#0a1628]' : 'bg-white/10 text-white/75'
                    }`}
                  >
                    {isRtl ? c.labelAr : c.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto mefak-scroll p-2 flex flex-col gap-1.5">
              {filtered.map((b) => {
                const isSel = b.id === biz.id;
                const open = isBusinessOpen(b, hour);
                const isOwned = Boolean(ownedBusinesses[b.id]);
                const worksHere = activeEmployment?.businessId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(b.id);
                      setSelectedPosId(null);
                      setShiftPos(null);
                      setShiftMsg('');
                    }}
                    className={`p-2.5 rounded-xl text-start border cursor-pointer transition-colors ${
                      isSel ? 'bg-[#1a3457] border-[#f5a623]' : 'bg-[#10243d] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#fef3c7] truncate">
                        {isRtl ? b.nameAr : b.nameEn}
                      </span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                          worksHere
                            ? 'bg-[#22c55e]/25 text-[#86efac]'
                            : isOwned
                            ? 'bg-[#eab308]/25 text-[#fde047]'
                            : open
                            ? 'bg-[#0284c7]/25 text-[#bae6fd]'
                            : 'bg-[#ef4444]/20 text-[#fca5a5]'
                        }`}
                      >
                        {worksHere
                          ? isRtl ? 'وظيفتك' : 'Your Job'
                          : isOwned
                          ? isRtl ? 'ملكك' : 'Owned'
                          : open
                          ? isRtl ? 'مفتوح' : 'Open'
                          : isRtl ? 'مغلق' : 'Closed'}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#94a3b8] mt-0.5 truncate">
                      {isRtl ? `${getPositionsForBusiness(b).length} وظائف متاحة` : `${getPositionsForBusiness(b).length} open roles`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Shop / Job panel */}
          <div className="col-span-3 flex flex-col min-h-0 overflow-hidden">
            {/* Banner */}
            <div
              className="p-3.5 border-b border-white/10 flex items-center justify-between gap-2"
              style={{ background: `linear-gradient(120deg, #122644 40%, ${biz.signColor}44)` }}
            >
              <div className="min-w-0">
                <div className="text-base font-extrabold text-[#fef3c7] truncate">
                  {isRtl ? biz.nameAr : biz.nameEn}
                </div>
                <div className="text-[11px] text-[#cbd5e1] flex items-center gap-2 mt-0.5 flex-wrap">
                  <span>{district ? (isRtl ? district.nameAr : district.nameEn) : ''}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 font-num">
                    <Clock className="w-3 h-3 text-[#fbbf24]" />
                    {biz.openHour}:00 - {biz.closeHour >= 24 ? '24:00' : `${biz.closeHour}:00`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {onEnterInterior && (
                  <button
                    type="button"
                    onClick={() => onEnterInterior(biz)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0ea5e9] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <DoorOpen className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'ادخل (3D)' : 'Enter'}</span>
                  </button>
                )}
                {ownedState && (
                  <button
                    type="button"
                    onClick={() => onOpenBusinessManager(biz.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#eab308] text-[#0a1628] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'إدارة' : 'Manage'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onSetWaypoint({ id: `biz_${biz.id}`, x: biz.x, z: biz.z, labelAr: biz.nameAr, labelEn: biz.nameEn })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-[#1e3a5f] text-[#93c5fd] text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'المكان' : 'Pin'}</span>
                </button>
              </div>
            </div>

            {/* Sub-tabs */}
            <div className="flex gap-2 px-3.5 py-2 border-b border-white/10 bg-[#0d1c30]">
              <button
                type="button"
                onClick={() => setTab('shop')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  tab === 'shop' ? 'bg-[#f5a623] text-[#0a1628]' : 'bg-white/10 text-white/80'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>{isRtl ? 'المنتجات والمخزون' : 'Products & Stock'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('work')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  tab === 'work' ? 'bg-[#22c55e] text-[#052e16]' : 'bg-white/10 text-white/80'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>{isRtl ? `الوظائف المتاحة (${positions.length})` : `Open Jobs (${positions.length})`}</span>
              </button>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto mefak-scroll p-3.5">
              {tab === 'shop' ? (
                <div className="flex flex-col gap-2">
                  <p className="text-xs text-[#cbd5e1] mb-1">{isRtl ? biz.descAr : biz.descEn}</p>
                  {canUseCard && (
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-[#0d1f35] border border-white/10 text-xs">
                      <span className="text-[#94a3b8] font-bold">{isRtl ? 'طريقة الدفع:' : 'Pay with:'}</span>
                      <button
                        type="button"
                        onClick={() => setPayWithCard(false)}
                        className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer ${
                          !usingCard ? 'bg-[#22c55e] text-[#052e16]' : 'bg-white/10 text-white/75'
                        }`}
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'كاش' : 'Cash'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayWithCard(true)}
                        className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer ${
                          usingCard ? 'bg-[#38bdf8] text-[#0a1628]' : 'bg-white/10 text-white/75'
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span className="font-num">{isRtl ? 'بطاقة' : 'Card'} ({bankAccount!.balance.toLocaleString()})</span>
                      </button>
                    </div>
                  )}
                  {!openNow && (
                    <div className="p-2.5 rounded-xl bg-[#7f1d1d]/50 border border-[#ef4444]/60 text-xs font-bold text-[#fecaca]">
                      {isRtl
                        ? `المحل مغلق حالياً — بيفتح الساعة ${biz.openHour}:00.`
                        : `Currently closed — opens at ${biz.openHour}:00.`}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {biz.itemIds.map((itemId) => {
                      const def = ALL_ITEMS_BY_ID[itemId];
                      if (!def) return null;
                      const qtyLeft = stockMap[itemId] ?? 0;
                      const unitPrice = Math.max(1, Math.round(def.priceEgp * (ownedState?.priceMultiplier ?? 1)));
                      const balanceAvailable = usingCard ? (bankAccount?.balance ?? 0) : money;
                      const canBuy = openNow && qtyLeft > 0 && (isUnlimitedMoney || balanceAvailable >= unitPrice);
                      return (
                        <div key={itemId} className="p-2.5 rounded-xl bg-[#11243d] border border-white/10 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#fef3c7] truncate">
                              {isRtl ? def.nameAr : def.nameEn}
                            </div>
                            <div className="text-[10px] text-[#94a3b8] font-num">
                              {isRtl ? 'المتاح:' : 'Stock:'} {qtyLeft} ·{' '}
                              <span className="text-[#fbbf24] font-bold">{unitPrice} {isRtl ? 'ج.م' : 'EGP'}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() =>
                              usingCard && onBuyItemWithCard
                                ? onBuyItemWithCard(biz, itemId, unitPrice)
                                : onBuyItem(biz, itemId, unitPrice)
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold shrink-0 ${
                              canBuy
                                ? usingCard
                                  ? 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#0a1628] cursor-pointer'
                                  : 'bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] cursor-pointer'
                                : 'bg-white/10 text-white/35 cursor-not-allowed'
                            }`}
                          >
                            {qtyLeft <= 0 ? (isRtl ? 'نفد' : 'Out') : usingCard ? (isRtl ? 'بطاقة' : 'Card') : isRtl ? 'شراء' : 'Buy'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {shiftMsg && (
                    <div
                      className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                        shiftOk
                          ? 'bg-[#102e23] border-[#4ade80]/55 text-[#bbf7d0]'
                          : 'bg-[#3b1515]/70 border-[#ef4444]/55 text-[#fecaca]'
                      }`}
                    >
                      {shiftOk ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                      <span>{shiftMsg}</span>
                    </div>
                  )}

                  {shiftPos ? (
                    <div className="p-3.5 rounded-xl bg-[#132944] border border-[#22c55e]/55 flex flex-col gap-3">
                      <div className="flex items-center justify-between text-xs font-extrabold text-[#4ade80]">
                        <span>{isRtl ? shiftPos.titleAr : shiftPos.titleEn}</span>
                        <span className="font-num">
                          {isRtl ? `مهمة ${shiftTaskIdx + 1} من ${shiftPos.tasks.length}` : `Task ${shiftTaskIdx + 1}/${shiftPos.tasks.length}`}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#fef3c7]">
                        {isRtl ? shiftPos.tasks[shiftTaskIdx].promptAr : shiftPos.tasks[shiftTaskIdx].promptEn}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {shiftPos.tasks[shiftTaskIdx].optionsAr.map((optAr, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedAnswer(idx)}
                            className={`p-2.5 rounded-xl text-start text-xs font-bold border cursor-pointer ${
                              selectedAnswer === idx
                                ? 'bg-[#22c55e]/25 border-[#4ade80] text-[#fef3c7]'
                                : 'bg-[#0c1a2e] border-white/15 text-[#cbd5e1]'
                            }`}
                          >
                            {isRtl ? optAr : shiftPos.tasks[shiftTaskIdx].optionsEn[idx]}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setShiftPos(null);
                            setShiftTaskIdx(0);
                            setSelectedAnswer(null);
                          }}
                          className="px-3 py-2 rounded-xl bg-white/10 text-xs font-bold text-white cursor-pointer"
                        >
                          {isRtl ? 'إلغاء' : 'Cancel'}
                        </button>
                        <button
                          type="button"
                          disabled={selectedAnswer === null}
                          onClick={handleSubmitTask}
                          className="flex-1 min-h-[40px] rounded-xl bg-[#f5a623] text-[#0a1628] text-xs font-extrabold cursor-pointer disabled:opacity-40"
                        >
                          {shiftTaskIdx + 1 < shiftPos.tasks.length
                            ? isRtl ? 'تأكيد المهمة التالية' : 'Submit Next Task'
                            : isRtl ? `إنهاء الوردية وقبض ${shiftPos.shiftPayEgp} ج.م` : `Finish & Collect ${shiftPos.shiftPayEgp} EGP`}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Position pills */}
                      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                        {positions.map((pos) => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => {
                              setSelectedPosId(pos.id);
                              setShiftMsg('');
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer border ${
                              selectedPos.id === pos.id
                                ? 'bg-[#173a5a] border-[#4ade80] text-[#fef3c7]'
                                : 'bg-[#0f2238] border-white/10 text-[#cbd5e1]'
                            }`}
                          >
                            {isRtl ? pos.titleAr : pos.titleEn}
                          </button>
                        ))}
                      </div>

                      {/* Selected position card */}
                      <div className="p-3.5 rounded-xl bg-[#10243d] border border-white/12 flex flex-col gap-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-extrabold text-[#fef3c7]">
                              {isRtl ? selectedPos.titleAr : selectedPos.titleEn}
                            </div>
                            <div className="text-[11px] text-[#cbd5e1] mt-0.5">
                              {isRtl ? selectedPos.descAr : selectedPos.descEn}
                            </div>
                          </div>
                          <div className="text-end font-num shrink-0">
                            <div className="text-sm font-black text-[#4ade80]">
                              {selectedPos.salaryEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                            </div>
                            <div className="text-[10px] text-[#fbbf24]">
                              {formatPaySchedule(selectedPos.paySchedule, lang)} · {selectedPos.shiftPayEgp}/{isRtl ? 'شيفت' : 'shift'}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                          <div className="p-2 rounded-lg bg-[#091525] border border-white/8">
                            <div className="text-[#93c5fd] font-bold mb-1">{isRtl ? 'المسؤوليات:' : 'Responsibilities:'}</div>
                            {(isRtl ? selectedPos.responsibilitiesAr : selectedPos.responsibilitiesEn).map((r) => (
                              <div key={r} className="text-[#cbd5e1]">• {r}</div>
                            ))}
                          </div>
                          <div className="p-2 rounded-lg bg-[#091525] border border-white/8 font-num">
                            <div className="text-[#fbbf24] font-bold mb-1">{isRtl ? 'الشروط ومواعيد العمل:' : 'Requirements & Hours:'}</div>
                            <div className="text-[#cbd5e1]">{isRtl ? `ساعات: ${selectedPos.workHoursAr}` : `Hours: ${selectedPos.workHoursEn}`}</div>
                            <div className={reputation >= selectedPos.requirements.minReputation ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                              {isRtl ? `سمعة: ${reputation}/${selectedPos.requirements.minReputation}` : `Rep: ${reputation}/${selectedPos.requirements.minReputation}`}
                            </div>
                            {selectedPos.requirements.minFitness > 0 && (
                              <div className={fitnessLevel >= selectedPos.requirements.minFitness ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                                {isRtl ? `لياقة: ${fitnessLevel}/${selectedPos.requirements.minFitness}` : `Fitness: ${fitnessLevel}/${selectedPos.requirements.minFitness}`}
                              </div>
                            )}
                            {selectedPos.requirements.minShifts > 0 && (
                              <div className={jobStats.shiftsCompleted >= selectedPos.requirements.minShifts ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                                {isRtl ? `خبرة ورديات: ${jobStats.shiftsCompleted}/${selectedPos.requirements.minShifts}` : `Shifts: ${jobStats.shiftsCompleted}/${selectedPos.requirements.minShifts}`}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isEmployedHereAtPos(selectedPos.id) ? (
                            <>
                              <button
                                type="button"
                                disabled={!openNow}
                                onClick={() => {
                                  setShiftPos(selectedPos);
                                  setShiftTaskIdx(0);
                                  setSelectedAnswer(null);
                                  setShiftMsg('');
                                }}
                                className="flex-1 min-h-[42px] rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-[#052e16] text-xs font-extrabold cursor-pointer disabled:opacity-40"
                              >
                                {openNow
                                  ? isRtl ? `ابدأ الوردية (3 مهام · ${selectedPos.shiftPayEgp} ج.م)` : `Start Shift (3 Tasks · ${selectedPos.shiftPayEgp} EGP)`
                                  : isRtl ? 'المحل مغلق الآن' : 'Shop Closed'}
                              </button>
                              {onResignJob && (
                                <button
                                  type="button"
                                  onClick={onResignJob}
                                  className="px-3 min-h-[42px] rounded-xl bg-[#7f1d1d]/70 hover:bg-[#991b1b] text-[#fecaca] text-xs font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <LogOut className="w-3.5 h-3.5" />
                                  <span>{isRtl ? 'استقالة' : 'Resign'}</span>
                                </button>
                              )}
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleApplyClick(selectedPos)}
                              className="flex-1 min-h-[42px] rounded-xl bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] text-xs font-extrabold cursor-pointer"
                            >
                              {activeEmployment
                                ? isRtl ? 'قدّم وتبديل لوظيفتك الجديدة' : 'Apply & Switch Job'
                                : isRtl ? 'تقديم طلب التوظيف (مقابلة حقيقية)' : 'Apply for Position'}
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
