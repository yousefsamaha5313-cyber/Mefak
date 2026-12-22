export interface CityDistrictDef {
  id: string;
  nameAr: string;
  nameEn: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  color: string;
  kind: 'historic' | 'commercial' | 'residential' | 'industrial' | 'waterfront' | 'civic' | 'market';
}

export interface CityLocationDef {
  id: string;
  nameAr: string;
  nameEn: string;
  districtId: string;
  category:
    | 'home'
    | 'workshop'
    | 'garage'
    | 'cafe'
    | 'grocery'
    | 'restaurant'
    | 'clothing'
    | 'barber'
    | 'dealership'
    | 'parking'
    | 'taxi_stand'
    | 'bus_stop'
    | 'hospital'
    | 'school'
    | 'bank'
    | 'park'
    | 'waterfront'
    | 'market'
    | 'industrial'
    | 'cinema';
  x: number;
  z: number;
  roadStop: { x: number; z: number; nodeId: string };
  color: string;
}

export interface RoadNode {
  id: string;
  x: number;
  z: number;
  neighbors: string[];
}

export interface RoadSegmentDef {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  nameAr: string;
  nameEn: string;
}

// Expanded Ismailia-inspired open city: 640m x 640m playable grid (~60x larger than original!)
// Real road scale: 100 world units = 1.0 city kilometer (exact 5 EGP / km taxi fare!).
export const WORLD_HALF = 320;
export const WORLD_TO_CITY_KM = 0.01;
export const TAXI_RATE_EGP_PER_KM = 5;

export const CITY_DISTRICTS: CityDistrictDef[] = [
  {
    id: 'mahatta',
    nameAr: 'حي المحطة (وسط البلد)',
    nameEn: 'El-Mahatta Historic Core',
    bounds: { minX: -55, maxX: 55, minZ: -55, maxZ: 55 },
    color: '#f5a623',
    kind: 'historic',
  },
  {
    id: 'district1',
    nameAr: 'حي أول — التجاري',
    nameEn: 'District 1 — Commercial',
    bounds: { minX: -220, maxX: -55, minZ: -250, maxZ: -55 },
    color: '#38bdf8',
    kind: 'commercial',
  },
  {
    id: 'sheikh_zayed',
    nameAr: 'حي الشيخ زايد — الفيلات',
    nameEn: 'Sheikh Zayed Residential',
    bounds: { minX: 55, maxX: 250, minZ: -250, maxZ: -55 },
    color: '#a855f7',
    kind: 'residential',
  },
  {
    id: 'salam',
    nameAr: 'حي السلام والورش الصناعية',
    nameEn: 'El-Salam Industrial & Workshops',
    bounds: { minX: -300, maxX: -55, minZ: -55, maxZ: 120 },
    color: '#f97316',
    kind: 'industrial',
  },
  {
    id: 'timsah',
    nameAr: 'كورنيش بحيرة التمساح',
    nameEn: 'Lake Timsah Waterfront',
    bounds: { minX: 55, maxX: 300, minZ: -55, maxZ: 160 },
    color: '#06b6d4',
    kind: 'waterfront',
  },
  {
    id: 'university',
    nameAr: 'حي الجامعة والمستشفى',
    nameEn: 'University & Hospital District',
    bounds: { minX: -290, maxX: -55, minZ: 120, maxZ: 295 },
    color: '#22c55e',
    kind: 'civic',
  },
  {
    id: 'grand_market',
    nameAr: 'السوق الكبير والموقف',
    nameEn: 'Grand Market & Regional Hub',
    bounds: { minX: -55, maxX: 260, minZ: 120, maxZ: 295 },
    color: '#eab308',
    kind: 'market',
  },
];

