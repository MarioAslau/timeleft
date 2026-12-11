import { searchIds, type SearchIndex } from './search';
import { deriveStatus } from './status';
import type { Event, EventStatus } from './types';

export type SortKey = 'date' | 'spots';

export type FilterState = {
  query: string;
  statuses: EventStatus[];
  type: string | null;
  cityId: number | null;
  sort: SortKey;
};

export type FilterAction =
  | { type: 'setQuery'; query: string }
  | { type: 'toggleStatus'; status: EventStatus }
  | { type: 'toggleType'; eventType: string }
  | { type: 'setCity'; cityId: number | null }
  | { type: 'setSort'; sort: SortKey }
  | { type: 'clear' };

export type FilterContext = {
  nowMs: number;
  index: SearchIndex;
};

const STATUS_ORDER: EventStatus[] = ['live', 'upcoming', 'past', 'cancelled'];

export const DEFAULT_FILTERS: FilterState = {
  query: '',
  statuses: ['live', 'upcoming'],
  type: null,
  cityId: null,
  sort: 'date',
};

export function filtersReducer(state: FilterState, action: FilterAction): FilterState {
  switch (action.type) {
    case 'setQuery':
      return { ...state, query: action.query };
    case 'toggleStatus': {
      const selected = new Set(state.statuses);
      if (selected.has(action.status)) selected.delete(action.status);
      else selected.add(action.status);
      return { ...state, statuses: STATUS_ORDER.filter((status) => selected.has(status)) };
    }
    case 'toggleType':
      return { ...state, type: state.type === action.eventType ? null : action.eventType };
    case 'setCity':
      return { ...state, cityId: action.cityId };
    case 'setSort':
      return { ...state, sort: action.sort };
    case 'clear':
      return DEFAULT_FILTERS;
  }
}

export function applyFilters(events: Event[], state: FilterState, ctx: FilterContext): Event[] {
  const ids = searchIds(ctx.index, state.query);
  return events.filter((event) => {
    if (!state.statuses.includes(deriveStatus(event, ctx.nowMs))) return false;
    if (state.type != null && event.type !== state.type) return false;
    if (state.cityId != null && event.zone.city.id !== state.cityId) return false;
    if (ids != null && !ids.has(event.id)) return false;
    return true;
  });
}

function byId(a: Event, b: Event): number {
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

function compareDate(a: Event, b: Event, statusA: EventStatus, statusB: EventStatus): number {
  const rank = STATUS_ORDER.indexOf(statusA) - STATUS_ORDER.indexOf(statusB);
  if (rank !== 0) return rank;
  const byTime = statusA === 'past' ? b.startsAtMs - a.startsAtMs : a.startsAtMs - b.startsAtMs;
  return byTime === 0 ? byId(a, b) : byTime;
}

function spotsGroup(event: Event, status: EventStatus): number {
  if (status === 'past') return 2;
  if (status === 'cancelled') return 3;
  if (event.booked == null || event.capacity === 0) return 1;
  return 0;
}

function spotsLeft(event: Event): number {
  return event.capacity - (event.booked ?? 0);
}

export function sortEvents(events: Event[], sort: SortKey, nowMs: number): Event[] {
  const ranked = events.map((event) => ({ event, status: deriveStatus(event, nowMs) }));
  ranked.sort((a, b) => {
    if (sort === 'spots') {
      const group = spotsGroup(a.event, a.status) - spotsGroup(b.event, b.status);
      if (group !== 0) return group;
      if (spotsGroup(a.event, a.status) === 0) {
        const left = spotsLeft(b.event) - spotsLeft(a.event);
        if (left !== 0) return left;
      }
    }
    return compareDate(a.event, b.event, a.status, b.status);
  });
  return ranked.map((item) => item.event);
}
