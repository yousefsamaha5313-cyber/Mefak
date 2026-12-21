import { useRef } from 'react';
import {
  Coffee,
  Smartphone,
  Backpack,
  ShoppingBag,
  Pause,
  Camera,
  Hand,
  Home,
  Wrench,
  MapPin,
  Volume2,
  VolumeX,
  Sun,
  Cloud,
  CloudRain,
  Wind,
  Car,
  CarTaxiFront,
  LogOut,
  Map as MapIcon,
  Navigation,
} from 'lucide-react';
import {
  CameraView,
  GameMode,
  GameTime,
  InteractionPrompt,
  Language,
  PlayerNeeds,
  PlayerZone,
  TaxiRideState,
  WaypointState,
  WeatherType,
} from '../types';
import { getWeatherLabel, t } from '../data/i18n';

interface GameHUDProps {
  lang: Language;
  mode: GameMode;
  money: number;
  zone: PlayerZone;
  needs: PlayerNeeds;
  time: GameTime;
  weather: WeatherType;
  temperature: number;
  objectiveText: string;
  cameraView: CameraView;
  muted: boolean;
  interactPrompt: InteractionPrompt | null;
  showTouchJoystick: boolean;
  isUnlimitedMoney?: boolean;
  isDriving?: boolean;
  drivingSpeedKmh?: number;
  activeVehicleName?: string;
  taxiRide?: TaxiRideState;
  waypoint?: WaypointState | null;
  waypointDistanceM?: number | null;
  onExitVehicle?: () => void;
  onBoardTaxi?: () => void;
  onCancelTaxi?: () => void;
  onOpenMap?: () => void;
  onJoystickMove: (x: number, y: number) => void;
  onInteract: () => void;
  onOpenCoffee: () => void;
  onOpenPhone: () => void;
  onOpenInventory: () => void;
  onOpenStore: () => void;
  onOpenPause: () => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onQuickTravel: (zone: PlayerZone) => void;
}

