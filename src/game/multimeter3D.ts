import * as THREE from 'three';
import { MultimeterMode, MultimeterPointId, MultimeterTelemetry, RadioRepairState } from '../types';

export interface MultimeterContactPointDef {
  id: MultimeterPointId;
  /** Position in benchRadio.root local coordinates */
  localPos: THREE.Vector3;
  /** Normal pointing outward from pad toward probes */
  normal: THREE.Vector3;
  labelAr: string;
  labelEn: string;
  requiresCoverOpen: boolean;
  requiresBatteryAccess?: boolean;
  /** Component color coding for subtle metal pad accent */
  polarity: 'pos' | 'neg' | 'sig';
}

// Coordinates aligned directly to the geometry inside src/game/radioModel.ts
// Radio back side faces -Z (where the repair camera looks by default).
export const MULTIMETER_CONTACT_POINTS: MultimeterContactPointDef[] = [
  // Faulty 1000µF Capacitor leads (pcbGroup @ (0.32, 0.06, 0.1), capGroup @ (0.14, 0.13, -0.085))
  {
    id: 'cap_pos',
    localPos: new THREE.Vector3(0.41, 0.12, -0.055),
    normal: new THREE.Vector3(0, 0, -1),
    labelAr: 'طرف المكثف الموجب (+)',
    labelEn: 'Capacitor (+) Lead',
    requiresCoverOpen: true,
    polarity: 'pos',
  },
  {
    id: 'cap_neg',
    localPos: new THREE.Vector3(0.51, 0.12, -0.055),
    normal: new THREE.Vector3(0, 0, -1),
    labelAr: 'طرف المكثف السالب (-)',
    labelEn: 'Capacitor (-) Lead',
    requiresCoverOpen: true,
    polarity: 'neg',
  },
  // Blue Battery Pack terminals (batteryGroup @ (0.34, -0.34, -0.02))
  {
    id: 'bat_pos',
    localPos: new THREE.Vector3(0.11, -0.31, -0.11),
    normal: new THREE.Vector3(0, 0, -1),
    labelAr: 'قطب البطارية الموجب (+)',
    labelEn: 'Battery (+) Terminal',
    requiresCoverOpen: false,
    requiresBatteryAccess: true,
    polarity: 'pos',
  },
  {
    id: 'bat_neg',
    localPos: new THREE.Vector3(0.56, -0.31, -0.11),
    normal: new THREE.Vector3(0, 0, -1),
    labelAr: 'قطب البطارية السالب (-)',
    labelEn: 'Battery (-) Terminal',
    requiresCoverOpen: false,
    requiresBatteryAccess: true,
    polarity: 'neg',
  },
  // Speaker Coil lugs (speakerGroup @ (-0.34, 0, 0.1))
  {
    id: 'spk_pos',
    localPos: new THREE.Vector3(-0.14, -0.09, -0.03),
    normal: new THREE.Vector3(0, 0, -1),
    labelAr: 'طرف السماعة (+)',
    labelEn: 'Speaker (+) Lug',
    requiresCoverOpen: true,
    polarity: 'pos',
  },
  {
    id: 'spk_neg',
    localPos: new THREE.Vector3(-0.14, 0.09, -0.03),
    normal: new THREE.Vector3(0, 0, -1),
    labelAr: 'طرف السماعة (-)',
    labelEn: 'Speaker (-) Lug',
    requiresCoverOpen: true,
    polarity: 'neg',
  },
  // PCB Power Rails (VCC & GND solder test pads)
  {
    id: 'pcb_vcc',
    localPos: new THREE.Vector3(0.16, -0.08, 0.04),
    normal: new THREE.Vector3(0, 0, -1),
    labelAr: 'نقطة تغذية البوردة (VCC)',
    labelEn: 'PCB VCC Test Pad',
    requiresCoverOpen: true,
    polarity: 'pos',
  },
  {
    id: 'pcb_gnd',
    localPos: new THREE.Vector3(0.55, -0.05, 0.04),
    normal: new THREE.Vector3(0, 0, -1),
    labelAr: 'أرضي البوردة (GND)',
    labelEn: 'PCB GND Test Pad',
    requiresCoverOpen: true,
    polarity: 'neg',
  },
  // Internal Power Switch lugs (rear accessible solder joints)
  {
    id: 'sw_in',
    localPos: new THREE.Vector3(0.19, -0.17, 0.04),
    normal: new THREE.Vector3(0, 0, -1),
    labelAr: 'دخل زرار الباور (SW IN)',
    labelEn: 'Switch Input Pad',
    requiresCoverOpen: true,
    polarity: 'sig',
  },
  {
    id: 'sw_out',
    localPos: new THREE.Vector3(0.32, -0.17, 0.04),
    normal: new THREE.Vector3(0, 0, -1),
    labelAr: 'خرج زرار الباور (SW OUT)',
    labelEn: 'Switch Output Pad',
    requiresCoverOpen: true,
    polarity: 'sig',
  },
];

export const MULTIMETER_POINT_BY_ID: Record<MultimeterPointId, MultimeterContactPointDef> = Object.fromEntries(
  MULTIMETER_CONTACT_POINTS.map((p) => [p.id, p])
) as Record<MultimeterPointId, MultimeterContactPointDef>;

