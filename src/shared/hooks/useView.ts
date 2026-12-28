import { useCallback } from 'react';
import { ApiError, type ApiClient } from '../api/client';
import { useAction } from './useAction';
import { useResource } from './useResource';

/**
 * Something on the server whose every change answers with its new state. `path`
 * loads it; `byStatus` explains the refusals.
 */
export function useView<T>(api: ApiClient, path: string, byStatus: Record<number, string>) {
  const resource = useResource(useCallback(() => api.request<T>(path), [api, path]));
  const { run, pending, notice, error, clear } = useAction();

  /** Answers whether it was done; if not, `error` says why. */
  const change = (method: 'POST' | 'PUT' | 'DELETE', to: string, body?: object, done?: string) =>
    run(async () => {
      try {
        resource.replace(await api.request<T>(to, { method, body }));
      } catch (cause) {
        // Refused because somebody else changed it: show how it is now.
        if (cause instanceof ApiError && byStatus[cause.status]) resource.reload();
        throw cause;
      }
      return { notice: done };
    }, byStatus);

  return { resource, change, clear, pending, notice, error };
}
