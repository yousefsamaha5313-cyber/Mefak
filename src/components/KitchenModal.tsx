import { useEffect, useState } from 'react';
import { Flame, ChefHat, X, CheckCircle2, Refrigerator, UtensilsCrossed } from 'lucide-react';
import { ALL_ITEMS_BY_ID, RECIPES } from '../data/catalog';
import { t } from '../data/i18n';
import { InventoryItem, Language, RecipeDef } from '../types';

interface KitchenModalProps {
  lang: Language;
  inventory: InventoryItem[];
  onCookAndEat: (recipe: RecipeDef) => void;
  onOpenStore: () => void;
  onClose: () => void;
}

export function KitchenModal({
  lang,
  inventory,
  onCookAndEat,
  onOpenStore,
  onClose,
}: KitchenModalProps) {
  const isRtl = lang === 'ar-eg';
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeDef>(RECIPES[0]);
  const [step, setStep] = useState<'fridge' | 'prep' | 'cook' | 'serve'>('fridge');
  const [cookPct, setCookPct] = useState(0);

  const getItem = (id: string) => inventory.find((i) => i.id === id);
  const isSpoiled = (id: string) => Boolean(getItem(id)?.spoiled);
  const getFreshQty = (id: string) => {
    const it = getItem(id);
    if (!it || it.spoiled) return 0;
    return it.quantity;
  };
  const hasAll = (rec: RecipeDef) => rec.ingredients.every((ing) => getFreshQty(ing.itemId) >= ing.qty);

  useEffect(() => {
    if (step !== 'cook') return;
    setCookPct(0);
    const totalMs = selectedRecipe.cookSeconds * 1000;
    const start = Date.now();
    const id = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / totalMs) * 100);
      setCookPct(pct);
      if (pct >= 100) {
        window.clearInterval(id);
        setStep('serve');
      }
    }, 80);
    return () => window.clearInterval(id);
  }, [step, selectedRecipe]);

  const canCookSelected = hasAll(selectedRecipe);

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/72">
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#101c2a] border-2 border-[#f59e0b]/55 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#1b2e42] border-b border-white/10">
          <div className="flex items-center gap-3">
            <ChefHat className="w-5 h-5 text-[#fbbf24]" />
            <h2 className="text-lg font-extrabold text-[#fef3c7]">{t(lang, 'kitchenTitle')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#fef3c7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-4 gap-1.5 px-4 py-2.5 bg-[#0a1420] border-b border-white/10 text-[11px] font-bold">
          {(['fridge', 'prep', 'cook', 'serve'] as const).map((st, idx) => {
            const active = step === st;
            const label =
              st === 'fridge'
                ? t(lang, 'kitchenStepFridge')
                : st === 'prep'
                ? t(lang, 'kitchenStepPrep')
                : st === 'cook'
                ? t(lang, 'kitchenStepCook')
                : t(lang, 'kitchenStepServe');
            return (
              <div
                key={st}
                className={`px-2 py-1.5 rounded-lg text-center truncate ${
                  active ? 'bg-[#f5a623] text-[#0a1628]' : 'bg-white/5 text-[#cbd5e1]'
                }`}
              >
                <span className="hidden sm:inline">{label}</span>
                <span className="sm:hidden">{idx + 1}</span>
              </div>
            );
          })}
        </div>

        <div className="p-4 overflow-y-auto mefak-scroll flex flex-col gap-4">
          {step === 'fridge' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {RECIPES.map((rec) => {
                  const ok = hasAll(rec);
                  const active = selectedRecipe.id === rec.id;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setSelectedRecipe(rec)}
                      className={`text-start p-3 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1f3652] border-[#f5a623]'
                          : 'bg-[#142538] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#fef3c7]">
                          {isRtl ? rec.nameAr : rec.nameEn}
                        </span>
                        <span className={`font-num text-[11px] font-bold ${ok ? 'text-[#4ade80]' : 'text-[#ef4444]'}`}>
                          +{rec.hungerRestore}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#cbd5e1] mt-1">
                        {isRtl ? rec.descAr : rec.descEn}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {rec.ingredients.map((ing) => {
                          const have = getFreshQty(ing.itemId);
                          const bad = isSpoiled(ing.itemId);
                          const def = ALL_ITEMS_BY_ID[ing.itemId];
                          return (
                            <span
                              key={ing.itemId}
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                                have >= ing.qty && !bad
                                  ? 'bg-[#14532d]/80 text-[#bbf7d0]'
                                  : 'bg-[#7f1d1d]/80 text-[#fecaca]'
                              }`}
                            >
                              {isRtl ? def?.nameAr : def?.nameEn} ({have}/{ing.qty}){bad ? (isRtl ? ' · باظ!' : ' · Spoiled!') : ''}
                            </span>
                          );
                        })}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-2.5">
                {!canCookSelected && (
                  <button
                    type="button"
                    onClick={onOpenStore}
                    className="min-h-[44px] px-4 rounded-xl bg-[#163056] hover:bg-[#1e3f70] text-[#fbbf24] text-xs font-bold cursor-pointer"
                  >
                    {t(lang, 'missingIngredients')}
                  </button>
                )}
                <button
                  type="button"
                  disabled={!canCookSelected}
                  onClick={() => setStep('prep')}
                  className={`min-h-[44px] px-5 rounded-xl flex items-center gap-2 text-sm font-extrabold cursor-pointer ${
                    canCookSelected
                      ? 'bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628]'
                      : 'bg-white/10 text-white/35 cursor-not-allowed'
                  }`}
                >
                  <Refrigerator className="w-4 h-4" />
                  <span>{t(lang, 'takeFromFridge')}</span>
                </button>
              </div>
            </>
          )}

          {step === 'prep' && (
            <div className="flex flex-col items-center text-center gap-4 py-6">
              <UtensilsCrossed className="w-12 h-12 text-[#fbbf24]" />
              <div className="text-lg font-extrabold text-[#fef3c7]">
                {isRtl ? selectedRecipe.nameAr : selectedRecipe.nameEn}
              </div>
              <div className="flex flex-wrap justify-center gap-2 max-w-md">
                {selectedRecipe.ingredients.map((ing) => (
                  <span key={ing.itemId} className="px-3 py-1 rounded-lg bg-[#1c334d] text-xs font-bold text-[#fde68a]">
                    {isRtl ? ALL_ITEMS_BY_ID[ing.itemId]?.nameAr : ALL_ITEMS_BY_ID[ing.itemId]?.nameEn}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setStep('cook')}
                className="min-h-[48px] px-6 rounded-xl bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] text-sm font-extrabold flex items-center gap-2 cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                <span>{t(lang, 'turnOnStove')}</span>
              </button>
            </div>
          )}

          {step === 'cook' && (
            <div className="flex flex-col items-center text-center gap-4 py-8">
              <Flame className="w-14 h-14 text-[#f97316]" />
              <div className="text-base font-bold text-[#fef3c7]">
                {isRtl ? selectedRecipe.nameAr : selectedRecipe.nameEn}
              </div>
              <div className="w-full max-w-sm h-4 rounded-full bg-white/15 overflow-hidden border border-[#f5a623]/40">
                <div className="h-full bg-[#f59e0b]" style={{ width: `${cookPct}%` }} />
              </div>
              <span className="font-num text-sm text-[#fbbf24]">{Math.round(cookPct)}%</span>
            </div>
          )}

          {step === 'serve' && (
            <div className="flex flex-col items-center text-center gap-4 py-8">
              <CheckCircle2 className="w-14 h-14 text-[#4ade80]" />
              <div className="text-lg font-extrabold text-[#fef3c7]">
                {isRtl ? selectedRecipe.nameAr : selectedRecipe.nameEn}
              </div>
              <div className="text-xs text-[#bbf7d0] font-num">
                +{selectedRecipe.hungerRestore} {t(lang, 'needsHunger')} · +{selectedRecipe.energyRestore} {t(lang, 'needsEnergy')}
              </div>
              <button
                type="button"
                onClick={() => {
                  onCookAndEat(selectedRecipe);
                  setStep('fridge');
                  onClose();
                }}
                className="min-h-[48px] px-7 rounded-xl bg-[#16a34a] hover:bg-[#22c55e] text-white text-sm font-extrabold cursor-pointer"
              >
                {t(lang, 'serveAndEat')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
