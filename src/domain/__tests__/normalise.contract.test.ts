/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { normaliseEvents } from '../normalise';
import type { IssueKind } from '../types';

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), 'fixtures', name), 'utf8'));
}

describe('contract', () => {
  const payload = readFixture('mobile-events.json') as unknown[];
  const result = normaliseEvents(payload);

  it('keeps 1192 of 1200 records and counts every issue kind', () => {
    expect(payload).toHaveLength(1200);
    expect(result.events).toHaveLength(1192);

    const counts = new Map<IssueKind, number>();
    for (const item of result.issues) {
      counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
    }

    expect(Object.fromEntries(counts)).toEqual({
      zone_missing: 4,
      date_missing: 3,
      id_collision: 1,
      zone_name_recovered: 2,
      city_recovered: 2,
      type_normalised: 6,
      status_missing: 7,
      overbooked_clamped: 4,
      booked_unknown: 3,
      capacity_unset: 3,
    });
    expect(counts.get('schema_invalid') ?? 0).toBe(0);
    expect(counts.get('zone_unrecoverable') ?? 0).toBe(0);
  });

  it('returns unique ids and drops evt_76', () => {
    const ids = result.events.map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain('evt_76');
  });
});
