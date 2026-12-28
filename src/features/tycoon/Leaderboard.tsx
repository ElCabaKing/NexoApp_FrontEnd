import { useCallback } from 'react';
import type { Member } from '../../shared/api/types';
import { useResource } from '../../shared/hooks/useResource';
import { Avatar } from '../../shared/ui/Avatar';
import { ResourceView } from '../../shared/ui/feedback';
import { useApi, useUser } from '../auth/session';
import { Tile } from './Art';
import { CHARACTER_LIST, fullName, income, VARIANT_LIST } from './labels';
import type { Character, Variant } from './types';

type Ranked = Member & {
  incomePerSecond: number;
  discovered: number;
  best: { character: Character; variant: Variant } | null;
};

/** `version` changes with whatever moves the own position, which loads it again. */
export function Leaderboard({ version }: { version: string }) {
  const api = useApi();
  const { id: currentId } = useUser();
  const ranking = useResource(
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useCallback(() => api.request<Ranked[]>('/tycoon/leaderboard'), [api, version]),
  );
  return (
    <section>
      <h2 id="ranking">Ranking</h2>
      <p className="mute">Quién genera más por segundo, sin contar el doble ingreso.</p>
      <ResourceView resource={ranking}>
        {(players) => (
          <ol className="list ranking" aria-labelledby="ranking">
            {players.map(({ id, displayName, incomePerSecond, discovered, best }, index) => (
              <li key={id}>
                <span className="num place">{index + 1}</span>
                {best ? (
                  <span className="icon">
                    <Tile character={best.character} variant={best.variant} />
                  </span>
                ) : (
                  <Avatar id={id} name={displayName} />
                )}
                <div className="g">
                  <b>{displayName}</b> {id === currentId && <span className="tag ok">Tú</span>}
                  <br />
                  <span className="mute">
                    {best ? `${fullName(best.character, best.variant)}, ` : ''}
                    {discovered} de {CHARACTER_LIST.length * VARIANT_LIST.length}
                  </span>
                </div>
                <span className="num">{income(incomePerSecond)}/s</span>
              </li>
            ))}
          </ol>
        )}
      </ResourceView>
    </section>
  );
}
