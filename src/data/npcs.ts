import { NpcProfile } from '../types';
import { BUSINESS_CATALOG } from './businesses';
import { CITY_DISTRICTS } from './cityMap';

export const NPC_PROFILES: NpcProfile[] = [
  {
    id: 'npc_moallem_ahwa',
    nameAr: 'المعلم حسن',
    nameEn: 'El-Moallem Hassan',
    occupation: 'barista',
    districtId: 'mahatta',
    homeAr: 'فوق القهوة — حي المحطة',
    homeEn: 'Above the Ahwa — El-Mahatta',
    pos: { x: 7.4, z: 5.5 },
    scheduleAr: '6 صباحاً - 12 مساءً (في قهوة المعلم)',
    scheduleEn: '6 AM – Midnight (at the Ahwa)',
    linkedBusinessId: 'biz_ahwa_moallem',
    greetingsAr: [
      'أهلاً يا أسطى! تحب شاي بالنعناع ولا قهوة مظبوط؟',
      'نورت القهوة يا معلم، أخبار الورشة النهاردة إيه؟',
      'الدنيا شغالة النهاردة في الإسماعيلية، رزقك واسع إن شاء الله!',
    ],
    greetingsEn: [
      'Welcome! Want mint tea or medium Turkish coffee?',
      'Good to see you! How is the workshop today?',
      'Busy day in Ismailia — hope business treats you well!',
    ],
    tipAr: 'لو محتاج شغل سريع، عندي وردية مساعدة في القهوة بأجر كويس.',
    tipEn: 'If you need quick cash, I have an open café shift here.',
    tradeItemIds: ['coffee_mazbout', 'tea_mint', 'karkadeh', 'cold_water'],
    colorHex: 0x92400e,
    outfit: 'galabeya',
    stationary: true,
  },
  {
    id: 'npc_sayed_grocery',
    nameAr: 'عم سيد البقال',
    nameEn: 'Uncle Sayed (Grocer)',
    occupation: 'shopkeeper',
    districtId: 'mahatta',
    homeAr: 'شارع الجمهورية — عمارة 14',
    homeEn: 'El-Gomhouria Blvd, Apt 14',
    pos: { x: -6.4, z: 5.5 },
    scheduleAr: '7 صباحاً - 11 مساءً (بقالة الأمل)',
    scheduleEn: '7 AM – 11 PM (Al-Amal Grocery)',
    linkedBusinessId: 'biz_grocery_amal',
    greetingsAr: [
      'يا مرحب يا ابني! العيش والجبنة والبيض لسه جايين طازة.',
      'لو عايز تشتري حاجات للبيت أو تشتغل معايا شوية، أنا موجود.',
      'إيه أخبار الجيران؟ لو سمعت حد عايز يبيع محل قولي!',
    ],
    greetingsEn: [
      'Welcome! Fresh bread, cheese and eggs just arrived.',
      'Need groceries or looking to help restock shelves?',
      'Know anyone selling a shop nearby? Let me know!',
    ],
    tipAr: 'شيل الأكل الطازة في التلاجة في البيت عشان يفضل سليم أطول وقت.',
    tipEn: 'Store fresh groceries in your fridge at home so they last longer.',
    tradeItemIds: ['ing_eggs', 'ing_cheese', 'ing_bread', 'ing_beans', 'ing_milk'],
    colorHex: 0x166534,
    outfit: 'galabeya',
    stationary: true,
  },
  {
    id: 'npc_abuali_chef',
    nameAr: 'أبو علي الشيف',
    nameEn: 'Chef Abu Ali',
    occupation: 'chef',
    districtId: 'mahatta',
    homeAr: 'خلف المطعم — حي المحطة',
    homeEn: 'Behind the restaurant — El-Mahatta',
    pos: { x: -6.8, z: -13.0 },
    scheduleAr: '6 صباحاً - 11 مساءً (مطعم أبو علي)',
    scheduleEn: '6 AM – 11 PM (Abu Ali Restaurant)',
    linkedBusinessId: 'biz_foul_abuali',
    greetingsAr: [
      'الفول بالزيت الحار لسه نازل من على النار!',
      'أنت باين عليك جعان يا معلم، تفضل سندوتش سخن.',
      'لو فاضي في ساعة الذروة تعال اشتغل معايا في المطبخ.',
    ],
    greetingsEn: [
      'Fresh foul with flaxseed oil just came off the stove!',
      'You look hungry — grab a hot meal.',
      'If you have time during rush hour, help out in the kitchen!',
    ],
    tipAr: 'الطعمية والعيش البلدي بيخلصوا بدري، الحق قبل الظهر.',
    tipEn: 'Falafel and baladi bread sell fast before noon.',
    tradeItemIds: ['ing_beans', 'ing_bread', 'ing_tomato', 'cold_water'],
    colorHex: 0xb91c1c,
    outfit: 'casual',
    stationary: true,
  },
  {
    id: 'npc_ragab_mechanic',
    nameAr: 'الأسطى رجب الميكانيكي',
    nameEn: 'Master Ragab (Mechanic)',
    occupation: 'mechanic',
    districtId: 'mahatta',
    homeAr: 'حي السلام — خلف الجراج',
    homeEn: 'El-Salam — behind the garage',
    pos: { x: 7.4, z: -12.8 },
    scheduleAr: '8 صباحاً - 10 مساءً (جراج المحطة)',
    scheduleEn: '8 AM – 10 PM (Mahatta Garage)',
    linkedBusinessId: 'biz_garage_mahatta',
    greetingsAr: [
      'عربيتك محتاجة تربيط ولا تغيير زيت؟',
      'الدنيا مليانة شغل في الجراج، تحب تشتغل مساعد؟',
      'خلي بالك من البنزين والإطارات لما تسافر للشيخ زايد أو الكورنيش!',
    ],
    greetingsEn: [
      'Need a tune-up, oil change, or bodywork?',
      'Busy day in the garage — want a mechanic assistant shift?',
      'Watch your fuel and tires before driving out to Lake Timsah!',
    ],
    tipAr: 'الأفضل تشتري قطع الغيار الجملة من مخازن حي السلام غرب المدينة.',
    tipEn: 'Buy cheaper wholesale spare parts from El-Salam depot to the west.',
    tradeItemIds: ['tool_screwdriver', 'tool_pliers', 'part_screws_pack'],
    colorHex: 0xc2410c,
    outfit: 'mechanic',
    stationary: true,
  },
  {
    id: 'npc_karim_barber',
    nameAr: 'كريم الحلاق',
    nameEn: 'Karim the Barber',
    occupation: 'barber',
    districtId: 'mahatta',
    homeAr: 'حي المحطة — شارع الثلاثيني',
    homeEn: 'El-Mahatta — 30th St',
    pos: { x: 7.2, z: 12.8 },
    scheduleAr: '10 صباحاً - 12 مساءً (صالون الحلاقة)',
    scheduleEn: '10 AM – Midnight (Barber Shop)',
    linkedBusinessId: 'biz_barber_moallem',
    greetingsAr: [
      'نعيماً مقدماً يا باشا! قصة جديدة ولا تظبيط دقن؟',
      'الحلاقة في الصالون عندي تخليك جاهز لأي مقابلة شغل.',
      'أحلى مسا على شباب الإسماعيلية!',
    ],
    greetingsEn: [
      'Ready for a fresh fade or beard trim?',
      'A sharp haircut goes a long way before a job interview.',
      'Best evening to you!',
    ],
    tipAr: 'سمعت إن فيه فيلا جديدة معروضة للبيع على بحيرة التمساح في BUYANY.',
    tipEn: 'Heard a waterfront villa just listed on Lake Timsah in BUYANY.',
    colorHex: 0xbe185d,
    outfit: 'casual',
    stationary: true,
  },
  {
    id: 'npc_nader_pedestrian',
    nameAr: 'نادر فؤاد',
    nameEn: 'Nader Fouad',
    occupation: 'pedestrian',
    districtId: 'mahatta',
    homeAr: 'شارع الجمهورية',
    homeEn: 'El-Gomhouria Blvd',
    pos: { x: -4.8, z: 0.5 },
    scheduleAr: 'بيتمشى الصبح وبيشتغل بعد الظهر في حي أول',
    scheduleEn: 'Morning stroll, works afternoons in District 1',
    greetingsAr: [
      'سلام عليكم! مش عارف ألاقي فني يظبط الراديو القديم عندي.',
      'الجو حلو النهاردة للمشي لحد كورنيش بحيرة التمساح!',
      'أنت بتفهم في العقارات؟ الأسعار في الشيخ زايد بتطلع بسرعة.',
    ],
    greetingsEn: [
      'Hello! I am still looking for someone to fix my vintage radio.',
      'Great weather to walk down to Lake Timsah Corniche!',
      'Following real estate? Sheikh Zayed villas appreciate fast.',
    ],
    tipAr: 'التاكسي في الإسماعيلية تسعيرته الرسمية 5 جنيه للكيلومتر على الطريق.',
    tipEn: 'City taxis charge a flat 5 EGP per road kilometer.',
    colorHex: 0x1d4ed8,
    outfit: 'casual',
  },
  {
    id: 'npc_salma_pedestrian',
    nameAr: 'سلمى إبراهيم',
    nameEn: 'Salma Ibrahim',
    occupation: 'pedestrian',
    districtId: 'mahatta',
    homeAr: 'حي الجامعة',
    homeEn: 'University District',
    pos: { x: 4.8, z: -2.0 },
    scheduleAr: 'جامعة قناة السويس صباحاً — وسط البلد عصراً',
    scheduleEn: 'Suez Canal University AM — Downtown PM',
    greetingsAr: [
      'أهلاً! أنا طالبة هندسة، دايماً بجيب قطع إلكترونية من حي السلام.',
      'لو بتدور على عيادة أو صيدلية، أفضل مكان قدام المستشفى العام في الجنوب الغربي.',
      'حلو أوي إن فيه محلات كتير مفتوحة في المدينة دلوقتي!',
    ],
    greetingsEn: [
      'Hi! I study engineering and often grab parts from El-Salam zone.',
      'Need a pharmacy? Best 24/7 one is across from Central Hospital.',
      'Love how lively the city streets feel lately!',
    ],
    tipAr: 'سينما الجامعة وهايبر القناة بيحتاجوا موظفين كاشير دايماً.',
    tipEn: 'University Cinema and Canal Supermarket regularly hire cashiers.',
    colorHex: 0x7e22ce,
    outfit: 'casual',
  },
  {
    id: 'npc_emad_taxi',
    nameAr: 'عم عماد سواق التاكسي',
    nameEn: 'Uncle Emad (Taxi Driver)',
    occupation: 'taxi_driver',
    districtId: 'mahatta',
    homeAr: 'موقف الأقاليم — السوق الكبير',
    homeEn: 'Regional Hub — Grand Market',
    pos: { x: 4.8, z: 24.5 },
    scheduleAr: 'متواجد طول اليوم بين موقف المحطة وموقف الجنوب',
    scheduleEn: 'Active all day between downtown & South Hub',
    greetingsAr: [
      'على فين يا باشا؟ الكيلو بـ 5 جنيه رسمي على العداد من غير زيادة!',
      'أعرف كل شارع وزقاق في الإسماعيلية من حي أول للتمساح.',
      'افتح تطبيق التاكسي في تليفونك واختار مكانك وهجيلك لحد عندك.',
    ],
    greetingsEn: [
      'Where to? Official rate is 5 EGP per road km — fair & square!',
      'I know every avenue from District 1 to Lake Timsah.',
      'Open the Taxi app on your phone and I will drive right to you.',
    ],
    tipAr: 'رحلة 4 كيلومتر على الطريق بتكلفك 20 جنيه بالضبط.',
    tipEn: 'A 4 km road trip costs exactly 20 EGP.',
    colorHex: 0xca8a04,
    outfit: 'casual',
    stationary: true,
  },
  {
    id: 'npc_broker_hani',
    nameAr: 'هاني سمسار العقارات',
    nameEn: 'Hani (Real Estate Broker)',
    occupation: 'broker',
    districtId: 'sheikh_zayed',
    homeAr: 'حي الشيخ زايد',
    homeEn: 'Sheikh Zayed District',
    pos: { x: 122, z: -120 },
    scheduleAr: '9 صباحاً - 9 مساءً (مكتب العقارات)',
    scheduleEn: '9 AM – 9 PM (Real Estate Office)',
    linkedBusinessId: 'biz_furniture_gallery',
    greetingsAr: [
      'أهلاً بالمستثمر الكبير! عايز تشتري فيلا ولا محل تجاري يكسبك؟',
      'عندنا في BUYANY عروض في الشيخ زايد وعلى بحيرة التمساح.',
      'لو عندك ملك وعايز تبيعه، اعرضه في SELLANY والزبائن هيبعتولك عروض.',
    ],
    greetingsEn: [
      'Welcome, investor! Looking for a villa or a profitable shop?',
      'BUYANY has prime listings in Sheikh Zayed & Lake Timsah.',
      'List your owned properties on SELLANY to receive NPC buyer offers.',
    ],
    tipAr: 'المحلات التجارية بتدخّل أرباح يومية لما تعيّن فيها موظفين وتوفر بضاعة!',
    tipEn: 'Commercial shops generate daily income once stocked and staffed!',
    colorHex: 0x6d28d9,
    outfit: 'casual',
    stationary: true,
  },
  {
    id: 'npc_dr_mona',
    nameAr: 'د. منى الشافعي',
    nameEn: 'Dr. Mona El-Shafei',
    occupation: 'doctor',
    districtId: 'university',
    homeAr: 'حي الجامعة',
    homeEn: 'University District',
    pos: { x: -116, z: 222 },
    scheduleAr: 'صباحاً في المستشفى العام — مساءً بصيدلية الشفاء',
    scheduleEn: 'Central Hospital AM — Al-Shifa Pharmacy PM',
    linkedBusinessId: 'biz_pharmacy_shifa',
    greetingsAr: [
      'سلامتك يا فندم! لو طاقتك أو صحتك نازلة خد إسعافات أولية.',
      'متنساش تاكل كويس وتشرب مية طول ما أنت شغال في الشارع.',
    ],
    greetingsEn: [
      'Stay healthy! Grab a first-aid kit if your health dips low.',
      'Remember to eat well and stay hydrated while working outdoors.',
    ],
    tipAr: 'الراحة على السرير في البيت بترجع الطاقة بأسرع شكل.',
    tipEn: 'Sleeping in your bed at home restores energy fastest.',
    tradeItemIds: ['house_medkit', 'cold_water'],
    colorHex: 0x059669,
    outfit: 'casual',
    stationary: true,
  },
  {
    id: 'npc_fathi_supermarket',
    nameAr: 'أستاذ فتحي مدير الهايبر',
    nameEn: 'Mr. Fathy (Supermarket Mgr)',
    occupation: 'employee',
    districtId: 'district1',
    homeAr: 'حي أول',
    homeEn: 'District 1',
    pos: { x: -112, z: -118 },
    scheduleAr: '8 صباحاً - 12 مساءً (هايبر القناة)',
    scheduleEn: '8 AM – Midnight (Canal Supermarket)',
    linkedBusinessId: 'biz_supermarket_canal',
    greetingsAr: [
      'أهلاً بيك في هايبر القناة! كل طلبات البيت موجودة عندنا.',
      'محتاجين كاشير شاطر في الحسابات النهاردة — تحب تبدأ وردية؟',
    ],
    greetingsEn: [
      'Welcome to Canal Supermarket! All aisles freshly stocked.',
      'We need a sharp cashier today — want to start a shift?',
    ],
    tipAr: 'شغل الكاشير هنا بيدفع 130 ج.م على الوردية.',
    tipEn: 'Cashier shifts here pay 130 EGP per completed shift.',
    tradeItemIds: ['ing_eggs', 'ing_milk', 'ing_cheese', 'ing_chicken', 'ing_mango'],
    colorHex: 0x15803d,
    outfit: 'casual',
    stationary: true,
  },
  {
    id: 'npc_walid_vendor',
    nameAr: 'وليد بتاع المانجا',
    nameEn: 'Walid (Mango Vendor)',
    occupation: 'vendor',
    districtId: 'timsah',
    homeAr: 'السوق الكبير',
    homeEn: 'Grand Market',
    pos: { x: 162, z: 16 },
    scheduleAr: '9 صباحاً - 10 مساءً (كورنيش بحيرة التمساح)',
    scheduleEn: '9 AM – 10 PM (Lake Timsah Corniche)',
    linkedBusinessId: 'biz_juice_corniche',
    greetingsAr: [
      'أحلى مانجا إسماعلاوي على البحيرة! تذوق وشوف بنفسك.',
      'عصير مانجا وكركديه ساقع يروّق عليك بعد المشوار.',
    ],
    greetingsEn: [
      'Finest Ismailia mangoes by the lake! Try one.',
      'Fresh mango & cold hibiscus right after your drive.',
    ],
    tipAr: 'المانجا بتاعة الإسماعيلية أسعارها أحلى في السوق الكبير جنوب المدينة.',
    tipEn: 'Wholesale mangoes are cheapest in the Grand Market south.',
    tradeItemIds: ['ing_mango', 'karkadeh', 'cold_water'],
    colorHex: 0xd97706,
    outfit: 'galabeya',
    stationary: true,
  },
  {
    id: 'npc_adel_depot',
    nameAr: 'عادل مسؤول المخازن',
    nameEn: 'Adel (Depot Foreman)',
    occupation: 'mechanic',
    districtId: 'salam',
    homeAr: 'حي السلام',
    homeEn: 'El-Salam District',
    pos: { x: -238, z: 22 },
    scheduleAr: '8 صباحاً - 8 مساءً (مستودع قطع الغيار)',
    scheduleEn: '8 AM – 8 PM (Spare Parts Depot)',
    linkedBusinessId: 'biz_spare_auto',
    greetingsAr: [
      'مخازن حي السلام فيها كل قطع الغيار والأدوات الصناعية.',
      'عايز شغل توصيل طلبات للورش؟ عندي رحلات جاهزة!',
    ],
    greetingsEn: [
      'El-Salam depot stocks every spare part & industrial tool.',
      'Need a delivery gig? I have workshop orders ready!',
    ],
    tipAr: 'تقدر تشتري المخزن ده بالكامل من BUYANY وتديره بنفسك.',
    tipEn: 'This depot is listed for sale on BUYANY if you want to own it.',
    tradeItemIds: ['tool_pliers', 'tool_multimeter', 'part_capacitor', 'part_screws_pack'],
    colorHex: 0x475569,
    outfit: 'mechanic',
    stationary: true,
  },
];

