import { useMemo, useState } from 'react';
import {
  X,
  Home,
  Search,
  MapPin,
  Tag,
  CheckCircle2,
  Handshake,
  Building2,
} from 'lucide-react';
import { CITY_DISTRICTS } from '../data/cityMap';
import { PROPERTY_BY_ID, PROPERTY_CATALOG } from '../data/properties';
import {
  Language,
  PropertyDef,
  PropertyListing,
  PropertyOffer,
  PropertyType,
  WaypointState,
} from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

/** Bespoke architectural SVG illustration per property (zero external broken image URLs!) */
function PropertyVisual({ prop, preset = 'exterior' }: { prop: PropertyDef; preset?: string }) {
  const isVilla = prop.type === 'villa';
  const isApt = prop.type === 'apartment';
  const isShop = prop.type === 'shop' || prop.type === 'commercial';
  return (
    <svg viewBox="0 0 240 120" className="w-full h-full rounded-xl overflow-hidden block">
      <defs>
        <linearGradient id={`sky_${prop.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={preset === 'living' ? '#1e293b' : '#0ea5e9'} />
          <stop offset="100%" stopColor={preset === 'living' ? '#334155' : '#bae6fd'} />
        </linearGradient>
      </defs>
      <rect width="240" height="120" fill={`url(#sky_${prop.id})`} />
      {/* Sun */}
      {preset !== 'living' && <circle cx="198" cy="26" r="14" fill="#fde047" opacity="0.9" />}
      {/* Ground */}
      <rect x="0" y="92" width="240" height="28" fill={isVilla ? '#15803d' : '#475569'} />
      {/* Building silhouette */}
      <rect
        x={isApt ? 72 : 52}
        y={isApt ? 16 : isVilla ? 36 : 40}
        width={isApt ? 96 : 136}
        height={isApt ? 78 : isVilla ? 58 : 54}
        rx="4"
        fill="#f1f5f9"
        stroke={prop.accentColor}
        strokeWidth="3"
      />
      {/* Roof / Shop Sign Fascia */}
      <rect
        x={isApt ? 68 : 48}
        y={isApt ? 12 : isVilla ? 30 : 36}
        width={isApt ? 104 : 144}
        height={isShop ? 14 : 9}
        rx="2"
        fill={prop.accentColor}
      />
      {/* Windows */}
      {(isApt ? [28, 48, 68] : [54]).map((wy) => (
        <g key={wy}>
          <rect x="78" y={wy} width="24" height="14" rx="2" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="138" y={wy} width="24" height="14" rx="2" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
        </g>
      ))}
      {/* Front door */}
      <rect x="110" y="68" width="20" height="26" rx="2" fill={prop.roofColor} />
      {/* Palm tree accent for villas */}
      {isVilla && (
        <g>
          <rect x="24" y="60" width="5" height="34" fill="#78350f" />
          <circle cx="26" cy="56" r="12" fill="#22c55e" />
          <rect x="208" y="62" width="5" height="32" fill="#78350f" />
          <circle cx="210" cy="58" r="12" fill="#16a34a" />
        </g>
      )}
    </svg>
  );
}

interface RealEstateAppsModalProps {
  lang: Language;
  appMode: 'buyany' | 'sellany';
  money: number;
  isUnlimitedMoney: boolean;
  ownedProperties: string[];
  propertyListings: PropertyListing[];
  soldPropertyIds: string[];
  onSwitchApp: (mode: 'buyany' | 'sellany') => void;
  onBuyProperty: (prop: PropertyDef, priceEgp: number) => void;
  onPublishListing: (propertyId: string, askingPrice: number, description: string, photoPreset: 'exterior' | 'living' | 'street' | 'aerial') => void;
  onAcceptOffer: (propertyId: string, offer: PropertyOffer) => void;
  onRejectOffer: (propertyId: string, offerId: string) => void;
  onSimulateNewOffer: (propertyId: string) => void;
  onSetWaypoint: (wp: WaypointState) => void;
  onOpenBusinessManager: (bizId: string) => void;
  onClose: () => void;
}

export function RealEstateAppsModal({
  lang,
  appMode,
  money,
  isUnlimitedMoney,
  ownedProperties,
  propertyListings,
  soldPropertyIds,
  onSwitchApp,
  onBuyProperty,
  onPublishListing,
  onAcceptOffer,
  onRejectOffer,
  onSimulateNewOffer,
  onSetWaypoint,
  onOpenBusinessManager,
  onClose,
}: RealEstateAppsModalProps) {
  const isRtl = lang === 'ar-eg';
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<PropertyType | 'all'>('all');
  const [sortBy, setSortBy] = useState<'price_asc' | 'price_desc' | 'size_desc'>('price_asc');
  const [selectedId, setSelectedId] = useState<string>(PROPERTY_CATALOG[0].id);
  const [offerInput, setOfferInput] = useState<string>('');
  const [offerFeedback, setOfferFeedback] = useState<string>('');

  // SELLANY form state
  const [sellPropId, setSellPropId] = useState<string>(ownedProperties[0] ?? '');
  const [askingPrice, setAskingPrice] = useState<string>('25000');
  const [sellDesc, setSellDesc] = useState<string>('');
  const [photoPreset, setPhotoPreset] = useState<'exterior' | 'living' | 'street' | 'aerial'>('exterior');

  const buyList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = PROPERTY_CATALOG.filter((p) => {
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (!q) return true;
      return p.titleAr.toLowerCase().includes(q) || p.titleEn.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) =>
      sortBy === 'price_asc' ? a.priceEgp - b.priceEgp : sortBy === 'price_desc' ? b.priceEgp - a.priceEgp : b.sizeSqm - a.sizeSqm
    );
  }, [search, typeFilter, sortBy]);

  const activeProp = PROPERTY_BY_ID[selectedId] ?? PROPERTY_CATALOG[0];
  const isOwned = ownedProperties.includes(activeProp.id);
  const isSoldAway = soldPropertyIds.includes(activeProp.id);
  const canAfford = isUnlimitedMoney || money >= activeProp.priceEgp;
  const district = CITY_DISTRICTS.find((d) => d.id === activeProp.districtId);

  const handleMakeOffer = () => {
    const amt = Number(offerInput);
    if (!amt || amt <= 0) return;
    if (amt >= activeProp.priceEgp * 0.88) {
      if (!isUnlimitedMoney && money < amt) {
        setOfferFeedback(isRtl ? 'رصيدك غير كافي للعرض ده!' : 'Insufficient wallet funds for this offer!');
        return;
      }
      onBuyProperty(activeProp, amt);
      setOfferFeedback(
        isRtl ? `المالك وافق على عرضك (${amt.toLocaleString()} ج.م)! مبروك العقار!` : `Seller accepted ${amt.toLocaleString()} EGP! Property is yours!`
      );
      setOfferInput('');
    } else {
      const counter = Math.round(activeProp.priceEgp * 0.92);
      setOfferFeedback(
        isRtl
          ? `العرض أقل من المطلوب — المالك عرض سعر مضاد: ${counter.toLocaleString()} ج.م.`
          : `Offer too low — seller countered at ${counter.toLocaleString()} EGP.`
      );
    }
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center safe-pad-modal bg-black/75">
      <div className="w-full max-w-5xl h-[min(92dvh,640px)] flex flex-col rounded-2xl bg-[#0b1829] border-2 border-[#a855f7]/60 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#17213a] border-b border-white/10 gap-2">
          <div className="flex items-center gap-2">
            <MefakBrandLogo size="xs" />
            <Home className="w-5 h-5 text-[#c084fc]" />
            <h2 className="text-sm sm:text-base font-extrabold text-[#fef3c7]">
              {appMode === 'buyany' ? (isRtl ? 'اشتريني — BUYANY' : 'BUYANY Marketplace') : isRtl ? 'بيعني — SELLANY' : 'SELLANY Listings'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg overflow-hidden border border-white/15 text-xs font-extrabold">
              <button
                type="button"
                onClick={() => onSwitchApp('buyany')}
                className={`px-3 py-1.5 cursor-pointer ${appMode === 'buyany' ? 'bg-[#a855f7] text-white' : 'bg-[#0b1829] text-white/70'}`}
              >
                {isRtl ? 'اشتريني' : 'BUYANY'}
              </button>
              <button
                type="button"
                onClick={() => onSwitchApp('sellany')}
                className={`px-3 py-1.5 cursor-pointer ${appMode === 'sellany' ? 'bg-[#f5a623] text-[#0a1628]' : 'bg-[#0b1829] text-white/70'}`}
              >
                {isRtl ? 'بيعني' : 'SELLANY'} ({ownedProperties.length})
              </button>
            </div>
            <span className="hidden sm:inline px-2.5 py-1 rounded-lg bg-[#0b1829] border border-[#f5a623]/40 font-num text-xs font-bold text-[#fbbf24]">
              {isUnlimitedMoney ? '∞' : money.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {appMode === 'buyany' ? (
          <div className="flex-1 grid grid-cols-5 overflow-hidden">
            {/* Listings */}
            <div className="col-span-2 border-e border-white/10 flex flex-col min-h-0 bg-[#0d1d33]">
              <div className="p-2.5 flex flex-col gap-2 border-b border-white/10">
                <div className="flex items-center gap-1.5 bg-[#091322] border border-white/15 rounded-lg px-2 py-1.5">
                  <Search className="w-3.5 h-3.5 text-[#94a3b8]" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={isRtl ? 'ابحث عن شقة، فيلا، محل...' : 'Search property...'}
                    className="bg-transparent text-xs text-white outline-none w-full"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value as PropertyType | 'all')}
                    className="flex-1 bg-[#091322] border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white"
                  >
                    <option value="all">{isRtl ? 'كل الأنواع' : 'All Types'}</option>
                    <option value="apartment">{isRtl ? 'شقق' : 'Apartments'}</option>
                    <option value="house">{isRtl ? 'بيوت' : 'Houses'}</option>
                    <option value="villa">{isRtl ? 'فيلات' : 'Villas'}</option>
                    <option value="shop">{isRtl ? 'محلات' : 'Shops'}</option>
                    <option value="commercial">{isRtl ? 'تجاري' : 'Commercial'}</option>
                    <option value="workshop">{isRtl ? 'ورش' : 'Workshops'}</option>
                    <option value="garage">{isRtl ? 'جراجات' : 'Garages'}</option>
                  </select>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'price_asc' | 'price_desc' | 'size_desc')}
                    className="bg-[#091322] border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white"
                  >
                    <option value="price_asc">{isRtl ? 'الأرخص' : 'Low→High'}</option>
                    <option value="price_desc">{isRtl ? 'الأغلى' : 'High→Low'}</option>
                    <option value="size_desc">{isRtl ? 'الأكبر' : 'Largest'}</option>
                  </select>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto mefak-scroll p-2 flex flex-col gap-1.5">
                {buyList.map((p) => {
                  const owned = ownedProperties.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(p.id);
                        setOfferFeedback('');
                      }}
                      className={`p-2 rounded-xl text-start border cursor-pointer flex gap-2 items-center ${
                        p.id === activeProp.id
                          ? 'bg-[#1f2c4e] border-[#c084fc]'
                          : 'bg-[#10243d] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="w-16 h-11 shrink-0">
                        <PropertyVisual prop={p} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-[#fef3c7] truncate">
                          {isRtl ? p.titleAr : p.titleEn}
                        </div>
                        <div className="text-[10px] font-num text-[#fbbf24] flex items-center justify-between mt-0.5">
                          <span>{p.priceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}</span>
                          <span className="text-[#94a3b8]">{p.sizeSqm}m²</span>
                        </div>
                        {owned && (
                          <span className="text-[9px] font-bold text-[#4ade80]">
                            ✓ {isRtl ? 'ملكك' : 'Owned'}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Property Inspector */}
            <div className="col-span-3 overflow-y-auto mefak-scroll p-4 flex flex-col gap-3">
              <div className="h-36 sm:h-40 rounded-xl overflow-hidden border border-white/15">
                <PropertyVisual prop={activeProp} />
              </div>

              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-[#fef3c7]">
                    {isRtl ? activeProp.titleAr : activeProp.titleEn}
                  </h3>
                  <div className="text-xs text-[#cbd5e1] mt-0.5">
                    {district ? (isRtl ? district.nameAr : district.nameEn) : ''} · {activeProp.sizeSqm}m² · {activeProp.rooms} {isRtl ? 'غرف' : 'rooms'} · {activeProp.condition}%
                  </div>
                </div>
                <div className="font-num text-lg font-extrabold text-[#fbbf24] shrink-0">
                  {activeProp.priceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                </div>
              </div>

              <p className="text-xs text-[#e2e8f0] leading-relaxed">
                {isRtl ? activeProp.descAr : activeProp.descEn}
              </p>

              <div className="p-2.5 rounded-xl bg-[#0f2238] border border-white/10 text-[11px] text-[#cbd5e1]">
                <span className="font-bold text-[#93c5fd]">{isRtl ? 'معاينة الداخل: ' : 'Interior Preview: '}</span>
                {isRtl ? activeProp.interiorNoteAr : activeProp.interiorNoteEn}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(isRtl ? activeProp.facilitiesAr : activeProp.facilitiesEn).map((f) => (
                  <span key={f} className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-bold text-[#e2e8f0]">
                    {f}
                  </span>
                ))}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onSetWaypoint({
                      id: `prop_${activeProp.id}`,
                      x: activeProp.x,
                      z: activeProp.z,
                      labelAr: activeProp.titleAr,
                      labelEn: activeProp.titleEn,
                    })
                  }
                  className="min-h-[42px] px-3 rounded-xl bg-[#1e3a5f] text-[#93c5fd] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  <span>{isRtl ? 'الموقع على الخريطة' : 'Show on Map'}</span>
                </button>

                {isOwned ? (
                  <>
                    <span className="px-3 py-2 rounded-xl bg-[#14532d]/60 border border-[#4ade80]/50 text-[#bbf7d0] text-xs font-extrabold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {isRtl ? 'أنت مالك هذا العقار' : 'You own this property'}
                    </span>
                    {activeProp.linkedBusinessId && (
                      <button
                        type="button"
                        onClick={() => onOpenBusinessManager(activeProp.linkedBusinessId!)}
                        className="min-h-[42px] px-4 rounded-xl bg-[#eab308] text-[#0a1628] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Building2 className="w-4 h-4" />
                        <span>{isRtl ? 'إدارة المحل' : 'Manage Shop'}</span>
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyProperty(activeProp, activeProp.priceEgp)}
                    className={`min-h-[42px] px-5 rounded-xl text-xs font-extrabold ${
                      canAfford
                        ? 'bg-[#a855f7] hover:bg-[#c084fc] text-white cursor-pointer'
                        : 'bg-white/10 text-white/35 cursor-not-allowed'
                    }`}
                  >
                    {canAfford
                      ? isSoldAway
                        ? isRtl ? 'أعد شراء العقار' : 'Buy Back'
                        : isRtl ? 'اشتري الآن' : 'Buy Now'
                      : isRtl ? 'رصيدك غير كافي' : 'Insufficient Funds'}
                  </button>
                )}
              </div>

              {!isOwned && (
                <div className="p-2.5 rounded-xl bg-[#132944] border border-white/10 flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Handshake className="w-4 h-4 text-[#fde047] shrink-0" />
                    <input
                      type="number"
                      value={offerInput}
                      onChange={(e) => setOfferInput(e.target.value)}
                      placeholder={isRtl ? 'قدّم سعر تفاوض (ج.م)' : 'Make offer (EGP)'}
                      className="flex-1 bg-[#091322] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-num outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleMakeOffer}
                      className="px-3 py-1.5 rounded-lg bg-[#f5a623] text-[#0a1628] text-xs font-extrabold cursor-pointer"
                    >
                      {isRtl ? 'ابعت عرض' : 'Offer'}
                    </button>
                  </div>
                  {offerFeedback && <div className="text-[11px] font-bold text-[#fde68a]">{offerFeedback}</div>}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* SELLANY TAB — strictly shows ONLY owned properties! */
          <div className="flex-1 grid grid-cols-5 overflow-hidden">
            <div className="col-span-2 border-e border-white/10 p-3.5 overflow-y-auto mefak-scroll flex flex-col gap-2.5 bg-[#0d1d33]">
              <h3 className="text-xs font-extrabold text-[#fbbf24] flex items-center gap-1.5">
                <Tag className="w-4 h-4" />
                {isRtl ? 'اعرض عقار تملكه للبيع' : 'List Owned Property'}
              </h3>

              {ownedProperties.length === 0 ? (
                <div className="text-xs text-[#94a3b8] py-8 text-center">
                  {isRtl
                    ? 'معندكش عقارات حالياً — اشتري الأول من تطبيق اشتريني (BUYANY) عشان تقدر تبيع هنا.'
                    : 'You do not own any properties yet. Buy one in BUYANY first!'}
                </div>
              ) : (
                <>
                  <select
                    value={sellPropId || ownedProperties[0]}
                    onChange={(e) => {
                      setSellPropId(e.target.value);
                      const p = PROPERTY_BY_ID[e.target.value];
                      if (p) setAskingPrice(String(Math.round(p.priceEgp * 1.1)));
                    }}
                    className="bg-[#091322] border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white"
                  >
                    {ownedProperties.map((id) => {
                      const p = PROPERTY_BY_ID[id];
                      return (
                        <option key={id} value={id}>
                          {p ? (isRtl ? p.titleAr : p.titleEn) : id}
                        </option>
                      );
                    })}
                  </select>
                  <input
                    type="number"
                    value={askingPrice}
                    onChange={(e) => setAskingPrice(e.target.value)}
                    placeholder={isRtl ? 'السعر المطلوب (ج.م)' : 'Asking Price (EGP)'}
                    className="bg-[#091322] border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white font-num"
                  />
                  <select
                    value={photoPreset}
                    onChange={(e) => setPhotoPreset(e.target.value as 'exterior' | 'living' | 'street' | 'aerial')}
                    className="bg-[#091322] border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white"
                  >
                    <option value="exterior">{isRtl ? 'صورة خارجية' : 'Exterior Shot'}</option>
                    <option value="living">{isRtl ? 'صورة داخلية' : 'Interior Shot'}</option>
                    <option value="street">{isRtl ? 'واجهة الشارع' : 'Street Front'}</option>
                    <option value="aerial">{isRtl ? 'منظر علوي' : 'Aerial View'}</option>
                  </select>
                  <textarea
                    rows={2}
                    value={sellDesc}
                    onChange={(e) => setSellDesc(e.target.value)}
                    placeholder={isRtl ? 'وصف الإعلان والمميزات...' : 'Listing description...'}
                    className="bg-[#091322] border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white resize-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = sellPropId || ownedProperties[0];
                      const amt = Math.max(500, Number(askingPrice) || 10000);
                      onPublishListing(targetId, amt, sellDesc, photoPreset);
                      setSellDesc('');
                    }}
                    className="min-h-[42px] rounded-xl bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] text-xs font-extrabold cursor-pointer"
                  >
                    {isRtl ? 'انشر الإعلان في السوق' : 'Publish Listing'}
                  </button>
                </>
              )}
            </div>

            {/* Active SELLANY Listings & NPC Offers */}
            <div className="col-span-3 p-3.5 overflow-y-auto mefak-scroll flex flex-col gap-3">
              <h3 className="text-xs font-extrabold text-[#fef3c7]">
                {isRtl ? 'إعلاناتك وعروض المشترين' : 'Your Listings & Buyer Offers'}
              </h3>
              {propertyListings.length === 0 ? (
                <div className="text-xs text-[#94a3b8] py-8 text-center">
                  {isRtl ? 'مفيش إعلانات منشورة حالياً.' : 'No active listings yet.'}
                </div>
              ) : (
                propertyListings.map((lst) => {
                  const p = PROPERTY_BY_ID[lst.propertyId];
                  if (!p) return null;
                  return (
                    <div key={lst.propertyId} className="p-3 rounded-xl bg-[#11243d] border border-[#f5a623]/40 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#fef3c7]">
                          {isRtl ? p.titleAr : p.titleEn}
                        </span>
                        <span className="font-num text-xs font-bold text-[#fbbf24]">
                          {lst.askingPriceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                        </span>
                      </div>
                      {lst.description && <p className="text-[11px] text-[#cbd5e1]">{lst.description}</p>}
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-[#93c5fd]">
                          {lst.offers.filter((o) => o.status === 'pending').length} {isRtl ? 'عروض معلّقة' : 'pending offers'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSimulateNewOffer(lst.propertyId)}
                          className="px-2.5 py-1 rounded-lg bg-[#1e3a5f] text-[#93c5fd] text-[10px] font-bold cursor-pointer"
                        >
                          {isRtl ? 'تحديث العروض' : 'Check New Offers'}
                        </button>
                      </div>

                      {lst.offers.filter((o) => o.status === 'pending').map((off) => (
                        <div key={off.id} className="p-2 rounded-lg bg-[#0b1829] border border-white/10 flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-[#fde68a]">{isRtl ? off.buyerNameAr : off.buyerNameEn}</span>
                            <span className="font-num text-[#4ade80]">{off.amountEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}</span>
                          </div>
                          <div className="text-[10px] text-[#cbd5e1]">{isRtl ? off.messageAr : off.messageEn}</div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => onAcceptOffer(lst.propertyId, off)}
                              className="flex-1 py-1.5 rounded-lg bg-[#16a34a] text-white text-[11px] font-extrabold cursor-pointer"
                            >
                              {isRtl ? 'اقبل البيع' : 'Accept Sale'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onRejectOffer(lst.propertyId, off.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#7f1d1d] text-white text-[11px] font-bold cursor-pointer"
                            >
                              {isRtl ? 'رفض' : 'Reject'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
