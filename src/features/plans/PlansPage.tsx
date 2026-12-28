import { useState } from 'react';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { ResourceView } from '../../shared/ui/feedback';
import { Outcome } from '../../shared/ui/Outcome';
import { useUser } from '../auth/session';
import { EventRow } from './EventRow';
import { EventForm, PollForm } from './PlanForms';
import { PollCard } from './PollCard';
import { type PlanEvent, type Poll, usePlans } from './usePlans';

type Open =
  | { kind: 'event' }
  | { kind: 'poll' }
  | { kind: 'cancel'; event: PlanEvent }
  | { kind: 'close'; poll: Poll };

export function PlansPage() {
  const { id: currentId } = useUser();
  const plans = usePlans();
  const { pending, notice, error } = plans;
  const [open, setOpen] = useState<Open>();
  const close = () => setOpen(undefined);
  const show = (next: Open) => {
    plans.clear();
    setOpen(next);
  };
  const form = { pending, error, onClose: close };

  return (
    <div className="view">
      <div className="row between">
        <h1>Planes</h1>
        <div className="row">
          <button type="button" className="btn" onClick={() => show({ kind: 'event' })}>
            Crear plan
          </button>
          <button type="button" className="btn ghost" onClick={() => show({ kind: 'poll' })}>
            Crear votación
          </button>
        </div>
      </div>
      {!open && <Outcome pending={pending} notice={notice} error={error} />}
      <ResourceView resource={plans.resource}>
        {({ events, polls }) => (
          <>
            {events.length === 0 ? (
              <p className="field">No hay planes todavía. Crea el primero.</p>
            ) : (
              <ul className="list">
                {events.map((event) => (
                  <EventRow
                    key={event.id}
                    event={event}
                    currentId={currentId}
                    pending={pending}
                    onAnswer={(going) => void plans.answer(event, going)}
                    onCancel={() => show({ kind: 'cancel', event })}
                  />
                ))}
              </ul>
            )}
            <section>
              <h2>Votaciones</h2>
              {polls.length === 0 ? (
                <p className="mute">No hay votaciones abiertas.</p>
              ) : (
                <div className="two">
                  {polls.map((poll) => (
                    <PollCard
                      key={poll.id}
                      poll={poll}
                      currentId={currentId}
                      pending={pending}
                      onVote={(optionId) => void plans.vote(poll, optionId)}
                      onClose={() => show({ kind: 'close', poll })}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </ResourceView>
      {open?.kind === 'event' && <EventForm {...form} onCreate={plans.createEvent} />}
      {open?.kind === 'poll' && <PollForm {...form} onCreate={plans.createPoll} />}
      {open?.kind === 'cancel' && (
        <ConfirmDialog
          title="¿Cancelar el plan?"
          message={`Se borrará "${open.event.title}" y avisaremos a quienes iban.`}
          cancelLabel="Volver"
          confirmLabel="Cancelar plan"
          onCancel={close}
          onConfirm={() => {
            close();
            void plans.cancelEvent(open.event);
          }}
        />
      )}
      {open?.kind === 'close' && (
        <ConfirmDialog
          title="¿Cerrar la votación?"
          message={`Nadie podrá votar más en "${open.poll.question}".`}
          confirmLabel="Cerrar votación"
          onCancel={close}
          onConfirm={() => {
            close();
            void plans.closePoll(open.poll);
          }}
        />
      )}
    </div>
  );
}
