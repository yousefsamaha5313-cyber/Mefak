import { Play, Save, Settings, Home, Wrench, MapPin, LogOut, Coffee } from 'lucide-react';
import { t } from '../data/i18n';
import { Language, PlayerZone } from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

interface PauseModalProps {
  lang: Language;
  reputation: number;
  jobsCompleted: number;
  onResume: () => void;
  onSave: () => void;
  onQuickTravel: (zone: PlayerZone) => void;
  onOpenSettings: () => void;
  onMainMenu: () => void;
}

export function PauseModal({
  lang,
  reputation,
  jobsCompleted,
  onResume,
  onSave,
  onQuickTravel,
  onOpenSettings,
  onMainMenu,
}: PauseModalProps) {
  const isRtl = lang === 'ar-eg';

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/72">
      <div className="w-full max-w-sm rounded-2xl bg-[#0c1a2e] border-2 border-[#f5a623]/55 p-5 shadow-2xl flex flex-col gap-3">
        <div className="text-center pb-2 border-b border-white/10 flex flex-col items-center gap-1.5">
          <MefakBrandLogo size="md" />
          <h2 className="text-2xl font-extrabold text-[#fbbf24] leading-tight">{t(lang, 'pause')}</h2>
          <div className="text-xs text-[#cbd5e1] font-num">
            {t(lang, 'rep')}: {reputation} · {t(lang, 'jobsDone')}: {jobsCompleted}
          </div>
        </div>

        <button
          type="button"
          onClick={onResume}
          className="min-h-[46px] rounded-xl bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{t(lang, 'resume')}</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onQuickTravel('home')}
            className="min-h-[42px] rounded-xl bg-[#142742] hover:bg-[#1e3a61] text-[#fef3c7] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#fbbf24]" />
            <span>{t(lang, 'goHome')}</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickTravel('workshop')}
            className="min-h-[42px] rounded-xl bg-[#142742] hover:bg-[#1e3a61] text-[#fef3c7] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Wrench className="w-4 h-4 text-[#fbbf24]" />
            <span>{t(lang, 'goWorkshop')}</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickTravel('street')}
            className="min-h-[42px] rounded-xl bg-[#142742] hover:bg-[#1e3a61] text-[#fef3c7] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-[#fbbf24]" />
            <span>{t(lang, 'goStreet')}</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickTravel('ahwa')}
            className="min-h-[42px] rounded-xl bg-[#142742] hover:bg-[#1e3a61] text-[#fef3c7] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Coffee className="w-4 h-4 text-[#fbbf24]" />
            <span>{t(lang, 'goAhwa')}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onSave}
          className="min-h-[42px] rounded-xl bg-[#14532d] hover:bg-[#166534] text-[#bbf7d0] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{t(lang, 'saveGame')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="min-h-[42px] rounded-xl bg-[#142742] hover:bg-[#1e3a61] text-[#dce6f2] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Settings className="w-4 h-4" />
          <span>{t(lang, 'settings')}</span>
        </button>

        <button
          type="button"
          onClick={onMainMenu}
          className="min-h-[40px] rounded-xl bg-white/8 hover:bg-white/15 text-[#fecaca] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t(lang, 'mainMenu')}</span>
        </button>
      </div>
    </div>
  );
}
