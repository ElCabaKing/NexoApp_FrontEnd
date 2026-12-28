import { date, listOf } from '../../shared/format';
import { Avatar } from '../../shared/ui/Avatar';
import type { PlanEvent } from './usePlans';

const FACES = 5;

interface Props {
  event: PlanEvent;
  currentId: string;
  pending: boolean;
  onAnswer: (going: boolean) => void;
  /** Only offered to whoever created it. */
  onCancel?: () => void;
}

export function EventRow({ event, currentId, pending, onAnswer, onCancel }: Props) {
  const { title, place, startsAt, going } = event;
  const mine = going.some(({ id }) => id === currentId);
  return (
    <li>
      <time className="date" dateTime={startsAt}>
        {date(startsAt, { weekday: 'short' })}
        <span className="num">{date(startsAt, { day: 'numeric' })}</span>
        {date(startsAt, { month: 'short' })}
      </time>
      <div className="g">
        <h3>{title}</h3>
        <span className="mute">
          {date(startsAt, { hour: '2-digit', minute: '2-digit' })}, {place}
        </span>
        <br />
        <small>
          {going.length === 0
            ? 'Nadie ha confirmado todavía'
            : `${going.length === 1 ? 'Va' : 'Van'} ${listOf(going.map((person) => person.displayName))}`}
        </small>
      </div>
      <span className="stack">
        {going.slice(0, FACES).map(({ id, displayName }) => (
          <Avatar key={id} id={id} name={displayName} />
        ))}
        {going.length > FACES && <b>+{going.length - FACES}</b>}
      </span>
      <button
        type="button"
        className={`btn ${mine ? 'on' : 'ghost'}`}
        aria-label={`Voy a ${title}`}
        aria-pressed={mine}
        disabled={pending}
        onClick={() => onAnswer(!mine)}
      >
        {mine && '✓ '}Voy
      </button>
      {onCancel && event.createdById === currentId && (
        <button
          type="button"
          className="btn ghost"
          aria-label={`Cancelar ${title}`}
          disabled={pending}
          onClick={onCancel}
        >
          Cancelar
        </button>
      )}
    </li>
  );
}
