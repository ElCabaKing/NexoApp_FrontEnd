import { Fragment } from 'react';
import { Tile } from './Art';
import { CHARACTER_LIST, VARIANT_LIST, VARIANTS, VERSIONS } from './labels';
import type { TycoonState } from './types';

interface Props {
  discovered: string[];
  badges: TycoonState['badges'];
  onChooseBadge: () => void;
}

const LEVELS = { FRAME: 'Marco', MASTER: 'Maestro' };

export function Collection({ discovered, badges, onChooseBadge }: Props) {
  const owned = new Set(discovered);
  return (
    <section>
      <h2>
        Colección: {owned.size} de {VERSIONS}
      </h2>
      <p className="mute">
        Cada personaje existe en {VARIANT_LIST.length} versiones. Lo que vendes sigue contando.
        Consigue todas menos Afortunado para llevar su marco, y las {VARIANT_LIST.length} para ser
        Maestro.
      </p>
      {badges.earned.length > 0 && (
        <button type="button" className="btn ghost start" onClick={onChooseBadge}>
          Elegir marco
        </button>
      )}
      <div className="album">
        {CHARACTER_LIST.map((character) => {
          const count = VARIANT_LIST.filter((variant) =>
            owned.has(`${character}:${variant}`),
          ).length;
          const level = badges.earned.find(({ key }) => key === character)?.level as
            keyof typeof LEVELS | undefined;
          return (
            <Fragment key={character}>
              <b>
                {character}
                <small className={level ? 'title' : 'mute'}>
                  {level && `${LEVELS[level]}, `}
                  {count} de {VARIANT_LIST.length}
                </small>
              </b>
              {VARIANT_LIST.map((variant) => {
                const known = owned.has(`${character}:${variant}`);
                return (
                  <Tile
                    key={variant}
                    character={character}
                    variant={variant}
                    hidden={!known}
                    shine={level === 'MASTER'}
                    label={`${character} ${VARIANTS[variant]}: ${known ? 'descubierto' : 'sin descubrir'}`}
                  />
                );
              })}
            </Fragment>
          );
        })}
      </div>
    </section>
  );
}
