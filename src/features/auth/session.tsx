import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, type ApiClient } from '../../shared/api/client';
import type { User } from '../../shared/api/types';

export type SessionStatus =
  | { state: 'loading' }
  | { state: 'unavailable'; error: unknown }
  | { state: 'anonymous'; signedOut?: boolean }
  /** The admin closed the app to everybody else. */
  | { state: 'closed' }
  | { state: 'authenticated'; user: User };

interface Session {
  api: ApiClient;
  status: SessionStatus;
  restore: () => void;
  login: (email: string, password: string) => Promise<void>;
  acceptInvitation: (body: Parameters<ApiClient['acceptInvitation']>[0]) => Promise<void>;
  logout: () => Promise<void>;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ client, children }: { client: ApiClient; children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>({ state: 'loading' });

  const restore = useCallback(() => {
    // Ignored if the person signed in or out while we were waiting.
    const settle = (next: SessionStatus) =>
      setStatus((old) => (old.state === 'loading' ? next : old));
    client.refresh().then(
      (user) => settle({ state: 'authenticated', user }),
      (error: unknown) => {
        const refused = error instanceof ApiError && (error.status === 401 || error.status === 403);
        settle(refused ? { state: 'anonymous' } : { state: 'unavailable', error });
      },
    );
  }, [client]);

  useEffect(() => {
    const unsubscribe = [
      client.onSessionLost(() =>
        setStatus((old) => (old.state === 'anonymous' ? old : { state: 'anonymous' })),
      ),
      client.onSiteClosed(() => setStatus({ state: 'closed' })),
    ];
    restore();
    return () => unsubscribe.forEach((stop) => stop());
  }, [client, restore]);

  const session = useMemo<Session>(() => {
    const enter = (user: User) => setStatus({ state: 'authenticated', user });
    return {
      api: client,
      status,
      restore: () => {
        setStatus({ state: 'loading' });
        restore();
      },
      login: async (email, password) => enter(await client.login(email, password)),
      acceptInvitation: async (body) => enter(await client.acceptInvitation(body)),
      logout: async () => {
        await client.logout();
        setStatus({ state: 'anonymous', signedOut: true });
      },
    };
  }, [client, status, restore]);

  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSession(): Session {
  const session = use(SessionContext);
  if (!session) throw new Error('SessionProvider is missing');
  return session;
}

export const useApi = () => useSession().api;

/** For pages behind the session guard. */
export function useUser(): User {
  const { status } = useSession();
  if (status.state !== 'authenticated') throw new Error('No signed-in user');
  return status.user;
}
