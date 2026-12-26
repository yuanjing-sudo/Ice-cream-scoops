import { useState } from 'react';
import { Check, Coins, Play, X, Zap } from 'lucide-react';
import { BOOSTER_DEFS } from '../game/boosters';
import type { BoosterId, GameModeId, LevelConfig, SaveData } from '../game/types';
import { ObjectiveIcon, StarSvg } from './ScoopIcons';

interface PreLevelBoosterModalProps {
  level: LevelConfig;
  mode: GameModeId;
  save: SaveData;
  onClose: () => void;
  onBuyBooster: (id: BoosterId, qty: number, cost: number) => void;
  onLaunch: (level: LevelConfig, mode: GameModeId, selectedBoosters: BoosterId[]) => void;
}

export function PreLevelBoosterModal({
  level,
  mode,
  save,
  onClose,
  onBuyBooster,
  onLaunch,
}: PreLevelBoosterModalProps) {
  const [selected, setSelected] = useState<BoosterId[]>([]);

  const toggleBooster = (id: BoosterId) => {
    const owned = save.boosters[id] ?? 0;
    if (selected.includes(id)) {
      setSelected((prev) => prev.filter((x) => x !== id));
    } else if (owned > 0) {
      setSelected((prev) => [...prev, id]);
    }
  };

  const prevBest = save.levelRecords[level.id]?.bestScore ?? 0;
  const prevStars = save.levelRecords[level.id]?.stars ?? 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(58, 36, 30, 0.45)' }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-[#E8D5CD] shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#FFF9F6', color: '#3A241E' }}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#EFE0D9]">
          <div>
            <div className="text-xs font-semibold text-[#6F4E45]">
              {mode === 'CAMPAIGN' ? `World ${level.worldId} · Level ${level.id}` : mode.replace('_', ' ')} · {level.difficulty}
            </div>
            <h2 className="font-display text-2xl font-bold leading-tight text-[#3A241E] mt-0.5">
              {level.name}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-sm font-bold text-[#C97A1A] tabular-nums">
              <Coins className="w-4 h-4" />
              {save.coins.toLocaleString()}
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#6F4E45] hover:bg-[#F5E5DF] hover:text-[#3A241E] transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto pastel-scroll flex-1 space-y-5">
          {/* Objectives & Moves strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-white border border-[#E6D2C9]">
            <div className="flex flex-wrap items-center gap-4">
              {level.objectives.map((obj) => (
                <div key={obj.id} className="flex items-center gap-2">
                  <ObjectiveIcon obj={obj} size={26} />
                  <div className="leading-tight">
                    <div className="text-[11px] text-[#6F4E45]">{obj.label}</div>
                    <div className="text-sm font-bold text-[#3A241E] tabular-nums">
                      {obj.target.toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-4 border-l border-[#EFE0D9] pl-4">
              <div className="text-center leading-tight">
                <div className="text-[11px] text-[#6F4E45]">Moves</div>
                <div className="font-display text-xl font-bold tabular-nums text-[#3A241E]">
                  {level.moves + (selected.includes('extra_moves') ? 5 : 0)}
                </div>
              </div>
              <div className="flex flex-col items-end">
                <div className="flex items-center gap-0.5">
                  <StarSvg filled={prevStars >= 1} size={15} />
                  <StarSvg filled={prevStars >= 2} size={15} />
                  <StarSvg filled={prevStars >= 3} size={15} />
                </div>
                {prevBest > 0 && (
                  <div className="text-[11px] text-[#6F4E45] tabular-nums">
                    Best {prevBest.toLocaleString()}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pre-Level Boosters Picker */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="font-display text-lg font-bold text-[#3A241E]">
                Pre-Level Boosters
              </h3>
              <span className="text-xs text-[#6F4E45]">
                {selected.length} selected
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BOOSTER_DEFS.map((b) => {
                const owned = save.boosters[b.id] ?? 0;
                const active = selected.includes(b.id);
                const canBuy = save.coins >= b.cost;
                return (
                  <div
                    key={b.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-colors ${
                      active
                        ? 'bg-[#FFF0F4] border-[#D93E6A]'
                        : 'bg-white border-[#E6D2C9]'
                    }`}
                  >
                    <button
                      onClick={() => toggleBooster(b.id)}
                      disabled={owned <= 0 && !active}
                      className={`flex-1 flex items-center gap-2.5 text-left min-w-0 ${
                        owned > 0 || active ? 'cursor-pointer' : 'opacity-70 cursor-not-allowed'
                      }`}
                    >
                      <span
                        className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: active ? b.color : b.accent, color: active ? '#FFFFFF' : b.color }}
                      >
                        {active ? <Check className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#3A241E] truncate">{b.name}</div>
                        <div className="text-[11px] text-[#6F4E45] truncate">{b.effectText}</div>
                      </div>
                    </button>

                    {owned > 0 ? (
                      <button
                        onClick={() => toggleBooster(b.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold tabular-nums shrink-0 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#D93E6A] text-white'
                            : 'bg-[#F5E7E1] text-[#3A241E]'
                        }`}
                      >
                        {active ? 'ON' : `×${owned}`}
                      </button>
                    ) : (
                      <button
                        disabled={!canBuy}
                        onClick={() => onBuyBooster(b.id, 1, b.cost)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                          canBuy
                            ? 'bg-[#FFF0D6] text-[#8A5A00] hover:bg-[#FDE2B0]'
                            : 'bg-[#EDE5E1] text-[#8E776F] cursor-not-allowed'
                        }`}
                      >
                        <Coins className="w-3 h-3" />
                        {b.cost}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => onLaunch(level, mode, selected)}
            className="w-full py-3.5 px-6 rounded-xl bg-[#D93E6A] hover:bg-[#BE2F59] text-white font-semibold text-base flex items-center justify-center gap-2 shadow-md transition-transform active:scale-[0.98] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Start Level{selected.length > 0 ? ` with ${selected.length} Booster${selected.length === 1 ? '' : 's'}` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}
