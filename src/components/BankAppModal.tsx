import { useState } from 'react';
import {
  X,
  Landmark,
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight,
  Send,
  Lock,
  Unlock,
  MapPin,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { ATM_LOCATIONS, BANK_TRANSFER_RECIPIENTS } from '../data/banking';
import { BUSINESS_CATALOG } from '../data/businesses';
import {
  BankAccountState,
  Language,
  WaypointState,
} from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

interface BankAppModalProps {
  lang: Language;
  money: number;
  isUnlimitedMoney: boolean;
  bankAccount: BankAccountState;
  initialTab?: 'overview' | 'transfer' | 'atm_locator';
  onOpenAccount: (branchId: string, holderName: string, pin: string) => void;
  onDeposit: (amount: number) => void;
  onWithdraw: (amount: number) => void;
  onTransfer: (amount: number, recipientNameAr: string, recipientNameEn: string, account: string) => void;
  onToggleFreeze: () => void;
  onChangePin: (newPin: string) => void;
  onSetWaypoint: (wp: WaypointState) => void;
  onClose: () => void;
}

export function BankAppModal({
  lang,
  money,
  isUnlimitedMoney,
  bankAccount,
  initialTab = 'overview',
  onOpenAccount,
  onDeposit,
  onWithdraw,
  onTransfer,
  onToggleFreeze,
  onChangePin,
  onSetWaypoint,
  onClose,
}: BankAppModalProps) {
  const isRtl = lang === 'ar-eg';
  const [tab, setTab] = useState<'overview' | 'transfer' | 'atm_locator'>(initialTab);
  const banks = BUSINESS_CATALOG.filter((b) => b.buildingKind === 'bank');

  // Open account form
  const [holderName, setHolderName] = useState(isRtl ? 'مواطن مِفَك' : 'MEFAK Citizen');
  const [branchId, setBranchId] = useState(banks[0]?.id ?? 'biz_bank_mahatta');
  const [newPin, setNewPin] = useState('1234');

  // Cash / Transfer inputs
  const [amountInput, setAmountInput] = useState('100');
  const [selectedRecId, setSelectedRecId] = useState(BANK_TRANSFER_RECIPIENTS[0].id);
  const [pinEdit, setPinEdit] = useState('');
  const [feedback, setFeedback] = useState('');

  const parsedAmt = Math.max(0, Math.floor(Number(amountInput) || 0));

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center safe-pad-modal bg-black/78">
      <div className="w-full max-w-4xl h-[min(90dvh,590px)] flex flex-col rounded-2xl bg-[#071525] border-2 border-[#0ea5e9]/65 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#0c2440] border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <MefakBrandLogo size="sm" />
            <Landmark className="w-5 h-5 text-[#38bdf8]" />
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#fef3c7]">
                {isRtl ? 'البنك المصري الافتراضي وبطاقة الصراف' : 'MEFAK Bank & Debit Card'}
              </h2>
              <div className="text-[10px] text-[#93c5fd]">
                {isRtl ? 'أموال داخل اللعبة فقط — متصل بنفس المحفظة' : 'In-game fictional EGP — synced with your cash wallet'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex rounded-lg overflow-hidden border border-white/15 text-[11px] font-bold">
              {(
                [
                  { id: 'overview', ar: 'الحساب والبطاقة', en: 'Account & Card' },
                  { id: 'transfer', ar: 'تحويلات', en: 'Transfer' },
                  { id: 'atm_locator', ar: 'أقرب ATM', en: 'ATM Locator' },
                ] as const
              ).map((tItem) => (
                <button
                  key={tItem.id}
                  type="button"
                  onClick={() => setTab(tItem.id)}
                  className={`px-3 py-1.5 cursor-pointer ${
                    tab === tItem.id ? 'bg-[#38bdf8] text-[#071525]' : 'bg-[#081a2e] text-white/80'
                  }`}
                >
                  {isRtl ? tItem.ar : tItem.en}
                </button>
              ))}
            </div>
            <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto mefak-scroll p-4">
          {tab === 'atm_locator' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ATM_LOCATIONS.map((atm) => (
                <div key={atm.id} className="p-3 rounded-xl bg-[#0e223a] border border-white/12 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#fef3c7] truncate">{isRtl ? atm.nameAr : atm.nameEn}</div>
                    <div className="text-[10px] text-[#93c5fd]">{isRtl ? atm.bankNameAr : atm.bankNameEn}</div>
                    <div className="text-[10px] text-[#4ade80] mt-0.5">
                      {atm.acceptsDeposit ? (isRtl ? 'سحب + إيداع نقدي' : 'Withdraw + Deposit') : isRtl ? 'سحب واستعلام فقط' : 'Withdraw & Balance Only'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSetWaypoint({ id: atm.id, x: atm.x, z: atm.z, labelAr: atm.nameAr, labelEn: atm.nameEn });
                      onClose();
                    }}
                    className="px-3 py-2 rounded-lg bg-[#38bdf8] text-[#071525] text-[11px] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'توجيه' : 'Pin'}</span>
                  </button>
                </div>
              ))}
            </div>
          ) : !bankAccount.hasAccount ? (
            /* OPEN NEW BANK ACCOUNT FLOW */
            <div className="max-w-lg mx-auto p-5 rounded-2xl bg-[#0e223a] border border-[#38bdf8]/45 flex flex-col gap-3.5">
              <div className="flex items-center gap-2 text-[#fde047] font-extrabold text-sm">
                <ShieldCheck className="w-5 h-5" />
                <span>{isRtl ? 'افتح حسابك البنكي واستلم بطاقة الصراف' : 'Open Your Account & Debit Card'}</span>
              </div>
              <p className="text-xs text-[#cbd5e1] leading-relaxed">
                {isRtl
                  ? 'اختار فرع البنك واسمك والرقم السري (PIN) من 4 أرقام عشان تستلم رقم حساب فريد وبطاقة دفع تستخدمها في أي ماكينة ATM أو محل.'
                  : 'Choose a branch, holder name, and 4-digit PIN to receive your unique in-game account number and debit card.'}
              </p>
              <label className="text-xs font-bold text-[#e2e8f0]">
                {isRtl ? 'فرع البنك:' : 'Bank Branch:'}
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="mt-1 w-full p-2.5 rounded-lg bg-[#071525] border border-white/20 text-white text-xs"
                >
                  {banks.map((b) => (
                    <option key={b.id} value={b.id}>{isRtl ? b.nameAr : b.nameEn}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-[#e2e8f0]">
                {isRtl ? 'اسم صاحب الحساب:' : 'Cardholder Name:'}
                <input
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  className="mt-1 w-full p-2.5 rounded-lg bg-[#071525] border border-white/20 text-white text-xs"
                />
              </label>
              <label className="text-xs font-bold text-[#e2e8f0]">
                {isRtl ? 'الرقم السري للبطاقة (4 أرقام):' : '4-Digit Card PIN:'}
                <input
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="mt-1 w-full p-2.5 rounded-lg bg-[#071525] border border-white/20 text-white text-sm font-num tracking-[0.4em]"
                />
              </label>
              <button
                type="button"
                disabled={newPin.length !== 4}
                onClick={() => {
                  onOpenAccount(branchId, holderName, newPin);
                  setFeedback(isRtl ? 'مبروك! تم فتح الحساب وتفعيل البطاقة بنجاح.' : 'Account opened & debit card activated!');
                }}
                className="min-h-[44px] rounded-xl bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#071525] font-extrabold text-sm cursor-pointer disabled:opacity-40"
              >
                {isRtl ? 'افتح الحساب واستلم البطاقة الآن' : 'Open Account & Issue Card'}
              </button>
            </div>
          ) : tab === 'transfer' ? (
            <div className="max-w-lg mx-auto p-4 rounded-2xl bg-[#0e223a] border border-white/15 flex flex-col gap-3">
              <div className="text-sm font-extrabold text-[#fef3c7] flex items-center gap-2">
                <Send className="w-4 h-4 text-[#38bdf8]" />
                <span>{isRtl ? 'تحويل بنكي لحسابات المدينة' : 'Bank Transfer to City Accounts'}</span>
              </div>
              <div className="text-xs text-[#93c5fd] font-num">
                {isRtl ? 'الرصيد المتاح في البنك: ' : 'Available Bank Balance: '}
                <strong className="text-[#4ade80]">{bankAccount.balance.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}</strong>
              </div>
              <div className="flex flex-col gap-1.5">
                {BANK_TRANSFER_RECIPIENTS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRecId(r.id)}
                    className={`p-2.5 rounded-xl border text-start cursor-pointer ${
                      selectedRecId === r.id ? 'bg-[#17365a] border-[#38bdf8]' : 'bg-[#081a2e] border-white/10'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#fef3c7]">{isRtl ? r.nameAr : r.nameEn}</div>
                    <div className="text-[10px] font-num text-[#94a3b8]">{r.account}</div>
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="p-2.5 rounded-lg bg-[#071525] border border-white/20 text-white font-num text-sm"
                placeholder="Amount EGP"
              />
              <button
                type="button"
                disabled={parsedAmt <= 0 || bankAccount.balance < parsedAmt}
                onClick={() => {
                  const rec = BANK_TRANSFER_RECIPIENTS.find((r) => r.id === selectedRecId)!;
                  onTransfer(parsedAmt, rec.nameAr, rec.nameEn, rec.account);
                  setFeedback(isRtl ? `تم تحويل ${parsedAmt.toLocaleString()} ج.م إلى ${rec.nameAr}` : `Transferred ${parsedAmt.toLocaleString()} EGP.`);
                }}
                className="min-h-[42px] rounded-xl bg-[#22c55e] text-[#052e16] font-extrabold text-xs cursor-pointer disabled:opacity-40"
              >
                {isRtl ? 'تأكيد التحويل البنكي' : 'Confirm Transfer'}
              </button>
            </div>
          ) : (
            /* OVERVIEW: VISUAL DEBIT CARD + DEPOSIT/WITHDRAW + LEDGER */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left: Physical-looking Debit Card + Quick Controls */}
              <div className="flex flex-col gap-3">
                <div className={`p-5 rounded-2xl border shadow-xl relative overflow-hidden ${bankAccount.cardFrozen ? 'bg-[#334155] border-[#f87171]' : 'bg-[#0f3460] border-[#38bdf8]/70'}`}>
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#bae6fd]">
                    <div className="flex items-center gap-2">
                      <MefakBrandLogo size="xs" bordered={false} />
                      <span>MEFAK · ISMAILIA BANK</span>
                    </div>
                    <CreditCard className="w-5 h-5 text-[#fde047]" />
                  </div>
                  <div className="mt-5 font-num text-lg sm:text-xl font-extrabold tracking-widest text-white">
                    {bankAccount.cardNumber}
                  </div>
                  <div className="mt-4 flex items-end justify-between text-xs">
                    <div>
                      <div className="text-[9px] text-white/60">{isRtl ? 'حامل البطاقة' : 'CARD HOLDER'}</div>
                      <div className="font-bold text-[#fef3c7]">{bankAccount.holderName}</div>
                    </div>
                    <div className="font-num text-end">
                      <div className="text-[9px] text-white/60">EXP</div>
                      <div className="font-bold text-white">{bankAccount.cardExpiry}</div>
                    </div>
                  </div>
                  {bankAccount.cardFrozen && (
                    <div className="mt-2 text-[10px] font-extrabold text-[#fca5a5] flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      <span>{isRtl ? 'البطاقة مجمدة مؤقتاً' : 'CARD FROZEN'}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-center font-num">
                  <div className="p-3 rounded-xl bg-[#0e223a] border border-white/10">
                    <div className="text-[10px] text-[#94a3b8]">{isRtl ? 'رصيد الحساب البنكي' : 'Bank Balance'}</div>
                    <div className="text-lg font-extrabold text-[#38bdf8]">{bankAccount.balance.toLocaleString()}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0e223a] border border-white/10">
                    <div className="text-[10px] text-[#94a3b8]">{isRtl ? 'الكاش في المحفظة' : 'Cash Wallet'}</div>
                    <div className="text-lg font-extrabold text-[#fbbf24]">{isUnlimitedMoney ? '∞' : money.toLocaleString()}</div>
                  </div>
                </div>

                {/* Deposit & Withdraw box */}
                <div className="p-3 rounded-xl bg-[#0e223a] border border-white/12 flex flex-col gap-2">
                  <div className="text-[11px] font-bold text-[#cbd5e1]">{isRtl ? 'إيداع وسحب نقدي مباشر:' : 'Deposit / Withdraw Cash:'}</div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="flex-1 p-2 rounded-lg bg-[#071525] border border-white/20 text-white font-num text-sm"
                    />
                    <button
                      type="button"
                      disabled={parsedAmt <= 0 || (!isUnlimitedMoney && money < parsedAmt)}
                      onClick={() => {
                        onDeposit(parsedAmt);
                        setFeedback(isRtl ? `تم إيداع ${parsedAmt} ج.م في البنك.` : `Deposited ${parsedAmt} EGP.`);
                      }}
                      className="px-3 py-2 rounded-lg bg-[#22c55e] text-[#052e16] text-xs font-extrabold cursor-pointer disabled:opacity-35"
                    >
                      {isRtl ? 'إيداع' : 'Deposit'}
                    </button>
                    <button
                      type="button"
                      disabled={parsedAmt <= 0 || bankAccount.balance < parsedAmt}
                      onClick={() => {
                        onWithdraw(parsedAmt);
                        setFeedback(isRtl ? `تم سحب ${parsedAmt} ج.م كاش.` : `Withdrew ${parsedAmt} EGP.`);
                      }}
                      className="px-3 py-2 rounded-lg bg-[#f59e0b] text-[#0a1628] text-xs font-extrabold cursor-pointer disabled:opacity-35"
                    >
                      {isRtl ? 'سحب' : 'Withdraw'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onToggleFreeze}
                      className="flex-1 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {bankAccount.cardFrozen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>{bankAccount.cardFrozen ? (isRtl ? 'فك التجميد' : 'Unfreeze') : isRtl ? 'تجميد البطاقة' : 'Freeze Card'}</span>
                    </button>
                    <input
                      maxLength={4}
                      value={pinEdit}
                      onChange={(e) => setPinEdit(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="PIN"
                      className="w-16 p-1.5 rounded-lg bg-[#071525] border border-white/20 text-white text-center font-num text-xs"
                    />
                    <button
                      type="button"
                      disabled={pinEdit.length !== 4}
                      onClick={() => {
                        onChangePin(pinEdit);
                        setPinEdit('');
                        setFeedback(isRtl ? 'تم تغيير الرقم السري!' : 'PIN updated!');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#38bdf8] text-[#071525] text-[10px] font-extrabold cursor-pointer disabled:opacity-35"
                    >
                      {isRtl ? 'تغيير' : 'Set'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Account Number + Bank Ledger */}
              <div className="flex flex-col gap-2.5">
                <div className="p-3 rounded-xl bg-[#0e223a] border border-white/10 text-xs">
                  <div className="text-[#94a3b8] text-[10px]">{isRtl ? 'رقم الحساب البنكي:' : 'Account Number:'}</div>
                  <div className="font-num font-extrabold text-[#fef3c7] mt-0.5">{bankAccount.accountNumber}</div>
                </div>
                {feedback && (
                  <div className="p-2 rounded-lg bg-[#14532d]/80 border border-[#4ade80] text-[11px] text-[#bbf7d0] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{feedback}</span>
                  </div>
                )}
                <div className="flex-1 min-h-[160px] p-3 rounded-xl bg-[#0b1b30] border border-white/10 flex flex-col gap-1.5 overflow-y-auto mefak-scroll">
                  <div className="text-xs font-extrabold text-[#cbd5e1] mb-1">
                    {isRtl ? 'سجل معاملات البنك:' : 'Bank Transactions:'}
                  </div>
                  {bankAccount.transactions.length === 0 ? (
                    <div className="text-[11px] text-[#64748b] py-6 text-center">
                      {isRtl ? 'لا توجد معاملات بنكية بعد.' : 'No bank transactions yet.'}
                    </div>
                  ) : (
                    bankAccount.transactions.map((tx) => {
                      const inc = tx.amount >= 0;
                      return (
                        <div key={tx.id} className="p-2 rounded-lg bg-[#102642] flex items-center justify-between text-[11px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {inc ? <ArrowDownLeft className="w-3.5 h-3.5 text-[#4ade80] shrink-0" /> : <ArrowUpRight className="w-3.5 h-3.5 text-[#f87171] shrink-0" />}
                            <span className="truncate text-[#e2e8f0]">{isRtl ? tx.labelAr : tx.labelEn}</span>
                          </div>
                          <span className={`font-num font-bold shrink-0 ${inc ? 'text-[#4ade80]' : 'text-[#f87171]'}`}>
                            {inc ? '+' : ''}{tx.amount.toLocaleString()}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
