import { applyFilters, type FilterContext, type FilterState } from './filters';
import { deriveStatus } from './status';
import type { Event, EventStatus } from './types';

export type CityOption = {
  id: number;
  name: string;
};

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

export function typeOptions(events: Event[]): string[] {
  const counts = new Map<string, number>();
  for (const event of events) {
    if (event.type === 'other') continue;
    counts.set(event.type, (counts.get(event.type) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([eventType]) => eventType);
}

export function cityOptions(events: Event[]): CityOption[] {
  const cities = new Map<number, string>();
  for (const event of events) cities.set(event.zone.city.id, event.zone.city.name);
  return [...cities.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([id, name]) => ({ id, name }));
}
