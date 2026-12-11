export type EventStatus = 'live' | 'upcoming' | 'past' | 'cancelled';

export type AvailabilityTone = 'ink' | 'almostFull' | 'past' | 'unknown';

export type Availability = {
  label: string;
  fill: number;
  tone: AvailabilityTone;
};

export type Country = {
  id: number;
  name: string;
};

export type City = {
  id: number;
  name: string;
  country: Country;
};

export type Zone = {
  id: number;
  name: string;
  city: City;
};

export type Event = {
  id: string;
  type: string;
  startsAtMs: number;
  zone: Zone;
  booked: number | null;
  capacity: number;
  cancelled: boolean;
};

export type IssueKind =
  | 'schema_invalid'
  | 'zone_missing'
  | 'date_missing'
  | 'id_collision'
  | 'zone_name_recovered'
  | 'city_recovered'
  | 'zone_unrecoverable'
  | 'type_normalised'
  | 'status_missing'
  | 'overbooked_clamped'
  | 'booked_unknown'
  | 'capacity_unset';

export type DataIssue = {
  kind: IssueKind;
  id: string;
  detail: string;
};

export type NormaliseResult = {
  events: Event[];
  issues: DataIssue[];
};
