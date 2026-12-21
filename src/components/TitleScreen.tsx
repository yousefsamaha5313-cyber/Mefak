import { useState } from 'react';
import { Play, RotateCcw, Settings, Sparkles, Briefcase, Globe, Maximize2 } from 'lucide-react';
import { GameMode, Language } from '../types';
import { t } from '../data/i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  lang: Language;
  hasSave: boolean;
  onContinue: () => void;
  onStartNew: (mode: GameMode) => void;
  onOpenSettings: () => void;
  onToggleLanguage: () => void;
}

const LOGO_URL = '/assets/aistudio/file_000000009b608210ad604b6fd0912803_fbc58273.png';

export function TitleScreen({
  lang,
  hasSave,
  onContinue,
  onStartNew,
  onOpenSettings,
  onToggleLanguage,
}: TitleScreenProps) {
  const [logoError, setLogoError] = useState(false);
  const isRtl = lang === 'ar-eg';

  const requestLandscapeFullscreen = async () => {
    try {
      await document.documentElement.requestFullscreen?.();
      const orient = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
      await orient.lock?.('landscape');
    } catch {
      // Browser may decline orientation lock outside installed PWA / Android WebView
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-30 flex flex-col justify-between safe-pad sm:p-5 pointer-events-none"
      style={{
        background:
          'linear-gradient(110deg, rgba(7,16,32,0.88) 0%, rgba(10,22,42,0.56) 48%, rgba(8,18,33,0.16) 100%)',
      }}
    >
      {/* Top corner minimal language, fullscreen & settings bar */}
      <div className="flex items-center justify-between gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleLanguage}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0d1c33]/92 border border-[#f5a623]/35 text-xs sm:text-sm font-semibold text-[#fef3c7] hover:bg-[#152b4d] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Globe className="w-4 h-4 text-[#f5a623]" />
          <span>{lang === 'ar-eg' ? 'English' : 'مصري'}</span>
        </button>

        <div className="flex items-center gap-2">
          <PWAInstallButton lang={lang} />
          <button
            type="button"
            onClick={requestLandscapeFullscreen}
            title={isRtl ? 'ملء الشاشة بالعرض' : 'Landscape Fullscreen'}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0d1c33]/92 border border-[#22d3ee]/40 text-xs font-semibold text-[#e0f2fe] hover:bg-[#152b4d] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#22d3ee]" />
            <span className="hidden sm:inline">{isRtl ? 'ملء الشاشة' : 'Fullscreen'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0d1c33]/92 border border-white/15 text-xs sm:text-sm font-semibold text-[#f5efe2] hover:bg-[#152b4d] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#f5a623]" />
            <span>{t(lang, 'settings')}</span>
          </button>
        </div>
      </div>

      {/* Horizontal landscape-first Main Panel leaving live 3D Egyptian street clearly visible */}
      <div className="flex flex-row items-center justify-between gap-3 sm:gap-6 my-auto max-w-5xl w-full mx-auto max-h-[calc(100dvh-6.25rem)]">
        <div className="pointer-events-auto flex flex-col items-start text-start max-w-[410px] w-full bg-[#0a1628]/88 border border-[#f5a623]/35 rounded-2xl p-3.5 sm:p-5 shadow-2xl">
          <div className="flex items-center gap-3 mb-3">
            {!logoError ? (
              <img
                src={LOGO_URL}
                alt="MEFAK مِفَك Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-[#f5a623]/70 shadow-lg shrink-0"
              />
            ) : (
              <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl bg-[#162d50] border-2 border-[#f5a623] flex items-center justify-center shrink-0">
                <span className="text-xl sm:text-2xl font-extrabold text-[#f5a623]">مِفَك</span>
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#fbbf24] leading-tight">
                {t(lang, 'gameTitle')}
              </h1>
              <p className="text-[11px] sm:text-xs text-[#dbe4f0] mt-0.5 leading-snug line-clamp-2">
                {t(lang, 'gameSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full">
            {hasSave && (
              <button
                type="button"
                onClick={onContinue}
                className="w-full min-h-[42px] sm:min-h-[46px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#f5a623] hover:bg-[#fbbf24] text-[#0b182d] font-extrabold text-sm sm:text-base transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                <span>{t(lang, 'continueGame')}</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2 w-full">
              <button
                type="button"
                onClick={() => onStartNew('career')}
                className={`min-h-[42px] sm:min-h-[46px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl font-bold text-xs sm:text-sm transition-colors cursor-pointer ${
                  hasSave
                    ? 'bg-[#163056] hover:bg-[#1e3f70] text-[#fef3c7] border border-[#f5a623]/40'
                    : 'bg-[#f5a623] hover:bg-[#fbbf24] text-[#0b182d]'
                }`}
              >
                <Briefcase className="w-4 h-4 shrink-0" />
                <span className="truncate">{t(lang, 'careerMode')}</span>
              </button>

              <button
                type="button"
                onClick={() => onStartNew('sandbox')}
                className="min-h-[42px] sm:min-h-[46px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#163056] hover:bg-[#1e3f70] text-[#e2e8f0] border border-white/15 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#f5a623] shrink-0" />
                <span className="truncate">{t(lang, 'sandboxMode')}</span>
              </button>
            </div>

            {hasSave && (
              <button
                type="button"
                onClick={() => onStartNew('career')}
                className="w-full min-h-[32px] flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-semibold text-[#cbd5e1] hover:text-[#fbbf24] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t(lang, 'newGame')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Mode brief hints displayed horizontally beside main card on landscape phones & tablets */}
        <div className="hidden sm:flex flex-col gap-2.5 max-w-[260px] lg:max-w-xs text-start text-[#e8eef6] bg-[#0a1628]/78 border border-white/10 rounded-xl p-3.5 shrink-0">
          <div>
            <div className="text-xs font-bold text-[#fbbf24]">{t(lang, 'careerMode')}</div>
            <p className="text-[11px] text-[#cbd5e1] leading-snug mt-0.5">{t(lang, 'careerDesc')}</p>
          </div>
          <div className="h-px bg-white/10" />
          <div>
            <div className="text-xs font-bold text-[#fbbf24]">{t(lang, 'sandboxMode')}</div>
            <p className="text-[11px] text-[#cbd5e1] leading-snug mt-0.5">{t(lang, 'sandboxDesc')}</p>
          </div>
        </div>
      </div>

      {/* Single flat control hint line */}
      <div className="text-center text-[10px] sm:text-xs text-[#cbd5e1]/90 font-medium tracking-wide truncate">
        {t(lang, 'controlHint')}
      </div>
    </div>
  );
}