// Core starter + major Ismailia-scale city landmarks
export const CITY_LOCATIONS: CityLocationDef[] = [
  // El-Mahatta starter neighborhood (EXACT original coordinates preserved!)
  { id: 'home', nameAr: 'بيتي', nameEn: 'My Home', districtId: 'mahatta', category: 'home', x: -10.5, z: -4.0, roadStop: { x: -2.2, z: -4.0, nodeId: 'n_mid_home' }, color: '#38bdf8' },
  { id: 'workshop', nameAr: 'ورشة مِفَك', nameEn: 'MEFAK Workshop', districtId: 'mahatta', category: 'workshop', x: 10.6, z: -5.0, roadStop: { x: 2.2, z: -5.0, nodeId: 'n_mid_ws' }, color: '#f5a623' },
  { id: 'garage', nameAr: 'جراج وكراج العربيات', nameEn: 'Repair Garage', districtId: 'mahatta', category: 'garage', x: 10.5, z: -12.8, roadStop: { x: 2.2, z: -12.8, nodeId: 'n_mid_garage' }, color: '#f97316' },
  { id: 'ahwa', nameAr: 'قهوة المعلم', nameEn: "El-Moallem's Ahwa", districtId: 'mahatta', category: 'cafe', x: 9.8, z: 5.5, roadStop: { x: 2.2, z: 5.5, nodeId: 'n_mid_ahwa' }, color: '#a16207' },
  { id: 'grocery', nameAr: 'بقالة الأمل', nameEn: 'Al-Amal Grocery', districtId: 'mahatta', category: 'grocery', x: -8.6, z: 5.5, roadStop: { x: -2.2, z: 5.5, nodeId: 'n_mid_groc' }, color: '#22c55e' },
  { id: 'restaurant', nameAr: 'مطعم أبو علي', nameEn: 'Abu Ali Restaurant', districtId: 'mahatta', category: 'restaurant', x: -9.5, z: -13.0, roadStop: { x: -2.2, z: -13.0, nodeId: 'n_mid_rest' }, color: '#ef4444' },
  { id: 'clothing', nameAr: 'محل هدوم الحارة', nameEn: 'Harah Clothing Store', districtId: 'mahatta', category: 'clothing', x: -9.5, z: 12.8, roadStop: { x: -2.2, z: 12.8, nodeId: 'n_mid_cloth' }, color: '#a855f7' },
  { id: 'barber', nameAr: 'حلاق المعلم', nameEn: "El-Moallem's Barber", districtId: 'mahatta', category: 'barber', x: 9.8, z: 12.8, roadStop: { x: 2.2, z: 12.8, nodeId: 'n_mid_barber' }, color: '#ec4899' },
  { id: 'dealership', nameAr: 'معرض عربيات النيل', nameEn: 'Nile Motors Dealership', districtId: 'mahatta', category: 'dealership', x: -14.5, z: 32.0, roadStop: { x: -14.5, z: 22.0, nodeId: 'n_sw_dealer' }, color: '#06b6d4' },
  { id: 'parking', nameAr: 'باركينج وموقف تاكسي', nameEn: 'Parking & Taxi Stand', districtId: 'mahatta', category: 'parking', x: 13.5, z: 31.5, roadStop: { x: 13.5, z: 22.0, nodeId: 'n_se_park' }, color: '#eab308' },
  { id: 'taxi_north', nameAr: 'موقف تقاطع الشمال', nameEn: 'North Intersection Stop', districtId: 'mahatta', category: 'taxi_stand', x: 0.0, z: -22.0, roadStop: { x: 0.0, z: -22.0, nodeId: 'n_int_north' }, color: '#facc15' },
  { id: 'taxi_south', nameAr: 'موقف تقاطع الجنوب', nameEn: 'South Intersection Stop', districtId: 'mahatta', category: 'taxi_stand', x: 0.0, z: 22.0, roadStop: { x: 0.0, z: 22.0, nodeId: 'n_int_south' }, color: '#facc15' },

  // District 1 — Commercial (NW)
  { id: 'd1_plaza', nameAr: 'ميدان حي أول التجاري', nameEn: 'District 1 Plaza', districtId: 'district1', category: 'market', x: -120, z: -120, roadStop: { x: -120, z: -120, nodeId: 'n_nw_hub' }, color: '#38bdf8' },
  { id: 'd1_bank', nameAr: 'البنك المصري الرئيسي', nameEn: 'Central Egyptian Bank', districtId: 'district1', category: 'bank', x: -165, z: -128, roadStop: { x: -165, z: -120, nodeId: 'n_nw_west' }, color: '#0ea5e9' },
  { id: 'd1_mall', nameAr: 'مول القناة للإلكترونيات', nameEn: 'Canal Electronics Mall', districtId: 'district1', category: 'cinema', x: -120, z: -200, roadStop: { x: -120, z: -210, nodeId: 'n_nw_far' }, color: '#818cf8' },

  // Sheikh Zayed — Modern Residential & Villas (NE)
  { id: 'sz_square', nameAr: 'ميدان الشيخ زايد', nameEn: 'Sheikh Zayed Square', districtId: 'sheikh_zayed', category: 'park', x: 120, z: -120, roadStop: { x: 120, z: -120, nodeId: 'n_ne_hub' }, color: '#a855f7' },
  { id: 'sz_villas', nameAr: 'منطقة الفيلات الحديثة', nameEn: 'Modern Villas Zone', districtId: 'sheikh_zayed', category: 'home', x: 195, z: -205, roadStop: { x: 210, z: -210, nodeId: 'n_ne_far' }, color: '#c084fc' },
  { id: 'sz_school', nameAr: 'مدرسة الإسماعيلية الدولية', nameEn: 'Ismailia International School', districtId: 'sheikh_zayed', category: 'school', x: 125, z: -175, roadStop: { x: 120, z: -165, nodeId: 'n_ne_mid' }, color: '#34d399' },

  // El-Salam — Industrial & Workshops (W)
  { id: 'sl_workshops', nameAr: 'المنطقة الصناعية — الورش', nameEn: 'Industrial Workshop Zone', districtId: 'salam', category: 'industrial', x: -165, z: 22, roadStop: { x: -165, z: 22, nodeId: 'n_w_ind' }, color: '#f97316' },
  { id: 'sl_warehouses', nameAr: 'مخازن قطع الغيار', nameEn: 'Spare Parts Warehouses', districtId: 'salam', category: 'industrial', x: -245, z: 22, roadStop: { x: -250, z: 22, nodeId: 'n_w_far' }, color: '#fb923c' },
  { id: 'sl_bus', nameAr: 'محطة أتوبيس حي السلام', nameEn: 'El-Salam Bus Station', districtId: 'salam', category: 'bus_stop', x: -120, z: 65, roadStop: { x: -120, z: 65, nodeId: 'n_w_bus' }, color: '#fbbf24' },

  // Lake Timsah Waterfront (E)
  { id: 'tm_corniche', nameAr: 'كورنيش بحيرة التمساح', nameEn: 'Lake Timsah Corniche', districtId: 'timsah', category: 'waterfront', x: 185, z: 22, roadStop: { x: 165, z: 22, nodeId: 'n_e_lake' }, color: '#06b6d4' },
  { id: 'tm_park', nameAr: 'حديقة الملاحة العامة', nameEn: 'Navigation Public Park', districtId: 'timsah', category: 'park', x: 125, z: 45, roadStop: { x: 120, z: 22, nodeId: 'n_e_hub' }, color: '#10b981' },
  { id: 'tm_club', nameAr: 'نادي الشاطئ والرياضة', nameEn: 'Waterfront Sports Club', districtId: 'timsah', category: 'waterfront', x: 205, z: 120, roadStop: { x: 185, z: 120, nodeId: 'n_e_south' }, color: '#22d3ee' },

  // University & Hospital (SW)
  { id: 'un_campus', nameAr: 'جامعة قناة السويس', nameEn: 'Suez Canal University', districtId: 'university', category: 'school', x: -165, z: 195, roadStop: { x: -165, z: 190, nodeId: 'n_sw_uni' }, color: '#22c55e' },
  { id: 'un_hospital', nameAr: 'المستشفى العام المركزي', nameEn: 'Central General Hospital', districtId: 'university', category: 'hospital', x: -120, z: 235, roadStop: { x: -120, z: 230, nodeId: 'n_sw_hosp' }, color: '#ef4444' },
  { id: 'un_cinema', nameAr: 'سينما ومول الجامعة', nameEn: 'University Cinema & Mall', districtId: 'university', category: 'cinema', x: -245, z: 190, roadStop: { x: -245, z: 190, nodeId: 'n_sw_far' }, color: '#ec4899' },

  // Grand Market & Regional Hub (S / SE)
  { id: 'gm_market', nameAr: 'السوق الكبير الشعبي', nameEn: 'Grand Popular Market', districtId: 'grand_market', category: 'market', x: 0, z: 185, roadStop: { x: 0, z: 190, nodeId: 'n_s_market' }, color: '#f59e0b' },
  { id: 'gm_taxi_hub', nameAr: 'موقف الأقاليم والتاكسي', nameEn: 'Regional Taxi & Bus Hub', districtId: 'grand_market', category: 'taxi_stand', x: 120, z: 190, roadStop: { x: 120, z: 190, nodeId: 'n_se_hub' }, color: '#facc15' },
  { id: 'gm_gov', nameAr: 'ديوان عام المحافظة', nameEn: 'Governorate Building', districtId: 'grand_market', category: 'bank', x: 0, z: 265, roadStop: { x: 0, z: 260, nodeId: 'n_s_far' }, color: '#60a5fa' },
];

