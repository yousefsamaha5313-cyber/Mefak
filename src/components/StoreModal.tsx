import { useState } from 'react';
import {
  ShoppingBag,
  X,
  Sofa,
  Wrench,
  Utensils,
  Sparkles,
  Plus,
  Minus,
} from 'lucide-react';
import { STORE_ITEMS } from '../data/catalog';
import { t } from '../data/i18n';
import { GameMode, Language, StoreCategory, StoreItemDef } from '../types';

interface StoreModalProps {
  lang: Language;
  mode: GameMode;
  money: number;
  ownedFurnitureIds: string[];
  onBuy: (item: StoreItemDef, qty: number) => void;
  onClose: () => void;
}

export function StoreModal({
  lang,
  mode,
  money,
  ownedFurnitureIds,
  onBuy,
  onClose,
}: StoreModalProps) {
  const isRtl = lang === 'ar-eg';
  const [category, setCategory] = useState<StoreCategory>('food');
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({});

  const cats: { id: StoreCategory; label: string; icon: typeof Sofa }[] = [
    { id: 'food', label: t(lang, 'catFood'), icon: Utensils },
    { id: 'workshop', label: t(lang, 'catWorkshop'), icon: Wrench },
    { id: 'furniture', label: t(lang, 'catFurniture'), icon: Sofa },
    { id: 'household', label: t(lang, 'catHousehold'), icon: Sparkles },
  ];

  const items = STORE_ITEMS.filter((it) => it.category === category);
  const getQty = (id: string) => qtyMap[id] ?? 1;
  const setQty = (id: string, q: number) =>
    setQtyMap((prev) => ({ ...prev, [id]: Math.max(1, Math.min(20, q)) }));

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/70">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0c1a2e] border-2 border-[#f5a623]/55 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#122644] border-b border-[#f5a623]/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f5a623] flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-[#0a1628]" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#fef3c7]">{t(lang, 'store')}</h2>
              <p className="text-xs text-[#cbd5e1]">{t(lang, 'storeSubtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-num text-sm font-bold text-[#fbbf24]">
              {mode === 'sandbox' ? '∞' : money.toLocaleString()} {t(lang, 'egp')}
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

        {/* Category tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 bg-[#0a1628] border-b border-white/10 overflow-x-auto">
          {cats.map((c) => {
            const Icon = c.icon;
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`min-h-[40px] px-4 rounded-xl flex items-center gap-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#f5a623] text-[#0a1628]'
                    : 'bg-[#142742] text-[#dce6f2] hover:bg-[#1d365a]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>

        {/* Grid */}
        <div className="p-4 overflow-y-auto mefak-scroll grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => {
            const isFurn = item.invCategory === 'furniture';
            const owned = isFurn && ownedFurnitureIds.includes(item.id);
            const qty = isFurn ? 1 : getQty(item.id);
            const total = item.priceEgp * qty;
            const canAfford = mode === 'sandbox' || money >= total;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between p-3.5 rounded-xl bg-[#11243f] border border-white/10"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
                    style={{ backgroundColor: item.color }}
                  >
                    <ShoppingBag className="w-5 h-5 text-white drop-shadow" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[#fef3c7] leading-snug">
                      {isRtl ? item.nameAr : item.nameEn}
                    </div>
                    <div className="text-[11px] text-[#cbd5e1] mt-0.5 line-clamp-2">
                      {isRtl ? item.descAr : item.descEn}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-white/10">
                  <div className="font-num text-sm font-bold text-[#fbbf24]">
                    {total} {t(lang, 'egp')}
                  </div>

                  {owned ? (
                    <span className="text-xs font-bold text-[#4ade80]">{t(lang, 'placedLabel')}</span>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      {!isFurn && (
                        <div className="flex items-center bg-[#0a1628] rounded-lg border border-white/15">
                          <button
                            type="button"
                            onClick={() => setQty(item.id, qty - 1)}
                            className="w-7 h-7 flex items-center justify-center text-[#dce6f2] hover:text-[#fbbf24] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-num text-xs w-5 text-center text-white">{qty}</span>
                          <button
                            type="button"
                            onClick={() => setQty(item.id, qty + 1)}
                            className="w-7 h-7 flex items-center justify-center text-[#dce6f2] hover:text-[#fbbf24] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          onBuy(item, qty);
                          setQty(item.id, 1);
                        }}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-extrabold cursor-pointer ${
                          canAfford
                            ? 'bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628]'
                            : 'bg-white/10 text-white/35 cursor-not-allowed'
                        }`}
                      >
                        {t(lang, 'buy')}
                      </button>
                    </div>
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
