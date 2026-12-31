import { useState } from 'react';
import { Tile } from '../tycoon/Art';
import { FoeArt } from './Art';
import type { Decide } from './Climb';
import { VALOR } from './engine/content';
import { attackDamage, type Run, skillCost, threat } from './engine/run';
import { FOE_NAMES, moveText, SKILLS } from './labels';

interface Props {
  run: Run;
  /** Changes with every decision, which restarts the movements. */
  step: number;
  onDecide: Decide;
}

export function Fight({ run, step, onDecide }: Props) {
  const [chosen, setChosen] = useState(0);
  const target = run.foes[chosen]?.hp > 0 ? chosen : run.foes.findIndex(({ hp }) => hp > 0);
  const several = run.foes.filter(({ hp }) => hp > 0).length > 1;
  const hero = run.heroes[run.front];
  const skill = SKILLS[hero.character];
  const cost = skillCost(run);
  const wasHit = (kind: 'FOE_HIT' | 'HERO_HIT', index: number) =>
    run.happened.some((one) => one.kind === kind && one.index === index);

  return (
    <section aria-label="Combate" className="battle">
      <ul className="foes">
        {run.foes.map((foe, index) => {
          const name = FOE_NAMES[foe.key];
          const notes = [
            foe.block > 0 && `Escudo ${foe.block}`,
            foe.burn > 0 && `Herida ${foe.burn}`,
            foe.weak > 0 && 'Débil',
            foe.raging && 'Furioso',
          ].filter((note) => typeof note === 'string');
          return (
            <li key={index} className={foe.hp > 0 ? undefined : 'down'}>
              <span
                key={wasHit('FOE_HIT', index) ? step : 'still'}
                className={wasHit('FOE_HIT', index) ? 'shake' : undefined}
              >
                <FoeArt foe={foe.key} />
              </span>
              <b>{name}</b>
              <Health hp={foe.hp} max={foe.maxHp} foe />
              {foe.hp > 0 && <span className="omen">{moveText(foe.move, threat(run, foe))}</span>}
              {notes.length > 0 && <small>{notes.join(', ')}</small>}
              {several && foe.hp > 0 && (
                <button
                  type="button"
                  className="btn ghost"
                  aria-pressed={index === target}
                  aria-label={`Apuntar a ${name}${run.foes[0].key === run.foes[1]?.key ? ` ${index + 1}` : ''}`}
                  onClick={() => setChosen(index)}
                >
                  {index === target ? 'Objetivo' : 'Apuntar'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <ul className="heroes">
        {run.heroes.map(({ character, variant, hp, maxHp, burn, rested }, index) => {
          const front = index === run.front;
          return (
            <li key={character} className={hp > 0 ? (front ? 'front' : undefined) : 'down'}>
              <span
                key={wasHit('HERO_HIT', index) ? step : 'still'}
                className={wasHit('HERO_HIT', index) ? 'shake' : undefined}
              >
                <Tile character={character} variant={variant} />
              </span>
              <b>{character}</b>
              <Health hp={hp} max={maxHp} />
              {(burn > 0 || rested) && (
                <small>{rested ? 'Listo para golpear' : `Herida ${burn}`}</small>
              )}
              {front ? (
                <small>Al frente{run.block > 0 && `, escudo ${run.block}`}</small>
              ) : (
                hp > 0 && (
                  <button
                    type="button"
                    className="btn ghost"
                    aria-label={`Poner al frente a ${character}`}
                    onClick={() => onDecide(`swap:${index}`)}
                  >
                    Cambiar
                  </button>
                )
              )}
            </li>
          );
        })}
      </ul>
      <p className="valor">
        Valor: <b>{run.valor}</b>
        <span aria-hidden="true">
          {Array.from({ length: Math.max(VALOR.max, run.valor) }, (_, index) => (
            <i key={index} className={index < run.valor ? 'lit' : undefined} />
          ))}
        </span>
      </p>
      <div className="orders">
        <button type="button" className="btn sun" onClick={() => onDecide(`attack:${target}`)}>
          Atacar: {attackDamage(run, target)}
        </button>
        <button type="button" className="btn" onClick={() => onDecide('guard')}>
          Cubrirse
        </button>
        <button
          type="button"
          className="btn skill"
          disabled={run.valor < cost}
          onClick={() => onDecide(`skill:${target}`)}
        >
          <span>
            <b>
              {skill.name}, {cost} de valor
            </b>
            <small>{skill.text}</small>
          </span>
        </button>
      </div>
    </section>
  );
}

export function Health({ hp, max, foe = false }: { hp: number; max: number; foe?: boolean }) {
  return (
    <>
      <span className={`health ${foe ? 'of-foe' : ''}`} aria-hidden="true">
        <i style={{ width: `${(hp / max) * 100}%` }} />
      </span>
      <small>
        {hp} de {max}
      </small>
    </>
  );
}
