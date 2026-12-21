import { X, Shirt, Scissors, UtensilsCrossed } from 'lucide-react';
import { BEARD_STYLES, CLOTHING_CATALOG, ClothingItemDef, HAIR_STYLES, RESTAURANT_MENU } from '../data/shops';
import { t } from '../data/i18n';
import { BeardStyleId, GameMode, HairStyleId, Language, PlayerAppearance, StoreItemDef } from '../types';

export function ClothingStoreModal({
  lang,
  mode,
  money,
  appearance,
  onSelectOrBuy,
  onClose,
}: {
  lang: Language;
  mode: GameMode;
  money: number;
  appearance: PlayerAppearance;
  onSelectOrBuy: (item: ClothingItemDef) => void;
  onClose: () => void;
}) {
  const isRtl = lang === 'ar-eg';
  const slots: { id: ClothingItemDef['slot']; labelAr: string; labelEn: string }[] = [
    { id: 'shirt', labelAr: 'تيشيرتات وقمصان', labelEn: 'Shirts' },
    { id: 'pants', labelAr: 'بناطيل', labelEn: 'Trousers' },
    { id: 'jacket', labelAr: 'جواكت', labelEn: 'Jackets' },
    { id: 'shoes', labelAr: 'جزم وكوتشيات', labelEn: 'Shoes' },
    { id: 'outfit', labelAr: 'أطقم كاملة وجلاليب', labelEn: 'Full Outfits' },
  ];

  const isEquipped = (it: ClothingItemDef) => {
    if (it.slot === 'shirt') return appearance.shirtColor === it.color;
    if (it.slot === 'pants') return appearance.pantsColor === it.color;
    if (it.slot === 'shoes') return appearance.shoesColor === it.color;
    if (it.slot === 'jacket') return (it.id === 'jacket_none' && !appearance.jacketColor) || appearance.jacketColor === it.color;
    return appearance.outfit === it.outfitType;
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center p-3 bg-black/75">
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#0c1a2e] border-2 border-[#a855f7]/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#2e1065] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Shirt className="w-5 h-5 text-[#e9d5ff]" />
            <div>
              <h2 className="text-lg font-extrabold text-[#fef3c7]">{isRtl ? 'محل هدوم الحارة' : 'Harah Clothing Store'}</h2>
              <p className="text-[11px] text-[#e9d5ff] font-num">
                {t(lang, 'money')}: {mode === 'sandbox' ? '∞' : money.toLocaleString()} {t(lang, 'egp')}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto mefak-scroll flex flex-col gap-4">
          {slots.map((slot) => (
            <div key={slot.id}>
              <div className="text-xs font-extrabold text-[#d8b4fe] mb-2">{isRtl ? slot.labelAr : slot.labelEn}</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CLOTHING_CATALOG.filter((c) => c.slot === slot.id).map((it) => {
                  const owned = it.priceEgp === 0 || appearance.ownedClothingIds.includes(it.id);
                  const equipped = isEquipped(it);
                  const canAfford = mode === 'sandbox' || money >= it.priceEgp;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      disabled={!owned && !canAfford}
                      onClick={() => onSelectOrBuy(it)}
                      className={`p-2.5 rounded-xl border text-start flex items-center gap-2.5 cursor-pointer ${
                        equipped ? 'bg-[#3b0764] border-[#f5a623]' : 'bg-[#142742] border-white/10 hover:border-white/30'
                      } ${!owned && !canAfford ? 'opacity-45 cursor-not-allowed' : ''}`}
                    >
                      <span className="w-8 h-8 rounded-lg border border-white/25 shrink-0" style={{ backgroundColor: it.color }} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{isRtl ? it.nameAr : it.nameEn}</div>
                        <div className="text-[10px] font-num text-[#fbbf24]">
                          {equipped ? (isRtl ? 'لابسه ✓' : 'Equipped ✓') : owned ? (isRtl ? 'عندك (البس)' : 'Owned (Wear)') : `${it.priceEgp} ${t(lang, 'egp')}`}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BarbershopModal({
  lang,
  mode,
  money,
  appearance,
  onSelectHair,
  onSelectBeard,
  onClose,
}: {
  lang: Language;
  mode: GameMode;
  money: number;
  appearance: PlayerAppearance;
  onSelectHair: (style: HairStyleId, cost: number) => void;
  onSelectBeard: (style: BeardStyleId, cost: number) => void;
  onClose: () => void;
}) {
  const isRtl = lang === 'ar-eg';
  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center p-3 bg-black/75">
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#0c1a2e] border-2 border-[#ec4899]/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#500724] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Scissors className="w-5 h-5 text-[#fbcfe8]" />
            <div>
              <h2 className="text-lg font-extrabold text-[#fef3c7]">{isRtl ? 'حلاق المعلم' : "El-Moallem's Barbershop"}</h2>
              <p className="text-[11px] text-[#fbcfe8] font-num">
                {t(lang, 'money')}: {mode === 'sandbox' ? '∞' : money.toLocaleString()} {t(lang, 'egp')}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto mefak-scroll flex flex-col gap-4">
          <div>
            <div className="text-xs font-extrabold text-[#f9a8d4] mb-2">{isRtl ? 'قصّات الشعر والطاقية' : 'Hairstyles & Caps'}</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {HAIR_STYLES.map((h) => {
                const owned = h.priceEgp === 0 || appearance.ownedHairIds.includes(h.id);
                const eq = appearance.hairStyle === h.id;
                const ok = owned || mode === 'sandbox' || money >= h.priceEgp;
                return (
                  <button
                    key={h.id}
                    type="button"
                    disabled={!ok}
                    onClick={() => onSelectHair(h.id, owned ? 0 : h.priceEgp)}
                    className={`p-3 rounded-xl border text-xs font-bold cursor-pointer ${
                      eq ? 'bg-[#831843] border-[#f5a623] text-white' : 'bg-[#142742] border-white/10 text-[#e2e8f0]'
                    } ${!ok ? 'opacity-45 cursor-not-allowed' : ''}`}
                  >
                    <div>{isRtl ? h.nameAr : h.nameEn}</div>
                    <div className="font-num text-[10px] text-[#fbbf24] mt-1">
                      {eq ? (isRtl ? 'شعرك دلوقتي ✓' : 'Active ✓') : owned ? (isRtl ? 'متاح مجاناً' : 'Apply Free') : `${h.priceEgp} ${t(lang, 'egp')}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-extrabold text-[#f9a8d4] mb-2">{isRtl ? 'الدقن والشنب' : 'Beard & Mustache'}</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BEARD_STYLES.map((b) => {
                const owned = b.priceEgp === 0 || appearance.ownedBeardIds.includes(b.id);
                const eq = appearance.beardStyle === b.id;
                const ok = owned || mode === 'sandbox' || money >= b.priceEgp;
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={!ok}
                    onClick={() => onSelectBeard(b.id, owned ? 0 : b.priceEgp)}
                    className={`p-3 rounded-xl border text-xs font-bold cursor-pointer ${
                      eq ? 'bg-[#831843] border-[#f5a623] text-white' : 'bg-[#142742] border-white/10 text-[#e2e8f0]'
                    } ${!ok ? 'opacity-45 cursor-not-allowed' : ''}`}
                  >
                    <div>{isRtl ? b.nameAr : b.nameEn}</div>
                    <div className="font-num text-[10px] text-[#fbbf24] mt-1">
                      {eq ? '✓' : owned ? (isRtl ? 'مجاناً' : 'Free') : `${b.priceEgp} ${t(lang, 'egp')}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RestaurantModal({
  lang,
  mode,
  money,
  onBuyMeal,
  onClose,
}: {
  lang: Language;
  mode: GameMode;
  money: number;
  onBuyMeal: (item: StoreItemDef) => void;
  onClose: () => void;
}) {
  const isRtl = lang === 'ar-eg';
  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center p-3 bg-black/75">
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#0c1a2e] border-2 border-[#ef4444]/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#450a0a] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <UtensilsCrossed className="w-5 h-5 text-[#fca5a5]" />
            <div>
              <h2 className="text-lg font-extrabold text-[#fef3c7]">{isRtl ? 'مطعم أبو علي' : 'Abu Ali Restaurant'}</h2>
              <p className="text-[11px] text-[#fecaca] font-num">
                {t(lang, 'money')}: {mode === 'sandbox' ? '∞' : money.toLocaleString()} {t(lang, 'egp')}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto mefak-scroll grid grid-cols-1 sm:grid-cols-2 gap-3">
          {RESTAURANT_MENU.map((m) => {
            const ok = mode === 'sandbox' || money >= m.priceEgp;
            return (
              <div key={m.id} className="p-3.5 rounded-xl bg-[#142742] border border-white/10 flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex justify-between gap-2 text-sm font-extrabold text-[#fef3c7]">
                    <span>{isRtl ? m.nameAr : m.nameEn}</span>
                    <span className="font-num text-[#fbbf24]">{m.priceEgp} {t(lang, 'egp')}</span>
                  </div>
                  <p className="text-[11px] text-[#cbd5e1] mt-1">{isRtl ? m.descAr : m.descEn}</p>
                  <div className="text-[10px] text-[#4ade80] font-num mt-1.5">
                    +{m.hungerRestore} {t(lang, 'needsHunger')} · +{m.energyRestore ?? 0} {t(lang, 'needsEnergy')}
                    {m.shelfLifeHours ? ` · ${isRtl ? `صلاحية ${m.shelfLifeHours} س` : `Shelf ${m.shelfLifeHours}h`}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!ok}
                  onClick={() => onBuyMeal(m)}
                  className={`min-h-[40px] rounded-xl text-xs font-extrabold ${ok ? 'bg-[#ef4444] hover:bg-[#f87171] text-white cursor-pointer' : 'bg-white/10 text-white/35 cursor-not-allowed'}`}
                >
                  {t(lang, 'buy')}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
