import { useMemo, useState } from 'react';
import {
  X,
  Navigation,
  CarTaxiFront,
  ZoomIn,
  ZoomOut,
  MapPin,
  Trash2,
  Search,
  Home,
  Store,
  Landmark,
  RotateCcw,
  CreditCard,
  Shield,
  Stethoscope,
  Dumbbell,
} from 'lucide-react';
import { ATM_LOCATIONS } from '../data/banking';
import { BUSINESS_CATALOG } from '../data/businesses';
import {
  calculateTaxiFareEgp,
  CITY_DISTRICTS,
  CITY_LOCATIONS,
  CITY_ROADS,
  CityLocationDef,
  findDistrictAt,
  findRoadPath,
  TAXI_RATE_EGP_PER_KM,
  WORLD_HALF,
} from '../data/cityMap';
import { t } from '../data/i18n';
import { PROPERTY_CATALOG } from '../data/properties';
import { GameMode, Language, OwnedVehicle, TaxiRideState, WaypointState } from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

type MapCategory = 'all' | 'banks' | 'atms' | 'police' | 'health' | 'gyms' | 'shops' | 'properties' | 'landmarks';

interface UnifiedPin {
  id: string;
  nameAr: string;
  nameEn: string;
  districtId: string;
  kind: 'landmark' | 'shop' | 'property' | 'atm' | 'bank' | 'police' | 'health' | 'gym';
  x: number;
  z: number;
  roadStop: { x: number; z: number; nodeId: string };
  color: string;
  owned?: boolean;
  subtitleAr?: string;
  subtitleEn?: string;
}

interface CityMapModalProps {
  lang: Language;
  mode: GameMode;
  money: number;
  playerPos: { x: number; z: number };
  ownedVehicles: OwnedVehicle[];
  ownedProperties?: string[];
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
  ownedProperties = [],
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
  const [catFilter, setCatFilter] = useState<MapCategory>('all');
  const [search, setSearch] = useState<string>('');

  const allPins = useMemo<UnifiedPin[]>(() => {
    const landmarks: UnifiedPin[] = CITY_LOCATIONS.map((l) => ({
      id: l.id,
      nameAr: l.nameAr,
      nameEn: l.nameEn,
      districtId: l.districtId,
      kind: 'landmark',
      x: l.x,
      z: l.z,
      roadStop: l.roadStop,
      color: l.color,
    }));
    const shops: UnifiedPin[] = BUSINESS_CATALOG.map((b) => {
      const bk = b.buildingKind ?? 'shop';
      const kind: UnifiedPin['kind'] =
        bk === 'bank'
          ? 'bank'
          : bk === 'police' || bk === 'fire' || bk === 'ambulance'
          ? 'police'
          : bk === 'hospital' || bk === 'clinic' || bk === 'pharmacy'
          ? 'health'
          : bk === 'gym' || bk === 'sports'
          ? 'gym'
          : 'shop';
      const color =
        kind === 'bank'
          ? '#eab308'
          : kind === 'police'
          ? '#3b82f6'
          : kind === 'health'
          ? '#ef4444'
          : kind === 'gym'
          ? '#10b981'
          : '#f59e0b';
      return {
        id: `shop_${b.id}`,
        nameAr: b.nameAr,
        nameEn: b.nameEn,
        districtId: b.districtId,
        kind,
        x: b.x,
        z: b.z,
        roadStop: { x: b.x, z: b.z, nodeId: 'auto' },
        color,
        subtitleAr: b.descAr,
        subtitleEn: b.descEn,
      };
    });
    const atms: UnifiedPin[] = ATM_LOCATIONS.map((a) => ({
      id: `atm_${a.id}`,
      nameAr: a.nameAr,
      nameEn: a.nameEn,
      districtId: a.districtId,
      kind: 'atm',
      x: a.x,
      z: a.z,
      roadStop: { x: a.x, z: a.z, nodeId: 'auto' },
      color: '#22d3ee',
      subtitleAr: a.acceptsDeposit ? 'ATM سحب وإيداع' : 'ATM سحب نقدي',
      subtitleEn: a.acceptsDeposit ? 'ATM Cash In/Out' : 'ATM Withdraw',
    }));
    const props: UnifiedPin[] = PROPERTY_CATALOG.map((p) => {
      const owned = ownedProperties.includes(p.id);
      return {
        id: `prop_${p.id}`,
        nameAr: p.titleAr,
        nameEn: p.titleEn,
        districtId: p.districtId,
        kind: 'property',
        x: p.x,
        z: p.z,
        roadStop: { x: p.x, z: p.z, nodeId: 'auto' },
        color: owned ? '#22c55e' : '#a855f7',
        owned,
        subtitleAr: owned ? 'عقار مملوك' : `${p.priceEgp.toLocaleString()} ج.م`,
        subtitleEn: owned ? 'Owned Property' : `${p.priceEgp.toLocaleString()} EGP`,
      };
    });
    return [...landmarks, ...shops, ...atms, ...props];
  }, [ownedProperties]);

