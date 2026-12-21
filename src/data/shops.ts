import { BeardStyleId, HairStyleId, StoreItemDef } from '../types';

export interface ClothingItemDef {
  id: string;
  slot: 'shirt' | 'pants' | 'jacket' | 'shoes' | 'outfit';
  nameAr: string;
  nameEn: string;
  priceEgp: number;
  color: string;
  outfitType?: 'casual' | 'galabeya' | 'mechanic';
}

export const CLOTHING_CATALOG: ClothingItemDef[] = [
  // Shirts
  { id: 'shirt_navy', slot: 'shirt', nameAr: 'تيشيرت كحلي كلاسيك', nameEn: 'Classic Navy Tee', priceEgp: 0, color: '#2b4a68' },
  { id: 'shirt_white', slot: 'shirt', nameAr: 'قميص أبيض نضيف', nameEn: 'Crisp White Shirt', priceEgp: 95, color: '#e2e8f0' },
  { id: 'shirt_olive', slot: 'shirt', nameAr: 'قميص زيتي عصري', nameEn: 'Olive Casual Shirt', priceEgp: 110, color: '#4d6b41' },
  { id: 'shirt_crimson', slot: 'shirt', nameAr: 'تيشيرت عنابي', nameEn: 'Burgundy Street Tee', priceEgp: 85, color: '#881337' },
  { id: 'shirt_amber', slot: 'shirt', nameAr: 'بولو عسلي', nameEn: 'Amber Polo Shirt', priceEgp: 120, color: '#b45309' },
  // Pants
  { id: 'pants_denim', slot: 'pants', nameAr: 'جينز أزرق غامق', nameEn: 'Dark Denim Jeans', priceEgp: 0, color: '#1e293b' },
  { id: 'pants_khaki', slot: 'pants', nameAr: 'بنطلون بيج كاجوال', nameEn: 'Sand Chino Trousers', priceEgp: 130, color: '#a89172' },
  { id: 'pants_black', slot: 'pants', nameAr: 'بنطلون أسود سليم', nameEn: 'Black Slim Pants', priceEgp: 140, color: '#111827' },
  // Jackets
  { id: 'jacket_none', slot: 'jacket', nameAr: 'من غير جاكيت', nameEn: 'No Jacket', priceEgp: 0, color: '#334155' },
  { id: 'jacket_leather', slot: 'jacket', nameAr: 'جاكيت جلد بني', nameEn: 'Brown Leather Jacket', priceEgp: 280, color: '#5c2d16' },
  { id: 'jacket_denim', slot: 'jacket', nameAr: 'جاكيت جينز كحلي', nameEn: 'Denim Street Jacket', priceEgp: 220, color: '#1d4ed8' },
  { id: 'jacket_black', slot: 'jacket', nameAr: 'جاكيت أسود كلاسيك', nameEn: 'Black Bomber Jacket', priceEgp: 260, color: '#0f172a' },
  // Shoes
  { id: 'shoes_brown', slot: 'shoes', nameAr: 'جزمة بني عملية', nameEn: 'Brown Street Shoes', priceEgp: 0, color: '#2b1b12' },
  { id: 'shoes_white', slot: 'shoes', nameAr: 'كوتشي أبيض رياضي', nameEn: 'White Sneakers', priceEgp: 150, color: '#e5e7eb' },
  { id: 'shoes_black', slot: 'shoes', nameAr: 'بوت أسود متين', nameEn: 'Black Work Boots', priceEgp: 175, color: '#18181b' },
  // Full Outfits
  { id: 'outfit_casual', slot: 'outfit', outfitType: 'casual', nameAr: 'ستايل كاجوال يومي', nameEn: 'Everyday Casual', priceEgp: 0, color: '#2b4a68' },
  { id: 'outfit_galabeya', slot: 'outfit', outfitType: 'galabeya', nameAr: 'جلابية بلدي شيك', nameEn: 'Traditional Galabeya', priceEgp: 240, color: '#cbd5e1' },
  { id: 'outfit_mechanic', slot: 'outfit', outfitType: 'mechanic', nameAr: 'بدلة أوفرول أسطى', nameEn: 'Master Mechanic Set', priceEgp: 210, color: '#2d4b5e' },
];

export interface BarberHairDef {
  id: HairStyleId;
  nameAr: string;
  nameEn: string;
  priceEgp: number;
}

