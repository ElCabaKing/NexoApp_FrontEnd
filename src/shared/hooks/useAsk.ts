import { ApiError } from '../api/client';
import { useAction } from './useAction';

/**
 * Requests that answer with more than a new state. `refused` explains the
 * refusals by status, after which `onRefused` can load how things are now.
 */
export function useAsk(refused: Record<number, string>, onRefused: () => void) {
  const { run, ...action } = useAction();

  /** Undefined if it failed, and `error` says why. */
  async function ask<T>(request: () => Promise<T>, notice?: string): Promise<T | undefined> {
    let answer: T | undefined;
    await run(async () => {
      try {
        answer = await request();
      } catch (cause) {
        if (cause instanceof ApiError && cause.status in refused) onRefused();
        throw cause;
      }
      return { notice };
    }, refused);
    return answer;
  }

  return { ...action, ask };
}