export const NPC_BY_ID: Record<string, NpcProfile> = Object.fromEntries(
  NPC_PROFILES.map((n) => [n.id, n])
);

export function getNpcTaskOffer(npc: NpcProfile, seed: number): {
  id: string;
  titleAr: string;
  titleEn: string;
  targetX: number;
  targetZ: number;
  targetLabelAr: string;
  targetLabelEn: string;
  rewardEgp: number;
} {
  const pool = [
    {
      titleAr: 'وصّل شحنة بسيطة لمول القناة في حي أول',
      titleEn: 'Deliver a parcel to Canal Mall (District 1)',
      targetX: -116,
      targetZ: -198,
      targetLabelAr: 'مول القناة للإلكترونيات',
      targetLabelEn: 'Canal Electronics Mall',
      rewardEgp: 120,
    },
    {
      titleAr: 'روح اتفقد كورنيش بحيرة التمساح وبلّغني بالزحمة',
      titleEn: 'Check Lake Timsah Corniche crowd & report',
      targetX: 176,
      targetZ: 18,
      targetLabelAr: 'كورنيش بحيرة التمساح',
      targetLabelEn: 'Lake Timsah Corniche',
      rewardEgp: 95,
    },
    {
      titleAr: 'استلم فاتورة من المستشفى العام في حي الجامعة',
      titleEn: 'Pick up receipt at Central Hospital (University)',
      targetX: -120,
      targetZ: 230,
      targetLabelAr: 'المستشفى العام المركزي',
      targetLabelEn: 'Central General Hospital',
      rewardEgp: 110,
    },
    {
      titleAr: 'وصل رسالة للسوق الكبير جنوب المدينة',
      titleEn: 'Drop off note at Grand Market (South)',
      targetX: 0,
      targetZ: 185,
      targetLabelAr: 'السوق الكبير الشعبي',
      targetLabelEn: 'Grand Popular Market',
      rewardEgp: 85,
    },
  ];
  const pick = pool[Math.abs(seed) % pool.length];
  return { id: `task_${npc.id}_${seed}`, ...pick };
}

