/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { render, screen } from '@testing-library/react-native';

import { EventCard } from '../EventCard';
import { normaliseEvents } from '../../domain/normalise';
import type { Event } from '../../domain/types';
import { colors } from '../../theme/tokens';

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), 'fixtures', name), 'utf8'));
}

const NOW_MS = Date.parse((readFixture('bad-records.json') as { referenceNow: string }).referenceNow);
const events = new Map(normaliseEvents(readFixture('mobile-events.json')).events.map((event) => [event.id, event]));

function eventById(id: string): Event {
  const event = events.get(id);
  if (!event) throw new Error(`missing ${id}`);
  return event;
}

function renderCard(id: string, nowMs = NOW_MS) {
  return render(<EventCard event={eventById(id)} nowMs={nowMs} />);
}

describe('EventCard', () => {
  it('describes evt_1197 with 41 spots left and no badge', async () => {
    await renderCard('evt_1197');
    expect(screen.getByText('41 spots left')).toBeTruthy();
    expect(screen.queryByTestId('status-badge')).toBeNull();
    expect(screen.getByTestId('capacity-bar')).toHaveStyle({ backgroundColor: colors.skeleton });
    expect(screen.getByTestId('capacity-fill')).toHaveStyle({ backgroundColor: colors.ink });
    expect(screen.getByRole('button', { name: /41 of 60 spots left/ })).toBeTruthy();
    expect(
      screen.getByLabelText('Dinner, Sunday 13 December at 18:30, Chamberí, Madrid, 41 of 60 spots left'),
    ).toBeTruthy();
    expect(screen.getByRole('progressbar')).toBeTruthy();
  });

  it('shows evt_501 as almost full', async () => {
    await renderCard('evt_501');
    expect(screen.getByText('8 left · Almost full')).toBeTruthy();
    expect(screen.queryByTestId('status-badge')).toBeNull();
    expect(screen.getByTestId('capacity-fill')).toHaveStyle({ backgroundColor: colors.almostFullFill });
  });

  it('shows the clamped evt_1128 as full', async () => {
    await renderCard('evt_1128');
    expect(screen.getByText('Full')).toBeTruthy();
    const bar = screen.getByRole('progressbar');
    expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 100 });
    expect(screen.getByTestId('capacity-fill')).toHaveStyle({ backgroundColor: colors.ink });
  });

  it('shows evt_895 as a past booking', async () => {
    await renderCard('evt_895');
    expect(screen.getByText('Past')).toBeTruthy();
    expect(screen.getByText('2 of 6 booked')).toBeTruthy();
    expect(screen.getByTestId('capacity-fill')).toHaveStyle({ backgroundColor: colors.pastFill });
  });

  it('shows evt_588 as cancelled with no bar', async () => {
    await renderCard('evt_588');
    expect(screen.getByText('Cancelled')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('shows evt_559 as availability unknown', async () => {
    await renderCard('evt_559');
    expect(screen.getByText('Availability unknown')).toBeTruthy();
    expect(screen.getByTestId('capacity-bar-dashed')).toHaveStyle({ borderStyle: 'dashed' });
  });

  it('shows evt_114 as capacity TBC', async () => {
    await renderCard('evt_114');
    expect(screen.getByText('Capacity TBC')).toBeTruthy();
    expect(screen.getByTestId('capacity-bar-dashed')).toBeTruthy();
  });

  it('shows evt_113 as live during its window', async () => {
    const event = eventById('evt_113');
    await renderCard('evt_113', event.startsAtMs + 30 * 60 * 1000);
    expect(screen.getByText('Live')).toBeTruthy();
    expect(screen.queryByText('Full')).toBeNull();
    expect(screen.getByText(/\d+ spots left/)).toBeTruthy();
  });

  it('shows evt_308 as Other and almost full', async () => {
    await renderCard('evt_308');
    expect(screen.getByText('Other')).toBeTruthy();
    expect(screen.getByTestId('type-icon-calendar')).toBeTruthy();
    expect(screen.getByText('1 left · Almost full')).toBeTruthy();
  });

  it('shows evt_1170 in the next year', async () => {
    await renderCard('evt_1170');
    expect(screen.getByText(/01:00 · 2027/)).toBeTruthy();
  });
});
