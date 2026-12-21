import { OwnedVehicle, VehicleCatalogItem, WheelStyle } from '../types';

export const VEHICLE_CATALOG: VehicleCatalogItem[] = [
  // CARS
  {
    id: 'car_shahine',
    type: 'car',
    brandAr: 'نصر',
    brandEn: 'Nasr',
    modelAr: 'شاهين 1400 كلاسيك',
    modelEn: 'Shahin 1400 Classic',
    descAr: 'العربية المصرية الأصيلة، قطع غيارها في كل حارة ومصاريفها خفيفة.',
    descEn: 'Iconic everyday Egyptian sedan — affordable parts and easy upkeep.',
    priceEgp: 1200,
    maxSpeedKmh: 95,
    accel: 7.5,
    handling: 2.3,
    fuelCapacity: 48,
    defaultPaint: '#cbd5e1',
    accentHex: '#1f2937',
  },
  {
    id: 'car_verna',
    type: 'car',
    brandAr: 'كوري موترز',
    brandEn: 'Kory Motors',
    modelAr: 'فيرنا سيتي سيدان',
    modelEn: 'Verna City Sedan',
    descAr: 'سريعة واقتصادية للشوارع الزحمة ومشاوير الشغل اليومية.',
    descEn: 'Snappy, reliable city sedan built for busy neighborhood avenues.',
    priceEgp: 2100,
    maxSpeedKmh: 118,
    accel: 9.2,
    handling: 2.6,
    fuelCapacity: 50,
    defaultPaint: '#1d4ed8',
    accentHex: '#0f172a',
  },
  {
    id: 'car_taxi_edition',
    type: 'car',
    brandAr: 'كايرو',
    brandEn: 'Cairo Cab',
    modelAr: 'سيدان أبيض وأسود',
    modelEn: 'Cairo White Sedan',
    descAr: 'عربية متينة مريحة ومكيفة، شكلها يفتح النفس على الكورنيش.',
    descEn: 'Roomy comfort sedan styled after classic white Cairo cabs.',
    priceEgp: 2800,
    maxSpeedKmh: 125,
    accel: 9.8,
    handling: 2.7,
    fuelCapacity: 55,
    defaultPaint: '#f1f5f9',
    accentHex: '#18181b',
  },
  {
    id: 'car_sport_coupe',
    type: 'car',
    brandAr: 'نايل إكس',
    brandEn: 'Nile X',
    modelAr: 'تيربو سبورت',
    modelEn: 'Turbo Sport',
    descAr: 'موتور قوي وثبات عالي على الطرق السريعة ولمعة تخطف العين.',
    descEn: 'High-output street sedan with sharp cornering and glossy finish.',
    priceEgp: 4200,
    maxSpeedKmh: 155,
    accel: 12.2,
    handling: 3.0,
    fuelCapacity: 60,
    defaultPaint: '#b91c1c',
    accentHex: '#f5a623',
  },
  // MOTORCYCLES
  {
    id: 'moto_commuter',
    type: 'motorcycle',
    brandAr: 'دايون ستايل',
    brandEn: 'Street Moto',
    modelAr: 'موتوسيكل 150cc شعبي',
    modelEn: 'Commuter 150cc',
    descAr: 'خفيف وسريع في الحواري الضيقة وموفر جداً في البنزين.',
    descEn: 'Nimble 150cc street bike that slips easily down narrow avenues.',
    priceEgp: 650,
    maxSpeedKmh: 105,
    accel: 11.0,
    handling: 3.4,
    fuelCapacity: 14,
    defaultPaint: '#991b1b',
    accentHex: '#e2e8f0',
  },
  {
    id: 'moto_sport',
    type: 'motorcycle',
    brandAr: 'آر زد',
    brandEn: 'RZ Moto',
    modelAr: 'بايك سبورت 250cc',
    modelEn: 'Sport 250cc',
    descAr: 'تسارع نار وصوت موتور يطرّب عشاق السرعة.',
    descEn: 'Punchy twin-cylinder commuter sport bike with fast acceleration.',
    priceEgp: 1150,
    maxSpeedKmh: 135,
    accel: 13.5,
    handling: 3.6,
    fuelCapacity: 16,
    defaultPaint: '#f59e0b',
    accentHex: '#111827',
  },
  // BICYCLES
  {
    id: 'bike_city',
    type: 'bicycle',
    brandAr: 'نيو بايك',
    brandEn: 'Nile Cycle',
    modelAr: 'عجلة مشاوير كلاسيك',
    modelEn: 'Classic City Bicycle',
    descAr: 'ببلاش بنزين ورياضة حلوة لمشاوير القهوة والبقالة.',
    descEn: 'Zero fuel cost and healthy exercise for quick neighborhood trips.',
    priceEgp: 180,
    maxSpeedKmh: 28,
    accel: 5.5,
    handling: 3.8,
    fuelCapacity: 100,
    defaultPaint: '#0f766e',
    accentHex: '#d6d3d1',
  },
  {
    id: 'bike_mountain',
    type: 'bicycle',
    brandAr: 'ديزرت بايك',
    brandEn: 'Desert Bike',
    modelAr: 'عجلة سرعات جبلية',
    modelEn: 'Mountain Speed Bike',
    descAr: 'كاوتش عريض وسرعات مرنة تمشي فوق أي مطب أو بلاط.',
    descEn: 'Wide tires and sturdy frame built for rough streets and curbs.',
    priceEgp: 320,
    maxSpeedKmh: 36,
    accel: 6.8,
    handling: 4.0,
    fuelCapacity: 100,
    defaultPaint: '#ea580c',
    accentHex: '#1f2937',
  },
];

