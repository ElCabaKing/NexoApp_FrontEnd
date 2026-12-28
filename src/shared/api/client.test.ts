import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from './client';

const user = { id: '1', email: 'a@b.co', displayName: 'Ana', role: 'MEMBER' as const };
const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
const session = (token: string) => json(200, { accessToken: token, user });
const unauthorized = () => json(401, { message: 'Unauthorized' });

type Handler = (path: string, token: string | null) => Response | Promise<Response>;

function setup(handler: Handler) {
  const calls: string[] = [];
  const fetch = vi.fn(async (input: string, init?: RequestInit) => {
    const auth = new Headers(init?.headers).get('Authorization');
    calls.push(input);
    return handler(input, auth?.replace('Bearer ', '') ?? null);
  });
  const sleep = vi.fn(() => Promise.resolve());
  const client = createApiClient({ fetch, sleep });
  const onSessionLost = vi.fn();
  client.onSessionLost(onSessionLost);
  const count = (path: string) => calls.filter((call) => call === path).length;
  return { client, fetch, sleep, onSessionLost, count };
}

/** Accepts only the token named "fresh", which refresh hands out. */
const expiredThenFresh: Handler = (path, token) => {
  if (path === '/api/auth/refresh') return session('fresh');
  if (path === '/api/auth/login') return session('stale');
  return token === 'fresh' ? json(200, []) : unauthorized();
};

describe('API client', () => {
  it('sends the access token and keeps it out of web storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    let seen: string | null = null;
    const { client } = setup((path, token) => {
      if (path === '/api/auth/login') return session('secret');
      seen = token;
      return json(200, []);
    });
    await client.login('a@b.co', 'password');
    await client.request('/members');
    expect(seen).toBe('secret');
    expect(setItem).not.toHaveBeenCalled();
  });

  it('refreshes once and retries the request once after a 401', async () => {
    const { client, count } = setup(expiredThenFresh);
    await client.login('a@b.co', 'password');
    await expect(client.request('/members')).resolves.toEqual([]);
    expect(count('/api/auth/refresh')).toBe(1);
    expect(count('/api/members')).toBe(2);
  });

  it('shares a single refresh between concurrent 401s', async () => {
    const { client, count } = setup(expiredThenFresh);
    await client.login('a@b.co', 'password');
    await Promise.all([client.request('/members'), client.request('/admin/invitations')]);
    expect(count('/api/auth/refresh')).toBe(1);
  });

  it('gives up when the retried request is still refused', async () => {
    const { client, count, onSessionLost } = setup((path) =>
      path === '/api/auth/refresh' ? session('fresh') : unauthorized(),
    );
    await expect(client.request('/members')).rejects.toMatchObject({ status: 401 });
    expect(count('/api/members')).toBe(2);
    expect(count('/api/auth/refresh')).toBe(1);
    expect(onSessionLost).toHaveBeenCalledTimes(1);
  });

  it('reports the session as lost when the refresh is refused', async () => {
    const { client, onSessionLost } = setup(unauthorized);
    await expect(client.request('/members')).rejects.toMatchObject({ status: 401 });
    expect(onSessionLost).toHaveBeenCalledTimes(1);
  });

  it('lets a refresh finish even if the page is closed or reloaded', async () => {
    // Otherwise the rotated cookie is lost and the session with it.
    const { client, fetch } = setup(() => session('fresh'));
    await client.refresh();
    expect(fetch.mock.calls[0]?.[1]).toMatchObject({ keepalive: true });
  });

  it('retries a refresh conflict after a short wait', async () => {
    let attempts = 0;
    const { client, sleep } = setup(() =>
      ++attempts < 3 ? json(409, { code: 'REFRESH_CONFLICT' }) : session('fresh'),
    );
    await expect(client.refresh()).resolves.toEqual(user);
    expect(sleep).toHaveBeenCalledTimes(2);
  });

  it('bounds the conflict retries and keeps the session', async () => {
    const { client, count, onSessionLost } = setup(() => json(409, { code: 'REFRESH_CONFLICT' }));
    await expect(client.refresh()).rejects.toMatchObject({ status: 409 });
    expect(count('/api/auth/refresh')).toBe(4);
    expect(onSessionLost).not.toHaveBeenCalled();
  });

  it.each([
    ['a network error', () => Promise.reject(new TypeError('offline')), 0],
    ['a server error', () => Promise.resolve(json(503)), 503],
  ])('keeps the session when the refresh hits %s', async (_name, fail, status) => {
    const { client, onSessionLost } = setup((path) =>
      path === '/api/auth/refresh' ? fail() : unauthorized(),
    );
    await expect(client.request('/members')).rejects.toMatchObject({ status });
    expect(onSessionLost).not.toHaveBeenCalled();
  });

  it('gives up on a server that never answers, so that a retry can be offered', async () => {
    vi.useFakeTimers();
    try {
      const fetch = (_input: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal!.addEventListener('abort', () => reject(new Error('aborted')));
        });
      const client = createApiClient({ fetch, sleep: () => Promise.resolve() });
      const outcome = vi.fn();
      void client.refresh().catch(outcome);
      // Longer than the minute a sleeping server may take.
      await vi.advanceTimersByTimeAsync(70_000);
      expect(outcome).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(30_000);
      expect(outcome).toHaveBeenCalledWith(expect.objectContaining({ status: 0 }));
    } finally {
      vi.useRealTimers();
    }
  });

  it('passes on a cancellation by the caller as such', async () => {
    const fetch = (_input: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init.signal!.addEventListener('abort', () => reject(new Error('aborted')));
      });
    const client = createApiClient({ fetch, sleep: () => Promise.resolve() });
    const abort = new AbortController();
    const pending = client.request('/members', { signal: abort.signal });
    abort.abort();
    await expect(pending).rejects.toThrow('aborted');
  });

  it('does not refresh when the credentials are wrong', async () => {
    const { client, count, onSessionLost } = setup(unauthorized);
    await expect(client.login('a@b.co', 'nope')).rejects.toBeInstanceOf(ApiError);
    expect(count('/api/auth/refresh')).toBe(0);
    expect(onSessionLost).not.toHaveBeenCalled();
  });

  it('keeps the validation messages and code of an error', async () => {
    const { client } = setup(() => json(400, { message: ['a', 'b'], code: 'X' }));
    await expect(client.request('/members')).rejects.toMatchObject({
      status: 400,
      code: 'X',
      messages: ['a', 'b'],
    });
  });

  it('treats an unreadable success answer as a server failure', async () => {
    const { client } = setup(() => new Response('<!doctype html>', { status: 200 }));
    await expect(client.request('/members')).rejects.toMatchObject({ status: 502 });
  });

  it('does not restore a session from a refresh that finishes after logout', async () => {
    let release!: (response: Response) => void;
    let seen: string | null = 'unset';
    const { client } = setup((path, token) => {
      if (path === '/api/auth/refresh') return new Promise((resolve) => (release = resolve));
      if (path === '/api/auth/logout') return new Response(null, { status: 204 });
      seen = token;
      return json(200, []);
    });
    const pending = client.refresh();
    await client.logout();
    release(session('late'));
    await expect(pending).rejects.toMatchObject({ status: 401 });
    await client.request('/members');
    expect(seen).toBeNull();
  });
});
