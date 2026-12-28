import { useEffect, useState } from 'react';
import type { TycoonState } from './types';

/** A state, with the moment this device received it. */
export type Game = TycoonState & { receivedAt: number };

/** The time on the server, whatever the clock of this device says. */
export const serverTime = (game: Game, now: number) =>
  Date.parse(game.now) + Math.max(0, now - game.receivedAt);

export const isDoubled = ({ doubleUntil }: TycoonState, time: number) =>
  doubleUntil !== null && time < Date.parse(doubleUntil);

/** Coins waiting at a server time. An estimate: collecting is decided there. */
export function accruedAt(game: Game, time: number): number {
  const from = Date.parse(game.now);
  const end = Math.max(from, Math.min(time, Date.parse(game.storageFullAt)));
  const doubleUntil = game.doubleUntil === null ? 0 : Date.parse(game.doubleUntil);
  const doubled = Math.max(0, Math.min(end, doubleUntil) - from);
  return game.accrued + ((end - from + doubled) / 1000) * game.incomePerSecond;
}

export function timeLeft(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const two = (value: number) => String(value).padStart(2, '0');
  if (seconds >= 3600) {
    return `${Math.floor(seconds / 3600)} h ${two(Math.floor((seconds % 3600) / 60))} min`;
  }
  return `${Math.floor(seconds / 60)}:${two(seconds % 60)}`;
}

const TAP_BURST = 5;

/**
 * Tells whether a tap counts, so that the page never shows more than the
 * server will accept. The server allows longer bursts, to absorb slow networks.
 */
export function tapAllowance() {
  let since = 0;
  return (now: number, perSecond: number): boolean => {
    const each = 1000 / perSecond;
    const from = Math.max(since, now - TAP_BURST * each);
    if (now - from < each) return false;
    since = from + each;
    return true;
  };
}

/** The time of this device, updated every second. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
