import type { User } from './types';

export class ApiError extends Error {
  constructor(
    /** HTTP status, or 0 when the server could not be reached. */
    readonly status: number,
    readonly code?: string,
    readonly messages: string[] = [],
  ) {
    super(`API request failed (${status})`);
    this.name = 'ApiError';
  }
}

/** The admin closed the whole app; see the backend README. */
export const isSiteClosed = (error: unknown): error is ApiError =>
  error instanceof ApiError && error.code === 'SITE_CLOSED';

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  /** Completes the request even if the page is unloaded meanwhile. */
  keepalive?: boolean;
}

interface SessionBody {
  accessToken: string;
  user: User;
}

interface Dependencies {
  fetch: (input: string, init: RequestInit) => Promise<Response>;
  sleep: (ms: number) => Promise<void>;
}

// Longer than the minute that free hosting may take to wake up.
const DEADLINE_MS = 90_000;
const CONFLICT_RETRIES = 3;
const CONFLICT_DELAY_MS = 300;

export function createApiClient(
  { fetch, sleep }: Dependencies = {
    fetch: (input, init) => window.fetch(input, init),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  },
) {
  // The access token lives only here, in memory.
  let token: string | null = null;
  // Changes on every sign-in and sign-out, so that late answers are discarded.
  let generation = 0;
  let refreshing: Promise<User> | null = null;
  const listeners = new Set<() => void>();
  const closedListeners = new Set<() => void>();

  function loseSession() {
    token = null;
    listeners.forEach((listener) => listener());
  }

  /** Sends a request, giving up at the deadline. */
  async function send<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const startedIn = generation;
    const abort = new AbortController();
    const cancel = () => abort.abort();
    const timer = setTimeout(cancel, DEADLINE_MS);
    if (options.signal?.aborted) cancel();
    options.signal?.addEventListener('abort', cancel);
    try {
      return await exchange<T>(path, options, abort.signal);
    } catch (error) {
      // Any answer may bring the news, unless it was meant for a previous session.
      if (isSiteClosed(error) && generation === startedIn) {
        closedListeners.forEach((listener) => listener());
      }
      throw error;
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', cancel);
    }
  }

  async function exchange<T>(
    path: string,
    options: RequestOptions,
    abortSignal: AbortSignal,
  ): Promise<T> {
    const { method = 'GET', body, signal, keepalive } = options;
    const headers = new Headers();
    if (body !== undefined) headers.set('Content-Type', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    let response: Response;
    try {
      response = await fetch(`/api${path}`, {
        method,
        headers,
        signal: abortSignal,
        keepalive,
        credentials: 'same-origin',
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new ApiError(0);
    }
    if (response.status === 204) return undefined as T;
    const data: unknown = await response.json().catch(() => undefined);
    if (!response.ok) throw toApiError(response.status, data);
    // A success that is not JSON means something other than the API answered.
    if (data === undefined) throw new ApiError(502);
    return data as T;
  }

  async function rotate(): Promise<User> {
    const startedIn = generation;
    for (let attempt = 0; ; attempt++) {
      try {
        // The server replaces the cookie on every call: losing the answer to a
        // reload would leave the browser with a token that was already used.
        const session = await send<SessionBody>('/auth/refresh', {
          method: 'POST',
          keepalive: true,
        });
        if (generation !== startedIn) throw new ApiError(401);
        token = session.accessToken;
        return session.user;
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        // Another tab rotated the cookie a moment ago; the new one is on its way.
        if (error.code === 'REFRESH_CONFLICT' && attempt < CONFLICT_RETRIES) {
          await sleep(CONFLICT_DELAY_MS * (attempt + 1));
          continue;
        }
        // Only a refusal ends the session. Network and server errors do not.
        const refused = error.status === 401 || error.status === 403;
        if (refused && generation === startedIn) loseSession();
        throw error;
      }
    }
  }

  /** Concurrent callers share one refresh. */
  function refresh(): Promise<User> {
    refreshing ??= rotate().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function startSession(path: string, body: unknown): Promise<User> {
    const session = await send<SessionBody>(path, { method: 'POST', body });
    generation++;
    token = session.accessToken;
    return session.user;
  }

  /** An authenticated request: refreshes and retries once after a 401. */
  async function request<T>(path: string, options?: RequestOptions): Promise<T> {
    const used = token;
    try {
      return await send<T>(path, options);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
    }
    // Skip the refresh if someone else renewed the token while we were waiting.
    if (token === used || token === null) await refresh();
    try {
      return await send<T>(path, options);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) loseSession();
      throw error;
    }
  }

  return {
    request,
    refresh,
    /** For routes used without a session: no token refresh on 401. */
    requestPublic: send,
    login: (email: string, password: string) => startSession('/auth/login', { email, password }),
    acceptInvitation: (body: {
      token: string;
      displayName: string;
      password: string;
      termsVersion: string;
    }) => startSession('/auth/accept-invitation', body),
    async logout() {
      generation++;
      await send('/auth/logout', { method: 'POST' });
      token = null;
    },
    onSessionLost(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    onSiteClosed(listener: () => void) {
      closedListeners.add(listener);
      return () => void closedListeners.delete(listener);
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

function toApiError(status: number, data: unknown): ApiError {
  const { code, message } = (data ?? {}) as { code?: unknown; message?: unknown };
  const messages = Array.isArray(message) ? message : [message];
  return new ApiError(
    status,
    typeof code === 'string' ? code : undefined,
    messages.filter((item): item is string => typeof item === 'string'),
  );
}
