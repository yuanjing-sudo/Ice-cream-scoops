import { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Palette,
  ShoppingBag,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { BOOSTER_DEFS } from '../game/boosters';
import { FLAVORS, SPECIAL_PIECES } from '../game/flavors';
import { COSMETICS } from '../game/progression';
import type {
  BaseFlavorId,
  BoosterDef,
  BoosterId,
  CosmeticCategory,
  CosmeticItem,
  ItemRarity,
  SaveData,
} from '../game/types';
import { MiniScoopSvg, StarSvg } from './ScoopIcons';

type ShopTab =
  | 'featured'
  | 'boosters'
  | 'boardTheme'
  | 'envTheme'
  | 'scoopTopping'
  | 'styles'
  | 'flavors'
  | 'specials';

const RARITY_COLORS: Record<ItemRarity, string> = {
  Classic: '#6F4E45',
  Artisan: '#1B8F7A',
  Rare: '#7D5BA6',
  Legendary: '#C97A1A',
};

interface ShopAndCollectionModalProps {
  initialTab?: ShopTab;
  save: SaveData;
  onClose: () => void;
  onBuyOrEquipCosmetic: (item: CosmeticItem) => void;
  onBuyBooster: (id: BoosterId, qty: number, cost: number) => void;
}

export function ShopAndCollectionModal({
  initialTab = 'featured',
  save,
  onClose,
  onBuyOrEquipCosmetic,
  onBuyBooster,
}: ShopAndCollectionModalProps) {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [rarityFilter, setRarityFilter] = useState<'ALL' | ItemRarity>('ALL');
  const [ownedFilter, setOwnedFilter] = useState<'ALL' | 'OWNED' | 'UNOWNED'>('ALL');

  const equippedForCategory = (cat: CosmeticCategory): string => {
    switch (cat) {
      case 'boardTheme':
        return save.equippedBoardTheme;
      case 'envTheme':
        return save.equippedEnvTheme;
      case 'scoopTopping':
        return save.equippedScoopTopping;
      case 'scoopStyle':
        return save.equippedScoopStyle;
      case 'vfxStyle':
        return save.equippedVfxStyle;
    }
  };

  const totalOwnedCosmetics = save.unlockedCosmetics.length;
  const totalCosmetics = COSMETICS.length;

  const filteredItems = useMemo(() => {
    let list: CosmeticItem[] = [];
    if (tab === 'featured') {
      list = COSMETICS.filter(
        (c) => c.rarity === 'Legendary' || c.rarity === 'Rare',
      );
    } else if (tab === 'boardTheme' || tab === 'envTheme' || tab === 'scoopTopping') {
      list = COSMETICS.filter((c) => c.category === tab);
    } else if (tab === 'styles') {
      list = COSMETICS.filter((c) => c.category === 'scoopStyle' || c.category === 'vfxStyle');
    }

    if (rarityFilter !== 'ALL') {
      list = list.filter((c) => c.rarity === rarityFilter);
    }
    if (ownedFilter === 'OWNED') {
      list = list.filter((c) => save.unlockedCosmetics.includes(c.id));
    } else if (ownedFilter === 'UNOWNED') {
      list = list.filter((c) => !save.unlockedCosmetics.includes(c.id));
    }
    return list;
  }, [tab, rarityFilter, ownedFilter, save.unlockedCosmetics]);

  const showCosmeticGrid =
    tab === 'featured' ||
    tab === 'boardTheme' ||
    tab === 'envTheme' ||
    tab === 'scoopTopping' ||
    tab === 'styles';

  const renderCosmeticCard = (item: CosmeticItem) => {
    const owned = save.unlockedCosmetics.includes(item.id);
    const equipped = equippedForCategory(item.category) === item.id;
    const needsStars = Boolean(item.unlockStars && save.totalStars < item.unlockStars);
    const canAfford = save.coins >= item.cost && !needsStars;

    return (
      <div
        key={item.id}
        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
          equipped
            ? 'bg-[#FFF5F7] border-[#D93E6A]'
            : 'bg-white border-[#E6D2C9]'
        }`}
      >
        <div>
          {/* Swatch / 3-Color Theme Preview */}
          <div className="flex items-center gap-2.5 mb-2.5">
            {item.previewColors ? (
              <div className="flex h-9 w-16 rounded-lg overflow-hidden border border-[#3A241E]/15 shrink-0">
                <span className="flex-1" style={{ backgroundColor: item.previewColors[0] }} />
                <span className="flex-1" style={{ backgroundColor: item.previewColors[1] }} />
                <span className="flex-1" style={{ backgroundColor: item.previewColors[2] }} />
              </div>
            ) : (
              <div
                className="w-9 h-9 rounded-full border border-[#3A241E]/15 shrink-0"
                style={{ background: `linear-gradient(135deg, ${item.swatch}, ${item.accent})` }}
              />
            )}
            <div className="min-w-0">
              <h4 className="font-semibold text-sm text-[#3A241E] truncate">{item.name}</h4>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6F4E45]">
                <span style={{ color: RARITY_COLORS[item.rarity] }}>{item.rarity}</span>
                {item.collectionTag && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{item.collectionTag}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <p className="text-xs text-[#6F4E45] leading-relaxed">{item.description}</p>
        </div>

        <button
          onClick={() => onBuyOrEquipCosmetic(item)}
          disabled={!owned && !canAfford}
          className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
            equipped
              ? 'bg-[#1B8F7A] text-white'
              : owned
                ? 'bg-[#F5E7E1] text-[#3A241E] hover:bg-[#EAD4CC]'
                : canAfford
                  ? 'bg-[#D93E6A] text-white hover:bg-[#BE2F59]'
                  : 'bg-[#EDE5E1] text-[#8E776F] cursor-not-allowed'
          }`}
        >
          {equipped ? (
            <>
              <Check className="w-3.5 h-3.5" />
              Equipped
            </>
          ) : owned ? (
            'Equip'
          ) : needsStars ? (
            <>
              <StarSvg filled size={13} />
              {item.unlockStars} Stars Needed
            </>
          ) : (
            <>
              <Coins className="w-3.5 h-3.5" />
              {item.cost.toLocaleString()}
            </>
          )}
        </button>
      </div>
    );
  };

  const renderBoosterCard = (b: BoosterDef) => {
    const owned = save.boosters[b.id] ?? 0;
    const canBuy1 = save.coins >= b.cost;
    const canBuyBundle = save.coins >= b.bundleCost;
    return (
      <div
        key={b.id}
        className="p-4 rounded-xl bg-white border border-[#E6D2C9] flex flex-col justify-between gap-3"
      >
        <div>
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center border border-[#3A241E]/10"
                style={{ backgroundColor: b.accent, color: b.color }}
              >
                <Zap className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h4 className="font-semibold text-sm text-[#3A241E] truncate">{b.name}</h4>
                <div className="text-[11px] font-medium" style={{ color: RARITY_COLORS[b.rarity] }}>
                  {b.rarity} · {b.effectText}
                </div>
              </div>
            </div>
            <span className="text-xs font-bold text-[#3A241E] tabular-nums shrink-0">
              ×{owned}
            </span>
          </div>
          <p className="text-xs text-[#6F4E45] leading-relaxed">{b.description}</p>
        </div>

        <div className="flex gap-2">
          <button
            disabled={!canBuy1}
            onClick={() => onBuyBooster(b.id, 1, b.cost)}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
              canBuy1
                ? 'bg-[#F5E7E1] text-[#3A241E] hover:bg-[#EAD4CC]'
                : 'bg-[#EDE5E1] text-[#8E776F] cursor-not-allowed'
            }`}
          >
            +1 · <Coins className="w-3 h-3" />
            {b.cost}
          </button>
          <button
            disabled={!canBuyBundle}
            onClick={() => onBuyBooster(b.id, b.bundleQty, b.bundleCost)}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
              canBuyBundle
                ? 'bg-[#D93E6A] text-white hover:bg-[#BE2F59]'
                : 'bg-[#EDE5E1] text-[#8E776F] cursor-not-allowed'
            }`}
          >
            +{b.bundleQty} · <Coins className="w-3 h-3" />
            {b.bundleCost}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(58, 36, 30, 0.45)' }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-[#E8D5CD] shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#FFF9F6', color: '#3A241E' }}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#EFE0D9]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FFE4EC] text-[#D93E6A] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-bold leading-tight text-[#3A241E]">
                Parlor Shop & Collection
              </h2>
              <p className="text-xs text-[#6F4E45] tabular-nums">
                {totalOwnedCosmetics}/{totalCosmetics} Cosmetics Unlocked · {save.discoveredFlavors.length}/12 Flavours · {save.totalStars} Stars
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#C97A1A] tabular-nums">
              <Coins className="w-4 h-4" />
              <span>{save.coins.toLocaleString()}</span>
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

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 px-5 sm:px-6 py-3 border-b border-[#EFE0D9] overflow-x-auto pastel-scroll">
          {(
            [
              ['featured', 'Featured'],
              ['boosters', 'Boosters'],
              ['boardTheme', 'Board Themes'],
              ['envTheme', 'Environments'],
              ['scoopTopping', 'Rare Toppings'],
              ['styles', 'Finishes & VFX'],
              ['flavors', 'Flavour Book'],
              ['specials', 'Specials'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-[#D93E6A] text-white'
                  : 'bg-[#F5E7E1] text-[#5B3D35] hover:bg-[#ECD6CD]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto pastel-scroll flex-1">
          {showCosmeticGrid && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-[#F2E5DF]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['ALL', 'Classic', 'Artisan', 'Rare', 'Legendary'] as const).map((r) => (
                    <button
                      key={r}
                      onClick={() => setRarityFilter(r)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        rarityFilter === r
                          ? 'bg-[#3A241E] text-white'
                          : 'bg-[#F3E6E0] text-[#5B3D35] hover:bg-[#E7D4CC]'
                      }`}
                    >
                      {r === 'ALL' ? 'All Rarities' : r}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 p-0.5 bg-[#F2E4DE] rounded-lg">
                  {(
                    [
                      ['ALL', 'All'],
                      ['OWNED', 'Owned'],
                      ['UNOWNED', 'Shop'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      onClick={() => setOwnedFilter(k)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                        ownedFilter === k ? 'bg-white text-[#3A241E] shadow-sm' : 'text-[#6F4E45]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {tab === 'featured' && (
                <div className="mb-5 p-4 rounded-xl bg-[#FFF2E1] border border-[#EBC68E] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#9C6600]">
                      <Sparkles className="w-3.5 h-3.5" />
                      Artisan Showcase
                    </div>
                    <p className="text-xs text-[#5B3D35] mt-0.5">
                      Equipped toppings, trays, and environments update your 3D parlor immediately.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#5B3D35]">
                    <Palette className="w-4 h-4 text-[#D93E6A]" />
                    <span>{COSMETICS.filter((c) => c.category === 'scoopTopping').length} 3D Toppings Available</span>
                  </div>
                </div>
              )}

              {filteredItems.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#6F4E45]">
                  No items match these filters yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredItems.map(renderCosmeticCard)}
                </div>
              )}
            </>
          )}

          {tab === 'boosters' && (
            <div className="space-y-4">
              <div className="text-xs text-[#6F4E45]">
                Stock up on pre-level boosters and toggle them right before starting any Campaign, Daily, or Challenge puzzle.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {BOOSTER_DEFS.map(renderBoosterCard)}
              </div>
            </div>
          )}

          {tab === 'flavors' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {(Object.keys(FLAVORS) as BaseFlavorId[]).map((id) => {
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
                      <MiniScoopSvg flavor={id} size={38} />
                      <div className="min-w-0">
                        <h4 className="font-semibold text-sm text-[#3A241E] truncate">{f.name}</h4>
                        <div className="text-xs text-[#6F4E45]">
                          <span style={{ color: RARITY_COLORS[f.rarity] }}>{f.rarity}</span> · World {f.unlockWorld}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-[#6F4E45] leading-relaxed">
                      {discovered ? f.description : `Match this scoop in World ${f.unlockWorld} to unlock its tasting card.`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'specials' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                        <span style={{ color: RARITY_COLORS[sp.rarity] }}>{sp.rarity}</span> · {found ? 'Discovered' : 'Locked'}
                      </span>
                    </div>
                    <p className="text-xs text-[#5B3D35] font-medium mb-1">{sp.howToMake}</p>
                    <p className="text-xs text-[#6F4E45] leading-relaxed">{sp.effect}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
