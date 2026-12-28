import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { admin, fakeApi, member, signedIn } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';
import { tycoonState, unit } from './testState';
import type { TycoonState } from './types';

const people = { 'GET /members': { body: [] } };

function open(state: TycoonState, extra = {}) {
  const api = fakeApi({ ...signedIn(member), ...people, 'GET /tycoon': { body: state }, ...extra });
  return { api, ...renderApp(api.client, '/tycoon') };
}
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const posts = (api: ReturnType<typeof fakeApi>) =>
  api.calls.filter(({ key }) => key.startsWith('POST /tycoon'));

describe('Nexo Tycoon', () => {
  it('is reached from the menu by members, and not offered to the admin', async () => {
    const api = fakeApi({ ...signedIn(member), ...people, 'GET /tycoon': { body: tycoonState() } });
    const { user } = renderApp(api.client);
    await user.click(await screen.findByRole('link', { name: 'Nexo Tycoon' }));
    expect(await screen.findByRole('heading', { name: 'Nexo Tycoon' })).toBeInTheDocument();
  });

  it('sends the admin back home', async () => {
    const { router } = renderApp(fakeApi({ ...signedIn(admin), ...people }).client, '/tycoon');
    await screen.findByText('Todavía no se ha unido nadie.');
    expect(router.state.location.pathname).toBe('/');
    expect(screen.queryByRole('link', { name: 'Nexo Tycoon' })).not.toBeInTheDocument();
  });

  it('opens the free box and shows the new character', async () => {
    const won = unit({ id: 'g', character: 'GOYO', variant: 'LUCKY', income: 4800 });
    const { api, user } = open(tycoonState({ guaranteed: true }), {
      'POST /tycoon/boxes': {
        body: {
          reward: { ...won, kind: 'character', key: 'GOYO', isNew: true, unitId: 'g' },
          state: tycoonState({
            revision: 2,
            units: [won],
            incomePerSecond: 4800,
            freeBoxAt: new Date(Date.now() + 12 * 3_600_000).toISOString(),
          }),
        },
      },
    });
    expect(await screen.findByText('Personaje seguro')).toBeInTheDocument();
    await user.click(await button('Abrir gratis'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading')).toHaveTextContent('GOYO Afortunado');
    expect(dialog).toHaveTextContent('Nuevo en tu colección');
    expect(posts(api)).toEqual([
      { key: 'POST /tycoon/boxes', body: { revision: 1, payment: 'free' } },
    ]);
    await user.click(within(dialog).getByRole('button', { name: 'Seguir' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('1 de 10 casillas')).toBeInTheDocument();
    expect(await button('Abrir por 100.000')).toBeDisabled();
  });

  it('sends a fast double tap only once', async () => {
    const { api, user } = open(tycoonState(), {
      'POST /tycoon/collect': () => new Promise(() => {}),
    });
    await user.dblClick(await button(/^Cobrar/));
    expect(posts(api)).toHaveLength(1);
  });

  it('explains why no box can be opened without a free slot', async () => {
    const units = [unit()];
    open(tycoonState({ units, slots: { used: 1, total: 1 }, coins: 1_000_000 }));
    expect(await button('Abrir gratis')).toBeDisabled();
    expect(screen.getByText(/No tienes casillas libres/)).toBeInTheDocument();
  });

  it('asks before selling anything but a normal common one', async () => {
    const gold = unit({ id: 'b', variant: 'GOLD', income: 4, saleValue: 7200 });
    const { api, user } = open(tycoonState({ units: [gold] }), {
      'POST /tycoon/units/b/sell': {
        body: { earned: 7200, state: tycoonState({ revision: 2, coins: 7200 }) },
      },
    });
    await user.click(await button(/^ECL Dorado/));
    await user.click(await button('Vender por 7.200'));
    expect(posts(api)).toHaveLength(0);
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Vender' }));
    expect(await screen.findByText('Vendiste a ECL Dorado por 7.200 monedas.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^ECL Dorado/ })).not.toBeInTheDocument();
  });

  it('loads the game again when it changed on another device', async () => {
    const { api, user } = open(tycoonState({ coins: 500_000 }), {
      'POST /tycoon/upgrades/slots': { status: 409, body: { code: 'STATE_CHANGED' } },
    });
    const upgrade = await button('Mejorar Casillas por 400.000');
    api.routes['GET /tycoon'] = { body: tycoonState({ revision: 7, coins: 1234 }) };
    await user.click(upgrade);
    expect(await screen.findByRole('alert')).toHaveTextContent('Tu partida cambió');
    expect(await screen.findByText('1.234')).toBeInTheDocument();
    expect(await button('Mejorar Casillas por 400.000')).toBeDisabled();
  });

  it('shows upgrades, backpack, collection and odds', async () => {
    const { user, api } = open(
      tycoonState({ bag: { DOUBLE: 1, HOURS: 0 }, discovered: ['ECL:NORMAL'] }),
      {
        'POST /tycoon/items/DOUBLE/use': {
          body: {
            state: tycoonState({
              revision: 2,
              doubleUntil: new Date(Date.now() + 900_000).toISOString(),
            }),
          },
        },
      },
    );
    expect(await screen.findByText('Colección: 1 de 48')).toBeInTheDocument();
    expect(screen.getByText('Al máximo')).toBeInTheDocument();
    expect(screen.getByText('1 en 200.000')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'ECL Normal: descubierto' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Usar 2 horas al instante' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Usar Doble ingreso' }));
    expect(await screen.findByText(/x2, quedan/)).toBeInTheDocument();
    expect(posts(api)[0].body).toEqual({ revision: 1 });
  });
});
