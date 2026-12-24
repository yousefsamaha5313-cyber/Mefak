import { useState } from 'react';
import {
  X,
  MessageCircle,
  Compass,
  ShoppingBag,
  Briefcase,
  Handshake,
  Heart,
  Clock,
  CheckCircle2,
  Landmark,
} from 'lucide-react';
import { BUSINESS_CATALOG } from '../data/businesses';
import { ALL_ITEMS_BY_ID } from '../data/catalog';
import { CITY_DISTRICTS } from '../data/cityMap';
import { getNpcTaskOffer } from '../data/npcs';
import {
  Language,
  NpcActiveTask,
  NpcProfile,
  NpcRelationState,
  WaypointState,
} from '../types';

interface NpcInteractModalProps {
  lang: Language;
  npc: NpcProfile;
  money: number;
  isUnlimitedMoney: boolean;
  day: number;
  relation: NpcRelationState;
  activeTask: NpcActiveTask | null;
  onChatBoost: (npcId: string) => void;
  onSetWaypoint: (wp: WaypointState) => void;
  onBuyFromNpc: (itemId: string, priceEgp: number, npcNameAr: string, npcNameEn: string) => void;
  onAcceptTask: (task: NpcActiveTask) => void;
  onCompleteTask: (task: NpcActiveTask) => void;
  onOpenBusiness: (bizId: string) => void;
  hiredBusinessIds?: string[];
  onApplyForJob?: (bizId: string) => void;
  onOpenBankApp?: () => void;
  onClose: () => void;
}

