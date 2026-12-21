import { useMemo, useState } from 'react';
import { X, Navigation, CarTaxiFront, ZoomIn, ZoomOut, MapPin, Trash2 } from 'lucide-react';
import { calculateTaxiFareEgp, CITY_LOCATIONS, CityLocationDef, findRoadPath, WORLD_HALF } from '../data/cityMap';
import { t } from '../data/i18n';
import { GameMode, Language, OwnedVehicle, TaxiRideState, WaypointState } from '../types';

interface CityMapModalProps {
  lang: Language;
  mode: GameMode;
  money: number;
  playerPos: { x: number; z: number };
  ownedVehicles: OwnedVehicle[];
  waypoint: WaypointState | null;
  taxiRide: TaxiRideState;
  initialTab?: 'map' | 'taxi';
  onSetWaypoint: (wp: WaypointState | null) => void;
  onRequestTaxi: (dest: CityLocationDef, fareEgp: number, distanceM: number) => void;
  onCancelTaxi: () => void;
  onClose: () => void;
}

export function CityMapModal({
  lang,
  mode,
  money,
  playerPos,
  ownedVehicles,
  waypoint,
  taxiRide,
  initialTab = 'taxi',
  onSetWaypoint,
  onRequestTaxi,
  onCancelTaxi,
  onClose,
}: CityMapModalProps) {
  const isRtl = lang === 'ar-eg';
  const [selectedId, setSelectedId] = useState<string>(CITY_LOCATIONS[1].id);
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [tab, setTab] = useState<'map' | 'taxi'>(initialTab);

  const selected = CITY_LOCATIONS.find((l) => l.id === selectedId) ?? CITY_LOCATIONS[0];
  const pathInfo = useMemo(
    () => findRoadPath(playerPos.x, playerPos.z, selected.roadStop.x, selected.roadStop.z),
    [playerPos.x, playerPos.z, selected.roadStop.x, selected.roadStop.z]
  );
  const fare = pathInfo.reachable ? calculateTaxiFareEgp(pathInfo.distanceM) : 0;
  const canAfford = mode === 'sandbox' || money >= fare;

  // World coord (-WORLD_HALF..+WORLD_HALF) -> SVG coord (0..400)
  const toSvg = (wx: number, wz: number) => ({
    x: ((wx + WORLD_HALF) / (WORLD_HALF * 2)) * 400,
    y: ((wz + WORLD_HALF) / (WORLD_HALF * 2)) * 400,
  });

  const pSvg = toSvg(playerPos.x, playerPos.z);
  const selSvg = toSvg(selected.x, selected.z);

  const roadLinePts = useMemo(() => {
    if (!pathInfo.reachable || pathInfo.waypoints.length < 2) return '';
    return pathInfo.waypoints
      .map((pt) => {
        const s = toSvg(pt.x, pt.z);
        return `${s.x},${s.y}`;
      })
      .join(' ');
  }, [pathInfo]);

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center safe-pad-modal bg-black/75">
      <div className="w-full max-w-5xl h-[min(92dvh,640px)] flex flex-col rounded-2xl bg-[#0b1829] border-2 border-[#f5a623]/55 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#122644] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            {tab === 'taxi' ? (
              <CarTaxiFront className="w-5 h-5 text-[#facc15]" />
            ) : (
              <MapPin className="w-5 h-5 text-[#38bdf8]" />
            )}
            <h2 className="text-base sm:text-lg font-extrabold text-[#fef3c7]">
              {tab === 'taxi' ? (isRtl ? 'تاكسي الحارة والخريطة' : 'City Taxi & Navigation') : (isRtl ? 'خريطة المدينة المفتوحة' : 'Open-World City Map')}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg overflow-hidden border border-white/15 text-xs font-bold">
              <button
                type="button"
                onClick={() => setTab('taxi')}
                className={`px-3 py-1.5 cursor-pointer ${tab === 'taxi' ? 'bg-[#facc15] text-[#0a1628]' : 'bg-[#0c1a2e] text-white/80'}`}
              >
                {t(lang, 'appTaxi')}
              </button>
              <button
                type="button"
                onClick={() => setTab('map')}
                className={`px-3 py-1.5 cursor-pointer ${tab === 'map' ? 'bg-[#38bdf8] text-[#0a1628]' : 'bg-[#0c1a2e] text-white/80'}`}
              >
                {t(lang, 'appMap')}
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#fef3c7] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body — always landscape split so phone screens never stack vertically */}
        <div className="flex-1 grid grid-cols-5 overflow-hidden">
          {/* Interactive Zoomable & Pannable Map */}
          <div className="relative col-span-3 bg-[#102033] min-h-0 overflow-hidden border-e border-white/10 touch-none">
            <svg
              viewBox="0 0 400 400"
              className="w-full h-full select-none cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => setDrag({ x: e.clientX - pan.x, y: e.clientY - pan.y })}
              onPointerMove={(e) => {
                if (drag) setPan({ x: e.clientX - drag.x, y: e.clientY - drag.y });
              }}
              onPointerUp={() => setDrag(null)}
              onPointerLeave={() => setDrag(null)}
            >
              <g transform={`translate(${200 + pan.x} ${200 + pan.y}) scale(${zoom}) translate(-200 -200)`}>
                {/* Neighborhood ground */}
                <rect x="0" y="0" width="400" height="400" fill="#1e2d3d" />
                {/* Roads (exact coords from cityMap.ts!) */}
                {/* Main Avenue X: -4..+4 */}
                <rect x={toSvg(-4.2, 0).x} y="0" width={(8.4 / (WORLD_HALF * 2)) * 400} height="400" fill="#334155" />
                {/* North Cross Street Z: -26..-18 */}
                <rect x="0" y={toSvg(0, -26.2).y} width="400" height={(8.4 / (WORLD_HALF * 2)) * 400} fill="#334155" />
                {/* South Cross Street Z: +18..+26 */}
                <rect x="0" y={toSvg(0, 17.8).y} width="400" height={(8.4 / (WORLD_HALF * 2)) * 400} fill="#334155" />
                {/* Parking Lot */}
                <rect x={toSvg(6.5, 27.6).x} y={toSvg(6.5, 27.6).y} width={75} height={48} rx="4" fill="#273449" stroke="#eab308" strokeWidth="1" />
                {/* Dealership */}
                <rect x={toSvg(-22.2, 27.4).x} y={toSvg(-22.2, 27.4).y} width={75} height={46} rx="4" fill="#164e63" stroke="#06b6d4" strokeWidth="1" />

                {/* Active Taxi / Route preview polyline */}
                {roadLinePts && (
                  <polyline points={roadLinePts} fill="none" stroke="#facc15" strokeWidth="4" strokeDasharray="6 4" strokeLinecap="round" />
                )}

                {/* Landmark pins */}
                {CITY_LOCATIONS.map((loc) => {
                  const pt = toSvg(loc.x, loc.z);
                  const isSel = loc.id === selected.id;
                  return (
                    <g
                      key={loc.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(loc.id);
                      }}
                      className="cursor-pointer"
                    >
                      <circle cx={pt.x} cy={pt.y} r={isSel ? 11 : 7} fill={loc.color} stroke={isSel ? '#ffffff' : '#0a1628'} strokeWidth={isSel ? 3 : 2} />
                      <text
                        x={pt.x}
                        y={pt.y + 18}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="bold"
                        fill="#f8fafc"
                        className="pointer-events-none"
                      >
                        {isRtl ? loc.nameAr : loc.nameEn}
                      </text>
                    </g>
                  );
                })}

                {/* Owned spawned vehicles */}
                {ownedVehicles
                  .filter((v) => !v.inGarage)
                  .map((v) => {
                    const pt = toSvg(v.parkedPos.x, v.parkedPos.z);
                    return <rect key={v.id} x={pt.x - 4} y={pt.y - 4} width="8" height="8" rx="2" fill="#22c55e" stroke="#ffffff" strokeWidth="1.5" />;
                  })}

                {/* Active 3D Waypoint marker */}
                {waypoint && (
                  <circle cx={toSvg(waypoint.x, waypoint.z).x} cy={toSvg(waypoint.x, waypoint.z).y} r="13" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="3 3" />
                )}

                {/* Selected highlight */}
                <circle cx={selSvg.x} cy={selSvg.y} r="14" fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.7" />

                {/* Player dot */}
                <circle cx={pSvg.x} cy={pSvg.y} r="6.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="2.5" />
              </g>
            </svg>

            {/* Zoom controls */}
            <div className="absolute bottom-3 left-3 flex flex-col gap-1.5">
              <button type="button" onClick={() => setZoom((z) => Math.min(2.4, z + 0.3))} className="w-9 h-9 rounded-lg bg-[#0b1829]/90 border border-white/20 text-white flex items-center justify-center cursor-pointer">
                <ZoomIn className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setZoom((z) => Math.max(0.85, z - 0.3))} className="w-9 h-9 rounded-lg bg-[#0b1829]/90 border border-white/20 text-white flex items-center justify-center cursor-pointer">
                <ZoomOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Panel: Destination List + Waypoint / Taxi Dispatch */}
          <div className="md:col-span-2 flex flex-col p-3.5 gap-3 overflow-y-auto mefak-scroll">
            {/* Active Taxi Banner */}
            {taxiRide.status !== 'idle' && (
              <div className="p-3 rounded-xl bg-[#422006]/85 border border-[#facc15]/70 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-[#fde047]">
                    {taxiRide.status === 'approaching'
                      ? isRtl ? 'التاكسي في طريقه إليك...' : 'Taxi driving to your location...'
                      : taxiRide.status === 'waiting'
                      ? isRtl ? 'التاكسي وصل! انزل الشارع واركبه' : 'Taxi arrived! Go board outside'
                      : isRtl ? 'في الطريق للمشوار...' : 'Driving to destination...'}
                  </div>
                  <div className="text-[11px] text-white/80 font-num">{taxiRide.fareEgp} {t(lang, 'egp')}</div>
                </div>
                <button
                  type="button"
                  onClick={onCancelTaxi}
                  className="px-2.5 py-1 rounded-lg bg-[#991b1b] text-white text-[11px] font-bold cursor-pointer"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            )}

            {/* Selected destination card */}
            <div className="p-3 rounded-xl bg-[#132944] border border-[#f5a623]/40 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm text-[#fef3c7]">{isRtl ? selected.nameAr : selected.nameEn}</span>
                <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: selected.color }} />
              </div>
              <div className="flex items-center justify-between text-xs text-[#cbd5e1] font-num">
                <span>{isRtl ? 'المسافة على الطريق' : 'Road distance'}: {pathInfo.reachable ? `${pathInfo.distanceM}m` : '—'}</span>
                <span className="font-bold text-[#facc15]">
                  {pathInfo.reachable ? `${fare} ${t(lang, 'egp')}` : isRtl ? 'غير متاح' : 'Unreachable'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    onSetWaypoint({
                      id: selected.id,
                      labelAr: selected.nameAr,
                      labelEn: selected.nameEn,
                      x: selected.x,
                      z: selected.z,
                    });
                  }}
                  className="min-h-[40px] rounded-xl bg-[#1e3a5f] hover:bg-[#254b7a] text-[#e0f2fe] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>{isRtl ? 'حدد علامة 3D' : 'Set Waypoint'}</span>
                </button>
                <button
                  type="button"
                  disabled={!pathInfo.reachable || !canAfford || taxiRide.status !== 'idle'}
                  onClick={() => onRequestTaxi(selected, fare, pathInfo.distanceM)}
                  className={`min-h-[40px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${
                    pathInfo.reachable && canAfford && taxiRide.status === 'idle'
                      ? 'bg-[#facc15] hover:bg-[#fde047] text-[#0a1628] cursor-pointer'
                      : 'bg-white/10 text-white/35 cursor-not-allowed'
                  }`}
                >
                  <CarTaxiFront className="w-4 h-4" />
                  <span>{isRtl ? 'اطلب تاكسي' : 'Call Taxi'}</span>
                </button>
              </div>
              {waypoint && (
                <button
                  type="button"
                  onClick={() => onSetWaypoint(null)}
                  className="text-[11px] text-[#fca5a5] flex items-center justify-center gap-1 cursor-pointer mt-0.5"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{isRtl ? 'إزالة العلامة من العالم' : 'Clear Waypoint'}</span>
                </button>
              )}
            </div>

            {/* Quick Locations List */}
            <div className="flex flex-col gap-1.5">
              {CITY_LOCATIONS.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedId(loc.id)}
                  className={`px-3 py-2 rounded-xl flex items-center justify-between text-xs font-bold border cursor-pointer ${
                    loc.id === selected.id
                      ? 'bg-[#1c3658] border-[#f5a623] text-[#fef3c7]'
                      : 'bg-[#0f2238] border-white/10 text-[#cbd5e1] hover:border-white/25'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: loc.color }} />
                    {isRtl ? loc.nameAr : loc.nameEn}
                  </span>
                  <span className="font-num text-[10px] text-white/50">
                    {Math.round(Math.hypot(loc.x - playerPos.x, loc.z - playerPos.z))}m
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
