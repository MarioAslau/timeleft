import type { Availability, Event, EventStatus } from './types';

const ALMOST_FULL = 0.8;

export function availabilityLabel(
  event: Pick<Event, 'booked' | 'capacity'>,
  status: EventStatus,
): Availability | null {
  if (status === 'cancelled') return null;
  if (event.capacity === 0) {
    return { label: 'Capacity TBC', fill: 0, tone: 'unknown' };
  }
  if (event.booked == null) {
    return { label: 'Availability unknown', fill: 0, tone: 'unknown' };
  }

  const booked = event.booked;
  const { capacity } = event;
  if (status === 'past') {
    return { label: `${booked} of ${capacity} booked`, fill: booked / capacity, tone: 'past' };
  }
  if (booked >= capacity) {
    return { label: 'Full', fill: 1, tone: 'ink' };
  }

  const left = capacity - booked;
  const fill = booked / capacity;
  if (fill >= ALMOST_FULL) {
    return { label: `${left} left · Almost full`, fill, tone: 'almostFull' };
  }

  const noun = left === 1 ? 'spot' : 'spots';
  return { label: `${left} ${noun} left`, fill, tone: 'ink' };
}
