import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fakeApi, member, signedIn } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';

describe('group in numbers', () => {
  it('shows totals and who does the most first', async () => {
    const stats = {
      spentCents: 12_345,
      events: 3,
      votes: 7,
      people: [
        { id: 'u2', displayName: 'Bo', paidCents: 345, events: 3 },
        { id: 'u3', displayName: 'Ana', paidCents: 12_000, events: 1 },
      ],
    };
    const api = fakeApi({ ...signedIn(member), 'GET /stats': { body: stats } });
    renderApp(api.client, '/group');
    expect(await screen.findByText(/^\$\s?123,45$/)).toBeInTheDocument();
    const rows = (name: string) =>
      [...screen.getByRole('list', { name }).children].map((row) => row.textContent);
    expect(rows('Quién pone el dinero')[0]).toContain('Ana');
    expect(rows('Quién se apunta a todo')[0]).toContain('Bo');
  });
});
