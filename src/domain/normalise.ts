import { rawEventSchema, type RawEvent } from '../api/schema';
import type { City, DataIssue, Event, IssueKind, NormaliseResult, Zone } from './types';

export class InvalidPayloadError extends Error {
  constructor(message = 'Event payload must be an array') {
    super(message);
    this.name = 'InvalidPayloadError';
  }
}

type ZoneIndex = {
  names: Map<number, string>;
  cities: Map<number, City>;
};

function issue(kind: IssueKind, id: string, detail: string): DataIssue {
  return { kind, id, detail };
}

function completeCity(city: NonNullable<NonNullable<RawEvent['zone']>['city']> | null | undefined): City | null {
  if (
    city == null ||
    typeof city.id !== 'number' ||
    typeof city.name !== 'string' ||
    city.name.length === 0 ||
    city.country == null ||
    typeof city.country.id !== 'number' ||
    typeof city.country.name !== 'string' ||
    city.country.name.length === 0
  ) {
    return null;
  }

  return {
    id: city.id,
    name: city.name,
    country: { id: city.country.id, name: city.country.name },
  };
}

function buildZoneIndex(records: RawEvent[]): ZoneIndex {
  const names = new Map<number, string>();
  const cities = new Map<number, City>();

  for (const record of records) {
    const zone = record.zone;
    if (zone == null || typeof zone.id !== 'number') continue;

    const name = typeof zone.name === 'string' ? zone.name.trim() : '';
    if (name.length > 0 && !names.has(zone.id)) {
      names.set(zone.id, name);
    }

    const city = completeCity(zone.city);
    if (city != null && !cities.has(zone.id)) {
      cities.set(zone.id, city);
    }
  }

  return { names, cities };
}

function resolveZone(record: RawEvent, index: ZoneIndex, id: string, issues: DataIssue[]): Zone | null {
  const zone = record.zone;
  if (zone == null || typeof zone.id !== 'number') {
    issues.push(issue('zone_unrecoverable', id, 'zone id is missing'));
    return null;
  }

  let name = typeof zone.name === 'string' ? zone.name.trim() : '';
  let recoveredName = false;
  if (name.length === 0) {
    const recovered = index.names.get(zone.id);
    if (recovered == null) {
      issues.push(issue('zone_unrecoverable', id, `zone ${zone.id} has no recoverable name`));
      return null;
    }
    name = recovered;
    recoveredName = true;
  }

  let city = completeCity(zone.city);
  let recoveredCity = false;
  if (city == null) {
    const recovered = index.cities.get(zone.id);
    if (recovered == null) {
      issues.push(issue('zone_unrecoverable', id, `zone ${zone.id} has no recoverable city`));
      return null;
    }
    city = recovered;
    recoveredCity = true;
  }

  if (recoveredName) {
    issues.push(issue('zone_name_recovered', id, `zone ${zone.id}: "" -> ${name}`));
  }
  if (recoveredCity) {
    issues.push(issue('city_recovered', id, `zone ${zone.id}: city -> ${city.name}`));
  }

  return { id: zone.id, name, city };
}

function normaliseType(record: RawEvent, id: string, issues: DataIssue[]): string {
  const original = record.type;
  const trimmed = (original ?? '').trim().toLowerCase();
  const type = trimmed.length === 0 ? 'other' : trimmed;
  if (original == null || original !== type) {
    const from = original == null ? 'null' : JSON.stringify(original);
    issues.push(issue('type_normalised', id, `${from} -> ${type}`));
  }
  return type;
}

function normaliseRecord(
  record: RawEvent,
  index: ZoneIndex,
  seen: Set<string>,
  issues: DataIssue[],
): Event | null {
  const id = record.id;
  if (typeof id !== 'string' || id.length === 0) {
    issues.push(issue('schema_invalid', id ?? '', 'id is missing'));
    return null;
  }

  if (record.zone == null) {
    issues.push(issue('zone_missing', id, 'zone is null'));
    return null;
  }

  const date = record.date;
  const startsAtMs = typeof date === 'string' ? Date.parse(date) : Number.NaN;
  if (typeof date !== 'string' || Number.isNaN(startsAtMs)) {
    issues.push(issue('date_missing', id, 'date is null or unparseable'));
    return null;
  }

  if (seen.has(id)) {
    issues.push(issue('id_collision', id, 'later duplicate id dropped'));
    return null;
  }

  if (typeof record.capacity !== 'number') {
    issues.push(issue('schema_invalid', id, 'capacity is missing'));
    return null;
  }

  const zone = resolveZone(record, index, id, issues);
  if (zone == null) return null;

  const type = normaliseType(record, id, issues);

  if (record.status == null) {
    issues.push(issue('status_missing', id, 'status is null or missing'));
  }

  let booked = record.booked ?? null;
  const capacity = record.capacity;
  if (booked != null && booked > capacity) {
    issues.push(issue('overbooked_clamped', id, `${booked} -> ${capacity}`));
    booked = capacity;
  }
  if (booked == null) {
    issues.push(issue('booked_unknown', id, 'booked is null'));
  }
  if (capacity === 0) {
    issues.push(issue('capacity_unset', id, 'capacity is 0'));
  }

  seen.add(id);
  return {
    id,
    type,
    startsAtMs,
    zone,
    booked,
    capacity,
    cancelled: record.status === 'cancelled',
  };
}

export function normaliseEvents(payload: unknown): NormaliseResult {
  if (!Array.isArray(payload)) {
    throw new InvalidPayloadError();
  }

  const parsed: RawEvent[] = [];
  const issues: DataIssue[] = [];

  for (const item of payload) {
    const result = rawEventSchema.safeParse(item);
    if (!result.success) {
      const id = item != null && typeof item === 'object' && 'id' in item && typeof item.id === 'string' ? item.id : '';
      issues.push(issue('schema_invalid', id, 'record does not match RawEvent'));
      continue;
    }
    parsed.push(result.data);
  }

  const index = buildZoneIndex(parsed);
  const seen = new Set<string>();
  const events: Event[] = [];

  for (const record of parsed) {
    const event = normaliseRecord(record, index, seen, issues);
    if (event != null) events.push(event);
  }

  return { events, issues };
}
