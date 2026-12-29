import { useState } from 'react';
import { ResourceView } from '../../shared/ui/feedback';
import { AutoSellDialog } from './AutoSell';
import { Backpack } from './Backpack';
import { BadgeDialog, type Choice } from './BadgeDialog';
import { useBadges } from './badges';
import { BatchReveal } from './BatchReveal';
import { BoxReveal } from './BoxReveal';
import type { Game } from './clock';
import { Collection } from './Collection';
import { Entrance } from './Entrance';
import { HallOfFame } from './HallOfFame';
import { coins, fullName, UPGRADES } from './labels';
import { Leaderboard } from './Leaderboard';
import { Lair } from './Lair';
import { Odds } from './Odds';
import type { BagItem, Reward, TycoonState, Unit, UpgradeKey } from './types';
import { Upgrades } from './Upgrades';
import { UseItemsDialog } from './UseItems';
import { type Tycoon, useTycoon } from './useTycoon';

export function TycoonPage() {
  const tycoon = useTycoon();
  const { resource, message } = tycoon;
  const view = (
    <ResourceView resource={resource}>
      {(game) => <Board game={game} tycoon={tycoon} />}
    </ResourceView>
  );
  return (
    <div className="tycoon">
      {resource.data ? view : <div className="view">{view}</div>}
      <p role="status" className="toast">
        {message?.kind === 'notice' && message.text}
      </p>
      {message?.kind === 'error' && (
        <p role="alert" className="toast">
          {message.text}
        </p>
      )}
    </div>
  );
}

function Board({ game, tycoon }: { game: Game; tycoon: Tycoon }) {
  const { act, message, notify, pending, tap } = tycoon;
  const [selectedId, setSelectedId] = useState<string>();
  const [reward, setReward] = useState<Reward>();
  const [batch, setBatch] = useState<{ rewards: Reward[]; asked: number }>();
  const [using, setUsing] = useState<BagItem>();
  const { reload: reloadBadges } = useBadges();
  const [framing, setFraming] = useState(false);
  const [choosing, setChoosing] = useState(false);

  const problem = message?.kind === 'error' ? message.text : undefined;

  async function collect() {
    const answer = await act<{ collected: number }>('collect');
    if (answer) notify(`Cobraste ${coins(answer.collected)} monedas.`);
  }

  /** The new frame shows at once, without waiting for another page. */
  function celebrate(rewards: Reward[]) {
    if (rewards.some((one) => one.kind === 'character' && one.unlocked)) reloadBadges();
  }

  async function saveBadge(badge: Choice) {
    if (!(await act('badge', { badge }))) return;
    setFraming(false);
    reloadBadges();
    notify('Marco cambiado.');
  }

  async function open(payment: 'free' | 'coins') {
    const answer = await act<{ reward: Reward }>('boxes', { payment });
    if (!answer) return;
    setReward(answer.reward);
    celebrate([answer.reward]);
    if (answer.reward.kind === 'character' && answer.reward.unitId) {
      setSelectedId(answer.reward.unitId);
    }
  }

  async function openBatch(count: number) {
    const answer = await act<{ rewards: Reward[] }>('boxes/batch', { count });
    if (!answer) return;
    setBatch({ rewards: answer.rewards, asked: count });
    celebrate(answer.rewards);
  }

  async function saveAutoSell(autoSell: TycoonState['autoSell']) {
    if (!(await act('auto-sell', autoSell))) return;
    setChoosing(false);
    notify('Venta automática guardada.');
  }

  async function sell(unit: Unit) {
    const answer = await act<{ earned: number }>(`units/${unit.id}/sell`);
    if (!answer) return;
    const name = fullName(unit.character, unit.variant);
    notify(`Vendiste a ${name} por ${coins(answer.earned)} monedas.`);
  }

  async function upgrade(key: UpgradeKey) {
    if (await act(`upgrades/${key}`)) notify(`Mejoraste ${UPGRADES[key].name}.`);
  }

  async function use(item: BagItem, count: number) {
    const answer = await act<{ earned?: number }>(`items/${item}/use`, { count });
    if (!answer) return;
    setUsing(undefined);
    notify(
      answer.earned === undefined
        ? 'Ingresos dobles activados.'
        : `Recibiste ${coins(answer.earned)} monedas.`,
    );
  }

  return (
    <>
      <Entrance
        game={game}
        pending={pending}
        onCollect={() => void collect()}
        onOpen={(payment) => void open(payment)}
        onOpenBatch={(count) => void openBatch(count)}
        onAutoSell={() => setChoosing(true)}
        onTap={() => tap(Date.now())}
      />
      <Lair
        game={game}
        pending={pending}
        selectedId={selectedId}
        onSelect={(id) => setSelectedId((old) => (old === id ? undefined : id))}
        onSell={(unit) => void sell(unit)}
      />
      <div className="view">
        <Upgrades game={game} pending={pending} onUpgrade={(key) => void upgrade(key)} />
        <Leaderboard version={`${game.incomePerSecond}:${game.discovered.length}`} />
        <HallOfFame />
        <Collection
          discovered={game.discovered}
          badges={game.badges}
          onChooseBadge={() => setFraming(true)}
        />
        <div className="two">
          <Backpack
            bag={game.bag}
            pending={pending}
            onUse={(item) => (game.bag[item] > 1 ? setUsing(item) : void use(item, 1))}
          />
          <Odds odds={game.odds} guaranteed={game.guaranteed} paidBoxPrice={game.paidBoxPrice} />
        </div>
      </div>
      {reward && <BoxReveal reward={reward} onClose={() => setReward(undefined)} />}
      {batch && <BatchReveal {...batch} onClose={() => setBatch(undefined)} />}
      {using && (
        <UseItemsDialog
          item={using}
          owned={game.bag[using]}
          incomePerSecond={game.incomePerSecond}
          pending={pending}
          error={problem}
          onUse={(count) => void use(using, count)}
          onClose={() => setUsing(undefined)}
        />
      )}
      {framing && (
        <BadgeDialog
          badges={game.badges}
          pending={pending}
          error={problem}
          onSave={(choice) => void saveBadge(choice)}
          onClose={() => setFraming(false)}
        />
      )}
      {choosing && (
        <AutoSellDialog
          current={game.autoSell}
          discovered={game.discovered}
          pending={pending}
          error={problem}
          onSave={(autoSell) => void saveAutoSell(autoSell)}
          onClose={() => setChoosing(false)}
        />
      )}
    </>
  );
}
