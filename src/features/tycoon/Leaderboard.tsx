import { useCallback } from 'react';
import type { Member } from '../../shared/api/types';
import { useResource } from '../../shared/hooks/useResource';
import { Avatar, PersonTitle } from '../../shared/ui/Avatar';
import { useBadge } from '../../shared/ui/badge';
import { ResourceView } from '../../shared/ui/feedback';
import { useApi, useUser } from '../auth/session';
import { Tile } from './Art';
import { fullName, income, VERSIONS } from './labels';
import type { Character, Variant } from './types';

type Ranked = Member & {
  incomePerSecond: number;
  discovered: number;
  best: { character: Character; variant: Variant } | null;
};

/** The framed avatar of who has a badge, or else their best character. */
function Portrait({ player: { id, displayName, best } }: { player: Ranked }) {
  const badge = useBadge(id);
  if (badge || !best) return <Avatar id={id} name={displayName} />;
  return (
    <span className="icon">
      <Tile character={best.character} variant={best.variant} />
    </span>
  );
}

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
            {players.map((player, index) => {
              const { id, displayName, incomePerSecond, discovered, best } = player;
              return (
                <li key={id}>
                  <span className="num place">{index + 1}</span>
                  <Portrait player={player} />
                  <div className="g">
                    <b>{displayName}</b> {id === currentId && <span className="tag ok">Tú</span>}
                    <PersonTitle id={id} />
                    <div className="mute">
                      {best ? `${fullName(best.character, best.variant)}, ` : ''}
                      {discovered} de {VERSIONS}
                    </div>
                  </div>
                  <span className="num">{income(incomePerSecond)}/s</span>
                </li>
              );
            })}
          </ol>
        )}
      </ResourceView>
    </section>
  );
}
