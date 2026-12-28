import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { admin, fakeApi, member, signedIn } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';

const people = [
  { id: 'u2', displayName: 'Bo' },
  { id: 'u3', displayName: 'Cy' },
];

describe('home', () => {
  it('shows everyone in the app and marks the current person', async () => {
    renderApp(fakeApi({ ...signedIn(member), 'GET /members': { body: people } }).client);
    expect(await screen.findByRole('heading', { name: '2 integrantes' })).toBeInTheDocument();
    expect(screen.getByText('Bo', { selector: 'li b' }).closest('li')).toHaveTextContent('Tú');
    expect(screen.getByText('Cy').closest('li')).not.toHaveTextContent('Tú');
  });

  it('shows members the next plan and their accounts', async () => {
    const next = {
      id: 'e1',
      title: 'Cine',
      place: 'Centro',
      startsAt: new Date(Date.now() + 3_600_000).toISOString(),
      createdById: 'u3',
      going: [],
    };
    const api = fakeApi({
      ...signedIn(member),
      'GET /members': { body: people },
      'GET /plans': { body: { events: [next], polls: [] } },
      'GET /expenses': { body: { balance: 1250, debts: [], expenses: [], settlements: [] } },
    });
    renderApp(api.client);
    expect(await screen.findByRole('button', { name: 'Voy a Cine' })).toBeInTheDocument();
    expect(await screen.findByText(/^Te deben \$\s?12,50$/)).toBeInTheDocument();
  });

  it('offers the admin to invite people when nobody has joined', async () => {
    renderApp(fakeApi({ ...signedIn(admin), 'GET /members': { body: [] } }).client);
    expect(await screen.findByText('Todavía no se ha unido nadie.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Invitar a alguien' })).toHaveAttribute(
      'href',
      '/admin/invitations',
    );
  });
});
