import { useEffect, useState } from 'react';
import type { TemplateContent } from '../../../shared/api/types';
import { useApi } from '../../auth/session';
import { templateErrors } from './templateErrors';

export const PREVIEW_DELAY_MS = 400;

interface Preview {
  /** The last draft the server could render. */
  rendered?: TemplateContent;
  errors: string[];
}

/** Renders the unsaved draft through the backend once typing pauses. */
export function useTemplatePreview(path: string, draft: TemplateContent): Preview {
  const api = useApi();
  const [preview, setPreview] = useState<Preview>({ errors: [] });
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
          (error: unknown) =>
            !abort.signal.aborted &&
            setPreview((old) => ({ rendered: old.rendered, errors: templateErrors(error) })),
        );
    }, PREVIEW_DELAY_MS);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [api, path, subject, html, text]);

  return preview;
}
