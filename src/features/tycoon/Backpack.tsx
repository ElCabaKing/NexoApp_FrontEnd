import { ItemArt } from './Art';
import { ITEMS } from './labels';
import type { BagItem, TycoonState } from './types';

const BAG: BagItem[] = ['DOUBLE', 'HOURS'];

interface Props {
  bag: TycoonState['bag'];
  pending: boolean;
  onUse: (item: BagItem) => void;
}

export function Backpack({ bag, pending, onUse }: Props) {
  return (
    <section className="field">
      <h2>Mochila</h2>
      <ul className="list">
        {BAG.map((item) => (
          <li key={item}>
            <span className="icon">
              <ItemArt item={item} />
            </span>
            <div className="g">
              <b>{ITEMS[item].name}</b>
              <br />
              <span className="mute">{ITEMS[item].text}</span>
            </div>
            <span className="num">{bag[item]}</span>
            <button
              type="button"
              className="btn"
              aria-label={`Usar ${ITEMS[item].name}`}
              disabled={pending || bag[item] === 0}
              onClick={() => onUse(item)}
            >
              Usar
            </button>
          </li>
        ))}
      </ul>
      <small className="mute">La caja con suerte se aplica sola en la siguiente que abras.</small>
    </section>
  );
}
