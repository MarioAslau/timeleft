/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { InvalidPayloadError, normaliseEvents } from '../normalise';
import type { Event } from '../types';

type BadRecords = {
  referenceNow: string;
  V1: unknown[];
  V2: unknown[];
  V3: unknown[];
  V4: unknown[];
  V5: unknown[];
  V6: unknown[];
  V7: unknown[];
  V8: unknown[];
  V9: unknown[];
  V10: { id: string; date: string }[];
  V11: unknown[];
  V12: { id: string; capacity: number }[];
  V13: unknown[];
};

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), 'fixtures', name), 'utf8'));
}

const badRecords = readFixture('bad-records.json') as BadRecords;
const payload = readFixture('mobile-events.json') as unknown[];

function byId(events: Event[]): Map<string, Event> {
  return new Map(events.map((event) => [event.id, event]));
}

function kinds(events: ReturnType<typeof normaliseEvents>['issues']): string[] {
  return events.map((item) => item.kind);
}

describe('V1 type casing and whitespace', () => {
  const result = normaliseEvents(badRecords.V1);

  it('normalises the four real records and reports each one', () => {
    expect(byId(result.events).get('evt_484')?.type).toBe('dinner');
    expect(byId(result.events).get('evt_832')?.type).toBe('drink');
    expect(byId(result.events).get('evt_489')?.type).toBe('drink');
    expect(byId(result.events).get('evt_233')?.type).toBe('run');
    expect(kinds(result.issues).filter((kind) => kind === 'type_normalised')).toHaveLength(4);
  });
});

describe('V2 empty or null type', () => {
  it('turns evt_308 and evt_503 into other', () => {
    const result = normaliseEvents(badRecords.V2);
    expect(result.events.map((event) => event.type)).toEqual(['other', 'other']);
    expect(kinds(result.issues)).toEqual(['type_normalised', 'type_normalised']);
  });
});

describe('V3 brunch passes through', () => {
  it('keeps both brunch records and reports nothing', () => {
    const result = normaliseEvents(badRecords.V3);
    expect(result.events.map((event) => event.type)).toEqual(['brunch', 'brunch']);
    expect(result.issues).toEqual([]);
  });
});

describe('V4 duplicate id', () => {
  it('keeps the first evt_219, the Paris drink, and drops the later copy', () => {
    const result = normaliseEvents(badRecords.V4);
    expect(result.events).toHaveLength(1);
    expect(result.events[0]).toMatchObject({
      id: 'evt_219',
      type: 'drink',
      startsAtMs: Date.parse('2026-10-27T16:00:00Z'),
      zone: { name: 'Rive Droite', city: { name: 'Paris', country: { name: 'France' } } },
    });
    expect(kinds(result.issues)).toEqual(['id_collision']);
  });
});

describe('V5 empty zone name', () => {
  const result = normaliseEvents(payload);
  const events = byId(result.events);

  it('recovers Le Marais and Brooklyn from the rest of the payload', () => {
    expect(events.get('evt_280')?.zone.name).toBe('Le Marais');
    expect(events.get('evt_60')?.zone.name).toBe('Brooklyn');
    const recovered = result.issues.filter((item) => item.kind === 'zone_name_recovered').map((item) => item.id);
    expect(recovered.sort()).toEqual(['evt_280', 'evt_60'].sort());
  });
});

describe('V6 null city', () => {
  const result = normaliseEvents(payload);
  const events = byId(result.events);

  it('recovers Madrid and London, including the country', () => {
    expect(events.get('evt_530')?.zone.city).toMatchObject({
      name: 'Madrid',
      country: { name: 'Spain' },
    });
    expect(events.get('evt_569')?.zone.city).toMatchObject({
      name: 'London',
      country: { name: 'United Kingdom' },
    });
    const recovered = result.issues.filter((item) => item.kind === 'city_recovered').map((item) => item.id);
    expect(recovered.sort()).toEqual(['evt_530', 'evt_569'].sort());
  });
});

