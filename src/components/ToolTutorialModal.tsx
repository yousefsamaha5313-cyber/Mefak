import { useState } from 'react';
import { X, Wrench, CheckCircle2, BookOpen } from 'lucide-react';
import { TOOL_TUTORIALS } from '../data/tutorials';
import { Language, ToolTutorialId } from '../types';
import { MefakBrandLogo } from './MefakBrandLogo';

interface ToolTutorialModalProps {
  lang: Language;
  initialToolId?: ToolTutorialId;
  completedTutorials: ToolTutorialId[];
  onComplete: (id: ToolTutorialId) => void;
  onClose: () => void;
}

export function ToolTutorialModal({
  lang,
  initialToolId,
  completedTutorials,
  onComplete,
  onClose,
}: ToolTutorialModalProps) {
  const isRtl = lang === 'ar-eg';
  const [activeId, setActiveId] = useState<ToolTutorialId>(initialToolId ?? TOOL_TUTORIALS[0].id);
  const tut = TOOL_TUTORIALS.find((x) => x.id === activeId) ?? TOOL_TUTORIALS[0];

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-55 flex items-center justify-center p-3 bg-black/78">
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#0c1a2e] border-2 border-[#f5a623]/65 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#122644] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <MefakBrandLogo size="sm" />
            <BookOpen className="w-5 h-5 text-[#fbbf24]" />
            <h2 className="text-lg font-extrabold text-[#fef3c7]">
              {isRtl ? 'شرح عدد التصليح خطوة بخطوة' : 'Repair Tool Guide'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 p-3 bg-[#081221] border-b border-white/10">
          {TOOL_TUTORIALS.map((item) => {
            const done = completedTutorials.includes(item.id);
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer border ${
                  active ? 'bg-[#f5a623] text-[#0a1628] border-[#f5a623]' : 'bg-[#132944] text-[#e2e8f0] border-white/10'
                }`}
              >
                {done && <CheckCircle2 className="w-3 h-3 text-[#22c55e]" />}
                <span>{isRtl ? item.nameAr : item.nameEn}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 overflow-y-auto mefak-scroll flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center border border-white/25" style={{ backgroundColor: tut.badgeColor }}>
              <Wrench className="w-6 h-6 text-[#0a1628]" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#fef3c7]">{isRtl ? tut.nameAr : tut.nameEn}</h3>
              <p className="text-xs text-[#cbd5e1] mt-0.5">{isRtl ? tut.whatAr : tut.whatEn}</p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#132944] border border-white/10 text-xs text-[#fde68a]">
            <span className="font-extrabold">{isRtl ? 'إمتى تستخدمها: ' : 'When to use: '}</span>
            {isRtl ? tut.whenAr : tut.whenEn}
          </div>

          <div className="flex flex-col gap-2">
            {(isRtl ? tut.stepsAr : tut.stepsEn).map((st, idx) => (
              <div key={st} className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2.5 text-xs text-[#e2e8f0]">
                <span className="w-6 h-6 rounded-full bg-[#f5a623] text-[#0a1628] font-num font-extrabold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span>{st}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              onComplete(tut.id);
              onClose();
            }}
            className="min-h-[44px] w-full rounded-xl bg-[#16a34a] hover:bg-[#22c55e] text-white text-sm font-extrabold cursor-pointer"
          >
            {isRtl ? 'تمام، فهمتها!' : 'Got it!'}
          </button>
        </div>
      </div>
    </div>
  );
}