export const VEHICLE_BY_ID: Record<string, VehicleCatalogItem> = Object.fromEntries(
  VEHICLE_CATALOG.map((v) => [v.id, v])
);

export const PAINT_SWATCHES: { hex: string; nameAr: string; nameEn: string; priceEgp: number }[] = [
  { hex: '#f1f5f9', nameAr: 'أبيض لؤلؤي', nameEn: 'Pearl White', priceEgp: 80 },
  { hex: '#1e293b', nameAr: 'أسود ليلي', nameEn: 'Midnight Black', priceEgp: 100 },
  { hex: '#1d4ed8', nameAr: 'أزرق نيلي', nameEn: 'Nile Blue', priceEgp: 90 },
  { hex: '#b91c1c', nameAr: 'أحمر رياضي', nameEn: 'Crimson Red', priceEgp: 110 },
  { hex: '#15803d', nameAr: 'أخضر زمردي', nameEn: 'Emerald Green', priceEgp: 95 },
  { hex: '#d97706', nameAr: 'ذهبي عسلي', nameEn: 'Amber Gold', priceEgp: 120 },
  { hex: '#64748b', nameAr: 'رمادي معدني', nameEn: 'Metallic Grey', priceEgp: 85 },
  { hex: '#7c2d12', nameAr: 'نحاسي غامق', nameEn: 'Bronze Copper', priceEgp: 115 },
];

export const WHEEL_OPTIONS: { id: WheelStyle; nameAr: string; nameEn: string; priceEgp: number }[] = [
  { id: 'standard', nameAr: 'جنوط عادية', nameEn: 'Standard Steel', priceEgp: 0 },
  { id: 'classic', nameAr: 'جنوط كروم كلاسيك', nameEn: 'Classic Chrome', priceEgp: 140 },
  { id: 'sport', nameAr: 'جنوط سبورت ألمنيوم', nameEn: 'Sport Alloy', priceEgp: 220 },
  { id: 'offroad', nameAr: 'كاوتش عريض متين', nameEn: 'Heavy All-Road', priceEgp: 190 },
];

export function calculateResaleValue(vehicle: OwnedVehicle): number {
  const cat = VEHICLE_BY_ID[vehicle.catalogId];
  if (!cat) return 0;
  const avgCond = (vehicle.engineCond + vehicle.tireCond + vehicle.bodyCond) / 300;
  const upgradeBonus = (vehicle.perfLevel - 1) * 0.14;
  const wheelBonus = vehicle.wheelStyle === 'sport' ? 0.08 : vehicle.wheelStyle === 'offroad' ? 0.06 : vehicle.wheelStyle === 'classic' ? 0.04 : 0;
  const base = cat.priceEgp * (0.48 + avgCond * 0.34 + upgradeBonus + wheelBonus);
  return Math.max(40, Math.round(base));
}

export function createOwnedVehicle(catalogId: string, pos?: { x: number; z: number; yaw: number }): OwnedVehicle {
  const cat = VEHICLE_BY_ID[catalogId] ?? VEHICLE_CATALOG[0];
  return {
    id: `veh_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    catalogId: cat.id,
    paintHex: cat.defaultPaint,
    wheelStyle: 'standard',
    engineCond: 100,
    tireCond: 100,
    bodyCond: 100,
    perfLevel: 1,
    fuel: 100,
    inGarage: !pos,
    parkedPos: pos ?? { x: 10.0, z: 30.2, yaw: 0 },
  };
}
