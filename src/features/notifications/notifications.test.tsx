import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { admin, fakeApi, member, signedIn } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';

const item = {
  id: 'n1',
  kind: 'SETTLEMENT',
  actor: 'Ana',
  subject: '500',
  createdAt: '2026-12-28T12:00:00.000Z',
  read: false,
};
const home = { 'GET /members': { body: [] }, 'GET /stats': { status: 500, body: {} } };

describe('notifications', () => {
  it('count what is new, and mark as read only what was shown', async () => {
    const api = fakeApi({
      ...signedIn(member),
      ...home,
      'GET /notifications': { body: { unread: 1, items: [item] } },
      'POST /notifications/read': { body: { unread: 0, items: [{ ...item, read: true }] } },
      'GET /expenses': { body: { balance: 0, debts: [], expenses: [], settlements: [] } },
    });
    const { router, user } = renderApp(api.client, '/group');
    await user.click(await screen.findByRole('button', { name: 'Notificaciones, 1 sin leer' }));
    const dialog = within(screen.getByRole('dialog'));
    const news = dialog.getByRole('link', { name: /^Ana marcó como pagados \$\s?5,00/ });
    await waitFor(() =>
      expect(api.calls).toContainEqual({
        key: 'POST /notifications/read',
        body: { upTo: item.createdAt },
      }),
    );
    await user.click(news);
    expect(router.state.location.pathname).toBe('/expenses');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /^Notificaciones/ })).toBeInTheDocument();
  });

  it('stay quiet when they cannot be loaded, and are not for the admin', async () => {
    renderApp(fakeApi({ ...signedIn(admin), ...home }).client);
    await screen.findByText('Todavía no se ha unido nadie.');
    expect(screen.queryByRole('button', { name: /^Notificaciones/ })).not.toBeInTheDocument();
  });
});
