import type { CSSProperties } from 'react';
import { plural } from '../../shared/format';
import type { Poll } from './usePlans';

interface Props {
  poll: Poll;
  currentId: string;
  pending: boolean;
  onVote: (optionId: string) => void;
  /** Only offered to whoever created it. */
  onClose?: () => void;
}

export function PollCard({ poll, currentId, pending, onVote, onClose }: Props) {
  const total = poll.options.reduce((sum, { votes }) => sum + votes, 0);
  return (
    <section className="field pink">
      <h3>{poll.question}</h3>
      {poll.options.map(({ id, text, votes }) => (
        <button
          key={id}
          type="button"
          className="option"
          style={{ '--w': `${total ? (votes / total) * 100 : 0}%` } as CSSProperties}
          aria-pressed={poll.myVote === id}
          disabled={pending || poll.closed}
          onClick={() => onVote(id)}
        >
          <span>{text}</span>
          <span>{votes}</span>
        </button>
      ))}
      <small>
        {plural(total, 'voto', 'votos')}.{' '}
        {poll.closed ? 'Votación cerrada.' : 'Puedes cambiar el tuyo hasta que cierre.'}
      </small>
      {onClose && !poll.closed && poll.createdById === currentId && (
        <button
          type="button"
          className="btn ghost start"
          aria-label={`Cerrar la votación ${poll.question}`}
          disabled={pending}
          onClick={onClose}
        >
          Cerrar votación
        </button>
      )}
    </section>
  );
}
