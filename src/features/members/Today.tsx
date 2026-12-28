import { Link } from 'react-router';
import { ErrorText, ResourceView } from '../../shared/ui/feedback';
import { useUser } from '../auth/session';
import { balanceTitle } from '../expenses/balance';
import { useLedger } from '../expenses/useLedger';
import { EventRow } from '../plans/EventRow';
import { PollCard } from '../plans/PollCard';
import { usePlans } from '../plans/usePlans';

/** What needs an answer now: the next plan, an open poll and the accounts. */
export function Today() {
  const { id: currentId } = useUser();
  const plans = usePlans();
  const ledger = useLedger();
  const { pending, error } = plans;
  return (
    <>
      <section>
        <h2>Próximo plan</h2>
        <ResourceView resource={plans.resource}>
          {({ events: [next] }) =>
            next ? (
              <ul className="list">
                <EventRow
                  event={next}
                  currentId={currentId}
                  pending={pending}
                  onAnswer={(going) => void plans.answer(next, going)}
                />
              </ul>
            ) : (
              <p className="mute">
                No hay planes todavía.{' '}
                <Link className="textlink" to="/plans">
                  Crea uno
                </Link>
              </p>
            )
          }
        </ResourceView>
        <ErrorText>{error}</ErrorText>
      </section>
      <div className="two">
        {(plans.resource.data?.polls ?? [])
          .filter(({ closed }) => !closed)
          .slice(0, 1)
          .map((poll) => (
            <PollCard
              key={poll.id}
              poll={poll}
              currentId={currentId}
              pending={pending}
              onVote={(optionId) => void plans.vote(poll, optionId)}
            />
          ))}
        <section className="field sun">
          <h2>Tus cuentas</h2>
          <ResourceView resource={ledger.resource}>
            {({ balance }) => <div className="num big">{balanceTitle(balance)}</div>}
          </ResourceView>
          <Link className="btn dark start" to="/expenses">
            Ver cuentas
          </Link>
        </section>
      </div>
    </>
  );
}
