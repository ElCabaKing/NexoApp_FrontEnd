import type { TycoonState, Unit } from './types';

/** A player that has just started, for tests. */
export function tycoonState(over: Partial<TycoonState> = {}): TycoonState {
  const now = new Date().toISOString();
  const later = new Date(Date.now() + 8 * 3_600_000).toISOString();
  return {
    revision: 1,
    now,
    coins: 0,
    incomePerSecond: 0,
    accrued: 0,
    storageFullAt: later,
    doubleUntil: null,
    freeBoxAt: now,
    paidBoxPrice: 100_000,
    boxBatches: [10, 100],
    guaranteed: false,
    tap: { coins: 0, skipMs: 60_000, perSecond: 5 },
    slots: { used: over.units?.length ?? 0, total: 10 },
    bag: { DOUBLE: 0, HOURS: 0 },
    units: [],
    upgrades: [
      { key: 'slots', level: 0, price: 400_000, value: 10, nextValue: 11 },
      { key: 'luck', level: 0, price: 800_000, value: 0, nextValue: 5 },
      { key: 'income', level: 50, price: null, value: 250, nextValue: null },
      { key: 'storage', level: 0, price: 500_000, value: 8, nextValue: 9 },
      { key: 'freeBox', level: 0, price: 1_000_000, value: 12, nextValue: 11.5 },
    ],
    discovered: [],
    badges: { shown: null, earned: [] },
    autoSell: { mode: 'OFF', versions: [] },
    odds: {
      drops: [
        { kind: 'item', key: 'HOURS', chance: 0.5 },
        { kind: 'character', key: 'ECL', chance: 0.495 },
        { kind: 'character', key: 'GOYO', chance: 0.005 },
      ],
      variants: [
        { key: 'NORMAL', chance: 0.999, multiplier: 1 },
        { key: 'LUCKY', chance: 0.001, multiplier: 40 },
      ],
      jackpot: 1 / 200_000,
    },
    ...over,
  };
}

export const unit = (over: Partial<Unit> = {}): Unit => ({
  id: 'a',
  character: 'ECL',
  variant: 'NORMAL',
  income: 2,
  saleValue: 3600,
  ...over,
});
