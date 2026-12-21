import { RadioRepairState, RepairJob } from '../types';

export function createInitialRadioRepairState(): RadioRepairState {
  return {
    screwsRemoved: [false, false, false, false],
    backCoverRemoved: false,
    batteryCoverRemoved: false,
    wiresDisconnected: {
      red: false,
      black: false,
      yellow: false,
    },
    antennaRemoved: false,
    batteryRemoved: false,
    speakerRemoved: false,
    pcbRemoved: false,
    inspectedFault: false,
    testedWithMultimeter: false,
    capacitorReplaced: false,
    testedPowerOn: false,
    radioPoweredOn: false,
  };
}

export function createInitialJobs(): RepairJob[] {
  return [
    {
      id: 'job_radio_01',
      deviceType: 'vintage_radio',
      customerAr: 'الحاج حسين',
      customerEn: 'Hag Hussein',
      titleAr: 'راديو قديم قاطع صوت',
      titleEn: 'Vintage Radio — No Sound',
      complaintAr: 'الراديو بتاع أبويا فصل فجأة ومش بيطلع غير وش خفيف. شوفهولي يا أسطى!',
      complaintEn: "My father's old radio suddenly died and only buzzes. Can you fix it?",
      faultAr: 'مكثف تنعيم 1000µF تالف على البوردة الخضراء',
      faultEn: 'Blown 1000µF filter capacitor on the green PCB',
      rewardEgp: 240,
      reputationReward: 18,
      difficulty: 1,
      completed: false,
    },
    {
      id: 'job_radio_02',
      deviceType: 'vintage_radio',
      customerAr: 'أم كريم',
      customerEn: 'Om Karim',
      titleAr: 'راديو المطبخ بيقطع وبيزنّ',
      titleEn: 'Kitchen Radio — Hum & Static',
      complaintAr: 'كل ما أسمع إذاعة القرآن الصبح يعمل صوت زنة ويطفي.',
      complaintEn: 'Every morning it hums loudly and cuts out after a minute.',
      faultAr: 'مكثف باور منتفخ يحتاج قياس وتغيير',
      faultEn: 'Swollen power capacitor needs testing & replacement',
      rewardEgp: 320,
      reputationReward: 25,
      difficulty: 2,
      completed: false,
    },
    {
      id: 'job_radio_03',
      deviceType: 'vintage_radio',
      customerAr: 'الأسطى سعيد',
      customerEn: 'Osta Saeed',
      titleAr: 'راديو القهوة الكلاسيك',
      titleEn: 'Ahwa Classic Portable Radio',
      complaintAr: 'الراديو ده روح القهوة.. عايزه يرجع يصدح زي زمان!',
      complaintEn: 'This radio is the soul of the coffee shop. Bring it back to life!',
      faultAr: 'مكثف دخل محروق بالكامل — فك واختبر ولحّم',
      faultEn: 'Burned input capacitor — disassemble, test & solder',
      rewardEgp: 420,
      reputationReward: 35,
      difficulty: 3,
      completed: false,
    },
  ];
}

export function isRadioReassembled(r: RadioRepairState): boolean {
  return (
    !r.backCoverRemoved &&
    !r.batteryCoverRemoved &&
    r.screwsRemoved.every((s) => !s) &&
    !r.wiresDisconnected.red &&
    !r.wiresDisconnected.black &&
    !r.wiresDisconnected.yellow &&
    !r.batteryRemoved &&
    !r.speakerRemoved &&
    !r.pcbRemoved &&
    !r.antennaRemoved
  );
}
