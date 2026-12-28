import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fakeApi, member, signedIn } from '../../test/fakeApi';
import { renderApp } from '../../test/renderApp';
import type { Ledger } from './useLedger';

const ana = { id: 'u3', displayName: 'Ana' };
const cy = { id: 'u4', displayName: 'Cy' };
const me = { id: member.id, displayName: member.displayName };
const ledger = (over: Partial<Ledger> = {}): Ledger => ({
  balance: -500,
  debts: [
    { from: me, to: ana, cents: 500 },
    { from: cy, to: ana, cents: 300 },
  ],
  expenses: [
    {
      id: 'x1',
      title: 'Pizza',
      cents: 1000,
      paidBy: ana,
      people: 2,
      createdById: me.id,
      createdAt: '2026-12-28T12:00:00Z',
    },
  ],
  settlements: [],
  ...over,
});
const open = (extra = {}) => {
  const api = fakeApi({
    ...signedIn(member),
    'GET /members': { body: [me, ana, cy] },
    'GET /expenses': { body: ledger() },
    ...extra,
  });
  return { api, ...renderApp(api.client, '/expenses') };
};
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const sent = (api: ReturnType<typeof fakeApi>, key: string) =>
  api.calls.filter((call) => call.key === key).map(({ body }) => body);

describe('expenses', () => {
  it('says what one owes and settles only own debts, after asking', async () => {
    const settled = ledger({ balance: 0, debts: [] });
    const { api, user } = open({ 'POST /settlements': { status: 201, body: settled } });
    expect(await screen.findByRole('heading', { name: /^Debes \$\s?5,00$/ })).toBeInTheDocument();
    expect(screen.getByText('Cy').closest('li')).toHaveTextContent('Cy paga a Ana');
    expect(screen.getAllByRole('button', { name: /^Saldar/ })).toHaveLength(1);
    await user.click(await button('Saldar con Ana'));
    expect(sent(api, 'POST /settlements')).toHaveLength(0);
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Ya está pagado' }),
    );
    expect(await screen.findByRole('heading', { name: 'Estás a mano' })).toBeInTheDocument();
    expect(sent(api, 'POST /settlements')).toEqual([
      { id: expect.any(String) as string, fromId: me.id, toId: ana.id, cents: 500 },
    ]);
  });

  it('loads the debts again when they changed meanwhile', async () => {
    const { api, user } = open({
      'POST /settlements': { status: 409, body: { code: 'DEBT_CHANGED' } },
    });
    await user.click(await button('Saldar con Ana'));
    api.routes['GET /expenses'] = { body: ledger({ balance: 0, debts: [] }) };
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Ya está pagado' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Las cuentas cambiaron');
    expect(await screen.findByText('Todos están a mano.')).toBeInTheDocument();
  });

  it('adds an expense shared by the chosen people', async () => {
    const { api, user } = open({ 'POST /expenses': { status: 201, body: ledger() } });
    await user.click(await button('Agregar gasto'));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText('¿En qué se gastó?'), 'Hielo');
    await user.type(dialog.getByLabelText('Monto en dólares'), '3,5x');
    const submit = dialog.getByRole('button', { name: 'Agregar gasto' });
    await user.click(submit);
    expect(await dialog.findByRole('alert')).toHaveTextContent('Escribe un monto válido');
    await user.clear(dialog.getByLabelText('Monto en dólares'));
    await user.type(dialog.getByLabelText('Monto en dólares'), '3,5');
    await user.selectOptions(dialog.getByLabelText('¿Quién pagó?'), 'Cy');
    for (const name of ['Bo', 'Ana', 'Cy']) await user.click(dialog.getByLabelText(name));
    await user.click(submit);
    expect(await dialog.findByRole('alert')).toHaveTextContent('Elige al menos a una persona');
    await user.click(dialog.getByLabelText('Ana'));
    await user.click(submit);
    expect(await screen.findByText('Gasto agregado.')).toBeInTheDocument();
    expect(sent(api, 'POST /expenses')).toEqual([
      {
        id: expect.any(String) as string,
        title: 'Hielo',
        cents: 350,
        paidById: cy.id,
        sharedWith: [ana.id],
      },
    ]);
  });

  it('deletes an own expense after asking', async () => {
    const empty = ledger({ balance: 0, debts: [], expenses: [] });
    const { user } = open({ 'DELETE /expenses/x1': { body: empty } });
    await user.click(await button('Eliminar Pizza'));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByText('Gasto eliminado.')).toBeInTheDocument();
    expect(screen.getByText('Todavía no hay gastos.')).toBeInTheDocument();
  });
});
