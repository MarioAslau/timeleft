/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { DEFAULT_FILTERS, applyFilters, type FilterContext, type FilterState } from '../filters';
import { normaliseEvents } from '../normalise';
import { buildIndex, searchIds } from '../search';
import { statusCounts } from '../stats';
import { deriveStatus } from '../status';
import type { Event, EventStatus } from '../types';

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), 'fixtures', name), 'utf8'));
}

const NOW_MS = Date.parse((readFixture('bad-records.json') as { referenceNow: string }).referenceNow);
const events = normaliseEvents(readFixture('mobile-events.json')).events;
const ctx: FilterContext = { nowMs: NOW_MS, index: buildIndex(events) };
const ALL: EventStatus[] = ['live', 'upcoming', 'past', 'cancelled'];

function brute(match: (event: Event) => boolean): Record<EventStatus, number> {
  const counts: Record<EventStatus, number> = { live: 0, upcoming: 0, past: 0, cancelled: 0 };
  for (const event of events) {
    if (match(event)) counts[deriveStatus(event, NOW_MS)] += 1;
  }
  return counts;
}

describe('statusCounts', () => {
  const open = statusCounts(events, DEFAULT_FILTERS, ctx);

  it('ignores the status filter', () => {
    const pastOnly = statusCounts(events, { ...DEFAULT_FILTERS, statuses: ['past'] }, ctx);
    expect(pastOnly).toEqual(open);
    expect(pastOnly).toEqual(brute(() => true));
  });

  it('respects the city filter and the search', () => {
    const london = statusCounts(events, { ...DEFAULT_FILTERS, cityId: 11 }, ctx);
    const brixton = statusCounts(events, { ...DEFAULT_FILTERS, query: 'brixton' }, ctx);
    const brixtonIds = searchIds(ctx.index, 'brixton');
    expect(london).not.toEqual(open);
    expect(london).toEqual(brute((event) => event.zone.city.id === 11));
    expect(brixton).not.toEqual(open);
    expect(brixton).toEqual(brute((event) => brixtonIds?.has(event.id) ?? false));
  });

  it('sums to the filtered list with every status included', () => {
    const state: FilterState = { ...DEFAULT_FILTERS, cityId: 11, query: 'brixton' };
    const counts = statusCounts(events, state, ctx);
    const sum = ALL.reduce((total, status) => total + counts[status], 0);
    expect(sum).toBe(applyFilters(events, { ...state, statuses: ALL }, ctx).length);
  });
});
