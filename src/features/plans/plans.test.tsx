import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { admin, fakeApi, member, signedIn } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';
import type { Plans } from './usePlans';

const ana = { id: 'u3', displayName: 'Ana' };
const me = { id: member.id, displayName: member.displayName };
const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
const plans = (over: Partial<Plans> = {}): Plans => ({
  events: [
    {
      id: 'e1',
      title: 'Parrillada',
      place: 'Terraza',
      startsAt: tomorrow,
      createdById: ana.id,
      going: [ana],
    },
  ],
  polls: [
    {
      id: 'p1',
      question: '¿Qué playa?',
      closed: false,
      createdById: me.id,
      myVote: null,
      options: [
        { id: 'o1', text: 'Ayampe', votes: 1 },
        { id: 'o2', text: 'Olón', votes: 0 },
      ],
    },
  ],
  ...over,
});
const open = (extra = {}, body = plans()) => {
  const api = fakeApi({ ...signedIn(member), 'GET /plans': { body }, ...extra });
  return { api, ...renderApp(api.client, '/plans') };
};
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const sent = (api: ReturnType<typeof fakeApi>, key: string) =>
  api.calls.filter((call) => call.key === key).map(({ body }) => body);

describe('plans', () => {
  it('answers an event', async () => {
    const body = plans();
    body.events[0].going = [ana, me];
    const { api, user } = open({ 'PUT /events/e1/attendance': { body } });
    const go = await button('Voy a Parrillada');
    expect(go).toHaveAttribute('aria-pressed', 'false');
    await user.click(go);
    expect(await button('Voy a Parrillada')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Van Ana y Bo')).toBeInTheDocument();
    expect(sent(api, 'PUT /events/e1/attendance')).toEqual([{ going: true }]);
    expect(screen.queryByRole('button', { name: 'Cancelar Parrillada' })).not.toBeInTheDocument();
  });

  it('creates an event, and repeats a failed request with the same id', async () => {
    const { api, user } = open(
      { 'POST /events': { status: 500, body: {} } },
      plans({ events: [] }),
    );
    expect(await screen.findByText(/No hay planes todavía/)).toBeInTheDocument();
    await user.click(await button('Crear plan'));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Nombre'), 'Cine');
    fireEvent.change(within(dialog).getByLabelText('Fecha y hora'), {
      target: { value: '2090-05-01T19:30' },
    });
    await user.type(within(dialog).getByLabelText('Lugar'), 'Centro');
    const submit = within(dialog).getByRole('button', { name: 'Crear plan' });
    await user.click(submit);
    expect(await within(dialog).findByRole('alert')).toBeInTheDocument();
    api.routes['POST /events'] = { status: 201, body: plans() };
    await user.click(submit);
    expect(await screen.findByText('Plan creado.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const [first, second] = sent(api, 'POST /events') as { id: string; startsAt: string }[];
    expect(second).toEqual(first);
    expect(first).toMatchObject({ title: 'Cine', place: 'Centro' });
    expect(first.startsAt).toBe(new Date('2090-05-01T19:30').toISOString());
  });

  it('asks before cancelling an own event', async () => {
    const body = plans();
    body.events[0].createdById = me.id;
    const { api, user } = open({ 'DELETE /events/e1': { body: plans({ events: [] }) } }, body);
    await user.click(await button('Cancelar Parrillada'));
    expect(sent(api, 'DELETE /events/e1')).toHaveLength(0);
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar plan' }),
    );
    expect(await screen.findByText('Plan cancelado.')).toBeInTheDocument();
  });

  it('votes, and explains when the poll closed meanwhile', async () => {
    const { api, user } = open({
      'PUT /polls/p1/vote': { status: 409, body: { code: 'POLL_CLOSED' } },
    });
    await user.click(await button(/^Olón/));
    expect(await screen.findByRole('alert')).toHaveTextContent('La votación ya se cerró.');
    expect(sent(api, 'GET /plans')).toHaveLength(2);
    const voted = plans();
    voted.polls[0].myVote = 'o2';
    voted.polls[0].options[1].votes = 1;
    api.routes['PUT /polls/p1/vote'] = { body: voted };
    await user.click(await button(/^Olón/));
    expect(await screen.findByText(/^2 votos/)).toBeInTheDocument();
    expect(await button(/^Olón/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('creates a poll without its empty options', async () => {
    const { api, user } = open({ 'POST /polls': { status: 201, body: plans() } });
    await user.click(await button('Crear votación'));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText('Pregunta'), '¿Pizza?');
    await user.type(dialog.getByLabelText('Opción 1'), 'Sí');
    await user.type(dialog.getByLabelText('Opción 2'), 'sí ');
    await user.click(dialog.getByRole('button', { name: 'Crear votación' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('Hay opciones repetidas.');
    await user.clear(dialog.getByLabelText('Opción 2'));
    await user.type(dialog.getByLabelText('Opción 2'), 'No');
    await user.click(dialog.getByRole('button', { name: 'Crear votación' }));
    expect(await screen.findByText('Votación creada.')).toBeInTheDocument();
    expect(sent(api, 'POST /polls')).toEqual([
      { id: expect.any(String) as string, question: '¿Pizza?', options: ['Sí', 'No'] },
    ]);
  });

  it('is not for the admin account', async () => {
    const api = fakeApi({ ...signedIn(admin), 'GET /members': { body: [] } });
    const { router } = renderApp(api.client, '/plans');
    await screen.findByText('Todavía no se ha unido nadie.');
    expect(router.state.location.pathname).toBe('/');
    expect(screen.queryByRole('link', { name: 'Planes' })).not.toBeInTheDocument();
  });
});
