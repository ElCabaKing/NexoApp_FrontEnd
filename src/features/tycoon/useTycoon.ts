import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../../shared/api/client';
import { describeError } from '../../shared/api/errors';
import { useResource } from '../../shared/hooks/useResource';
import { useApi } from '../auth/session';
import { type Game, isDoubled, serverTime, tapAllowance } from './clock';
import type { TycoonState } from './types';

const PATH = '/tycoon';
const NOTICE_MS = 5000;
/** Taps travel in groups: one request a second at most, of up to what the server takes. */
const SEND_TAPS_MS = 1000;
const TAPS_PER_REQUEST = 50;

const REFUSALS: Record<string, string> = {
  STATE_CHANGED: 'Tu partida cambió en otro lugar. Ya la actualizamos: inténtalo otra vez.',
  BOX_NOT_READY: 'La caja gratis todavía no está lista.',
  NOT_ENOUGH_COINS: 'No te alcanzan las monedas.',
  NO_FREE_SLOT: 'No tienes casillas libres.',
  MAX_LEVEL: 'Esa mejora ya está al máximo.',
  NO_ITEM: 'Ya no tienes ese ítem.',
  NOT_EARNED: 'Todavía no has conseguido ese marco.',
  NOT_DISCOVERED: 'Solo puedes elegir versiones que ya conseguiste.',
};
const refusal = (error: unknown) =>
  (error instanceof ApiError && error.code && REFUSALS[error.code]) || describeError(error);

export const receive = (state: TycoonState): Game => ({ ...state, receivedAt: Date.now() });

function newest(a?: Game, b?: Game): Game | undefined {
  if (!a || !b) return a ?? b;
  if (a.revision !== b.revision) return a.revision > b.revision ? a : b;
  return a.receivedAt > b.receivedAt ? a : b;
}

interface Message {
  kind: 'notice' | 'error';
  text: string;
}

/** Taps shown but not confirmed yet, and what they should earn. */
interface Tapped {
  taps: number;
  coins: number;
}
const NO_TAPS: Tapped = { taps: 0, coins: 0 };

const withTaps = (game: Game, { taps, coins }: Tapped): Game => ({
  ...game,
  coins: game.coins + coins,
  freeBoxAt: new Date(Date.parse(game.freeBoxAt) - taps * game.tap.skipMs).toISOString(),
});

/** The player's game and the ways to act on it. */
export function useTycoon() {
  const api = useApi();
  const loaded = useResource(
    useCallback(() => api.request<TycoonState>(PATH).then(receive), [api]),
  );
  const [answered, setAnswered] = useState<Game>();
  const [tapped, setTapped] = useState(NO_TAPS);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>();
  // Unlike state, it already counts for the second tap of a double tap.
  const busy = useRef(false);
  const lastAnswer = useRef<Game>(undefined);
  const unsent = useRef(0);
  const sending = useRef<Promise<boolean>>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [allowTap] = useState(tapAllowance);
  const game = newest(loaded.data, answered);

  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(undefined), NOTICE_MS);
    return () => clearTimeout(timeout);
  }, [message]);

  /** Sends an action on the newest state, which may be newer than the one rendered. */
  async function post<T extends object>(path: string, body: object) {
    const { revision } = newest(game, lastAnswer.current)!;
    const answer = await api.request<T & { state: TycoonState }>(`${PATH}/${path}`, {
      method: 'POST',
      body: { revision, ...body },
    });
    lastAnswer.current = receive(answer.state);
    setAnswered(lastAnswer.current);
    return answer;
  }

  function explain(error: unknown) {
    setMessage({ kind: 'error', text: refusal(error) });
    // The answer may have been lost after the action took place.
    loaded.reload();
  }

  async function sendAll(): Promise<boolean> {
    try {
      while (unsent.current > 0) {
        const taps = Math.min(unsent.current, TAPS_PER_REQUEST);
        unsent.current -= taps;
        await post('taps', { taps });
        setTapped((old) => {
          const left = Math.max(0, old.taps - taps);
          return left === 0 ? NO_TAPS : { taps: left, coins: (old.coins * left) / old.taps };
        });
      }
      return true;
    } catch (error) {
      unsent.current = 0;
      setTapped(NO_TAPS);
      explain(error);
      return false;
    }
  }

  /** Answers whether every tap got there. */
  function sendTaps(): Promise<boolean> {
    clearTimeout(timer.current);
    timer.current = undefined;
    sending.current ??= sendAll().finally(() => (sending.current = undefined));
    return sending.current;
  }

  /** Not cancelled when leaving the page, so that the last taps still count. */
  function sendTapsSoon() {
    timer.current ??= setTimeout(() => {
      timer.current = undefined;
      // Two requests at once would carry the same revision.
      if (busy.current) sendTapsSoon();
      else void sendTaps();
    }, SEND_TAPS_MS);
  }

  function tap(now: number) {
    if (!game || !allowTap(now, game.tap.perSecond)) return;
    const coins = game.tap.coins * (isDoubled(game, serverTime(game, now)) ? 2 : 1);
    unsent.current++;
    setTapped((old) => ({ taps: old.taps + 1, coins: old.coins + coins }));
    sendTapsSoon();
  }

  /** Answers undefined if it was refused or failed, which is then explained. */
  async function act<T extends object>(
    path: string,
    body: object = {},
  ): Promise<(T & { state: TycoonState }) | undefined> {
    if (!game || busy.current) return undefined;
    busy.current = true;
    setPending(true);
    setMessage(undefined);
    try {
      // The person decided with the taps already counted.
      if (!(await sendTaps())) return undefined;
      return await post<T>(path, body);
    } catch (error) {
      explain(error);
      return undefined;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return {
    resource: { ...loaded, data: game && withTaps(game, tapped) },
    pending,
    message,
    act,
    tap,
    notify: (text: string) => setMessage({ kind: 'notice', text }),
  };
}

export type Tycoon = ReturnType<typeof useTycoon>;