// Full connected arterial road segments (shared by 3D world builder AND SVG interactive map!)
export const CITY_ROADS: RoadSegmentDef[] = [
  // Main Central North-South Boulevard (X = 0)
  { id: 'r_main_ns', x1: 0, z1: -280, x2: 0, z2: 280, width: 10, nameAr: 'شارع الجمهورية الرئيسي', nameEn: 'El-Gomhouria Main Blvd' },
  // Original starter cross streets (Z = -22, Z = +22)
  { id: 'r_north_cross', x1: -280, z1: -22, x2: 170, z2: -22, width: 8.4, nameAr: 'شارع الثلاثيني الشمالي', nameEn: 'North 30th St' },
  { id: 'r_south_cross', x1: -280, z1: 22, x2: 190, z2: 22, width: 8.4, nameAr: 'شارع التحرير والكرنيش', nameEn: 'Tahrir & Corniche St' },
  // Outer North Avenue (Z = -120)
  { id: 'r_ring_n1', x1: -250, z1: -120, x2: 230, z2: -120, width: 9.5, nameAr: 'شارع الشيخ زايد', nameEn: 'Sheikh Zayed Ave' },
  // Far North Boulevard (Z = -210)
  { id: 'r_ring_n2', x1: -165, z1: -210, x2: 230, z2: -210, width: 8.5, nameAr: 'محور الفيلات الشمالي', nameEn: 'North Villas Ring' },
  // Mid South Avenue (Z = +120)
  { id: 'r_ring_s1', x1: -250, z1: 120, x2: 200, z2: 120, width: 9.0, nameAr: 'شارع الجامعة', nameEn: 'University Ave' },
  // Grand South Market Road (Z = +190)
  { id: 'r_ring_s2', x1: -260, z1: 190, x2: 190, z2: 190, width: 9.5, nameAr: 'شارع السوق الكبير', nameEn: 'Grand Market Rd' },
  // West Arterial Avenue (X = -120)
  { id: 'r_west_ns', x1: -120, z1: -210, x2: -120, z2: 260, width: 9.0, nameAr: 'محور حي أول والسلام', nameEn: 'District 1 - Salam Blvd' },
  // East Arterial / Corniche Road (X = +120)
  { id: 'r_east_ns', x1: 120, z1: -210, x2: 120, z2: 240, width: 9.0, nameAr: 'طريق الكورنيش الساحلي', nameEn: 'Coastal Corniche Rd' },
  // Far West Industrial Loop (X = -250)
  { id: 'r_far_w', x1: -250, z1: -120, x2: -250, z2: 190, width: 8.0, nameAr: 'طريق الورش الصناعي', nameEn: 'Industrial Loop Rd' },
  // Far East Waterfront Promenade Road (X = +185)
  { id: 'r_far_e', x1: 185, z1: -210, x2: 185, z2: 190, width: 7.5, nameAr: 'ممشى بحيرة التمساح', nameEn: 'Lake Timsah Promenade' },
];

