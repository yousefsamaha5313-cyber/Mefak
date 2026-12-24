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
} from 'lucide-react';
import { ALL_ITEMS_BY_ID } from '../data/catalog';
import {
  BUSINESS_CATALOG,
  isBusinessOpen,
  SHOP_CATEGORIES,
} from '../data/businesses';
import { CITY_DISTRICTS } from '../data/cityMap';
import {
  BankAccountState,
  BusinessCatalogDef,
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
  hiredBusinessIds?: string[];
  bankAccount?: BankAccountState;
  onBuyItem: (biz: BusinessCatalogDef, itemId: string, priceEgp: number) => void;
  onBuyItemWithCard?: (biz: BusinessCatalogDef, itemId: string, priceEgp: number) => void;
  onApplyForJob?: (biz: BusinessCatalogDef) => void;
  onEnterInterior?: (biz: BusinessCatalogDef) => void;
  onCompleteJobShift: (biz: BusinessCatalogDef, payEgp: number) => void;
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
  hiredBusinessIds = [],
  bankAccount,
  onBuyItem,
  onBuyItemWithCard,
  onApplyForJob,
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

  // Interactive Mini-Game Shift Challenge state
  const [shiftActive, setShiftActive] = useState(false);
  const [challengeSeed, setChallengeSeed] = useState(1);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [shiftMsg, setShiftMsg] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BUSINESS_CATALOG.filter((b) => {
      if (categoryFilter !== 'all' && b.category !== categoryFilter) return false;
      if (!q) return true;
      return b.nameAr.toLowerCase().includes(q) || b.nameEn.toLowerCase().includes(q) || b.descAr.includes(q);
    });
  }, [categoryFilter, search]);

  const biz = BUSINESS_CATALOG.find((b) => b.id === selectedId) ?? BUSINESS_CATALOG[0];
  const openNow = isBusinessOpen(biz, hour);
  const ownedState = ownedBusinesses[biz.id];
  const stockMap = ownedState?.stock ?? shopStocks[biz.id] ?? {};
  const district = CITY_DISTRICTS.find((d) => d.id === biz.districtId);
  const canUseCard = Boolean(bankAccount?.hasAccount && !bankAccount.cardFrozen && onBuyItemWithCard);
  const usingCard = payWithCard && canUseCard;
  const isHiredHere = hiredBusinessIds.includes(biz.id);

  // Build real mini-gameplay task tailored to the business's jobRole
  const challenge = useMemo(() => {
    const role = biz.jobRole ?? 'cashier';
    const baseA = 15 + ((challengeSeed * 7) % 35);
    const baseB = 10 + ((challengeSeed * 11) % 25);
    if (role === 'cashier' || role === 'retail') {
      const total = baseA + baseB;
      return {
        promptAr: `عميل اشترى منتج بـ ${baseA} ج.م ومنتج تاني بـ ${baseB} ج.م. الإجمالي الصحيح كام؟`,
        promptEn: `Customer bought an item for ${baseA} EGP and another for ${baseB} EGP. What is the exact total?`,
        options: [total, total + 10, Math.max(5, total - 5)].sort((a, b) => (a + challengeSeed) % 3 - (b + challengeSeed) % 3),
        correct: total,
      };
    }
    if (role === 'electronics') {
      return {
        promptAr: 'الجهاز فاصل باور بعد ما الزبون شغّله على كهرباء عالية. إيه أول أداة قياس تستخدمها؟',
        promptEn: 'Device lost power after a surge. Which test tool should you use first?',
        optionsTextAr: ['الأفوميتر (قياس الجهد)', 'الزرادية', 'مفك عادة'],
        optionsTextEn: ['Multimeter (Voltage Check)', 'Pliers', 'Flathead Screwdriver'],
        options: [0, 1, 2],
        correct: 0,
      };
    }
    if (role === 'kitchen') {
      return {
        promptAr: 'الزبون طلب: "شاي بالنعناع + فول بالزيت الحار". اختار الطلب الصح!',
        promptEn: 'Customer ordered: "Mint Tea + Foul with oil". Pick the matching ticket!',
        optionsTextAr: ['شاي بالنعناع + فول بالزيت الحار', 'قهوة سادة + طعمية فقط', 'عصير مانجا + بطاطس'],
        optionsTextEn: ['Mint Tea + Foul w/ Oil', 'Plain Coffee + Falafel', 'Mango Juice + Fries'],
        options: [0, 1, 2],
        correct: 0,
      };
    }
    if (role === 'mechanic') {
      return {
        promptAr: 'العربية بتسخن زيادة في الطريق — إيه أول حاجة تفحصها بأمان؟',
        promptEn: 'Car engine is overheating on the road. What do you inspect first?',
        optionsTextAr: ['مستوى المياه والريداتير (بعد ما تبرد)', 'لون الدهان الخارجي', 'المسّاحات'],
        optionsTextEn: ['Coolant / Radiator (once cooled)', 'Exterior paint', 'Wipers'],
        options: [0, 1, 2],
        correct: 0,
      };
    }
    if (biz.buildingKind === 'bank') {
      const amt = baseA * 20;
      const dep = baseB * 10;
      const net = amt + dep;
      return {
        promptAr: `عميل طلب إيداع ${amt} ج.م ثم تحويل وارد بقيمة ${dep} ج.م لحسابه. إجمالي الرصيد المضاف؟`,
        promptEn: `Customer deposited ${amt} EGP and received a ${dep} EGP transfer. Total added?`,
        options: [net, net + 100, Math.max(50, net - 50)].sort((a, b) => ((a + challengeSeed) % 3) - ((b + challengeSeed) % 3)),
        correct: net,
      };
    }
    if (biz.buildingKind === 'gym' || biz.buildingKind === 'sports') {
      return {
        promptAr: 'متدرب مبتدئ عايز يتمرن أوزان تقيلة فوراً — إيه التوجيه الصح؟',
        promptEn: 'A beginner wants to lift heavy weights immediately. Best advice?',
        optionsTextAr: ['إحماء 10 دقائق ثم أوزان خفيفة بتقنية صحيحة', 'أقصى وزن بدون إحماء', 'تمرين ساعتين متواصل بدون مياه'],
        optionsTextEn: ['10-min warm-up then light weights with proper form', 'Max weight with no warm-up', '2 hours straight with no water'],
        options: [0, 1, 2],
        correct: 0,
      };
    }
    if (biz.buildingKind === 'hospital' || biz.buildingKind === 'clinic' || biz.buildingKind === 'pharmacy') {
      return {
        promptAr: 'مريض عنده سخونية وكحة — إيه الخطوة الأولى الصح في الصيدلية/العيادة؟',
        promptEn: 'Patient arrives with fever and cough. Safest first step?',
        optionsTextAr: ['قياس الحرارة وسؤاله عن الحساسية وتوجيهه للطبيب', 'إعطاء مضاد حيوي عشوائي فوراً', 'رفض خدمته'],
        optionsTextEn: ['Check temperature, ask about allergies, refer to doctor', 'Hand out random antibiotics', 'Refuse assistance'],
        options: [0, 1, 2],
        correct: 0,
      };
    }
    return {
      promptAr: 'عميل مستعجل طلب توصيل سريع لحي الشيخ زايد — أفضل مسار؟',
      promptEn: 'Customer wants fast delivery to Sheikh Zayed — best route?',
      optionsTextAr: ['شارع الجمهورية ثم محور الشيخ زايد', 'لفّة عكسية جنوب السوق الكبير', 'طريق عشوائي بدون خريطة'],
      optionsTextEn: ['El-Gomhouria Blvd -> Sheikh Zayed Ave', 'Long detour via Grand Market', 'Random unpaved path'],
      options: [0, 1, 2],
      correct: 0,
    };
  }, [biz.jobRole, biz.buildingKind, challengeSeed]);

  const handleSubmitShift = () => {
    if (selectedAnswer === null) return;
    if (selectedAnswer === challenge.correct) {
      const pay = biz.shiftPayEgp ?? 100;
      onCompleteJobShift(biz, pay);
      setShiftMsg(
        isRtl
          ? `شغل ممتاز! خلّصت الوردية وقبضت ${pay} ج.م.`
          : `Great job! Shift completed — earned ${pay} EGP.`
      );
      setShiftActive(false);
      setSelectedAnswer(null);
      setChallengeSeed((s) => s + 1);
    } else {
      setShiftMsg(isRtl ? 'الإجابة غلط، ركّز وحاول تاني!' : 'Wrong choice — focus and try again!');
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
              {isRtl ? 'محلات ووظائف مدينة الإسماعيلية' : 'Ismailia Shops & Jobs'}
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
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(b.id);
                      setShiftActive(false);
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
                          isOwned
                            ? 'bg-[#eab308]/25 text-[#fde047]'
                            : open
                            ? 'bg-[#22c55e]/20 text-[#86efac]'
                            : 'bg-[#ef4444]/20 text-[#fca5a5]'
                        }`}
                      >
                        {isOwned ? (isRtl ? 'ملكك' : 'Owned') : open ? (isRtl ? 'مفتوح' : 'Open') : (isRtl ? 'مغلق' : 'Closed')}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#94a3b8] mt-0.5 truncate">
                      {b.jobRole ? `${isRtl ? 'وظيفة:' : 'Job:'} ${b.shiftPayEgp ?? 100} ${isRtl ? 'ج.م' : 'EGP'}` : isRtl ? b.descAr : b.descEn}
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
                <span>{isRtl ? 'اشتغل هنا واكسب' : 'Work Here'}</span>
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
                        <div
                          key={itemId}
                          className="p-2.5 rounded-xl bg-[#11243d] border border-white/10 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#fef3c7] truncate">
                              {isRtl ? def.nameAr : def.nameEn}
                            </div>
                            <div className="text-[10px] text-[#94a3b8] font-num">
                              {isRtl ? 'المتاح:' : 'Stock:'} {qtyLeft} ·{' '}
                              <span className="text-[#fbbf24] font-bold">
                                {unitPrice} {isRtl ? 'ج.م' : 'EGP'}
                              </span>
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
                <div className="flex flex-col gap-3">
                  <div className="p-3 rounded-xl bg-[#0f243b] border border-[#22c55e]/35 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-[#86efac]">
                        {isRtl ? 'إحصائيات الشغل:' : 'Work Record:'}
                      </div>
                      <div className="text-[#cbd5e1] font-num mt-0.5">
                        {jobStats.shiftsCompleted} {isRtl ? 'وردية' : 'shifts'} · {jobStats.totalEarned} {isRtl ? 'ج.م إجمالي' : 'EGP earned'}
                      </div>
                    </div>
                    <div className="font-num text-sm font-extrabold text-[#fbbf24]">
                      +{biz.shiftPayEgp ?? 100} {isRtl ? 'ج.م' : 'EGP'}
                    </div>
                  </div>

                  {!biz.jobRole ? (
                    <div className="text-xs text-[#94a3b8] py-8 text-center">
                      {isRtl ? 'المكان ده مش طالب موظفين حالياً.' : 'No open shifts at this location right now.'}
                    </div>
                  ) : onApplyForJob && !isHiredHere ? (
                    <div className="p-4 rounded-xl bg-[#122644] border border-[#f5a623]/45 flex flex-col gap-3">
                      <div className="text-sm font-extrabold text-[#fef3c7]">
                        {isRtl ? 'قدّم على وظيفة هنا الأول' : 'Apply for Employment Here'}
                      </div>
                      <div className="text-xs text-[#cbd5e1] leading-relaxed">
                        {isRtl
                          ? biz.responsibilitiesAr ?? `المسمى الوظيفي: ${biz.jobRole} — ساعات العمل: ${biz.workHoursAr ?? `${biz.openHour}:00 - ${biz.closeHour}:00`}`
                          : biz.responsibilitiesEn ?? `Role: ${biz.jobRole} — Hours: ${biz.workHoursEn ?? `${biz.openHour}:00 - ${biz.closeHour}:00`}`}
                      </div>
                      <div className="flex items-center justify-between text-xs font-num bg-[#0b1829] p-2.5 rounded-lg border border-white/10">
                        <span className="text-[#93c5fd]">
                          {isRtl ? `سمعة مطلوبة: ${biz.minReputation ?? 0}` : `Min Reputation: ${biz.minReputation ?? 0}`}
                        </span>
                        <span className="text-[#fbbf24] font-bold">
                          {isRtl ? `سمعتك: ${reputation}` : `Yours: ${reputation}`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onApplyForJob(biz)}
                        className="min-h-[44px] rounded-xl bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] font-extrabold text-sm cursor-pointer"
                      >
                        {isRtl ? 'قدّم طلب التوظيف (مقابلة فورية)' : 'Apply & Interview Now'}
                      </button>
                    </div>
                  ) : !shiftActive ? (
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        disabled={!openNow}
                        onClick={() => {
                          setShiftActive(true);
                          setSelectedAnswer(null);
                          setShiftMsg('');
                        }}
                        className={`min-h-[46px] rounded-xl font-extrabold text-sm ${
                          openNow
                            ? 'bg-[#22c55e] hover:bg-[#4ade80] text-[#052e16] cursor-pointer'
                            : 'bg-white/10 text-white/35 cursor-not-allowed'
                        }`}
                      >
                        {openNow
                          ? isRtl ? `ابدأ وردية عمل (${biz.shiftPayEgp ?? 100} ج.م)` : `Start Shift (${biz.shiftPayEgp ?? 100} EGP)`
                          : isRtl ? 'المحل مغلق الآن' : 'Shop Closed'}
                      </button>
                      {shiftMsg && (
                        <div className="p-2.5 rounded-xl bg-[#14532d]/60 border border-[#4ade80]/50 text-xs font-bold text-[#bbf7d0] flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{shiftMsg}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-[#132944] border border-[#22c55e]/55 flex flex-col gap-3">
                      <div className="text-xs font-extrabold text-[#fef3c7]">
                        {isRtl ? challenge.promptAr : challenge.promptEn}
                      </div>
                      <div className="flex flex-col gap-2">
                        {challenge.options.map((opt, idx) => {
                          const label =
                            'optionsTextAr' in challenge && challenge.optionsTextAr
                              ? isRtl
                                ? challenge.optionsTextAr[idx]
                                : challenge.optionsTextEn![idx]
                              : `${opt} ${isRtl ? 'ج.م' : 'EGP'}`;
                          return (
                            <button
                              key={String(opt)}
                              type="button"
                              onClick={() => setSelectedAnswer(opt)}
                              className={`p-2.5 rounded-xl text-start text-xs font-bold border cursor-pointer ${
                                selectedAnswer === opt
                                  ? 'bg-[#22c55e]/25 border-[#4ade80] text-[#fef3c7]'
                                  : 'bg-[#0c1a2e] border-white/15 text-[#cbd5e1]'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                      {shiftMsg && <div className="text-xs font-bold text-[#fca5a5]">{shiftMsg}</div>}
                      <button
                        type="button"
                        disabled={selectedAnswer === null}
                        onClick={handleSubmitShift}
                        className={`min-h-[42px] rounded-xl text-xs font-extrabold ${
                          selectedAnswer !== null
                            ? 'bg-[#f5a623] text-[#0a1628] cursor-pointer'
                            : 'bg-white/10 text-white/35 cursor-not-allowed'
                        }`}
                      >
                        {isRtl ? 'سلّم المهمة واقبض' : 'Submit Task & Get Paid'}
                      </button>
                    </div>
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
