import { useState } from 'react';
import { Play, RotateCcw, Settings, Sparkles, Briefcase, Globe } from 'lucide-react';
import { GameMode, Language } from '../types';
import { t } from '../data/i18n';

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

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-6 pointer-events-none"
      style={{
        background:
          'linear-gradient(110deg, rgba(7,16,32,0.88) 0%, rgba(10,22,42,0.58) 46%, rgba(8,18,33,0.18) 100%)',
      }}
    >
      {/* Top corner minimal language & settings bar */}
      <div className="flex items-center justify-between pointer-events-auto">
        <button
          type="button"
          onClick={onToggleLanguage}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#0d1c33]/92 border border-[#f5a623]/35 text-sm font-semibold text-[#fef3c7] hover:bg-[#152b4d] transition-colors whitespace-nowrap"
        >
          <Globe className="w-4 h-4 text-[#f5a623]" />
          <span>{lang === 'ar-eg' ? 'English' : 'مصري'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#0d1c33]/92 border border-white/15 text-sm font-semibold text-[#f5efe2] hover:bg-[#152b4d] transition-colors whitespace-nowrap"
        >
          <Settings className="w-4 h-4 text-[#f5a623]" />
          <span>{t(lang, 'settings')}</span>
        </button>
      </div>

      {/* Main Title Panel anchored cleanly to side leaving live Egyptian street visible */}
      <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-6 my-auto max-w-5xl w-full mx-auto">
        <div className="pointer-events-auto flex flex-col items-center md:items-start text-center md:text-start max-w-md w-full bg-[#0a1628]/88 border border-[#f5a623]/35 rounded-2xl p-5 sm:p-6 shadow-2xl">
          <div className="flex items-center gap-4 mb-4">
            {!logoError ? (
              <img
                src={LOGO_URL}
                alt="MEFAK مِفَك Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-[#f5a623]/70 shadow-lg shrink-0"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-[#162d50] border-2 border-[#f5a623] flex items-center justify-center shrink-0">
                <span className="text-2xl font-extrabold text-[#f5a623]">مِفَك</span>
              </div>
            )}
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#fbbf24] leading-tight">
                {t(lang, 'gameTitle')}
              </h1>
              <p className="text-xs sm:text-sm text-[#dbe4f0] mt-1 leading-relaxed">
                {t(lang, 'gameSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 w-full">
            {hasSave && (
              <button
                type="button"
                onClick={onContinue}
                className="w-full min-h-[48px] flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl bg-[#f5a623] hover:bg-[#fbbf24] text-[#0b182d] font-extrabold text-base transition-colors cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>{t(lang, 'continueGame')}</span>
              </button>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
              <button
                type="button"
                onClick={() => onStartNew('career')}
                className={`min-h-[48px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                  hasSave
                    ? 'bg-[#163056] hover:bg-[#1e3f70] text-[#fef3c7] border border-[#f5a623]/40'
                    : 'bg-[#f5a623] hover:bg-[#fbbf24] text-[#0b182d]'
                }`}
              >
                <Briefcase className="w-4 h-4" />
                <span>{t(lang, 'careerMode')}</span>
              </button>

              <button
                type="button"
                onClick={() => onStartNew('sandbox')}
                className="min-h-[48px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#163056] hover:bg-[#1e3f70] text-[#e2e8f0] border border-white/15 font-bold text-sm transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#f5a623]" />
                <span>{t(lang, 'sandboxMode')}</span>
              </button>
            </div>

            {hasSave && (
              <button
                type="button"
                onClick={() => onStartNew('career')}
                className="w-full min-h-[38px] flex items-center justify-center gap-1.5 text-xs font-semibold text-[#cbd5e1] hover:text-[#fbbf24] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t(lang, 'newGame')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Mode brief hints on desktop */}
        <div className="hidden lg:flex flex-col gap-3 max-w-xs text-end text-[#e8eef6] bg-[#0a1628]/78 border border-white/10 rounded-xl p-4">
          <div>
            <div className="text-xs font-bold text-[#fbbf24]">{t(lang, 'careerMode')}</div>
            <p className="text-xs text-[#cbd5e1] leading-relaxed mt-0.5">{t(lang, 'careerDesc')}</p>
          </div>
          <div className="h-px bg-white/10" />
          <div>
            <div className="text-xs font-bold text-[#fbbf24]">{t(lang, 'sandboxMode')}</div>
            <p className="text-xs text-[#cbd5e1] leading-relaxed mt-0.5">{t(lang, 'sandboxDesc')}</p>
          </div>
        </div>
      </div>

      {/* Single flat control hint line */}
      <div className="text-center text-xs text-[#cbd5e1]/90 font-medium tracking-wide">
        {t(lang, 'controlHint')}
      </div>
    </div>
  );
}