export const HAIR_STYLES: BarberHairDef[] = [
  { id: 'short', nameAr: 'قصة قصيرة ناعمة', nameEn: 'Short Classic', priceEgp: 0 },
  { id: 'buzz', nameAr: 'دبوس / زيرو خفيف', nameEn: 'Clean Buzz Cut', priceEgp: 40 },
  { id: 'fade', nameAr: 'فيد تدريج عصري', nameEn: 'Fresh Skin Fade', priceEgp: 65 },
  { id: 'curly', nameAr: 'كيرلي طبيعي', nameEn: 'Natural Curly', priceEgp: 55 },
  { id: 'taqiya', nameAr: 'طاقية بلدي بيضا', nameEn: 'Traditional Taqiya', priceEgp: 45 },
  { id: 'cap', nameAr: 'كاب كاجوال', nameEn: 'Street Cap', priceEgp: 50 },
];

export interface BarberBeardDef {
  id: BeardStyleId;
  nameAr: string;
  nameEn: string;
  priceEgp: number;
}

export const BEARD_STYLES: BarberBeardDef[] = [
  { id: 'none', nameAr: 'حلاقة موس ناعمة', nameEn: 'Clean Shaven', priceEgp: 20 },
  { id: 'stubble', nameAr: 'دقن خفيفة مظبوطة', nameEn: 'Trimmed Stubble', priceEgp: 0 },
  { id: 'mustache', nameAr: 'شنب معلم أصيل', nameEn: 'Classic Mustache', priceEgp: 30 },
  { id: 'full', nameAr: 'دقن كاملة محددة', nameEn: 'Full Shaped Beard', priceEgp: 45 },
];

export const RESTAURANT_MENU: StoreItemDef[] = [
  {
    id: 'meal_koshary',
    category: 'food',
    invCategory: 'food',
    nameAr: 'طبق كشري أبو علي الكبير',
    nameEn: 'Large Koshary Bowl',
    descAr: 'مكرونة وأرز وعدس وحمص وتقلية ودقة شطة تفتح النفس.',
    descEn: 'Egypt’s favorite bowl of rice, lentils, pasta, chickpeas & crispy onions.',
    priceEgp: 45,
    icon: 'pasta',
    color: '#d97706',
    hungerRestore: 72,
    energyRestore: 28,
    perishable: true,
    foodGroup: 'cooked',
    shelfLifeHours: 14,
  },
  {
    id: 'meal_hawawshi',
    category: 'food',
    invCategory: 'food',
    nameAr: 'رغيف حواوشي بلدي بالفرن',
    nameEn: 'Baked Beef Hawawshi',
    descAr: 'لحمة متبّلة مشوية في عيش بلدي مقرمش ومعاه مخلل.',
    descEn: 'Crispy spiced beef flatbread baked hot from the oven.',
    priceEgp: 55,
    icon: 'meat',
    color: '#991b1b',
    hungerRestore: 68,
    energyRestore: 24,
    perishable: true,
    foodGroup: 'cooked',
    shelfLifeHours: 12,
  },
  {
    id: 'meal_grilled_chicken',
    category: 'food',
    invCategory: 'food',
    nameAr: 'نصف فرخة مشوية على الفحم',
    nameEn: 'Charcoal Grilled Chicken',
    descAr: 'وجبة تقيلة معاها أرز وسلطة وطحينة.',
    descEn: 'Half smoky grilled chicken with rice, salad & tahini.',
    priceEgp: 120,
    icon: 'chicken',
    color: '#c2410c',
    hungerRestore: 92,
    energyRestore: 40,
    healthRestore: 10,
    perishable: true,
    foodGroup: 'cooked',
    shelfLifeHours: 14,
  },
  {
    id: 'meal_foul_taameya',
    category: 'food',
    invCategory: 'food',
    nameAr: 'صينية فول وطعمية سخنة',
    nameEn: 'Foul & Taameya Tray',
    descAr: 'فول بالزيت الحار مع طعمية مقرمشة وبتنجان مخلل وعيش.',
    descEn: 'Hot fava beans, crispy falafel, pickled eggplant & baladi bread.',
    priceEgp: 38,
    icon: 'beans',
    color: '#78350f',
    hungerRestore: 58,
    energyRestore: 22,
    perishable: true,
    foodGroup: 'cooked',
    shelfLifeHours: 10,
  },
];
