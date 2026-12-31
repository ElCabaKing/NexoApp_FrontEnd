import { useMemo, useState } from 'react';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { ErrorText, WakingNotice } from '../../shared/ui/feedback';
import { RelicArt, RoomArt } from './Art';
import { readDiary, writeDiary } from './diary';
import { FLOORS } from './engine/content';
import { type Happening, isOver, newRun, replay, type Run, scoreOf, towerOf } from './engine/run';
import { Fight } from './Fight';
import { happeningText, nodeText, RELIC_TEXTS } from './labels';
import { Company, EventRoom, RestRoom, Rewards, Shop } from './Rooms';
import type { ActiveRun, Result, Tower } from './useTower';

interface Props {
  active: ActiveRun;
  tower: Tower;
  onLeave: () => void;
}

/** What was decided until now, or nothing if it does not fit this run. */
function recall({ id, setup }: ActiveRun): string[] {
  const decisions = readDiary(id);
  try {
    replay(setup, decisions);
    return decisions;
  } catch {
    return [];
  }
}

/** A run being played. The state is always what the decisions lead to. */
export function Climb({ active, tower, onLeave }: Props) {
  const { id, setup } = active;
  const [decisions, setDecisions] = useState(() => recall(active));
  const [result, setResult] = useState<Result>();
  const [asking, setAsking] = useState(false);
  const run = useMemo(() => replay(setup, decisions), [setup, decisions]);
  const before = useMemo(
    () => (decisions.length > 0 ? replay(setup, decisions.slice(0, -1)) : newRun(setup)),
    [setup, decisions],
  );

  async function send(all: string[]) {
    const answer = await tower.finish(id, all);
    if (answer) setResult(answer);
  }

  function decide(decision: string) {
    const next = [...decisions, decision];
    setDecisions(next);
    writeDiary(id, next);
    if (isOver(replay(setup, next))) void send(next);
  }

  const over = isOver(run);
  return (
    <div className="tower climb">
      <header className="stones">
        <div className="row between">
          <h1>
            Piso {Math.min(run.floor + (over ? 0 : 1), FLOORS)} de {FLOORS}
          </h1>
          <div className="row">
            <span className="coin">Oro: {run.gold}</span>
            {!result && (
              <button type="button" className="btn ghost" onClick={onLeave}>
                Pausar
              </button>
            )}
          </div>
        </div>
        <span className="steps" aria-hidden="true">
          <i style={{ width: `${(run.floor / FLOORS) * 100}%` }} />
        </span>
      </header>
      <div className="view">
        <Told
          happened={run.happened}
          run={run}
          foes={run.foes.length > 0 ? run.foes : before.foes}
        />
        {over ? (
          <Ending
            run={run}
            result={result}
            tower={tower}
            onRetry={() => void send(decisions)}
            onLeave={onLeave}
          />
        ) : (
          <Room run={run} step={decisions.length} onDecide={decide} />
        )}
        {!over && run.phase !== 'FIGHT' && <Company run={run} />}
        {run.relics.length > 0 && <Relics run={run} />}
        {!over && (
          <button type="button" className="btn ghost start" onClick={() => setAsking(true)}>
            Rendirse
          </button>
        )}
      </div>
      {asking && (
        <ConfirmDialog
          title="¿Rendirse?"
          message={`La subida termina aquí, con ${scoreOf(run)} puntos.`}
          confirmLabel="Rendirse"
          pending={tower.pending}
          onConfirm={() => {
            setAsking(false);
            void tower.finish(id, decisions).then((answer) => answer && onLeave());
          }}
          onCancel={() => setAsking(false)}
        />
      )}
      {!over && <ErrorText>{tower.error}</ErrorText>}
    </div>
  );
}

