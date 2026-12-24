import { Settings, X, Trash2 } from 'lucide-react';
import { WALLPAPERS } from '../data/catalog';
import { t } from '../data/i18n';
import { CameraView, ControlScheme, GameMode, GameSettings, GraphicsQuality, Language } from '../types';
import { MEFAK_BRAND } from '../data/branding';
import { MefakBrandLogo } from './MefakBrandLogo';

interface SettingsModalProps {
  mode: GameMode;
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export function SettingsModal({ mode, settings, onChange, onResetSave, onClose }: SettingsModalProps) {
  const lang = settings.language;
  const isRtl = lang === 'ar-eg';
  const upd = (patch: Partial<GameSettings>) => onChange({ ...settings, ...patch });

  const sliderRow = (label: string, val: number, onSet: (v: number) => void, max = 1, step = 0.05) => (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#dce6f2] font-semibold">{label}</span>
        <span className="font-num text-[#fbbf24]">{Math.round(val * 100)}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={max}
        step={step}
        value={val}
        onChange={(e) => onSet(parseFloat(e.target.value))}
        className="w-full accent-[#f5a623] cursor-pointer"
      />
    </div>
  );

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center safe-pad-modal bg-black/72">
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#0c1a2e] border-2 border-[#f5a623]/45 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#122644] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <MefakBrandLogo size="sm" />
            <Settings className="w-5 h-5 text-[#fbbf24]" />
            <h2 className="text-lg font-extrabold text-[#fef3c7]">{t(lang, 'settings')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#fef3c7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto mefak-scroll flex flex-col gap-5">
          {/* Language */}
          <div>
            <div className="text-xs font-bold text-[#fbbf24] mb-2">{t(lang, 'langLabel')}</div>
            <div className="grid grid-cols-2 gap-2">
              {(['ar-eg', 'en'] as Language[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => upd({ language: l })}
                  className={`min-h-[42px] rounded-xl text-sm font-bold cursor-pointer border ${
                    settings.language === l
                      ? 'bg-[#f5a623] text-[#0a1628] border-[#f5a623]'
                      : 'bg-[#142742] text-[#dce6f2] border-white/10'
                  }`}
                >
                  {l === 'ar-eg' ? t(lang, 'langAr') : t(lang, 'langEn')}
                </button>
              ))}
            </div>
          </div>

          {/* Camera View & Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-bold text-[#fbbf24] mb-2">{t(lang, 'camViewLabel')}</div>
              <div className="grid grid-cols-2 gap-2">
                {(['first', 'third'] as CameraView[]).map((cv) => (
                  <button
                    key={cv}
                    type="button"
                    onClick={() => upd({ cameraView: cv })}
                    className={`min-h-[40px] rounded-xl text-xs font-bold cursor-pointer border ${
                      settings.cameraView === cv
                        ? 'bg-[#f5a623] text-[#0a1628] border-[#f5a623]'
                        : 'bg-[#142742] text-[#dce6f2] border-white/10'
                    }`}
                  >
                    {cv === 'first' ? t(lang, 'cameraFirst') : t(lang, 'cameraThird')}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#fbbf24] mb-2">{t(lang, 'controlSchemeLabel')}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['auto', 'touch', 'keyboard'] as ControlScheme[]).map((cs) => (
                  <button
                    key={cs}
                    type="button"
                    onClick={() => upd({ controlScheme: cs })}
                    className={`min-h-[40px] rounded-xl text-[11px] font-bold cursor-pointer border ${
                      settings.controlScheme === cs
                        ? 'bg-[#f5a623] text-[#0a1628] border-[#f5a623]'
                        : 'bg-[#142742] text-[#dce6f2] border-white/10'
                    }`}
                  >
                    {cs === 'auto' ? t(lang, 'controlAuto') : cs === 'touch' ? t(lang, 'controlTouch') : t(lang, 'controlKeyboard')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Graphics Quality */}
          <div className="flex flex-col gap-3">
            <div className="text-xs font-bold text-[#fbbf24]">{t(lang, 'graphicsLabel')}</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() =>
                    upd({
                      graphicsQuality: q,
                      shadowsEnabled: q !== 'low',
                      reflectionsEnabled: q !== 'low',
                      cloudQuality: q === 'low' ? 'low' : 'high',
                      drawDistance: q === 'low' ? 160 : q === 'medium' ? 220 : q === 'high' ? 260 : 320,
                      exposure: q === 'ultra' ? 1.12 : 1.06,
                    })
                  }
                  className={`min-h-[40px] rounded-xl text-xs font-bold cursor-pointer border ${
                    settings.graphicsQuality === q
                      ? 'bg-[#f5a623] text-[#0a1628] border-[#f5a623]'
                      : 'bg-[#142742] text-[#dce6f2] border-white/10'
                  }`}
                >
                  {q === 'ultra' ? (isRtl ? 'فائق (Ultra)' : 'Ultra') : t(lang, q)}
                </button>
              ))}
            </div>

            {/* Individual Advanced Graphics Settings */}
            <div className="p-3.5 rounded-xl bg-[#102138] border border-white/10 flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => upd({ shadowsEnabled: !(settings.shadowsEnabled ?? settings.graphicsQuality !== 'low') })}
                  className="min-h-[38px] px-3 rounded-lg text-[11px] font-bold flex items-center justify-between bg-[#162d4c] border border-white/10 cursor-pointer"
                >
                  <span className="text-[#dce6f2]">{isRtl ? 'الظلال' : 'Shadows'}</span>
                  <span className={(settings.shadowsEnabled ?? settings.graphicsQuality !== 'low') ? 'text-[#4ade80]' : 'text-[#94a3b8]'}>
                    {(settings.shadowsEnabled ?? settings.graphicsQuality !== 'low') ? (isRtl ? 'مفعّل' : 'ON') : isRtl ? 'مقفول' : 'OFF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => upd({ reflectionsEnabled: !(settings.reflectionsEnabled ?? settings.graphicsQuality !== 'low') })}
                  className="min-h-[38px] px-3 rounded-lg text-[11px] font-bold flex items-center justify-between bg-[#162d4c] border border-white/10 cursor-pointer"
                >
                  <span className="text-[#dce6f2]">{isRtl ? 'انعكاس الأسفلت' : 'Wet Reflections'}</span>
                  <span className={(settings.reflectionsEnabled ?? settings.graphicsQuality !== 'low') ? 'text-[#4ade80]' : 'text-[#94a3b8]'}>
                    {(settings.reflectionsEnabled ?? settings.graphicsQuality !== 'low') ? (isRtl ? 'مفعّل' : 'ON') : isRtl ? 'مقفول' : 'OFF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => upd({ cloudQuality: (settings.cloudQuality ?? (settings.graphicsQuality === 'low' ? 'low' : 'high')) === 'high' ? 'low' : 'high' })}
                  className="min-h-[38px] px-3 rounded-lg text-[11px] font-bold flex items-center justify-between bg-[#162d4c] border border-white/10 cursor-pointer"
                >
                  <span className="text-[#dce6f2]">{isRtl ? 'السحاب' : 'Clouds'}</span>
                  <span className="text-[#fbbf24]">
                    {(settings.cloudQuality ?? (settings.graphicsQuality === 'low' ? 'low' : 'high')) === 'high'
                      ? isRtl ? 'عالي' : 'High'
                      : isRtl ? 'خفيف' : 'Low'}
                  </span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#dce6f2] font-semibold">{isRtl ? 'مدى الرؤية' : 'Draw Distance'}</span>
                    <span className="font-num text-[#fbbf24]">{settings.drawDistance ?? 260}m</span>
                  </div>
                  <input
                    type="range"
                    min={120}
                    max={320}
                    step={20}
                    value={settings.drawDistance ?? 260}
                    onChange={(e) => upd({ drawDistance: parseInt(e.target.value, 10) })}
                    className="w-full accent-[#f5a623] cursor-pointer"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#dce6f2] font-semibold">{isRtl ? 'سطوع الإضاءة' : 'Exposure'}</span>
                    <span className="font-num text-[#fbbf24]">{(settings.exposure ?? 1.06).toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.4}
                    step={0.02}
                    value={settings.exposure ?? 1.06}
                    onChange={(e) => upd({ exposure: parseFloat(e.target.value) })}
                    className="w-full accent-[#f5a623] cursor-pointer"
                  />
                </div>
              </div>
              <p className="text-[10px] text-[#94a3b8]">
                {isRtl
                  ? 'ملاحظة: دقة الظلال القصوى وتنعيم الحواف بتتحدد تلقائياً حسب دعم كارت الشاشة / الموبايل.'
                  : 'Note: Maximum shadow resolution and anti-aliasing scale automatically to your GPU / WebGL capabilities.'}
              </p>
            </div>
          </div>

          {/* Sandbox-Only Unlimited Money Toggle (NEVER shown in Career Mode!) */}
          {mode === 'sandbox' && (
            <div className="p-3.5 rounded-xl bg-[#10253f] border border-[#22d3ee]/45 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold text-[#67e8f9]">
                  {isRtl ? 'فلوس لا نهائية (وضع Sandbox فقط)' : 'Unlimited Money (Sandbox Only)'}
                </div>
                <div className="text-[10px] text-[#cbd5e1]">
                  {isRtl
                    ? 'اقفلها لو عايز تجرّب اقتصاد محدود حتى في وضع الساندبوكس.'
                    : 'Toggle off if you want finite EGP even inside Sandbox mode.'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => upd({ sandboxUnlimitedMoney: !(settings.sandboxUnlimitedMoney ?? true) })}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                  (settings.sandboxUnlimitedMoney ?? true)
                    ? 'bg-[#22c55e] text-[#052e16]'
                    : 'bg-white/15 text-[#cbd5e1]'
                }`}
              >
                {(settings.sandboxUnlimitedMoney ?? true) ? (isRtl ? 'مفعّل' : 'ON') : isRtl ? 'مقفول' : 'OFF'}
              </button>
            </div>
          )}

          {/* Wallpaper Picker */}
          <div>
            <div className="text-xs font-bold text-[#fbbf24] mb-2">{t(lang, 'wallpaperLabel')}</div>
            <div className="grid grid-cols-5 gap-2">
              {WALLPAPERS.map((wp) => (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => upd({ wallpaperId: wp.id })}
                  title={isRtl ? wp.nameAr : wp.nameEn}
                  className={`h-14 rounded-xl border-2 cursor-pointer transition-transform ${
                    settings.wallpaperId === wp.id ? 'border-[#fbbf24] scale-105' : 'border-white/15'
                  }`}
                  style={{ background: wp.cssBackground }}
                />
              ))}
            </div>
          </div>

          {/* Audio & Sensitivity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {sliderRow(t(lang, 'masterVol'), settings.masterVolume, (v) => upd({ masterVolume: v }))}
            {sliderRow(t(lang, 'musicVol'), settings.musicVolume, (v) => upd({ musicVolume: v }))}
            {sliderRow(t(lang, 'ambienceVol'), settings.ambienceVolume, (v) => upd({ ambienceVolume: v }))}
            {sliderRow(t(lang, 'sfxVol'), settings.sfxVolume, (v) => upd({ sfxVolume: v }))}
            {sliderRow(t(lang, 'voiceVol'), settings.voiceVolume, (v) => upd({ voiceVolume: v }))}
            {sliderRow(t(lang, 'sensLabel'), settings.cameraSensitivity / 2, (v) => upd({ cameraSensitivity: Math.max(0.25, v * 2) }))}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#dce6f2] font-semibold">{isRtl ? 'حجم الواجهة' : 'Interface Scale'}</span>
                <span className="font-num text-[#fbbf24]">{Math.round((settings.uiScale ?? 1) * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.85}
                max={1.15}
                step={0.05}
                value={settings.uiScale ?? 1}
                onChange={(e) => upd({ uiScale: parseFloat(e.target.value) })}
                className="w-full accent-[#f5a623] cursor-pointer"
              />
            </div>
          </div>

          {/* Official Brand About & Credits */}
          <div className="p-3.5 rounded-xl bg-[#081221] border border-[#f5a623]/30 flex items-center gap-3">
            <MefakBrandLogo size="md" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-[#fbbf24]">
                  {isRtl ? MEFAK_BRAND.nameAr : MEFAK_BRAND.nameEn}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#f5a623]/20 text-[#fde68a] font-num text-[10px] font-bold">
                  v{MEFAK_BRAND.version}
                </span>
              </div>
              <p className="text-[11px] text-[#cbd5e1] mt-0.5">
                {isRtl ? MEFAK_BRAND.fullTitleAr : MEFAK_BRAND.fullTitleEn}
              </p>
              <p className="text-[10px] text-[#94a3b8]">
                {isRtl ? MEFAK_BRAND.taglineAr : MEFAK_BRAND.taglineEn}
              </p>
            </div>
          </div>

          {/* Reset Save */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between">
            <button
              type="button"
              onClick={onResetSave}
              className="min-h-[40px] px-4 rounded-xl bg-[#7f1d1d]/70 hover:bg-[#991b1b] text-[#fecaca] text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t(lang, 'resetSave')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-6 rounded-xl bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] text-xs font-extrabold cursor-pointer"
            >
              {t(lang, 'close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
