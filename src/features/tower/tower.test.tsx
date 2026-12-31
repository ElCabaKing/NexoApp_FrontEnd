import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, member, signedIn } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';
import { writeDiary } from './diary';
import { winningRun } from './engine/bot';
import { EVENTS, keysOf, RULES } from './engine/content';
import { replay, scoreOf, type Setup } from './engine/run';
import { EVENT_TEXTS } from './labels';
import type { TowerState } from './useTower';

const setup: Setup = {
  week: 0,
  seed: 3,
  team: (['ECL', 'BRYESTER', 'GOYO'] as const).map((character) => ({
    character,
    variant: 'NORMAL',
  })),
  boons: [],
};
const state = (over: Partial<TowerState> = {}): TowerState => ({
  rules: RULES,
  week: 0,
  endsAt: '2027-01-04T05:00:00.000Z',
  roster: [...setup.team, { character: 'XX', variant: 'GOLD' }],
  run: null,
  beaten: [],
  boons: [],
  offer: null,
  ranking: [],
  ...over,
});
const open = (body: TowerState, more = {}) => {
  const api = fakeApi({ ...signedIn(member), 'GET /tower': { body }, ...more });
  return { api, ...renderApp(api.client, '/tycoon/tower') };
};

describe('La Torre Oscura', () => {
  beforeEach(() => localStorage.clear());

  it('starts a run with the chosen company, and fights', async () => {
    const { api, user } = open(state(), { 'POST /tower/runs': { body: { id: 'r1', setup } } });
    expect(await screen.findByRole('heading', { name: 'El Balrog', level: 2 })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Empezar la subida' }));
    const dialog = within(screen.getByRole('dialog'));
    for (const name of [/^ECL/, /^BRYESTER/, /^GOYO/]) {
      await user.click(dialog.getByRole('button', { name }));
    }
    await user.click(dialog.getByRole('button', { name: 'Entrar en la torre' }));
    expect(await screen.findByRole('heading', { name: 'Piso 1 de 10' })).toBeInTheDocument();
    expect(api.calls).toContainEqual({
      key: 'POST /tower/runs',
      body: { team: ['ECL', 'BRYESTER', 'GOYO'] },
    });
    await user.click(screen.getAllByRole('button', { name: /^Combate/ })[0]);
    expect(screen.getByRole('button', { name: /^Carga de los Rohirrim/ })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /^Atacar: \d+/ }));
    expect(screen.getByText(/^(Trasgo|Huargo|Orco de Moria) pierde \d+\./)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Poner al frente a GOYO' }));
    expect(screen.getByRole('button', { name: /^Siesta de Beorn/ })).toBeInTheDocument();
  });

  it('continues where it was left', async () => {
    writeDiary('r1', ['path:0', 'guard']);
    const { user } = open(state({ run: { id: 'r1', setup } }));
    await user.click(await screen.findByRole('button', { name: 'Seguir la subida' }));
    expect(screen.getByRole('region', { name: 'Combate' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(screen.getByRole('button', { name: 'Empezar otra' })).toBeInTheDocument();
  });

  it('starts from below if what was kept does not fit', async () => {
    writeDiary('r1', ['take:3']);
    const { user } = open(state({ run: { id: 'r1', setup } }));
    await user.click(await screen.findByRole('button', { name: 'Seguir la subida' }));
    expect(screen.getByRole('heading', { name: 'Elige tu camino' })).toBeInTheDocument();
  });

  it('sends every decision when the boss falls, and then offers an upgrade', async () => {
    const { setup: strong, decisions } = winningRun(0);
    const score = scoreOf(replay(strong, decisions));
    writeDiary('r1', decisions.slice(0, -1));
    const offer = { week: 0, boss: 0, boons: ['EAGLES', 'BILBO_LUCK', 'NARSIL_EDGE'] as const };
    const after = state({ beaten: [0], offer: { ...offer, boons: [...offer.boons] } });
    let failed = false;
    const { api, user } = open(state({ run: { id: 'r1', setup: strong } }), {
      'POST /tower/runs/r1/finish': () => {
        if (failed) return { body: { result: { won: true, floor: 10, score }, state: after } };
        failed = true;
        return { status: 500, body: {} };
      },
      'POST /tower/boons': { body: state({ beaten: [0], boons: ['EAGLES'] }) },
    });
    await user.click(await screen.findByRole('button', { name: 'Seguir la subida' }));
    const last = decisions.at(-1)!;
    const name = last.startsWith('attack') ? /^Atacar/ : last === 'guard' ? 'Cubrirse' : /de valor/;
    const [, target] = last.split(':');
    const aim = screen.queryAllByRole('button', { name: /^Apuntar/ });
    if (aim.length > 1) await user.click(aim[Number(target)]);
    await user.click(screen.getByRole('button', { name }));
    expect(await screen.findByRole('heading', { name: '¡Venciste al jefe!' })).toBeInTheDocument();
    // The first attempt failed: nothing is lost.
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.click(await screen.findByRole('button', { name: 'Elegir mi mejora' }));
    const sent = api.calls.filter(({ key }) => key === 'POST /tower/runs/r1/finish');
    expect(sent).toHaveLength(2);
    expect(sent[1].body).toEqual({ rules: RULES, decisions });
    await user.click(screen.getByRole('button', { name: /^¡Llegan las águilas!/ }));
    await waitFor(() =>
      expect(api.calls).toContainEqual({
        key: 'POST /tower/boons',
        body: { week: 0, boon: 'EAGLES' },
      }),
    );
    expect(await screen.findByRole('heading', { name: 'Tus mejoras del mes' })).toBeInTheDocument();
  });

  it('asks before giving up, and keeps the points', async () => {
    const { api, user } = open(state({ run: { id: 'r1', setup } }), {
      'POST /tower/runs/r1/finish': {
        body: { result: { won: false, floor: 0, score: 0 }, state: state() },
      },
    });
    await user.click(await screen.findByRole('button', { name: 'Seguir la subida' }));
    await user.click(screen.getByRole('button', { name: 'Rendirse' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Rendirse' }));
    expect(await screen.findByRole('button', { name: 'Empezar la subida' })).toBeInTheDocument();
    expect(api.calls.at(-1)!.key).toMatch(/finish|notifications/);
  });

  it('does not play with outdated rules', async () => {
    open(state({ rules: RULES + 1 }));
    expect(await screen.findByText(/La torre tiene reglas nuevas/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Empezar la subida' })).not.toBeInTheDocument();
  });

  it('has a text for every choice of every event', () => {
    for (const event of keysOf(EVENTS)) {
      expect(EVENT_TEXTS[event].choices).toHaveLength(EVENTS[event].length);
    }
  });

  const source = '../NexoApp_Backend/src/tower/engine';
  it.skipIf(!existsSync(source))('has exactly the rules of the backend', () => {
    for (const file of readdirSync(source).filter((name) => !name.endsWith('.spec.ts'))) {
      const read = (path: string) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
      expect(read(`src/features/tower/engine/${file}`), file).toBe(read(`${source}/${file}`));
    }
  });
});
