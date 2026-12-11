import { applyFilters, type FilterContext, type FilterState } from './filters';
import { deriveStatus } from './status';
import type { Event, EventStatus } from './types';

const ALL_STATUSES: EventStatus[] = ['live', 'upcoming', 'past', 'cancelled'];

export function statusCounts(
  events: Event[],
  state: FilterState,
  ctx: FilterContext,
): Record<EventStatus, number> {
  const counts: Record<EventStatus, number> = { live: 0, upcoming: 0, past: 0, cancelled: 0 };
  const matched = applyFilters(events, { ...state, statuses: ALL_STATUSES }, ctx);
  for (const event of matched) counts[deriveStatus(event, ctx.nowMs)] += 1;
  return counts;
}
