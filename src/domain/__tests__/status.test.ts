/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { normaliseEvents } from '../normalise';
import { LIVE_WINDOW_MS, deriveStatus } from '../status';
import type { Event } from '../types';

type RawRecord = { id: string; status?: string | null };

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), 'fixtures', name), 'utf8'));
}

const badRecords = readFixture('bad-records.json') as { referenceNow: string; V10: RawRecord[] };
const NOW_MS = Date.parse(badRecords.referenceNow);
const payload = readFixture('mobile-events.json');
const events = new Map(normaliseEvents(payload).events.map((event) => [event.id, event]));

function eventById(id: string): Event {
  const event = events.get(id);
  if (!event) throw new Error(`missing ${id}`);
  return event;
}

describe('deriveStatus boundaries', () => {
  const event = eventById('evt_1197');
  const start = event.startsAtMs;

  it('is live at the start and until one millisecond before the window ends', () => {
    expect(deriveStatus(event, start)).toBe('live');
    expect(deriveStatus(event, start + LIVE_WINDOW_MS - 1)).toBe('live');
  });

  it('is upcoming one millisecond before the start', () => {
    expect(deriveStatus(event, start - 1)).toBe('upcoming');
  });

  it('is past exactly when the two-hour window ends', () => {
    expect(deriveStatus(event, start + LIVE_WINDOW_MS)).toBe('past');
  });
});

describe('stale API status', () => {
  const result = normaliseEvents(badRecords.V10);

  it('turns every V10 record into the status its date implies', () => {
    expect(result.events).toHaveLength(33);
    const byId = new Map(result.events.map((event) => [event.id, event]));
    let upcomingMarkedPast = 0;
    let pastMarkedUpcoming = 0;

    for (const raw of badRecords.V10) {
      const event = byId.get(raw.id);
      expect(event).toBeDefined();
      if (!event) continue;
      const derived = deriveStatus(event, NOW_MS);
      if (raw.status === 'past') {
        expect(derived).toBe('upcoming');
        upcomingMarkedPast += 1;
      } else {
        expect(raw.status).toBe('upcoming');
        expect(derived).toBe('past');
        pastMarkedUpcoming += 1;
      }
    }

    expect(pastMarkedUpcoming).toBe(26);
    expect(upcomingMarkedPast).toBe(7);
  });
});

describe('cancelled', () => {
  it('keeps a future cancelled event cancelled', () => {
    const event = eventById('evt_588');
    expect(event.startsAtMs).toBeGreaterThan(NOW_MS);
    expect(deriveStatus(event, NOW_MS)).toBe('cancelled');
    expect(deriveStatus(event, event.startsAtMs + LIVE_WINDOW_MS)).toBe('cancelled');
  });
});