function Room({ run, step, onDecide }: { run: Run; step: number; onDecide: Decide }) {
  switch (run.phase) {
    case 'FIGHT':
      return <Fight run={run} step={step} onDecide={onDecide} />;
    case 'REWARD':
      return <Rewards run={run} onDecide={onDecide} />;
    case 'SHOP':
      return <Shop run={run} onDecide={onDecide} />;
    case 'REST':
      return <RestRoom run={run} onDecide={onDecide} />;
    case 'EVENT':
      return <EventRoom run={run} onDecide={onDecide} />;
    default:
      return <Paths run={run} onDecide={onDecide} />;
  }
}
export type Decide = (decision: string) => void;

function Paths({ run, onDecide }: { run: Run; onDecide: Decide }) {
  const tower = towerOf(run.setup.week);
  const above = tower.slice(run.floor + 1);
  return (
    <section>
      <h2 id="paths">Elige tu camino</h2>
      <ul className="rewards" aria-labelledby="paths">
        {tower[run.floor].map((node, index) => {
          const { name, text } = nodeText(node);
          return (
            <li key={index}>
              <button type="button" onClick={() => onDecide(`path:${index}`)}>
                <RoomArt kind={node.kind} />
                <b>{name}</b>
                <small>{text}</small>
              </button>
            </li>
          );
        })}
      </ul>
      {above.length > 0 && (
        <details className="above">
          <summary>Ver lo que hay más arriba</summary>
          <ol start={run.floor + 2}>
            {above.map((nodes, index) => (
              <li key={index}>
                {nodes
                  .map((node) => nodeText(node))
                  .map(({ name, text }) =>
                    ['Combate', 'Élite', 'Jefe'].includes(name)
                      ? `${name}: ${text.split('.')[0]}`
                      : name,
                  )
                  .join(' / ')}
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}

/** The last decision, told in a few sentences. */
function Told(props: { happened: Happening[]; run: Run; foes: Run['foes'] }) {
  const { happened, run, foes } = props;
  const lines = happened.map((one) => happeningText(one, run, foes)).filter((line) => line);
  return (
    <p className="chronicle" aria-live="polite">
      {lines.join(' ')}
    </p>
  );
}

function Relics({ run }: { run: Run }) {
  return (
    <details className="above" open={run.phase !== 'FIGHT'}>
      <summary>Tus reliquias: {run.relics.length}</summary>
      <ul className="relics">
        {run.relics.map((relic) => (
          <li key={relic}>
            <RelicArt relic={relic} />
            <span>
              <b>{RELIC_TEXTS[relic].name}</b>
              <small>{RELIC_TEXTS[relic].text}</small>
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

interface EndingProps {
  run: Run;
  result?: Result;
  tower: Tower;
  onRetry: () => void;
  onLeave: () => void;
}

function Ending({ run, result, tower, onRetry, onLeave }: EndingProps) {
  const won = run.phase === 'WON';
  return (
    <section className={`field ending ${won ? 'sun' : ''}`}>
      <h2>{won ? '¡Venciste al jefe!' : 'Tu compañía ha caído'}</h2>
      <p>
        {won
          ? 'La sombra retrocede, al menos hasta la próxima semana.'
          : `Superaste ${run.floor} de ${FLOORS} pisos. La torre sigue ahí.`}
      </p>
      <p className="num big">{(result?.score ?? scoreOf(run)).toLocaleString('es-EC')} puntos</p>
      {result ? (
        <button type="button" className={`btn start ${won ? 'dark' : ''}`} onClick={onLeave}>
          {won ? 'Elegir mi mejora' : 'Volver a la entrada'}
        </button>
      ) : (
        <>
          <p>{tower.pending ? 'Guardando tu subida…' : 'Tu subida todavía no está guardada.'}</p>
          <ErrorText>{tower.error}</ErrorText>
          <WakingNotice pending={tower.pending} />
          <button
            type="button"
            className="btn dark start"
            disabled={tower.pending}
            onClick={onRetry}
          >
            Guardar
          </button>
        </>
      )}
    </section>
  );
}
