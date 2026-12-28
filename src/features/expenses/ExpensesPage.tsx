import { useState } from 'react';
import { date, money, plural } from '../../shared/format';
import { Avatar } from '../../shared/ui/Avatar';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { ResourceView } from '../../shared/ui/feedback';
import { Outcome } from '../../shared/ui/Outcome';
import { useUser } from '../auth/session';
import { balanceTitle } from './balance';
import { ExpenseForm } from './ExpenseForm';
import { type Debt, type Expense, type Ledger, type Settlement, useLedger } from './useLedger';

type Open =
  | { kind: 'add' }
  | { kind: 'settle'; id: string; debt: Debt }
  | { kind: 'expense'; expense: Expense }
  | { kind: 'settlement'; settlement: Settlement };

const day = (iso: string) => date(iso, { day: 'numeric', month: 'short' });

export function ExpensesPage() {
  const { id: currentId } = useUser();
  const ledger = useLedger();
  const { pending, notice, error } = ledger;
  const [open, setOpen] = useState<Open>();
  const close = () => setOpen(undefined);
  const show = (next: Open) => {
    ledger.clear();
    setOpen(next);
  };

  return (
    <div className="view">
      {!open && <Outcome pending={pending} notice={notice} error={error} />}
      <ResourceView resource={ledger.resource}>
        {(data) => (
          <>
            <div className="row between">
              <div>
                <h1>{balanceTitle(data.balance)}</h1>
                <p className="mute">Saldo neto entre todos los gastos del grupo.</p>
              </div>
              <button type="button" className="btn" onClick={() => show({ kind: 'add' })}>
                Agregar gasto
              </button>
            </div>
            <div className="two">
              <Debts
                debts={data.debts}
                currentId={currentId}
                pending={pending}
                onSettle={(debt) => show({ kind: 'settle', id: crypto.randomUUID(), debt })}
              />
              <History data={data} currentId={currentId} pending={pending} onOpen={show} />
            </div>
          </>
        )}
      </ResourceView>
      {open?.kind === 'add' && (
        <ExpenseForm
          currentId={currentId}
          pending={pending}
          error={error}
          onAdd={ledger.add}
          onClose={close}
        />
      )}
      {open?.kind === 'settle' && (
        <ConfirmDialog
          title="¿Saldar la deuda?"
          message={`${open.debt.from.displayName} le pagó ${money(open.debt.cents)} a ${open.debt.to.displayName}. La app solo lo anota: el dinero se entrega por fuera.`}
          confirmLabel="Ya está pagado"
          onCancel={close}
          onConfirm={() => {
            close();
            void ledger.settle(open.id, open.debt);
          }}
        />
      )}
      {open?.kind === 'expense' && (
        <ConfirmDialog
          title="¿Eliminar el gasto?"
          message={`Se borrará "${open.expense.title}" y las cuentas cambiarán para todos.`}
          confirmLabel="Eliminar"
          onCancel={close}
          onConfirm={() => {
            close();
            void ledger.removeExpense(open.expense);
          }}
        />
      )}
      {open?.kind === 'settlement' && (
        <ConfirmDialog
          title="¿Anular el pago?"
          message={`La deuda de ${money(open.settlement.cents)} volverá a aparecer.`}
          confirmLabel="Anular pago"
          onCancel={close}
          onConfirm={() => {
            close();
            void ledger.removeSettlement(open.settlement);
          }}
        />
      )}
    </div>
  );
}

interface DebtsProps {
  debts: Debt[];
  currentId: string;
  pending: boolean;
  onSettle: (debt: Debt) => void;
}

function Debts({ debts, currentId, pending, onSettle }: DebtsProps) {
  return (
    <section className="field">
      <h2>Cómo quedar a mano</h2>
      {debts.length === 0 && <p>Todos están a mano.</p>}
      <ul className="list">
        {debts.map((debt) => {
          const { from, to, cents } = debt;
          const other = from.id === currentId ? to : to.id === currentId ? from : undefined;
          return (
            <li key={from.id + to.id}>
              <Avatar id={from.id} name={from.displayName} />
              <div className="g">
                <b>{from.id === currentId ? 'Tú' : from.displayName}</b>{' '}
                {from.id === currentId ? 'pagas' : 'paga'} a{' '}
                <b>{to.id === currentId ? 'ti' : to.displayName}</b>
              </div>
              <span className="num amount">{money(cents)}</span>
              {other && (
                <button
                  type="button"
                  className="btn"
                  aria-label={`Saldar con ${other.displayName}`}
                  disabled={pending}
                  onClick={() => onSettle(debt)}
                >
                  Saldar
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

interface HistoryProps {
  data: Ledger;
  currentId: string;
  pending: boolean;
  onOpen: (open: Open) => void;
}

function History({ data: { expenses, settlements }, currentId, pending, onOpen }: HistoryProps) {
  return (
    <div className="history">
      <section>
        <h2>Últimos gastos</h2>
        {expenses.length === 0 && <p className="mute">Todavía no hay gastos.</p>}
        <ul className="list">
          {expenses.map((expense) => {
            const { id, title, cents, paidBy, people, createdById, createdAt } = expense;
            return (
              <li key={id}>
                <Avatar id={paidBy.id} name={paidBy.displayName} />
                <div className="g">
                  <b>{title}</b>
                  <br />
                  <span className="mute">
                    {paidBy.id === currentId ? 'Pagaste tú' : `Pagó ${paidBy.displayName}`}, entre{' '}
                    {plural(people, 'persona', 'personas')}, {day(createdAt)}
                  </span>
                </div>
                <span className="num amount">{money(cents)}</span>
                {createdById === currentId && (
                  <button
                    type="button"
                    className="btn ghost"
                    aria-label={`Eliminar ${title}`}
                    disabled={pending}
                    onClick={() => onOpen({ kind: 'expense', expense })}
                  >
                    Eliminar
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      {settlements.length > 0 && (
        <section>
          <h2>Pagos entre personas</h2>
          <ul className="list">
            {settlements.map((settlement) => {
              const { id, from, to, cents, createdById, createdAt } = settlement;
              return (
                <li key={id}>
                  <div className="g">
                    <b>{from.displayName}</b> le pagó a <b>{to.displayName}</b>
                    <br />
                    <span className="mute">{day(createdAt)}</span>
                  </div>
                  <span className="num amount">{money(cents)}</span>
                  {createdById === currentId && (
                    <button
                      type="button"
                      className="btn ghost"
                      aria-label={`Anular el pago de ${from.displayName} a ${to.displayName}`}
                      disabled={pending}
                      onClick={() => onOpen({ kind: 'settlement', settlement })}
                    >
                      Anular
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
