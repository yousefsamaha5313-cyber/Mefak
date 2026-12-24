import { X, Wrench, Paintbrush, Gauge, CircleDot, DollarSign, Fuel } from 'lucide-react';
import { calculateResaleValue, PAINT_SWATCHES, VEHICLE_BY_ID, WHEEL_OPTIONS } from '../data/vehicles';
import { t } from '../data/i18n';
import { GameMode, Language, OwnedVehicle, WheelStyle } from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

interface GarageModalProps {
  lang: Language;
  mode: GameMode;
  money: number;
  ownedVehicles: OwnedVehicle[];
  selectedVehicleId: string | null;
  onSelectVehicle: (id: string) => void;
  onRepairVehicle: (id: string, kind: 'engine' | 'tire' | 'body' | 'all', cost: number) => void;
  onRefuelVehicle: (id: string, cost: number) => void;
  onPaintVehicle: (id: string, hex: string, cost: number) => void;
  onWheelChange: (id: string, wheel: WheelStyle, cost: number) => void;
  onUpgradePerf: (id: string, cost: number) => void;
  onSellVehicle: (id: string) => void;
  onClose: () => void;
}

export function GarageModal({
  lang,
  mode,
  money,
  ownedVehicles,
  selectedVehicleId,
  onSelectVehicle,
  onRepairVehicle,
  onRefuelVehicle,
  onPaintVehicle,
  onWheelChange,
  onUpgradePerf,
  onSellVehicle,
  onClose,
}: GarageModalProps) {
  const isRtl = lang === 'ar-eg';
  const active = ownedVehicles.find((v) => v.id === selectedVehicleId) ?? ownedVehicles[0];
  const cat = active ? VEHICLE_BY_ID[active.catalogId] : null;
  const canPay = (cost: number) => mode === 'sandbox' || money >= cost;

  const condBar = (label: string, val: number, cost: number, onFix: () => void) => (
    <div className="p-2.5 rounded-xl bg-[#0e2036] border border-white/10 flex items-center justify-between gap-3">
      <div className="flex-1">
        <div className="flex justify-between text-xs font-bold mb-1">
          <span className="text-[#e2e8f0]">{label}</span>
          <span className="font-num text-[#fbbf24]">{Math.round(val)}%</span>
        </div>
        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full"
            style={{ width: `${Math.max(0, Math.min(100, val))}%`, backgroundColor: val < 45 ? '#ef4444' : val < 75 ? '#f59e0b' : '#22c55e' }}
          />
        </div>
      </div>
      <button
        type="button"
        disabled={val >= 100 || !canPay(cost)}
        onClick={onFix}
        className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap ${
          val < 100 && canPay(cost) ? 'bg-[#22c55e] text-[#052e16] cursor-pointer' : 'bg-white/10 text-white/35 cursor-not-allowed'
        }`}
      >
        {val >= 100 ? (isRtl ? 'تمام' : 'OK') : `${cost} ${t(lang, 'egp')}`}
      </button>
    </div>
  );

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center p-3 bg-black/75">
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#0c1a2e] border-2 border-[#f97316]/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#2a1a10] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <MefakBrandLogo size="sm" />
            <Wrench className="w-5 h-5 text-[#fb923c]" />
            <div>
              <h2 className="text-lg font-extrabold text-[#fef3c7]">{isRtl ? 'جراج وميكانيكا مِفَك' : 'MEFAK Repair & Custom Garage'}</h2>
              <p className="text-[11px] text-[#fed7aa] font-num">
                {t(lang, 'money')}: {mode === 'sandbox' ? '∞' : money.toLocaleString()} {t(lang, 'egp')}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto mefak-scroll flex flex-col gap-4">
          {!active ? (
            <div className="text-center py-10 text-sm text-[#cbd5e1]">
              {isRtl ? 'معندكش أي مركبة في الجراج! افتح تطبيق "عربيتي" أو المعرض عشان تشتري واحدة.' : 'No vehicles owned yet. Visit My Ride or the Dealership first.'}
            </div>
          ) : (
            <>
              {ownedVehicles.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {ownedVehicles.map((v) => {
                    const c = VEHICLE_BY_ID[v.catalogId];
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onSelectVehicle(v.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer border ${
                          v.id === active.id ? 'bg-[#f97316] text-white border-[#f97316]' : 'bg-[#142742] text-white/80 border-white/10'
                        }`}
                      >
                        {c ? (isRtl ? c.modelAr : c.modelEn) : v.catalogId}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Condition & Repair */}
              <div>
                <div className="text-xs font-extrabold text-[#fbbf24] mb-2">{isRtl ? 'حالة المركبة والتصليح' : 'Inspection & Repairs'} — {cat ? (isRtl ? cat.modelAr : cat.modelEn) : ''}</div>
                <div className="flex flex-col gap-2">
                  {condBar(isRtl ? 'الموتور' : 'Engine', active.engineCond, Math.max(20, Math.round((100 - active.engineCond) * 2.2)), () =>
                    onRepairVehicle(active.id, 'engine', Math.max(20, Math.round((100 - active.engineCond) * 2.2)))
                  )}
                  {condBar(isRtl ? 'الكاوتش' : 'Tires', active.tireCond, Math.max(15, Math.round((100 - active.tireCond) * 1.4)), () =>
                    onRepairVehicle(active.id, 'tire', Math.max(15, Math.round((100 - active.tireCond) * 1.4)))
                  )}
                  {condBar(isRtl ? 'الصاج والدهان' : 'Body', active.bodyCond, Math.max(20, Math.round((100 - active.bodyCond) * 1.8)), () =>
                    onRepairVehicle(active.id, 'body', Math.max(20, Math.round((100 - active.bodyCond) * 1.8)))
                  )}
                  {cat && cat.type !== 'bicycle' && (() => {
                    const missingFuel = Math.max(0, 100 - (active.fuel ?? 100));
                    const refuelCost = missingFuel <= 0.5 ? 0 : Math.max(10, Math.round(missingFuel * (cat.type === 'motorcycle' ? 0.5 : 1.1)));
                    return (
                      <div className="p-2.5 rounded-xl bg-[#0e2036] border border-[#f5a623]/30 flex items-center justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex justify-between text-xs font-bold mb-1">
                            <span className="text-[#fef3c7] flex items-center gap-1.5">
                              <Fuel className="w-3.5 h-3.5 text-[#fbbf24]" />
                              {isRtl ? 'البنزين' : 'Fuel Tank'}
                            </span>
                            <span className="font-num text-[#fbbf24]">{Math.round(active.fuel ?? 100)}%</span>
                          </div>
                          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                            <div
                              className="h-full"
                              style={{
                                width: `${Math.max(0, Math.min(100, active.fuel ?? 100))}%`,
                                backgroundColor: (active.fuel ?? 100) < 25 ? '#ef4444' : '#38bdf8',
                              }}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={missingFuel <= 0.5 || !canPay(refuelCost)}
                          onClick={() => onRefuelVehicle(active.id, refuelCost)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap ${
                            missingFuel > 0.5 && canPay(refuelCost)
                              ? 'bg-[#f5a623] text-[#0a1628] cursor-pointer'
                              : 'bg-white/10 text-white/35 cursor-not-allowed'
                          }`}
                        >
                          {missingFuel <= 0.5
                            ? isRtl ? 'فل' : 'Full'
                            : isRtl ? `تفويل ${refuelCost} ج.م` : `Refuel ${refuelCost}`}
                        </button>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Paint Customization */}
              <div>
                <div className="text-xs font-extrabold text-[#fbbf24] mb-2 flex items-center gap-1.5">
                  <Paintbrush className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'دهان وتغيير اللون (يتحدث فوراً 3D)' : 'Paint Color (updates 3D live)'}</span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {PAINT_SWATCHES.map((sw) => {
                    const selected = active.paintHex.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        disabled={!selected && !canPay(sw.priceEgp)}
                        onClick={() => !selected && onPaintVehicle(active.id, sw.hex, sw.priceEgp)}
                        title={`${isRtl ? sw.nameAr : sw.nameEn} (${sw.priceEgp})`}
                        className={`h-11 rounded-xl border-2 flex flex-col items-center justify-end p-0.5 cursor-pointer ${
                          selected ? 'border-[#fbbf24] scale-105' : 'border-white/20'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      >
                        <span className="text-[9px] font-num font-bold bg-black/60 text-white px-1 rounded">{selected ? '✓' : sw.priceEgp}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Wheel Customization */}
              <div>
                <div className="text-xs font-extrabold text-[#fbbf24] mb-2 flex items-center gap-1.5">
                  <CircleDot className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'الجنوط والكاوتش' : 'Wheel Styles'}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {WHEEL_OPTIONS.map((w) => {
                    const selected = active.wheelStyle === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        disabled={!selected && !canPay(w.priceEgp)}
                        onClick={() => !selected && onWheelChange(active.id, w.id, w.priceEgp)}
                        className={`p-2 rounded-xl border text-xs font-bold cursor-pointer ${
                          selected ? 'bg-[#f5a623] text-[#0a1628] border-[#f5a623]' : 'bg-[#132944] text-white border-white/15'
                        }`}
                      >
                        <div>{isRtl ? w.nameAr : w.nameEn}</div>
                        <div className="font-num text-[10px] opacity-80">{selected ? (isRtl ? 'مُركّب' : 'Equipped') : `${w.priceEgp} ${t(lang, 'egp')}`}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Performance Upgrade + Resale */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
                <button
                  type="button"
                  disabled={active.perfLevel >= 3 || !canPay(active.perfLevel * 320)}
                  onClick={() => onUpgradePerf(active.id, active.perfLevel * 320)}
                  className={`min-h-[46px] px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 ${
                    active.perfLevel < 3 && canPay(active.perfLevel * 320)
                      ? 'bg-[#0284c7] hover:bg-[#0ea5e9] text-white cursor-pointer'
                      : 'bg-white/10 text-white/35 cursor-not-allowed'
                  }`}
                >
                  <Gauge className="w-4 h-4" />
                  <span>
                    {active.perfLevel >= 3
                      ? isRtl ? 'الأداء مستوى 3/3 (ماكس)' : 'Performance Max (3/3)'
                      : isRtl ? `تعديل موتور L${active.perfLevel}→L${active.perfLevel + 1} (${active.perfLevel * 320} ج.م)` : `Tune Engine L${active.perfLevel}→L${active.perfLevel + 1} (${active.perfLevel * 320} EGP)`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onSellVehicle(active.id)}
                  className="min-h-[46px] px-4 rounded-xl bg-[#7f1d1d] hover:bg-[#991b1b] text-[#fecaca] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <DollarSign className="w-4 h-4" />
                  <span>
                    {isRtl ? `بيع المركبة (${calculateResaleValue(active)} ج.م)` : `Sell Vehicle (${calculateResaleValue(active)} EGP)`}
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
