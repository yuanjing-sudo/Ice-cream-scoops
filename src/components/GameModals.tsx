import { useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Flame,
  Infinity as InfinityIcon,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { FLAVORS, SPECIAL_PIECES } from '../game/flavors';
import { CAMPAIGN_LEVELS, CHALLENGE_LEVELS, WORLDS } from '../game/levels';
import { ACHIEVEMENTS, COSMETICS, evaluateAchievementProgress, getWorldMasteryProgress } from '../game/progression';
import { getTodayKey } from '../game/rng';
import type {
  BaseFlavorId,
  CosmeticItem,
  EndScreenSummary,
  GameModeId,
  LevelConfig,
  ModalId,
  SaveData,
} from '../game/types';
import { MiniScoopSvg, StarSvg } from './ScoopIcons';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose?: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}

function ModalShell({
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-3xl',
  children,
}: ModalShellProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(58, 36, 30, 0.42)' }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-2xl border border-[#E8D5CD] shadow-2xl overflow-hidden`}
        style={{ backgroundColor: '#FFF9F6', color: '#3A241E' }}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#EFE0D9]">
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-[26px] font-bold leading-tight text-[#3A241E]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm text-[#6F4E45] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[#6F4E45] hover:bg-[#F5E5DF] hover:text-[#3A241E] transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        <div className="p-5 sm:p-6 overflow-y-auto pastel-scroll flex-1">{children}</div>
      </div>
    </div>
  );
}

interface GameModalsProps {
  activeModal: ModalId;
  save: SaveData;
  endSummary: EndScreenSummary | null;
  currentMode: GameModeId;
  currentLevelId: number;
  onClose: () => void;
  onStartLevel: (level: LevelConfig, mode: GameModeId) => void;
  onNextLevel: () => void;
  onReplay: () => void;
  onReturnTitle: () => void;
  onResume: () => void;
  onBuyOrEquipCosmetic: (item: CosmeticItem) => void;
  onUpdateSettings: (partial: Partial<SaveData['settings']>) => void;
  onResetProgress: () => void;
}

