import { LIVE_WINDOW_MS } from './status';
import type { Event } from './types';

export const CITY_TIMEZONES: Record<number, string> = {
  1: 'Europe/Paris',
  2: 'Europe/Paris',
  3: 'Europe/Madrid',
  4: 'Europe/Madrid',
  5: 'America/Sao_Paulo',
  6: 'America/Manaus',
  7: 'America/New_York',
  8: 'America/Los_Angeles',
  9: 'Europe/Warsaw',
  10: 'Europe/Zurich',
  11: 'Europe/London',
  12: 'Asia/Bangkok',
  13: 'Australia/Melbourne',
  14: 'Europe/Lisbon',
};

const WEEKDAY_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;
const WEEKDAY_TITLE = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;
const MONTH_TITLE = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const MONTH_SHORT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;
const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  weekday: number;
  hour: number;
  minute: number;
};

type TimedEvent = Pick<Event, 'startsAtMs' | 'zone'>;

const formatters = new Map<string, Intl.DateTimeFormat>();

export function timeZoneFor(cityId: number): string | null {
  return CITY_TIMEZONES[cityId] ?? null;
}

function formatter(timeZone: string): Intl.DateTimeFormat {
  const cached = formatters.get(timeZone);
  if (cached) return cached;

  const created = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  formatters.set(timeZone, created);
  return created;
}

function zonedParts(ms: number, timeZone: string): ZonedParts {
  const parts = formatter(timeZone).formatToParts(new Date(ms));
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = part.value;
  }

  const year = Number(values.year);
  const month = Number(values.month);
  const day = Number(values.day);
  let hour = Number(values.hour);
  if (hour === 24) hour = 0;

  return {
    year,
    month,
    day,
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
    hour,
    minute: Number(values.minute),
  };
}

function zoneOf(event: TimedEvent): { timeZone: string; utc: boolean } {
  const timeZone = timeZoneFor(event.zone.city.id);
  return { timeZone: timeZone ?? 'UTC', utc: timeZone == null };
}

function clock(parts: ZonedParts): string {
  const hour = String(parts.hour).padStart(2, '0');
  const minute = String(parts.minute).padStart(2, '0');
  return `${hour}:${minute}`;
}

function calendarDay(parts: ZonedParts): number {
  return Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / DAY_MS);
}

function quantity(count: number, unit: string, future: boolean): string {
  const word = count === 1 ? unit : `${unit}s`;
  return future ? `in ${count} ${word}` : `${count} ${word} ago`;
}

export function formatDateBlock(event: TimedEvent): { weekday: string; day: string; month: string } {
  const { timeZone } = zoneOf(event);
  const parts = zonedParts(event.startsAtMs, timeZone);
  return {
    weekday: WEEKDAY_SHORT[parts.weekday] ?? 'SUN',
    day: String(parts.day),
    month: MONTH_SHORT[parts.month - 1] ?? 'JAN',
  };
}

export function formatCardTime(event: TimedEvent, nowMs: number): string {
  const { timeZone, utc } = zoneOf(event);
  const parts = zonedParts(event.startsAtMs, timeZone);
  const now = zonedParts(nowMs, timeZone);
  const time = parts.year === now.year ? clock(parts) : `${clock(parts)} · ${parts.year}`;
  return utc ? `${time} UTC` : time;
}

export function formatDetailDate(event: TimedEvent): string {
  const { timeZone } = zoneOf(event);
  const parts = zonedParts(event.startsAtMs, timeZone);
  const weekday = WEEKDAY_LONG[parts.weekday];
  const month = MONTH_LONG[parts.month - 1];
  return `${weekday} ${parts.day} ${month} ${parts.year}`;
}

export function relativeDay(event: TimedEvent, nowMs: number): string {
  const start = event.startsAtMs;
  if (nowMs >= start && nowMs < start + LIVE_WINDOW_MS) return 'today';

  const { timeZone } = zoneOf(event);
  const diff = calendarDay(zonedParts(start, timeZone)) - calendarDay(zonedParts(nowMs, timeZone));
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff === -1) return 'yesterday';

  const future = diff > 0;
  const days = Math.abs(diff);
  if (days <= 6) return quantity(days, 'day', future);
  if (days <= 34) return quantity(Math.floor(days / 7), 'week', future);
  if (days < 365) return quantity(Math.floor(days / 30), 'month', future);
  return quantity(Math.floor(days / 365), 'year', future);
}

export function formatDetailTime(event: TimedEvent, nowMs: number): string {
  const { timeZone, utc } = zoneOf(event);
  const time = clock(zonedParts(event.startsAtMs, timeZone));
  const place = utc ? 'UTC' : `${event.zone.city.name} time`;
  return `${time} ${place} · ${relativeDay(event, nowMs)}`;
}

export function currentTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

function placeName(timeZone: string): string {
  const city = timeZone.split('/').pop() ?? timeZone;
  return city.replaceAll('_', ' ');
}

export function formatYourTime(event: TimedEvent, deviceTimeZone: string): string | null {
  const { timeZone } = zoneOf(event);
  if (deviceTimeZone === timeZone) return null;
  const time = clock(zonedParts(event.startsAtMs, deviceTimeZone));
  return `${time} your time (${placeName(deviceTimeZone)})`;
}

export function dayHeading(event: TimedEvent, nowMs: number): string {
  const { timeZone } = zoneOf(event);
  const start = zonedParts(event.startsAtMs, timeZone);
  const diff = calendarDay(start) - calendarDay(zonedParts(nowMs, timeZone));
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  const weekday = WEEKDAY_TITLE[start.weekday] ?? 'Sun';
  const month = MONTH_TITLE[start.month - 1] ?? 'Jan';
  return `${weekday} ${start.day} ${month}`;
}

export type DayRow<T> = { kind: 'header'; key: string; title: string } | { kind: 'event'; event: T };

export function withDayHeaders<T extends TimedEvent>(events: readonly T[], nowMs: number): DayRow<T>[] {
  const rows: DayRow<T>[] = [];
  let previous: string | null = null;
  for (const event of events) {
    const title = dayHeading(event, nowMs);
    if (title !== previous) {
      rows.push({ kind: 'header', key: `day-${rows.length}`, title });
      previous = title;
    }
    rows.push({ kind: 'event', event });
  }
  return rows;
}
