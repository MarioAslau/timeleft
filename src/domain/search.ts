import Fuse from 'fuse.js';

import type { Event } from './types';

export const MAX_SCORE = 0.45;

const MARKS = /[\u0300-\u036f]/g;

type ZoneDoc = {
  zoneId: number;
  zone: string;
  city: string;
};

export type SearchIndex = {
  events: Event[];
  fuse: Fuse<ZoneDoc>;
};

export function normaliseText(value: string): string {
  return value.normalize('NFD').replace(MARKS, '').toLowerCase().trim().replace(/\s+/g, ' ');
}

export function buildIndex(events: Event[]): SearchIndex {
  const zones = new Map<number, ZoneDoc>();
  for (const event of events) {
    const zoneId = event.zone.id;
    if (zones.has(zoneId)) continue;
    zones.set(zoneId, {
      zoneId,
      zone: normaliseText(event.zone.name),
      city: normaliseText(event.zone.city.name),
    });
  }

  return {
    events,
    fuse: new Fuse([...zones.values()], {
      keys: ['zone', 'city'],
      threshold: 0.3,
      includeScore: true,
    }),
  };
}

function tokenIds(index: SearchIndex, token: string): Set<string> {
  const zoneIds = new Set<number>();
  for (const result of index.fuse.search(token)) {
    if ((result.score ?? 1) <= MAX_SCORE) zoneIds.add(result.item.zoneId);
  }

  const ids = new Set<string>();
  for (const event of index.events) {
    if (normaliseText(event.type) === token || zoneIds.has(event.zone.id)) ids.add(event.id);
  }
  return ids;
}

export function searchIds(index: SearchIndex, query: string): Set<string> | null {
  const tokens = normaliseText(query).split(' ').filter((token) => token.length > 0);
  if (tokens.length === 0) return null;

  let ids: Set<string> | null = null;
  for (const token of tokens) {
    const matched = tokenIds(index, token);
    if (ids == null) {
      ids = matched;
      continue;
    }
    for (const id of ids) {
      if (!matched.has(id)) ids.delete(id);
    }
  }
  return ids ?? new Set();
}