// Connected road graph for true Dijkstra road-route calculation (5 EGP / km!)
export const ROAD_NODES: RoadNode[] = [
  // Central Main Avenue (X = 0)
  { id: 'n_n_far', x: 0, z: -210, neighbors: ['n_n_ring', 'n_nw_far', 'n_ne_mid'] },
  { id: 'n_n_ring', x: 0, z: -120, neighbors: ['n_n_far', 'n_far_north', 'n_nw_hub', 'n_ne_hub'] },
  { id: 'n_far_north', x: 0, z: -38, neighbors: ['n_n_ring', 'n_int_north'] },
  { id: 'n_int_north', x: 0, z: -22, neighbors: ['n_far_north', 'n_north_w', 'n_north_e', 'n_mid_garage'] },
  { id: 'n_mid_garage', x: 0, z: -12.8, neighbors: ['n_int_north', 'n_mid_rest'] },
  { id: 'n_mid_rest', x: 0, z: -13.0, neighbors: ['n_mid_garage', 'n_mid_ws'] },
  { id: 'n_mid_ws', x: 0, z: -5.0, neighbors: ['n_mid_rest', 'n_mid_home'] },
  { id: 'n_mid_home', x: 0, z: -4.0, neighbors: ['n_mid_ws', 'n_center'] },
  { id: 'n_center', x: 0, z: 0.5, neighbors: ['n_mid_home', 'n_mid_ahwa'] },
  { id: 'n_mid_ahwa', x: 0, z: 5.5, neighbors: ['n_center', 'n_mid_groc'] },
  { id: 'n_mid_groc', x: 0, z: 5.5, neighbors: ['n_mid_ahwa', 'n_mid_cloth'] },
  { id: 'n_mid_cloth', x: 0, z: 12.8, neighbors: ['n_mid_groc', 'n_mid_barber'] },
  { id: 'n_mid_barber', x: 0, z: 12.8, neighbors: ['n_mid_cloth', 'n_int_south'] },
  { id: 'n_int_south', x: 0, z: 22, neighbors: ['n_mid_barber', 'n_sw_dealer', 'n_se_park', 'n_far_south'] },
  { id: 'n_far_south', x: 0, z: 38, neighbors: ['n_int_south', 'n_s_mid'] },
  { id: 'n_s_mid', x: 0, z: 120, neighbors: ['n_far_south', 'n_w_s1', 'n_e_south_hub', 'n_s_market'] },
  { id: 'n_s_market', x: 0, z: 190, neighbors: ['n_s_mid', 'n_sw_uni', 'n_se_hub', 'n_s_far'] },
  { id: 'n_s_far', x: 0, z: 260, neighbors: ['n_s_market'] },

  // Starter Cross Streets (Z = -22, +22)
  { id: 'n_north_w', x: -60, z: -22, neighbors: ['n_int_north', 'n_w_nw'] },
  { id: 'n_north_e', x: 60, z: -22, neighbors: ['n_int_north', 'n_e_nw'] },
  { id: 'n_sw_dealer', x: -14.5, z: 22, neighbors: ['n_int_south', 'n_w_ind_j'] },
  { id: 'n_se_park', x: 13.5, z: 22, neighbors: ['n_int_south', 'n_e_hub'] },

  // West Arterial (X = -120) & Industrial (X = -250)
  { id: 'n_nw_far', x: -120, z: -210, neighbors: ['n_n_far', 'n_nw_hub'] },
  { id: 'n_nw_hub', x: -120, z: -120, neighbors: ['n_nw_far', 'n_n_ring', 'n_nw_west', 'n_w_nw'] },
  { id: 'n_nw_west', x: -165, z: -120, neighbors: ['n_nw_hub', 'n_fw_n'] },
  { id: 'n_fw_n', x: -250, z: -120, neighbors: ['n_nw_west', 'n_w_far_n'] },
  { id: 'n_w_nw', x: -120, z: -22, neighbors: ['n_nw_hub', 'n_north_w', 'n_w_far_n', 'n_w_ind_j'] },
  { id: 'n_w_far_n', x: -250, z: -22, neighbors: ['n_fw_n', 'n_w_nw', 'n_w_far'] },
  { id: 'n_w_ind_j', x: -120, z: 22, neighbors: ['n_w_nw', 'n_sw_dealer', 'n_w_ind', 'n_w_bus'] },
  { id: 'n_w_ind', x: -165, z: 22, neighbors: ['n_w_ind_j', 'n_w_far'] },
  { id: 'n_w_far', x: -250, z: 22, neighbors: ['n_w_far_n', 'n_w_ind', 'n_fw_s'] },
  { id: 'n_w_bus', x: -120, z: 65, neighbors: ['n_w_ind_j', 'n_w_s1'] },
  { id: 'n_w_s1', x: -120, z: 120, neighbors: ['n_w_bus', 'n_s_mid', 'n_fw_s', 'n_sw_uni'] },
  { id: 'n_fw_s', x: -250, z: 120, neighbors: ['n_w_far', 'n_w_s1', 'n_sw_far'] },
  { id: 'n_sw_uni', x: -165, z: 190, neighbors: ['n_w_s1', 'n_s_market', 'n_sw_hosp', 'n_sw_far'] },
  { id: 'n_sw_hosp', x: -120, z: 230, neighbors: ['n_sw_uni', 'n_w_s1'] },
  { id: 'n_sw_far', x: -245, z: 190, neighbors: ['n_fw_s', 'n_sw_uni'] },

  // East Arterial (X = +120) & Waterfront (X = +185)
  { id: 'n_ne_mid', x: 120, z: -165, neighbors: ['n_n_far', 'n_ne_hub', 'n_ne_far'] },
  { id: 'n_ne_far', x: 210, z: -210, neighbors: ['n_ne_mid', 'n_fe_n'] },
  { id: 'n_ne_hub', x: 120, z: -120, neighbors: ['n_n_ring', 'n_ne_mid', 'n_fe_n', 'n_e_nw'] },
  { id: 'n_fe_n', x: 185, z: -120, neighbors: ['n_ne_far', 'n_ne_hub', 'n_e_lake'] },
  { id: 'n_e_nw', x: 120, z: -22, neighbors: ['n_north_e', 'n_ne_hub', 'n_e_hub'] },
  { id: 'n_e_hub', x: 120, z: 22, neighbors: ['n_se_park', 'n_e_nw', 'n_e_lake', 'n_e_south_hub'] },
  { id: 'n_e_lake', x: 165, z: 22, neighbors: ['n_e_hub', 'n_fe_n', 'n_e_south'] },
  { id: 'n_e_south_hub', x: 120, z: 120, neighbors: ['n_e_hub', 'n_s_mid', 'n_e_south', 'n_se_hub'] },
  { id: 'n_e_south', x: 185, z: 120, neighbors: ['n_e_lake', 'n_e_south_hub', 'n_se_far'] },
  { id: 'n_se_hub', x: 120, z: 190, neighbors: ['n_s_market', 'n_e_south_hub', 'n_se_far'] },
  { id: 'n_se_far', x: 185, z: 190, neighbors: ['n_e_south', 'n_se_hub'] },
];

