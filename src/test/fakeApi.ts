import { createApiClient } from '../shared/api/client';
import type { User } from '../shared/api/types';

export const admin: User = { id: 'u1', email: 'admin@x.co', displayName: 'Ada', role: 'ADMIN' };
export const member: User = { id: 'u2', email: 'bo@x.co', displayName: 'Bo', role: 'MEMBER' };

export interface Reply {
  status?: number;
  body?: unknown;
}

type Route = Reply | ((body: unknown) => Reply | Promise<Reply>);

/** An API client backed by a table of "METHOD /path" answers. */
export function fakeApi(routes: Record<string, Route>) {
  const calls: { key: string; body: unknown }[] = [];
  const client = createApiClient({
    sleep: () => Promise.resolve(),
    fetch: async (input, init) => {
      const key = `${init.method} ${input.replace('/api', '')}`;
      const body: unknown = typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
      calls.push({ key, body });
      const route = routes[key];
      if (!route) throw new TypeError(`No fake answer for ${key}`);
      const reply = await (typeof route === 'function' ? route(body) : route);
      const { status = reply.body === undefined ? 204 : 200 } = reply;
      return new Response(status === 204 ? null : JSON.stringify(reply.body ?? {}), { status });
    },
  });
  return { client, calls, routes };
}

export const signedIn = (user: User) => ({
  'POST /auth/refresh': { body: { accessToken: 'token', user } },
});
export const signedOut = { 'POST /auth/refresh': { status: 401, body: {} } };
