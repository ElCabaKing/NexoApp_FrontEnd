import { createContext, type ReactNode, useContext } from 'react';

/** What decorates the avatar of a person. */
export interface Badge {
  look: 'frame' | 'master' | 'legend';
  color: string;
  /** Shown next to the name where there is room. */
  title?: string;
  art: ReactNode;
}

/** By person. Without a provider nobody has any. */
export const BadgeContext = createContext<ReadonlyMap<string, Badge>>(new Map());

export const useBadge = (personId: string) => useContext(BadgeContext).get(personId);
