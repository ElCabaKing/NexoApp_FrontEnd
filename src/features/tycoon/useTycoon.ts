import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../../shared/api/client';
import { describeError } from '../../shared/api/errors';
import { useResource } from '../../shared/hooks/useResource';
import { useApi } from '../auth/session';
import type { Game } from './clock';
import type { TycoonState } from './types';

const PATH = '/tycoon';
const NOTICE_MS = 5000;

const REFUSALS: Record<string, string> = {
  STATE_CHANGED: 'Tu partida cambió en otro lugar. Ya la actualizamos: inténtalo otra vez.',
  BOX_NOT_READY: 'La caja gratis todavía no está lista.',
  NOT_ENOUGH_COINS: 'No te alcanzan las monedas.',
  NO_FREE_SLOT: 'No tienes casillas libres.',
  MAX_LEVEL: 'Esa mejora ya está al máximo.',
  NO_ITEM: 'Ya no tienes ese ítem.',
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

/** The player's game and the one way to act on it. */
export function useTycoon() {
  const api = useApi();
  const loaded = useResource(
    useCallback(() => api.request<TycoonState>(PATH).then(receive), [api]),
  );
  const [answered, setAnswered] = useState<Game>();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>();
  // Unlike state, it already counts for the second tap of a double tap.
  const busy = useRef(false);
  const game = newest(loaded.data, answered);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(undefined), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [message]);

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
      const answer = await api.request<T & { state: TycoonState }>(`${PATH}/${path}`, {
        method: 'POST',
        body: { revision: game.revision, ...body },
      });
      setAnswered(receive(answer.state));
      return answer;
    } catch (error) {
      setMessage({ kind: 'error', text: refusal(error) });
      // The answer may have been lost after the action took place.
      loaded.reload();
      return undefined;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return {
    resource: { ...loaded, data: game },
    pending,
    message,
    act,
    notify: (text: string) => setMessage({ kind: 'notice', text }),
  };
}

export type Tycoon = ReturnType<typeof useTycoon>;
