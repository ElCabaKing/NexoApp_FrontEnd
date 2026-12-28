import { Fragment } from 'react';
import { Tile } from './Art';
import { CHARACTER_LIST, VARIANT_LIST, VARIANTS } from './labels';

export function Collection({ discovered }: { discovered: string[] }) {
  const owned = new Set(discovered);
  return (
    <section>
      <h2>
        Colección: {owned.size} de {CHARACTER_LIST.length * VARIANT_LIST.length}
      </h2>
      <p className="mute">
        Cada personaje existe en {VARIANT_LIST.length} versiones. Lo que vendes sigue contando.
      </p>
      <div className="album">
        {CHARACTER_LIST.map((character) => (
          <Fragment key={character}>
            <b>{character}</b>
            {VARIANT_LIST.map((variant) => {
              const known = owned.has(`${character}:${variant}`);
              return (
                <Tile
                  key={variant}
                  character={character}
                  variant={variant}
                  hidden={!known}
                  label={`${character} ${VARIANTS[variant]}: ${known ? 'descubierto' : 'sin descubrir'}`}
                />
              );
            })}
          </Fragment>
        ))}
      </div>
    </section>
  );
}
