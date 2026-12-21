import { useState } from 'react';
import {
  X,
  ShoppingBag,
  Backpack,
  Settings,
  Bell,
  CloudSun,
  Wrench,
  Sun,
  Cloud,
  CloudRain,
  Wind,
  ArrowLeft,
  Car,
  CarTaxiFront,
  BookOpen,
} from 'lucide-react';
import { WALLPAPERS } from '../data/catalog';
import { getTimeOfDayLabel, getWeatherLabel, t } from '../data/i18n';
import {
  GameMode,
  GameNotification,
  GameTime,
  Language,
  RepairJob,
  WeatherType,
} from '../types';

interface PhoneModalProps {
  lang: Language;
  mode: GameMode;
  money: number;
  time: GameTime;
  weather: WeatherType;
  temperature: number;
  wallpaperId: string;
  notifications: GameNotification[];
  jobs: RepairJob[];
  activeJobId: string;
  workshopLevel: number;
  isUnlimitedMoney: boolean;
  onUpgradeWorkshop: () => void;
  onSelectJob: (jobId: string) => void;
  onOpenStore: () => void;
  onOpenInventory: () => void;
  onOpenVehicles: () => void;
  onOpenMapTaxi: () => void;
  onOpenTutorials: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

export function PhoneModal({
  lang,
  mode,
  money,
  time,
  weather,
  temperature,
  wallpaperId,
  notifications,
  jobs,
  activeJobId,
  workshopLevel,
  isUnlimitedMoney,
  onUpgradeWorkshop,
  onSelectJob,
  onOpenStore,
  onOpenInventory,
  onOpenVehicles,
  onOpenMapTaxi,
  onOpenTutorials,
  onOpenSettings,
  onClose,
}: PhoneModalProps) {
  const isRtl = lang === 'ar-eg';
  const [subApp, setSubApp] = useState<'home' | 'weather' | 'notifications' | 'jobs'>('home');
  const wp = WALLPAPERS.find((w) => w.id === wallpaperId) ?? WALLPAPERS[0];
  const pad2 = (n: number) => String(Math.floor(n)).padStart(2, '0');
  const WIcon = weather === 'rainy' ? CloudRain : weather === 'cloudy' ? Cloud : weather === 'dusty' ? Wind : Sun;

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/68">
      {/* Realistic compact phone chassis */}
      <div className="w-[330px] max-w-full h-[600px] max-h-[90vh] rounded-[36px] bg-[#090d14] border-4 border-[#334155] p-2.5 shadow-2xl flex flex-col">
        <div
          className="relative flex-1 rounded-[26px] overflow-hidden flex flex-col"
          style={{ background: wp.cssBackground }}
        >
          {/* Phone status bar */}
          <div className="flex items-center justify-between px-4 py-2 text-[11px] font-num font-semibold text-white bg-black/25">
            <span>{pad2(time.hour)}:{pad2(time.minute)}</span>
            <div className="w-16 h-3 rounded-full bg-black/70" />
            <span>{temperature}°C</span>
          </div>

          {subApp === 'home' ? (
            <div className="flex-1 flex flex-col justify-between p-4">
              {/* Hero clock & balance widget */}
              <div className="text-center mt-4">
                <div className="font-num text-5xl font-bold text-white drop-shadow">
                  {pad2(time.hour)}:{pad2(time.minute)}
                </div>
                <div className="text-xs text-white/90 mt-1">
                  {t(lang, 'dayLabel')} {time.day} · {pad2(time.day)}/{pad2(time.month)}/{time.year} · {getTimeOfDayLabel(lang, time.hour)}
                </div>
                <div className="mt-4 mx-auto inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-black/45 border border-white/20">
                  <WIcon className="w-4 h-4 text-[#fbbf24]" />
                  <span className="text-xs text-white">{getWeatherLabel(lang, weather)}</span>
                  <span className="text-white/40">·</span>
                  <span className="font-num text-xs font-bold text-[#fbbf24]">
                    {isUnlimitedMoney ? '∞' : money.toLocaleString()} {t(lang, 'egp')}
                  </span>
                </div>
              </div>

              {/* Apps Grid */}
              <div className="grid grid-cols-3 gap-3 mb-2">
                {[
                  { label: t(lang, 'appStore'), icon: ShoppingBag, color: '#f5a623', onClick: onOpenStore },
                  { label: t(lang, 'appInventory'), icon: Backpack, color: '#38bdf8', onClick: onOpenInventory },
                  { label: t(lang, 'appJobs'), icon: Wrench, color: '#22c55e', onClick: () => setSubApp('jobs') },
                  { label: isRtl ? 'عربيتي' : 'My Ride', icon: Car, color: '#22d3ee', onClick: onOpenVehicles },
                  { label: isRtl ? 'تاكسي' : 'Taxi/Map', icon: CarTaxiFront, color: '#facc15', onClick: onOpenMapTaxi },
                  { label: isRtl ? 'الشروحات' : 'Guides', icon: BookOpen, color: '#a78bfa', onClick: onOpenTutorials },
                  { label: t(lang, 'appWeather'), icon: CloudSun, color: '#60a5fa', onClick: () => setSubApp('weather') },
                  { label: t(lang, 'appNotifications'), icon: Bell, color: '#f43f5e', onClick: () => setSubApp('notifications') },
                  { label: t(lang, 'appSettings'), icon: Settings, color: '#94a3b8', onClick: onOpenSettings },
                ].map((app) => {
                  const Icon = app.icon;
                  return (
                    <button
                      key={app.label}
                      type="button"
                      onClick={app.onClick}
                      className="flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                    >
                      <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg border border-white/20"
                        style={{ backgroundColor: app.color }}
                      >
                        <Icon className="w-6 h-6 text-[#0a1628]" />
                      </div>
                      <span className="text-[11px] font-bold text-white drop-shadow truncate max-w-full">
                        {app.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col bg-[#0b1626]/94 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2.5 border-b border-white/10">
                <button
                  type="button"
                  onClick={() => setSubApp('home')}
                  className="flex items-center gap-1 text-xs font-bold text-[#fbbf24] cursor-pointer"
                >
                  <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                  <span>{t(lang, 'phone')}</span>
                </button>
                <span className="text-xs font-bold text-white">
                  {subApp === 'weather'
                    ? t(lang, 'appWeather')
                    : subApp === 'jobs'
                    ? t(lang, 'jobsTitle')
                    : t(lang, 'appNotifications')}
                </span>
                <span className="w-8" />
              </div>

              <div className="flex-1 overflow-y-auto mefak-scroll p-3.5">
                {subApp === 'weather' && (
                  <div className="flex flex-col items-center text-center gap-3 py-6">
                    <WIcon className="w-16 h-16 text-[#fbbf24]" />
                    <div className="font-num text-5xl font-bold text-white">{temperature}°C</div>
                    <div className="text-base font-bold text-[#fef3c7]">{getWeatherLabel(lang, weather)}</div>
                    <div className="text-xs text-[#cbd5e1] mt-2 leading-relaxed">
                      {t(lang, 'simulatedNote')}
                    </div>
                  </div>
                )}

                {subApp === 'notifications' && (
                  <div className="flex flex-col gap-2">
                    {notifications.length === 0 ? (
                      <div className="text-center text-xs text-[#cbd5e1] py-8">
                        {t(lang, 'noNotifications')}
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="p-2.5 rounded-xl bg-white/8 border border-white/10">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-[#fbbf24]">{isRtl ? n.titleAr : n.titleEn}</span>
                            <span className="font-num text-white/60">{n.timestamp}</span>
                          </div>
                          <p className="text-[11px] text-[#e2e8f0] mt-0.5">{isRtl ? n.bodyAr : n.bodyEn}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {subApp === 'jobs' && (
                  <div className="flex flex-col gap-2.5">
                    {/* Workshop Upgrade Card */}
                    {(() => {
                      const isMax = workshopLevel >= 3;
                      const cost = workshopLevel * 450;
                      const bonusPct = (workshopLevel - 1) * 20;
                      const nextBonusPct = workshopLevel * 20;
                      const canAfford = isUnlimitedMoney || money >= cost;
                      return (
                        <div className="p-3 rounded-xl bg-[#1a2c47] border border-[#f5a623]/55">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-[#fbbf24]">
                              {isRtl ? `تطوير الورشة — مستوى ${workshopLevel}/3` : `Workshop Level ${workshopLevel}/3`}
                            </span>
                            <span className="font-num text-[#4ade80]">+{bonusPct}%</span>
                          </div>
                          <p className="text-[11px] text-[#cbd5e1] mt-1">
                            {isMax
                              ? isRtl
                                ? 'ورشتك متطورة للآخر! بتكسب أعلى أجر على كل جهاز.'
                                : 'Max level reached! Earning peak payout bonus.'
                              : isRtl
                              ? `كبّر الورشة عشان تاخد +${nextBonusPct}% مكافأة على كل تصليح.`
                              : `Upgrade for +${nextBonusPct}% bonus pay on every repair job.`}
                          </p>
                          {!isMax && (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={onUpgradeWorkshop}
                              className={`mt-2 w-full py-1.5 rounded-lg text-[11px] font-extrabold transition-colors ${
                                canAfford
                                  ? 'bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] cursor-pointer'
                                  : 'bg-white/10 text-white/40 cursor-not-allowed'
                              }`}
                            >
                              {isRtl
                                ? `طوّر الورشة (${isUnlimitedMoney ? 'مجاني' : `${cost} ${t(lang, 'egp')}`})`
                                : `Upgrade (${isUnlimitedMoney ? 'Free' : `${cost} ${t(lang, 'egp')}`})`}
                            </button>
                          )}
                        </div>
                      );
                    })()}

                    {jobs.map((job) => {
                      const active = job.id === activeJobId;
                      return (
                        <div
                          key={job.id}
                          className={`p-3 rounded-xl border ${
                            job.completed
                              ? 'bg-[#14532d]/40 border-[#4ade80]/30'
                              : active
                              ? 'bg-[#1e3a5f] border-[#f5a623]'
                              : 'bg-white/6 border-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-[#fef3c7]">{isRtl ? job.titleAr : job.titleEn}</span>
                            <span className="font-num text-[#fbbf24]">{job.rewardEgp} {t(lang, 'egp')}</span>
                          </div>
                          <div className="text-[11px] text-[#cbd5e1] mt-1">
                            {isRtl ? job.customerAr : job.customerEn}: {isRtl ? job.complaintAr : job.complaintEn}
                          </div>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-[10px] text-[#94a3b8]">
                              {job.completed ? t(lang, 'completedJob') : active ? t(lang, 'activeJob') : `${t(lang, 'difficulty')} ${job.difficulty}/3`}
                            </span>
                            {!job.completed && !active && (
                              <button
                                type="button"
                                onClick={() => onSelectJob(job.id)}
                                className="px-2.5 py-1 rounded-lg bg-[#f5a623] text-[#0a1628] text-[10px] font-extrabold cursor-pointer"
                              >
                                {t(lang, 'startJob')}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Close home bar */}
          <div className="p-2 bg-black/35 flex justify-center">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-1.5 rounded-full bg-white/18 hover:bg-white/30 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t(lang, 'close')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
