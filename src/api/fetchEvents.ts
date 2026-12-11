import { normaliseEvents } from '../domain/normalise';
import type { Event } from '../domain/types';
import { reportDataIssue } from '../lib/reportDataIssue';

export const EVENTS_URL =
  'https://raw.githubusercontent.com/MarioAslau/timeleft/main/fixtures/mobile-events.json';

export async function fetchEvents(): Promise<Event[]> {
  const response = await fetch(EVENTS_URL);
  if (!response.ok) {
    throw new Error(`Events request failed (${response.status})`);
  }
  const payload: unknown = await response.json();
  const { events, issues } = normaliseEvents(payload);
  for (const issue of issues) reportDataIssue(issue);
  return events;
}
