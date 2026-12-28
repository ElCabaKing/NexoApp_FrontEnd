import type { Feedback } from '../hooks/useAction';
import { ErrorText, WakingNotice } from './feedback';

export function Outcome({ notice, error, pending }: Feedback & { pending: boolean }) {
  return (
    <>
      <p role="status" className="notice">
        {notice}
      </p>
      <ErrorText>{error}</ErrorText>
      <WakingNotice pending={pending} />
    </>
  );
}
