import { ItemArt, Tile } from './Art';
import { CHARACTERS, coins, ITEMS, percent, RARITIES, VARIANTS } from './labels';
import type { TycoonState } from './types';

type Props = Pick<TycoonState, 'odds' | 'guaranteed'>;

/** The real chances of the next box, luck included, as the server rolls them. */
export function Odds({ odds, guaranteed }: Props) {
  return (
    <section className="field">
      <h2>Qué puede salir{guaranteed && ' en tu caja con suerte'}</h2>
      <ul>
        {odds.drops.map((drop) => (
          <li key={drop.key} className="odd">
            {drop.kind === 'character' ? (
              <Tile character={drop.key} variant="NORMAL" />
            ) : (
              <span className="icon">
                <ItemArt item={drop.key} />
              </span>
            )}
            <span>
              {drop.kind === 'character' ? drop.key : ITEMS[drop.key].name}{' '}
              <small className="mute">
                {drop.kind === 'character' ? RARITIES[CHARACTERS[drop.key].rarity] : 'Ítem'}
              </small>
            </span>
            <span className="num">{percent(drop.chance)}</span>
          </li>
        ))}
      </ul>
      <h2>Variantes</h2>
      <p className="mute">
        Si sale un personaje, su variante se sortea aparte y multiplica lo que genera.
      </p>
      <ul>
        {odds.variants.map(({ key, chance, multiplier }) => (
          <li key={key} className="odd">
            <Tile character="GOYO" variant={key} />
            <span>
              {VARIANTS[key]} <small className="mute">x{multiplier}</small>
            </span>
            <span className="num">{percent(chance)}</span>
          </li>
        ))}
        <li className="odd jackpot">
          <Tile character="GOYO" variant="LUCKY" />
          <b>GOYO Afortunado</b>
          <span className="num">1 en {coins(Math.round(1 / odds.jackpot))}</span>
        </li>
      </ul>
      <small className="mute">
        La caja pagada cuesta 45 minutos de tus ingresos, con un mínimo de 12.000 monedas.
      </small>
    </section>
  );
}
