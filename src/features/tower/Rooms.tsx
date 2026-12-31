import { Tile } from '../tycoon/Art';
import { RelicArt } from './Art';
import type { Decide } from './Climb';
import { type Choice, EVENTS, PRICES, RELICS } from './engine/content';
import { canAfford, restHealing, type Run } from './engine/run';
import { Health } from './Fight';
import { EVENT_TEXTS, RELIC_TEXTS } from './labels';

/** Everything between fights. */
interface Props {
  run: Run;
  onDecide: Decide;
}

export function Company({ run }: { run: Run }) {
  return (
    <section>
      <h2>Tu compañía</h2>
      <ul className="heroes">
        {run.heroes.map(({ character, variant, hp, maxHp, attack }) => (
          <li key={character} className={hp > 0 ? undefined : 'down'}>
            <Tile character={character} variant={variant} />
            <b>{character}</b>
            <Health hp={hp} max={maxHp} />
            <small>Ataque {Math.round(attack)}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Rewards({ run, onDecide }: Props) {
  return (
    <section>
      <h2 id="loot">Elige una reliquia</h2>
      <ul className="rewards" aria-labelledby="loot">
        {run.offers.map((relic, index) => (
          <li key={relic}>
            <button type="button" onClick={() => onDecide(`take:${index}`)}>
              <RelicArt relic={relic} />
              <b>{RELIC_TEXTS[relic].name}</b>
              <small>{RELIC_TEXTS[relic].text}</small>
              {RELICS[relic] === 'RARE' && <span className="tag wait">Rara</span>}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn ghost start" onClick={() => onDecide('skip')}>
        Dejarlas y recuperar un 8 % de vida
      </button>
    </section>
  );
}

export function Shop({ run, onDecide }: Props) {
  return (
    <section>
      <h2 id="market">Mercado enano</h2>
      <p className="mute">Tienes {run.gold} de oro. Puedes comprar varias cosas.</p>
      <ul className="rewards" aria-labelledby="market">
        {run.offers.map((relic, index) => {
          const price = PRICES[RELICS[relic]];
          return (
            <li key={relic}>
              <button
                type="button"
                disabled={run.gold < price}
                onClick={() => onDecide(`buy:${index}`)}
              >
                <RelicArt relic={relic} />
                <b>{RELIC_TEXTS[relic].name}</b>
                <small>{RELIC_TEXTS[relic].text}</small>
                <span className="tag wait">{price} de oro</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="row">
        <button
          type="button"
          className="btn"
          disabled={run.gold < PRICES.potion}
          onClick={() => onDecide('potion')}
        >
          Miruvor, {PRICES.potion} de oro: todos recuperan un 30 %
        </button>
        <button type="button" className="btn ghost" onClick={() => onDecide('leave')}>
          Seguir subiendo
        </button>
      </div>
    </section>
  );
}

export function RestRoom({ run, onDecide }: Props) {
  return (
    <section>
      <h2 id="rest">Rivendel, la última casa acogedora</h2>
      <ul className="rewards" aria-labelledby="rest">
        <li>
          <button type="button" onClick={() => onDecide('heal')}>
            <b>Descansar</b>
            <small>
              Quienes siguen en pie recuperan un {Math.round(restHealing(run) * 100)} %.
            </small>
          </button>
        </li>
        <li>
          <button type="button" onClick={() => onDecide('train')}>
            <b>Entrenar</b>
            <small>2 más de ataque para todos hasta el final.</small>
          </button>
        </li>
        {run.heroes.map(
          ({ character, hp }, index) =>
            hp === 0 && (
              <li key={character}>
                <button type="button" onClick={() => onDecide(`revive:${index}`)}>
                  <b>Levantar a {character}</b>
                  <small>Vuelve con la mitad de su vida.</small>
                </button>
              </li>
            ),
        )}
      </ul>
    </section>
  );
}

export function EventRoom({ run, onDecide }: Props) {
  if (run.node?.kind !== 'EVENT') return null;
  const { name, text, choices } = EVENT_TEXTS[run.node.event];
  const effects: readonly Choice[] = EVENTS[run.node.event];
  return (
    <section>
      <h2 id="tale">{name}</h2>
      <p>{text}</p>
      <ul className="rewards" aria-labelledby="tale">
        {choices.map((choice, index) => (
          <li key={choice}>
            <button
              type="button"
              disabled={!canAfford(run, effects[index])}
              onClick={() => onDecide(`choose:${index}`)}
            >
              <b>{choice}</b>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
