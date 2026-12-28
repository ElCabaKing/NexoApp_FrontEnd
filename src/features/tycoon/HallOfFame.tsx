import { date } from '../../shared/format';
import { Avatar } from '../../shared/ui/Avatar';
import { useBadges } from './badges';
import { VERSIONS } from './labels';

export function HallOfFame() {
  const { hall } = useBadges();
  if (!hall) return null;
  return (
    <section>
      <h2 id="hall">Salón de la Fama</h2>
      {hall.length === 0 ? (
        <p className="mute">Nadie ha completado las {VERSIONS} versiones todavía.</p>
      ) : (
        <ol className="list" aria-labelledby="hall">
          {hall.map(({ id, displayName, completedAt }, index) => (
            <li key={id}>
              <span className="num place">{index + 1}</span>
              <Avatar id={id} name={displayName} />
              <div className="g">
                <b>{displayName}</b>
                <br />
                <span className="mute">
                  Completó la colección el {date(completedAt, { dateStyle: 'long' })}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
