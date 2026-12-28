import { useCallback, useId } from 'react';
import type { Member } from '../../shared/api/types';
import { money, plural } from '../../shared/format';
import { useResource } from '../../shared/hooks/useResource';
import { Avatar } from '../../shared/ui/Avatar';
import { ResourceView } from '../../shared/ui/feedback';
import { useApi } from '../auth/session';

type Person = Member & { paidCents: number; events: number };
interface Stats {
  spentCents: number;
  events: number;
  votes: number;
  people: Person[];
}

export function GroupPage() {
  const api = useApi();
  const stats = useResource(useCallback(() => api.request<Stats>('/stats'), [api]));
  return (
    <div className="view">
      <h1>El grupo en números</h1>
      <ResourceView resource={stats}>
        {({ spentCents, events, votes, people }) => (
          <>
            <dl className="totals">
              <Total value={money(spentCents)} label="gastado en común" />
              <Total value={events} label={events === 1 ? 'plan creado' : 'planes creados'} />
              <Total value={votes} label={votes === 1 ? 'voto emitido' : 'votos emitidos'} />
            </dl>
            <div className="two">
              <Bars
                title="Quién pone el dinero"
                people={people}
                value={({ paidCents }) => paidCents}
                format={money}
              />
              <Bars
                title="Quién se apunta a todo"
                people={people}
                value={(person) => person.events}
                format={(count) => plural(count, 'plan', 'planes')}
              />
            </div>
          </>
        )}
      </ResourceView>
    </div>
  );
}

const Total = ({ value, label }: { value: string | number; label: string }) => (
  <div>
    <dd className="num big">{value}</dd>
    <dt className="mute">{label}</dt>
  </div>
);

interface BarsProps {
  title: string;
  people: Person[];
  value: (person: Person) => number;
  format: (value: number) => string;
}

function Bars({ title, people, value, format }: BarsProps) {
  const titleId = useId();
  const most = Math.max(1, ...people.map(value));
  return (
    <section>
      <h2 id={titleId}>{title}</h2>
      <ul aria-labelledby={titleId}>
        {[...people]
          .sort((a, b) => value(b) - value(a))
          .map((person) => (
            <li key={person.id} className="bar">
              <Avatar id={person.id} name={person.displayName} />
              <b className="break">{person.displayName}</b>
              <span className="num">{format(value(person))}</span>
              <span className="track">
                <i style={{ width: `${(value(person) / most) * 100}%` }} />
              </span>
            </li>
          ))}
      </ul>
    </section>
  );
}
