import { Coffee, X, Droplets, Flame } from 'lucide-react';
import { COFFEE_MENU } from '../data/catalog';
import { t } from '../data/i18n';
import { GameMode, Language, StoreItemDef } from '../types';

interface CoffeeShopModalProps {
  lang: Language;
  mode: GameMode;
  money: number;
  onBuyDrink: (item: StoreItemDef) => void;
  onClose: () => void;
}

export function CoffeeShopModal({ lang, mode, money, onBuyDrink, onClose }: CoffeeShopModalProps) {
  const isRtl = lang === 'ar-eg';

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/65">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#1d120d] border-2 border-[#f5a623]/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#3b1c10] border-b border-[#f5a623]/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f5a623]/20 border border-[#f5a623]/50 flex items-center justify-center">
              <Coffee className="w-5 h-5 text-[#fbbf24]" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#fef3c7]">{t(lang, 'coffeeTitle')}</h2>
              <p className="text-xs text-[#e5c9a8]">{t(lang, 'coffeeSubtitle')}</p>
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

        <div className="p-4 overflow-y-auto mefak-scroll grid grid-cols-1 sm:grid-cols-2 gap-3">
          {COFFEE_MENU.map((drink) => {
            const canAfford = mode === 'sandbox' || money >= drink.priceEgp;
            return (
              <div
                key={drink.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-[#2c1912] border border-[#f5a623]/20"
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
                  style={{ backgroundColor: drink.color }}
                >
                  {drink.icon === 'water' ? (
                    <Droplets className="w-6 h-6 text-white" />
                  ) : drink.icon === 'sahlab' ? (
                    <Flame className="w-6 h-6 text-[#78350f]" />
                  ) : (
                    <Coffee className="w-6 h-6 text-[#fef3c7]" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[#fef3c7] truncate">
                    {isRtl ? drink.nameAr : drink.nameEn}
                  </div>
                  <div className="text-[11px] text-[#d6bfa9] line-clamp-1">
                    {isRtl ? drink.descAr : drink.descEn}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[11px] font-num text-[#fbbf24]">
                    <span>{drink.priceEgp} {t(lang, 'egp')}</span>
                    {drink.thirstRestore && <span className="text-[#7dd3fc]">+{drink.thirstRestore} H2O</span>}
                    {drink.energyRestore && <span className="text-[#86efac]">+{drink.energyRestore} EN</span>}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyDrink(drink)}
                  className={`min-h-[40px] px-3.5 rounded-lg text-xs font-extrabold transition-colors shrink-0 cursor-pointer ${
                    canAfford
                      ? 'bg-[#f5a623] hover:bg-[#fbbf24] text-[#1d120d]'
                      : 'bg-white/10 text-white/35 cursor-not-allowed'
                  }`}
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
