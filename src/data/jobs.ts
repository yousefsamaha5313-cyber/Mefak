import { BusinessCatalogDef, JobPaySchedule, JobPositionDef, JobShiftTask, Language } from '../types';

export function formatPaySchedule(sched: JobPaySchedule, lang: Language): string {
  const ar = lang === 'ar-eg';
  if (sched === 'hourly') return ar ? 'بالساعة' : 'Hourly';
  if (sched === 'daily') return ar ? 'يومي' : 'Daily';
  if (sched === 'weekly') return ar ? 'أسبوعي' : 'Weekly';
  return ar ? 'شهري' : 'Monthly';
}

export function getNextPayIntervalDays(sched: JobPaySchedule): number {
  if (sched === 'hourly' || sched === 'daily') return 1;
  if (sched === 'weekly') return 7;
  return 30;
}

function makeTasks(kind: 'supermarket' | 'food' | 'electronics' | 'auto' | 'gym' | 'medical' | 'bank' | 'retail', seedOffset = 0): JobShiftTask[] {
  const a = 20 + ((seedOffset * 7) % 30);
  const b = 15 + ((seedOffset * 11) % 25);

  if (kind === 'supermarket') {
    return [
      {
        id: 't1',
        promptAr: `عميل اشترى منتجات بقيمة ${a} ج.م و ${b} ج.م. احسب الإجمالي على الكاشير:`,
        promptEn: `Customer bought items for ${a} EGP and ${b} EGP. Enter exact total:`,
        optionsAr: [`${a + b} ج.م`, `${a + b + 10} ج.م`, `${Math.max(5, a + b - 5)} ج.م`],
        optionsEn: [`${a + b} EGP`, `${a + b + 10} EGP`, `${Math.max(5, a + b - 5)} EGP`],
        correctIdx: 0,
      },
      {
        id: 't2',
        promptAr: 'رصّ رفّ الألبان: أي منتج يتحط في المقدمة (FIFO)؟',
        promptEn: 'Restocking dairy shelf: which carton goes in front (FIFO)?',
        optionsAr: ['الأقرب لتاريخ الانتهاء', 'الأحدث وصولاً فقط', 'العلبة المقطوعة'],
        optionsEn: ['Soonest expiry date', 'Newest arrival only', 'Damaged box'],
        correctIdx: 0,
      },
      {
        id: 't3',
        promptAr: 'لاحظت زبون بيسأل عن مكان المكرونة — أفضل رد؟',
        promptEn: 'A shopper asks where pasta is located. Best response?',
        optionsAr: ['دلّه فوراً على الممر الثاني ورافقه إذا لزم', 'سيبه يلف لوحده', 'قوله مش شغلي'],
        optionsEn: ['Direct them to Aisle 2 and help if needed', 'Let them search alone', 'Ignore them'],
        correctIdx: 0,
      },
    ];
  }

  if (kind === 'food') {
    return [
      {
        id: 't1',
        promptAr: 'التيكت مكتوب فيه: "فول زيت حار + طعمية + 2 شاي نعناع". اختار الطلب الصحيح:',
        promptEn: 'Kitchen ticket reads: "Foul w/ oil + Falafel + 2 Mint Tea". Pick matching tray:',
        optionsAr: ['فول زيت حار + طعمية + 2 شاي نعناع', 'كشري + قهوة سادة', 'شاورما + عصير برتقال'],
        optionsEn: ['Foul w/ oil + Falafel + 2 Mint Tea', 'Koshary + Plain Coffee', 'Shawarma + Orange Juice'],
        correctIdx: 0,
      },
      {
        id: 't2',
        promptAr: `حساب ترابيزة 4: ${a} + ${b} ج.م. الفاتورة الصحيحة؟`,
        promptEn: `Table 4 bill: ${a} + ${b} EGP. Exact total?`,
        optionsAr: [`${a + b} ج.م`, `${a + b + 15} ج.م`, `${Math.max(10, a + b - 10)} ج.م`],
        optionsEn: [`${a + b} EGP`, `${a + b + 15} EGP`, `${Math.max(10, a + b - 10)} EGP`],
        correctIdx: 0,
      },
      {
        id: 't3',
        promptAr: 'قاعدة النظافة الأساسية قبل تقديم الطعام الساخن:',
        promptEn: 'Core food-safety rule before serving hot dishes:',
        optionsAr: ['غسل اليدين وتغطية الطعام والتأكد من نظافة الأطباق', 'استخدام نفس المنديل لكل الترابيزات', 'ترك الأكل مكشوفاً'],
        optionsEn: ['Wash hands, cover dishes & verify clean plates', 'Reuse dirty cloth', 'Leave food uncovered'],
        correctIdx: 0,
      },
    ];
  }

  if (kind === 'electronics') {
    return [
      {
        id: 't1',
        promptAr: 'جهاز فاصل باور بعد ارتفاع كهرباء — أول أداة تفحص بيها؟',
        promptEn: 'Device dead after a power surge. Which tool checks it first?',
        optionsAr: ['الأفوميتر (قياس الجهد والاستمرارية)', 'الزرادية', 'المفك العادة'],
        optionsEn: ['Multimeter (Voltage / Continuity)', 'Pliers', 'Flathead screwdriver'],
        correctIdx: 0,
      },
      {
        id: 't2',
        promptAr: 'المسامير المفكوكة من ضهر الجهاز تتحط فين؟',
        promptEn: 'Where should removed device screws be stored?',
        optionsAr: ['في علبة المسامير المغناطيسية', 'على الأرض', 'جوه السماعة'],
        optionsEn: ['Inside the magnetic parts tray', 'On the floor', 'Inside the speaker'],
        correctIdx: 0,
      },
      {
        id: 't3',
        promptAr: 'زبون بيسأل عن سعر قطعة غيار + تركيب (120 + 60 ج.م):',
        promptEn: 'Customer asks part + repair quote (120 + 60 EGP):',
        optionsAr: ['180 ج.م شاملة التجربة بعد الإصلاح', '250 ج.م بدون تجربة', '90 ج.م'],
        optionsEn: ['180 EGP including post-repair test', '250 EGP untested', '90 EGP'],
        correctIdx: 0,
      },
    ];
  }

  if (kind === 'auto') {
    return [
      {
        id: 't1',
        promptAr: 'عربية بتسخن زيادة — أول إجراء أمان إيه؟',
        promptEn: 'Engine overheating — safest first inspection?',
        optionsAr: ['إيقاف المحرك والانتظار ليبرد ثم فحص الريداتير', 'فتح غطاء الريداتير وهو بيغلي فوراً', 'زيادة السرعة'],
        optionsEn: ['Stop engine, let it cool, then check coolant', 'Open boiling cap immediately', 'Drive faster'],
        correctIdx: 0,
      },
      {
        id: 't2',
        promptAr: 'ضغط كاوتش أمامي منخفض جداً: تعمل إيه؟',
        promptEn: 'Front tire is visibly under-inflated. What next?',
        optionsAr: ['فحص التسريب والضغط بالمقياس وضبطه للقياس الصحيح', 'صب ماء على الكاوتش', 'تجاهله'],
        optionsEn: ['Check leak & pressure gauge, inflate to spec', 'Pour water on tire', 'Ignore it'],
        correctIdx: 0,
      },
      {
        id: 't3',
        promptAr: 'تنظيف وتشحيم الجنزير في الموتوسيكل يطوّل عمر إيه؟',
        promptEn: 'Cleaning & lubing a motorcycle chain protects what?',
        optionsAr: ['التروس والجنزير ونعومة السحب', 'المرايات فقط', 'الكاوتش الأمامي فقط'],
        optionsEn: ['Sprockets, chain & smooth drive', 'Mirrors only', 'Front tire only'],
        correctIdx: 0,
      },
    ];
  }

  if (kind === 'gym') {
    return [
      {
        id: 't1',
        promptAr: 'عضو جديد عايز يشيل أقصى وزن في أول يوم — تنصحه بإيه؟',
        promptEn: 'New member wants to lift max weight on day 1. Best advice?',
        optionsAr: ['إحماء 10 دقائق ثم أوزان خفيفة بتكنيك سليم', 'يشيل أقصى وزن فوراً بدون إحماء', 'يتمرن 3 ساعات بلا مياه'],
        optionsEn: ['10-min warm-up then light weight & proper form', 'Max weight cold', '3 hrs with no water'],
        correctIdx: 0,
      },
      {
        id: 't2',
        promptAr: 'إيه أول خطوة قبل السماح لشخص بالدخول للصالة الرياضية؟',
        promptEn: 'What must be verified before letting a guest into the gym floor?',
        optionsAr: ['التأكد من سريان اشتراك العضوية', 'السماح لأي شخص بدون تسجيل', 'أخذ تليفونه'],
        optionsEn: ['Verify active membership expiration', 'Allow anyone unregistered', 'Take their phone'],
        correctIdx: 0,
      },
      {
        id: 't3',
        promptAr: 'بعد انتهاء تمرين الأوزان على الأجهزة، إيه القاعدة الأساسية؟',
        promptEn: 'Proper gym floor rule after finishing weights:',
        optionsAr: ['إرجاع الطارات والدمبلز لمكانها وتعقيم المقعد', 'سيب الأوزان مرمية في الممر', 'اقفل التكييف'],
        optionsEn: ['Re-rack plates/dumbbells & wipe bench', 'Leave plates in walkway', 'Turn off AC'],
        correctIdx: 0,
      },
    ];
  }

  if (kind === 'medical') {
    return [
      {
        id: 't1',
        promptAr: 'مريض بيعاني من سخونية وكحة — الخطوة الصح؟',
        promptEn: 'Patient presents with fever and cough. Best first step?',
        optionsAr: ['تسجيل البيانات وسؤاله عن الحساسية وتوجيهه للطبيب', 'إعطاء مضاد حيوي عشوائي', 'رفض استقباله'],
        optionsEn: ['Log intake, check allergies, refer to doctor', 'Give random antibiotics', 'Turn them away'],
        correctIdx: 0,
      },
      {
        id: 't2',
        promptAr: 'إيه القاعدة الأولى في ترتيب الأدوية على الرفوف؟',
        promptEn: 'Primary rule when organizing medicine shelves:',
        optionsAr: ['التنظيم حسب الاسم وتاريخ الصلاحية بعيداً عن الحرارة', 'خلط الأدوية مع المنظفات', 'وضعها في الشمس'],
        optionsEn: ['Sort by label & expiry away from heat', 'Mix with cleaners', 'Keep in sunlight'],
        correctIdx: 0,
      },
      {
        id: 't3',
        promptAr: 'التعقيم الدوري لأدوات الفحص يحمي من إيه؟',
        promptEn: 'Routine sanitization protects patients from:',
        optionsAr: ['العدوى وانتقال الجراثيم', 'ارتفاع الإيجار', 'انقطاع الإنترنت'],
        optionsEn: ['Cross-infection & germs', 'Higher rent', 'Slow internet'],
        correctIdx: 0,
      },
    ];
  }

  if (kind === 'bank') {
    return [
      {
        id: 't1',
        promptAr: `عميل أودع ${a * 20} ج.م وجاله تحويل ${b * 10} ج.م. صافي الإضافة؟`,
        promptEn: `Client deposited ${a * 20} EGP and received ${b * 10} EGP. Net added?`,
        optionsAr: [`${a * 20 + b * 10} ج.م`, `${a * 20 + b * 10 + 200} ج.م`, `${Math.max(50, a * 20 - b * 10)} ج.م`],
        optionsEn: [`${a * 20 + b * 10} EGP`, `${a * 20 + b * 10 + 200} EGP`, `${Math.max(50, a * 20 - b * 10)} EGP`],
        correctIdx: 0,
      },
      {
        id: 't2',
        promptAr: 'عميل قالك إن بطاقته ضاعت — أول إجراء أمني؟',
        promptEn: 'Client reports a lost debit card. First security action?',
        optionsAr: ['تجميد البطاقة فوراً لحماية الرصيد', 'إعطاء الرقم السري لشخص تاني', 'الانتظار أسبوع'],
        optionsEn: ['Freeze the card immediately', 'Share PIN with caller', 'Wait a week'],
        correctIdx: 0,
      },
      {
        id: 't3',
        promptAr: 'قبل تنفيذ تحويل بنكي كبير، إيه أهم تحقق؟',
        promptEn: 'Most critical verification before a bank transfer:',
        optionsAr: ['مراجعة رقم الحساب واسم المستفيد والمبلغ بدقة', 'التحويل بسرعة دون مراجعة', 'نسيان الإيصال'],
        optionsEn: ['Double-check account number, name & amount', 'Send blindly', 'Skip receipt'],
        correctIdx: 0,
      },
    ];
  }

  return [
    {
      id: 't1',
      promptAr: `عميل اختار منتجين بـ ${a} و ${b} ج.م. السعر الإجمالي؟`,
      promptEn: `Shopper picked two items (${a} & ${b} EGP). Exact total?`,
      optionsAr: [`${a + b} ج.م`, `${a + b + 20} ج.م`, `${Math.max(5, a + b - 8)} ج.م`],
      optionsEn: [`${a + b} EGP`, `${a + b + 20} EGP`, `${Math.max(5, a + b - 8)} EGP`],
      correctIdx: 0,
    },
    {
      id: 't2',
      promptAr: 'استقبال الزبون بابتسامة ومعرفة احتياجه يساعد في إيه؟',
      promptEn: 'Greeting shoppers warmly and understanding their needs improves:',
      optionsAr: ['ثقة العميل والمبيعات وسمعة المحل', 'خسارة الزبائن', 'تقليل الجودة'],
      optionsEn: ['Customer trust, sales & reputation', 'Lost sales', 'Lower quality'],
      correctIdx: 0,
    },
    {
      id: 't3',
      promptAr: 'عند انتهاء شيفت البيع، لازم تتأكد من إيه؟',
      promptEn: 'At closing time on a retail shift, always verify:',
      optionsAr: ['مطابقة الدرج مع الفواتير وتنظيم المعروضات', 'ترك الباب مفتوحاً', 'رمي الإيصالات'],
      optionsEn: ['Reconcile cash drawer & tidy displays', 'Leave door open', 'Throw receipts away'],
      correctIdx: 0,
    },
  ];
}

