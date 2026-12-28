import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { App } from '../app/App';
import { routes } from '../app/routes';
import type { ApiClient } from '../shared/api/client';

export function renderApp(client: ApiClient, path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App client={client} router={router} />);
  return { router, user: userEvent.setup() };
}
