import { useMemo, useState } from 'react';
import {
  X,
  Briefcase,
  Search,
  MapPin,
  Clock,
  CheckCircle2,
  DoorOpen,
  Landmark,
  Shield,
  Stethoscope,
  Dumbbell,
  Fuel,
  GraduationCap,
  CreditCard,
  Building2,
} from 'lucide-react';
import { ATM_LOCATIONS } from '../data/banking';
import { BUSINESS_CATALOG, isBusinessOpen } from '../data/businesses';
import { CITY_DISTRICTS } from '../data/cityMap';
import {
  BusinessCatalogDef,
  Language,
  WaypointState,
} from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

interface JobFinderModalProps {
  lang: Language;
  reputation: number;
  hiredBusinessIds: string[];
  onApplyForJob: (biz: BusinessCatalogDef) => void;
  onStartJobAtBusiness: (biz: BusinessCatalogDef) => void;
  onSetWaypoint: (wp: WaypointState) => void;
  onClose: () => void;
}

export function JobFinderModal({
  lang,
  reputation,
  hiredBusinessIds,
  onApplyForJob,
  onStartJobAtBusiness,
  onSetWaypoint,
  onClose,
}: JobFinderModalProps) {
  const isRtl = lang === 'ar-eg';
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'hired' | 'open'>('all');

  const jobBusinesses = useMemo(
    () => BUSINESS_CATALOG.filter((b) => Boolean(b.jobRole)),
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobBusinesses.filter((b) => {
      const hired = hiredBusinessIds.includes(b.id);
      if (filter === 'hired' && !hired) return false;
      if (filter === 'open' && hired) return false;
      if (!q) return true;
      return (
        b.nameAr.toLowerCase().includes(q) ||
        b.nameEn.toLowerCase().includes(q) ||
        (b.jobRole ?? '').toLowerCase().includes(q)
      );
    });
  }, [jobBusinesses, hiredBusinessIds, filter, search]);

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center safe-pad-modal bg-black/75">
      <div className="w-full max-w-4xl h-[min(90dvh,600px)] flex flex-col rounded-2xl bg-[#0b1829] border-2 border-[#22c55e]/55 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-[#10263f] border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <MefakBrandLogo size="sm" />
            <Briefcase className="w-5 h-5 text-[#4ade80]" />
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#fef3c7]">
                {isRtl ? 'تطبيق الوظائف — قدّم واشتغل في أي مكان' : 'Job Finder — Work Across Ismailia'}
              </h2>
              <div className="text-[11px] text-[#93c5fd] font-num">
                {isRtl ? `سمعتك: ${reputation} · مقبول في: ${hiredBusinessIds.length} وظيفة` : `Reputation: ${reputation} · Hired at: ${hiredBusinessIds.length} jobs`}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#fef3c7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-white/10 flex flex-wrap items-center gap-2 bg-[#0d1d33] shrink-0">
          <div className="flex-1 min-w-[180px] flex items-center gap-1.5 bg-[#091322] border border-white/15 rounded-lg px-2.5 py-1.5">
            <Search className="w-3.5 h-3.5 text-[#94a3b8]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isRtl ? 'ابحث عن وظيفة أو محل أو بنك...' : 'Search jobs, shops, banks...'}
              className="bg-transparent text-xs text-white outline-none w-full"
            />
          </div>
          <div className="flex gap-1 text-[11px] font-bold">
            {(
              [
                { id: 'all', ar: `الكل (${jobBusinesses.length})`, en: `All (${jobBusinesses.length})` },
                { id: 'open', ar: 'متاحة للتقديم', en: 'Open' },
                { id: 'hired', ar: `وظائفك (${hiredBusinessIds.length})`, en: `Hired (${hiredBusinessIds.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${
                  filter === t.id ? 'bg-[#22c55e] text-[#052e16]' : 'bg-white/10 text-white/80'
                }`}
              >
                {isRtl ? t.ar : t.en}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto mefak-scroll p-3 grid grid-cols-1 md:grid-cols-2 gap-2.5 content-start">
          {filtered.map((biz) => {
            const hired = hiredBusinessIds.includes(biz.id);
            const minRep = biz.minReputation ?? 0;
            const meetsRep = reputation >= minRep;
            const district = CITY_DISTRICTS.find((d) => d.id === biz.districtId);
            return (
              <div
                key={biz.id}
                className={`p-3 rounded-xl border flex flex-col gap-2 ${
                  hired
                    ? 'bg-[#102e23] border-[#4ade80]/50'
                    : 'bg-[#10243d] border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-[#fef3c7] truncate">
                      {isRtl ? biz.nameAr : biz.nameEn}
                    </div>
                    <div className="text-[10px] text-[#93c5fd] flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <span>{district ? (isRtl ? district.nameAr : district.nameEn) : ''}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 font-num">
                        <Clock className="w-3 h-3 text-[#fbbf24]" />
                        {biz.workHoursAr && isRtl ? biz.workHoursAr : biz.workHoursEn ?? `${biz.openHour}:00-${biz.closeHour}:00`}
                      </span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[#0b1829] border border-[#facc15]/40 font-num text-xs font-extrabold text-[#fbbf24] shrink-0">
                    +{biz.shiftPayEgp ?? 100} {isRtl ? 'ج.م' : 'EGP'}
                  </span>
                </div>

                <div className="text-[11px] text-[#cbd5e1]">
                  {isRtl
                    ? biz.responsibilitiesAr ?? `المسمى: ${biz.jobRole}`
                    : biz.responsibilitiesEn ?? `Role: ${biz.jobRole}`}
                </div>

                <div className="flex items-center justify-between gap-2 mt-auto pt-1">
                  <span className={`text-[10px] font-bold ${meetsRep ? 'text-[#86efac]' : 'text-[#fca5a5]'}`}>
                    {hired
                      ? isRtl ? 'تم تعيينك ✓' : 'Hired ✓'
                      : minRep > 0
                      ? isRtl ? `مطلوب سمعة: ${minRep}` : `Req Rep: ${minRep}`
                      : isRtl ? 'بدون خبرة مسبقة' : 'Entry Level'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSetWaypoint({ id: `job_${biz.id}`, x: biz.x, z: biz.z, labelAr: biz.nameAr, labelEn: biz.nameEn })}
                      className="px-2 py-1.5 rounded-lg bg-[#1e3a5f] text-[#93c5fd] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>{isRtl ? 'مكان' : 'Pin'}</span>
                    </button>
                    {hired ? (
                      <button
                        type="button"
                        onClick={() => onStartJobAtBusiness(biz)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#4ade80] text-[#052e16] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'ابدأ وردية' : 'Start Shift'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onApplyForJob(biz)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                          meetsRep
                            ? 'bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628]'
                            : 'bg-white/15 text-white/60'
                        }`}
                      >
                        {isRtl ? 'قدّم الآن' : 'Apply'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type ServiceTab = 'banks' | 'atms' | 'police' | 'health' | 'gyms' | 'fuel' | 'civic';

interface CityServicesDirectoryModalProps {
  lang: Language;
  hour: number;
  onSetWaypoint: (wp: WaypointState) => void;
  onEnterInterior: (biz: BusinessCatalogDef) => void;
  onOpenBankApp: () => void;
  onOpenAtm: (atmId: string) => void;
  onClose: () => void;
}

export function CityServicesDirectoryModal({
  lang,
  hour,
  onSetWaypoint,
  onEnterInterior,
  onOpenBankApp,
  onOpenAtm,
  onClose,
}: CityServicesDirectoryModalProps) {
  const isRtl = lang === 'ar-eg';
  const [tab, setTab] = useState<ServiceTab>('banks');
  const [search, setSearch] = useState('');

  const tabs: { id: ServiceTab; ar: string; en: string; Icon: typeof Landmark }[] = [
    { id: 'banks', ar: 'البنوك', en: 'Banks', Icon: Landmark },
    { id: 'atms', ar: 'ماكينات ATM', en: 'ATMs', Icon: CreditCard },
    { id: 'police', ar: 'الشرطة والطوارئ', en: 'Police & Fire', Icon: Shield },
    { id: 'health', ar: 'صحة وصيدليات', en: 'Health', Icon: Stethoscope },
    { id: 'gyms', ar: 'جيم ورياضة', en: 'Gyms & Sports', Icon: Dumbbell },
    { id: 'fuel', ar: 'بنزين', en: 'Gas Stations', Icon: Fuel },
    { id: 'civic', ar: 'حكومة وتعليم', en: 'Civic & Edu', Icon: GraduationCap },
  ];

  const entries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BUSINESS_CATALOG.filter((b) => {
      const k = b.buildingKind ?? 'shop';
      const matchTab =
        (tab === 'banks' && k === 'bank') ||
        (tab === 'police' && (k === 'police' || k === 'fire' || k === 'ambulance')) ||
        (tab === 'health' && (k === 'hospital' || k === 'clinic' || k === 'pharmacy')) ||
        (tab === 'gyms' && (k === 'gym' || k === 'sports')) ||
        (tab === 'fuel' && k === 'gas_station') ||
        (tab === 'civic' && (k === 'civic' || k === 'school' || k === 'university' || k === 'library'));
      if (!matchTab) return false;
      if (!q) return true;
      return b.nameAr.toLowerCase().includes(q) || b.nameEn.toLowerCase().includes(q);
    });
  }, [tab, search]);

  const filteredAtms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ATM_LOCATIONS.filter((a) => !q || a.nameAr.toLowerCase().includes(q) || a.nameEn.toLowerCase().includes(q));
  }, [search]);

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center safe-pad-modal bg-black/75">
      <div className="w-full max-w-4xl h-[min(90dvh,600px)] flex flex-col rounded-2xl bg-[#0b1829] border-2 border-[#38bdf8]/55 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-[#10263f] border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <MefakBrandLogo size="sm" />
            <Building2 className="w-5 h-5 text-[#38bdf8]" />
            <h2 className="text-sm sm:text-base font-extrabold text-[#fef3c7]">
              {isRtl ? 'دليل خدمات ومباني مدينة الإسماعيلية' : 'Ismailia Services & Buildings Directory'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#fef3c7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-2.5 border-b border-white/10 bg-[#0d1d33] flex flex-col gap-2 shrink-0">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {tabs.map(({ id, ar, en, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                  tab === id ? 'bg-[#38bdf8] text-[#0a1628]' : 'bg-white/10 text-white/80'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{isRtl ? ar : en}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 bg-[#091322] border border-white/15 rounded-lg px-2.5 py-1.5">
            <Search className="w-3.5 h-3.5 text-[#94a3b8]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isRtl ? 'ابحث باسم المبنى أو الخدمة...' : 'Search facility or service...'}
              className="bg-transparent text-xs text-white outline-none w-full"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto mefak-scroll p-3 grid grid-cols-1 md:grid-cols-2 gap-2.5 content-start">
          {tab === 'atms'
            ? filteredAtms.map((atm) => {
                const dist = CITY_DISTRICTS.find((d) => d.id === atm.districtId);
                return (
                  <div key={atm.id} className="p-3 rounded-xl bg-[#10243d] border border-[#06b6d4]/40 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-[#cffafe]">{isRtl ? atm.nameAr : atm.nameEn}</div>
                        <div className="text-[10px] text-[#93c5fd]">
                          {dist ? (isRtl ? dist.nameAr : dist.nameEn) : ''} · {atm.acceptsDeposit ? (isRtl ? 'سحب وإيداع' : 'Cash In/Out') : (isRtl ? 'سحب فقط' : 'Withdraw Only')}
                        </div>
                      </div>
                      <CreditCard className="w-4 h-4 text-[#22d3ee] shrink-0" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSetWaypoint({ id: `atm_${atm.id}`, x: atm.x, z: atm.z, labelAr: atm.nameAr, labelEn: atm.nameEn })}
                        className="flex-1 py-1.5 rounded-lg bg-[#1e3a5f] text-[#93c5fd] text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'تحديد الموقع' : 'GPS Pin'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenAtm(atm.id)}
                        className="flex-1 py-1.5 rounded-lg bg-[#06b6d4] hover:bg-[#22d3ee] text-[#05232b] text-[11px] font-extrabold cursor-pointer"
                      >
                        {isRtl ? 'استخدم ATM' : 'Use ATM'}
                      </button>
                    </div>
                  </div>
                );
              })
            : entries.map((biz) => {
                const open = isBusinessOpen(biz, hour);
                const dist = CITY_DISTRICTS.find((d) => d.id === biz.districtId);
                return (
                  <div key={biz.id} className="p-3 rounded-xl bg-[#10243d] border border-white/10 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#fef3c7] truncate">
                          {isRtl ? biz.nameAr : biz.nameEn}
                        </div>
                        <div className="text-[10px] text-[#93c5fd] truncate">
                          {dist ? (isRtl ? dist.nameAr : dist.nameEn) : ''} · {biz.openHour}:00-{biz.closeHour >= 24 ? '24:00' : `${biz.closeHour}:00`}
                        </div>
                      </div>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${open ? 'bg-[#22c55e]/20 text-[#86efac]' : 'bg-[#ef4444]/20 text-[#fca5a5]'}`}>
                        {open ? (isRtl ? 'مفتوح' : 'Open') : (isRtl ? 'مغلق' : 'Closed')}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#cbd5e1]">{isRtl ? biz.descAr : biz.descEn}</p>
                    <div className="flex items-center gap-1.5 mt-auto">
                      <button
                        type="button"
                        onClick={() => onSetWaypoint({ id: `srv_${biz.id}`, x: biz.x, z: biz.z, labelAr: biz.nameAr, labelEn: biz.nameEn })}
                        className="px-2.5 py-1.5 rounded-lg bg-[#1e3a5f] text-[#93c5fd] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'الموقع' : 'Pin'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEnterInterior(biz)}
                        className="flex-1 py-1.5 rounded-lg bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <DoorOpen className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'ادخل المبنى (3D)' : 'Enter (3D)'}</span>
                      </button>
                      {biz.buildingKind === 'bank' && (
                        <button
                          type="button"
                          onClick={onOpenBankApp}
                          className="px-2.5 py-1.5 rounded-lg bg-[#22c55e] text-[#052e16] text-[11px] font-extrabold cursor-pointer"
                        >
                          {isRtl ? 'حساب' : 'Bank'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
        </div>
      </div>
    </div>
  );
}
