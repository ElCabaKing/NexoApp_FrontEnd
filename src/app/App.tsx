import { RouterProvider } from 'react-router/dom';
import type { createBrowserRouter } from 'react-router';
import { SessionProvider } from '../features/auth/session';
import type { ApiClient } from '../shared/api/client';

interface Props {
  client: ApiClient;
  router: ReturnType<typeof createBrowserRouter>;
}

export function App({ client, router }: Props) {
  return (
    <SessionProvider client={client}>
      <RouterProvider router={router} />
    </SessionProvider>
  );
}
