import { ToolTutorialId } from '../types';

export interface ToolTutorialDef {
  id: ToolTutorialId;
  nameAr: string;
  nameEn: string;
  badgeColor: string;
  whatAr: string;
  whatEn: string;
  whenAr: string;
  whenEn: string;
  stepsAr: string[];
  stepsEn: string[];
}

export const TOOL_TUTORIALS: ToolTutorialDef[] = [
  {
    id: 'flathead',
    nameAr: 'مفك عادة (مشقوق)',
    nameEn: 'Flathead Screwdriver',
    badgeColor: '#f59e0b',
    whatAr: 'مفك بسن مفلطح رفيع لرفع الأغطية البلاستيك والكلبسات والمسامير المشقوقة.',
    whatEn: 'A flat-tipped driver for slotted screws and gently prying plastic clips.',
    whenAr: 'تستخدمه لما تفتح غطاء ظهر أو ترفع حافة بلاستيك من غير ما تكسرها.',
    whenEn: 'Use when opening snap-fit casings or loosening slotted fasteners.',
    stepsAr: [
      'امسك الجهاز ثابت على المات المطاط.',
      'حط سن المفك في الفتحة أو الشق بهدوء.',
      'لف عكس عقارب الساعة لفك المسمار أو ارفع بالراحة.',
    ],
    stepsEn: [
      'Hold the device steady on the anti-static mat.',
      'Seat the flat tip squarely inside the slot.',
      'Turn counter-clockwise or gently pry without forcing.',
    ],
  },
  {
    id: 'phillips',
    nameAr: 'مفك صليبة',
    nameEn: 'Phillips Screwdriver',
    badgeColor: '#eab308',
    whatAr: 'الأساس في تصليح الراديو والإلكترونيات — سن على شكل علامة (+) يمسك المسمار كويس.',
    whatEn: 'The main electronics driver with a cross-shaped tip that resists slipping.',
    whenAr: 'لفك وربط مسامير الغطاء الخلفي وتثبيت البوردة.',
    whenEn: 'Use for all 4 back-cover screws and internal PCB mounting screws.',
    stepsAr: [
      'اختار المفك من شريط العدد تحت.',
      'اضغط على كل مسمار لحد ما يفك ويدخل طبق المسامير المغناطيسي.',
      'عند التقفيل اربطهم تاني بعد ما تقفل الغطاء.',
    ],
    stepsEn: [
      'Pick the Screwdriver from the bottom workbench dock.',
      'Click each screw so it backs out cleanly into the magnetic tray.',
      'Reinstall the cover first, then tighten all screws back in.',
    ],
  },
  {
    id: 'pliers',
    nameAr: 'زرادية إلكترونيات',
    nameEn: 'Precision Pliers',
    badgeColor: '#64748b',
    whatAr: 'بوز رفيع لمسك وفصل الأسلاك الملحومة أو الكلبسات المعدنية بأمان.',
    whatEn: 'Fine-nose pliers designed to grip and pull wires safely without tearing insulation.',
    whenAr: 'قبل ما تسحب البطارية أو السماعة أو البوردة عشان الأسلاك متتقطعش.',
    whenEn: 'Use BEFORE lifting the battery, speaker, or PCB so wires stay intact.',
    stepsAr: [
      'افتح الغطاء الخلفي الأول.',
      'اضغط بالزرادية على السلك الأحمر والأسود والأصفر لفصلهم.',
      'بعد التصليح وصّل كل سلك مكانه تاني.',
    ],
    stepsEn: [
      'Open the back cover first.',
      'Click red, black, and yellow wires to disconnect them safely.',
      'Reconnect all wires before closing the device.',
    ],
  },
  {
    id: 'tweezers',
    nameAr: 'ملقط دقيق للبوردات',
    nameEn: 'ESD Tweezers',
    badgeColor: '#06b6d4',
    whatAr: 'ملقط مضاد للكهربا الاستاتيكية لرفع المكثفات والقطع الصغيرة جداً.',
    whatEn: 'Anti-static fine tweezers for holding small capacitors and SMD parts.',
    whenAr: 'عند تثبيت مكثف أو مقاومة جديدة قبل ما تلمسها بالكاوية.',
    whenEn: 'Use when aligning replacement parts on the circuit board.',
    stepsAr: [
      'امسك القطعة من جنبها المعدني برفق.',
      'حطّها فوق مكانها على البوردة الخضراء.',
      'تأكد من القطب الموجب والسالب قبل اللحام.',
    ],
    stepsEn: [
      'Grip the component gently by its body or lead.',
      'Position it directly over the PCB solder pads.',
      'Double-check polarity (+/-) before soldering.',
    ],
  },
  {
    id: 'multimeter',
    nameAr: 'أفوميتر ديجيتال',
    nameEn: 'Digital Multimeter',
    badgeColor: '#22c55e',
    whatAr: 'جهاز القياس الذكي اللي بيقولك القطعة شغالة ولا عاملة قفلة (SHORT).',
    whatEn: 'Diagnostic meter that reads voltage, continuity, and capacitor health.',
    whenAr: 'دايماً اختبر المكثف قبل ما تغيّره وبعد ما تلحمه!',
    whenEn: 'Always test faulty components BEFORE and AFTER replacing them.',
    stepsAr: [
      'اختار الأفوميتر من شريط العدد.',
      'اضغط على المكثف عشان تقيس حالته على الشاشة الخضرا (DMM).',
      'لو قراية 0.0 µF SHORT يبقى لازم يتغيّر فوراً.',
    ],
    stepsEn: [
      'Select the Multimeter tool.',
      'Probe the capacitor to read live health on the green DMM screen.',
      'If it reads 0.0 µF SHORT, replace it immediately.',
    ],
  },
  {
    id: 'soldering',
    nameAr: 'كاوية لحام 60 وات',
    nameEn: 'Soldering Iron (60W)',
    badgeColor: '#ea580c',
    whatAr: 'كاوية سخنة بتسيّح القصدير عشان تفك القطعة البايظة وتلحم الجديدة بثبات.',
    whatEn: 'Heated precision iron that melts solder to swap faulty PCB parts.',
    whenAr: 'بعد ما تتأكد بالأفوميتر ومعاك مكثف جديد في الشنطة.',
    whenEn: 'Use after diagnosing the fault and ensuring you have a spare capacitor.',
    stepsAr: [
      'اتأكد إن معاك مكثف جديد في الشنطة (×1 على الأقل).',
      'اختار الكاوية واضغط على المكثف البايظ لتغييره.',
      'بعد اللحام جرّب الباور قبل ما تسلم الجهاز للزبون.',
    ],
    stepsEn: [
      'Verify you carry at least one replacement capacitor.',
      'Select Soldering Iron and click the faulty capacitor.',
      'Reassemble and test power before delivering to the customer.',
    ],
  },
  {
    id: 'parts_tray',
    nameAr: 'طبق المسامير المغناطيسي',
    nameEn: 'Magnetic Parts Tray',
    badgeColor: '#a855f7',
    whatAr: 'طبق ستانلس ممغنط بيحفظ المسامير والقطع الصغيرة عشان ما تضيعش على التربيزة.',
    whatEn: 'Stainless magnetic dish that keeps removed screws organized and safe.',
    whenAr: 'كل ما تفك مسمار بيتحفظ أوتوماتيك هنا لحد ما تقفل الجهاز.',
    whenEn: 'Every removed screw rests securely here until reassembly.',
    stepsAr: [
      'راجع الطبق دايماً قبل ما تسلّم الجهاز.',
      'لو لسه فيه مسمار جواه يبقى لسه محتاج يتربط مكانه.',
      'لما الطبق يفضى والراديو ينور يبقى الشغل متقفّل صح.',
    ],
    stepsEn: [
      'Check the magnetic tray before handing a device back.',
      'Any screw still inside needs to be reinstalled.',
      'An empty tray + working power test means a perfect repair.',
    ],
  },
];