// =====================================================================
// UNIVERSAL DYNAMIC NPC POPULATION GENERATOR
// Automatically creates unique staff NPCs for EVERY business & building
// (banks, police stations, hospitals, gyms, gas stations, shops) plus
// roaming Egyptian citizens across all 10 districts!
// =====================================================================
// (imports hoisted to top)

const EGYPT_FIRST_NAMES: { ar: string; en: string }[] = [
  { ar: 'أحمد', en: 'Ahmed' }, { ar: 'محمد', en: 'Mohamed' }, { ar: 'محمود', en: 'Mahmoud' },
  { ar: 'مصطفى', en: 'Mostafa' }, { ar: 'عمر', en: 'Omar' }, { ar: 'يوسف', en: 'Youssef' },
  { ar: 'طارق', en: 'Tarek' }, { ar: 'شريف', en: 'Sherif' }, { ar: 'خالد', en: 'Khaled' },
  { ar: 'إسلام', en: 'Islam' }, { ar: 'هشام', en: 'Hisham' }, { ar: 'وائل', en: 'Wael' },
  { ar: 'ياسر', en: 'Yasser' }, { ar: 'أيمن', en: 'Ayman' }, { ar: 'سامح', en: 'Sameh' },
  { ar: 'فاطمة', en: 'Fatma' }, { ar: 'مريم', en: 'Mariam' }, { ar: 'نور', en: 'Nour' },
  { ar: 'دينا', en: 'Dina' }, { ar: 'منى', en: 'Mona' }, { ar: 'رانيا', en: 'Rania' },
  { ar: 'ياسمين', en: 'Yasmin' }, { ar: 'هدى', en: 'Hoda' }, { ar: 'سارة', en: 'Sara' },
];
const EGYPT_LAST_NAMES: { ar: string; en: string }[] = [
  { ar: 'السيد', en: 'El-Sayed' }, { ar: 'حسن', en: 'Hassan' }, { ar: 'إبراهيم', en: 'Ibrahim' },
  { ar: 'علي', en: 'Ali' }, { ar: 'عبد الله', en: 'Abdullah' }, { ar: 'فتحي', en: 'Fathy' },
  { ar: 'الشافعي', en: 'El-Shafei' }, { ar: 'النجار', en: 'El-Naggar' }, { ar: 'صلاح', en: 'Salah' },
  { ar: 'سعيد', en: 'Said' }, { ar: 'رمضان', en: 'Ramadan' }, { ar: 'فؤاد', en: 'Fouad' },
];

