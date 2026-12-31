import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useApi } from '../auth/session';

export type NotificationKind =
  | 'EVENT'
  | 'EVENT_CANCELLED'
  | 'POLL'
  | 'POLL_CLOSED'
  | 'EXPENSE'
  | 'EXPENSE_REMOVED'
  | 'SETTLEMENT'
  | 'SETTLEMENT_REMOVED'
  | 'COLLECTION'
  | 'ASSAULT'
  | 'TOWER';

export interface Notification {
  id: string;
  kind: NotificationKind;
  actor: string;
  /** A title, a question, an amount in cents, how a defence ended, or a boss from 1 to 4. */
  subject: string;
  createdAt: string;
  read: boolean;
}

interface Inbox {
  unread: number;
  items: Notification[];
}

const REFRESH_MS = 60_000;

/**
 * Asks on every page change, on coming back to the app, and once a minute while
 * it is visible. Failures are silent: the next attempt is never far, and the
 * page itself already explains connection problems.
 */
export function useNotifications() {
  const api = useApi();
  const { pathname } = useLocation();
  const [inbox, setInbox] = useState<Inbox>({ unread: 0, items: [] });
  // An older answer must not bring back what was already read.
  const latest = useRef(0);

  const ask = useCallback((request: () => Promise<Inbox>) => {
    const call = ++latest.current;
    request().then(
      (answer) => call === latest.current && setInbox(answer),
      () => undefined,
    );
  }, []);
  const load = useCallback(() => ask(() => api.request<Inbox>('/notifications')), [api, ask]);

  useEffect(load, [load, pathname]);
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') load();
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load]);

  /** Everything up to the newest one shown; later ones stay unread. */
  function markRead() {
    const upTo = inbox.items.at(0)?.createdAt;
    if (inbox.unread === 0 || !upTo) return;
    ask(() => api.request<Inbox>('/notifications/read', { method: 'POST', body: { upTo } }));
  }

  return { ...inbox, markRead };
}