export const MULTIMETER_MODES: {
  id: MultimeterMode;
  shortLabel: string;
  labelAr: string;
  labelEn: string;
  unit: string;
  dialAngle: number;
}[] = [
  { id: 'dcv', shortLabel: 'DC V', labelAr: 'فولت مستمر', labelEn: 'DC Voltage', unit: 'V DC', dialAngle: -0.95 },
  { id: 'acv', shortLabel: 'AC V', labelAr: 'فولت متردد', labelEn: 'AC Ripple', unit: 'V AC', dialAngle: -0.45 },
  { id: 'ohm', shortLabel: 'Ω', labelAr: 'مقاومة', labelEn: 'Resistance', unit: 'Ω', dialAngle: 0.08 },
  { id: 'cont', shortLabel: 'CONT', labelAr: 'بازر تلامس', labelEn: 'Continuity', unit: 'Ω', dialAngle: 0.58 },
  { id: 'diode', shortLabel: 'DIODE', labelAr: 'دايود', labelEn: 'Diode Test', unit: 'V', dialAngle: 1.05 },
];

export function isContactPointAccessible(def: MultimeterContactPointDef, r: RadioRepairState): boolean {
  if (def.id === 'cap_pos' || def.id === 'cap_neg' || def.id === 'pcb_vcc' || def.id === 'pcb_gnd' || def.id === 'sw_in' || def.id === 'sw_out') {
    return r.backCoverRemoved;
  }
  if (def.id === 'spk_pos' || def.id === 'spk_neg') {
    return r.backCoverRemoved && !r.speakerRemoved;
  }
  if (def.id === 'bat_pos' || def.id === 'bat_neg') {
    return (r.backCoverRemoved || r.batteryCoverRemoved) && !r.batteryRemoved;
  }
  return r.backCoverRemoved;
}

function samePair(a: MultimeterPointId, b: MultimeterPointId, p1: MultimeterPointId, p2: MultimeterPointId): boolean {
  return (a === p1 && b === p2) || (a === p2 && b === p1);
}

/**
 * Pure simulated in-game multimeter measurement engine.
 * Readings dynamically reflect the real device state (`radioRepair`).
 */
