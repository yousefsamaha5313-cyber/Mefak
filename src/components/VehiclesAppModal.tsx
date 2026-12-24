import { useState } from 'react';
import { X, Car, Bike, Wrench, Trash2, MapPin } from 'lucide-react';
import { calculateResaleValue, VEHICLE_BY_ID, VEHICLE_CATALOG } from '../data/vehicles';
import { t } from '../data/i18n';
import { GameMode, Language, OwnedVehicle, VehicleType } from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

interface VehiclesAppModalProps {
  lang: Language;
  mode: GameMode;
  money: number;
  ownedVehicles: OwnedVehicle[];
  onBuyVehicle: (catalogId: string) => void;
  onRetrieveVehicle: (vehicleId: string) => void;
  onStoreInGarage: (vehicleId: string) => void;
  onOpenGarage: (vehicleId: string) => void;
  onSellVehicle: (vehicleId: string) => void;
  onClose: () => void;
}

export function VehiclesAppModal({
  lang,
  mode,
  money,
  ownedVehicles,
  onBuyVehicle,
  onRetrieveVehicle,
  onStoreInGarage,
  onOpenGarage,
  onSellVehicle,
  onClose,
}: VehiclesAppModalProps) {
  const isRtl = lang === 'ar-eg';
  const [tab, setTab] = useState<'shop' | 'owned'>('shop');
  const [catFilter, setCatFilter] = useState<VehicleType>('car');

  const items = VEHICLE_CATALOG.filter((v) => v.type === catFilter);

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center p-3 bg-black/75">
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#0c1a2e] border-2 border-[#06b6d4]/55 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0f2942] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <MefakBrandLogo size="sm" />
            <Car className="w-5 h-5 text-[#22d3ee]" />
            <div>
              <h2 className="text-lg font-extrabold text-[#fef3c7]">{isRtl ? 'عربيتي — معرض وجراج' : 'My Ride — Vehicles & Garage'}</h2>
              <p className="text-[11px] text-[#94a3b8] font-num">
                {t(lang, 'money')}: {mode === 'sandbox' ? '∞' : money.toLocaleString()} {t(lang, 'egp')}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main tabs */}
        <div className="grid grid-cols-2 border-b border-white/10 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => setTab('shop')}
            className={`py-2.5 cursor-pointer ${tab === 'shop' ? 'bg-[#06b6d4] text-[#082f49]' : 'bg-[#0a1628] text-white/75'}`}
          >
            {isRtl ? 'شراء مركبات جديدة' : 'Vehicle Marketplace'}
          </button>
          <button
            type="button"
            onClick={() => setTab('owned')}
            className={`py-2.5 cursor-pointer ${tab === 'owned' ? 'bg-[#f5a623] text-[#0a1628]' : 'bg-[#0a1628] text-white/75'}`}
          >
            {isRtl ? `مركباتي (${ownedVehicles.length})` : `My Garage (${ownedVehicles.length})`}
          </button>
        </div>

        <div className="p-4 overflow-y-auto mefak-scroll flex flex-col gap-3">
          {tab === 'shop' && (
            <>
              <div className="flex gap-2">
                {([
                  { id: 'car', labelAr: 'عربيات', labelEn: 'Cars', icon: Car },
                  { id: 'motorcycle', labelAr: 'موتوسيكلات', labelEn: 'Motorcycles', icon: Bike },
                  { id: 'bicycle', labelAr: 'عجل', labelEn: 'Bicycles', icon: Bike },
                ] as const).map((c) => {
                  const Icon = c.icon;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCatFilter(c.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                        catFilter === c.id ? 'bg-[#22d3ee] text-[#082f49] border-[#22d3ee]' : 'bg-[#132944] text-white/80 border-white/10'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{isRtl ? c.labelAr : c.labelEn}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {items.map((v) => {
                  const canAfford = mode === 'sandbox' || money >= v.priceEgp;
                  return (
                    <div key={v.id} className="p-3.5 rounded-xl bg-[#132944] border border-white/10 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center border border-white/20 shrink-0" style={{ backgroundColor: v.defaultPaint }}>
                              {v.type === 'car' ? <Car className="w-5 h-5 text-white drop-shadow" /> : <Bike className="w-5 h-5 text-white drop-shadow" />}
                            </div>
                            <div>
                              <div className="text-sm font-extrabold text-[#fef3c7]">{isRtl ? v.modelAr : v.modelEn}</div>
                              <div className="text-[11px] text-[#38bdf8] font-bold">{isRtl ? v.brandAr : v.brandEn}</div>
                            </div>
                          </div>
                          <span className="font-num text-sm font-extrabold text-[#fbbf24] whitespace-nowrap">
                            {v.priceEgp.toLocaleString()} {t(lang, 'egp')}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#cbd5e1] mt-2 leading-relaxed">{isRtl ? v.descAr : v.descEn}</p>
                        <div className="grid grid-cols-3 gap-1.5 mt-2 text-[10px] font-num text-[#94a3b8]">
                          <div className="bg-black/25 rounded-md px-2 py-1 text-center">{v.maxSpeedKmh} km/h</div>
                          <div className="bg-black/25 rounded-md px-2 py-1 text-center">{isRtl ? 'ثبات' : 'HDL'} {v.handling}</div>
                          <div className="bg-black/25 rounded-md px-2 py-1 text-center">{isRtl ? 'تسارع' : 'ACC'} {v.accel}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyVehicle(v.id)}
                        className={`min-h-[40px] rounded-xl text-xs font-extrabold ${
                          canAfford ? 'bg-[#06b6d4] hover:bg-[#22d3ee] text-[#082f49] cursor-pointer' : 'bg-white/10 text-white/35 cursor-not-allowed'
                        }`}
                      >
                        {isRtl ? `اشتري (${v.priceEgp.toLocaleString()} ج.م)` : `Buy (${v.priceEgp.toLocaleString()} EGP)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'owned' && (
            <div className="flex flex-col gap-2.5">
              {ownedVehicles.length === 0 ? (
                <div className="text-center py-10 text-sm text-[#cbd5e1]">
                  {isRtl ? 'لسه معندكش أي مركبة.. اشتري عجلة أو موتوسيكل أو عربية من المعرض!' : 'No vehicles owned yet. Buy one from the Marketplace!'}
                </div>
              ) : (
                ownedVehicles.map((ov) => {
                  const cat = VEHICLE_BY_ID[ov.catalogId];
                  const resale = calculateResaleValue(ov);
                  return (
                    <div key={ov.id} className="p-3.5 rounded-xl bg-[#132944] border border-white/15 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-xl border border-white/25" style={{ backgroundColor: ov.paintHex }} />
                          <div>
                            <div className="text-sm font-extrabold text-[#fef3c7]">{cat ? (isRtl ? cat.modelAr : cat.modelEn) : ov.catalogId}</div>
                            <div className="text-[11px] text-[#94a3b8] font-num">
                              {ov.inGarage ? (isRtl ? 'في الجراج' : 'In Garage') : (isRtl ? 'مركونة بره' : 'Spawned Outdoors')} · Lvl {ov.perfLevel} · {isRtl ? 'بيع' : 'Resale'} {resale} {t(lang, 'egp')}
                            </div>
                          </div>
                        </div>
                        <div className="text-[11px] font-num text-[#4ade80] text-end">
                          <div>ENG {Math.round(ov.engineCond)}% · BDY {Math.round(ov.bodyCond)}%</div>
                          {cat && cat.type !== 'bicycle' && (
                            <div className={ov.fuel < 25 ? 'text-[#f87171]' : 'text-[#fbbf24]'}>
                              FUEL {Math.round(ov.fuel ?? 100)}%
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {ov.inGarage ? (
                          <button
                            type="button"
                            onClick={() => onRetrieveVehicle(ov.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#22c55e] text-[#052e16] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{isRtl ? 'طلّعها الشارع' : 'Retrieve'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onStoreInGarage(ov.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#1e3a5f] text-[#e0f2fe] text-xs font-bold cursor-pointer"
                          >
                            {isRtl ? 'دخلّها الجراج' : 'Park in Garage'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenGarage(ov.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#f5a623] text-[#0a1628] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          <span>{isRtl ? 'صيانة وتعديل' : 'Repair / Tune'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSellVehicle(ov.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#7f1d1d] text-[#fecaca] text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isRtl ? `بيع (+${resale})` : `Sell (+${resale})`}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
