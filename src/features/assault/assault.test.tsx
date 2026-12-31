import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fakeApi, member, signedIn } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';
import type { AssaultState, Battle } from './types';

const fighter = (character: 'ECL' | 'XX' | 'GHOST' | 'GOYO') => ({
  character,
  variant: 'NORMAL' as const,
  hp: 100,
  attack: 24,
  speed: 5,
});
const me = { id: member.id, displayName: 'Bo' };
const ana = { id: 'u3', displayName: 'Ana' };
const state = (over: Partial<AssaultState> = {}): AssaultState => ({
  attacksLeft: 3,
  attacksPerDay: 3,
  renewsAt: '2026-12-31T05:00:00.000Z',
  roster: [fighter('ECL'), fighter('XX'), fighter('GHOST'), fighter('GOYO')],
  defense: ['ECL', 'XX', 'GHOST'],
  rivals: [{ ...ana, beaten: false, defenders: [fighter('ECL'), fighter('XX'), fighter('GOYO')] }],
  ranking: [],
  champions: [],
  battles: [],
  ...over,
});
const summary = {
  id: 'b1',
  attacker: me,
  defender: ana,
  won: true,
  createdAt: '2026-12-30T12:00:00.000Z',
};
const battle: Battle = {
  id: 'b1',
  attackerId: me.id,
  defenderId: ana.id,
  won: true,
  createdAt: summary.createdAt,
  attackers: [fighter('GOYO'), fighter('ECL'), fighter('XX')],
  defenders: [fighter('XX'), fighter('ECL'), fighter('GOYO')],
  turns: [
    {
      by: 'attacker',
      kind: 'HIT',
      damage: 100,
      heal: 0,
      attacker: { index: 0, hp: 100 },
      defender: { index: 0, hp: 0 },
    },
    {
      by: 'defender',
      kind: 'REVENGE',
      damage: 20,
      heal: 0,
      attacker: { index: 0, hp: 80 },
      defender: { index: 0, hp: 0 },
    },
  ],
};
const open = (body: AssaultState, more = {}) => {
  const api = fakeApi({ ...signedIn(member), 'GET /assault': { body }, ...more });
  return { api, ...renderApp(api.client, '/tycoon/assault') };
};

describe('Asalto a la guarida', () => {
  it('sends who has too few characters to open boxes', async () => {
    open(state({ roster: [fighter('ECL')], defense: null, rivals: [] }));
    expect(await screen.findByText(/Necesitas 3 personajes distintos/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir cajas' })).toHaveAttribute('href', '/tycoon');
    expect(screen.queryByRole('button', { name: 'Elegir defensa' })).not.toBeInTheDocument();
  });

  it('asks for a defence before attacking, and saves it in the chosen order', async () => {
    const { api, user } = open(state({ defense: null }), {
      'PUT /assault/defense': { body: state({ defense: ['GHOST', 'ECL', 'GOYO'] }) },
    });
    expect(await screen.findByRole('button', { name: 'Atacar a Ana' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Elegir defensa' }));
    const dialog = within(screen.getByRole('dialog'));
    const pick = (name: RegExp) => user.click(dialog.getByRole('button', { name }));
    await pick(/^GHOST/);
    await pick(/^XX/);
    await pick(/^ECL/);
    expect(dialog.getByRole('button', { name: /^GOYO/ })).toBeDisabled();
    await pick(/^XX/);
    expect(dialog.getByRole('button', { name: 'Guardar defensa' })).toBeDisabled();
    await pick(/^GOYO/);
    await user.click(dialog.getByRole('button', { name: 'Guardar defensa' }));
    expect(await screen.findByText('Defensa guardada.')).toBeInTheDocument();
    expect(api.calls).toContainEqual({
      key: 'PUT /assault/defense',
      body: { team: ['GHOST', 'ECL', 'GOYO'] },
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('attacks, and shows the fight and who won', async () => {
    const after = state({
      attacksLeft: 2,
      rivals: [{ ...state().rivals[0], beaten: true }],
      ranking: [{ ...me, points: 3, wins: 1, holds: 0 }],
      battles: [summary],
    });
    const { api, user } = open(state(), {
      'POST /assault/battles': { body: { battle, state: after } },
    });
    await user.click(await screen.findByRole('button', { name: 'Atacar a Ana' }));
    const dialog = within(screen.getByRole('dialog'));
    for (const name of [/^GOYO/, /^ECL/, /^XX/]) {
      await user.click(dialog.getByRole('button', { name }));
    }
    await user.click(dialog.getByRole('button', { name: 'Atacar' }));
    const fight = within(await screen.findByRole('dialog', { name: 'Bo contra Ana' }));
    await user.click(fight.getByRole('button', { name: 'Ver el resultado' }));
    expect(await fight.findByText('¡Ganaste el asalto!')).toBeInTheDocument();
    expect(fight.getByText(/XX de Ana cae, pero le quita 20 a GOYO de Bo/)).toBeInTheDocument();
    await user.click(fight.getByRole('button', { name: 'Cerrar' }));
    expect(screen.getByText('Vencido hoy')).toBeInTheDocument();
    expect(screen.getByText(/Te quedan 2 de 3 ataques/)).toBeInTheDocument();
    const [call] = api.calls.filter(({ key }) => key === 'POST /assault/battles');
    expect(call.body).toEqual({
      id: expect.any(String) as string,
      rivalId: ana.id,
      team: ['GOYO', 'ECL', 'XX'],
    });
  });

  it('keeps the same id when an attack is sent again after a failure', async () => {
    const { api, user } = open(state(), { 'POST /assault/battles': { status: 500, body: {} } });
    await user.click(await screen.findByRole('button', { name: 'Atacar a Ana' }));
    const dialog = within(screen.getByRole('dialog'));
    for (const name of [/^GOYO/, /^ECL/, /^XX/]) {
      await user.click(dialog.getByRole('button', { name }));
    }
    await user.click(dialog.getByRole('button', { name: 'Atacar' }));
    expect(await dialog.findByRole('alert')).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Atacar' }));
    await waitFor(() => {
      const ids = api.calls
        .filter(({ key }) => key === 'POST /assault/battles')
        .map(({ body }) => (body as { id: string }).id);
      expect(ids).toHaveLength(2);
      expect(ids[0]).toBe(ids[1]);
    });
  });

  it('shows the champion, the ranking and earlier fights again', async () => {
    const { user } = open(
      state({
        attacksLeft: 0,
        ranking: [{ ...ana, points: 4, wins: 1, holds: 1 }],
        champions: [ana],
        battles: [{ ...summary, attacker: ana, defender: me }],
      }),
      {
        'GET /assault/battles/b1': {
          body: { ...battle, attackerId: ana.id, defenderId: me.id },
        },
      },
    );
    const ranking = within(await screen.findByRole('list', { name: 'Ranking de la semana' }));
    expect(ranking.getByText('Campeón')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Atacar a Ana' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Ver el combate de Ana contra Bo' }));
    const fight = within(await screen.findByRole('dialog', { name: 'Ana contra Bo' }));
    await user.click(fight.getByRole('button', { name: 'Ver el resultado' }));
    expect(await fight.findByText('Vencieron a tu defensa.')).toBeInTheDocument();
  });
});
