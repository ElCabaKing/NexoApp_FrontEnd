import { useState } from 'react';
import { describeError } from '../api/errors';

export interface Feedback {
  notice?: string;
  error?: string;
}

/** One server action at a time, with its pending state and Spanish outcome. */
export function useAction() {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>({});

  async function run(action: () => Promise<Feedback>, byStatus?: Record<number, string>) {
    setPending(true);
    setFeedback({});
    try {
      setFeedback(await action());
      return true;
    } catch (error) {
      setFeedback({ error: describeError(error, byStatus) });
      return false;
    } finally {
      setPending(false);
    }
  }

  return { pending, ...feedback, run, clear: () => setFeedback({}) };
}