  const filteredPins = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPins.filter((pin) => {
      if (catFilter !== 'all') {
        if (catFilter === 'landmarks' && pin.kind !== 'landmark') return false;
        if (catFilter === 'banks' && pin.kind !== 'bank') return false;
        if (catFilter === 'atms' && pin.kind !== 'atm') return false;
        if (catFilter === 'police' && pin.kind !== 'police') return false;
        if (catFilter === 'health' && pin.kind !== 'health') return false;
        if (catFilter === 'gyms' && pin.kind !== 'gym') return false;
        if (catFilter === 'shops' && pin.kind !== 'shop') return false;
        if (catFilter === 'properties' && pin.kind !== 'property') return false;
      }
      if (!q) return true;
      return (
        pin.nameAr.toLowerCase().includes(q) ||
        pin.nameEn.toLowerCase().includes(q) ||
        (pin.subtitleAr ?? '').toLowerCase().includes(q) ||
        (pin.subtitleEn ?? '').toLowerCase().includes(q)
      );
    });
  }, [allPins, catFilter, search]);

  const selected = allPins.find((l) => l.id === selectedId) ?? filteredPins[0] ?? allPins[0];
  const playerDistrict = useMemo(() => findDistrictAt(playerPos.x, playerPos.z), [playerPos.x, playerPos.z]);
  const selectedDistrict = CITY_DISTRICTS.find((d) => d.id === selected.districtId);

  const pathInfo = useMemo(
    () => findRoadPath(playerPos.x, playerPos.z, selected.roadStop.x, selected.roadStop.z),
    [playerPos.x, playerPos.z, selected.roadStop.x, selected.roadStop.z]
  );
  const fare = pathInfo.reachable ? calculateTaxiFareEgp(pathInfo.distanceM) : 0;
  const canAfford = mode === 'sandbox' || money >= fare;

  // World coord (-WORLD_HALF..+WORLD_HALF) -> SVG coord (0..400)
  const scale = 400 / (WORLD_HALF * 2);
  const toSvg = (wx: number, wz: number) => ({
    x: (wx + WORLD_HALF) * scale,
    y: (wz + WORLD_HALF) * scale,
  });

  const pSvg = toSvg(playerPos.x, playerPos.z);
  const selSvg = toSvg(selected.x, selected.z);
  const lakeSvgX = toSvg(206, 0).x;

  const roadLinePts = useMemo(() => {
    if (!pathInfo.reachable || pathInfo.waypoints.length < 2) return '';
    return pathInfo.waypoints
      .map((pt) => {
        const s = toSvg(pt.x, pt.z);
        return `${s.x},${s.y}`;
      })
      .join(' ');
  }, [pathInfo]);

  const handleDispatch = () => {
    const destDef: CityLocationDef = {
      id: selected.id,
      nameAr: selected.nameAr,
      nameEn: selected.nameEn,
      districtId: selected.districtId,
      category: selected.kind === 'property' ? 'home' : selected.kind === 'shop' ? 'market' : 'taxi_stand',
      x: selected.x,
      z: selected.z,
      roadStop: selected.roadStop,
      color: selected.color,
    };
    onRequestTaxi(destDef, fare, pathInfo.distanceM);
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center safe-pad-modal bg-black/75">
      <div className="w-full max-w-5xl h-[min(92dvh,640px)] flex flex-col rounded-2xl bg-[#0b1829] border-2 border-[#f5a623]/55 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#122644] border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <MefakBrandLogo size="sm" />
            {tab === 'taxi' ? (
              <CarTaxiFront className="w-5 h-5 text-[#facc15] shrink-0" />
            ) : (
              <MapPin className="w-5 h-5 text-[#38bdf8] shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-[#fef3c7] truncate">
                {tab === 'taxi'
                  ? isRtl
                    ? 'تاكسي الإسماعيلية والخريطة (5 ج.م / كم)'
                    : 'Ismailia Taxi & Map (5 EGP / km)'
                  : isRtl
                  ? 'خريطة مدينة الإسماعيلية (1,040م × 1,040م)'
                  : 'Ismailia City Map (1,040m × 1,040m)'}
              </h2>
              <div className="text-[10px] text-[#93c5fd] truncate">
                {isRtl ? 'موقعك الحالي: ' : 'Current district: '}
                {isRtl ? playerDistrict.nameAr : playerDistrict.nameEn}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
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

        {/* Body — landscape split */}
        <div className="flex-1 grid grid-cols-5 overflow-hidden">
          {/* Interactive Zoomable & Pannable Ismailia Map */}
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
                {/* City land base */}
                <rect x="0" y="0" width="400" height="400" fill="#182738" />

                {/* District tinted zones */}
                {CITY_DISTRICTS.map((d) => {
                  const p1 = toSvg(d.bounds.minX, d.bounds.minZ);
                  const p2 = toSvg(d.bounds.maxX, d.bounds.maxZ);
                  return (
                    <g key={d.id}>
                      <rect
                        x={p1.x}
                        y={p1.y}
                        width={Math.max(4, p2.x - p1.x)}
                        height={Math.max(4, p2.y - p1.y)}
                        fill={d.color}
                        fillOpacity="0.09"
                        stroke={d.color}
                        strokeOpacity="0.32"
                        strokeWidth="1"
                        strokeDasharray="4 3"
                      />
                      <text
                        x={(p1.x + p2.x) / 2}
                        y={p1.y + 12}
                        textAnchor="middle"
                        fontSize={8 / Math.max(0.9, Math.sqrt(zoom))}
                        fontWeight="bold"
                        fill={d.color}
                        fillOpacity="0.78"
                        className="pointer-events-none"
                      >
                        {isRtl ? d.nameAr.split('—')[0].trim() : d.nameEn.split('—')[0].trim()}
                      </text>
                    </g>
                  );
                })}

                {/* Lake Timsah Water Strip on East edge */}
                <rect x={lakeSvgX} y={0} width={400 - lakeSvgX} height={400} fill="#0c4a6e" />
                <rect x={lakeSvgX + 8} y={0} width={400 - lakeSvgX - 8} height={400} fill="#0284c7" fillOpacity="0.38" />
                <line x1={lakeSvgX} y1={0} x2={lakeSvgX} y2={400} stroke="#38bdf8" strokeWidth="1.5" />
                <text
                  x={(lakeSvgX + 400) / 2}
                  y={195}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="bold"
                  fill="#bae6fd"
                  transform={`rotate(-90 ${(lakeSvgX + 400) / 2} 195)`}
                  className="pointer-events-none"
                >
                  {isRtl ? 'بحيرة التمساح' : 'LAKE TIMSAH'}
                </text>

                {/* Full Connected Arterial Road Network from CITY_ROADS */}
                {CITY_ROADS.map((r) => {
                  const a = toSvg(r.x1, r.z1);
                  const b = toSvg(r.x2, r.z2);
                  const strokeW = Math.max(3, r.width * scale * 1.15);
                  return (
                    <g key={r.id}>
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke="#334155"
                        strokeWidth={strokeW}
                        strokeLinecap="round"
                      />
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke="#cbd5e1"
                        strokeOpacity="0.28"
                        strokeWidth="0.6"
                        strokeDasharray="3 3"
                      />
                    </g>
                  );
                })}

                {/* Active Taxi / Road-route preview polyline (weighted Dijkstra) */}
                {roadLinePts && (
                  <polyline
                    points={roadLinePts}
                    fill="none"
                    stroke="#facc15"
                    strokeWidth={3.2 / Math.max(0.85, Math.sqrt(zoom))}
                    strokeDasharray="5 3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Map pins (filtered) */}
                {filteredPins.map((pin) => {
                  const pt = toSvg(pin.x, pin.z);
                  const isSel = pin.id === selected.id;
                  const baseR = pin.kind === 'landmark' ? 5.2 : pin.kind === 'property' ? 4.4 : 3.6;
                  const r = isSel ? baseR + 2.8 : baseR;
                  const showLabel = isSel || (zoom >= 1.55 && pin.kind === 'landmark');
                  return (
                    <g
                      key={pin.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(pin.id);
                      }}
                      className="cursor-pointer"
                    >
                      {pin.kind === 'property' || pin.kind === 'atm' ? (
                        <rect
                          x={pt.x - r}
                          y={pt.y - r}
                          width={r * 2}
                          height={r * 2}
                          rx={pin.kind === 'atm' ? '0.8' : '1.5'}
                          fill={pin.color}
                          stroke={isSel ? '#ffffff' : '#0a1628'}
                          strokeWidth={isSel ? 2 : 1}
                          transform={pin.kind === 'atm' ? `rotate(45 ${pt.x} ${pt.y})` : undefined}
                        />
                      ) : (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={r}
                          fill={pin.color}
                          stroke={isSel ? '#ffffff' : '#0a1628'}
                          strokeWidth={isSel ? 2 : 1}
                        />
                      )}
                      {showLabel && (
                        <text
                          x={pt.x}
                          y={pt.y - r - 4}
                          textAnchor="middle"
                          fontSize={8.5 / Math.max(0.9, Math.sqrt(zoom))}
                          fontWeight="bold"
                          fill="#fef3c7"
                          stroke="#0a1628"
                          strokeWidth="2"
                          paintOrder="stroke"
                          className="pointer-events-none"
                        >
                          {isRtl ? pin.nameAr : pin.nameEn}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Owned spawned vehicles */}
                {ownedVehicles
                  .filter((v) => !v.inGarage)
                  .map((v) => {
                    const pt = toSvg(v.parkedPos.x, v.parkedPos.z);
                    return (
                      <rect
                        key={v.id}
                        x={pt.x - 3.5}
                        y={pt.y - 3.5}
                        width="7"
                        height="7"
                        rx="1.5"
                        fill="#22d3ee"
                        stroke="#ffffff"
                        strokeWidth="1.2"
                      />
                    );
                  })}

                {/* Active 3D Waypoint marker */}
                {waypoint && (
                  <circle
                    cx={toSvg(waypoint.x, waypoint.z).x}
                    cy={toSvg(waypoint.x, waypoint.z).y}
                    r="10"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="2"
                    strokeDasharray="2.5 2.5"
                  />
                )}

                {/* Selected highlight ring */}
                <circle cx={selSvg.x} cy={selSvg.y} r="10.5" fill="none" stroke="#ffffff" strokeWidth="1.4" opacity="0.8" />

                {/* Player live dot */}
                <circle cx={pSvg.x} cy={pSvg.y} r="5.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="2" />
              </g>
            </svg>

            {/* Legend strip */}
            <div className="absolute top-2.5 start-2.5 flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0b1829]/88 border border-white/15 text-[10px] text-[#e2e8f0]">
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#38bdf8]" />{isRtl ? 'أنت' : 'You'}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#f59e0b]" />{isRtl ? 'محلات' : 'Shops'}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-[#a855f7]" />{isRtl ? 'عقارات' : 'Props'}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-[#22c55e]" />{isRtl ? 'ملكك' : 'Owned'}</span>
            </div>

            {/* Zoom & Reset controls */}
            <div className="absolute bottom-3 left-3 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(4.5, Number((z + 0.45).toFixed(2))))}
                className="w-9 h-9 rounded-lg bg-[#0b1829]/92 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.9, Number((z - 0.45).toFixed(2))))}
                className="w-9 h-9 rounded-lg bg-[#0b1829]/92 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1.0);
                  setPan({ x: 0, y: 0 });
                }}
                className="w-9 h-9 rounded-lg bg-[#0b1829]/92 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                aria-label="Reset map"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right Panel: Selected Destination + Fare Formula + Search/Filters */}
          <div className="col-span-2 flex flex-col p-3 gap-2.5 overflow-hidden">
            {/* Active Taxi Banner */}
            {taxiRide.status !== 'idle' && (
              <div className="p-2.5 rounded-xl bg-[#422006]/85 border border-[#facc15]/70 flex items-center justify-between gap-2 text-xs shrink-0">
                <div>
                  <div className="font-bold text-[#fde047]">
                    {taxiRide.status === 'approaching'
                      ? isRtl ? 'التاكسي في طريقه إليك...' : 'Taxi driving to you...'
                      : taxiRide.status === 'waiting'
                      ? isRtl ? 'التاكسي وصل! اركب بالخارج' : 'Taxi arrived! Board outside'
                      : isRtl ? 'في الطريق للمشوار...' : 'En route to destination...'}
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

            {/* Selected Destination & Exact 5 EGP/km Fare Breakdown Card */}
            <div className="p-3 rounded-xl bg-[#132944] border border-[#f5a623]/45 flex flex-col gap-2 shrink-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-extrabold text-sm text-[#fef3c7] truncate">
                    {isRtl ? selected.nameAr : selected.nameEn}
                  </div>
                  <div className="text-[10px] text-[#93c5fd] truncate">
                    {selectedDistrict ? (isRtl ? selectedDistrict.nameAr : selectedDistrict.nameEn) : ''}
                    {selected.subtitleAr ? ` · ${isRtl ? selected.subtitleAr : selected.subtitleEn}` : ''}
                  </div>
                </div>
                <span className="w-3.5 h-3.5 rounded-full shrink-0 mt-0.5" style={{ backgroundColor: selected.color }} />
              </div>

              <div className="p-2 rounded-lg bg-[#0b1829] border border-white/10 text-[11px] font-num flex flex-col gap-1">
                <div className="flex items-center justify-between text-[#cbd5e1]">
                  <span>{isRtl ? 'مسافة الطريق الفعلية:' : 'Road route distance:'}</span>
                  <span className="font-bold text-white">
                    {pathInfo.reachable ? `${pathInfo.distanceKm.toFixed(2)} ${isRtl ? 'كم' : 'km'}` : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#fde047] font-bold border-t border-white/10 pt-1">
                  <span>
                    {pathInfo.reachable
                      ? `${pathInfo.distanceKm.toFixed(2)} × ${TAXI_RATE_EGP_PER_KM} ${t(lang, 'egp')}`
                      : isRtl ? 'خارج الشبكة' : 'Unreachable'}
                  </span>
                  <span className="text-sm">{pathInfo.reachable ? `${fare} ${t(lang, 'egp')}` : '—'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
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
                  className="min-h-[36px] rounded-xl bg-[#1e3a5f] hover:bg-[#254b7a] text-[#e0f2fe] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>{isRtl ? 'علامة GPS' : 'Waypoint'}</span>
                </button>
                <button
                  type="button"
                  disabled={!pathInfo.reachable || !canAfford || taxiRide.status !== 'idle'}
                  onClick={handleDispatch}
                  className={`min-h-[36px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 ${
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
                  className="text-[10px] text-[#fca5a5] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{isRtl ? 'إزالة العلامة' : 'Clear Waypoint'}</span>
                </button>
              )}
            </div>

            {/* Search & Category Filter */}
            <div className="flex flex-col gap-1.5 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isRtl ? 'ابحث عن مكان أو محل أو عقار...' : 'Search landmark, shop, property...'}
                  className="w-full ps-8 pe-3 py-1.5 rounded-lg bg-[#0d1f35] border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#38bdf8]"
                />
              </div>
              <div className="flex gap-1 overflow-x-auto no-scrollbar text-[10px] font-bold pb-0.5">
                {(
                  [
                    { id: 'all', labelAr: 'الكل', labelEn: 'All', Icon: MapPin },
                    { id: 'banks', labelAr: 'بنوك', labelEn: 'Banks', Icon: Landmark },
                    { id: 'atms', labelAr: 'ATM', labelEn: 'ATMs', Icon: CreditCard },
                    { id: 'police', labelAr: 'طوارئ', labelEn: 'Police', Icon: Shield },
                    { id: 'health', labelAr: 'صحة', labelEn: 'Health', Icon: Stethoscope },
                    { id: 'gyms', labelAr: 'جيم', labelEn: 'Gyms', Icon: Dumbbell },
                    { id: 'shops', labelAr: 'محلات', labelEn: 'Shops', Icon: Store },
                    { id: 'properties', labelAr: 'عقارات', labelEn: 'Props', Icon: Home },
                    { id: 'landmarks', labelAr: 'معالم', labelEn: 'City', Icon: Landmark },
                  ] as const
                ).map(({ id, labelAr, labelEn, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCatFilter(id)}
                    className={`px-2 py-1 rounded-lg flex items-center justify-center gap-1 cursor-pointer border whitespace-nowrap shrink-0 ${
                      catFilter === id
                        ? 'bg-[#38bdf8] text-[#0a1628] border-[#38bdf8]'
                        : 'bg-[#0f2238] text-[#cbd5e1] border-white/10'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{isRtl ? labelAr : labelEn}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Filtered Locations Scroll List */}
            <div className="flex-1 overflow-y-auto mefak-scroll flex flex-col gap-1 pe-0.5">
              {filteredPins.map((pin) => {
                const km = (Math.hypot(pin.x - playerPos.x, pin.z - playerPos.z) * 0.01).toFixed(2);
                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => setSelectedId(pin.id)}
                    className={`px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[11px] font-bold border cursor-pointer shrink-0 ${
                      pin.id === selected.id
                        ? 'bg-[#1c3658] border-[#f5a623] text-[#fef3c7]'
                        : 'bg-[#0f2238] border-white/10 text-[#cbd5e1] hover:border-white/25'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-2 h-2 shrink-0 ${pin.kind === 'property' ? 'rounded-sm' : 'rounded-full'}`}
                        style={{ backgroundColor: pin.color }}
                      />
                      <span className="truncate">{isRtl ? pin.nameAr : pin.nameEn}</span>
                    </span>
                    <span className="font-num text-[10px] text-white/55 shrink-0 ms-1">{km} km</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
