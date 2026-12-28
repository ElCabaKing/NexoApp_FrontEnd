import type { Member } from '../../shared/api/types';
import { useView } from '../../shared/hooks/useView';
import { useApi } from '../auth/session';

/** All amounts are whole cents. */
export interface Debt {
  from: Member;
  to: Member;
  cents: number;
}
interface Entry {
  id: string;
  cents: number;
  createdById: string;
  createdAt: string;
}
export interface Expense extends Entry {
  title: string;
  paidBy: Member;
  /** How many share it. */
  people: number;
}
export type Settlement = Entry & Debt;

export interface Ledger {
  /** Positive: money to receive. */
  balance: number;
  debts: Debt[];
  expenses: Expense[];
  settlements: Settlement[];
}

export interface NewExpense {
  id: string;
  title: string;
  cents: number;
  paidById: string;
  sharedWith: string[];
}

export function useLedger() {
  const { change, ...view } = useView<Ledger>(useApi(), '/expenses', {
    404: 'Eso ya no existe. Actualizamos la lista.',
    409: 'Las cuentas cambiaron mientras tanto. Ya las actualizamos: revísalas.',
  });
  return {
    ...view,
    add: (expense: NewExpense) => change('POST', '/expenses', expense, 'Gasto agregado.'),
    removeExpense: ({ id }: Expense) =>
      change('DELETE', `/expenses/${id}`, undefined, 'Gasto eliminado.'),
    settle: (id: string, { from, to, cents }: Debt) =>
      change('POST', '/settlements', { id, fromId: from.id, toId: to.id, cents }, 'Deuda saldada.'),
    removeSettlement: ({ id }: Settlement) =>
      change('DELETE', `/settlements/${id}`, undefined, 'Pago anulado.'),
  };
}
