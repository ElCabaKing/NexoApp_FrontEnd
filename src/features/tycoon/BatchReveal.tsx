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
  const earned = rewards.reduce((sum, reward) => sum + soldFor(reward), 0);
  return (
    <Dialog title={`Abriste ${plural(rewards.length, 'caja', 'cajas')}`} onClose={onClose}>
      {left > 0 && (
        <p>
          Se llenaron tus casillas.{' '}
          {left === 1 ? 'La otra no se cobró.' : `Las otras ${left} no se cobraron.`}
        </p>
      )}
      <ul className="batch">
        {group(rewards).map((one, index) => (
          <Row key={index} {...one} />
        ))}
      </ul>
      {earned > 0 && <p>La venta automática te dio {coins(earned)} monedas.</p>}
      <button type="button" className="btn" onClick={onClose}>
        Seguir
      </button>
    </Dialog>
  );
}

interface Group {
  reward: Reward;
  count: number;
  /** In all of them. */
  sold: number;
}

const soldFor = (reward: Reward) => (reward.kind === 'character' && reward.sold) || 0;

/** The same results together: the new ones first, then by income, and items last. */
function group(rewards: Reward[]): Group[] {
  const groups = new Map<string, Group>();
  for (const reward of rewards) {
    const id =
      reward.kind === 'item'
        ? reward.key
        : [reward.key, reward.variant, reward.isNew, reward.sold === null].join();
    const old = groups.get(id);
    groups.set(id, {
      reward,
      count: (old?.count ?? 0) + 1,
      sold: (old?.sold ?? 0) + soldFor(reward),
    });
  }
  const rank = ({ reward }: Group) =>
    reward.kind === 'item' ? -1 : reward.income + (reward.isNew ? Number.MAX_SAFE_INTEGER / 2 : 0);
  return [...groups.values()].sort((a, b) => rank(b) - rank(a));
}

function Row({ reward, count, sold }: Group) {
  const times = count > 1 && ` ×${count}`;
  if (reward.kind === 'item') {
    return (
      <li>
        <span className="icon">
          <ItemArt item={reward.key} />
        </span>
        <span>
          <b>
            {ITEMS[reward.key].name}
            {times}
          </b>
          <small className="mute">Ítem</small>
        </span>
      </li>
    );
  }
  const { key, variant, isNew, unlocked } = reward;
  return (
    <li>
      <span className="icon">
        <Tile character={key} variant={variant} />
      </span>
      <span>
        <b>
          {fullName(key, variant)}
          {times}
        </b>
        <small className="mute">
          {sold > 0
            ? `${count > 1 ? 'Vendidos' : 'Vendido'} por ${coins(sold)}`
            : `${income(reward.income)} por segundo${count > 1 ? ' cada uno' : ''}`}
        </small>
        {unlocked && <b>{unlockedText(key, unlocked)}</b>}
      </span>
      {isNew && <span className="tag ok">Nuevo</span>}
    </li>
  );
}
