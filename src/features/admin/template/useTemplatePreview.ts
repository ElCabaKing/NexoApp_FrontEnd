import { useCallback, useEffect, useState } from 'react';
import type { TemplateContent } from '../../../shared/api/types';
import { useApi } from '../../auth/session';
import { templateErrors } from './templateErrors';

export const PREVIEW_DELAY_MS = 400;

interface Preview {
  /** The last draft the server could render. */
  rendered?: TemplateContent;
  /** Why the server refused the draft. */
  errors: string[];
  /** A failure that says nothing about the draft. */
  failure?: unknown;
}

/** Renders the unsaved draft through the backend once typing pauses. */
export function useTemplatePreview(path: string, draft: TemplateContent) {
  const api = useApi();
  const [preview, setPreview] = useState<Preview>({ errors: [] });
  const [attempt, setAttempt] = useState(0);
  const { subject, html, text } = draft;

  useEffect(() => {
    const abort = new AbortController();
    const timer = setTimeout(() => {
      api
        .request<TemplateContent>(`${path}/preview`, {
          method: 'POST',
          body: { subject, html, text },
          signal: abort.signal,
        })
        .then(
          (rendered) => !abort.signal.aborted && setPreview({ rendered, errors: [] }),
          (error: unknown) => {
            if (abort.signal.aborted) return;
            const errors = templateErrors(error);
            const failure = errors.length === 0 ? error : undefined;
            setPreview((old) => ({ rendered: old.rendered, errors, failure }));
          },
        );
    }, PREVIEW_DELAY_MS);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [api, path, subject, html, text, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  return { ...preview, retry };
}
