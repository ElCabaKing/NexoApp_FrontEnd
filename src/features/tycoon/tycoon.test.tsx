import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { admin, fakeApi, member, signedIn } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';
import { tycoonState, unit } from './testState';
import type { TycoonState } from './types';

const people = { 'GET /members': { body: [] }, 'GET /tycoon/leaderboard': { body: [] } };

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

  it('ranks the players and marks the current one', async () => {
    const best = { character: 'GOYO', variant: 'LUCKY' };
    const ranking = [
      { id: 'u9', displayName: 'Ana', incomePerSecond: 4800, discovered: 9, best },
      { id: member.id, displayName: 'Bo', incomePerSecond: 0, discovered: 0, best: null },
    ];
    open(tycoonState(), { 'GET /tycoon/leaderboard': { body: ranking } });
    const list = await screen.findByRole('list', { name: 'Ranking' });
    const [first, second] = within(list).getAllByRole('listitem');
    expect(first).toHaveTextContent(/Ana.*GOYO Afortunado.*9 de 48.*4\.800/);
    expect(second).toHaveTextContent('Tú');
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
          reward: {
            ...won,
            kind: 'character',
            key: 'GOYO',
            isNew: true,
            unitId: 'g',
            sold: null,
            unlocked: null,
          },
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

  describe('ten boxes at once', () => {
    const won = { kind: 'character', key: 'ECL', variant: 'NORMAL', income: 2 } as const;

    it('shows everything that came out, and what was not opened for lack of slots', async () => {
      const { api, user } = open(tycoonState({ coins: 1_000_000 }), {
        'POST /tycoon/boxes/batch': {
          body: {
            rewards: [
              { ...won, isNew: true, unitId: 'a', sold: null, unlocked: null },
              { ...won, isNew: false, unitId: null, sold: 1800, unlocked: null },
              { kind: 'item', key: 'DOUBLE' },
            ],
            state: tycoonState({ revision: 2 }),
          },
        },
      });
      await user.click(await button('Abrir 10 por 1.000.000'));
      const dialog = await screen.findByRole('dialog', { name: 'Abriste 3 cajas' });
      const [first, second, third] = within(dialog).getAllByRole('listitem');
      expect(first).toHaveTextContent(/ECL.*Nuevo/);
      expect(second).toHaveTextContent('Vendido por 1.800');
      expect(third).toHaveTextContent('Doble ingreso');
      expect(dialog).toHaveTextContent('Las otras 7 no se cobraron');
      expect(posts(api)).toEqual([
        { key: 'POST /tycoon/boxes/batch', body: { revision: 1, count: 10 } },
      ]);
      await user.click(within(dialog).getByRole('button', { name: 'Seguir' }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('can open a hundred, and groups what is the same', async () => {
      const sold = { ...won, isNew: false, unitId: null, sold: 1800, unlocked: null };
      const rewards = [
        ...Array<object>(60).fill({ kind: 'item', key: 'HOURS' }),
        ...Array<object>(39).fill(sold),
        { ...won, variant: 'GOLD', isNew: true, unitId: 'a', sold: null, unlocked: null },
      ];
      const { api, user } = open(tycoonState({ coins: 10_000_000 }), {
        'POST /tycoon/boxes/batch': { body: { rewards, state: tycoonState({ revision: 2 }) } },
      });
      await user.click(await button('Abrir 100 por 10.000.000'));
      const dialog = await screen.findByRole('dialog', { name: 'Abriste 100 cajas' });
      const [first, second, third, ...rest] = within(dialog).getAllByRole('listitem');
      expect(first).toHaveTextContent(/ECL Dorado.*Nuevo/);
      expect(second).toHaveTextContent(/ECL ×39.*Vendidos por 70\.200/);
      expect(third).toHaveTextContent('2 horas al instante ×60');
      expect(rest).toEqual([]);
      expect(posts(api)[0].body).toEqual({ revision: 1, count: 100 });
    });

    it('needs the coins for all of them', async () => {
      open(tycoonState({ coins: 999_999 }));
      expect(await button('Abrir 10 por 1.000.000')).toBeDisabled();
    });
  });

  describe('automatic sale', () => {
    const discovered = ['ECL:NORMAL', 'ECL:GOLD'];

    it('sells the repeated ones, and says so when it happens', async () => {
      const state = tycoonState({
        revision: 2,
        discovered,
        autoSell: { mode: 'REPEATED', versions: [] },
      });
      const { api, user } = open(tycoonState({ discovered }), {
        'POST /tycoon/auto-sell': { body: { state } },
        'POST /tycoon/boxes': {
          body: {
            reward: {
              kind: 'character',
              key: 'ECL',
              variant: 'NORMAL',
              income: 2,
              isNew: false,
              unitId: null,
              sold: 1800,
              unlocked: null,
            },
            state: { ...state, revision: 3 },
          },
        },
      });
      await user.click(await button('Venta automática: apagada'));
      const dialog = await screen.findByRole('dialog', { name: 'Venta automática' });
      expect(within(dialog).queryByRole('checkbox')).not.toBeInTheDocument();
      await user.click(within(dialog).getByRole('radio', { name: /^Vender repetidos/ }));
      await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
      expect(await button('Venta automática: repetidos')).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(posts(api)).toEqual([
        { key: 'POST /tycoon/auto-sell', body: { revision: 1, mode: 'REPEATED', versions: [] } },
      ]);
      await user.click(await button('Abrir gratis'));
      expect(await screen.findByRole('dialog')).toHaveTextContent('se vendió por 1.800 monedas');
    });

    it('offers every version, but only those obtained can be chosen', async () => {
      const autoSell = { mode: 'CHOSEN', versions: ['ECL:NORMAL'] } as const;
      const { api, user } = open(
        tycoonState({ discovered, autoSell: { ...autoSell, versions: [...autoSell.versions] } }),
        { 'POST /tycoon/auto-sell': { status: 503, body: {} } },
      );
      await user.click(await button('Venta automática: 1 elegido'));
      const dialog = within(await screen.findByRole('dialog'));
      expect(dialog.getAllByRole('checkbox')).toHaveLength(48);
      expect(dialog.getByRole('checkbox', { name: 'ECL Normal' })).toBeChecked();
      expect(dialog.getByRole('checkbox', { name: 'GOYO Normal, sin descubrir' })).toBeDisabled();
      await user.click(dialog.getByRole('checkbox', { name: 'ECL Dorado' }));
      await user.click(dialog.getByRole('button', { name: 'Guardar' }));
      // The choice is not lost if it could not be saved.
      expect(await dialog.findByRole('alert')).toBeInTheDocument();
      expect(dialog.getByRole('checkbox', { name: 'ECL Dorado' })).toBeChecked();
      expect(posts(api)).toEqual([
        {
          key: 'POST /tycoon/auto-sell',
          body: { revision: 1, mode: 'CHOSEN', versions: discovered },
        },
      ]);
    });
  });

  describe('badges', () => {
    const ECL = { key: 'ECL', level: 'MASTER' } as const;
    const GHOST = { key: 'GHOST', level: 'FRAME' } as const;
    const versions = ['NORMAL', 'GOLD', 'GEM', 'GALACTIC', 'INFINITE'];
    const discovered = [...versions, 'LUCKY']
      .map((variant) => `ECL:${variant}`)
      .concat(versions.map((variant) => `GHOST:${variant}`));
    const shown = (badge: object, hall: object[] = []) => ({
      'GET /tycoon/badges': { body: { badges: [{ userId: member.id, ...badge }], hall } },
    });
    const players = [
      { id: member.id, displayName: 'Bo', incomePerSecond: 5, discovered: 11, best: null },
    ];

    it('give a title in the ranking and mark the album', async () => {
      open(tycoonState({ discovered, badges: { shown: 'ECL', earned: [ECL, GHOST] } }), {
        ...shown(ECL),
        'GET /tycoon/leaderboard': { body: players },
      });
      const list = await screen.findByRole('list', { name: 'Ranking' });
      expect(await within(list).findByText('Maestro de ECL')).toBeInTheDocument();
      expect(screen.getByText('Maestro, 6 de 6')).toBeInTheDocument();
      expect(screen.getByText('Marco, 5 de 6')).toBeInTheDocument();
      expect(screen.getByText(/Nadie ha completado/)).toBeInTheDocument();
    });

    it('can be changed for another one or for none', async () => {
      const { api, user } = open(
        tycoonState({ discovered, badges: { shown: 'ECL', earned: [ECL, GHOST] } }),
        {
          ...shown(ECL),
          'POST /tycoon/badge': {
            body: {
              state: tycoonState({
                revision: 2,
                discovered,
                badges: { shown: 'GHOST', earned: [ECL, GHOST] },
              }),
            },
          },
        },
      );
      await user.click(await button('Elegir marco'));
      const dialog = within(await screen.findByRole('dialog', { name: 'Tu marco' }));
      expect(dialog.getAllByRole('radio')).toHaveLength(3);
      expect(dialog.getByRole('radio', { name: 'Maestro de ECL' })).toBeChecked();
      await user.click(dialog.getByRole('radio', { name: 'Marco de GHOST' }));
      await user.click(dialog.getByRole('button', { name: 'Guardar' }));
      expect(await screen.findByText('Marco cambiado.')).toBeInTheDocument();
      expect(posts(api)).toEqual([
        { key: 'POST /tycoon/badge', body: { revision: 1, badge: 'GHOST' } },
      ]);
      const asked = api.calls.filter(({ key }) => key === 'GET /tycoon/badges');
      expect(asked).toHaveLength(2);
    });

    it('are announced as they are earned, and offered only then', async () => {
      const { user } = open(tycoonState(), {
        'POST /tycoon/boxes': {
          body: {
            reward: {
              kind: 'character',
              key: 'ECL',
              variant: 'LUCKY',
              income: 80,
              isNew: true,
              unitId: 'a',
              sold: null,
              unlocked: 'MASTER',
            },
            state: tycoonState({ revision: 2 }),
          },
        },
      });
      await user.click(await button('Abrir gratis'));
      expect(await screen.findByRole('dialog')).toHaveTextContent('Ya eres Maestro de ECL');
      expect(screen.queryByRole('button', { name: 'Elegir marco' })).not.toBeInTheDocument();
    });

    it('keep the legends in the hall of fame', async () => {
      const hall = [{ id: 'u9', displayName: 'Ana', completedAt: '2027-03-04T12:00:00.000Z' }];
      open(tycoonState(), shown({ key: 'LEGEND', level: 'LEGEND' }, hall));
      const list = await screen.findByRole('list', { name: 'Salón de la Fama' });
      expect(list).toHaveTextContent(/Ana.*4 de marzo de 2027/);
    });
  });

  describe('tapping', () => {
    const waiting = (over: Partial<TycoonState> = {}) =>
      tycoonState({
        tap: { coins: 240, skipMs: 60_000, perSecond: 5 },
        freeBoxAt: new Date(Date.now() + 150_000).toISOString(),
        ...over,
      });
    const counted = (over: Partial<TycoonState>) => ({
      body: { taps: 3, earned: 720, state: waiting({ revision: 2, coins: 720, ...over }) },
    });

    it('shows the result at once and sends the taps together before the next action', async () => {
      const { api, user } = open(waiting(), {
        'POST /tycoon/taps': counted({ freeBoxAt: new Date().toISOString() }),
        'POST /tycoon/collect': {
          body: { collected: 0, state: waiting({ revision: 3, coins: 720 }) },
        },
      });
      const tap = await button(/^Acelerar/);
      expect(tap).toHaveTextContent('−1 min');
      expect(tap).toHaveTextContent('+240 monedas');
      await user.tripleClick(tap);
      expect(posts(api)).toHaveLength(0);
      expect(screen.getByText('720')).toBeInTheDocument();
      expect(await button('Abrir gratis')).toBeEnabled();
      await user.click(await button(/^Cobrar/));
      await screen.findByText('Cobraste 0 monedas.');
      expect(posts(api)).toEqual([
        { key: 'POST /tycoon/taps', body: { revision: 1, taps: 3 } },
        { key: 'POST /tycoon/collect', body: { revision: 2 } },
      ]);
    });

    it('sends the taps by itself after a moment', async () => {
      const { api, user } = open(waiting(), { 'POST /tycoon/taps': counted({}) });
      await user.tripleClick(await button(/^Acelerar/));
      await waitFor(() => expect(posts(api)).toHaveLength(1), { timeout: 3000 });
      expect(await screen.findByText('720')).toBeInTheDocument();
    });

    it('takes back what the server did not count', async () => {
      const { user } = open(waiting({ coins: 5 }), {
        'POST /tycoon/taps': { status: 409, body: { code: 'STATE_CHANGED' } },
      });
      await user.click(await button(/^Acelerar/));
      expect(screen.getByText('245')).toBeInTheDocument();
      expect(await screen.findByRole('alert', {}, { timeout: 3000 })).toHaveTextContent('cambió');
      expect(screen.getByText('5')).toBeInTheDocument();
    });

    it('is not offered while it would give nothing', async () => {
      open(tycoonState());
      await button('Abrir gratis');
      expect(screen.queryByRole('button', { name: /^Acelerar/ })).not.toBeInTheDocument();
    });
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

  it('uses as many items as chosen when there are several', async () => {
    const { api, user } = open(tycoonState({ bag: { DOUBLE: 1, HOURS: 7 }, incomePerSecond: 5 }), {
      'POST /tycoon/items/HOURS/use': {
        body: { earned: 252_000, state: tycoonState({ revision: 2 }) },
      },
    });
    await user.click(await button('Usar 2 horas al instante'));
    const dialog = within(await screen.findByRole('dialog', { name: 'Usar 2 horas al instante' }));
    const amount = dialog.getByRole('spinbutton', { name: '¿Cuántos? Tienes 7' });
    expect(amount).toHaveValue(1);
    expect(dialog.getByText('Recibirás 36.000 monedas.')).toBeInTheDocument();
    await user.clear(amount);
    expect(dialog.getByRole('button', { name: 'Usar' })).toBeDisabled();
    await user.type(amount, '8');
    expect(dialog.getByRole('button', { name: 'Usar' })).toBeDisabled();
    await user.click(dialog.getByRole('button', { name: 'Todos' }));
    expect(amount).toHaveValue(7);
    await user.click(dialog.getByRole('button', { name: 'Usar 7' }));
    expect(await screen.findByText('Recibiste 252.000 monedas.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(posts(api)).toEqual([
      { key: 'POST /tycoon/items/HOURS/use', body: { revision: 1, count: 7 } },
    ]);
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
    expect(screen.getByText('La caja pagada cuesta 100.000 monedas.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'ECL Normal: descubierto' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Usar 2 horas al instante' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Usar Doble ingreso' }));
    expect(await screen.findByText(/x2, quedan/)).toBeInTheDocument();
    expect(posts(api)[0].body).toEqual({ revision: 1, count: 1 });
  });
});