describe('V7 missing zone', () => {
  it('drops all four records', () => {
    const result = normaliseEvents(badRecords.V7);
    expect(result.events).toEqual([]);
    expect(kinds(result.issues)).toEqual(['zone_missing', 'zone_missing', 'zone_missing', 'zone_missing']);
  });
});

describe('V8 missing date', () => {
  it('drops all three records', () => {
    const result = normaliseEvents(badRecords.V8);
    expect(result.events).toEqual([]);
    expect(kinds(result.issues)).toEqual(['date_missing', 'date_missing', 'date_missing']);
  });
});

describe('V9 missing status', () => {
  it('keeps seven events as not cancelled and reports status_missing', () => {
    const result = normaliseEvents(badRecords.V9);
    expect(result.events).toHaveLength(7);
    expect(result.events.every((event) => event.cancelled === false)).toBe(true);
    expect(result.events.every((event) => !('status' in event))).toBe(true);
    expect(kinds(result.issues)).toEqual(Array(7).fill('status_missing'));
  });
});

describe('V10 stale API status', () => {
  it('keeps the date and only cancelled, and stores no status', () => {
    const result = normaliseEvents(badRecords.V10);
    expect(result.events).toHaveLength(33);
    expect(result.issues).toEqual([]);
    for (const record of badRecords.V10) {
      const event = byId(result.events).get(record.id);
      expect(event?.startsAtMs).toBe(Date.parse(record.date));
      expect(event?.cancelled).toBe(false);
      expect(event && 'status' in event).toBe(false);
    }
  });
});

describe('V11 booked null', () => {
  it('keeps booked null and reports booked_unknown', () => {
    const result = normaliseEvents(badRecords.V11);
    expect(result.events.map((event) => event.booked)).toEqual([null, null, null]);
    expect(kinds(result.issues)).toEqual(['booked_unknown', 'booked_unknown', 'booked_unknown']);
  });
});

describe('V12 booked over capacity', () => {
  it('clamps evt_1128 and the other three to capacity', () => {
    const result = normaliseEvents(badRecords.V12);
    const events = byId(result.events);
    for (const record of badRecords.V12) {
      expect(events.get(record.id)?.booked).toBe(record.capacity);
    }
    expect(events.get('evt_1128')?.booked).toBe(8);
    expect(kinds(result.issues)).toEqual([
      'overbooked_clamped',
      'overbooked_clamped',
      'overbooked_clamped',
      'overbooked_clamped',
    ]);
  });
});

describe('V13 capacity unset', () => {
  it('keeps capacity at 0 and reports capacity_unset', () => {
    const result = normaliseEvents(badRecords.V13);
    expect(result.events.map((event) => event.capacity)).toEqual([0, 0, 0]);
    expect(kinds(result.issues)).toEqual(['capacity_unset', 'capacity_unset', 'capacity_unset']);
  });
});

describe('V14 unrecoverable zone', () => {
  it('drops a synthetic record whose empty zone name has no donor', () => {
    const result = normaliseEvents([
      {
        id: 'evt_v14',
        type: 'dinner',
        date: '2027-06-01T18:00:00Z',
        zone: {
          id: 99999,
          name: '',
          city: { id: 1, name: 'Paris', country: { id: 1, name: 'France' } },
        },
        booked: 1,
        capacity: 8,
        status: 'upcoming',
      },
    ]);
    expect(result.events).toEqual([]);
    expect(result.issues.map((item) => item.kind)).toEqual(['zone_unrecoverable']);
    expect(result.issues[0]?.id).toBe('evt_v14');
  });
});

describe('non-array payload', () => {
  it.each([null, {}, 'x', 42])('throws InvalidPayloadError for %p', (payloadValue) => {
    expect(() => normaliseEvents(payloadValue)).toThrow(InvalidPayloadError);
  });
});
