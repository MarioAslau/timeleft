import { availabilityLabel } from '../../domain/availability';
import type { Event, EventStatus } from '../../domain/types';

export function detailAvailability(
  event: Event,
  status: EventStatus,
): { headline: string; subline: string | null } | null {
  const availability = availabilityLabel(event, status);
  if (!availability) return null;
  if (status === 'past') return { headline: availability.label, subline: 'Bookings closed' };
  if (event.booked == null || event.capacity === 0) return { headline: availability.label, subline: null };
  return { headline: availability.label, subline: `${event.booked} of ${event.capacity} booked` };
}