export function GameHUD({
  lang,
  mode,
  money,
  zone,
  needs,
  time,
  weather,
  temperature,
  objectiveText,
  cameraView,
  muted,
  interactPrompt,
  showTouchJoystick,
  isUnlimitedMoney,
  isDriving,
  drivingSpeedKmh = 0,
  activeVehicleName,
  taxiRide,
  waypoint,
  waypointDistanceM,
  onExitVehicle,
  onBoardTaxi,
  onCancelTaxi,
  onOpenMap,
  onJoystickMove,
  onInteract,
  onOpenCoffee,
  onOpenPhone,
  onOpenInventory,
  onOpenStore,
  onOpenPause,
  onToggleCamera,
  onToggleMute,
  onQuickTravel,
}: GameHUDProps) {
  const isRtl = lang === 'ar-eg';
  const joyRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointer = useRef<number | null>(null);
  const unlimited = isUnlimitedMoney ?? mode === 'sandbox';

  const pad2 = (n: number) => String(Math.floor(n)).padStart(2, '0');
  const zoneLabel =
    zone === 'home'
      ? t(lang, 'goHome')
      : zone === 'workshop'
      ? t(lang, 'goWorkshop')
      : zone === 'ahwa'
      ? t(lang, 'goAhwa')
      : zone === 'garage'
      ? (isRtl ? 'الجراج' : 'Garage')
      : zone === 'clothing'
      ? (isRtl ? 'محل الهدوم' : 'Clothing')
      : zone === 'barber'
      ? (isRtl ? 'الحلاق' : 'Barber')
      : zone === 'restaurant'
      ? (isRtl ? 'المطعم' : 'Restaurant')
      : zone === 'dealership'
      ? (isRtl ? 'معرض العربيات' : 'Dealership')
      : zone === 'parking'
      ? (isRtl ? 'الباركنج' : 'Parking')
      : t(lang, 'goStreet');

  const WeatherIcon =
    weather === 'rainy' ? CloudRain : weather === 'cloudy' ? Cloud : weather === 'dusty' ? Wind : Sun;

  const updateJoy = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    onJoystickMove(dx / maxR, -dy / maxR);
  };

  const resetJoy = () => {
    activePointer.current = null;
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate(0px, 0px)';
    }
    onJoystickMove(0, 0);
  };

  const needBar = (label: string, val: number, color: string) => (
    <div className="flex items-center gap-1.5 min-w-[92px]">
      <span className="text-[10px] font-bold text-[#dce6f2] w-11 truncate">{label}</span>
      <div className="flex-1 h-1.5 bg-white/15 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-150 ${isRtl ? 'origin-right ml-auto' : 'origin-left'}`}
          style={{ width: `${Math.max(0, Math.min(100, val))}%`, backgroundColor: color }}
        />
      </div>
      <span className="font-num text-[9px] text-white/75 w-6 text-end">{Math.round(val)}</span>
    </div>
  );

  const hungerColor = needs.hunger < 25 ? '#ef4444' : '#f59e0b';
  const thirstColor = needs.thirst < 25 ? '#ef4444' : '#38bdf8';
  const energyColor = needs.energy < 25 ? '#ef4444' : '#4ade80';
  const tiredColor = needs.tiredness > 75 ? '#ef4444' : needs.tiredness > 45 ? '#f59e0b' : '#2dd4bf';
  const healthColor = needs.health < 35 ? '#ef4444' : '#a3e635';

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-3.5">
      {/* TOP PERIMETER STRIP */}
      <div className="flex items-start justify-between gap-2">
        {/* Top Start: Money, Time/Weather, Location & Objective */}
        <div className="pointer-events-auto flex flex-col gap-1.5 max-w-[290px]">
          <div className="flex flex-wrap items-center gap-2 bg-[#0a1628]/90 border border-[#f5a623]/35 rounded-xl px-3 py-1.5">
            <span className="font-num text-sm font-bold text-[#fbbf24]">
              {unlimited ? '∞' : money.toLocaleString()} {t(lang, 'egp')}
            </span>
            <span className="text-white/30">·</span>
            <span className="font-num text-xs text-[#e2e8f0]">
              {pad2(time.hour)}:{pad2(time.minute)}
            </span>
            <span className="text-white/30">·</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#cbd5e1]">
              <WeatherIcon className="w-3.5 h-3.5 text-[#f5a623]" />
              <span className="font-num">{temperature}°</span>
            </span>
          </div>

          <div className="bg-[#0a1628]/86 border border-white/12 rounded-lg px-2.5 py-1 text-[11px] text-[#e2e8f0] leading-snug">
            <span className="text-[#fbbf24] font-bold">{zoneLabel}</span>
            <span className="mx-1.5 text-white/30">·</span>
            <span>{objectiveText}</span>
          </div>

          {/* Waypoint Distance Pill */}
          {waypoint && waypointDistanceM != null && (
            <div className="inline-flex items-center gap-1.5 self-start bg-[#0f2942]/92 border border-[#22d3ee]/55 rounded-lg px-2.5 py-1 text-[11px] font-bold text-[#67e8f9]">
              <Navigation className="w-3.5 h-3.5" />
              <span className="truncate max-w-[160px]">{isRtl ? waypoint.labelAr : waypoint.labelEn}</span>
              <span className="font-num text-white">{Math.round(waypointDistanceM)}m</span>
            </div>
          )}

          {/* Active Taxi Dispatch Banner */}
          {taxiRide && taxiRide.status !== 'idle' && (
            <div className="flex flex-col gap-1.5 bg-[#422006]/95 border border-[#facc15]/75 rounded-xl px-3 py-2 text-[11px]">
              <div className="flex items-center justify-between gap-2 text-[#fef08a] font-extrabold">
                <span className="inline-flex items-center gap-1.5">
                  <CarTaxiFront className="w-4 h-4" />
                  {taxiRide.status === 'approaching'
                    ? (isRtl ? 'التاكسي في طريقه ليك...' : 'Taxi en route...')
                    : taxiRide.status === 'waiting'
                    ? (isRtl ? 'التاكسي وصل ومستنيك!' : 'Taxi arrived & waiting!')
                    : (isRtl ? `رايح إلى ${taxiRide.destNameAr}` : `Riding to ${taxiRide.destNameEn}`)}
                </span>
                <span className="font-num">{taxiRide.fareEgp} {t(lang, 'egp')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {taxiRide.status === 'waiting' && onBoardTaxi && (
                  <button
                    type="button"
                    onClick={onBoardTaxi}
                    className="flex-1 py-1 rounded-lg bg-[#facc15] text-[#0a1628] font-extrabold cursor-pointer"
                  >
                    {isRtl ? 'اركب التاكسي' : 'Board Taxi'}
                  </button>
                )}
                {taxiRide.status !== 'riding' && onCancelTaxi && (
                  <button
                    type="button"
                    onClick={onCancelTaxi}
                    className="px-2.5 py-1 rounded-lg bg-white/15 text-white font-bold cursor-pointer"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Mobile compact 5-needs readout */}
          <div className="flex sm:hidden items-center gap-2 bg-[#0a1628]/88 border border-white/12 rounded-lg px-2 py-1 text-[10px] font-num font-bold">
            <span style={{ color: hungerColor }}>{t(lang, 'needsHunger').slice(0, 2)} {Math.round(needs.hunger)}</span>
            <span style={{ color: thirstColor }}>{t(lang, 'needsThirst').slice(0, 2)} {Math.round(needs.thirst)}</span>
            <span style={{ color: energyColor }}>{t(lang, 'needsEnergy').slice(0, 2)} {Math.round(needs.energy)}</span>
            <span style={{ color: tiredColor }}>{t(lang, 'needsTiredness').slice(0, 2)} {Math.round(needs.tiredness)}</span>
            <span style={{ color: healthColor }}>{t(lang, 'needsHealth').slice(0, 2)} {Math.round(needs.health)}</span>
          </div>
        </div>

        {/* Top End: Needs Compact Bars (all 5) + Quick Utility Buttons */}
        <div className="flex items-start gap-2 pointer-events-auto">
          <div className="hidden sm:flex flex-col gap-1 bg-[#0a1628]/90 border border-white/12 rounded-xl px-3 py-1.5">
            {needBar(t(lang, 'needsHunger'), needs.hunger, hungerColor)}
            {needBar(t(lang, 'needsThirst'), needs.thirst, thirstColor)}
            {needBar(t(lang, 'needsEnergy'), needs.energy, energyColor)}
            {needBar(t(lang, 'needsTiredness'), needs.tiredness, tiredColor)}
            {needBar(t(lang, 'needsHealth'), needs.health, healthColor)}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleCamera}
              title={cameraView === 'first' ? t(lang, 'cameraThird') : t(lang, 'cameraFirst')}
              className="w-10 h-10 rounded-xl bg-[#0a1628]/90 border border-white/15 flex items-center justify-center text-[#f5efe2] hover:border-[#f5a623]/60 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#fbbf24]" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? t(lang, 'unmute') : t(lang, 'mute')}
              className="w-10 h-10 rounded-xl bg-[#0a1628]/90 border border-white/15 flex items-center justify-center text-[#f5efe2] hover:border-[#f5a623]/60 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#ef4444]" /> : <Volume2 className="w-4 h-4 text-[#4ade80]" />}
            </button>
            <button
              type="button"
              onClick={onOpenPause}
              title={t(lang, 'pause')}
              className="w-10 h-10 rounded-xl bg-[#0a1628]/90 border border-white/15 flex items-center justify-center text-[#f5efe2] hover:border-[#f5a623]/60 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* PERMANENT SIDE "قهوة" BUTTON (requested explicitly!) */}
      <div className={`absolute top-1/2 -translate-y-1/2 ${isRtl ? 'left-2.5 sm:left-3.5' : 'right-2.5 sm:right-3.5'} pointer-events-auto`}>
        <button
          type="button"
          onClick={onOpenCoffee}
          className="flex flex-col items-center justify-center gap-1 w-14 h-16 rounded-2xl bg-[#542214]/95 hover:bg-[#6d2d1a] border-2 border-[#f5a623]/80 text-[#fef3c7] shadow-xl transition-transform active:scale-95 cursor-pointer"
        >
          <Coffee className="w-5 h-5 text-[#fbbf24]" />
          <span className="text-xs font-extrabold leading-none">{t(lang, 'coffeeBtn')}</span>
        </button>
      </div>

      {/* BOTTOM PERIMETER CONTROLS */}
      <div className="flex items-end justify-between gap-2">
        {/* Left: Touch Virtual Joystick OR Quick Travel Strip */}
        <div className="pointer-events-auto flex items-end gap-2.5">
          {showTouchJoystick && (
            <div
              ref={joyRef}
              onPointerDown={(e) => {
                e.stopPropagation();
                activePointer.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateJoy(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (activePointer.current === e.pointerId) {
                  e.stopPropagation();
                  updateJoy(e.clientX, e.clientY);
                }
              }}
              onPointerUp={resetJoy}
              onPointerCancel={resetJoy}
              className="relative w-24 h-24 rounded-full bg-[#0a1628]/72 border-2 border-[#f5a623]/40 flex items-center justify-center touch-none shrink-0"
            >
              <div
                ref={knobRef}
                className="w-10 h-10 rounded-full bg-[#f5a623]/90 border border-[#fef3c7] shadow-lg pointer-events-none"
              />
            </div>
          )}

          {/* Compact Location Shortcuts */}
          <div className="hidden md:flex items-center gap-1.5 bg-[#0a1628]/88 border border-white/12 rounded-xl p-1">
            <button
              type="button"
              onClick={() => onQuickTravel('home')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                zone === 'home' ? 'bg-[#f5a623] text-[#0b182d]' : 'text-[#dce6f2] hover:bg-white/10'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>{t(lang, 'goHome')}</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickTravel('workshop')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                zone === 'workshop' ? 'bg-[#f5a623] text-[#0b182d]' : 'text-[#dce6f2] hover:bg-white/10'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{t(lang, 'goWorkshop')}</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickTravel('street')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                zone === 'street' || zone === 'ahwa' ? 'bg-[#f5a623] text-[#0b182d]' : 'text-[#dce6f2] hover:bg-white/10'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{t(lang, 'goStreet')}</span>
            </button>
          </div>
        </div>

        {/* Center-Bottom Context Interact Prompt OR Driving Speedometer */}
        <div className="pointer-events-auto flex flex-col items-center gap-2">
          {isDriving && (
            <div className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-[#0a1628]/94 border-2 border-[#22d3ee]/70 shadow-2xl">
              <Car className="w-4 h-4 text-[#22d3ee]" />
              <div className="flex flex-col leading-tight">
                {activeVehicleName && <span className="text-[10px] text-[#94a3b8] font-bold truncate max-w-[120px]">{activeVehicleName}</span>}
                <span className="font-num text-lg font-extrabold text-white">
                  {Math.round(Math.abs(drivingSpeedKmh))} <span className="text-[10px] text-[#fbbf24]">km/h</span>
                </span>
              </div>
              {onExitVehicle && (
                <button
                  type="button"
                  onClick={onExitVehicle}
                  className="px-3 py-1.5 rounded-xl bg-[#ef4444] hover:bg-[#f87171] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'انزل' : 'Exit'}</span>
                </button>
              )}
            </div>
          )}

          {!isDriving && interactPrompt && (
            <button
              type="button"
              onClick={onInteract}
              className="min-h-[48px] flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] font-extrabold text-sm shadow-2xl border-2 border-[#fef3c7]/80 cursor-pointer active:scale-95 transition-transform"
            >
              <Hand className="w-4 h-4" />
              <span>{isRtl ? interactPrompt.labelAr : interactPrompt.labelEn}</span>
              <span className="hidden sm:inline font-num text-[11px] opacity-75">[E]</span>
            </button>
          )}
        </div>

        {/* Right: Quick Action Dock (Map, Store, Inventory, Phone) */}
        <div className="pointer-events-auto flex items-center gap-1.5 bg-[#0a1628]/90 border border-[#f5a623]/30 rounded-2xl p-1.5">
          {onOpenMap && (
            <button
              type="button"
              onClick={onOpenMap}
              title={isRtl ? 'الخريطة والتاكسي' : 'Map & Taxi'}
              className="min-h-[44px] px-2.5 rounded-xl bg-[#163056] hover:bg-[#1e3f70] text-[#fef3c7] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-4 h-4 text-[#facc15]" />
              <span className="hidden lg:inline">{isRtl ? 'الخريطة' : 'Map'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenStore}
            className="min-h-[44px] px-3 rounded-xl bg-[#163056] hover:bg-[#1e3f70] text-[#fef3c7] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 text-[#fbbf24]" />
            <span className="hidden sm:inline">{t(lang, 'store')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenInventory}
            className="min-h-[44px] px-3 rounded-xl bg-[#163056] hover:bg-[#1e3f70] text-[#fef3c7] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <Backpack className="w-4 h-4 text-[#38bdf8]" />
            <span className="hidden sm:inline">{t(lang, 'inventory')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenPhone}
            className="min-h-[44px] px-3 rounded-xl bg-[#163056] hover:bg-[#1e3f70] text-[#fef3c7] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="w-4 h-4 text-[#4ade80]" />
            <span className="hidden sm:inline">{t(lang, 'phone')}</span>
          </button>
        </div>
      </div>

      {/* Tiny weather caption on mobile top-right if needed */}
      <span className="sr-only">{getWeatherLabel(lang, weather)}</span>
    </div>
  );
}
