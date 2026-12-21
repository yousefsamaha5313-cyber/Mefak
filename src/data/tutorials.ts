import { RadioRepairState, RepairPartId, RepairTool, ToolTutorialId } from '../types';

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

export interface FirstRepairTutorialStep {
  id: string;
  stepNumber: number;
  totalSteps: number;
  titleAr: string;
  titleEn: string;
  instructionAr: string;
  instructionEn: string;
  toolTipAr: string;
  toolTipEn: string;
  voiceAr: string;
  voiceEn: string;
  demoActionAr: string;
  demoActionEn: string;
  requiredTool?: RepairTool;
  highlightButton?: 'flip' | 'power_test' | 'deliver';
  targetParts: RepairPartId[];
}

/**
 * Returns the current mandatory guided step for the player's VERY FIRST repair mission only.
 * Each step waits for the player to perform the real action on the 3D radio before advancing.
 */
export function getFirstRepairTutorialStep(
  r: RadioRepairState,
  activeTool: RepairTool,
  hasInspectedBack: boolean
): FirstRepairTutorialStep {
  const totalSteps = 11;
  const remainingRemoveScrews = ([0, 1, 2, 3] as const)
    .filter((i) => !r.screwsRemoved[i])
    .map((i) => `screw_${i}` as RepairPartId);
  const remainingInsertScrews = ([0, 1, 2, 3] as const)
    .filter((i) => r.screwsRemoved[i])
    .map((i) => `screw_${i}` as RepairPartId);
  const wiresToDisconnect: RepairPartId[] = [];
  if (!r.wiresDisconnected.red) wiresToDisconnect.push('wire_red');
  if (!r.wiresDisconnected.black) wiresToDisconnect.push('wire_black');
  if (!r.wiresDisconnected.yellow) wiresToDisconnect.push('wire_yellow');
  const wiresToReconnect: RepairPartId[] = [];
  if (r.wiresDisconnected.red) wiresToReconnect.push('wire_red');
  if (r.wiresDisconnected.black) wiresToReconnect.push('wire_black');
  if (r.wiresDisconnected.yellow) wiresToReconnect.push('wire_yellow');

  // 1. Inspect the device (flip to back)
  if (!hasInspectedBack && remainingRemoveScrews.length === 4 && !r.backCoverRemoved && !r.capacitorReplaced) {
    return {
      id: 'inspect_back',
      stepNumber: 1,
      totalSteps,
      titleAr: 'فحص الراديو',
      titleEn: 'Inspect the Device',
      instructionAr: 'الأول لازم نفحص الراديو من ورا عشان نشوف المسامير والغطاء. اضغط على زرار "لف الجهاز".',
      instructionEn: 'First inspect the back of the radio to check its screws and cover. Click "Flip Radio".',
      toolTipAr: 'تقدر تلف الكاميرا بالسحب على الشاشة، وزرار "لف الجهاز" بيلفهولك بضغطة واحدة.',
      toolTipEn: 'Drag to orbit the camera, or press "Flip Radio" to view the rear panel immediately.',
      voiceAr: 'أهلاً بيك في أول تصليح ليك يا معلم! الأول لف الراديو عشان نفحصه من ورا ونشوف المسامير.',
      voiceEn: 'Welcome to your first repair! Start by flipping the radio to inspect the back panel.',
      demoActionAr: 'اضغط "لف الجهاز"',
      demoActionEn: 'Tap "Flip Radio"',
      highlightButton: 'flip',
      targetParts: ['screw_0', 'screw_1', 'screw_2', 'screw_3'],
    };
  }

  // 2. Remove 4 screws with screwdriver
  if (!r.capacitorReplaced && remainingRemoveScrews.length > 0 && !r.backCoverRemoved) {
    const needTool = activeTool !== 'screwdriver' && activeTool !== 'flathead';
    return {
      id: 'remove_screws',
      stepNumber: 2,
      totalSteps,
      titleAr: 'فك المسامير (المفك)',
      titleEn: 'Remove the Screws',
      instructionAr: needTool
        ? 'اختار "مفك صليبة" من شريط العدد تحت عشان تفك بيه الـ 4 مسامير.'
        : `تمام! اضغط على الـ ${remainingRemoveScrews.length} مسامير المضيئين على ضهر الراديو لفكهم.`,
      instructionEn: needTool
        ? 'Select the Screwdriver from the bottom dock to remove the 4 back screws.'
        : `Great! Click the ${remainingRemoveScrews.length} highlighted screw(s) to back them out.`,
      toolTipAr: 'المفك الصليبة بيمسك المسامير كويس ومن غير ما يبوظ راس المسمار، وكل مسمار بيتحفظ في الطبق المغناطيسي.',
      toolTipEn: 'The Phillips screwdriver grips screws cleanly and stores each one in the magnetic tray.',
      voiceAr: needTool
        ? 'اختار المفك من تحت الأول عشان نفك الأربع مسامير بتوع الغطاء.'
        : 'ممتاز، دوس على كل مسمار بينور عشان تفكه.',
      voiceEn: needTool
        ? 'Pick the screwdriver below to loosen the four back screws.'
        : 'Nice! Tap each glowing screw to remove it.',
      requiredTool: 'screwdriver',
      demoActionAr: needTool ? 'اختار "مفك صليبة"' : 'دوس على المسامير المضيئة',
      demoActionEn: needTool ? 'Select Screwdriver' : 'Click glowing screws',
      targetParts: remainingRemoveScrews,
    };
  }

  // 3. Remove back cover with hand
  if (!r.capacitorReplaced && !r.backCoverRemoved) {
    const needTool = activeTool !== 'hand';
    return {
      id: 'remove_cover',
      stepNumber: 3,
      totalSteps,
      titleAr: 'رفع الغطاء الخلفي (اليد)',
      titleEn: 'Lift the Back Cover',
      instructionAr: needTool
        ? 'دلوقتي اختار أداة "اليد" من تحت عشان تشيل الغطاء الخلفي بهدوء.'
        : 'اضغط على الغطاء الخلفي المضيء عشان تكشف البوردة والسماعة.',
      instructionEn: needTool
        ? 'Switch to the Hand tool below to safely lift off the back cover.'
        : 'Click the highlighted back cover to expose the PCB and speaker.',
      toolTipAr: 'أداة "اليد" بنستخدمها لرفع وتركيب الأغطية والقطع الكبيرة من غير خدش.',
      toolTipEn: 'Use the Hand tool to lift and reinstall covers or larger panels cleanly.',
      voiceAr: needTool
        ? 'برافو! اختار أداة اليد عشان نرفع الغطاء الخلفي.'
        : 'دوس على الغطاء الخلفي عشان يطلع وتبان البوردة جوه.',
      voiceEn: needTool
        ? 'Great job! Choose the Hand tool to lift the back cover.'
        : 'Click the glowing back cover to reveal the circuit board.',
      requiredTool: 'hand',
      demoActionAr: needTool ? 'اختار "اليد"' : 'دوس على الغطاء الخلفي',
      demoActionEn: needTool ? 'Select Hand' : 'Click back cover',
      targetParts: ['back_cover'],
    };
  }

  // 4. Disconnect all 3 wires with pliers
  if (!r.capacitorReplaced && wiresToDisconnect.length > 0 && !r.testedWithMultimeter) {
    const needTool = activeTool !== 'pliers' && activeTool !== 'tweezers' && activeTool !== 'soldering';
    return {
      id: 'disconnect_wires',
      stepNumber: 4,
      totalSteps,
      titleAr: 'فصل الأسلاك (الزرادية)',
      titleEn: 'Disconnect the Wires',
      instructionAr: needTool
        ? 'قبل ما تقيس أو تشتغل، اختار "الزرادية" من تحت عشان تفصل الأسلاك التلاتة بأمان.'
        : `اضغط على الأسلاك المضيئة (${wiresToDisconnect.length} متبقي: أحمر، أسود، أصفر) عشان تفصلهم.`,
      instructionEn: needTool
        ? 'Select Pliers below to safely disconnect all 3 wires before servicing the PCB.'
        : `Click the glowing wires (${wiresToDisconnect.length} left) to disconnect them safely.`,
      toolTipAr: 'الزرادية بوزها رفيع وبتفصل الأسلاك من غير ما تقطع العزل أو تبوظ أطراف البوردة.',
      toolTipEn: 'Precision pliers grip wire connectors cleanly without tearing insulation or pads.',
      voiceAr: needTool
        ? 'اختار الزرادية من الشريط عشان نفصل التلات أسلاك، الأحمر والأسود والأصفر، بأمان.'
        : 'دوس على كل سلك بينور عشان تفصله.',
      voiceEn: needTool
        ? 'Pick the pliers to disconnect the red, black, and yellow wires safely.'
        : 'Click each glowing wire to disconnect it.',
      requiredTool: 'pliers',
      demoActionAr: needTool ? 'اختار "الزرادية"' : 'دوس على الأسلاك التلاتة',
      demoActionEn: needTool ? 'Select Pliers' : 'Click glowing wires',
      targetParts: wiresToDisconnect,
    };
  }

  // 5. Diagnose faulty capacitor with multimeter
  if (!r.capacitorReplaced && !r.testedWithMultimeter) {
    const needTool = activeTool !== 'multimeter';
    return {
      id: 'diagnose_multimeter',
      stepNumber: 5,
      totalSteps,
      titleAr: 'تشخيص العطل (الأفوميتر)',
      titleEn: 'Diagnose with Multimeter',
      instructionAr: needTool
        ? 'قبل ما تغيّر أي قطعة، لازم نتأكد! اختار "الأفوميتر" من تحت.'
        : 'اضغط على المكثف الكبير المضيء على البوردة عشان تشوف قرايته على شاشة DMM.',
      instructionEn: needTool
        ? 'Always test before replacing! Select the Digital Multimeter below.'
        : 'Probe the glowing capacitor on the PCB to check its reading on the DMM screen.',
      toolTipAr: 'الأفوميتر بيقيس المكثفات والفولت؛ لو كتب 0.0 µF SHORT يبقى المكثف عامل قفلة ولازم يتغيّر.',
      toolTipEn: 'The multimeter tests component health; 0.0 µF SHORT confirms a blown capacitor.',
      voiceAr: needTool
        ? 'دلوقتي وقت التشخيص. اختار الأفوميتر عشان نقيس المكثف ونتأكد من العطل.'
        : 'دوس على المكثف المضيء عشان نقيسه ونشوف الشاشة الخضرا فوق.',
      voiceEn: needTool
        ? 'Time to diagnose. Select the multimeter to test the capacitor.'
        : 'Tap the glowing capacitor to measure it on the DMM display.',
      requiredTool: 'multimeter',
      demoActionAr: needTool ? 'اختار "الأفوميتر"' : 'قيس المكثف المضيء',
      demoActionEn: needTool ? 'Select Multimeter' : 'Probe glowing capacitor',
      targetParts: ['capacitor'],
    };
  }

  // 6. Replace capacitor with soldering iron (or part tool)
  if (!r.capacitorReplaced) {
    const needTool = activeTool !== 'soldering' && activeTool !== 'part';
    return {
      id: 'replace_capacitor',
      stepNumber: 6,
      totalSteps,
      titleAr: 'تغيير المكثف (كاوية اللحام)',
      titleEn: 'Replace the Capacitor',
      instructionAr: needTool
        ? 'العطل اتأكد! اختار "كاوية اللحام" (أو "مكثف جديد") من تحت عشان تركّب البديل.'
        : 'اضغط على المكثف البايظ المضيء لفكه ولحام المكثف الجديد مكانه.',
      instructionEn: needTool
        ? 'Fault confirmed! Select the Soldering Iron (or Spare Part) below.'
        : 'Click the glowing shorted capacitor to desolder and install the new one.',
      toolTipAr: 'كاوية اللحام بتسخّن القصدير وتستبدل المكثف البايظ بالمكثف الجديد من شنطتك.',
      toolTipEn: 'The soldering iron melts old solder and seats the replacement capacitor from your inventory.',
      voiceAr: needTool
        ? 'المكثف بايظ وعامل قفلة! اختار كاوية اللحام من تحت عشان نغيّره بواحد جديد.'
        : 'دوس على المكثف البايظ عشان تلحم الجديد مكانه.',
      voiceEn: needTool
        ? 'Confirmed short! Pick the soldering iron to replace the capacitor.'
        : 'Click the faulty capacitor to solder the new one in place.',
      requiredTool: 'soldering',
      demoActionAr: needTool ? 'اختار "كاوية لحام"' : 'دوس على المكثف لِلَحمه',
      demoActionEn: needTool ? 'Select Soldering Iron' : 'Solder capacitor',
      targetParts: ['capacitor'],
    };
  }

  // 7. Reconnect all 3 wires
  if (wiresToReconnect.length > 0) {
    const needTool = activeTool !== 'pliers' && activeTool !== 'tweezers' && activeTool !== 'soldering';
    return {
      id: 'reconnect_wires',
      stepNumber: 7,
      totalSteps,
      titleAr: 'توصيل الأسلاك تاني',
      titleEn: 'Reconnect the Wires',
      instructionAr: needTool
        ? 'عاش يا بطل! دلوقتي نبدأ التقفيل. اختار "الزرادية" عشان توصل الأسلاك التلاتة تاني.'
        : `دوس على الأسلاك المفصولة (${wiresToReconnect.length} متبقي) عشان ترجّعهم مكانهم.`,
      instructionEn: needTool
        ? 'Awesome! Time to reassemble. Select Pliers to reconnect the wires.'
        : `Click the remaining disconnected wire(s) (${wiresToReconnect.length} left).`,
      toolTipAr: 'تأكد إن كل سلك راكب مكانه قبل ما تقفل الغطاء عشان الراديو يشتغل صح.',
      toolTipEn: 'Every wire must be reconnected securely before closing the casing.',
      voiceAr: needTool
        ? 'الله ينور! اختار الزرادية عشان نرجّع الأسلاك مكانها.'
        : 'دوس على كل سلك بينور عشان نوصّله تاني.',
      voiceEn: needTool
        ? 'Great work! Select pliers to reconnect each wire.'
        : 'Tap each glowing wire to reconnect it.',
      requiredTool: 'pliers',
      demoActionAr: needTool ? 'اختار "الزرادية"' : 'وصّل الأسلاك المضيئة',
      demoActionEn: needTool ? 'Select Pliers' : 'Reconnect wires',
      targetParts: wiresToReconnect,
    };
  }

  // 8. Reinstall back cover
  if (r.backCoverRemoved) {
    const needTool = activeTool !== 'hand';
    return {
      id: 'reinstall_cover',
      stepNumber: 8,
      totalSteps,
      titleAr: 'تركيب الغطاء الخلفي',
      titleEn: 'Reinstall Back Cover',
      instructionAr: needTool
        ? 'اختار أداة "اليد" عشان ترجّع الغطاء الخلفي مكانه.'
        : 'اضغط على الغطاء الخلفي المضيء عشان تقفّله.',
      instructionEn: needTool
        ? 'Switch back to the Hand tool to close the back cover.'
        : 'Click the highlighted back cover to seat it back on the radio.',
      toolTipAr: 'لازم تقفل الغطاء الخلفي قبل ما تربط المسامير.',
      toolTipEn: 'Seat the back cover before tightening the screws.',
      voiceAr: needTool
        ? 'اختار اليد عشان نرجّع الغطاء الخلفي.'
        : 'دوس على الغطاء الخلفي عشان يتقفل مكانه.',
      voiceEn: needTool
        ? 'Pick the Hand tool to close the back cover.'
        : 'Tap the glowing back cover to close it.',
      requiredTool: 'hand',
      demoActionAr: needTool ? 'اختار "اليد"' : 'اقفل الغطاء الخلفي',
      demoActionEn: needTool ? 'Select Hand' : 'Close back cover',
      targetParts: ['back_cover'],
    };
  }

  // 9. Reinstall all 4 screws
  if (remainingInsertScrews.length > 0) {
    const needTool = activeTool !== 'screwdriver' && activeTool !== 'flathead';
    return {
      id: 'tighten_screws',
      stepNumber: 9,
      totalSteps,
      titleAr: 'ربط المسامير',
      titleEn: 'Tighten the Screws',
      instructionAr: needTool
        ? 'اختار "مفك صليبة" عشان تربط الـ 4 مسامير وتثبّت الغطاء.'
        : `دوس على الـ ${remainingInsertScrews.length} مسامير المضيئة عشان تربطهم كويس.`,
      instructionEn: needTool
        ? 'Pick the Screwdriver to tighten all 4 back screws.'
        : `Click the ${remainingInsertScrews.length} highlighted screw(s) to fasten them.`,
      toolTipAr: 'الطبق المغناطيسي لازم يفضى تماماً عشان التقفيل يبقى ممتاز.',
      toolTipEn: 'Reinstall every screw until the magnetic tray is empty.',
      voiceAr: needTool
        ? 'اختار المفك عشان نربط الأربع مسامير تاني.'
        : 'دوس على كل مسمار بينور عشان يتربط مكانه.',
      voiceEn: needTool
        ? 'Pick the screwdriver to tighten the four screws.'
        : 'Click each glowing screw to tighten it.',
      requiredTool: 'screwdriver',
      demoActionAr: needTool ? 'اختار "مفك صليبة"' : 'اربط المسامير المضيئة',
      demoActionEn: needTool ? 'Select Screwdriver' : 'Tighten screws',
      targetParts: remainingInsertScrews,
    };
  }

  // 10. Test power!
  if (!(r.testedPowerOn && r.radioPoweredOn)) {
    return {
      id: 'test_power',
      stepNumber: 10,
      totalSteps,
      titleAr: 'اختبار التشغيل',
      titleEn: 'Test the Radio',
      instructionAr: 'كل حاجة متقفّلة زي الفل! اضغط على زرار "جرّب التشغيل" عشان تتأكد إن الراديو اشتغل.',
      instructionEn: 'Everything is reassembled! Press "Test Power" to verify the radio works.',
      toolTipAr: 'تقدر كمان تلف الراديو وتدوس على زرار الباور الأمامي أو بكرة المحطات.',
      toolTipEn: 'You can also flip the radio around and press the front power switch directly.',
      voiceAr: 'ممتاز يا معلم! دلوقتي اضغط على زرار جرّب التشغيل عشان نتأكد إن الراديو اشتغل بصوت صافي.',
      voiceEn: 'Everything is closed up! Press Test Power to confirm the radio works cleanly.',
      highlightButton: 'power_test',
      demoActionAr: 'اضغط "جرّب التشغيل"',
      demoActionEn: 'Press "Test Power"',
      targetParts: ['power_switch', 'tuning_knob'],
    };
  }

  // 11. Deliver!
  return {
    id: 'deliver',
    stepNumber: 11,
    totalSteps,
    titleAr: 'تسليم الجهاز والقبض',
    titleEn: 'Deliver & Collect Pay',
    instructionAr: 'الراديو نور واشتغل زي الفل! اضغط "سلّم الجهاز واقبض" عشان تخلّص أول تصليح وتكمل شغلك لوحدك.',
    instructionEn: 'The radio works great! Press "Deliver & Get Paid" to finish your guided lesson.',
    toolTipAr: 'من بعد الشغلانة دي هتصلّح كل الأجهزة الجاية لوحدك، والتلميح هيفضل متاح لو طلبته بس.',
    toolTipEn: 'After this job, all future repairs are unguided — hints stay optional whenever you ask.',
    voiceAr: 'الله ينور عليك! الراديو اشتغل تمام. اضغط سلّم الجهاز واقبض، وبعد كده هتبقى أسطى مستقل وتصلّح لوحدك!',
    voiceEn: 'Awesome job! Deliver the radio to collect your pay. Every future mission is yours to solve independently!',
    highlightButton: 'deliver',
    demoActionAr: 'اضغط "سلّم الجهاز واقبض"',
    demoActionEn: 'Press "Deliver & Get Paid"',
    targetParts: [],
  };
}
