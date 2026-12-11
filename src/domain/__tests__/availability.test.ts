/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { availabilityLabel } from '../availability';
import { normaliseEvents } from '../normalise';
import { deriveStatus } from '../status';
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

function labelFor(id: string) {
  const event = eventById(id);
  return availabilityLabel(event, deriveStatus(event, NOW_MS));
}

describe('availability', () => {
  it('says Capacity TBC before it considers a past date', () => {
    expect(deriveStatus(eventById('evt_41'), NOW_MS)).toBe('past');
    expect(labelFor('evt_41')).toEqual({ label: 'Capacity TBC', fill: 0, tone: 'unknown' });
  });

  it('says Availability unknown when booked is null', () => {
    expect(labelFor('evt_559')).toEqual({ label: 'Availability unknown', fill: 0, tone: 'unknown' });
  });

  it('counts a past event as booked, not spots left', () => {
    const event = eventById('evt_895');
    expect(labelFor('evt_895')).toEqual({
      label: '2 of 6 booked',
      fill: 2 / 6,
      tone: 'past',
    });
    expect(event.booked).toBe(2);
  });

  it('shows Full for a clamped overbooked event and an exactly full one', () => {
    expect(eventById('evt_1128').booked).toBe(8);
    expect(labelFor('evt_1128')).toEqual({ label: 'Full', fill: 1, tone: 'ink' });
    expect(labelFor('evt_221')).toEqual({ label: 'Full', fill: 1, tone: 'ink' });
  });

  it('treats 80% booked as almost full, including 32 of 40', () => {
    const event = eventById('evt_501');
    expect(labelFor('evt_501')).toEqual({
      label: '8 left · Almost full',
      fill: (event.booked ?? 0) / event.capacity,
      tone: 'almostFull',
    });
  });

  it('says how many spots are left below 80%', () => {
    const event = eventById('evt_1197');
    expect(labelFor('evt_1197')).toEqual({
      label: '41 spots left',
      fill: (event.booked ?? 0) / event.capacity,
      tone: 'ink',
    });
  });

  it('says 1 spot left only when one remains and the event is under 80%', () => {
    const event: Event = {
      ...eventById('evt_1197'),
      booked: 3,
      capacity: 4,
    };
    expect(availabilityLabel(event, 'upcoming')).toEqual({
      label: '1 spot left',
      fill: 3 / 4,
      tone: 'ink',
    });
  });

  it('keeps a real one-left event on the almost-full row', () => {
    const event = eventById('evt_712');
    expect(event.booked).toBe(5);
    expect(event.capacity).toBe(6);
    expect(labelFor('evt_712')).toEqual({
      label: '1 left · Almost full',
      fill: 5 / 6,
      tone: 'almostFull',
    });
  });

  it('returns nothing for a cancelled event', () => {
    expect(labelFor('evt_588')).toBeNull();
  });
});
