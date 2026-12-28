import { createContext, type ReactNode, useCallback, useContext, useMemo } from 'react';
import { useLocation } from 'react-router';
import { useResource } from '../../shared/hooks/useResource';
import { type Badge, BadgeContext } from '../../shared/ui/badge';
import { useApi } from '../auth/session';
import { Face, tint } from './Art';
import { badgeName, CHARACTERS } from './labels';
import type { EarnedBadge } from './types';

export interface Legend {
  id: string;
  displayName: string;
  completedAt: string;
}
interface Answer {
  badges: (EarnedBadge & { userId: string })[];
  hall: Legend[];
}

const LOOKS = { FRAME: 'frame', MASTER: 'master', LEGEND: 'legend' } as const;

const toBadge = (badge: EarnedBadge): Badge => ({
  look: LOOKS[badge.level],
  color: badge.key === 'LEGEND' ? '#f0c419' : CHARACTERS[badge.key].color,
  title: badge.level === 'FRAME' ? undefined : badgeName(badge),
  art:
    badge.key === 'LEGEND' ? (
      <span className={tint('GOLD')}>
        <Face character="GOYO" />
      </span>
    ) : (
      <Face character={badge.key} />
    ),
});

const Badges = createContext<{ hall?: Legend[]; reload: () => void }>({ reload: () => undefined });
export const useBadges = () => useContext(Badges);

/** What everybody shows, asked again on every page. Decoration: failures are silent. */
export function BadgesProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const { pathname } = useLocation();
  const { data, reload } = useResource(
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useCallback(() => api.request<Answer>('/tycoon/badges'), [api, pathname]),
  );
  const people = useMemo(
    () => new Map(data?.badges.map((badge) => [badge.userId, toBadge(badge)])),
    [data],
  );
  const rest = useMemo(() => ({ hall: data?.hall, reload }), [data, reload]);
  return (
    <BadgeContext value={people}>
      <Badges value={rest}>{children}</Badges>
    </BadgeContext>
  );
}
