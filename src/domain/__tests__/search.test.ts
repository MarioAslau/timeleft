/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { normaliseEvents } from '../normalise';
import { buildIndex, normaliseText, searchIds } from '../search';
import type { Event } from '../types';

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), 'fixtures', name), 'utf8'));
}

const events = normaliseEvents(readFixture('mobile-events.json')).events;
const index = buildIndex(events);

function idsFor(query: string): string[] {
  return [...(searchIds(index, query) ?? new Set<string>())].sort();
}

function idsWhere(match: (event: Event) => boolean): string[] {
  return events.filter(match).map((event) => event.id).sort();
}

describe('normaliseText', () => {
  it('strips accents and extra space', () => {
    expect(normaliseText('Malasaña')).toBe('malasana');
    expect(normaliseText(' Zürich ')).toBe('zurich');
    expect(normaliseText('Zürich · Malasaña')).toBe('zurich · malasana');
  });
});

describe('search', () => {
  it('matches run as a whole word and excludes brunch', () => {
    const ids = idsFor('run');
    expect(ids).toEqual(idsWhere((event) => event.type === 'run'));
    expect(events.filter((event) => ids.includes(event.id)).some((event) => event.type === 'brunch')).toBe(false);
  });

  it('matches malasana and zurich without accents', () => {
    expect(idsFor('malasana')).toEqual(idsWhere((event) => event.zone.name === 'Malasaña'));
    expect(idsFor('zurich')).toEqual(idsWhere((event) => event.zone.city.name === 'Zürich'));
  });

  it('matches the montmatre typo to Montmartre only', () => {
    expect(idsFor('montmatre')).toEqual(idsWhere((event) => event.zone.name === 'Montmartre'));
  });

  it('matches both Sohos and never Shoreditch', () => {
    const ids = idsFor('soho');
    expect(ids).toEqual(idsWhere((event) => event.zone.name === 'Soho'));
    expect(events.filter((event) => ids.includes(event.id)).some((event) => event.zone.name === 'Shoreditch')).toBe(false);
  });

  it('requires every token, so dinner paris is only dinners in Paris', () => {
    expect(idsFor('dinner paris')).toEqual(
      idsWhere((event) => event.type === 'dinner' && event.zone.city.id === 1),
    );
  });

  it('returns null for an empty query and an empty set when nothing matches', () => {
    expect(searchIds(index, '')).toBeNull();
    expect(searchIds(index, '   ')).toBeNull();
    expect(searchIds(index, 'xyzzy')).toEqual(new Set());
  });
});