const ALL_GENERATED_NPCS: NpcProfile[] = [...NPC_PROFILES];
const coveredBizIds = new Set(NPC_PROFILES.map((n) => n.linkedBusinessId).filter(Boolean));

let genIdx = 0;
for (const biz of BUSINESS_CATALOG) {
  if (coveredBizIds.has(biz.id)) continue;
  const fn = EGYPT_FIRST_NAMES[genIdx % EGYPT_FIRST_NAMES.length];
  const ln = EGYPT_LAST_NAMES[(genIdx * 7) % EGYPT_LAST_NAMES.length];
  genIdx++;

  const kind = biz.buildingKind ?? 'shop';
  const isBank = kind === 'bank';
  const isPolice = kind === 'police' || kind === 'fire';
  const isMed = kind === 'hospital' || kind === 'clinic' || kind === 'lab' || kind === 'ambulance' || kind === 'pharmacy';
  const isGym = kind === 'gym' || kind === 'sports';

  const occ: NpcProfile['occupation'] = isBank
    ? 'banker'
    : isPolice
    ? 'employee'
    : isMed
    ? 'doctor'
    : isGym
    ? 'employee'
    : kind === 'cafe'
    ? 'barista'
    : kind === 'restaurant' || kind === 'bakery'
    ? 'chef'
    : kind === 'workshop'
    ? 'mechanic'
    : 'shopkeeper';

  const colorHex = isBank
    ? 0x0369a1
    : isPolice
    ? 0x1e3a8a
    : isMed
    ? 0x0d9488
    : isGym
    ? 0x15803d
    : kind === 'gas_station'
    ? 0xd97706
    : [0x334155, 0x7c2d12, 0x4f46e5, 0x0f766e, 0x6d28d9][genIdx % 5];

  const roleTitleAr = isBank
    ? 'موظف البنك'
    : kind === 'police'
    ? 'ضابط الشرطة'
    : kind === 'fire'
    ? 'ضابط المطافئ'
    : isMed
    ? 'أخصائي طبي'
    : isGym
    ? 'مدرب الجيم'
    : 'مسؤول';
  const roleTitleEn = isBank
    ? 'Bank Teller'
    : kind === 'police'
    ? 'Police Officer'
    : kind === 'fire'
    ? 'Fire Officer'
    : isMed
    ? 'Medical Staff'
    : isGym
    ? 'Gym Trainer'
    : 'Staff';

  const greetingsAr = isBank
    ? [`أهلاً بك في ${biz.nameAr}! تحب تفتح حساب جديد ولا تعمل إيداع وسحب؟`, `يمكنك استلام بطاقة الصراف الآلي (ATM) واستخدامها في أي ماكينة بالمدينة.`]
    : kind === 'police'
    ? [`أهلاً يا مواطن، ${biz.nameAr} في خدمتك على مدار 24 ساعة.`, `لو عندك بلاغ أو عايز تستفسر عن الأمان في الحي تفضل.`]
    : isMed
    ? [`سلامتك! في ${biz.nameAr} نقدم أفضل رعاية صحية وإسعافات أولية.`, `حافظ على صحتك وطاقتك دايماً وانت شغال في المدينة.`]
    : isGym
    ? [`جاهز للتمرين النهاردة؟ ${biz.nameAr} مجهز بكل أجهزة اللياقة!`, `ممكن تتمرن هنا أو تقدم على وظيفة استقبال/تدريب.`]
    : [`أهلاً بيك في ${biz.nameAr}! تحب تشتري حاجة ولا تسأل عن شغل متاح؟`, `كل الخدمات متوفرة هنا — لو عايز تقدم على وظيفة قولي فوراً.`];

  const greetingsEn = isBank
    ? [`Welcome to ${biz.nameEn}! Open an account, deposit, withdraw, or get your debit card.`]
    : kind === 'police'
    ? [`${biz.nameEn} is on duty 24/7. Need assistance or directions?`]
    : isMed
    ? [`Welcome to ${biz.nameEn}. Stay healthy and hydrated around the city!`]
    : isGym
    ? [`Ready for a workout at ${biz.nameEn}? You can also apply to work here.`]
    : [`Welcome to ${biz.nameEn}! Ask about goods, directions, or open job positions.`];

  ALL_GENERATED_NPCS.push({
    id: `npc_biz_${biz.id}`,
    nameAr: `${roleTitleAr} ${fn.ar} ${ln.ar}`,
    nameEn: `${fn.en} ${ln.en} (${roleTitleEn})`,
    occupation: occ,
    districtId: biz.districtId,
    homeAr: `قريب من ${biz.nameAr}`,
    homeEn: `Near ${biz.nameEn}`,
    pos: { x: biz.x + 2.8, z: biz.z + 6.4 },
    scheduleAr: `${biz.openHour === 0 ? '24 ساعة' : `${biz.openHour}:00 - ${biz.closeHour}:00`} (${biz.nameAr})`,
    scheduleEn: `${biz.openHour === 0 ? 'Open 24h' : `${biz.openHour}:00 - ${biz.closeHour}:00`} (${biz.nameEn})`,
    linkedBusinessId: biz.id,
    greetingsAr,
    greetingsEn,
    tipAr: biz.jobRole ? `يوجد لدينا وظيفة متاحة بأجر ${biz.shiftPayEgp ?? 100} ج.م للوردية!` : `تقدر تسألني عن أي مكان أو خدمة قريبة في الحي.`,
    tipEn: biz.jobRole ? `We are hiring! Shift pay is ${biz.shiftPayEgp ?? 100} EGP.` : `Ask me for directions or nearby services anytime.`,
    tradeItemIds: biz.itemIds.slice(0, 4),
    colorHex,
    outfit: kind === 'workshop' ? 'mechanic' : isBank || isPolice || isMed ? 'casual' : genIdx % 4 === 0 ? 'galabeya' : 'casual',
    stationary: true,
  });
}