export function evaluateMultimeter(
  mode: MultimeterMode,
  red: MultimeterPointId | null,
  black: MultimeterPointId | null,
  r: RadioRepairState,
  invalidContact = false
): MultimeterTelemetry {
  const modeDef = MULTIMETER_MODES.find((m) => m.id === mode) ?? MULTIMETER_MODES[0];

  if (invalidContact) {
    return {
      mode,
      reading: 'OL',
      unit: modeDef.unit,
      status: 'invalid',
      redPoint: red,
      blackPoint: black,
      continuityBeep: false,
      hintAr: 'مفيش توصيل كهربائي هنا! لمّس الطرف المعدني على النقط النحاسية المنورة.',
      hintEn: 'No electrical contact here! Touch the metal tip to a glowing metal pad.',
    };
  }

  if (!red && !black) {
    return {
      mode,
      reading: mode === 'dcv' || mode === 'acv' ? '0.00' : 'OL',
      unit: modeDef.unit,
      status: 'idle',
      redPoint: null,
      blackPoint: null,
      continuityBeep: false,
      hintAr: 'اسحب السلك الأحمر (+) والأسود (-) وحطهم على نقط القياس.',
      hintEn: 'Drag the Red (+) and Black (-) probes onto two test pads.',
    };
  }

  if (!red || !black) {
    const active = red ?? black!;
    const pt = MULTIMETER_POINT_BY_ID[active];
    return {
      mode,
      reading: mode === 'dcv' || mode === 'acv' ? '0.01' : 'OL',
      unit: modeDef.unit,
      status: 'single',
      redPoint: red,
      blackPoint: black,
      continuityBeep: false,
      hintAr: `تم توصيل طرف واحد (${pt.labelAr}). وصّل الطرف التاني للقياس.`,
      hintEn: `One probe placed (${pt.labelEn}). Touch the second probe to measure.`,
    };
  }

  if (red === black) {
    return {
      mode,
      reading: mode === 'cont' || mode === 'ohm' ? '0.0' : '0.00',
      unit: modeDef.unit,
      status: 'valid',
      redPoint: red,
      blackPoint: black,
      continuityBeep: mode === 'cont',
      hintAr: 'الطرفين على نفس النقطة — توصيل مباشر (0.0).',
      hintEn: 'Both probes on the same pad — direct continuity (0.0).',
    };
  }

  const batteryPowered = !r.batteryRemoved && !r.wiresDisconnected.red && !r.wiresDisconnected.black;
  const speakerWired = !r.speakerRemoved && !r.wiresDisconnected.yellow;

  // 1. Capacitor across cap_pos & cap_neg
  if (samePair(red, black, 'cap_pos', 'cap_neg')) {
    const reversed = red === 'cap_neg' && black === 'cap_pos';
    if (!r.capacitorReplaced) {
      // Faulty shorted 1000µF capacitor!
      if (mode === 'dcv') {
        return {
          mode,
          reading: reversed ? '-0.04' : '0.04',
          unit: 'V DC',
          status: 'short',
          redPoint: red,
          blackPoint: black,
          continuityBeep: false,
          hintAr: 'لقينا العطل! جهد المكثف منهار (0.04V) بسبب قفلة داخلية.',
          hintEn: 'Fault found! Capacitor voltage collapsed (0.04V) — internal short.',
        };
      }
      if (mode === 'acv') {
        return {
          mode,
          reading: '0.84',
          unit: 'V AC',
          status: 'short',
          redPoint: red,
          blackPoint: black,
          continuityBeep: false,
          hintAr: 'تموج عالي (0.84V AC)! المكثف بايظ ومش بينعّم التيار.',
          hintEn: 'Excessive AC ripple (0.84V AC)! Faulty capacitor cannot filter power.',
        };
      }
      if (mode === 'ohm') {
        return {
          mode,
          reading: '1.2',
          unit: 'Ω',
          status: 'short',
          redPoint: red,
          blackPoint: black,
          continuityBeep: false,
          hintAr: 'مقاومة منخفضة جداً (1.2Ω)! المكثف عامل قفلة — لازم يتغير.',
          hintEn: 'Near-zero resistance (1.2Ω)! Capacitor is shorted — replace it.',
        };
      }
      if (mode === 'cont') {
        return {
          mode,
          reading: '0.8',
          unit: 'Ω',
          status: 'short',
          redPoint: red,
          blackPoint: black,
          continuityBeep: true,
          hintAr: 'صفارة مستمرة! فيه قفلة مباشرة داخل المكثف 1000µF.',
          hintEn: 'Continuous beep! Direct short across the 1000µF capacitor.',
        };
      }
      // Diode mode
      return {
        mode,
        reading: '0.02',
        unit: 'V',
        status: 'short',
        redPoint: red,
        blackPoint: black,
        continuityBeep: true,
        hintAr: 'قراءة دايود 0.02V (قفلة)! المكثف تالف تماماً.',
        hintEn: 'Diode test 0.02V (short)! Capacitor is failed.',
      };
    }

    // Replaced healthy capacitor
    if (mode === 'dcv') {
      return {
        mode,
        reading: batteryPowered ? (reversed ? '-5.88' : '5.88') : '0.00',
        unit: 'V DC',
        status: 'valid',
        redPoint: red,
        blackPoint: black,
        continuityBeep: false,
        hintAr: batteryPowered ? 'ممتاز! المكثف الجديد سليم وواخد 5.88V ثابت.' : 'المكثف سليم — وصّل البطارية والأسلاك لقياس الجهد.',
        hintEn: batteryPowered ? 'Healthy! New capacitor holds a steady 5.88V DC.' : 'Capacitor healthy — reconnect battery/wires for voltage.',
      };
    }
    if (mode === 'acv') {
      return {
        mode,
        reading: batteryPowered ? '0.02' : '0.00',
        unit: 'V AC',
        status: 'valid',
        redPoint: red,
        blackPoint: black,
        continuityBeep: false,
        hintAr: 'تموج قليل جداً (0.02V AC) — تنعيم ممتاز!',
        hintEn: 'Clean ripple (0.02V AC) — filtering is normal!',
      };
    }
    if (mode === 'ohm') {
      return {
        mode,
        reading: '48.2',
        unit: 'kΩ',
        status: 'valid',
        redPoint: red,
        blackPoint: black,
        continuityBeep: false,
        hintAr: 'المقاومة طبيعية (48.2 kΩ) — مفيش قفلة.',
        hintEn: 'Resistance healthy (48.2 kΩ) — no short circuit.',
      };
    }
    if (mode === 'cont') {
      return {
        mode,
        reading: 'OL',
        unit: 'Ω',
        status: 'open',
        redPoint: red,
        blackPoint: black,
        continuityBeep: false,
        hintAr: 'مفيش صفارة — المكثف الجديد سليم وبدون قفلة.',
        hintEn: 'No beep — new capacitor is clear of shorts.',
      };
    }
    return {
      mode,
      reading: reversed ? 'OL' : '0.58',
      unit: 'V',
      status: 'valid',
      redPoint: red,
      blackPoint: black,
      continuityBeep: false,
      hintAr: reversed ? 'OL (انحياز عكسي سليم).' : 'قراءة دايود سليمة (0.58V).',
      hintEn: reversed ? 'OL (reverse bias normal).' : 'Normal junction drop (0.58V).',
    };
  }

  // 2. Battery pack terminals
  if (samePair(red, black, 'bat_pos', 'bat_neg')) {
    const reversed = red === 'bat_neg' && black === 'bat_pos';
    if (r.batteryRemoved) {
      return {
        mode,
        reading: 'OL',
        unit: modeDef.unit,
        status: 'open',
        redPoint: red,
        blackPoint: black,
        continuityBeep: false,
        hintAr: 'البطارية مفصولة بره الجهاز.',
        hintEn: 'Battery pack is removed.',
      };
    }
    if (mode === 'dcv') {
      return {
        mode,
        reading: reversed ? '-6.14' : '6.14',
        unit: 'V DC',
        status: 'valid',
        redPoint: red,
        blackPoint: black,
        continuityBeep: false,
        hintAr: reversed ? 'بطارية سليمة 6.14V (الطرفين معكوسين).' : 'البطارية مشحونة وسليمة: 6.14V DC.',
        hintEn: reversed ? '6.14V DC (probes reversed).' : 'Battery healthy & charged: 6.14V DC.',
      };
    }
    if (mode === 'acv') {
      return {
        mode,
        reading: '0.00',
        unit: 'V AC',
        status: 'valid',
        redPoint: red,
        blackPoint: black,
        continuityBeep: false,
        hintAr: 'ده تيار مستمر (DC) — حوّل على DC V لقياس البطارية.',
        hintEn: 'DC source — switch dial to DC V to read battery voltage.',
      };
    }
    return {
      mode,
      reading: 'OL',
      unit: modeDef.unit,
      status: 'invalid',
      redPoint: red,
      blackPoint: black,
      continuityBeep: false,
      hintAr: 'متقيسش مقاومة/دايود على بطارية مشحونة! حوّل على DC V.',
      hintEn: 'Avoid Ω/Continuity on a live DC pack — switch to DC V.',
    };
  }

  // 3. Speaker coil lugs
  if (samePair(red, black, 'spk_pos', 'spk_neg')) {
    if (mode === 'ohm') {
      return {
        mode,
        reading: '8.0',
        unit: 'Ω',
        status: 'valid',
        redPoint: red,
        blackPoint: black,
        continuityBeep: false,
        hintAr: 'ملف السماعة سليم: 8.0Ω (المعاوقة القياسية).',
        hintEn: 'Speaker voice coil healthy: 8.0Ω nominal.',
      };
    }
    if (mode === 'cont') {
      return {
        mode,
        reading: '8.0',
        unit: 'Ω',
        status: 'valid',
        redPoint: red,
        blackPoint: black,
        continuityBeep: true,
        hintAr: 'صفارة خفيفة — ملف السماعة متصل ومفيش قطع!',
        hintEn: 'Tone! Speaker coil has continuity — not open.',
      };
    }
    if (mode === 'diode') {
      return {
        mode,
        reading: '0.04',
        unit: 'V',
        status: 'valid',
        redPoint: red,
        blackPoint: black,
        continuityBeep: false,
        hintAr: 'ملف نحاس سليم. استخدم Ω لقياس السماعة بدقة.',
        hintEn: 'Coil conducts. Use Ω mode for exact speaker impedance.',
      };
    }
    return {
      mode,
      reading: speakerWired && batteryPowered && r.capacitorReplaced ? '0.32' : '0.00',
      unit: modeDef.unit,
      status: 'valid',
      redPoint: red,
      blackPoint: black,
      continuityBeep: false,
      hintAr: 'لقياس ملف السماعة اختار وضع المقاومة (Ω) أو البازر.',
      hintEn: 'Switch to Ω or CONT mode to test speaker coil integrity.',
    };
  }

  // 4. PCB Power Rail (VCC vs GND)
  if (samePair(red, black, 'pcb_vcc', 'pcb_gnd')) {
    const reversed = red === 'pcb_gnd' && black === 'pcb_vcc';
    if (!r.capacitorReplaced) {
      if (mode === 'dcv') {
        return {
          mode,
          reading: batteryPowered ? (reversed ? '-0.06' : '0.06') : '0.00',
          unit: 'V DC',
          status: batteryPowered ? 'short' : 'open',
          redPoint: red,
          blackPoint: black,
          continuityBeep: false,
          hintAr: batteryPowered ? 'خط التغذية واقع (0.06V) بسبب قفلة في المكثف!' : 'مفيش تغذية — الأسلاك أو البطارية مفصولة.',
          hintEn: batteryPowered ? 'Power rail dragged down (0.06V) by shorted capacitor!' : 'No supply — battery or wires disconnected.',
        };
      }
      if (mode === 'ohm' || mode === 'cont') {
        return {
          mode,
          reading: '1.6',
          unit: 'Ω',
          status: 'short',
          redPoint: red,
          blackPoint: black,
          continuityBeep: mode === 'cont',
          hintAr: 'قفلة على خط التغذية (1.6Ω)! افحص المكثف 1000µF.',
          hintEn: 'Short detected on power rail (1.6Ω)! Check the 1000µF capacitor.',
        };
      }
    } else {
      if (mode === 'dcv') {
        return {
          mode,
          reading: batteryPowered ? (reversed ? '-5.96' : '5.96') : '0.00',
          unit: 'V DC',
          status: 'valid',
          redPoint: red,
          blackPoint: black,
          continuityBeep: false,
          hintAr: batteryPowered ? 'خط التغذية سليم تماماً: 5.96V DC!' : 'الخط سليم — وصّل الأسلاك للقياس.',
          hintEn: batteryPowered ? 'Power rail restored: 5.96V DC!' : 'Rail healthy — reconnect wires to read voltage.',
        };
      }
      if (mode === 'ohm') {
        return {
          mode,
          reading: '36.4',
          unit: 'kΩ',
          status: 'valid',
          redPoint: red,
          blackPoint: black,
          continuityBeep: false,
          hintAr: 'مفيش قفلة على خط البوردة (36.4 kΩ).',
          hintEn: 'PCB rail clear of shorts (36.4 kΩ).',
        };
      }
    }
    return {
      mode,
      reading: mode === 'acv' ? '0.02' : '0.62',
      unit: modeDef.unit,
      status: 'valid',
      redPoint: red,
      blackPoint: black,
      continuityBeep: false,
      hintAr: 'قراءة خط التغذية طبيعية.',
      hintEn: 'Normal PCB rail reference.',
    };
  }

  // 5. Power switch lugs
  if (samePair(red, black, 'sw_in', 'sw_out')) {
    if (mode === 'cont' || mode === 'ohm') {
      return {
        mode,
        reading: '0.2',
        unit: 'Ω',
        status: 'valid',
        redPoint: red,
        blackPoint: black,
        continuityBeep: mode === 'cont',
        hintAr: 'مفتاح الباور شغال تمام (0.2Ω تلامس سليم).',
        hintEn: 'Power switch contacts OK (0.2Ω).',
      };
    }
    return {
      mode,
      reading: '0.01',
      unit: modeDef.unit,
      status: 'valid',
      redPoint: red,
      blackPoint: black,
      continuityBeep: false,
      hintAr: 'زرار الباور متصل — اختار CONT للتأكد من التلامس.',
      hintEn: 'Switch closed — use CONT mode to hear continuity.',
    };
  }

  // 6. Cross-point valid checks (e.g. cap_neg to pcb_gnd = common ground continuity!)
  if (samePair(red, black, 'cap_neg', 'pcb_gnd') || samePair(red, black, 'bat_neg', 'pcb_gnd')) {
    const connected = red === 'bat_neg' || black === 'bat_neg' ? !r.wiresDisconnected.black && !r.batteryRemoved : true;
    return {
      mode,
      reading: connected ? (mode === 'dcv' || mode === 'acv' ? '0.00' : '0.3') : 'OL',
      unit: modeDef.unit,
      status: connected ? 'valid' : 'open',
      redPoint: red,
      blackPoint: black,
      continuityBeep: connected && mode === 'cont',
      hintAr: connected ? 'الأرضي مشترك ومتصل تمام (0.3Ω).' : 'السلك الأسود مفصول — مفيش أرضي مشترك.',
      hintEn: connected ? 'Common ground verified (0.3Ω).' : 'Black wire open — ground path broken.',
    };
  }

  // Any other unrelated pair -> open / reference
  return {
    mode,
    reading: mode === 'dcv' || mode === 'acv' ? '0.00' : 'OL',
    unit: modeDef.unit,
    status: 'open',
    redPoint: red,
    blackPoint: black,
    continuityBeep: false,
    hintAr: 'مفيش مسار مباشر بين النقطتين دول (OL). جرّب طرفين لنفس العنصر.',
    hintEn: 'No direct path between these two pads (OL). Try matching component leads.',
  };
}

