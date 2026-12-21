import { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { Language } from '../types';

export function PWAInstallButton({ lang }: { lang: Language }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const isRtl = lang === 'ar-eg';

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#f5a623] hover:bg-[#fbbf24] text-[#0b182d] text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap"
      >
        <Download className="w-4 h-4" />
        <span>{isRtl ? 'ثبّت اللعبة' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#0d1c33]/92 border border-[#f5a623]/45 text-[#fef3c7] text-sm font-bold hover:bg-[#152b4d] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4 text-[#f5a623]" />
          <span>{isRtl ? 'ثبّت على آيفون' : 'Install on iOS'}</span>
        </button>

        {showIOSGuide && (
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#0c1a2e] border-2 border-[#f5a623]/55 p-5 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-extrabold text-[#fef3c7]">
                  {isRtl ? 'تثبيت مِفَك على iPhone / iPad' : 'Install MEFAK on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#dce6f2] leading-relaxed">
                {isRtl ? (
                  <>
                    1. دوس على زرار <strong>المشاركة (Share)</strong> في شريط Safari.<br />
                    2. انزل تحت واختار <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
                  </>
                ) : (
                  <>
                    1. Tap the <strong>Share</strong> button in the Safari toolbar.<br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-[40px] rounded-xl bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] text-xs font-extrabold cursor-pointer"
              >
                {isRtl ? 'تمام' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator({ lang }: { lang: Language }) {
  const isOnline = useOnlineStatus();
  const isRtl = lang === 'ar-eg';

  if (isOnline) return null;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-xl bg-[#78350f] border border-[#f59e0b]/65 px-3 py-1.5 text-xs font-bold text-[#fef3c7] shadow-xl pointer-events-none"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#fbbf24]" />
      <span>{isRtl ? 'وضع أوفلاين — شغال من الكاش' : 'Offline Mode — Running from cache'}</span>
    </div>
  );
}
