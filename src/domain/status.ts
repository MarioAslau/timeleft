import type { Event, EventStatus } from './types';

export const LIVE_WINDOW_MS = 2 * 60 * 60 * 1000;

export function deriveStatus(
  event: Pick<Event, 'startsAtMs' | 'cancelled'>,
  nowMs: number,
): EventStatus {
  if (event.cancelled) return 'cancelled';
  if (nowMs < event.startsAtMs) return 'upcoming';
  if (nowMs < event.startsAtMs + LIVE_WINDOW_MS) return 'live';
  return 'past';
}
