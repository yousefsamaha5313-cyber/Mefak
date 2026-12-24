import { useState } from 'react';
import { X, CreditCard, CheckCircle2, AlertCircle } from 'lucide-react';
import { AtmLocationDef, BankAccountState, Language } from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

interface AtmModalProps {
  lang: Language;
  atm: AtmLocationDef;
  money: number;
  isUnlimitedMoney: boolean;
  bankAccount: BankAccountState;
  onDeposit: (amount: number) => void;
  onWithdraw: (amount: number) => void;
  onOpenBankApp: () => void;
  onClose: () => void;
}

export function AtmModal({
  lang,
  atm,
  money,
  isUnlimitedMoney,
  bankAccount,
  onDeposit,
  onWithdraw,
  onOpenBankApp,
  onClose,
}: AtmModalProps) {
  const isRtl = lang === 'ar-eg';
  const [step, setStep] = useState<'insert' | 'pin' | 'menu' | 'eject'>(
    bankAccount.hasAccount ? 'insert' : 'insert'
  );
  const [pinEntry, setPinEntry] = useState('');
  const [error, setError] = useState('');
  const [customAmt, setCustomAmt] = useState('100');
  const [statusMsg, setStatusMsg] = useState('');

  const handleDigit = (d: string) => {
    setError('');
    if (pinEntry.length < 4) setPinEntry((p) => p + d);
  };

  const handleCheckPin = () => {
    if (pinEntry === bankAccount.pin) {
      setError('');
      setStep('menu');
    } else {
      setError(isRtl ? 'الرقم السري غير صحيح! جرب مرة تانية.' : 'Incorrect PIN! Please try again.');
      setPinEntry('');
    }
  };

  const runWithdraw = (amt: number) => {
    if (amt <= 0 || bankAccount.balance < amt) {
      setError(isRtl ? 'رصيد البنك غير كافٍ!' : 'Insufficient bank balance!');
      return;
    }
    setError('');
    onWithdraw(amt);
    setStatusMsg(isRtl ? `تم سحب ${amt.toLocaleString()} ج.م نقداً بنجاح!` : `Dispensed ${amt.toLocaleString()} EGP cash!`);
  };

  const runDeposit = (amt: number) => {
    if (amt <= 0 || (!isUnlimitedMoney && money < amt)) {
      setError(isRtl ? 'الكاش في المحفظة غير كافٍ!' : 'Not enough cash in wallet!');
      return;
    }
    setError('');
    onDeposit(amt);
    setStatusMsg(isRtl ? `تم إيداع ${amt.toLocaleString()} ج.م في حسابك!` : `Deposited ${amt.toLocaleString()} EGP!`);
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center safe-pad-modal bg-black/80">
      <div className="w-full max-w-md rounded-3xl bg-[#1e293b] border-4 border-[#64748b] shadow-2xl overflow-hidden flex flex-col">
        {/* ATM Top Bezel */}
        <div className="px-4 py-3 bg-[#0f172a] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MefakBrandLogo size="sm" />
            <div>
              <div className="text-xs font-extrabold text-[#38bdf8]">{isRtl ? atm.bankNameAr : atm.bankNameEn}</div>
              <div className="text-[10px] text-[#94a3b8]">{isRtl ? atm.nameAr : atm.nameEn}</div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ATM Glowing Screen */}
        <div className="m-4 p-4 rounded-2xl bg-[#072b40] border-2 border-[#0ea5e9]/65 min-h-[260px] flex flex-col justify-between">
          {!bankAccount.hasAccount ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
              <AlertCircle className="w-10 h-10 text-[#fbbf24]" />
              <div className="text-sm font-extrabold text-[#fef3c7]">
                {isRtl ? 'ليس لديك حساب بنكي أو بطاقة بعد!' : 'No Bank Account or Card Yet!'}
              </div>
              <p className="text-xs text-[#cbd5e1]">
                {isRtl
                  ? 'افتح حسابك من أي فرع بنك أو تطبيق البنك في الموبايل عشان تستلم بطاقتك.'
                  : 'Open an account at any bank branch or via the Bank phone app first.'}
              </p>
              <button
                type="button"
                onClick={onOpenBankApp}
                className="px-4 py-2 rounded-xl bg-[#38bdf8] text-[#071525] text-xs font-extrabold cursor-pointer"
              >
                {isRtl ? 'افتح تطبيق البنك' : 'Open Bank App'}
              </button>
            </div>
          ) : bankAccount.cardFrozen ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 text-[#fca5a5]">
              <AlertCircle className="w-10 h-10" />
              <div className="font-extrabold text-sm">{isRtl ? 'البطاقة مجمدة!' : 'Card is Frozen!'}</div>
              <p className="text-xs">{isRtl ? 'فك تجميد البطاقة من تطبيق البنك بالهاتف.' : 'Unfreeze it inside the Bank app.'}</p>
            </div>
          ) : step === 'insert' ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
              <div className="w-28 h-16 rounded-xl bg-[#0f3460] border-2 border-[#38bdf8] flex flex-col items-center justify-center shadow-lg transition-transform hover:-translate-y-1">
                <CreditCard className="w-6 h-6 text-[#fde047]" />
                <span className="font-num text-[10px] text-white mt-0.5">•••• {bankAccount.cardLast4}</span>
              </div>
              <div className="text-sm font-extrabold text-[#fef3c7]">
                {isRtl ? 'أدخل بطاقة الصراف الآلي' : 'Insert Your Debit Card'}
              </div>
              <button
                type="button"
                onClick={() => setStep('pin')}
                className="px-6 py-2.5 rounded-xl bg-[#22c55e] text-[#052e16] font-extrabold text-sm cursor-pointer"
              >
                {isRtl ? 'إدخال البطاقة' : 'Insert Card'}
              </button>
            </div>
          ) : step === 'pin' ? (
            <div className="flex flex-col gap-3">
              <div className="text-center text-xs font-bold text-[#e0f2fe]">
                {isRtl ? 'أدخل الرقم السري (4 أرقام)' : 'Enter 4-Digit PIN'}
              </div>
              <div className="mx-auto px-6 py-2 rounded-xl bg-[#041926] border border-[#38bdf8]/50 font-num text-xl tracking-[0.5em] text-[#fde047]">
                {'●'.repeat(pinEntry.length).padEnd(4, '○')}
              </div>
              {error && <div className="text-[11px] text-[#fca5a5] text-center font-bold">{error}</div>}
              <div className="grid grid-cols-3 gap-1.5 max-w-[240px] mx-auto w-full">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      if (k === 'C') setPinEntry('');
                      else if (k === 'OK') handleCheckPin();
                      else handleDigit(k);
                    }}
                    className={`h-10 rounded-lg font-num font-extrabold text-sm cursor-pointer ${
                      k === 'OK'
                        ? 'bg-[#22c55e] text-[#052e16]'
                        : k === 'C'
                        ? 'bg-[#dc2626] text-white'
                        : 'bg-[#0f3460] hover:bg-[#164b8a] text-white border border-white/15'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>
          ) : step === 'eject' ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
              <CheckCircle2 className="w-12 h-12 text-[#4ade80]" />
              <div className="text-base font-extrabold text-[#fef3c7]">
                {isRtl ? 'تفضل استلم بطاقتك' : 'Please Take Your Card'}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 rounded-xl bg-[#38bdf8] text-[#071525] font-extrabold text-xs cursor-pointer"
              >
                {isRtl ? 'إنهاء وإغلاق' : 'Finish'}
              </button>
            </div>
          ) : (
            /* ATM SERVICES MENU */
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between p-2 rounded-xl bg-[#041926] border border-[#38bdf8]/40 text-xs font-num">
                <span className="text-[#93c5fd]">{isRtl ? 'رصيد البنك:' : 'Bank:'} <strong className="text-[#38bdf8]">{bankAccount.balance.toLocaleString()}</strong></span>
                <span className="text-[#fde68a]">{isRtl ? 'الكاش:' : 'Cash:'} <strong className="text-[#fbbf24]">{isUnlimitedMoney ? '∞' : money.toLocaleString()}</strong></span>
              </div>
              {statusMsg && <div className="text-[11px] font-bold text-[#4ade80] text-center">{statusMsg}</div>}
              {error && <div className="text-[11px] font-bold text-[#fca5a5] text-center">{error}</div>}
              <div className="grid grid-cols-3 gap-1.5">
                {[50, 100, 200, 500, 1000, 2000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => runWithdraw(v)}
                    className="py-2 rounded-lg bg-[#0f3460] hover:bg-[#164b8a] border border-[#38bdf8]/40 text-xs font-num font-bold text-[#fef3c7] cursor-pointer"
                  >
                    -{v}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={10}
                  value={customAmt}
                  onChange={(e) => setCustomAmt(e.target.value)}
                  className="flex-1 p-2 rounded-lg bg-[#041926] border border-white/20 text-white font-num text-xs"
                />
                <button
                  type="button"
                  onClick={() => runWithdraw(Math.floor(Number(customAmt) || 0))}
                  className="px-3 py-2 rounded-lg bg-[#f59e0b] text-[#0a1628] text-xs font-extrabold cursor-pointer"
                >
                  {isRtl ? 'سحب' : 'Withdraw'}
                </button>
                {atm.acceptsDeposit && (
                  <button
                    type="button"
                    onClick={() => runDeposit(Math.floor(Number(customAmt) || 0))}
                    className="px-3 py-2 rounded-lg bg-[#22c55e] text-[#052e16] text-xs font-extrabold cursor-pointer"
                  >
                    {isRtl ? 'إيداع' : 'Deposit'}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setStep('eject')}
                className="mt-1 py-2 rounded-xl bg-[#991b1b] text-white text-xs font-extrabold cursor-pointer"
              >
                {isRtl ? 'إخراج البطاقة وإنهاء' : 'Eject Card & Exit'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
