import { X, Refrigerator, Backpack, ArrowRight, ArrowLeft, Trash2, ChefHat } from 'lucide-react';
import { ALL_ITEMS_BY_ID } from '../data/catalog';
import { t } from '../data/i18n';
import { InventoryItem, Language } from '../types';

interface FridgeStorageModalProps {
  lang: Language;
  inventory: InventoryItem[];
  fridgeStorage: InventoryItem[];
  onMoveToFridge: (itemId: string, qty: number) => void;
  onMoveToInventory: (itemId: string, qty: number) => void;
  onDiscardSpoiled: (location: 'fridge' | 'inventory', itemId: string) => void;
  onOpenKitchen: () => void;
  onClose: () => void;
}

export function FridgeStorageModal({
  lang,
  inventory,
  fridgeStorage,
  onMoveToFridge,
  onMoveToInventory,
  onDiscardSpoiled,
  onOpenKitchen,
  onClose,
}: FridgeStorageModalProps) {
  const isRtl = lang === 'ar-eg';
  const foodInv = inventory.filter((i) => i.category === 'food' || i.category === 'drinks');

  const renderFreshBadge = (it: InventoryItem) => {
    const def = ALL_ITEMS_BY_ID[it.id];
    if (!def?.perishable) return null;
    const pct = Math.round(it.freshness ?? 100);
    const spoiled = it.spoiled || pct <= 0;
    const col = spoiled ? 'bg-[#7f1d1d] text-[#fecaca]' : pct < 35 ? 'bg-[#78350f] text-[#fde68a]' : 'bg-[#14532d] text-[#bbf7d0]';
    return (
      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md font-num ${col}`}>
        {spoiled ? (isRtl ? 'باظ!' : 'Spoiled') : `${pct}%`}
      </span>
    );
  };

  const renderList = (items: InventoryItem[], location: 'fridge' | 'inventory') => {
    if (items.length === 0) {
      return (
        <div className="text-center text-xs text-[#94a3b8] py-8">
          {location === 'fridge' ? (isRtl ? 'التلاجة فاضية دلوقتي.' : 'Fridge is empty.') : (isRtl ? 'مفيش أكل في الشنطة.' : 'No food in inventory.')}
        </div>
      );
    }
    return items.map((it) => {
      const def = ALL_ITEMS_BY_ID[it.id];
      return (
        <div key={it.id} className="p-2.5 rounded-xl bg-[#132944] border border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-[#fef3c7] truncate">{isRtl ? def?.nameAr ?? it.id : def?.nameEn ?? it.id}</span>
              {renderFreshBadge(it)}
            </div>
            <div className="text-[10px] font-num text-[#94a3b8] mt-0.5">×{it.quantity}</div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {it.spoiled && (
              <button
                type="button"
                onClick={() => onDiscardSpoiled(location, it.id)}
                className="p-1.5 rounded-lg bg-[#7f1d1d] text-[#fecaca] cursor-pointer"
                title={isRtl ? 'ارمي البايظ' : 'Discard'}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => (location === 'inventory' ? onMoveToFridge(it.id, 1) : onMoveToInventory(it.id, 1))}
              className="px-2.5 py-1.5 rounded-lg bg-[#0ea5e9] hover:bg-[#38bdf8] text-[#082f49] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
            >
              {location === 'inventory' ? (
                <>
                  <span>{isRtl ? 'حط' : 'Store'}</span>
                  {isRtl ? <ArrowLeft className="w-3 h-3" /> : <ArrowRight className="w-3 h-3" />}
                </>
              ) : (
                <>
                  {isRtl ? <ArrowRight className="w-3 h-3" /> : <ArrowLeft className="w-3 h-3" />}
                  <span>{isRtl ? 'خد' : 'Take'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      );
    });
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center p-3 bg-black/75">
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#0c1a2e] border-2 border-[#38bdf8]/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0f2942] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Refrigerator className="w-5 h-5 text-[#38bdf8]" />
            <div>
              <h2 className="text-lg font-extrabold text-[#fef3c7]">{isRtl ? 'تلاجة البيت وحفظ الأكل' : 'Home Refrigerator Storage'}</h2>
              <p className="text-[11px] text-[#bae6fd]">{isRtl ? 'الأكل جوّه التلاجة بيقعد طازة 3.5× أطول!' : 'Food stays fresh 3.5× longer inside the fridge.'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenKitchen}
              className="px-3 py-1.5 rounded-lg bg-[#f5a623] text-[#0a1628] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
            >
              <ChefHat className="w-3.5 h-3.5" />
              <span>{isRtl ? 'اطبخ' : 'Cook'}</span>
            </button>
            <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto mefak-scroll grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <div className="text-xs font-extrabold text-[#fde68a] flex items-center gap-1.5">
              <Backpack className="w-4 h-4" />
              <span>{isRtl ? 'شنطتك (بره التلاجة)' : 'Your Inventory (Room Temp)'}</span>
            </div>
            {renderList(foodInv, 'inventory')}
          </div>

          <div className="flex flex-col gap-2">
            <div className="text-xs font-extrabold text-[#7dd3fc] flex items-center gap-1.5">
              <Refrigerator className="w-4 h-4" />
              <span>{isRtl ? 'جوّه التلاجة (مُبرّد)' : 'Inside Fridge (Chilled)'}</span>
            </div>
            {renderList(fridgeStorage, 'fridge')}
          </div>
        </div>
        <span className="sr-only">{t(lang, 'close')}</span>
      </div>
    </div>
  );
}
