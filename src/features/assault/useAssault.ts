import { useCallback } from 'react';
import { ApiError } from '../../shared/api/client';
import { useAction } from '../../shared/hooks/useAction';
import { useResource } from '../../shared/hooks/useResource';
import { useApi } from '../auth/session';
import type { Character } from '../tycoon/types';
import type { AssaultState, Battle } from './types';

const REFUSED = {
  404: 'Eso ya no está disponible. Actualizamos la página.',
  409: 'El asalto cambió mientras tanto. Actualizamos la página.',
};

/** Loaded once per visit: there is nothing to ask for periodically. */
export function useAssault() {
  const api = useApi();
  const resource = useResource(useCallback(() => api.request<AssaultState>('/assault'), [api]));
  const { run, ...action } = useAction();

  /** Runs one request; undefined if it failed, and `error` says why. */
  async function ask<T>(request: () => Promise<T>, notice?: string): Promise<T | undefined> {
    let answer: T | undefined;
    await run(async () => {
      try {
        answer = await request();
      } catch (cause) {
        if (cause instanceof ApiError && cause.status in REFUSED) resource.reload();
        throw cause;
      }
      return { notice };
    }, REFUSED);
    return answer;
  }

  return {
    resource,
    ...action,
    async defend(team: Character[]) {
      const state = await ask(
        () => api.request<AssaultState>('/assault/defense', { method: 'PUT', body: { team } }),
        'Defensa guardada.',
      );
      if (state) resource.replace(state);
      return state !== undefined;
    },
    /** `id` is made by the caller, so that sending it again does not attack twice. */
    async attack(id: string, rivalId: string, team: Character[]) {
      const answer = await ask(() =>
        api.request<{ battle: Battle; state: AssaultState }>('/assault/battles', {
          method: 'POST',
          body: { id, rivalId, team },
        }),
      );
      if (answer) resource.replace(answer.state);
      return answer?.battle;
    },
    replay: (id: string) => ask(() => api.request<Battle>(`/assault/battles/${id}`)),
  };
}
