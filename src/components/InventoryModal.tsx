import { useState } from 'react';
import { Backpack, X, Wrench, Utensils, Coffee, Sofa, Cpu, Sparkles } from 'lucide-react';
import { ItemVisual } from './ItemVisual';
import { ALL_ITEMS_BY_ID } from '../data/catalog';
import { t } from '../data/i18n';
import { InventoryCategory, InventoryItem, Language, PlacedFurniture } from '../types';

interface InventoryModalProps {
  lang: Language;
  inventory: InventoryItem[];
  placedFurniture: PlacedFurniture[];
  onConsumeItem: (itemId: string) => void;
  onRepairTool: (itemId: string) => void;
  onToggleFurniture: (itemId: string) => void;
  onDiscardSpoiled?: (itemId: string) => void;
  onClose: () => void;
}

export function InventoryModal({
  lang,
  inventory,
  placedFurniture,
  onConsumeItem,
  onRepairTool,
  onToggleFurniture,
  onDiscardSpoiled,
  onClose,
}: InventoryModalProps) {
  const isRtl = lang === 'ar-eg';
  const [cat, setCat] = useState<InventoryCategory>('drinks');

  const tabs: { id: InventoryCategory; label: string; icon: typeof Backpack }[] = [
    { id: 'drinks', label: t(lang, 'invDrinks'), icon: Coffee },
    { id: 'food', label: t(lang, 'invFood'), icon: Utensils },
    { id: 'tools', label: t(lang, 'invTools'), icon: Wrench },
    { id: 'parts', label: t(lang, 'invParts'), icon: Cpu },
    { id: 'household', label: t(lang, 'invHousehold'), icon: Sparkles },
    { id: 'furniture', label: t(lang, 'invFurniture'), icon: Sofa },
  ];

  const items = inventory.filter((it) => it.category === cat && it.quantity > 0);

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/70">
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#0c1a2e] border-2 border-[#38bdf8]/45 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#122644] border-b border-white/10">
          <div className="flex items-center gap-3">
            <Backpack className="w-5 h-5 text-[#38bdf8]" />
            <h2 className="text-lg font-extrabold text-[#fef3c7]">{t(lang, 'inventory')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#fef3c7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 px-4 py-2.5 bg-[#0a1628] border-b border-white/10 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = cat === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCat(tab.id)}
                className={`min-h-[38px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                  active ? 'bg-[#38bdf8] text-[#0a1628]' : 'bg-[#142742] text-[#dce6f2] hover:bg-[#1d365a]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-4 overflow-y-auto mefak-scroll">
          {items.length === 0 ? (
            <div className="text-center py-10 text-sm text-[#cbd5e1]">{t(lang, 'emptyCategory')}</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {items.map((entry) => {
                const def = ALL_ITEMS_BY_ID[entry.id];
                if (!def) return null;
                const furn = placedFurniture.find((f) => f.itemId === entry.id);
                const dur = Math.round(entry.durability ?? 100);
                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#11243f] border border-white/10"
                  >
                    <ItemVisual icon={def.icon} color={def.color} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#fef3c7] truncate">
                        {isRtl ? def.nameAr : def.nameEn}
                      </div>
                      <div className="flex items-center flex-wrap gap-2 text-xs text-[#cbd5e1] mt-0.5">
                        <span>{t(lang, 'qty')}: <span className="font-num text-[#fbbf24]">{entry.quantity}</span></span>
                        {def.perishable && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-num ${
                              entry.spoiled
                                ? 'bg-[#7f1d1d] text-[#fecaca]'
                                : (entry.freshness ?? 100) < 35
                                ? 'bg-[#78350f] text-[#fde68a]'
                                : 'bg-[#14532d] text-[#bbf7d0]'
                            }`}
                          >
                            {entry.spoiled ? (isRtl ? 'باظ!' : 'Spoiled') : `${Math.round(entry.freshness ?? 100)}%`}
                          </span>
                        )}
                        {cat === 'tools' && (
                          <>
                            <span>·</span>
                            <span>
                              {t(lang, 'durability')}:{' '}
                              <span className={`font-num font-bold ${dur < 25 ? 'text-[#ef4444]' : 'text-[#4ade80]'}`}>
                                {dur}%
                              </span>
                            </span>
                          </>
                        )}
                      </div>
                      {cat === 'tools' && (
                        <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden mt-1.5">
                          <div
                            className="h-full"
                            style={{
                              width: `${dur}%`,
                              backgroundColor: dur < 25 ? '#ef4444' : dur < 60 ? '#f59e0b' : '#4ade80',
                            }}
                          />
                        </div>
                      )}
                    </div>

                    {(cat === 'drinks' || cat === 'food' || entry.id === 'house_medkit') && (
                      entry.spoiled && onDiscardSpoiled ? (
                        <button
                          type="button"
                          onClick={() => onDiscardSpoiled(entry.id)}
                          className="min-h-[38px] px-3 rounded-lg bg-[#991b1b] hover:bg-[#b91c1c] text-[#fecaca] text-xs font-extrabold cursor-pointer shrink-0"
                        >
                          {isRtl ? 'ارمي' : 'Discard'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={Boolean(entry.spoiled)}
                          onClick={() => onConsumeItem(entry.id)}
                          className={`min-h-[38px] px-3.5 rounded-lg text-xs font-extrabold shrink-0 ${
                            entry.spoiled
                              ? 'bg-white/10 text-white/35 cursor-not-allowed'
                              : 'bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] cursor-pointer'
                          }`}
                        >
                          {cat === 'drinks' ? t(lang, 'drinkItem') : cat === 'food' ? t(lang, 'eatItem') : t(lang, 'useItem')}
                        </button>
                      )
                    )}

                    {cat === 'tools' && dur < 100 && (
                      <button
                        type="button"
                        onClick={() => onRepairTool(entry.id)}
                        className="min-h-[38px] px-3 rounded-lg bg-[#16a34a] hover:bg-[#22c55e] text-white text-xs font-bold cursor-pointer shrink-0"
                      >
                        {t(lang, 'repairTool')}
                      </button>
                    )}

                    {cat === 'furniture' && (
                      <button
                        type="button"
                        onClick={() => onToggleFurniture(entry.id)}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer shrink-0 ${
                          furn?.placed
                            ? 'bg-white/15 text-[#fef3c7] hover:bg-white/25'
                            : 'bg-[#38bdf8] text-[#0a1628] hover:bg-[#7dd3fc]'
                        }`}
                      >
                        {furn?.placed ? t(lang, 'removeFurniture') : t(lang, 'placeFurniture')}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
