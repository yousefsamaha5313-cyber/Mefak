import {
  Hand,
  Wrench,
  Scissors,
  Gauge,
  Flame,
  Cpu,
  RotateCcw,
  RotateCw,
  RefreshCw,
  Power,
  CheckCircle2,
  ArrowLeft,
  HelpCircle,
} from 'lucide-react';
import { t } from '../data/i18n';
import { isRadioReassembled } from '../data/repairs';
import { InventoryItem, Language, RadioRepairState, RepairJob, RepairPartId, RepairTool, ToolTutorialId } from '../types';

interface RepairWorkbenchHUDProps {
  lang: Language;
  activeTool: RepairTool;
  radioState: RadioRepairState;
  activeJob: RepairJob | undefined;
  hoveredPart: RepairPartId | null;
  inventory: InventoryItem[];
  multimeterReading: string;
  feedbackMsg: string;
  onSelectTool: (tool: RepairTool) => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onFlip: () => void;
  onTestPower: () => void;
  onCompleteJob: () => void;
  onOpenTutorial?: (toolId?: ToolTutorialId) => void;
  onExit: () => void;
}

const PART_NAMES: Record<RepairPartId, { ar: string; en: string }> = {
  screw_0: { ar: 'مسمار 1', en: 'Screw 1' },
  screw_1: { ar: 'مسمار 2', en: 'Screw 2' },
  screw_2: { ar: 'مسمار 3', en: 'Screw 3' },
  screw_3: { ar: 'مسمار 4', en: 'Screw 4' },
  back_cover: { ar: 'الغطاء الخلفي', en: 'Back Cover' },
  battery_cover: { ar: 'غطاء البطارية', en: 'Battery Cover' },
  wire_red: { ar: 'سلك أحمر (+)', en: 'Red Wire (+)' },
  wire_black: { ar: 'سلك أسود (-)', en: 'Black Wire (-)' },
  wire_yellow: { ar: 'سلك أصفر (صوت)', en: 'Yellow Wire (Audio)' },
  antenna: { ar: 'الإريال', en: 'Antenna' },
  battery: { ar: 'البطارية الزرقاء', en: 'Blue Battery' },
  speaker: { ar: 'السماعة', en: 'Speaker' },
  pcb: { ar: 'البوردة الخضراء (PCB)', en: 'Green PCB' },
  capacitor: { ar: 'المكثف 1000µF', en: '1000µF Capacitor' },
  power_switch: { ar: 'زرار الباور', en: 'Power Switch' },
  tuning_knob: { ar: 'بكرة المحطات', en: 'Tuning Knob' },
};

