import { Goyo } from '../../shared/ui/Goyo';
import { Crate, tint } from './Art';
import { accruedAt, type Game, isDoubled, serverTime, timeLeft, useNow } from './clock';
import { coins, income, VARIANT_LIST } from './labels';

interface Props {
  game: Game;
  pending: boolean;
  onCollect: () => void;
  onOpen: (payment: 'free' | 'coins') => void;
  onTap: () => void;
}

/** The balance, the income waiting and the next box. */
export function Entrance({ game, pending, onCollect, onOpen, onTap }: Props) {
  const time = serverTime(game, useNow());
  const doubled = isDoubled(game, time);
  const storageHours = game.upgrades.find(({ key }) => key === 'storage')?.value;
  const bestGoyo = game.units
    .filter(({ character }) => character === 'GOYO')
    .map(({ variant }) => variant)
    .sort((a, b) => VARIANT_LIST.indexOf(b) - VARIANT_LIST.indexOf(a))
    .at(0);

  return (
    <header className="sky">
      <div className="panels">
        <h1>Nexo Tycoon</h1>
        <section className="panel" aria-label="Monedas">
          <p>Monedas</p>
          <div className="num big">{coins(game.coins)}</div>
          <p>
            <b>{income(game.incomePerSecond * (doubled ? 2 : 1))}</b> por segundo{' '}
            {doubled && (
              <span className="tag ok">
                x2, quedan {timeLeft(Date.parse(game.doubleUntil!) - time)}
              </span>
            )}
          </p>
          <button type="button" className="btn sun" disabled={pending} onClick={onCollect}>
            Cobrar <span className="num">{coins(accruedAt(game, time))}</span>
          </button>
          <small className="mute">Acumula hasta {storageHours} horas aunque cierres la app.</small>
        </section>
        <NextBox game={game} time={time} pending={pending} onOpen={onOpen} onTap={onTap} />
      </div>
      <div className="roof">
        <Goyo crown={Boolean(bestGoyo)} className={bestGoyo ? tint(bestGoyo) : 'shadow'} />
      </div>
    </header>
  );
}

interface NextBoxProps extends Pick<Props, 'game' | 'pending' | 'onOpen' | 'onTap'> {
  time: number;
}

function NextBox({ game, time, pending, onOpen, onTap }: NextBoxProps) {
  const wait = Date.parse(game.freeBoxAt) - time;
  const ready = wait <= 0;
  const full = game.slots.used >= game.slots.total;
  const perTap = [
    !ready && `−${game.tap.skipMs / 60_000} min`,
    game.tap.coins > 0 && `+${income(game.tap.coins * (isDoubled(game, time) ? 2 : 1))} monedas`,
  ].filter(Boolean);
  return (
    <section className="panel crate" aria-label="Cajas">
      <Crate />
      <div>
        <h2>{ready ? 'Tu caja gratis está lista' : 'Próxima caja gratis'}</h2>
        {!ready && <div className="num wait">{timeLeft(wait)}</div>}
        {game.guaranteed && <span className="tag no">Personaje seguro</span>}
      </div>
      {ready ? (
        <button
          type="button"
          className="btn"
          disabled={pending || full}
          onClick={() => onOpen('free')}
        >
          Abrir gratis
        </button>
      ) : (
        <button
          type="button"
          className="btn"
          disabled={pending || full || game.coins < game.paidBoxPrice}
          onClick={() => onOpen('coins')}
        >
          Abrir por {coins(game.paidBoxPrice)}
        </button>
      )}
      {perTap.length > 0 && (
        <button type="button" className="btn sun tap" onClick={onTap}>
          Acelerar <small>{perTap.join(', ')}</small>
        </button>
      )}
      {full && <b>No tienes casillas libres. Vende un personaje o amplía la guarida.</b>}
    </section>
  );
}
