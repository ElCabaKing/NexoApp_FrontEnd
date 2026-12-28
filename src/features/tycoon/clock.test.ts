import { describe, expect, it } from 'vitest';
import { accruedAt, isDoubled, serverTime, tapAllowance, timeLeft } from './clock';
import { receive } from './useTycoon';
import { tycoonState } from './testState';

const T0 = Date.parse('2026-12-29T12:00:00Z');
const at = (seconds: number) => new Date(T0 + seconds * 1000).toISOString();

describe('tycoon clock', () => {
  it('follows the clock of the server, not the one of the device', () => {
    const game = { ...tycoonState(), now: at(0), receivedAt: 5_000 };
    expect(serverTime(game, 8_000)).toBe(T0 + 3_000);
    // The last tick may be older than an answer that has just arrived.
    expect(serverTime(game, 4_500)).toBe(T0);
  });

  it('estimates what has accrued as the server does', () => {
    const game = receive(
      tycoonState({
        now: at(0),
        accrued: 100,
        incomePerSecond: 2,
        storageFullAt: at(60),
        doubleUntil: at(10),
      }),
    );
    expect(accruedAt(game, T0)).toBe(100);
    expect(accruedAt(game, T0 + 10_000)).toBe(140);
    expect(accruedAt(game, T0 + 20_000)).toBe(160);
    expect(accruedAt(game, T0 + 900_000)).toBe(240);
    expect(isDoubled(game, T0 + 9_000)).toBe(true);
    expect(isDoubled(game, T0 + 10_000)).toBe(false);
  });

  it('lets through a short burst of taps, and then only as many as the server counts', () => {
    const allow = tapAllowance();
    const burst = Array.from({ length: 8 }, () => allow(10_000, 5));
    expect(burst.filter(Boolean)).toHaveLength(5);
    expect(allow(10_100, 5)).toBe(false);
    expect(allow(10_200, 5)).toBe(true);
    expect(allow(10_250, 5)).toBe(false);
  });

  it('writes the time left', () => {
    expect(timeLeft(0)).toBe('0:00');
    expect(timeLeft(65_000)).toBe('1:05');
    expect(timeLeft(12 * 3_600_000)).toBe('12 h 00 min');
  });
});
