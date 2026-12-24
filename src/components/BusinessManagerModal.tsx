import { X, Building2, Users, TrendingUp, PackagePlus, Wallet, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { ALL_ITEMS_BY_ID } from '../data/catalog';
import { AVAILABLE_EMPLOYEES, BUSINESS_BY_ID } from '../data/businesses';
import {
  FinancialTransaction,
  HiredEmployee,
  Language,
  OwnedBusinessState,
} from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

interface BusinessManagerModalProps {
  lang: Language;
  money: number;
  isUnlimitedMoney: boolean;
  ownedBusinesses: Record<string, OwnedBusinessState>;
  selectedBusinessId: string | null;
  onSelectBusiness: (id: string) => void;
  onRestock: (bizId: string, itemId: string, qty: number, costEgp: number) => void;
  onUpdatePriceMult: (bizId: string, mult: number) => void;
  onToggleOpen: (bizId: string) => void;
  onHireEmployee: (bizId: string, emp: HiredEmployee) => void;
  onFireEmployee: (bizId: string, empId: string) => void;
  onUpgradeShop: (bizId: string, costEgp: number) => void;
  onClose: () => void;
}

export function BusinessManagerModal({
  lang,
  money,
  isUnlimitedMoney,
  ownedBusinesses,
  selectedBusinessId,
  onSelectBusiness,
  onRestock,
  onUpdatePriceMult,
  onToggleOpen,
  onHireEmployee,
  onFireEmployee,
  onUpgradeShop,
  onClose,
}: BusinessManagerModalProps) {
  const isRtl = lang === 'ar-eg';
  const ids = Object.keys(ownedBusinesses);
  const activeId = selectedBusinessId && ownedBusinesses[selectedBusinessId] ? selectedBusinessId : ids[0];
  const state = activeId ? ownedBusinesses[activeId] : undefined;
  const def = activeId ? BUSINESS_BY_ID[activeId] : undefined;

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center safe-pad-modal bg-black/75">
      <div className="w-full max-w-4xl h-[min(90dvh,600px)] flex flex-col rounded-2xl bg-[#0b1829] border-2 border-[#eab308]/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-[#17213a] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <MefakBrandLogo size="sm" />
            <Building2 className="w-5 h-5 text-[#facc15]" />
            <h2 className="text-base font-extrabold text-[#fef3c7]">
              {isRtl ? 'إدارة محلاتي وأعمالي' : 'My Businesses Manager'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {!state || !def ? (
          <div className="flex-1 flex items-center justify-center p-6 text-center text-sm text-[#cbd5e1]">
            {isRtl
              ? 'لسه معندكش محلات تجارية مملوكة. اشتري محل من تطبيق "اشتريني" (BUYANY) عشان تديره وتعيّن فيه موظفين وتكسب منه أرباح يومية!'
              : 'You do not own any commercial shops yet. Purchase a shop via BUYANY to staff it, set prices, and earn passive revenue!'}
          </div>
        ) : (
          <div className="flex-1 grid grid-cols-5 overflow-hidden">
            {/* Owned shops selector */}
            <div className="col-span-2 border-e border-white/10 p-2.5 overflow-y-auto mefak-scroll flex flex-col gap-1.5 bg-[#0d1d33]">
              {ids.map((id) => {
                const b = BUSINESS_BY_ID[id];
                const s = ownedBusinesses[id];
                if (!b || !s) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectBusiness(id)}
                    className={`p-2.5 rounded-xl text-start border cursor-pointer ${
                      id === activeId ? 'bg-[#1e3556] border-[#facc15]' : 'bg-[#10243d] border-white/10'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-[#fef3c7]">{isRtl ? b.nameAr : b.nameEn}</div>
                    <div className="text-[10px] font-num text-[#4ade80] mt-0.5">
                      {isRtl ? 'المستوى' : 'Lvl'} {s.level}/3 · +{s.totalRevenue} / -{s.totalExpenses}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Business Dashboard */}
            <div className="col-span-3 p-3.5 overflow-y-auto mefak-scroll flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-[#fef3c7]">{isRtl ? def.nameAr : def.nameEn}</h3>
                  <div className="text-[11px] text-[#cbd5e1]">
                    {isRtl ? `المستوى ${state.level}/3` : `Level ${state.level}/3`} · {state.employees.length} {isRtl ? 'موظفين' : 'staff'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleOpen(def.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                    state.isOpen ? 'bg-[#16a34a] text-white' : 'bg-[#7f1d1d] text-[#fecaca]'
                  }`}
                >
                  {state.isOpen ? (isRtl ? 'مفتوح' : 'OPEN') : isRtl ? 'مغلق' : 'CLOSED'}
                </button>
              </div>

              {/* Financial Report */}
              <div className="grid grid-cols-3 gap-2 text-center font-num">
                <div className="p-2 rounded-xl bg-[#0f2438] border border-white/10">
                  <div className="text-[10px] text-[#94a3b8]">{isRtl ? 'الإيرادات' : 'Revenue'}</div>
                  <div className="text-sm font-extrabold text-[#4ade80]">+{state.totalRevenue}</div>
                </div>
                <div className="p-2 rounded-xl bg-[#0f2438] border border-white/10">
                  <div className="text-[10px] text-[#94a3b8]">{isRtl ? 'المصروفات' : 'Expenses'}</div>
                  <div className="text-sm font-extrabold text-[#f87171]">-{state.totalExpenses}</div>
                </div>
                <div className="p-2 rounded-xl bg-[#0f2438] border border-white/10">
                  <div className="text-[10px] text-[#94a3b8]">{isRtl ? 'الصافي' : 'Net Profit'}</div>
                  <div className="text-sm font-extrabold text-[#fbbf24]">
                    {state.totalRevenue - state.totalExpenses}
                  </div>
                </div>
              </div>

              {/* Pricing Multiplier & Upgrade */}
              <div className="p-3 rounded-xl bg-[#11243d] border border-white/10 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#fef3c7]">
                  <span className="flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-[#facc15]" />
                    {isRtl ? 'تسعيرة البيع:' : 'Price Multiplier:'}
                  </span>
                  <span className="font-num text-[#fbbf24]">{Math.round(state.priceMultiplier * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.5}
                  step={0.05}
                  value={state.priceMultiplier}
                  onChange={(e) => onUpdatePriceMult(def.id, Number(e.target.value))}
                  className="accent-[#facc15] w-full"
                />
                {state.level < 3 && (
                  <button
                    type="button"
                    disabled={!isUnlimitedMoney && money < state.level * 1200}
                    onClick={() => onUpgradeShop(def.id, state.level * 1200)}
                    className={`py-2 rounded-lg text-xs font-extrabold ${
                      isUnlimitedMoney || money >= state.level * 1200
                        ? 'bg-[#eab308] text-[#0a1628] cursor-pointer'
                        : 'bg-white/10 text-white/35 cursor-not-allowed'
                    }`}
                  >
                    {isRtl
                      ? `طوّر المحل للمستوى ${state.level + 1} (${state.level * 1200} ج.م)`
                      : `Upgrade to Level ${state.level + 1} (${state.level * 1200} EGP)`}
                  </button>
                )}
              </div>

              {/* Restock Inventory */}
              <div className="p-3 rounded-xl bg-[#11243d] border border-white/10 flex flex-col gap-1.5">
                <div className="text-xs font-bold text-[#fef3c7] flex items-center gap-1.5">
                  <PackagePlus className="w-4 h-4 text-[#38bdf8]" />
                  {isRtl ? 'تزويد المخزون (بسعر الجملة)' : 'Restock Inventory (Wholesale)'}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {def.itemIds.slice(0, 6).map((itemId) => {
                    const item = ALL_ITEMS_BY_ID[itemId];
                    if (!item) return null;
                    const cost = Math.max(5, Math.round(item.priceEgp * 0.6 * 5));
                    return (
                      <button
                        key={itemId}
                        type="button"
                        disabled={!isUnlimitedMoney && money < cost}
                        onClick={() => onRestock(def.id, itemId, 5, cost)}
                        className="p-2 rounded-lg bg-[#0b1829] border border-white/10 text-start text-[10px] hover:border-[#38bdf8] cursor-pointer disabled:opacity-40"
                      >
                        <div className="font-bold text-white truncate">{isRtl ? item.nameAr : item.nameEn}</div>
                        <div className="font-num text-[#93c5fd]">
                          {isRtl ? 'المخزون:' : 'Qty:'} {state.stock[itemId] ?? 0} · +5 ({cost} {isRtl ? 'ج.م' : 'EGP'})
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Staff / Employees */}
              <div className="p-3 rounded-xl bg-[#11243d] border border-white/10 flex flex-col gap-1.5">
                <div className="text-xs font-bold text-[#fef3c7] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#4ade80]" />
                  {isRtl ? 'الموظفين (بيشغلوا المحل وأنت بره)' : 'Staff (Run Shop Passively)'}
                </div>
                {AVAILABLE_EMPLOYEES.map((emp) => {
                  const hired = state.employees.some((e) => e.id === emp.id);
                  return (
                    <div key={emp.id} className="flex items-center justify-between p-2 rounded-lg bg-[#0b1829] border border-white/10 text-xs">
                      <div>
                        <div className="font-bold text-white">{isRtl ? emp.nameAr : emp.nameEn}</div>
                        <div className="text-[10px] text-[#94a3b8]">
                          {isRtl ? emp.roleAr : emp.roleEn} · {emp.dailySalaryEgp} {isRtl ? 'ج.م/يوم' : 'EGP/day'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => (hired ? onFireEmployee(def.id, emp.id) : onHireEmployee(def.id, emp))}
                        className={`px-3 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                          hired ? 'bg-[#7f1d1d] text-[#fecaca]' : 'bg-[#22c55e] text-[#052e16]'
                        }`}
                      >
                        {hired ? (isRtl ? 'فصل' : 'Fire') : isRtl ? 'تعيين' : 'Hire'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface WalletHistoryModalProps {
  lang: Language;
  money: number;
  isUnlimitedMoney: boolean;
  transactions: FinancialTransaction[];
  onClose: () => void;
}

export function WalletHistoryModal({
  lang,
  money,
  isUnlimitedMoney,
  transactions,
  onClose,
}: WalletHistoryModalProps) {
  const isRtl = lang === 'ar-eg';
  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center safe-pad-modal bg-black/75">
      <div className="w-full max-w-2xl h-[min(86dvh,540px)] flex flex-col rounded-2xl bg-[#0b1829] border-2 border-[#22c55e]/55 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-[#102832] border-b border-white/10">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#4ade80]" />
            <h2 className="text-base font-extrabold text-[#fef3c7]">
              {isRtl ? 'المحفظة والسجل المالي' : 'Wallet & Financial Ledger'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-num text-sm font-extrabold text-[#fbbf24]">
              {isUnlimitedMoney ? '∞' : money.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </span>
            <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto mefak-scroll p-3.5 flex flex-col gap-2">
          {transactions.length === 0 ? (
            <div className="text-xs text-[#94a3b8] text-center py-10">
              {isRtl ? 'لسه مفيش معاملات مالية مسجلة.' : 'No financial transactions recorded yet.'}
            </div>
          ) : (
            transactions.map((tx) => {
              const inc = tx.amount >= 0;
              return (
                <div key={tx.id} className="p-2.5 rounded-xl bg-[#11243d] border border-white/10 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    {inc ? (
                      <ArrowDownLeft className="w-4 h-4 text-[#4ade80] shrink-0" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4 text-[#f87171] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-[#fef3c7] truncate">{isRtl ? tx.labelAr : tx.labelEn}</div>
                      <div className="text-[10px] font-num text-[#94a3b8]">{tx.timestamp}</div>
                    </div>
                  </div>
                  <span className={`font-num font-extrabold shrink-0 ${inc ? 'text-[#4ade80]' : 'text-[#f87171]'}`}>
                    {inc ? '+' : ''}{tx.amount.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
