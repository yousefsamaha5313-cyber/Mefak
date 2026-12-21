export interface CityLocationDef {
  id: string;
  nameAr: string;
  nameEn: string;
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
    | 'taxi_stand';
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

export const WORLD_HALF = 41;

export const CITY_LOCATIONS: CityLocationDef[] = [
  {
    id: 'home',
    nameAr: 'بيتي',
    nameEn: 'My Home',
    category: 'home',
    x: -10.5,
    z: -4.0,
    roadStop: { x: -2.2, z: -4.0, nodeId: 'n_mid_home' },
    color: '#38bdf8',
  },
  {
    id: 'workshop',
    nameAr: 'ورشة مِفَك',
    nameEn: 'MEFAK Workshop',
    category: 'workshop',
    x: 10.6,
    z: -5.0,
    roadStop: { x: 2.2, z: -5.0, nodeId: 'n_mid_ws' },
    color: '#f5a623',
  },
  {
    id: 'garage',
    nameAr: 'جراج وكراج العربيات',
    nameEn: 'Repair Garage',
    category: 'garage',
    x: 10.5,
    z: -12.8,
    roadStop: { x: 2.2, z: -12.8, nodeId: 'n_mid_garage' },
    color: '#f97316',
  },
  {
    id: 'ahwa',
    nameAr: 'قهوة المعلم',
    nameEn: "El-Moallem's Ahwa",
    category: 'cafe',
    x: 9.8,
    z: 5.5,
    roadStop: { x: 2.2, z: 5.5, nodeId: 'n_mid_ahwa' },
    color: '#a16207',
  },
  {
    id: 'grocery',
    nameAr: 'بقالة الأمل',
    nameEn: 'Al-Amal Grocery',
    category: 'grocery',
    x: -8.6,
    z: 5.5,
    roadStop: { x: -2.2, z: 5.5, nodeId: 'n_mid_groc' },
    color: '#22c55e',
  },
  {
    id: 'restaurant',
    nameAr: 'مطعم أبو علي',
    nameEn: 'Abu Ali Restaurant',
    category: 'restaurant',
    x: -9.5,
    z: -13.0,
    roadStop: { x: -2.2, z: -13.0, nodeId: 'n_mid_rest' },
    color: '#ef4444',
  },
  {
    id: 'clothing',
    nameAr: 'محل هدوم الحارة',
    nameEn: 'Harah Clothing Store',
    category: 'clothing',
    x: -9.5,
    z: 12.8,
    roadStop: { x: -2.2, z: 12.8, nodeId: 'n_mid_cloth' },
    color: '#a855f7',
  },
  {
    id: 'barber',
    nameAr: 'حلاق المعلم',
    nameEn: "El-Moallem's Barber",
    category: 'barber',
    x: 9.8,
    z: 12.8,
    roadStop: { x: 2.2, z: 12.8, nodeId: 'n_mid_barber' },
    color: '#ec4899',
  },
  {
    id: 'dealership',
    nameAr: 'معرض عربيات النيل',
    nameEn: 'Nile Motors Dealership',
    category: 'dealership',
    x: -14.5,
    z: 32.0,
    roadStop: { x: -14.5, z: 24.0, nodeId: 'n_sw_dealer' },
    color: '#06b6d4',
  },
  {
    id: 'parking',
    nameAr: 'باركينج وموقف تاكسي',
    nameEn: 'Parking & Taxi Stand',
    category: 'parking',
    x: 13.5,
    z: 31.5,
    roadStop: { x: 13.5, z: 24.0, nodeId: 'n_se_park' },
    color: '#eab308',
  },
  {
    id: 'taxi_north',
    nameAr: 'موقف تقاطع الشمال',
    nameEn: 'North Intersection Stop',
    category: 'taxi_stand',
    x: 0.0,
    z: -22.0,
    roadStop: { x: 0.0, z: -22.0, nodeId: 'n_int_north' },
    color: '#facc15',
  },
  {
    id: 'taxi_south',
    nameAr: 'موقف تقاطع الجنوب',
    nameEn: 'South Intersection Stop',
    category: 'taxi_stand',
    x: 0.0,
    z: 22.0,
    roadStop: { x: 0.0, z: 22.0, nodeId: 'n_int_south' },
    color: '#facc15',
  },
];

// Connected road network graph for realistic road-following taxi pathfinding
export const ROAD_NODES: RoadNode[] = [
  // Main Avenue (North -> South along X = 0)
  { id: 'n_far_north', x: 0, z: -38, neighbors: ['n_int_north'] },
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
  { id: 'n_far_south', x: 0, z: 38, neighbors: ['n_int_south'] },
  // North Cross Street (Z = -22)
  { id: 'n_north_w', x: -16, z: -22, neighbors: ['n_int_north', 'n_north_fw'] },
  { id: 'n_north_fw', x: -34, z: -22, neighbors: ['n_north_w'] },
  { id: 'n_north_e', x: 16, z: -22, neighbors: ['n_int_north', 'n_north_fe'] },
  { id: 'n_north_fe', x: 34, z: -22, neighbors: ['n_north_e'] },
  // South Cross Street (Z = +22)
  { id: 'n_sw_dealer', x: -14.5, z: 22, neighbors: ['n_int_south', 'n_south_fw'] },
  { id: 'n_south_fw', x: -34, z: 22, neighbors: ['n_sw_dealer'] },
  { id: 'n_se_park', x: 13.5, z: 22, neighbors: ['n_int_south', 'n_south_fe'] },
  { id: 'n_south_fe', x: 34, z: 22, neighbors: ['n_se_park'] },
];

const NODE_BY_ID: Record<string, RoadNode> = Object.fromEntries(ROAD_NODES.map((n) => [n.id, n]));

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

export function findRoadPath(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number
): { waypoints: { x: number; z: number }[]; distanceM: number; reachable: boolean } {
  // Check if destination is within playable road neighborhood bounds
  if (Math.abs(toX) > WORLD_HALF - 2 || Math.abs(toZ) > WORLD_HALF - 2) {
    return { waypoints: [], distanceM: 0, reachable: false };
  }
  const start = findNearestRoadNode(fromX, fromZ);
  const goal = findNearestRoadNode(toX, toZ);

  // BFS shortest path over road graph
  const visited = new Set<string>([start.id]);
  const parent: Record<string, string | null> = { [start.id]: null };
  const queue: string[] = [start.id];
  let found = false;

  while (queue.length > 0) {
    const currId = queue.shift()!;
    if (currId === goal.id) {
      found = true;
      break;
    }
    const curr = NODE_BY_ID[currId];
    if (!curr) continue;
    for (const nb of curr.neighbors) {
      if (!visited.has(nb)) {
        visited.add(nb);
        parent[nb] = currId;
        queue.push(nb);
      }
    }
  }

  if (!found) {
    return { waypoints: [], distanceM: 0, reachable: false };
  }

  const ids: string[] = [];
  let trace: string | null = goal.id;
  while (trace) {
    ids.unshift(trace);
    trace = parent[trace] ?? null;
  }

  const waypoints = ids
    .map((id) => ({ x: NODE_BY_ID[id].x, z: NODE_BY_ID[id].z }))
    .filter((pt, idx, arr) => idx === 0 || Math.hypot(pt.x - arr[idx - 1].x, pt.z - arr[idx - 1].z) > 0.2);

  let distanceM = 0;
  for (let i = 1; i < waypoints.length; i++) {
    distanceM += Math.hypot(waypoints[i].x - waypoints[i - 1].x, waypoints[i].z - waypoints[i - 1].z);
  }
  // Ensure realistic minimum taxi fare distance even on short hops
  return { waypoints, distanceM: Math.max(8, Math.round(distanceM)), reachable: true };
}

export function calculateTaxiFareEgp(distanceM: number): number {
  const baseFare = 15;
  const perMeter = 1.2;
  return Math.round(baseFare + distanceM * perMeter);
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
