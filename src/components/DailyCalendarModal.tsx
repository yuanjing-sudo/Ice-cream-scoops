import { Calendar, Check, Coins, Flame, Gift, X, Zap } from 'lucide-react';
import { BOOSTER_MAP } from '../game/boosters';
import {
  canClaimDailyReward,
  DAILY_CALENDAR_REWARDS,
  getNextClaimableDay,
  getStreakBonusCoins,
} from '../game/dailyRewards';
import { getCosmeticById } from '../game/progression';
import { getTodayKey } from '../game/rng';
import type { SaveData } from '../game/types';

interface DailyCalendarModalProps {
  save: SaveData;
  onClose: () => void;
  onClaimToday: () => void;
}

export function DailyCalendarModal({
  save,
  onClose,
  onClaimToday,
}: DailyCalendarModalProps) {
  const todayKey = getTodayKey();
  const dr = save.dailyReward;
  const claimable = canClaimDailyReward(dr, todayKey);
  const nextDay = getNextClaimableDay(dr);
  const nextReward = DAILY_CALENDAR_REWARDS[nextDay - 1];
  const streakBonus = getStreakBonusCoins(dr.currentStreak + (claimable ? 1 : 0));

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(58, 36, 30, 0.45)' }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-[#E8D5CD] shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#FFF9F6', color: '#3A241E' }}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#EFE0D9]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FFF0D6] text-[#C97A1A] flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold leading-tight text-[#3A241E]">
                Daily Reward Calendar
              </h2>
              <p className="text-xs text-[#6F4E45] tabular-nums">
                Cycle {dr.cycleCount} · {dr.claimedDays.length}/28 Claimed · Streak {dr.currentStreak} day{dr.currentStreak === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#6F4E45] hover:bg-[#F5E5DF] hover:text-[#3A241E] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto pastel-scroll flex-1 space-y-5">
          {/* Today's Claim Banner */}
          <div className="p-4 sm:p-5 rounded-xl bg-[#FFF3E3] border border-[#EBC68E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#9C6600]">
                <Flame className="w-4 h-4" />
                <span>
                  {claimable
                    ? `Day ${nextDay} Ready to Claim`
                    : `Come back tomorrow for Day ${nextDay}`}
                </span>
              </div>
              <div className="font-display text-lg font-bold text-[#3A241E]">
                {nextReward.title}
                {nextReward.coins ? ` · ${nextReward.coins} coins` : ''}
                {nextReward.boosterId && nextReward.boosterQty
                  ? ` · ${nextReward.boosterQty}× ${BOOSTER_MAP[nextReward.boosterId].shortName}`
                  : ''}
                {nextReward.cosmeticId
                  ? ` · ${getCosmeticById(nextReward.cosmeticId)?.name ?? 'Rare Topping'}`
                  : ''}
              </div>
              {streakBonus > 0 && claimable && (
                <div className="text-xs font-semibold text-[#1B8F7A] tabular-nums">
                  Includes +{streakBonus} streak bonus coins
                </div>
              )}
            </div>

            <button
              disabled={!claimable}
              onClick={onClaimToday}
              className={`py-3 px-6 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 flex items-center justify-center gap-2 transition-colors ${
                claimable
                  ? 'bg-[#D93E6A] hover:bg-[#BE2F59] text-white cursor-pointer shadow-sm'
                  : 'bg-[#EADFD9] text-[#8E776F] cursor-not-allowed'
              }`}
            >
              {claimable ? (
                <>
                  <Gift className="w-4 h-4" />
                  Claim Reward
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Claimed Today
                </>
              )}
            </button>
          </div>

          {/* 4 Weeks x 7 Days Grid */}
          <div className="space-y-4">
            {[1, 2, 3, 4].map((week) => {
              const days = DAILY_CALENDAR_REWARDS.filter((d) => d.week === week);
              return (
                <div key={week}>
                  <div className="flex items-center justify-between text-xs font-semibold text-[#6F4E45] mb-2">
                    <span>Week {week}</span>
                    <span>Day {week * 7} Milestone unlocks a rare 3D topping</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                    {days.map((d) => {
                      const claimed = dr.claimedDays.includes(d.day);
                      const isToday = claimable && d.day === nextDay;
                      const booster = d.boosterId ? BOOSTER_MAP[d.boosterId] : null;
                      const cosmetic = d.cosmeticId ? getCosmeticById(d.cosmeticId) : null;
                      return (
                        <div
                          key={d.day}
                          className={`rounded-xl p-2.5 border flex flex-col justify-between min-h-[104px] text-center ${
                            claimed
                              ? 'bg-[#EDF8F4] border-[#9AD8C5] text-[#1B6B5B]'
                              : isToday
                                ? 'bg-[#FFF0F4] border-[#D93E6A] ring-2 ring-[#D93E6A]/25 text-[#3A241E]'
                                : d.milestone
                                  ? 'bg-[#FFF7E3] border-[#E8C884] text-[#3A241E]'
                                  : 'bg-white border-[#E6D2C9] text-[#3A241E]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
                            <span>D{d.day}</span>
                            {claimed && <Check className="w-3.5 h-3.5 text-[#1B8F7A]" />}
                          </div>

                          <div className="my-1.5 flex flex-col items-center gap-1">
                            {d.milestone ? (
                              <Gift className="w-5 h-5 text-[#C97A1A]" />
                            ) : d.kind === 'coins' ? (
                              <Coins className="w-5 h-5 text-[#C97A1A]" />
                            ) : (
                              <Zap className="w-5 h-5 text-[#D93E6A]" />
                            )}

                            <div className="text-[11px] font-semibold leading-tight">
                              {d.coins ? `${d.coins}c` : ''}
                              {d.coins && booster ? ' + ' : ''}
                              {booster ? `${d.boosterQty}× ${booster.shortName}` : ''}
                            </div>
                            {cosmetic && (
                              <div className="text-[10px] font-medium text-[#9C6600] leading-tight truncate max-w-full">
                                {cosmetic.name}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
