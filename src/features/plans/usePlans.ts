import type { Member } from '../../shared/api/types';
import { useView } from '../../shared/hooks/useView';
import { useApi } from '../auth/session';

export interface PlanEvent {
  id: string;
  title: string;
  place: string;
  startsAt: string;
  createdById: string;
  going: Member[];
}

export interface Poll {
  id: string;
  question: string;
  closed: boolean;
  createdById: string;
  /** The id of the chosen option. */
  myVote: string | null;
  options: { id: string; text: string; votes: number }[];
}

export interface Plans {
  events: PlanEvent[];
  polls: Poll[];
}

export type NewEvent = Pick<PlanEvent, 'id' | 'title' | 'place' | 'startsAt'>;
export interface NewPoll {
  id: string;
  question: string;
  options: string[];
}

export function usePlans() {
  const { change, ...view } = useView<Plans>(useApi(), '/plans', {
    404: 'Eso ya no existe. Actualizamos la lista.',
    409: 'La votación ya se cerró.',
  });
  return {
    ...view,
    answer: ({ id }: PlanEvent, going: boolean) =>
      change('PUT', `/events/${id}/attendance`, { going }),
    createEvent: (event: NewEvent) => change('POST', '/events', event, 'Plan creado.'),
    cancelEvent: ({ id }: PlanEvent) =>
      change('DELETE', `/events/${id}`, undefined, 'Plan cancelado.'),
    vote: ({ id }: Poll, optionId: string) => change('PUT', `/polls/${id}/vote`, { optionId }),
    createPoll: (poll: NewPoll) => change('POST', '/polls', poll, 'Votación creada.'),
    closePoll: ({ id }: Poll) =>
      change('POST', `/polls/${id}/close`, undefined, 'Votación cerrada.'),
  };
}

export type PlansView = ReturnType<typeof usePlans>;