// Add roaming citizens distributed across ALL 10 districts for a living city
CITY_DISTRICTS.forEach((d, di) => {
  const cx = (d.bounds.minX + d.bounds.maxX) * 0.5;
  const cz = (d.bounds.minZ + d.bounds.maxZ) * 0.5;
  for (let k = 0; k < 2; k++) {
    const fn = EGYPT_FIRST_NAMES[(di * 3 + k * 5 + 11) % EGYPT_FIRST_NAMES.length];
    const ln = EGYPT_LAST_NAMES[(di * 2 + k * 3 + 4) % EGYPT_LAST_NAMES.length];
    const px = Math.round(cx + (k === 0 ? -18 : 22));
    const pz = Math.round(cz + (k === 0 ? 16 : -14));
    ALL_GENERATED_NPCS.push({
      id: `npc_citizen_${d.id}_${k}`,
      nameAr: `${fn.ar} ${ln.ar}`,
      nameEn: `${fn.en} ${ln.en}`,
      occupation: 'pedestrian',
      districtId: d.id,
      homeAr: d.nameAr,
      homeEn: d.nameEn,
      pos: { x: px, z: pz },
      scheduleAr: `ساكن وموجود في ${d.nameAr}`,
      scheduleEn: `Local resident in ${d.nameEn}`,
      greetingsAr: [
        `أهلاً يا ابن الإسماعيلية! إيه الأخبار في ${d.nameAr}؟`,
        `الحي هنا فيه خدمات ومحلات كتير دلوقتي، اسألني لو تايه!`,
      ],
      greetingsEn: [
        `Hello! Great seeing folks around ${d.nameEn}.`,
        `Plenty of new banks, shops & gyms opened across the city!`,
      ],
      tipAr: `ممكن تفتح تطبيق "الوظائف" أو "البنك" في الموبايل في أي وقت.`,
      tipEn: `Use your phone's Bank, ATM Locator, and Job Finder apps anytime.`,
      colorHex: [0x2563eb, 0x7c3aed, 0x059669, 0xd97706, 0xbe123c][(di + k) % 5],
      outfit: (di + k) % 3 === 0 ? 'galabeya' : 'casual',
    });
  }
});

export const ALL_CITY_NPCS: NpcProfile[] = ALL_GENERATED_NPCS;
export const ALL_NPC_BY_ID: Record<string, NpcProfile> = Object.fromEntries(
  ALL_CITY_NPCS.map((n) => [n.id, n])
);

