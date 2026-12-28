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

  it('offers the admin to invite people when nobody has joined', async () => {
    renderApp(fakeApi({ ...signedIn(admin), 'GET /members': { body: [] } }).client);
    expect(await screen.findByText('Todavía no se ha unido nadie.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Invitar a alguien' })).toHaveAttribute(
      'href',
      '/admin/invitations',
    );
  });
});