export function NpcInteractModal({
  lang,
  npc,
  money,
  isUnlimitedMoney,
  day,
  relation,
  activeTask,
  onChatBoost,
  onSetWaypoint,
  onBuyFromNpc,
  onAcceptTask,
  onCompleteTask,
  onOpenBusiness,
  hiredBusinessIds = [],
  onApplyForJob,
  onOpenBankApp,
  onClose,
}: NpcInteractModalProps) {
  const isRtl = lang === 'ar-eg';
  const [lineIdx, setLineIdx] = useState(relation.chats % npc.greetingsAr.length);
  const [negotiateDiscount, setNegotiateDiscount] = useState(0);
  const [replyText, setReplyText] = useState<string>('');
  const district = CITY_DISTRICTS.find((d) => d.id === npc.districtId);
  const linkedBiz = npc.linkedBusinessId
    ? BUSINESS_CATALOG.find((b) => b.id === npc.linkedBusinessId) ?? null
    : null;
  const isHiredHere = linkedBiz ? hiredBusinessIds.includes(linkedBiz.id) : false;

  const taskOffer = getNpcTaskOffer(npc, day + relation.tasksDone + npc.nameEn.length);
  const thisNpcHasActiveTask = activeTask && activeTask.npcId === npc.id;

  const handleTalk = () => {
    const nextIdx = (lineIdx + 1) % npc.greetingsAr.length;
    setLineIdx(nextIdx);
    onChatBoost(npc.id);
    setReplyText(isRtl ? npc.tipAr : npc.tipEn);
  };

  const handleDirections = (targetX: number, targetZ: number, labelAr: string, labelEn: string) => {
    onSetWaypoint({ id: `dir_${labelEn}`, x: targetX, z: targetZ, labelAr, labelEn });
    setReplyText(
      isRtl
        ? `اتفضل — علمتلك الطريق إلى "${labelAr}" على الخريطة!`
        : `Done! I placed a 3D waypoint to "${labelEn}" on your map.`
    );
  };

  const handleNegotiate = () => {
    if (relation.affinity >= 25 || negotiateDiscount === 0) {
      const pct = relation.affinity >= 50 ? 20 : relation.affinity >= 25 ? 12 : 8;
      setNegotiateDiscount(pct);
      setReplyText(
        isRtl
          ? `عشان خاطرك يا معلم عملتلك خصم ${pct}% النهاردة!`
          : `Since we are friendly, I will give you ${pct}% off today!`
      );
    } else {
      setReplyText(
        isRtl
          ? 'ده آخر سعر أقدر أنزله، البضاعة غالية يا أسطى.'
          : 'That is the lowest I can go — goods cost more lately.'
      );
    }
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-45 flex items-center justify-center safe-pad-modal bg-black/72">
      <div className="w-full max-w-3xl max-h-[90dvh] rounded-2xl bg-[#0b1829] border-2 border-[#f5a623]/60 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#122644] border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-full border-2 border-[#fbbf24] flex items-center justify-center text-white font-extrabold text-sm shrink-0"
              style={{ backgroundColor: `#${npc.colorHex.toString(16).padStart(6, '0')}` }}
            >
              {(isRtl ? npc.nameAr : npc.nameEn).slice(0, 1)}
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-extrabold text-[#fef3c7] truncate">
                {isRtl ? npc.nameAr : npc.nameEn}
              </div>
              <div className="text-[11px] text-[#cbd5e1] flex items-center gap-2 flex-wrap">
                <span>{district ? (isRtl ? district.nameAr : district.nameEn) : ''}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-[#93c5fd]">
                  <Clock className="w-3 h-3" />
                  {isRtl ? npc.scheduleAr : npc.scheduleEn}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="px-2.5 py-1 rounded-lg bg-[#0c1a2e] border border-[#f43f5e]/40 flex items-center gap-1 text-xs font-num font-bold text-[#fda4af]">
              <Heart className="w-3.5 h-3.5 fill-[#f43f5e] text-[#f43f5e]" />
              <span>{relation.affinity}%</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#fef3c7] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto mefak-scroll p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
          {/* Dialogue & Quick Actions */}
          <div className="md:col-span-3 flex flex-col gap-3">
            <div className="p-3.5 rounded-2xl bg-[#132944] border border-[#f5a623]/35 text-sm text-[#fef3c7] leading-relaxed">
              “{isRtl ? npc.greetingsAr[lineIdx] : npc.greetingsEn[lineIdx]}”
              {replyText && (
                <div className="mt-2 pt-2 border-t border-white/10 text-xs text-[#fde68a]">
                  {replyText}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleTalk}
                className="min-h-[42px] px-3 rounded-xl bg-[#1e3a5f] hover:bg-[#254b7a] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#38bdf8]" />
                <span>{isRtl ? 'كمّل كلام (+علاقة)' : 'Chat (+Relation)'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleDirections(185, 22, 'كورنيش بحيرة التمساح', 'Lake Timsah Corniche')}
                className="min-h-[42px] px-3 rounded-xl bg-[#1e3a5f] hover:bg-[#254b7a] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#4ade80]" />
                <span>{isRtl ? 'اسأل عن الطريق للبحيرة' : 'Ask Directions'}</span>
              </button>

              {linkedBiz && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenBusiness(linkedBiz.id)}
                    className="min-h-[42px] px-3 rounded-xl bg-[#f5a623] hover:bg-[#fbbf24] text-[#0a1628] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Briefcase className="w-4 h-4" />
                    <span>{isRtl ? 'افتح المكان / خدمات' : 'Open Place / Services'}</span>
                  </button>
                  {linkedBiz.jobRole && onApplyForJob && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyForJob(linkedBiz.id);
                        setReplyText(
                          isHiredHere
                            ? isRtl
                              ? 'إنت أصلاً متعيّن عندنا! تقدر تبدأ ورديتك من شاشة المحل.'
                              : 'You are already hired here! Start your shift from the shop panel.'
                            : isRtl
                            ? 'تم استلام طلب التوظيف ومراجعته حالياً!'
                            : 'Your job application is being reviewed right now!'
                        );
                      }}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                        isHiredHere
                          ? 'bg-[#14532d] text-[#86efac] border border-[#4ade80]/50'
                          : 'bg-[#22c55e] hover:bg-[#4ade80] text-[#052e16]'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {isHiredHere
                          ? isRtl ? 'متعيّن هنا ✓' : 'Hired Here ✓'
                          : isRtl ? 'قدّم على شغل' : 'Apply for Job'}
                      </span>
                    </button>
                  )}
                  {linkedBiz.buildingKind === 'bank' && onOpenBankApp && (
                    <button
                      type="button"
                      onClick={onOpenBankApp}
                      className="min-h-[42px] px-3 rounded-xl bg-[#0284c7] hover:bg-[#0ea5e9] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer col-span-2"
                    >
                      <Landmark className="w-4 h-4" />
                      <span>{isRtl ? 'افتح حساب بنكي / استخدم البطاقة' : 'Open Bank Account / Banking'}</span>
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Micro-Task Offer */}
            <div className="p-3 rounded-xl bg-[#0f2238] border border-[#22c55e]/35 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#86efac]">
                  {thisNpcHasActiveTask
                    ? isRtl ? 'مهمة شغالة معاك حالياً' : 'Active Task for You'
                    : isRtl ? 'مهمة وطلب جانبي' : 'Available Side Task'}
                </span>
                <span className="font-num text-[#fbbf24]">
                  {thisNpcHasActiveTask ? activeTask.rewardEgp : taskOffer.rewardEgp} {isRtl ? 'ج.م' : 'EGP'}
                </span>
              </div>
              <div className="text-xs text-[#e2e8f0]">
                {thisNpcHasActiveTask
                  ? isRtl ? activeTask.titleAr : activeTask.titleEn
                  : isRtl ? taskOffer.titleAr : taskOffer.titleEn}
              </div>
              {thisNpcHasActiveTask ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleDirections(
                        activeTask.targetX,
                        activeTask.targetZ,
                        activeTask.targetLabelAr,
                        activeTask.targetLabelEn
                      )
                    }
                    className="flex-1 py-2 rounded-lg bg-[#1e3a5f] text-[#93c5fd] text-xs font-bold cursor-pointer"
                  >
                    {isRtl ? 'حدد المكان' : 'Set Waypoint'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onCompleteTask(activeTask)}
                    className="flex-1 py-2 rounded-lg bg-[#16a34a] hover:bg-[#22c55e] text-white text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'سلّم واقبض' : 'Complete & Collect'}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={Boolean(activeTask)}
                  onClick={() =>
                    onAcceptTask({
                      ...taskOffer,
                      npcId: npc.id,
                      acceptedDay: day,
                    })
                  }
                  className={`py-2 rounded-lg text-xs font-extrabold ${
                    activeTask
                      ? 'bg-white/10 text-white/35 cursor-not-allowed'
                      : 'bg-[#22c55e] hover:bg-[#4ade80] text-[#052e16] cursor-pointer'
                  }`}
                >
                  {activeTask
                    ? isRtl ? 'خلّص مهمتك الحالية الأول' : 'Finish your current task first'
                    : isRtl ? 'اقبل المهمة' : 'Accept Task'}
                </button>
              )}
            </div>
          </div>

          {/* Trading / Negotiation panel */}
          <div className="md:col-span-2 flex flex-col gap-2 bg-[#0f2238] border border-white/10 rounded-xl p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#fef3c7] flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-[#f5a623]" />
                {isRtl ? 'بيع وشراء مباشر' : 'Direct Trade'}
              </span>
              {npc.tradeItemIds && npc.tradeItemIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleNegotiate}
                  className="px-2 py-1 rounded-lg bg-[#422006] border border-[#facc15]/50 text-[#fde047] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Handshake className="w-3 h-3" />
                  <span>{isRtl ? 'فاصل في السعر' : 'Negotiate'}</span>
                </button>
              )}
            </div>
            <div className="text-[11px] text-[#94a3b8]">
              {isRtl ? `سكنه: ${npc.homeAr}` : `Home: ${npc.homeEn}`}
            </div>

            {npc.tradeItemIds && npc.tradeItemIds.length > 0 ? (
              <div className="flex flex-col gap-1.5 mt-1">
                {npc.tradeItemIds.map((itemId) => {
                  const def = ALL_ITEMS_BY_ID[itemId];
                  if (!def) return null;
                  const finalPrice = Math.max(1, Math.round(def.priceEgp * (1 - negotiateDiscount / 100)));
                  const canAfford = isUnlimitedMoney || money >= finalPrice;
                  return (
                    <div
                      key={itemId}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#152b47] border border-white/10"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#fef3c7] truncate">
                          {isRtl ? def.nameAr : def.nameEn}
                        </div>
                        <div className="text-[10px] font-num text-[#fbbf24]">
                          {finalPrice} {isRtl ? 'ج.م' : 'EGP'}
                          {negotiateDiscount > 0 && (
                            <span className="ms-1 text-[#4ade80]">(-{negotiateDiscount}%)</span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyFromNpc(itemId, finalPrice, npc.nameAr, npc.nameEn)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 ${
                          canAfford
                            ? 'bg-[#f5a623] text-[#0a1628] cursor-pointer'
                            : 'bg-white/10 text-white/35 cursor-not-allowed'
                        }`}
                      >
                        {isRtl ? 'اشتري' : 'Buy'}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-[#94a3b8] py-4 text-center">
                {isRtl
                  ? 'الشخصية دي مش بتبيع حاجات مباشرة، لكن تقدر تدردش وتاخد مهام أو تسأل عن الطريق.'
                  : 'No goods for sale directly — chat, get directions, or accept a task!'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
