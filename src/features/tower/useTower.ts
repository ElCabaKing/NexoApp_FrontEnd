import { useCallback } from 'react';
import type { Member } from '../../shared/api/types';
import { useAsk } from '../../shared/hooks/useAsk';
import { useResource } from '../../shared/hooks/useResource';
import type { Version } from '../assault/types';
import { useApi } from '../auth/session';
import type { Character } from '../tycoon/types';
import { type BoonKey, RULES } from './engine/content';
import type { Setup } from './engine/run';

/** Shapes of the /tower routes (see the backend README). */
export interface ActiveRun {
  id: string;
  setup: Setup;
}
export interface Result {
  won: boolean;
  floor: number;
  score: number;
}
export interface TowerState {
  /** Different from ours when this copy of the app is outdated. */
  rules: number;
  week: number;
  endsAt: string;
  roster: Version[];
  run: ActiveRun | null;
  /** Bosses beaten this season, from 0 to 3. */
  beaten: number[];
  boons: BoonKey[];
  /** After beating a boss, until one is chosen. */
  offer: { week: number; boss: number; boons: BoonKey[] } | null;
  /** This week, the best first. */
  ranking: (Member & Result)[];
}

const REFUSED = {
  400: 'El servidor no pudo repetir esta subida. Empieza otra.',
  404: 'Esa subida ya no existe. Empieza otra.',
  409: 'La torre cambió mientras tanto. Actualizamos la página.',
};

/** Two requests per run: one to start and one with everything that was decided. */
export function useTower() {
  const api = useApi();
  const resource = useResource(useCallback(() => api.request<TowerState>('/tower'), [api]));
  const { ask, ...action } = useAsk(REFUSED, resource.reload);
  const post = <T>(path: string, body: object) =>
    api.request<T>(`/tower/${path}`, { method: 'POST', body });

  return {
    resource,
    ...action,
    async start(team: Character[]) {
      const run = await ask(() => post<ActiveRun>('runs', { team }));
      if (run && resource.data) resource.replace({ ...resource.data, run });
      return run;
    },
    async finish(id: string, decisions: string[]) {
      const answer = await ask(() =>
        post<{ result: Result; state: TowerState }>(`runs/${id}/finish`, {
          rules: RULES,
          decisions,
        }),
      );
      if (answer) resource.replace(answer.state);
      return answer?.result;
    },
    async chooseBoon(week: number, boon: BoonKey) {
      const state = await ask(
        () => post<TowerState>('boons', { week, boon }),
        'Mejora elegida. Te acompañará en cada subida.',
      );
      if (state) resource.replace(state);
    },
  };
}
export type Tower = ReturnType<typeof useTower>;