/**
 * Generates realistic multi-position openings tailored to every business type in MEFAK.
 */
export function getPositionsForBusiness(biz: BusinessCatalogDef): JobPositionDef[] {
  const hrs = biz.workHoursAr ?? `${biz.openHour}:00 - ${biz.closeHour >= 24 ? '24:00' : `${biz.closeHour}:00`}`;
  const hrsEn = biz.workHoursEn ?? `${biz.openHour}:00 - ${biz.closeHour >= 24 ? '24:00' : `${biz.closeHour}:00`}`;
  const basePay = biz.shiftPayEgp ?? 110;
  const baseRep = biz.minReputation ?? 0;
  const seed = biz.id.length;
  const kind = biz.buildingKind ?? 'shop';

  const makePos = (
    suffix: string,
    titleAr: string,
    titleEn: string,
    descAr: string,
    descEn: string,
    respAr: string[],
    respEn: string[],
    schedule: JobPaySchedule,
    mult: number,
    shiftHours: number,
    reqRep: number,
    reqFit: number,
    reqShifts: number,
    taskKind: Parameters<typeof makeTasks>[0]
  ): JobPositionDef => {
    const shiftPay = Math.round(basePay * mult);
    const salary =
      schedule === 'hourly'
        ? Math.max(25, Math.round(shiftPay / shiftHours))
        : schedule === 'daily'
        ? shiftPay
        : schedule === 'weekly'
        ? shiftPay * 5
        : shiftPay * 22;
    return {
      id: `${biz.id}__${suffix}`,
      businessId: biz.id,
      titleAr,
      titleEn,
      descAr,
      descEn,
      responsibilitiesAr: respAr,
      responsibilitiesEn: respEn,
      workHoursAr: hrs,
      workHoursEn: hrsEn,
      shiftDurationHours: shiftHours,
      paySchedule: schedule,
      salaryEgp: salary,
      shiftPayEgp: shiftPay,
      requirements: {
        minReputation: reqRep,
        minFitness: reqFit,
        minShifts: reqShifts,
      },
      tasks: makeTasks(taskKind, seed + suffix.length),
    };
  };

  if (kind === 'supermarket' || biz.category === 'food' && biz.interiorType === 'supermarket') {
    return [
      makePos('cashier', 'كاشير سوبرماركت', 'Cashier', 'إدارة نقطة البيع وتحصيل الحسابات بدقة.', 'Operate checkout register & process customer bills.', ['مسح المنتجات وإصدار الفاتورة', 'مطابقة الدرج آخر الوردية'], ['Scan items & issue receipts', 'Balance register at close'], 'daily', 1.0, 4, baseRep, 0, 0, 'supermarket'),
      makePos('shelf', 'منظم أرفف وممرات', 'Shelf Organizer', 'ترتيب البضائع ومراجعة الصلاحيات (FIFO).', 'Restock aisles and rotate expiry dates (FIFO).', ['تنظيم الأرفف والأسعار', 'فحص المنتجات القريبة الانتهاء'], ['Face shelves & price tags', 'Check expiring stock'], 'hourly', 0.85, 3, 0, 12, 0, 'supermarket'),
      makePos('stockroom', 'عامل مخزن وتوريد', 'Stockroom Worker', 'استلام الشحنات وتنظيم المخزن الداخلي.', 'Receive deliveries and organize backroom inventory.', ['تفريغ الكراتين', 'تسجيل النواقص'], ['Unload crates', 'Log low stock'], 'weekly', 1.1, 4, 0, 16, 0, 'supermarket'),
      makePos('delivery', 'مندوب توصيل طلبات', 'Delivery Driver', 'توصيل طلبات السوبرماركت لأحياء الإسماعيلية.', 'Deliver grocery orders across Ismailia neighborhoods.', ['تجميع الطلبات', 'توصيل سريع وأمين'], ['Pick orders', 'Deliver safely on time'], 'daily', 1.15, 4, 2, 14, 1, 'supermarket'),
      makePos('asst_mgr', 'مساعد مدير فرع', 'Assistant Manager', 'الإشراف على الموظفين والجرد اليومي.', 'Supervise staff shifts and daily inventory audits.', ['توزيع المهام', 'حل شكاوى العملاء'], ['Assign floor tasks', 'Resolve shopper issues'], 'monthly', 1.65, 5, Math.max(8, baseRep + 5), 14, 4, 'supermarket'),
    ];
  }

  if (kind === 'restaurant' || kind === 'cafe' || kind === 'bakery' || biz.interiorType === 'restaurant') {
    return [
      makePos('waiter', 'ويتر / صالة خدمة', 'Waiter / Server', 'استقبال الزبائن وأخذ وتقديم الطلبات.', 'Welcome guests, take orders, and serve tables.', ['تنظيم الطاولات', 'خدمة العملاء بسرعة ولطف'], ['Set tables', 'Serve guests promptly'], 'daily', 0.95, 4, 0, 12, 0, 'food'),
      makePos('cashier', 'كاشير مطعم / كافيه', 'Cashier', 'تسجيل طلبات التيك أواي وتحصيل الفواتير.', 'Manage counter orders and payments.', ['تأكيد الطلبات', 'تسليم الفواتير'], ['Confirm tickets', 'Handle cash/card bills'], 'daily', 1.0, 4, baseRep, 0, 0, 'food'),
      makePos('kitchen_asst', 'مساعد مطبخ وتجهيز', 'Kitchen Assistant', 'تجهيز المكونات وتنظيم محطات الطبخ.', 'Prep ingredients and maintain clean cooking stations.', ['تقطيع وتجهيز الخضار', 'الحفاظ على نظافة المطبخ'], ['Prep fresh ingredients', 'Keep stations spotless'], 'hourly', 0.9, 4, 0, 14, 0, 'food'),
      makePos('cook', 'شيف / طباخ رئيسي', 'Cook / Chef', 'إعداد الأطباق المصرية ومراقبة جودة الطعم.', 'Cook Egyptian dishes and supervise plate quality.', ['ضبط تسوية الوجبات', 'مراجعة كل طلب قبل خروجه'], ['Maintain dish quality', 'Approve outgoing plates'], 'weekly', 1.45, 5, Math.max(6, baseRep + 4), 16, 3, 'food'),
      makePos('delivery', 'طيار توصيل وجبات', 'Delivery Rider', 'توصيل الطلبات الساخنة للعملاء.', 'Deliver hot meal orders quickly to customers.', ['تأكد من سلامة الأكياس', 'الالتزام بالمواعيد'], ['Check bags sealed', 'Meet delivery ETA'], 'daily', 1.15, 3, 2, 14, 1, 'food'),
    ];
  }

  if (kind === 'workshop' || biz.category === 'industrial' || biz.category === 'vehicles') {
    const isAuto = biz.category === 'vehicles' || biz.jobRole === 'mechanic';
    if (isAuto) {
      return [
        makePos('mech_asst', 'مساعد ميكانيكي', 'Mechanic Assistant', 'المساعدة في فك وتركيب القطع وفحص السيارات.', 'Assist with diagnostics, lifting, and basic repairs.', ['تجهيز العدة', 'فحص الزيوت والمياه'], ['Prep tools', 'Check fluids & coolant'], 'daily', 1.1, 4, baseRep, 15, 0, 'auto'),
        makePos('tire_tech', 'فني كاوتش وترصيص', 'Tire Technician', 'تغيير وإصلاح إطارات السيارات والموتوسيكلات.', 'Patch, rotate, and balance vehicle tires.', ['فحص ضغط الهواء', 'تركيب الصواميل بعزم صحيح'], ['Check PSI levels', 'Torque lugs safely'], 'daily', 1.05, 4, 0, 16, 0, 'auto'),
        makePos('car_wash', 'مسؤول غسيل وعناية', 'Car Wash Worker', 'غسيل وتلميع السيارات وتنظيف الصالون.', 'Exterior wash, waxing, and interior detailing.', ['غسيل دقيق بدون خدوش', 'تنشيف وتلميع الزجاج'], ['Scratch-free wash', 'Detail glass & mats'], 'hourly', 0.85, 3, 0, 12, 0, 'auto'),
      ];
    }
    return [
      makePos('repair_tech', 'فني صيانة إلكترونيات', 'Repair Technician', 'تشخيص وإصلاح الأعطال باستخدام الأفوميتر والكاوية.', 'Diagnose and fix hardware faults using tools & multimeter.', ['اختبار الدوائر الكهربائية', 'استبدال القطع التالفة'], ['Probe PCB circuits', 'Swap faulty components'], 'weekly', 1.5, 5, Math.max(5, baseRep + 3), 0, 2, 'electronics'),
      makePos('asst_tech', 'مساعد فني ورشة', 'Assistant Technician', 'فك الأجهزة وتنظيم المسامير واختبار الباور.', 'Open devices, sort screws, and verify basic repairs.', ['استخدام المفكات بدقة', 'ترتيب قطع الغيار'], ['Use screwdrivers cleanly', 'Organize spare parts'], 'daily', 1.0, 4, 0, 0, 0, 'electronics'),
      makePos('reception', 'موظف استقبال وتسليم', 'Receptionist', 'استقبال أجهزة العملاء وتسجيل تذاكر الأعطال.', 'Log customer devices and manage pickup tickets.', ['كتابة وصف العطل', 'متابعة العملاء'], ['Record fault tickets', 'Update customers'], 'daily', 0.9, 4, 0, 0, 0, 'electronics'),
    ];
  }

  if (biz.category === 'electronics') {
    return [
      makePos('sales', 'موظف مبيعات إلكترونيات', 'Sales Assistant', 'شرح مواصفات الهواتف واللابتوبات للعملاء.', 'Guide shoppers through phones, PCs, and accessories.', ['عرض المواصفات بوضوح', 'إتمام الفاتورة'], ['Explain device specs', 'Complete checkout'], 'daily', 1.05, 4, 0, 0, 0, 'electronics'),
      makePos('tech', 'فني صيانة وفحص', 'Technician', 'فحص الأجهزة المرتجعة وتنفيذ صيانة سريعة.', 'Inspect returns and run quick diagnostics.', ['فحص الشاشات والبطاريات', 'اختبار قبل التسليم'], ['Test screens & batteries', 'QA before handoff'], 'weekly', 1.45, 5, Math.max(5, baseRep + 3), 0, 2, 'electronics'),
      makePos('inv', 'أمين جرد ومخزون', 'Inventory Clerk', 'مراجعة السيريال والكميات بالمخزن.', 'Track serial numbers and stock quantities.', ['تحديث كشف المخزون', 'ترتيب الإكسسوارات'], ['Log serial stock', 'Sort accessories'], 'daily', 0.95, 4, 0, 0, 0, 'electronics'),
    ];
  }

  if (kind === 'gym' || kind === 'sports') {
    return [
      makePos('reception', 'موظف استقبال واشتراكات', 'Gym Receptionist', 'تجديد الاشتراكات والتأكد من صلاحية العضويات.', 'Manage memberships and verify active passes at entry.', ['تسجيل العضويات الجديدة', 'تذكير الأعضاء بالتجديد'], ['Issue new passes', 'Notify expiring members'], 'daily', 1.0, 4, 0, 0, 0, 'gym'),
      makePos('trainer', 'مساعد مدرب لياقة', 'Trainer Assistant', 'مساعدة المتدربين في الإحماء وتكنيك الأجهزة.', 'Assist members with warm-ups and safe machine form.', ['توجيه المبتدئين', 'تأمين الأوزان الحرة'], ['Coach safe form', 'Spot free weights'], 'weekly', 1.45, 4, Math.max(4, baseRep), 20, 1, 'gym'),
      makePos('cleaner', 'مسؤول نظافة وتعقيم صالة', 'Floor Attendant', 'تعقيم الأجهزة وإرجاع الأوزان لمكانها.', 'Sanitize equipment pads and re-rack plates.', ['تعقيم المقاعد', 'تنظيم الدمبلز'], ['Wipe down benches', 'Re-rack dumbbells'], 'hourly', 0.85, 3, 0, 12, 0, 'gym'),
    ];
  }

  if (kind === 'bank') {
    return [
      makePos('teller', 'صراف بنكي (Teller)', 'Bank Teller', 'تنفيذ الإيداع والسحب والتحويلات بأمان.', 'Process deposits, withdrawals, and transfers accurately.', ['التحقق من الهوية', 'مطابقة الرصيد النقدي'], ['Verify IDs', 'Balance cash drawer'], 'monthly', 1.55, 5, Math.max(8, baseRep), 0, 2, 'bank'),
      makePos('reception', 'استقبال وخدمة عملاء', 'Receptionist', 'تنظيم انتظار العملاء ومساعدتهم في البطاقات.', 'Greet clients and help with card & ATM inquiries.', ['توجيه العملاء', 'تجميد البطاقات المفقودة'], ['Route clients', 'Assist lost card reports'], 'daily', 1.05, 4, baseRep, 0, 0, 'bank'),
    ];
  }

  if (kind === 'hospital' || kind === 'clinic' || kind === 'pharmacy' || kind === 'lab') {
    return [
      makePos('reception', 'استقبال وملفات مرضى', 'Medical Receptionist', 'تنظيم مواعيد الكشف وتوجيه المرضى.', 'Schedule visits and direct patients cleanly.', ['تسجيل بيانات الحجز', 'الرد على الاستفسارات'], ['Book intake slots', 'Answer inquiries'], 'daily', 1.0, 4, baseRep, 0, 0, 'medical'),
      makePos('assistant', 'مساعد صيدلي / عيادة', 'Clinical Assistant', 'تنظيم الأدوية والمستلزمات وتعقيم الأدوات.', 'Organize pharmacy stock and assist care prep.', ['مراجعة تواريخ الصلاحية', 'تجهيز أدوات الفحص'], ['Audit expiry dates', 'Prep exam supplies'], 'weekly', 1.35, 5, Math.max(4, baseRep), 0, 1, 'medical'),
    ];
  }

  return [
    makePos('reception', 'موظف استقبال', 'Receptionist', 'استقبال العملاء وتوجيههم داخل المكان.', 'Welcome visitors and handle front-desk inquiries.', ['استقبال لائق', 'تنظيم المواعيد'], ['Warm greeting', 'Manage schedules'], 'daily', 0.95, 4, 0, 0, 0, 'retail'),
    makePos('sales', 'موظف مبيعات', 'Salesperson', 'عرض المنتجات وإتمام عمليات البيع.', 'Assist shoppers and close daily sales.', ['شرح الأسعار والعروض', 'تحصيل المدفوعات'], ['Explain offers', 'Collect payments'], 'daily', 1.05, 4, baseRep, 0, 0, 'retail'),
    makePos('cleaner', 'عامل نظافة وتنظيم', 'Cleaner', 'الحفاظ على نظافة وترتيب المحل.', 'Keep floors, shelves, and glass spotless.', ['تنظيف الصالة', 'تعقيم الأسطح'], ['Clean floor', 'Sanitize counters'], 'hourly', 0.8, 3, 0, 10, 0, 'retail'),
    makePos('warehouse', 'مسؤول مخزن', 'Warehouse Worker', 'استلام وترتيب البضاعة داخل المخزن.', 'Receive and organize stockroom goods.', ['جرد الكميات', 'ترتيب الكراتين'], ['Count stock', 'Stack boxes safely'], 'weekly', 1.1, 4, 0, 14, 0, 'retail'),
    makePos('manager', 'مدير محل', 'Shop Manager', 'إدارة الفريق والمبيعات اليومية.', 'Lead floor staff, stock, and sales targets.', ['متابعة الورديات', 'التقارير اليومية'], ['Oversee shifts', 'Track daily revenue'], 'monthly', 1.65, 5, Math.max(10, baseRep + 5), 0, 4, 'retail'),
  ];
}
