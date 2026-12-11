/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { normaliseEvents } from '../normalise';
import {
  dayHeading,
  formatCardTime,
  formatDateBlock,
  formatDetailDate,
  formatDetailTime,
  formatYourTime,
  relativeDay,
  withDayHeaders,
} from '../time';
import type { Event } from '../types';

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), 'fixtures', name), 'utf8'));
}

const NOW_MS = Date.parse(
  (readFixture('bad-records.json') as { referenceNow: string }).referenceNow,
);
const events = new Map(normaliseEvents(readFixture('mobile-events.json')).events.map((event) => [event.id, event]));

function eventById(id: string): Event {
  const event = events.get(id);
  if (!event) throw new Error(`missing ${id}`);
  return event;
}

function parisAt(iso: string): Event {
  const base = eventById('evt_1197');
  return {
    ...base,
    id: 'synthetic',
    startsAtMs: Date.parse(iso),
    zone: {
      ...base.zone,
      city: { ...base.zone.city, id: 1, name: 'Paris' },
    },
  };
}

describe('times near midnight', () => {
  it('shows evt_813 as Saturday 21:30 in São Paulo', () => {
    const event = eventById('evt_813');
    expect(formatDateBlock(event)).toEqual({ weekday: 'SAT', day: '27', month: 'MAR' });
    expect(formatCardTime(event, NOW_MS)).toBe('21:30 · 2027');
    expect(formatDetailDate(event)).toBe('Saturday 27 March 2027');
    expect(formatDetailTime(event, NOW_MS)).toBe('21:30 São Paulo time · in 3 months');
  });

  it('shows evt_1170 as 01:00 on New Year’s Day in Paris', () => {
    const event = eventById('evt_1170');
    expect(formatDateBlock(event)).toEqual({ weekday: 'FRI', day: '1', month: 'JAN' });
    expect(formatCardTime(event, NOW_MS)).toBe('01:00 · 2027');
    expect(formatDetailDate(event)).toBe('Friday 1 January 2027');
  });
});

describe('detail time', () => {
  it('counts calendar days in the event timezone', () => {
    const event = eventById('evt_1197');
    expect(formatDetailDate(event)).toBe('Sunday 13 December 2026');
    expect(formatDetailTime(event, NOW_MS)).toBe('18:30 Madrid time · in 2 days');
    expect(formatCardTime(event, NOW_MS)).toBe('18:30');
    expect(formatYourTime(event, 'Europe/London')).toBe('17:30 your time (London)');
    expect(formatYourTime(event, 'America/New_York')).toBe('12:30 your time (New York)');
    expect(formatYourTime(event, 'Europe/Madrid')).toBeNull();
  });

  it('labels an unmapped city in UTC', () => {
    const event: Event = {
      ...eventById('evt_1197'),
      startsAtMs: Date.parse('2026-12-11T17:30:00Z'),
      zone: {
        ...eventById('evt_1197').zone,
        city: { id: 99, name: 'Nowhere', country: { id: 99, name: 'Nowhere' } },
      },
    };
    expect(formatCardTime(event, NOW_MS)).toBe('17:30 UTC');
    expect(formatDetailTime(event, NOW_MS)).toBe('17:30 UTC · today');
  });
});

describe('relativeDay', () => {
  const now = Date.parse('2026-12-11T12:00:00Z');

  it.each([
    ['2026-12-11T18:00:00Z', 'today'],
    ['2026-12-12T12:00:00Z', 'tomorrow'],
    ['2026-12-10T12:00:00Z', 'yesterday'],
    ['2026-12-17T12:00:00Z', 'in 6 days'],
    ['2026-12-05T12:00:00Z', '6 days ago'],
    ['2026-12-18T12:00:00Z', 'in 1 week'],
    ['2026-12-04T12:00:00Z', '1 week ago'],
    ['2027-01-14T12:00:00Z', 'in 4 weeks'],
    ['2027-01-15T12:00:00Z', 'in 1 month'],
    ['2026-11-06T12:00:00Z', '1 month ago'],
    ['2027-12-10T12:00:00Z', 'in 12 months'],
    ['2027-12-11T12:00:00Z', 'in 1 year'],
    ['2025-12-11T12:00:00Z', '1 year ago'],
  ])('%s reads %s', (iso, expected) => {
    expect(relativeDay(parisAt(iso), now)).toBe(expected);
  });

  it('reads today while an event is live across midnight', () => {
    const event = parisAt('2026-12-10T22:30:00Z');
    const justAfterMidnight = Date.parse('2026-12-10T23:30:00Z');
    expect(relativeDay(event, justAfterMidnight)).toBe('today');
  });
});

describe('day headings', () => {
  const now = Date.parse('2026-12-11T12:00:00Z');

  it.each([
    ['2026-12-11T18:00:00Z', 'Today'],
    ['2026-12-12T12:00:00Z', 'Tomorrow'],
    ['2026-12-10T12:00:00Z', 'Yesterday'],
    ['2026-12-13T18:30:00Z', 'Sun 13 Dec'],
  ])('%s is %s', (iso, expected) => {
    expect(dayHeading(parisAt(iso), now)).toBe(expected);
  });

  it('shares one header for two events on the same local day', () => {
    const rows = withDayHeaders(
      [parisAt('2026-12-13T18:00:00Z'), parisAt('2026-12-13T20:00:00Z')],
      now,
    );
    expect(rows.map((row) => (row.kind === 'header' ? row.title : row.event.id))).toEqual([
      'Sun 13 Dec',
      'synthetic',
      'synthetic',
    ]);
  });
});