const NODE_BY_ID: Record<string, RoadNode> = Object.fromEntries(ROAD_NODES.map((n) => [n.id, n]));

export function findDistrictAt(x: number, z: number): CityDistrictDef {
  for (const d of CITY_DISTRICTS) {
    if (x >= d.bounds.minX && x <= d.bounds.maxX && z >= d.bounds.minZ && z <= d.bounds.maxZ) {
      return d;
    }
  }
  return CITY_DISTRICTS[0];
}

export function findNearestRoadNode(x: number, z: number): RoadNode {
  let best = ROAD_NODES[0];
  let bestD = Infinity;
  for (const n of ROAD_NODES) {
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

/**
 * True weighted Dijkstra shortest path along the connected Ismailia road graph!
 * Always calculates real road-segment distance (never straight-line shortcut).
 */
export function findRoadPath(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number
): { waypoints: { x: number; z: number }[]; distanceM: number; distanceKm: number; reachable: boolean } {
  if (Math.abs(toX) > WORLD_HALF - 4 || Math.abs(toZ) > WORLD_HALF - 4) {
    return { waypoints: [], distanceM: 0, distanceKm: 0, reachable: false };
  }
  const start = findNearestRoadNode(fromX, fromZ);
  const goal = findNearestRoadNode(toX, toZ);

  const dist: Record<string, number> = {};
  const parent: Record<string, string | null> = {};
  const unvisited = new Set<string>(ROAD_NODES.map((n) => n.id));
  for (const n of ROAD_NODES) {
    dist[n.id] = Infinity;
    parent[n.id] = null;
  }
  dist[start.id] = 0;

  while (unvisited.size > 0) {
    let currId: string | null = null;
    let bestD = Infinity;
    unvisited.forEach((id) => {
      if (dist[id] < bestD) {
        bestD = dist[id];
        currId = id;
      }
    });
    if (!currId || bestD === Infinity) break;
    unvisited.delete(currId);
    if (currId === goal.id) break;

    const curr = NODE_BY_ID[currId];
    if (!curr) continue;
    for (const nbId of curr.neighbors) {
      if (!unvisited.has(nbId)) continue;
      const nb = NODE_BY_ID[nbId];
      if (!nb) continue;
      const edgeW = Math.hypot(nb.x - curr.x, nb.z - curr.z);
      const alt = dist[currId] + edgeW;
      if (alt < dist[nbId]) {
        dist[nbId] = alt;
        parent[nbId] = currId;
      }
    }
  }

  if (dist[goal.id] === Infinity) {
    return { waypoints: [], distanceM: 0, distanceKm: 0, reachable: false };
  }

  const ids: string[] = [];
  let trace: string | null = goal.id;
  while (trace) {
    ids.unshift(trace);
    trace = parent[trace] ?? null;
  }

  const waypoints = ids
    .map((id) => ({ x: NODE_BY_ID[id].x, z: NODE_BY_ID[id].z }))
    .filter((pt, idx, arr) => idx === 0 || Math.hypot(pt.x - arr[idx - 1].x, pt.z - arr[idx - 1].z) > 0.25);

  let roadUnits = 0;
  for (let i = 1; i < waypoints.length; i++) {
    roadUnits += Math.hypot(waypoints[i].x - waypoints[i - 1].x, waypoints[i].z - waypoints[i - 1].z);
  }
  // Convert road-graph units to Ismailia city kilometers (100 world units = 1.0 km)
  const distanceKm = Math.max(0.2, Math.round(roadUnits * WORLD_TO_CITY_KM * 100) / 100);
  const distanceM = Math.round(distanceKm * 1000);
  return { waypoints, distanceM, distanceKm, reachable: true };
}

/**
 * FIXED OFFICIAL TAXI PRICING RULE: 5 EGP per kilometer along actual calculated road route!
 * Example: 4.0 km -> 20 EGP.
 */
export function calculateTaxiFareEgp(distanceM: number): number {
  const km = Math.max(0.2, distanceM / 1000);
  return Math.max(1, Math.round(km * TAXI_RATE_EGP_PER_KM));
}

// Parking bays for retrieving/storing owned vehicles in the Parking Lot & Garage
export const PARKING_SPOTS: { x: number; z: number; yaw: number }[] = [
  { x: 10.0, z: 30.2, yaw: 0 },
  { x: 14.0, z: 30.2, yaw: 0 },
  { x: 18.0, z: 30.2, yaw: 0 },
  { x: 10.0, z: 35.0, yaw: Math.PI },
  { x: 14.0, z: 35.0, yaw: Math.PI },
  { x: 10.2, z: -12.8, yaw: -Math.PI / 2 }, // Garage repair bay
];
