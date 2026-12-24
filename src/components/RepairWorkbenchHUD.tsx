import { useState, useEffect } from 'react';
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
  Lightbulb,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
  Crosshair,
  Package,
  CornerDownLeft,
  Grip,
} from 'lucide-react';
import { t } from '../data/i18n';
import { isRadioReassembled } from '../data/repairs';
import { FirstRepairTutorialStep } from '../data/tutorials';
import {
  InventoryItem,
  Language,
  MultimeterMode,
  MultimeterTelemetry,
  RadioRepairState,
  RepairJob,
  RepairPartId,
  RepairTool,
  ToolTutorialId,
} from '../types';
import { MULTIMETER_MODES } from '../game/multimeter3D';
import { HandheldToolTelemetry, TOOL_SLOTS } from '../game/handTools3D';
import { MefakBrandLogo } from './MefakBrandLogo';

interface RepairWorkbenchHUDProps {
  lang: Language;
  activeTool: RepairTool;
  radioState: RadioRepairState;
  activeJob: RepairJob | undefined;
  hoveredPart: RepairPartId | null;
  inventory: InventoryItem[];
  multimeterReading: string;
  multimeterMode: MultimeterMode;
  multimeterTelemetry: MultimeterTelemetry | null;
  feedbackMsg: string;
  isFirstRepairTutorial: boolean;
  tutorialStep: FirstRepairTutorialStep | null;
  optionalToolTip: { tool: RepairTool; titleAr: string; titleEn: string; textAr: string; textEn: string } | null;
  onDismissToolTip: () => void;
  onReplayVoice?: () => void;
  onSelectTool: (tool: RepairTool) => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onFlip: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onResetCamera?: () => void;
  onSetMultimeterMode?: (mode: MultimeterMode) => void;
  onResetProbes?: () => void;
  onTestPower: () => void;
  onCompleteJob: () => void;
  onOpenTutorial?: (toolId?: ToolTutorialId) => void;
  handToolTel?: HandheldToolTelemetry | null;
  onTwistStart?: (dir: -1 | 1) => void;
  onTwistStop?: () => void;
  onToggleSqueeze?: () => void;
  onManualAction?: () => void;
  onPutBackTool?: () => void;
  onPickUpTray?: () => void;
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
  multimeterMode,
  multimeterTelemetry,
  feedbackMsg,
  isFirstRepairTutorial,
  tutorialStep,
  optionalToolTip,
  onDismissToolTip,
  onReplayVoice,
  onSelectTool,
  onRotateLeft,
  onRotateRight,
  onFlip,
  onZoomIn,
  onZoomOut,
  onResetCamera,
  onSetMultimeterMode,
  onResetProbes,
  onTestPower,
  onCompleteJob,
  onOpenTutorial,
  handToolTel,
  onTwistStart,
  onTwistStop,
  onToggleSqueeze,
  onManualAction,
  onPutBackTool,
  onPickUpTray,
  onExit,
}: RepairWorkbenchHUDProps) {
  const isRtl = lang === 'ar-eg';
  const [hintOpen, setHintOpen] = useState(false);

  // Reset optional hint visibility when the job changes or closes
  useEffect(() => {
    setHintOpen(false);
  }, [activeJob?.id]);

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

  const reqTool = isFirstRepairTutorial ? tutorialStep?.requiredTool : undefined;
  const reqBtn = isFirstRepairTutorial ? tutorialStep?.highlightButton : undefined;

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-25 pointer-events-none flex flex-col justify-between safe-pad hud-scale-zone">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-col gap-1.5 max-w-[290px] sm:max-w-[335px]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#0a1628]/92 border border-white/20 text-[#fef3c7] flex items-center gap-1.5 text-xs font-bold hover:border-[#f5a623] cursor-pointer"
            >
              <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
              <span>{t(lang, 'exitBench')}</span>
            </button>
            <div className="bg-[#0a1628]/90 border border-[#f5a623]/35 rounded-xl px-2.5 py-1.5 flex items-center gap-2 text-xs font-bold text-[#fbbf24]">
              <MefakBrandLogo size="xs" bordered={false} />
              <span>{activeJob ? (isRtl ? activeJob.titleAr : activeJob.titleEn) : t(lang, 'workbenchTitle')}</span>
            </div>

            {/* After first mission: optional Hint button (never automatic!) */}
            {!isFirstRepairTutorial && (
              <button
                type="button"
                onClick={() => setHintOpen((v) => !v)}
                className={`min-h-[40px] px-3 rounded-xl border flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                  hintOpen
                    ? 'bg-[#f5a623] text-[#0a1628] border-[#f5a623]'
                    : 'bg-[#0a1628]/92 border-[#f5a623]/40 text-[#fde68a]'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
                <span>{isRtl ? 'تلميح' : 'Hint'}</span>
              </button>
            )}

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

          {/* FIRST REPAIR MISSION ONLY: Full guided step-by-step tutorial panel */}
          {isFirstRepairTutorial && tutorialStep && (
            <div className="bg-[#0a1628]/95 border-2 border-[#22d3ee]/75 rounded-2xl p-3 flex flex-col gap-1.5 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#22d3ee] text-[#051923] font-num text-[11px] font-extrabold">
                    {tutorialStep.stepNumber}/{tutorialStep.totalSteps}
                  </span>
                  <span className="text-xs font-extrabold text-[#fef3c7]">
                    {isRtl ? tutorialStep.titleAr : tutorialStep.titleEn}
                  </span>
                </div>
                {onReplayVoice && (
                  <button
                    type="button"
                    onClick={onReplayVoice}
                    title={isRtl ? 'اسمع الشرح تاني' : 'Replay voice cue'}
                    className="w-7 h-7 rounded-lg bg-[#163056] border border-[#22d3ee]/45 flex items-center justify-center text-[#67e8f9] hover:bg-[#1e3f70] cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <p className="text-xs text-[#e8eef6] leading-relaxed">
                {isRtl ? tutorialStep.instructionAr : tutorialStep.instructionEn}
              </p>

              <div className="text-[11px] text-[#93c5fd] bg-[#10243f] border border-[#22d3ee]/25 rounded-lg px-2.5 py-1.5">
                {isRtl ? tutorialStep.toolTipAr : tutorialStep.toolTipEn}
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] font-extrabold text-[#fde047]">
                  {isRtl ? tutorialStep.demoActionAr : tutorialStep.demoActionEn}
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden max-w-[110px]">
                  <div
                    className="h-full bg-[#22d3ee] transition-all duration-300"
                    style={{ width: `${Math.round((tutorialStep.stepNumber / tutorialStep.totalSteps) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Subsequent missions: Optional hint ONLY when player clicked Hint */}
          {!isFirstRepairTutorial && hintOpen && (
            <div className="bg-[#0a1628]/92 border border-[#f5a623]/45 rounded-xl px-3.5 py-2 text-xs text-[#fde68a] flex items-center justify-between gap-2">
              <span>{guideText}</span>
              <button
                type="button"
                onClick={() => setHintOpen(false)}
                className="text-[#cbd5e1] hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Short optional non-blocking explanation when a brand-new tool is selected after mission 1 */}
          {!isFirstRepairTutorial && optionalToolTip && (
            <div className="bg-[#10243f]/94 border border-[#22d3ee]/50 rounded-xl px-3 py-2 text-[11px] text-[#e0f2fe] flex items-start justify-between gap-2">
              <div>
                <div className="font-extrabold text-[#67e8f9]">
                  {isRtl ? optionalToolTip.titleAr : optionalToolTip.titleEn}
                </div>
                <div className="mt-0.5 text-[#cbd5e1]">
                  {isRtl ? optionalToolTip.textAr : optionalToolTip.textEn}
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissToolTip}
                className="text-[#94a3b8] hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {feedbackMsg && (
            <div className="bg-[#163056]/95 border border-[#f5a623]/60 rounded-lg px-3 py-1.5 text-xs font-bold text-[#fde68a]">
              {feedbackMsg}
            </div>
          )}
        </div>

        {/* Top End: Live Multimeter Readout + Camera & Radio Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="bg-[#0a1628]/92 border border-[#f5a623]/40 rounded-xl px-3 py-1.5 flex items-center gap-2.5">
            <div className="text-[10px] font-bold text-[#cbd5e1] flex flex-col leading-tight">
              <span>DMM</span>
              <span className="text-[9px] text-[#facc15] font-num">
                {MULTIMETER_MODES.find((m) => m.id === multimeterMode)?.shortLabel ?? 'DC V'}
              </span>
            </div>
            <div
              className={`font-num text-sm font-bold ${
                multimeterTelemetry?.status === 'short'
                  ? 'text-[#f87171]'
                  : multimeterTelemetry?.status === 'invalid'
                  ? 'text-[#fbbf24]'
                  : 'text-[#4ade80]'
              }`}
            >
              {multimeterTelemetry
                ? `${multimeterTelemetry.reading} ${multimeterTelemetry.unit}`
                : multimeterReading}
            </div>
          </div>

          {activeTool === 'multimeter' && (
            <div className="bg-[#0a1628]/95 border border-[#eab308]/55 rounded-xl p-1.5 flex flex-col gap-1 max-w-[310px]">
              <div className="flex items-center gap-1 flex-wrap justify-end">
                {MULTIMETER_MODES.map((m) => {
                  const active = multimeterMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSetMultimeterMode?.(m.id)}
                      className={`px-2 py-1 rounded-lg font-num text-[11px] font-extrabold cursor-pointer border transition-colors ${
                        active
                          ? 'bg-[#eab308] text-[#0a1628] border-[#fef08a]'
                          : 'bg-[#142742] text-[#e2e8f0] border-white/10 hover:border-[#eab308]/60'
                      }`}
                    >
                      {m.shortLabel}
                    </button>
                  );
                })}
                {onResetProbes && (
                  <button
                    type="button"
                    onClick={onResetProbes}
                    title={isRtl ? 'رجّع السلكين' : 'Reset Probes'}
                    className="px-2 py-1 rounded-lg text-[10px] font-bold bg-[#1e293b] text-[#cbd5e1] border border-white/15 hover:border-[#f5a623] cursor-pointer"
                  >
                    {isRtl ? 'رجّع الأسلاك' : 'Reset'}
                  </button>
                )}
              </div>
              <div className="text-[10px] leading-snug text-[#fde68a] text-center px-1">
                {multimeterTelemetry
                  ? isRtl
                    ? multimeterTelemetry.hintAr
                    : multimeterTelemetry.hintEn
                  : isRtl
                  ? 'اسحب السلك الأحمر (+) والأسود (-) على النقط النحاسية'
                  : 'Drag Red (+) & Black (-) probes onto glowing metal pads'}
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {onZoomOut && (
              <button
                type="button"
                onClick={onZoomOut}
                title={isRtl ? 'تصغير' : 'Zoom Out'}
                className="w-9 h-9 rounded-xl bg-[#0a1628]/90 border border-white/15 flex items-center justify-center text-[#fef3c7] hover:border-[#f5a623] cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
            )}
            {onZoomIn && (
              <button
                type="button"
                onClick={onZoomIn}
                title={isRtl ? 'تكبير' : 'Zoom In'}
                className="w-9 h-9 rounded-xl bg-[#0a1628]/90 border border-white/15 flex items-center justify-center text-[#fef3c7] hover:border-[#f5a623] cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            )}
            {onResetCamera && (
              <button
                type="button"
                onClick={onResetCamera}
                title={isRtl ? 'إعادة الكاميرا' : 'Reset Camera'}
                className="w-9 h-9 rounded-xl bg-[#0a1628]/90 border border-white/15 flex items-center justify-center text-[#fef3c7] hover:border-[#f5a623] cursor-pointer"
              >
                <Crosshair className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onRotateLeft}
              title={t(lang, 'rotateLeft')}
              className="w-9 h-9 rounded-xl bg-[#0a1628]/90 border border-white/15 flex items-center justify-center text-[#fef3c7] hover:border-[#f5a623] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onRotateRight}
              title={t(lang, 'rotateRight')}
              className="w-9 h-9 rounded-xl bg-[#0a1628]/90 border border-white/15 flex items-center justify-center text-[#fef3c7] hover:border-[#f5a623] cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onFlip}
              className={`min-h-[40px] px-3 rounded-xl bg-[#0a1628]/90 flex items-center gap-1.5 text-xs font-bold text-[#fef3c7] cursor-pointer border-2 ${
                reqBtn === 'flip'
                  ? 'border-[#22d3ee] shadow-[0_0_16px_rgba(34,211,238,0.65)]'
                  : 'border-white/15 hover:border-[#f5a623]'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#fbbf24]" />
              <span>{t(lang, 'flipRadio')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hover Part Label + Active Handheld Tool Manual Control Bar */}
      <div className="flex flex-col items-center gap-1.5">
        {hoveredPart && (
          <div className="bg-[#0a1628]/92 border border-[#f5a623]/60 rounded-lg px-3.5 py-1 text-xs font-bold text-[#fef3c7]">
            {isRtl ? PART_NAMES[hoveredPart].ar : PART_NAMES[hoveredPart].en}
          </div>
        )}

        {handToolTel?.heldTool && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 bg-[#0a1628]/94 border-2 border-[#f5a623]/70 rounded-2xl px-3 py-1.5 shadow-xl max-w-[96vw]">
            <div className="flex flex-col leading-tight px-1 max-w-[230px]">
              <span className="text-[11px] font-extrabold text-[#fbbf24]">
                {isRtl
                  ? TOOL_SLOTS[handToolTel.heldTool].labelAr
                  : TOOL_SLOTS[handToolTel.heldTool].labelEn}
              </span>
              <span className="text-[10px] text-[#e2e8f0] leading-snug">
                {isRtl ? handToolTel.hintAr : handToolTel.hintEn}
              </span>
            </div>

            {(handToolTel.heldTool === 'screwdriver' || handToolTel.heldTool === 'flathead') && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onPointerDown={() => onTwistStart?.(-1)}
                  onPointerUp={() => onTwistStop?.()}
                  onPointerLeave={() => onTwistStop?.()}
                  onPointerCancel={() => onTwistStop?.()}
                  disabled={!handToolTel.alignedPart?.startsWith('screw_')}
                  className={`min-h-[42px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-extrabold border-2 select-none touch-none cursor-pointer ${
                    handToolTel.alignedPart?.startsWith('screw_')
                      ? 'bg-[#0ea5e9] active:bg-[#0284c7] text-white border-[#7dd3fc]'
                      : 'bg-[#1e293b] text-[#64748b] border-white/10 cursor-not-allowed'
                  }`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{isRtl ? 'فك' : 'Loosen'}</span>
                </button>
                <button
                  type="button"
                  onPointerDown={() => onTwistStart?.(1)}
                  onPointerUp={() => onTwistStop?.()}
                  onPointerLeave={() => onTwistStop?.()}
                  onPointerCancel={() => onTwistStop?.()}
                  disabled={!handToolTel.alignedPart?.startsWith('screw_')}
                  className={`min-h-[42px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-extrabold border-2 select-none touch-none cursor-pointer ${
                    handToolTel.alignedPart?.startsWith('screw_')
                      ? 'bg-[#f59e0b] active:bg-[#d97706] text-[#0a1628] border-[#fde68a]'
                      : 'bg-[#1e293b] text-[#64748b] border-white/10 cursor-not-allowed'
                  }`}
                >
                  <RotateCw className="w-4 h-4" />
                  <span>{isRtl ? 'ربط' : 'Tighten'}</span>
                </button>
                {handToolTel.alignedPart?.startsWith('screw_') && (
                  <div className="flex flex-col items-center min-w-[68px]">
                    <span className="font-num text-[10px] font-bold text-[#fde68a]">
                      {Math.round(handToolTel.progress * 100)}%
                    </span>
                    <div className="w-16 h-2 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full bg-[#38bdf8] transition-all duration-75"
                        style={{ width: `${Math.round(handToolTel.progress * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {(handToolTel.heldTool === 'pliers' || handToolTel.heldTool === 'tweezers') && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleSqueeze?.()}
                  className={`min-h-[42px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-extrabold border-2 cursor-pointer ${
                    handToolTel.jawsClosed
                      ? 'bg-[#eab308] text-[#0a1628] border-[#fef08a]'
                      : 'bg-[#163056] text-[#e0f2fe] border-[#38bdf8]/60'
                  }`}
                >
                  <Grip className="w-4 h-4" />
                  <span>
                    {handToolTel.jawsClosed
                      ? isRtl
                        ? 'افتح الفك'
                        : 'Open'
                      : isRtl
                      ? 'اقفل الفك'
                      : 'Grip'}
                  </span>
                </button>
                {handToolTel.alignedPart &&
                  (handToolTel.actionKind === 'grip_wire' || handToolTel.actionKind === 'pinch_part') && (
                    <button
                      type="button"
                      onClick={() => onManualAction?.()}
                      className="min-h-[42px] px-3 rounded-xl bg-[#16a34a] hover:bg-[#22c55e] text-white border-2 border-[#86efac] text-xs font-extrabold cursor-pointer"
                    >
                      {isRtl ? 'اسحب / ركّب' : 'Pull / Fit'}
                    </button>
                  )}
              </div>
            )}

            {handToolTel.heldTool === 'soldering' && (
              <div className="flex items-center gap-2 px-2 py-1 rounded-xl bg-[#1f2937] border border-[#f97316]/50">
                <Flame
                  className={`w-4 h-4 ${
                    handToolTel.progress > 0.05 ? 'text-[#fb923c]' : 'text-[#94a3b8]'
                  }`}
                />
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-[#fed7aa]">
                    {isRtl ? 'حرارة اللحام' : 'Solder Heat'}{' '}
                    <span className="font-num">{Math.round(handToolTel.progress * 100)}%</span>
                  </span>
                  <div className="w-24 h-2 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-[#f97316] transition-all duration-75"
                      style={{ width: `${Math.round(handToolTel.progress * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {handToolTel.heldTool === 'spare_cap' && (
              <button
                type="button"
                onClick={() => onManualAction?.()}
                disabled={handToolTel.alignedPart !== 'capacitor'}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer ${
                  handToolTel.alignedPart === 'capacitor'
                    ? 'bg-[#16a34a] text-white border-[#86efac]'
                    : 'bg-[#1e293b] text-[#64748b] border-white/10 cursor-not-allowed'
                }`}
              >
                {isRtl ? 'ركّب المكثف' : 'Place Cap'}
              </button>
            )}

            {handToolTel.heldTool === 'parts_tray' && (
              <div className="px-2.5 py-1 rounded-xl bg-[#142742] border border-white/15 text-[11px] font-bold text-[#e2e8f0] font-num">
                {isRtl
                  ? `مسامير: ${handToolTel.screwsInTray}/4${handToolTel.spareCapInTray ? ' • مكثف ✓' : ''}`
                  : `Screws: ${handToolTel.screwsInTray}/4${handToolTel.spareCapInTray ? ' • Cap ✓' : ''}`}
              </div>
            )}

            <button
              type="button"
              onClick={() => onPutBackTool?.()}
              className="min-h-[42px] px-3 rounded-xl bg-[#334155] hover:bg-[#475569] text-[#f8fafc] border border-white/20 flex items-center gap-1.5 text-xs font-bold cursor-pointer"
            >
              <CornerDownLeft className="w-3.5 h-3.5" />
              <span>{isRtl ? 'رجّع العدة' : 'Put Back'}</span>
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM TOOL DOCK — Single compact scrollable row so center 3D radio stays huge & clear */}
      <div className="flex flex-row items-center justify-between gap-2 pointer-events-auto max-w-full">
        <div className="flex flex-nowrap items-center gap-1.5 bg-[#0a1628]/94 border border-[#f5a623]/35 rounded-2xl p-1 overflow-x-auto no-scrollbar max-w-full min-w-0">
          {tools.map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            const highlighted =
              reqTool === tool.id && !active;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                className={`min-h-[46px] px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap border-2 ${
                  active
                    ? 'bg-[#f5a623] text-[#0a1628] border-[#fde047]'
                    : highlighted
                    ? 'bg-[#12304c] text-[#e0f2fe] border-[#22d3ee] shadow-[0_0_16px_rgba(34,211,238,0.65)]'
                    : 'bg-[#142742] text-[#e2e8f0] border-transparent hover:bg-[#1e3a61]'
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
          {onPickUpTray && (
            <button
              type="button"
              onClick={onPickUpTray}
              className={`min-h-[46px] px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap border-2 ${
                handToolTel?.heldTool === 'parts_tray'
                  ? 'bg-[#f5a623] text-[#0a1628] border-[#fde047]'
                  : 'bg-[#142742] text-[#cbd5e1] border-transparent hover:bg-[#1e3a61]'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>{isRtl ? 'العلبة' : 'Tray'}</span>
              {handToolTel && handToolTel.screwsInTray > 0 && (
                <span className={`font-num text-[10px] ${handToolTel.heldTool === 'parts_tray' ? 'text-[#0a1628]/80' : 'text-[#fbbf24]'}`}>
                  {handToolTel.screwsInTray}
                </span>
              )}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTestPower}
            className={`min-h-[46px] px-4 rounded-xl bg-[#163056] hover:bg-[#1e3f70] text-[#e0f2fe] flex items-center gap-2 text-xs font-extrabold cursor-pointer whitespace-nowrap border-2 ${
              reqBtn === 'power_test'
                ? 'border-[#22d3ee] shadow-[0_0_18px_rgba(34,211,238,0.75)]'
                : 'border-[#38bdf8]/50'
            }`}
          >
            <Power className="w-4 h-4 text-[#38bdf8]" />
            <span>{t(lang, 'powerTest')}</span>
          </button>

          {canDeliver && (
            <button
              type="button"
              onClick={onCompleteJob}
              className={`min-h-[46px] px-5 rounded-xl bg-[#16a34a] hover:bg-[#22c55e] text-white flex items-center gap-2 text-xs font-extrabold cursor-pointer whitespace-nowrap shadow-lg border-2 ${
                reqBtn === 'deliver'
                  ? 'border-[#fef08a] shadow-[0_0_20px_rgba(254,240,138,0.75)]'
                  : 'border-transparent'
              }`}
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
