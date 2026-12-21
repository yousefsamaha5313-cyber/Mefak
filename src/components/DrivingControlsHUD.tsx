import {
  AlertTriangle,
  Bell,
  Bike,
  Camera,
  Car,
  ChevronLeft,
  ChevronRight,
  CornerUpLeft,
  CornerUpRight,
  Fuel,
  Lightbulb,
  LogOut,
  Power,
  Volume2,
} from 'lucide-react';
import { DriveTelemetry, Language, TurnSignalState } from '../types';

interface DrivingControlsHUDProps {
  lang: Language;
  telemetry: DriveTelemetry;
  onDriveInput: (patch: Partial<{ throttle: number; brake: number; steer: number }>) => void;
  onToggleEngine: () => void;
  onToggleHeadlights: () => void;
  onSetTurnSignal: (dir: TurnSignalState) => void;
  onToggleReverse: () => void;
  onHorn: () => void;
  onCycleCamera: () => void;
  onExit: () => void;
}

export function DrivingControlsHUD({
  lang,
  telemetry,
  onDriveInput,
  onToggleEngine,
  onToggleHeadlights,
  onSetTurnSignal,
  onToggleReverse,
  onHorn,
  onCycleCamera,
  onExit,
}: DrivingControlsHUDProps) {
  const isRtl = lang === 'ar-eg';
  const vType = telemetry.vehicleType;
  const isCar = vType === 'car';
  const isMoto = vType === 'motorcycle';
  const isBike = vType === 'bicycle';

  const camLabel =
    telemetry.cameraMode === 'chase'
      ? isRtl
        ? 'مطاردة'
        : 'Chase'
      : telemetry.cameraMode === 'close'
      ? isRtl
        ? 'قريب'
        : 'Close'
      : isCar
      ? isRtl
        ? 'داخلي'
        : 'Interior'
      : isRtl
      ? 'منظور الراكب'
      : 'Rider Cam';

  const lowFuel = !isBike && telemetry.fuel < 20;
  const damaged =
    telemetry.engineCond < 55 || telemetry.tireCond < 55 || telemetry.bodyCond < 55;

  // Multi-touch safe hold handler for steering & pedals
  const holdBind = (
    onStart: () => void,
    onEnd: () => void
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      onStart();
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onEnd();
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onEnd();
    },
    onPointerLeave: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.buttons === 0) onEnd();
    },
  });

  const leftSignalActive = telemetry.turnSignal === 'left';
  const rightSignalActive = telemetry.turnSignal === 'right';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-x-0 bottom-0 z-25 pointer-events-none flex flex-col gap-1.5 select-none hud-scale-zone"
      style={{
        paddingLeft: 'max(0.85rem, var(--sal))',
        paddingRight: 'max(0.85rem, var(--sar))',
        paddingBottom: 'max(0.55rem, var(--sab))',
      }}
    >
      {/* Top Utility Strip inside Driving Area (Engine, Lights, Blinkers, Horn, Camera, Exit) */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 pointer-events-auto">
        {!isBike && (
          <button
            type="button"
            onClick={onToggleEngine}
            className={`min-h-[40px] px-3 rounded-xl border-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform ${
              telemetry.engineOn
                ? 'bg-[#14532d]/95 border-[#4ade80] text-[#dcfce7]'
                : 'bg-[#450a0a]/95 border-[#f87171] text-[#fee2e2]'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>
              {telemetry.engineOn
                ? isRtl
                  ? 'الموتور شغّال'
                  : 'Engine ON'
                : isRtl
                ? 'تشغيل'
                : 'Start'}
            </span>
          </button>
        )}

        {isCar && (
          <>
            <button
              type="button"
              onClick={() => onSetTurnSignal('left')}
              title={isRtl ? 'إشارة يسار [Q]' : 'Left Signal [Q]'}
              className={`min-h-[40px] px-2.5 rounded-xl border-2 text-xs font-extrabold flex items-center gap-1 cursor-pointer ${
                leftSignalActive
                  ? telemetry.blinkerLit
                    ? 'bg-[#f59e0b] border-[#fef3c7] text-[#0a1628]'
                    : 'bg-[#78350f]/95 border-[#f59e0b] text-[#fde68a]'
                  : 'bg-[#0a1628]/92 border-white/20 text-[#e2e8f0]'
              }`}
            >
              <CornerUpLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{isRtl ? 'يسار' : 'L'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSetTurnSignal('right')}
              title={isRtl ? 'إشارة يمين [E]' : 'Right Signal [E]'}
              className={`min-h-[40px] px-2.5 rounded-xl border-2 text-xs font-extrabold flex items-center gap-1 cursor-pointer ${
                rightSignalActive
                  ? telemetry.blinkerLit
                    ? 'bg-[#f59e0b] border-[#fef3c7] text-[#0a1628]'
                    : 'bg-[#78350f]/95 border-[#f59e0b] text-[#fde68a]'
                  : 'bg-[#0a1628]/92 border-white/20 text-[#e2e8f0]'
              }`}
            >
              <CornerUpRight className="w-4 h-4" />
              <span className="hidden sm:inline">{isRtl ? 'يمين' : 'R'}</span>
            </button>
          </>
        )}

        {!isBike && (
          <button
            type="button"
            onClick={onToggleHeadlights}
            title={isRtl ? 'النور [L]' : 'Lights [L]'}
            className={`min-h-[40px] px-2.5 rounded-xl border-2 text-xs font-extrabold flex items-center gap-1 cursor-pointer ${
              telemetry.headlightsOn
                ? 'bg-[#ca8a04]/95 border-[#fef08a] text-[#0a1628]'
                : 'bg-[#0a1628]/92 border-white/20 text-[#e2e8f0]'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            <span className="hidden sm:inline">{isRtl ? 'نور' : 'Lights'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onHorn}
          title={isBike ? (isRtl ? 'جرس [H]' : 'Bell [H]') : (isRtl ? 'كلاكس [H]' : 'Horn [H]')}
          className="min-h-[40px] px-2.5 rounded-xl bg-[#0a1628]/92 border-2 border-[#38bdf8]/60 text-[#e0f2fe] text-xs font-extrabold flex items-center gap-1 cursor-pointer active:scale-95"
        >
          {isBike ? <Bell className="w-4 h-4 text-[#fbbf24]" /> : <Volume2 className="w-4 h-4 text-[#38bdf8]" />}
          <span className="hidden sm:inline">{isBike ? (isRtl ? 'جرس' : 'Bell') : (isRtl ? 'كلاكس' : 'Horn')}</span>
        </button>

        <button
          type="button"
          onClick={onCycleCamera}
          title={isRtl ? 'تغيير الكاميرا [V]' : 'Switch Camera [V]'}
          className="min-h-[40px] px-2.5 rounded-xl bg-[#0a1628]/92 border-2 border-[#f5a623]/60 text-[#fef3c7] text-xs font-extrabold flex items-center gap-1 cursor-pointer active:scale-95"
        >
          <Camera className="w-4 h-4 text-[#fbbf24]" />
          <span>{camLabel}</span>
        </button>

        <button
          type="button"
          disabled={telemetry.transitionState !== 'none'}
          onClick={onExit}
          title={isRtl ? 'انزل [F]' : 'Exit [F]'}
          className="min-h-[40px] px-3.5 rounded-xl bg-[#b91c1c] hover:bg-[#dc2626] disabled:opacity-60 border-2 border-[#fecaca]/60 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer active:scale-95"
        >
          <LogOut className="w-4 h-4" />
          <span>{isRtl ? 'انزل' : 'Exit'}</span>
        </button>
      </div>

      {/* Main Bottom Row: Left Steering Pad | Center Dashboard | Right Pedals */}
      <div className="flex items-end justify-between gap-2">
        {/* STEERING PAD — Always physical LTR so Left stays Left even in Arabic! */}
        <div dir="ltr" className="pointer-events-auto flex items-center gap-2 touch-none">
          <button
            type="button"
            {...holdBind(
              () => onDriveInput({ steer: -1 }),
              () => onDriveInput({ steer: 0 })
            )}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#0a1628]/90 border-2 border-[#f5a623]/55 text-[#fef3c7] flex items-center justify-center shadow-xl active:bg-[#f5a623] active:text-[#0a1628] touch-none cursor-pointer"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            type="button"
            {...holdBind(
              () => onDriveInput({ steer: 1 }),
              () => onDriveInput({ steer: 0 })
            )}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#0a1628]/90 border-2 border-[#f5a623]/55 text-[#fef3c7] flex items-center justify-center shadow-xl active:bg-[#f5a623] active:text-[#0a1628] touch-none cursor-pointer"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </div>

        {/* CENTER DASHBOARD (Speed, Gear, Fuel, Condition Warnings) */}
        <div className="pointer-events-none flex flex-col items-center gap-1 min-w-[140px] sm:min-w-[215px] px-3.5 py-2 rounded-2xl bg-[#0a1628]/94 border-2 border-[#22d3ee]/65 shadow-2xl">
          <div className="flex items-center justify-between w-full gap-2 text-[10px] font-bold text-[#94a3b8]">
            <span className="inline-flex items-center gap-1 truncate max-w-[110px] sm:max-w-[150px]">
              {isCar ? (
                <Car className="w-3.5 h-3.5 text-[#22d3ee] shrink-0" />
              ) : (
                <Bike className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
              )}
              <span className="truncate">
                {isRtl ? telemetry.vehicleNameAr : telemetry.vehicleNameEn}
              </span>
            </span>
            {damaged && (
              <span className="inline-flex items-center gap-0.5 text-[#f87171] font-extrabold shrink-0">
                <AlertTriangle className="w-3 h-3" />
                {isRtl ? 'تلف' : 'DMG'}
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-center gap-3 w-full">
            <div className="flex items-baseline gap-1">
              <span className="font-num text-2xl sm:text-3xl font-black text-white leading-none">
                {telemetry.speedKmh}
              </span>
              <span className="font-num text-[10px] font-bold text-[#fbbf24]">km/h</span>
            </div>

            <div
              className={`px-2 py-0.5 rounded-lg font-num text-sm font-black border ${
                telemetry.gear === 'R'
                  ? 'bg-[#7f1d1d] border-[#f87171] text-[#fecaca]'
                  : telemetry.gear === 'P'
                  ? 'bg-[#1e293b] border-white/20 text-[#94a3b8]'
                  : 'bg-[#0e3a5c] border-[#38bdf8] text-[#7dd3fc]'
              }`}
            >
              {telemetry.gear}
            </div>
          </div>

          {/* Fuel Indicator (Cars & Motorcycles) OR Free Pedal Badge (Bicycle) */}
          {!isBike ? (
            <div className="flex items-center gap-1.5 w-full mt-0.5">
              <Fuel className={`w-3.5 h-3.5 shrink-0 ${lowFuel ? 'text-[#ef4444]' : 'text-[#fbbf24]'}`} />
              <div className="flex-1 h-2 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, telemetry.fuel))}%`,
                    backgroundColor: lowFuel ? '#ef4444' : telemetry.fuel < 45 ? '#f59e0b' : '#4ade80',
                  }}
                />
              </div>
              <span className={`font-num text-[10px] font-bold w-8 text-end ${lowFuel ? 'text-[#f87171]' : 'text-[#e2e8f0]'}`}>
                {Math.round(telemetry.fuel)}%
              </span>
            </div>
          ) : (
            <div className="text-[10px] font-bold text-[#4ade80]">
              {isRtl ? 'بدون بنزين · بدّل وانطلق' : 'No Fuel · Pedal Power'}
            </div>
          )}

          {lowFuel && telemetry.fuel <= 0.1 && (
            <div className="text-[10px] font-extrabold text-[#f87171]">
              {isRtl ? 'البنزين خلص! روح الجراج تفوّل' : 'Out of fuel! Refuel at Garage'}
            </div>
          )}
        </div>

        {/* PEDALS: Reverse Toggle (Car/Moto), Brake, Throttle/Pedal */}
        <div dir="ltr" className="pointer-events-auto flex items-end gap-2 touch-none">
          {(isCar || isMoto) && (
            <button
              type="button"
              onClick={onToggleReverse}
              className={`h-14 px-3 rounded-2xl border-2 font-num font-black text-sm cursor-pointer active:scale-95 ${
                telemetry.reverseMode
                  ? 'bg-[#b91c1c] border-[#fecaca] text-white'
                  : 'bg-[#0a1628]/90 border-white/25 text-[#e2e8f0]'
              }`}
            >
              {telemetry.reverseMode ? 'R' : 'D'}
            </button>
          )}

          <button
            type="button"
            {...holdBind(
              () => onDriveInput({ brake: 1 }),
              () => onDriveInput({ brake: 0 })
            )}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#7f1d1d]/92 border-2 border-[#f87171]/80 text-[#fee2e2] text-xs font-extrabold flex flex-col items-center justify-center shadow-xl active:bg-[#dc2626] touch-none cursor-pointer"
          >
            <span>{isBike ? (isRtl ? 'فرامل' : 'Brake') : isRtl ? 'فرامل' : 'Brake'}</span>
            {isBike && <span className="text-[9px] opacity-80">{isRtl ? 'ورجوع' : '/ Back'}</span>}
          </button>

          <button
            type="button"
            {...holdBind(
              () => onDriveInput({ throttle: 1 }),
              () => onDriveInput({ throttle: 0 })
            )}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#14532d]/95 border-2 border-[#4ade80] text-[#dcfce7] text-sm font-extrabold flex flex-col items-center justify-center shadow-xl active:bg-[#16a34a] touch-none cursor-pointer"
          >
            <span>
              {isBike
                ? isRtl
                  ? 'بدّل'
                  : 'Pedal'
                : telemetry.reverseMode
                ? isRtl
                  ? 'رجوع'
                  : 'Rev'
                : isRtl
                ? 'بنزين'
                : 'Gas'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
