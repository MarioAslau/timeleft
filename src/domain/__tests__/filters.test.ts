/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import {
  DEFAULT_FILTERS,
  applyFilters,
  filtersReducer,
  sortEvents,
  type FilterContext,
} from '../filters';
import { normaliseEvents } from '../normalise';
import { buildIndex } from '../search';
import { deriveStatus } from '../status';
import type { Event, EventStatus } from '../types';

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), 'fixtures', name), 'utf8'));
}

const NOW_MS = Date.parse((readFixture('bad-records.json') as { referenceNow: string }).referenceNow);
const events = normaliseEvents(readFixture('mobile-events.json')).events;
const ctx: FilterContext = { nowMs: NOW_MS, index: buildIndex(events) };
const STATUS_ORDER: EventStatus[] = ['live', 'upcoming', 'past', 'cancelled'];

function eventById(id: string): Event {
  const event = events.find((item) => item.id === id);
  if (!event) throw new Error(`missing ${id}`);
  return event;
}

describe('filtersReducer', () => {
  it('updates one field per action and keeps status order', () => {
    let state = filtersReducer(DEFAULT_FILTERS, { type: 'setQuery', query: 'brixton' });
    expect(state.query).toBe('brixton');

    state = filtersReducer(state, { type: 'toggleStatus', status: 'cancelled' });
    state = filtersReducer(state, { type: 'toggleStatus', status: 'live' });
    state = filtersReducer(state, { type: 'toggleStatus', status: 'past' });
    expect(state.statuses).toEqual(['upcoming', 'past', 'cancelled']);

    state = filtersReducer(state, { type: 'toggleType', eventType: 'dinner' });
    expect(state.type).toBe('dinner');
    state = filtersReducer(state, { type: 'toggleType', eventType: 'drink' });
    expect(state.type).toBe('drink');
    state = filtersReducer(state, { type: 'toggleType', eventType: 'drink' });
    expect(state.type).toBeNull();

    state = filtersReducer(state, { type: 'setCity', cityId: 11 });
    expect(state.cityId).toBe(11);
    state = filtersReducer(state, { type: 'setSort', sort: 'spots' });
    expect(state.sort).toBe('spots');
  });

  it('returns to the default state on clear', () => {
    const dirty = filtersReducer(DEFAULT_FILTERS, { type: 'clear' });
    const changed = {
      query: 'paris',
      statuses: ['past'] as EventStatus[],
      type: 'run',
      cityId: 11,
      sort: 'spots' as const,
    };
    expect(filtersReducer(changed, { type: 'clear' })).toEqual(DEFAULT_FILTERS);
    expect(dirty).toEqual(DEFAULT_FILTERS);
  });
});

describe('applyFilters', () => {
  it('keeps London zones and drops Soho in Málaga', () => {
    const london = applyFilters(events, { ...DEFAULT_FILTERS, cityId: 11 }, ctx);
    expect(london.length).toBeGreaterThan(0);
    expect(new Set(london.map((event) => event.zone.name))).toEqual(new Set(['Brixton', 'Shoreditch', 'Soho']));
    expect(london.every((event) => event.zone.city.id === 11)).toBe(true);
    expect(london.some((event) => event.zone.city.name === 'Málaga')).toBe(false);
  });

  it('intersects search with the other filters', () => {
    const result = applyFilters(events, { ...DEFAULT_FILTERS, query: 'soho', cityId: 11 }, ctx);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((event) => event.zone.name === 'Soho' && event.zone.city.name === 'London')).toBe(true);
  });

  it('returns nothing when no status is selected', () => {
    expect(applyFilters(events, { ...DEFAULT_FILTERS, statuses: [] }, ctx)).toEqual([]);
  });
});

describe('sortEvents', () => {
  it('sorts by date as live, upcoming, past, then cancelled', () => {
    const nowMs = eventById('evt_1197').startsAtMs + 30 * 60 * 1000;
    const sorted = sortEvents(events, 'date', nowMs);
    const ranks = sorted.map((event) => STATUS_ORDER.indexOf(deriveStatus(event, nowMs)));
    expect(ranks.some((rank) => rank === 0)).toBe(true);
    for (let i = 1; i < ranks.length; i += 1) expect(ranks[i]).toBeGreaterThanOrEqual(ranks[i - 1] ?? 0);

    for (const status of STATUS_ORDER) {
      const group = sorted.filter((event) => deriveStatus(event, nowMs) === status);
      const times = group.map((event) => event.startsAtMs);
      const ordered = status === 'past' ? [...times].sort((a, b) => b - a) : [...times].sort((a, b) => a - b);
      expect(times).toEqual(ordered);
    }
    expect(sorted.some((event) => event.id === 'evt_1197' && deriveStatus(event, nowMs) === 'live')).toBe(true);
  });

  it('sorts bookable events by spots left and leaves unknown and TBC until after them', () => {
    const all: EventStatus[] = ['live', 'upcoming', 'past', 'cancelled'];
    const sorted = sortEvents(applyFilters(events, { ...DEFAULT_FILTERS, statuses: all }, ctx), 'spots', NOW_MS);
    const ids = sorted.map((event) => event.id);
    const unknownAt = ids.indexOf('evt_559');
    expect(ids.slice(unknownAt, unknownAt + 3)).toEqual(['evt_559', 'evt_414', 'evt_114']);

    const known = sorted.slice(0, unknownAt);
    expect(known.length).toBeGreaterThan(0);
    const left = (event: Event) => event.capacity - (event.booked ?? 0);
    for (let i = 1; i < known.length; i += 1) {
      expect(left(known[i - 1] as Event)).toBeGreaterThanOrEqual(left(known[i] as Event));
      expect(['live', 'upcoming']).toContain(deriveStatus(known[i] as Event, NOW_MS));
    }

    const after = sorted[unknownAt + 3];
    expect(after && ['past', 'cancelled'].includes(deriveStatus(after, NOW_MS))).toBe(true);
    const past = sorted.filter((event) => deriveStatus(event, NOW_MS) === 'past');
    const pastTimes = past.map((event) => event.startsAtMs);
    expect(pastTimes).toEqual([...pastTimes].sort((a, b) => b - a));
  });
});
