import { plural } from '../../shared/format';
import { Dialog } from '../../shared/ui/Dialog';
import { ItemArt, Tile } from './Art';
import { coins, fullName, income, ITEMS, unlockedText } from './labels';
import type { Reward } from './types';

interface Props {
  rewards: Reward[];
  /** How many were asked for; fewer are opened when the slots run out. */
  asked: number;
  onClose: () => void;
}

export function BatchReveal({ rewards, asked, onClose }: Props) {
  const left = asked - rewards.length;
  const earned = rewards.reduce(
    (sum, reward) => sum + ((reward.kind === 'character' && reward.sold) || 0),
    0,
  );
  return (
    <Dialog title={`Abriste ${plural(rewards.length, 'caja', 'cajas')}`} onClose={onClose}>
      {left > 0 && (
        <p>
          Se llenaron tus casillas.{' '}
          {left === 1 ? 'La otra no se cobró.' : `Las otras ${left} no se cobraron.`}
        </p>
      )}
      <ul className="batch">
        {rewards.map((reward, index) => (
          <Row key={index} reward={reward} />
        ))}
      </ul>
      {earned > 0 && <p>La venta automática te dio {coins(earned)} monedas.</p>}
      <button type="button" className="btn" onClick={onClose}>
        Seguir
      </button>
    </Dialog>
  );
}

function Row({ reward }: { reward: Reward }) {
  if (reward.kind === 'item') {
    return (
      <li>
        <span className="icon">
          <ItemArt item={reward.key} />
        </span>
        <span>
          <b>{ITEMS[reward.key].name}</b>
          <small className="mute">Ítem</small>
        </span>
      </li>
    );
  }
  const { key, variant, isNew, sold, unlocked } = reward;
  return (
    <li>
      <span className="icon">
        <Tile character={key} variant={variant} />
      </span>
      <span>
        <b>{fullName(key, variant)}</b>
        <small className="mute">
          {sold === null ? `${income(reward.income)} por segundo` : `Vendido por ${coins(sold)}`}
        </small>
        {unlocked && <b>{unlockedText(key, unlocked)}</b>}
      </span>
      {isNew && <span className="tag ok">Nuevo</span>}
    </li>
  );
}
