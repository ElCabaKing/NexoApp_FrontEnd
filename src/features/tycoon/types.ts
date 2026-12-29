/** Shapes of the /tycoon routes (see the backend README). */
export type Character =
  'ECL' | 'XX' | 'BRYESTER' | 'GHOST' | 'EMAFAKE' | 'LEINIUS' | 'PACMIN' | 'GOYO';
export type Rarity = 'COMMON' | 'RARE' | 'EPIC' | 'UNIQUE';
export type Variant = 'NORMAL' | 'GOLD' | 'GEM' | 'GALACTIC' | 'INFINITE' | 'LUCKY';
export type BagItem = 'DOUBLE' | 'HOURS';
export type Item = BagItem | 'LUCKY_BOX';
/** Five versions, all six, and the whole collection. */
export type BadgeLevel = 'FRAME' | 'MASTER' | 'LEGEND';
export interface EarnedBadge {
  key: Character | 'LEGEND';
  level: BadgeLevel;
}
export type AutoSellMode = 'OFF' | 'REPEATED' | 'CHOSEN';
export type UpgradeKey = 'slots' | 'luck' | 'income' | 'storage' | 'freeBox';

export interface Unit {
  id: string;
  character: Character;
  variant: Variant;
  income: number;
  saleValue: number;
}

export interface Upgrade {
  key: UpgradeKey;
  level: number;
  /** Null at the maximum level, like `nextValue`. */
  price: number | null;
  value: number;
  nextValue: number | null;
}

export type Drop = { chance: number } & (
  { kind: 'item'; key: Item } | { kind: 'character'; key: Character }
);

export interface TycoonState {
  revision: number;
  now: string;
  coins: number;
  /** Per second, without x2. */
  incomePerSecond: number;
  accrued: number;
  storageFullAt: string;
  doubleUntil: string | null;
  freeBoxAt: string;
  paidBoxPrice: number;
  /** How many paid boxes can be opened at once. */
  boxBatches: number[];
  guaranteed: boolean;
  /** What one tap gives, without x2, and how many the server counts. */
  tap: { coins: number; skipMs: number; perSecond: number };
  slots: { used: number; total: number };
  bag: Record<BagItem, number>;
  units: Unit[];
  upgrades: Upgrade[];
  /** "CHARACTER:VARIANT" */
  discovered: string[];
  /** `earned` has the best first. */
  badges: { shown: EarnedBadge['key'] | null; earned: EarnedBadge[] };
  /** `versions` are the chosen ones, kept even while another mode is used. */
  autoSell: { mode: AutoSellMode; versions: string[] };
  odds: {
    drops: Drop[];
    variants: { key: Variant; chance: number; multiplier: number }[];
    jackpot: number;
  };
}

export type Reward =
  | { kind: 'item'; key: Item }
  | {
      kind: 'character';
      key: Character;
      variant: Variant;
      isNew: boolean;
      income: number;
      /** Null if it was sold at once, for `sold` coins. */
      unitId: string | null;
      sold: number | null;
      unlocked: BadgeLevel | null;
    };