export function RepairWorkbenchHUD({
  lang,
  activeTool,
  radioState,
  activeJob,
  hoveredPart,
  inventory,
  multimeterReading,
  feedbackMsg,
  onSelectTool,
  onRotateLeft,
  onRotateRight,
  onFlip,
  onTestPower,
  onCompleteJob,
  onOpenTutorial,
  onExit,
}: RepairWorkbenchHUDProps) {
  const isRtl = lang === 'ar-eg';
  const screwsOut = radioState.screwsRemoved.filter(Boolean).length;
  const wiresOut =
    Number(radioState.wiresDisconnected.red) +
    Number(radioState.wiresDisconnected.black) +
    Number(radioState.wiresDisconnected.yellow);
  const reassembled = isRadioReassembled(radioState);
  const canDeliver = radioState.capacitorReplaced && radioState.testedPowerOn && radioState.radioPoweredOn && reassembled;

  let guideText = t(lang, 'repairHintScrews');
  if (canDeliver) guideText = t(lang, 'repairHintReady');
  else if (radioState.capacitorReplaced) guideText = t(lang, 'repairHintReassemble');
  else if (radioState.testedWithMultimeter) guideText = t(lang, 'repairHintReplace');
  else if (wiresOut === 3) guideText = t(lang, 'repairHintTest');
  else if (radioState.backCoverRemoved) guideText = t(lang, 'repairHintWires');
  else if (screwsOut === 4) guideText = t(lang, 'repairHintCover');

  const getDurability = (itemId: string) => {
    const it = inventory.find((x) => x.id === itemId);
    return it ? Math.round(it.durability ?? 100) : 0;
  };
  const capQty = inventory.find((x) => x.id === 'part_capacitor')?.quantity ?? 0;

  const tools: { id: RepairTool; label: string; icon: typeof Hand; badge?: string }[] = [
    { id: 'hand', label: t(lang, 'toolHand'), icon: Hand },
    { id: 'screwdriver', label: t(lang, 'toolScrewdriver'), icon: Wrench, badge: `${getDurability('tool_screwdriver')}%` },
    { id: 'flathead', label: isRtl ? 'مفك عادة' : 'Flathead', icon: Wrench },
    { id: 'pliers', label: t(lang, 'toolPliers'), icon: Scissors, badge: `${getDurability('tool_pliers')}%` },
    { id: 'tweezers', label: isRtl ? 'ملقط دقيق' : 'Tweezers', icon: Scissors },
    { id: 'multimeter', label: t(lang, 'toolMultimeter'), icon: Gauge, badge: `${getDurability('tool_multimeter')}%` },
    { id: 'soldering', label: t(lang, 'toolSoldering'), icon: Flame, badge: `${getDurability('tool_soldering')}%` },
    { id: 'part', label: t(lang, 'toolPart'), icon: Cpu, badge: `×${capQty}` },
  ];

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-25 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-col gap-1.5 max-w-md">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#0a1628]/92 border border-white/20 text-[#fef3c7] flex items-center gap-1.5 text-xs font-bold hover:border-[#f5a623] cursor-pointer"
            >
              <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
              <span>{t(lang, 'exitBench')}</span>
            </button>
            <div className="bg-[#0a1628]/90 border border-[#f5a623]/35 rounded-xl px-3 py-2 text-xs font-bold text-[#fbbf24]">
              {activeJob ? (isRtl ? activeJob.titleAr : activeJob.titleEn) : t(lang, 'workbenchTitle')}
            </div>
            {onOpenTutorial && (
              <button
                type="button"
                onClick={() => onOpenTutorial(undefined)}
                title={isRtl ? 'شرح العدد' : 'Tool Guide'}
                className="min-h-[40px] px-3 rounded-xl bg-[#0a1628]/92 border border-[#22d3ee]/45 text-[#67e8f9] flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                <span className="hidden sm:inline">{isRtl ? 'شرح' : 'Guide'}</span>
              </button>
            )}
          </div>
          <div className="bg-[#0a1628]/88 border border-white/12 rounded-xl px-3.5 py-2 text-xs text-[#e8eef6]">
            {guideText}
          </div>
          {feedbackMsg && (
            <div className="bg-[#163056]/95 border border-[#f5a623]/60 rounded-lg px-3 py-1.5 text-xs font-bold text-[#fde68a]">
              {feedbackMsg}
            </div>
          )}
        </div>

        {/* Top End: Live Multimeter Readout + Radio Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="bg-[#0a1628]/92 border border-[#f5a623]/40 rounded-xl px-3 py-2 flex items-center gap-3">
            <div className="text-[10px] font-bold text-[#cbd5e1]">DMM</div>
            <div className="font-num text-sm font-bold text-[#4ade80]">{multimeterReading}</div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRotateLeft}
              title={t(lang, 'rotateLeft')}
              className="w-10 h-10 rounded-xl bg-[#0a1628]/90 border border-white/15 flex items-center justify-center text-[#fef3c7] hover:border-[#f5a623] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onRotateRight}
              title={t(lang, 'rotateRight')}
              className="w-10 h-10 rounded-xl bg-[#0a1628]/90 border border-white/15 flex items-center justify-center text-[#fef3c7] hover:border-[#f5a623] cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onFlip}
              className="min-h-[40px] px-3 rounded-xl bg-[#0a1628]/90 border border-white/15 flex items-center gap-1.5 text-xs font-bold text-[#fef3c7] hover:border-[#f5a623] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#fbbf24]" />
              <span>{t(lang, 'flipRadio')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hover Part Label */}
      <div className="flex justify-center">
        {hoveredPart && (
          <div className="bg-[#0a1628]/92 border border-[#f5a623]/60 rounded-lg px-3.5 py-1 text-xs font-bold text-[#fef3c7]">
            {isRtl ? PART_NAMES[hoveredPart].ar : PART_NAMES[hoveredPart].en}
          </div>
        )}
      </div>

      {/* BOTTOM TOOL DOCK */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pointer-events-auto">
        <div className="flex flex-wrap items-center justify-center gap-1.5 bg-[#0a1628]/94 border border-[#f5a623]/35 rounded-2xl p-1.5">
          {tools.map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                className={`min-h-[46px] px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#f5a623] text-[#0a1628]'
                    : 'bg-[#142742] text-[#e2e8f0] hover:bg-[#1e3a61]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tool.label}</span>
                {tool.badge && (
                  <span className={`font-num text-[10px] ${active ? 'text-[#0a1628]/80' : 'text-[#fbbf24]'}`}>
                    {tool.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTestPower}
            className="min-h-[46px] px-4 rounded-xl bg-[#163056] hover:bg-[#1e3f70] border border-[#38bdf8]/50 text-[#e0f2fe] flex items-center gap-2 text-xs font-extrabold cursor-pointer whitespace-nowrap"
          >
            <Power className="w-4 h-4 text-[#38bdf8]" />
            <span>{t(lang, 'powerTest')}</span>
          </button>

          {canDeliver && (
            <button
              type="button"
              onClick={onCompleteJob}
              className="min-h-[46px] px-5 rounded-xl bg-[#16a34a] hover:bg-[#22c55e] text-white flex items-center gap-2 text-xs font-extrabold cursor-pointer whitespace-nowrap shadow-lg"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t(lang, 'finishJob')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