export interface InteractiveMultimeterRig {
  root: THREE.Group;
  probePickables: THREE.Object3D[];
  padMeshes: Map<MultimeterPointId, THREE.Mesh>;
  /** Current world-ish (stage-local) pin state */
  redPinned: MultimeterPointId | null;
  blackPinned: MultimeterPointId | null;
  /** Currently grabbed probe if dragging */
  grabbed: 'red' | 'black' | null;
  setMode: (mode: MultimeterMode) => void;
  setActiveDisplay: (telemetry: MultimeterTelemetry) => void;
  setProbeWorldPos: (probe: 'red' | 'black', stageLocalPos: THREE.Vector3) => void;
  pinProbeToPad: (probe: 'red' | 'black', padId: MultimeterPointId | null) => void;
  resetProbes: () => void;
  update: (dt: number, elapsed: number, toolIsMultimeter: boolean, radioState: RadioRepairState) => void;
  getNearestPad: (stageLocalPos: THREE.Vector3, radioState: RadioRepairState, maxDist?: number) => MultimeterPointId | null;
  dispose: () => void;
}

export function buildInteractiveMultimeter(
  radioRoot: THREE.Group,
  matTopY: number
): InteractiveMultimeterRig {
  const root = new THREE.Group();

  // Position on the right-hand side of the repair camera's view (facing -Z toward default camera!)
  const meterGroup = new THREE.Group();
  meterGroup.position.set(1.52, matTopY + 0.08, -0.18);
  // Rotate so top face & LCD slant directly toward camera at -Z
  meterGroup.rotation.set(0.28, Math.PI + 0.34, 0);
  root.add(meterGroup);

  // Materials
  const rubberHolsterMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.62, metalness: 0.04 });
  const bodyDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.14 });
  const jackMetalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.92 });
  const redRubberMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.08 });
  const blackRubberMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.12 });
  const tipSteelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.98 });

  // Outer protective yellow rubber boot
  const holster = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.96), rubberHolsterMat);
  holster.castShadow = true;
  holster.receiveShadow = true;
  meterGroup.add(holster);

  // Inner dark charcoal faceplate
  const facePlate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.175, 0.86), bodyDarkMat);
  facePlate.position.y = 0.008;
  meterGroup.add(facePlate);

  // Kickstand prop tucked under rear
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.34), bodyDarkMat);
  stand.position.set(0, -0.1, -0.18);
  stand.rotation.x = 0.52;
  meterGroup.add(stand);

  // Live LCD Screen CanvasTexture (crisp 512×256)
  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 512;
  lcdCanvas.height = 256;
  const lcdCtx = lcdCanvas.getContext('2d')!;
  const lcdTex = new THREE.CanvasTexture(lcdCanvas);
  lcdTex.colorSpace = THREE.SRGBColorSpace;
  lcdTex.anisotropy = 4;

  const lcdScreenMat = new THREE.MeshStandardMaterial({
    map: lcdTex,
    emissive: 0x86efac,
    emissiveMap: lcdTex,
    emissiveIntensity: 0.48,
    roughness: 0.18,
    metalness: 0.05,
  });
  const lcdBezel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.25), blackRubberMat);
  lcdBezel.position.set(0, 0.095, -0.22);
  const lcdPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.21), lcdScreenMat);
  lcdPlane.rotation.x = -Math.PI / 2;
  lcdPlane.position.set(0, 0.11, -0.22);
  meterGroup.add(lcdBezel, lcdPlane);

  // Subtle decorative push buttons below LCD
  [
    { x: -0.15, col: 0x3b82f6 },
    { x: 0, col: 0x64748b },
    { x: 0.15, col: 0xf97316 },
  ].forEach(({ x, col }) => {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.03, 0.055),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 })
    );
    b.position.set(x, 0.105, -0.045);
    meterGroup.add(b);
  });

  // Rotary selector dial with raised indicator pointer
  const dialGroup = new THREE.Group();
  dialGroup.position.set(0, 0.102, 0.125);
  const dialRing = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.17, 0.022, 24), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 }));
  const dialKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.122, 0.045, 22), blackRubberMat);
  dialKnob.position.y = 0.022;
  const dialPointer = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.05, 0.21), rubberHolsterMat);
  dialPointer.position.set(0, 0.028, -0.01);
  dialGroup.add(dialRing, dialKnob, dialPointer);
  meterGroup.add(dialGroup);

  // Banana jacks (Black COM center-right, Red VΩmA right)
  const jackRedLocal = new THREE.Vector3(-0.14, 0.1, 0.34);
  const jackBlackLocal = new THREE.Vector3(0.14, 0.1, 0.34);

  const buildJack = (localPos: THREE.Vector3, mat: THREE.Material) => {
    const g = new THREE.Group();
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.045, 16), mat);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.05, 14), jackMetalMat);
    const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.085, 14), mat);
    plug.position.y = 0.045;
    g.add(collar, hole, plug);
    g.position.copy(localPos);
    meterGroup.add(g);
    return plug;
  };
  const plugRed = buildJack(jackRedLocal, redRubberMat);
  const plugBlack = buildJack(jackBlackLocal, blackRubberMat);

  // Cradle resting positions (stage-local coordinates beside the multimeter)
  const cradleRed = new THREE.Vector3(1.12, matTopY + 0.08, -0.45);
  const cradleBlack = new THREE.Vector3(1.26, matTopY + 0.08, -0.58);

  // Build sculpted physical 3D Probe (origin AT the sharp metal tip so placement is 100% exact!)
  const probePickables: THREE.Object3D[] = [];
  const createProbe = (id: 'red' | 'black', colorMat: THREE.Material) => {
    const g = new THREE.Group();

    // Sharp steel needle tip ending precisely at (0,0,0)
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.055, 10), tipSteelMat);
    tip.rotation.x = Math.PI;
    tip.position.y = 0.0275;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, 0.12, 10), tipSteelMat);
    shaft.position.y = 0.11;

    // Insulated collar & safety finger guard
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.022, 16), colorMat);
    guard.position.y = 0.18;

    // Ergonomic textured grip handle
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.34, 14), colorMat);
    handle.position.y = 0.36;
    handle.castShadow = true;

    const gripRing = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.007, 8, 16), blackRubberMat);
    gripRing.rotation.x = Math.PI / 2;
    gripRing.position.y = 0.28;

    // Flexible strain-relief boot where the wire attaches
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.1, 10), colorMat);
    boot.position.y = 0.58;

    // Generous invisible touch hit-mesh so mobile fingers can easily grab the probe
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.72, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.34;
    hitMesh.userData.probeId = id;
    probePickables.push(hitMesh);

    g.add(tip, shaft, guard, handle, gripRing, boot, hitMesh);
    root.add(g);

    const wireAttachLocal = new THREE.Vector3(0, 0.63, 0);
    return { group: g, wireAttachLocal };
  };

  const redProbe = createProbe('red', redRubberMat);
  const blackProbe = createProbe('black', blackRubberMat);

  // Flexible drooping wires built dynamically with CatmullRomCurve3 + TubeGeometry
  const redWireMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.44, metalness: 0.08 });
  const blackWireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.52, metalness: 0.12 });
  const redWireMesh = new THREE.Mesh(new THREE.BufferGeometry(), redWireMat);
  const blackWireMesh = new THREE.Mesh(new THREE.BufferGeometry(), blackWireMat);
  redWireMesh.castShadow = true;
  blackWireMesh.castShadow = true;
  root.add(redWireMesh, blackWireMesh);

  // Contact pad indicator rings mounted right on radioRoot
  const padMeshes = new Map<MultimeterPointId, THREE.Mesh>();
  const padBaseColors = new Map<MultimeterPointId, number>();

  for (const pt of MULTIMETER_CONTACT_POINTS) {
    const baseHex = pt.polarity === 'pos' ? 0xef4444 : pt.polarity === 'neg' ? 0x38bdf8 : 0xfacc15;
    padBaseColors.set(pt.id, baseHex);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xd4a373,
      emissive: baseHex,
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.22,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.022, 0.056, 20), mat);
    ring.position.copy(pt.localPos).addScaledVector(pt.normal, 0.015);
    ring.userData.multimeterPadId = pt.id;
    ring.visible = false;
    radioRoot.add(ring);
    padMeshes.set(pt.id, ring);
  }

  // Probe simulation state
  const redCurrentPos = cradleRed.clone();
  const redTargetPos = cradleRed.clone();
  const blackCurrentPos = cradleBlack.clone();
  const blackTargetPos = cradleBlack.clone();
  const redQuatTarget = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI * 0.42, -0.3, 0.4));
  const blackQuatTarget = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI * 0.42, -0.22, 0.35));

  let redPinned: MultimeterPointId | null = null;
  let blackPinned: MultimeterPointId | null = null;
  let grabbed: 'red' | 'black' | null = null;
  let currentMode: MultimeterMode = 'dcv';
  let dialAngleTarget = MULTIMETER_MODES[0].dialAngle;

  // Scratch vectors to avoid per-frame allocations
  const _jPos = new THREE.Vector3();
  const _pTail = new THREE.Vector3();
  const _m1 = new THREE.Vector3();
  const _m2 = new THREE.Vector3();
  const _padLocal = new THREE.Vector3();
  const _probeDir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _qTmp = new THREE.Quaternion();
  const _lastRedSig = { x: 999, y: 999, z: 999 };
  const _lastBlackSig = { x: 999, y: 999, z: 999 };

  const rebuildWire = (
    mesh: THREE.Mesh,
    plugObj: THREE.Object3D,
    probeObj: { group: THREE.Group; wireAttachLocal: THREE.Vector3 },
    sagOffset: number,
    lastSig: { x: number; y: number; z: number }
  ) => {
    plugObj.getWorldPosition(_jPos);
    root.worldToLocal(_jPos);
    _pTail.copy(probeObj.wireAttachLocal).applyMatrix4(probeObj.group.matrixWorld);
    root.worldToLocal(_pTail);

    // Only rebuild geometry when endpoint moved noticeably (saves CPU!)
    const delta = Math.abs(_pTail.x - lastSig.x) + Math.abs(_pTail.y - lastSig.y) + Math.abs(_pTail.z - lastSig.z);
    if (delta < 0.008 && mesh.geometry.attributes.position) return;
    lastSig.x = _pTail.x;
    lastSig.y = _pTail.y;
    lastSig.z = _pTail.z;

    const span = _jPos.distanceTo(_pTail);
    const sag = Math.min(0.45, 0.14 + span * 0.16);
    _m1.lerpVectors(_jPos, _pTail, 0.33);
    _m1.y = Math.max(matTopY + 0.035, _m1.y - sag * 0.72);
    _m1.z += sagOffset;

    _m2.lerpVectors(_jPos, _pTail, 0.68);
    _m2.y = Math.max(matTopY + 0.035, _m2.y - sag * 0.85);
    _m2.z += sagOffset * 0.6;

    const curve = new THREE.CatmullRomCurve3([_jPos.clone(), _m1.clone(), _m2.clone(), _pTail.clone()]);
    const oldGeo = mesh.geometry;
    mesh.geometry = new THREE.TubeGeometry(curve, 18, 0.015, 7, false);
    oldGeo.dispose();
  };

  // Draw live crisp digital multimeter LCD screen
  const drawLcd = (t: MultimeterTelemetry) => {
    lcdCtx.fillStyle = '#9bbc78';
    lcdCtx.fillRect(0, 0, 512, 256);

    // Subtle LCD grid sheen
    lcdCtx.strokeStyle = 'rgba(15, 30, 15, 0.08)';
    lcdCtx.lineWidth = 1;
    for (let x = 0; x < 512; x += 32) {
      lcdCtx.beginPath();
      lcdCtx.moveTo(x, 0);
      lcdCtx.lineTo(x, 256);
      lcdCtx.stroke();
    }

    // Header strip: Mode + SIM badge
    const modeDef = MULTIMETER_MODES.find((m) => m.id === t.mode) ?? MULTIMETER_MODES[0];
    lcdCtx.fillStyle = '#112211';
    lcdCtx.font = 'bold 28px monospace';
    lcdCtx.textAlign = 'left';
    lcdCtx.fillText(modeDef.shortLabel, 24, 42);

    lcdCtx.font = 'bold 22px monospace';
    lcdCtx.textAlign = 'right';
    lcdCtx.fillText(t.continuityBeep ? '♪ BEEP' : 'AUTO', 488, 42);

    // Main huge digital readout
    lcdCtx.fillStyle = t.status === 'short' ? '#450a0a' : '#0f2310';
    lcdCtx.font = 'bold 112px monospace';
    lcdCtx.textAlign = 'right';
    lcdCtx.fillText(t.reading, 386, 174);

    lcdCtx.font = 'bold 42px monospace';
    lcdCtx.textAlign = 'left';
    lcdCtx.fillText(t.unit, 398, 170);

    // Bottom status line
    lcdCtx.fillStyle = '#1f361e';
    lcdCtx.font = 'bold 24px monospace';
    lcdCtx.textAlign = 'left';
    const statusText =
      t.status === 'short'
        ? 'SHORT / FAULT!'
        : t.status === 'valid'
        ? 'CONTACT OK'
        : t.status === 'invalid'
        ? 'NO CONTACT'
        : t.status === 'single'
        ? '1 PROBE'
        : t.status === 'open'
        ? 'OPEN CIRCUIT'
        : 'READY';
    lcdCtx.fillText(statusText, 24, 232);

    lcdCtx.textAlign = 'right';
    lcdCtx.fillText('SIM', 488, 232);

    lcdTex.needsUpdate = true;
  };

  drawLcd({
    mode: 'dcv',
    reading: '0.00',
    unit: 'V DC',
    status: 'idle',
    redPoint: null,
    blackPoint: null,
    continuityBeep: false,
    hintAr: '',
    hintEn: '',
  });

  const getPadStagePos = (padId: MultimeterPointId, out: THREE.Vector3): THREE.Vector3 => {
    const def = MULTIMETER_POINT_BY_ID[padId];
    return out.copy(def.localPos).add(radioRoot.position);
  };

  const setMode = (mode: MultimeterMode) => {
    currentMode = mode;
    const def = MULTIMETER_MODES.find((m) => m.id === mode);
    if (def) dialAngleTarget = def.dialAngle;
  };

  const setProbeWorldPos = (probe: 'red' | 'black', stageLocalPos: THREE.Vector3) => {
    const target = probe === 'red' ? redTargetPos : blackTargetPos;
    target.copy(stageLocalPos);
    // Prevent probe tips from sinking below the workbench mat!
    target.y = Math.max(matTopY + 0.015, target.y);
    if (probe === 'red') {
      redCurrentPos.copy(target);
      redQuatTarget.setFromEuler(new THREE.Euler(-0.92, -0.18, -0.25));
    } else {
      blackCurrentPos.copy(target);
      blackQuatTarget.setFromEuler(new THREE.Euler(-0.92, 0.18, 0.25));
    }
  };

  const pinProbeToPad = (probe: 'red' | 'black', padId: MultimeterPointId | null) => {
    if (probe === 'red') {
      redPinned = padId;
      if (padId) {
        getPadStagePos(padId, redTargetPos);
        redTargetPos.z -= 0.01;
        // Tilt probe slightly outward toward the camera (-Z) & right/left so both tips sit clearly side-by-side
        _probeDir.set(-0.26, 0.42, -0.87).normalize();
        redQuatTarget.setFromUnitVectors(_up, _probeDir);
      } else {
        redTargetPos.copy(cradleRed);
        redQuatTarget.setFromEuler(new THREE.Euler(Math.PI * 0.42, -0.3, 0.4));
      }
    } else {
      blackPinned = padId;
      if (padId) {
        getPadStagePos(padId, blackTargetPos);
        blackTargetPos.z -= 0.01;
        _probeDir.set(0.28, 0.36, -0.89).normalize();
        blackQuatTarget.setFromUnitVectors(_up, _probeDir);
      } else {
        blackTargetPos.copy(cradleBlack);
        blackQuatTarget.setFromEuler(new THREE.Euler(Math.PI * 0.42, -0.22, 0.35));
      }
    }
  };

  const resetProbes = () => {
    grabbed = null;
    pinProbeToPad('red', null);
    pinProbeToPad('black', null);
  };

  const getNearestPad = (
    stageLocalPos: THREE.Vector3,
    radioState: RadioRepairState,
    maxDist = 0.21
  ): MultimeterPointId | null => {
    let best: MultimeterPointId | null = null;
    let bestD = maxDist;
    for (const pt of MULTIMETER_CONTACT_POINTS) {
      if (!isContactPointAccessible(pt, radioState)) continue;
      getPadStagePos(pt.id, _padLocal);
      const d = stageLocalPos.distanceTo(_padLocal);
      if (d < bestD) {
        bestD = d;
        best = pt.id;
      }
    }
    return best;
  };

  const update = (dt: number, elapsed: number, toolIsMultimeter: boolean, radioState: RadioRepairState) => {
    // Rotate dial smoothly to active mode
    dialGroup.rotation.y = THREE.MathUtils.damp(dialGroup.rotation.y, -dialAngleTarget, 12, dt);

    // Smoothly move probes to their pinned pad, cradle, or dragged target
    const speed = grabbed ? 28 : 13;
    redCurrentPos.lerp(redTargetPos, 1 - Math.exp(-speed * dt));
    blackCurrentPos.lerp(blackTargetPos, 1 - Math.exp(-speed * dt));

    redProbe.group.position.copy(redCurrentPos);
    blackProbe.group.position.copy(blackCurrentPos);
    _qTmp.copy(redProbe.group.quaternion).slerp(redQuatTarget, 1 - Math.exp(-14 * dt));
    redProbe.group.quaternion.copy(_qTmp);
    _qTmp.copy(blackProbe.group.quaternion).slerp(blackQuatTarget, 1 - Math.exp(-14 * dt));
    blackProbe.group.quaternion.copy(_qTmp);

    redProbe.group.updateMatrixWorld(true);
    blackProbe.group.updateMatrixWorld(true);
    meterGroup.updateMatrixWorld(true);

    // Rebuild curved probe wires (clamped above mat so they never pass through the desk)
    rebuildWire(redWireMesh, plugRed, redProbe, -0.14, _lastRedSig);
    rebuildWire(blackWireMesh, plugBlack, blackProbe, -0.26, _lastBlackSig);

    // Show/pulse accessible electrical contact pads only when multimeter tool is selected
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.0);
    padMeshes.forEach((mesh, id) => {
      const def = MULTIMETER_POINT_BY_ID[id];
      const accessible = isContactPointAccessible(def, radioState);
      mesh.visible = toolIsMultimeter && accessible;
      if (!mesh.visible) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const isTouched = id === redPinned || id === blackPinned;
      if (isTouched) {
        mat.emissive.setHex(0x22c55e);
        mat.emissiveIntensity = 1.65;
        mesh.scale.setScalar(1.22);
      } else {
        mat.emissive.setHex(padBaseColors.get(id) ?? 0xfacc15);
        mat.emissiveIntensity = 0.35 + pulse * 0.55;
        mesh.scale.setScalar(1.0 + pulse * 0.12);
      }
      // If a probe was pinned on a pad that just became hidden (e.g., cover re-closed), release it!
      if (!accessible) {
        if (redPinned === id) pinProbeToPad('red', null);
        if (blackPinned === id) pinProbeToPad('black', null);
      }
    });

    // Ensure pinned probes detach if their cover gets closed or part removed
    if (redPinned && !isContactPointAccessible(MULTIMETER_POINT_BY_ID[redPinned], radioState)) {
      pinProbeToPad('red', null);
    }
    if (blackPinned && !isContactPointAccessible(MULTIMETER_POINT_BY_ID[blackPinned], radioState)) {
      pinProbeToPad('black', null);
    }

    void currentMode;
  };

  const dispose = () => {
    redWireMesh.geometry.dispose();
    blackWireMesh.geometry.dispose();
    lcdTex.dispose();
    padMeshes.forEach((mesh) => {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      mesh.parent?.remove(mesh);
    });
  };

  const rig: InteractiveMultimeterRig = {
    root,
    probePickables,
    padMeshes,
    get redPinned() {
      return redPinned;
    },
    set redPinned(v: MultimeterPointId | null) {
      redPinned = v;
    },
    get blackPinned() {
      return blackPinned;
    },
    set blackPinned(v: MultimeterPointId | null) {
      blackPinned = v;
    },
    get grabbed() {
      return grabbed;
    },
    set grabbed(v: 'red' | 'black' | null) {
      grabbed = v;
    },
    setMode,
    setActiveDisplay: drawLcd,
    setProbeWorldPos,
    pinProbeToPad,
    resetProbes,
    update,
    getNearestPad,
    dispose,
  };

  return rig;
}
