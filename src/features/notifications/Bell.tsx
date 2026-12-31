import { useState } from 'react';
import { Link } from 'react-router';
import { date, money } from '../../shared/format';
import { Dialog } from '../../shared/ui/Dialog';
import { BellIcon } from '../../shared/ui/icons';
import { BOSSES } from '../tower/labels';
import { type Notification, type NotificationKind, useNotifications } from './useNotifications';

const NEWS: Record<NotificationKind, { to: string; text: (subject: string) => string }> = {
  EVENT: { to: '/plans', text: (title) => `creó el plan "${title}"` },
  EVENT_CANCELLED: { to: '/plans', text: (title) => `canceló el plan "${title}"` },
  POLL: { to: '/plans', text: (question) => `creó la votación "${question}"` },
  POLL_CLOSED: { to: '/plans', text: (question) => `cerró la votación "${question}"` },
  EXPENSE: { to: '/expenses', text: (title) => `agregó el gasto "${title}"` },
  EXPENSE_REMOVED: { to: '/expenses', text: (title) => `eliminó el gasto "${title}"` },
  SETTLEMENT: {
    to: '/expenses',
    text: (cents) => `marcó como pagados ${money(Number(cents))}`,
  },
  SETTLEMENT_REMOVED: {
    to: '/expenses',
    text: (cents) => `anuló un pago de ${money(Number(cents))}`,
  },
  COLLECTION: {
    to: '/tycoon',
    text: () => 'completó la colección de Nexo Tycoon y ya es Leyenda de Nexo',
  },
  ASSAULT: {
    to: '/tycoon/assault',
    text: (result) =>
      result === 'HELD'
        ? 'asaltó tu guarida, pero tu defensa aguantó'
        : 'asaltó tu guarida y venció a tu defensa',
  },
  TOWER: {
    to: '/tycoon/tower',
    text: (boss) =>
      `llegó a la cima de La Torre Oscura y venció al jefe: ${BOSSES[Number(boss) - 1]?.name ?? ''}`,
  },
};

export function Bell() {
  const { unread, items, markRead } = useNotifications();
  /** As they were on opening, so that the new ones stay marked while being read. */
  const [shown, setShown] = useState<Notification[]>();
  return (
    <>
      <button
        type="button"
        className="bell"
        aria-label={unread > 0 ? `Notificaciones, ${unread} sin leer` : 'Notificaciones'}
        onClick={() => {
          // An outdated copy of the app may get kinds it does not know.
          setShown(items.filter(({ kind }) => kind in NEWS));
          markRead();
        }}
      >
        <BellIcon />
        {unread > 0 && <i>{unread > 99 ? '99+' : unread}</i>}
      </button>
      {shown && (
        <Dialog title="Notificaciones" onClose={() => setShown(undefined)}>
          {shown.length === 0 && <p>No tienes notificaciones.</p>}
          <ul className="list news">
            {shown.map(({ id, kind, actor, subject, createdAt, read }) => (
              <li key={id}>
                <Link className="g" to={NEWS[kind].to} onClick={() => setShown(undefined)}>
                  <b>{actor}</b> {NEWS[kind].text(subject)}
                  <br />
                  <small className="mute">
                    {date(createdAt, {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </small>
                </Link>
                {!read && <span className="tag wait">Nueva</span>}
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </>
  );
}
