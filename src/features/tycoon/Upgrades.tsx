import { coins, UPGRADES } from './labels';
import type { TycoonState, UpgradeKey } from './types';

interface Props {
  game: TycoonState;
  pending: boolean;
  onUpgrade: (key: UpgradeKey) => void;
}

export function Upgrades({ game, pending, onUpgrade }: Props) {
  return (
    <section>
      <h2>Mejoras permanentes</h2>
      <ul className="list">
        {game.upgrades.map(({ key, level, price, value, nextValue }) => {
          const { name, text } = UPGRADES[key];
          return (
            <li key={key}>
              <div className="g">
                <h3>
                  {name} <small className="mute">nivel {level}</small>
                </h3>
                <span className="mute">{text(value)}</span>
                {nextValue !== null && (
                  <>
                    <br />
                    <b>Siguiente: {text(nextValue)}</b>
                  </>
                )}
              </div>
              {price === null ? (
                <span className="tag">Al máximo</span>
              ) : (
                <button
                  type="button"
                  className="btn num"
                  aria-label={`Mejorar ${name} por ${coins(price)}`}
                  disabled={pending || game.coins < price}
                  onClick={() => onUpgrade(key)}
                >
                  {coins(price)}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