export function GameModals({
  activeModal,
  save,
  endSummary,
  currentMode,
  currentLevelId,
  onClose,
  onStartLevel,
  onNextLevel,
  onReplay,
  onReturnTitle,
  onResume,
  onBuyOrEquipCosmetic,
  onUpdateSettings,
  onResetProgress,
}: GameModalsProps) {
  const [selectedWorldId, setSelectedWorldId] = useState<number>(() => {
    const w = WORLDS.find((x) => save.currentLevel >= x.startLevel && save.currentLevel <= x.endLevel);
    return w ? w.id : 1;
  });
  const [collectionTab, setCollectionTab] = useState<'flavors' | 'specials' | 'shop'>('flavors');
  const [confirmReset, setConfirmReset] = useState(false);

  if (activeModal === 'NONE') return null;

  if (activeModal === 'LEVELS') {
    const world = WORLDS.find((w) => w.id === selectedWorldId) ?? WORLDS[0];
    const levelsInWorld = CAMPAIGN_LEVELS.filter((l) => l.worldId === world.id);
    const worldStars = levelsInWorld.reduce(
      (sum, l) => sum + (save.levelRecords[l.id]?.stars ?? 0),
      0,
    );
    const mastery = getWorldMasteryProgress(save, world.id);

    return (
      <ModalShell
        title="Campaign Map"
        subtitle={`200 Levels · ${save.totalStars} / 600 Stars Earned`}
        onClose={onClose}
        maxWidth="max-w-4xl"
      >
        {/* World selector tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-2 mb-4 pastel-scroll">
          {WORLDS.map((w) => {
            const active = w.id === selectedWorldId;
            return (
              <button
                key={w.id}
                onClick={() => setSelectedWorldId(w.id)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D93E6A] text-white'
                    : 'bg-[#F5E7E1] text-[#5B3D35] hover:bg-[#ECD6CD]'
                }`}
              >
                {w.id}. {w.name}
              </button>
            );
          })}
        </div>

        {/* World overview line */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-[#EFE0D9]">
          <div>
            <h3 className="font-display text-xl font-bold text-[#3A241E]">{world.name}</h3>
            <p className="text-xs text-[#6F4E45]">{world.subtitle}</p>
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#3A241E] tabular-nums">
            <StarSvg filled size={18} />
            <span>{worldStars} / 75</span>
            <span className="text-[#C7B3AA]">·</span>
            <span className="text-[#6F4E45]">Levels {world.startLevel}–{world.endLevel}</span>
          </div>
        </div>

        {/* Permanent keepsake reward for completing this entire world. */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 mb-4 rounded-xl border border-[#E8D5AF] bg-gradient-to-r from-[#FFF9E9] to-[#FFF1F4]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#F6D88D] text-[#80541B] flex items-center justify-center shrink-0">
              <Award className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#65451E]">World Mastery Keepsake</div>
              <div className="text-xs text-[#765D43] truncate">
                {mastery.claimed ? `Unlocked · ${mastery.reward?.name ?? 'Keepsake'}` : `${mastery.reward?.name ?? 'Special keepsake'} · Complete every level`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#65451E] tabular-nums">
            <span>{mastery.completed}/{mastery.total}</span>
            <span className="w-20 h-2 rounded-full bg-[#EADCC5] overflow-hidden">
              <span className="block h-full rounded-full bg-[#D99B36]" style={{ width: `${mastery.total ? mastery.completed / mastery.total * 100 : 0}%` }} />
            </span>
            {mastery.claimed && <Check className="w-4 h-4 text-[#1B8F7A]" />}
          </div>
        </div>

        {/* 25-level grid */}
        <div className="grid grid-cols-5 sm:grid-cols-5 md:grid-cols-5 gap-2.5">
          {levelsInWorld.map((lvl) => {
            const rec = save.levelRecords[lvl.id];
            const unlocked = lvl.id <= save.highestUnlockedLevel || lvl.id === 1;
            const stars = rec?.stars ?? 0;
            const isBoss = lvl.indexInWorld === 25;
            return (
              <button
                key={lvl.id}
                disabled={!unlocked}
                onClick={() => onStartLevel(lvl, 'CAMPAIGN')}
                className={`relative flex flex-col items-center justify-center rounded-xl py-3 px-2 border transition-transform cursor-pointer ${
                  unlocked
                    ? isBoss
                      ? 'bg-[#FFF0D6] border-[#E0A94E] hover:-translate-y-0.5 text-[#3A241E]'
                      : rec?.completed
                        ? 'bg-white border-[#E4CFC6] hover:border-[#D93E6A] hover:-translate-y-0.5 text-[#3A241E]'
                        : 'bg-[#FFF4F6] border-[#DF9BB0] hover:-translate-y-0.5 text-[#3A241E]'
                    : 'bg-[#F2EAE6] border-[#E3D8D3] text-[#9A857E] opacity-70 cursor-not-allowed'
                }`}
              >
                {unlocked ? (
                  <>
                    <span className="font-display text-lg font-bold tabular-nums leading-none">
                      {lvl.id}
                    </span>
                    <div className="flex items-center gap-0.5 mt-1.5">
                      <StarSvg filled={stars >= 1} size={13} />
                      <StarSvg filled={stars >= 2} size={13} />
                      <StarSvg filled={stars >= 3} size={13} />
                    </div>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 mb-1 opacity-70" />
                    <span className="text-xs font-semibold tabular-nums">{lvl.id}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (activeModal === 'MODES') {
    const todayKey = getTodayKey();
    const dailyDone = save.stats.lastDailyKey === todayKey;

    return (
      <ModalShell
        title="Game Modes"
        subtitle="Six playable ways to scoop, match, and chain reactions"
        onClose={onClose}
        maxWidth="max-w-4xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            onClick={() => onStartLevel(CAMPAIGN_LEVELS[Math.max(0, Math.min(199, save.currentLevel - 1))], 'CAMPAIGN')}
            className="text-left p-5 rounded-xl border border-[#E6CFC6] bg-white hover:border-[#D93E6A] transition-colors cursor-pointer flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2 text-[#D93E6A] font-semibold text-sm mb-2">
                <Trophy className="w-4 h-4" />
                <span>Campaign</span>
              </div>
              <p className="text-xs text-[#6F4E45] leading-relaxed">
                Progress across 8 themed worlds and 200 validated levels with evolving obstacles.
              </p>
            </div>
            <div className="text-xs font-semibold text-[#3A241E] tabular-nums">
              Level {save.currentLevel} · {save.totalStars} stars
            </div>
          </button>

          <button
            onClick={() => onStartLevel(CAMPAIGN_LEVELS[0], 'ENDLESS')}
            className="text-left p-5 rounded-xl border border-[#E6CFC6] bg-white hover:border-[#D93E6A] transition-colors cursor-pointer flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2 text-[#8A5AD9] font-semibold text-sm mb-2">
                <InfinityIcon className="w-4 h-4" />
                <span>Endless Scoop</span>
              </div>
              <p className="text-xs text-[#6F4E45] leading-relaxed">
                Play continuously with six flavours and chase your highest possible score.
              </p>
            </div>
            <div className="text-xs font-semibold text-[#3A241E] tabular-nums">
              Best {save.stats.endlessBestScore.toLocaleString()}
            </div>
          </button>

          <button
            onClick={() => onStartLevel(CAMPAIGN_LEVELS[0], 'DAILY')}
            className="text-left p-5 rounded-xl border border-[#E6CFC6] bg-white hover:border-[#D93E6A] transition-colors cursor-pointer flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2 text-[#C97A1A] font-semibold text-sm mb-2">
                <Sun className="w-4 h-4" />
                <span>Daily Challenge</span>
              </div>
              <p className="text-xs text-[#6F4E45] leading-relaxed">
                A unique curated puzzle seeded fresh for {todayKey}.
              </p>
            </div>
            <div className="text-xs font-semibold text-[#3A241E] tabular-nums">
              {dailyDone ? 'Completed today · Replay' : 'Fresh puzzle ready'}
            </div>
          </button>

          <button
            onClick={() => onStartLevel(CAMPAIGN_LEVELS[0], 'TIME_ATTACK')}
            className="text-left p-5 rounded-xl border border-[#E6CFC6] bg-white hover:border-[#D93E6A] transition-colors cursor-pointer flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2 text-[#D93E6A] font-semibold text-sm mb-2">
                <Timer className="w-4 h-4" />
                <span>Time Attack</span>
              </div>
              <p className="text-xs text-[#6F4E45] leading-relaxed">
                Race a crisp 90-second clock with starter specials to rack up points fast.
              </p>
            </div>
            <div className="text-xs font-semibold text-[#3A241E] tabular-nums">
              Best {save.stats.timeAttackBestScore.toLocaleString()}
            </div>
          </button>

          <button
            onClick={() => onStartLevel(CAMPAIGN_LEVELS[0], 'ZEN')}
            className="text-left p-5 rounded-xl border border-[#E6CFC6] bg-white hover:border-[#D93E6A] transition-colors cursor-pointer flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2 text-[#1B8F7A] font-semibold text-sm mb-2">
                <Wind className="w-4 h-4" />
                <span>Zen Mode</span>
              </div>
              <p className="text-xs text-[#6F4E45] leading-relaxed">
                No move limits, no timers—just soothing pastel cream matches and gentle chimes.
              </p>
            </div>
            <div className="text-xs font-semibold text-[#3A241E] tabular-nums">
              {save.stats.zenMatches} matches played
            </div>
          </button>

          <div className="p-5 rounded-xl border border-[#E6CFC6] bg-[#FFF4F6] flex flex-col justify-between gap-2">
            <div className="flex items-center gap-2 text-[#B84A27] font-semibold text-sm">
              <Flame className="w-4 h-4" />
              <span>Challenge Mode</span>
            </div>
            <p className="text-xs text-[#6F4E45]">
              Pick a handcrafted restriction puzzle below:
            </p>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {CHALLENGE_LEVELS.map((ch, idx) => {
                const done = save.stats.challengesCompleted.includes(String(ch.id));
                return (
                  <button
                    key={ch.id}
                    onClick={() => onStartLevel(ch, 'CHALLENGE')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      done
                        ? 'bg-[#1B8F7A] text-white'
                        : 'bg-white border border-[#E2C6BC] text-[#3A241E] hover:border-[#D93E6A]'
                    }`}
                  >
                    #{idx + 1} {ch.name.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  if (activeModal === 'COLLECTION') {
    const flavors = Object.keys(FLAVORS) as BaseFlavorId[];
    return (
      <ModalShell
        title="Collection & Parlor Shop"
        subtitle={`${save.discoveredFlavors.length}/12 Flavours · ${save.coins.toLocaleString()} Coins`}
        onClose={onClose}
        maxWidth="max-w-4xl"
      >
        <div className="flex items-center gap-1 p-1 bg-[#F2E4DE] rounded-lg w-fit mb-5">
          {(
            [
              ['flavors', 'Flavour Book'],
              ['specials', 'Special Scoops'],
              ['shop', 'Themes & Styles'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setCollectionTab(id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                collectionTab === id
                  ? 'bg-white text-[#3A241E] shadow-sm'
                  : 'text-[#6F4E45] hover:text-[#3A241E]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {collectionTab === 'flavors' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {flavors.map((id) => {
              const f = FLAVORS[id];
              const discovered = save.discoveredFlavors.includes(id);
              return (
                <div
                  key={id}
                  className={`p-4 rounded-xl border ${
                    discovered ? 'bg-white border-[#E6D2C9]' : 'bg-[#F5ECE8] border-[#E5D7D0] opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <MiniScoopSvg flavor={id} size={36} />
                    <div className="min-w-0">
                      <h4 className="font-semibold text-sm text-[#3A241E] truncate">{f.name}</h4>
                      <div className="text-xs text-[#6F4E45]">
                        {f.rarity} · World {f.unlockWorld}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[#6F4E45] leading-relaxed">
                    {discovered ? f.description : `Match this scoop in World ${f.unlockWorld} to record it.`}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {collectionTab === 'specials' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SPECIAL_PIECES.map((sp) => {
              const found = save.discoveredSpecials.includes(sp.id);
              return (
                <div
                  key={sp.id}
                  className={`p-4 rounded-xl border ${
                    found ? 'bg-white border-[#E6D2C9]' : 'bg-[#F7EFEA] border-[#E5D7D0]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h4 className="font-semibold text-sm text-[#3A241E]">{sp.name}</h4>
                    <span className="text-xs text-[#6F4E45]">
                      {sp.rarity} · {found ? 'Discovered' : 'Locked'}
                    </span>
                  </div>
                  <p className="text-xs text-[#5B3D35] font-medium mb-1">{sp.howToMake}</p>
                  <p className="text-xs text-[#6F4E45] leading-relaxed">{sp.effect}</p>
                </div>
              );
            })}
          </div>
        )}

        {collectionTab === 'shop' && (
          <div className="space-y-6">
            {(
              [
                ['scoopStyle', 'Scoop Finishes', save.equippedScoopStyle],
                ['boardTheme', 'Board Trays', save.equippedBoardTheme],
                ['vfxStyle', 'Burst Effects', save.equippedVfxStyle],
                ['envTheme', 'Backgrounds', save.equippedEnvTheme],
              ] as const
            ).map(([cat, label, equipped]) => (
              <div key={cat}>
                <h3 className="font-display text-lg font-bold text-[#3A241E] mb-2.5">{label}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {COSMETICS.filter((c) => c.category === cat).map((item) => {
                    const owned = save.unlockedCosmetics.includes(item.id);
                    const isEq = equipped === item.id;
                    const needsStars = item.unlockStars && save.totalStars < item.unlockStars;
                    const canAfford = save.coins >= item.cost && !needsStars;
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl bg-white border border-[#E6D2C9] flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span
                              className="w-6 h-6 rounded-full border border-[#3A241E]/20 shrink-0"
                              style={{ background: `linear-gradient(135deg, ${item.swatch}, ${item.accent})` }}
                            />
                            <h4 className="font-semibold text-xs text-[#3A241E] truncate">{item.name}</h4>
                          </div>
                          <p className="text-xs text-[#6F4E45] leading-snug">{item.description}</p>
                        </div>
                        <button
                          onClick={() => onBuyOrEquipCosmetic(item)}
                          disabled={!owned && !canAfford}
                          className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                            isEq
                              ? 'bg-[#1B8F7A] text-white'
                              : owned
                                ? 'bg-[#F5E7E1] text-[#3A241E] hover:bg-[#EAD4CC]'
                                : canAfford
                                  ? 'bg-[#D93E6A] text-white hover:bg-[#BE2F59]'
                                  : 'bg-[#EDE5E1] text-[#8E776F] cursor-not-allowed'
                          }`}
                        >
                          {isEq ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              Equipped
                            </>
                          ) : owned ? (
                            'Equip'
                          ) : needsStars ? (
                            `${item.unlockStars}★ Needed`
                          ) : (
                            <>
                              <Coins className="w-3.5 h-3.5" />
                              {item.cost}
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </ModalShell>
    );
  }

  if (activeModal === 'ACHIEVEMENTS') {
    return (
      <ModalShell
        title="Achievements"
        subtitle={`${save.unlockedAchievements.length} / ${ACHIEVEMENTS.length} Unlocked`}
        onClose={onClose}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-2.5">
          {ACHIEVEMENTS.map((ach) => {
            const val = evaluateAchievementProgress(save, ach);
            const pct = Math.min(100, Math.round((val / ach.target) * 100));
            const unlocked = save.unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`p-3.5 rounded-xl border flex items-center gap-4 ${
                  unlocked ? 'bg-[#FFF8EB] border-[#E8C884]' : 'bg-white border-[#E6D2C9]'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center ${
                    unlocked ? 'bg-[#FFB703] text-[#4A2F00]' : 'bg-[#F2E5DF] text-[#8E7268]'
                  }`}
                >
                  <Award className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold text-sm text-[#3A241E] truncate">{ach.title}</h4>
                    <span className="text-xs font-semibold text-[#C97A1A] whitespace-nowrap tabular-nums">
                      +{ach.rewardCoins} coins
                    </span>
                  </div>
                  <p className="text-xs text-[#6F4E45]">{ach.description}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-[#EFE2DC] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${unlocked ? 'bg-[#1B8F7A]' : 'bg-[#D93E6A]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-[#6F4E45] tabular-nums shrink-0">
                      {Math.min(val, ach.target)} / {ach.target}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (activeModal === 'SETTINGS') {
    const s = save.settings;
    return (
      <ModalShell title="Settings" subtitle="Audio & visual preferences" onClose={onClose} maxWidth="max-w-md">
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between text-sm font-semibold mb-1.5">
              <span>Music Volume</span>
              <span className="tabular-nums text-[#6F4E45]">{Math.round(s.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.musicVolume}
              onChange={(e) => onUpdateSettings({ musicVolume: parseFloat(e.target.value) })}
              className="scoop-slider w-full"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-sm font-semibold mb-1.5">
              <span>Sound Effects</span>
              <span className="tabular-nums text-[#6F4E45]">{Math.round(s.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.sfxVolume}
              onChange={(e) => onUpdateSettings({ sfxVolume: parseFloat(e.target.value) })}
              className="scoop-slider w-full"
            />
          </div>

          <div className="flex items-center justify-between py-2 border-t border-[#EFE0D9]">
            <span className="text-sm font-semibold">Mute All Audio</span>
            <button
              onClick={() => onUpdateSettings({ muted: !s.muted })}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                s.muted ? 'bg-[#D93E6A] text-white' : 'bg-[#F2E4DE] text-[#3A241E]'
              }`}
            >
              {s.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {s.muted ? 'Muted' : 'Active'}
            </button>
          </div>

          <div className="flex items-center justify-between py-2 border-t border-[#EFE0D9]">
            <div>
              <div className="text-sm font-semibold">Reduced Motion</div>
              <div className="text-xs text-[#6F4E45]">Softens camera shake and particle bursts</div>
            </div>
            <button
              onClick={() => onUpdateSettings({ reducedMotion: !s.reducedMotion })}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                s.reducedMotion ? 'bg-[#1B8F7A] text-white' : 'bg-[#F2E4DE] text-[#3A241E]'
              }`}
            >
              {s.reducedMotion ? 'On' : 'Off'}
            </button>
          </div>

          <div className="pt-3 border-t border-[#EFE0D9]">
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="w-full py-2 px-4 rounded-lg border border-[#E2C2BB] text-xs font-semibold text-[#A13636] hover:bg-[#FDECEC] transition-colors cursor-pointer"
              >
                Reset Saved Progress
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#C93030] text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#F2E4DE] text-[#3A241E] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </ModalShell>
    );
  }

  if (activeModal === 'PAUSE') {
    return (
      <ModalShell title="Paused" subtitle={`${currentMode} · Level ${currentLevelId}`} maxWidth="max-w-sm">
        <div className="space-y-2.5">
          <button
            onClick={onResume}
            className="w-full py-3 px-4 rounded-xl bg-[#D93E6A] hover:bg-[#BE2F59] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume
          </button>
          <button
            onClick={onReplay}
            className="w-full py-2.5 px-4 rounded-xl bg-[#F5E7E1] hover:bg-[#EAD4CC] text-[#3A241E] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Restart Level
          </button>
          <button
            onClick={onReturnTitle}
            className="w-full py-2.5 px-4 rounded-xl border border-[#E6D2C9] hover:bg-[#FAF0EC] text-[#5B3D35] font-semibold cursor-pointer transition-colors"
          >
            Main Menu
          </button>
        </div>
      </ModalShell>
    );
  }

  if ((activeModal === 'VICTORY' || activeModal === 'GAME_OVER') && endSummary) {
    const won = activeModal === 'VICTORY';
    return (
      <ModalShell
        title={won ? 'Sweet Victory!' : 'Out of Scoops'}
        subtitle={endSummary.reason ?? endSummary.levelName}
        maxWidth="max-w-md"
      >
        <div className="text-center">
          {/* Animated stars */}
          <div className="flex items-center justify-center gap-3 mb-5">
            {[1, 2, 3].map((idx) => {
              const filled = won && endSummary.starsEarned >= idx;
              return (
                <div
                  key={idx}
                  className={filled ? 'animate-star-pop' : ''}
                  style={{ animationDelay: `${(idx - 1) * 140}ms` }}
                >
                  <StarSvg filled={filled} size={idx === 2 ? 54 : 42} />
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-3 py-4 mb-4 border-y border-[#EFE0D9]">
            <div>
              <div className="text-xs text-[#6F4E45]">Score</div>
              <div className="font-display text-xl font-bold text-[#3A241E] tabular-nums">
                {endSummary.score.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6F4E45]">Best</div>
              <div className="font-display text-xl font-bold text-[#3A241E] tabular-nums">
                {endSummary.bestScore.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6F4E45]">Coins</div>
              <div className="font-display text-xl font-bold text-[#C97A1A] tabular-nums">
                +{endSummary.coinsEarned}
              </div>
            </div>
          </div>

          {endSummary.newAchievements.length > 0 && (
            <div className="mb-4 p-3 rounded-xl bg-[#FFF6DF] border border-[#EBC97C] text-left">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#8A5A00] mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                Achievement Unlocked
              </div>
              {endSummary.newAchievements.map((a) => (
                <div key={a.id} className="text-xs text-[#3A241E]">
                  {a.title} (+{a.rewardCoins} coins)
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            {won && endSummary.mode === 'CAMPAIGN' && endSummary.levelId < 200 && (
              <button
                onClick={onNextLevel}
                className="flex-1 py-3 px-4 rounded-xl bg-[#D93E6A] hover:bg-[#BE2F59] text-white font-semibold cursor-pointer transition-colors whitespace-nowrap"
              >
                Next Level
              </button>
            )}
            <button
              onClick={onReplay}
              className={`flex-1 py-3 px-4 rounded-xl font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                won && endSummary.mode === 'CAMPAIGN' && endSummary.levelId < 200
                  ? 'bg-[#F5E7E1] hover:bg-[#EAD4CC] text-[#3A241E]'
                  : 'bg-[#D93E6A] hover:bg-[#BE2F59] text-white'
              }`}
            >
              {won ? 'Replay' : 'Try Again'}
            </button>
            <button
              onClick={onReturnTitle}
              className="py-3 px-4 rounded-xl border border-[#E6D2C9] hover:bg-[#FAF0EC] text-[#5B3D35] font-semibold cursor-pointer transition-colors whitespace-nowrap"
            >
              Menu
            </button>
          </div>
        </div>
      </ModalShell>
    );
  }

  return null;
}
