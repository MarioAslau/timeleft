/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Share } from 'react-native';

import EventDetailScreen from '../app/event/[id]';
import * as time from '../src/domain/time';

const mockRouter = {
  back: jest.fn(),
  replace: jest.fn(),
  push: jest.fn(),
  canGoBack: jest.fn(() => true),
};

let mockEventId = 'evt_1197';

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useLocalSearchParams: () => ({ id: mockEventId }),
    useFocusEffect: (effect: () => void | (() => void)) => {
      React.useEffect(() => {
        const cleanup = effect();
        return typeof cleanup === 'function' ? cleanup : undefined;
      }, [effect]);
    },
    router: {
      back: () => mockRouter.back(),
      replace: (href: string) => mockRouter.replace(href),
      push: (href: string) => mockRouter.push(href),
      canGoBack: () => mockRouter.canGoBack(),
    },
    Stack: { Screen: () => null },
  };
});

jest.mock('expo-linking', () => ({
  createURL: (path: string) => `exp://127.0.0.1:8081/--${path.startsWith('/') ? path : `/${path}`}`,
}));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children, ...props }: { children?: unknown }) =>
      React.createElement(View, props, children),
  };
});

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), 'fixtures', name), 'utf8'));
}

const payload = readFixture('mobile-events.json');
const NOW_MS = Date.parse((readFixture('bad-records.json') as { referenceNow: string }).referenceNow);

function jsonResponse(body: unknown) {
  return { ok: true, json: async () => body };
}

let client = new QueryClient();

function renderDetail() {
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={client}>
      <EventDetailScreen />
    </QueryClientProvider>,
  );
}

describe('Event detail', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(jsonResponse(payload));
    global.fetch = fetchMock as typeof fetch;
    jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    mockEventId = 'evt_1197';
    mockRouter.back.mockClear();
    mockRouter.replace.mockClear();
    mockRouter.canGoBack.mockReset();
    mockRouter.canGoBack.mockReturnValue(true);
  });

  afterEach(async () => {
    await client.cancelQueries();
    client.clear();
    jest.restoreAllMocks();
  });

  it('shows evt_1197 with spots left and no ended banner', async () => {
    await renderDetail();
    expect(await screen.findByText('Sunday 13 December 2026')).toBeTruthy();
    expect(screen.getByText('18:30 Madrid time · in 2 days')).toBeTruthy();
    expect(screen.getByText('41 spots left')).toBeTruthy();
    expect(screen.getByText('19 of 60 booked')).toBeTruthy();
    expect(screen.getByText('Chamberí, Madrid')).toBeTruthy();
    expect(screen.queryByText(/This event has ended/)).toBeNull();
  });

  it('shows a past event as booked, never went', async () => {
    mockEventId = 'evt_895';
    await renderDetail();
    expect(await screen.findByText('This event has ended · Details are shown for reference.')).toBeTruthy();
    expect(screen.getByText('Past')).toBeTruthy();
    expect(screen.getByText('2 of 6 booked')).toBeTruthy();
    expect(screen.getByText('Bookings closed')).toBeTruthy();
    expect(screen.queryByText(/went/i)).toBeNull();
  });

  it('shows a skeleton before the first payload, not a missing event', async () => {
    fetchMock.mockImplementation(() => new Promise(() => undefined));
    await renderDetail();
    expect(screen.getByTestId('detail-skeleton')).toBeTruthy();
    expect(screen.queryByText('Event not found')).toBeNull();
  });

  it.each(['evt_76', 'evt_999999'])('shows Event not found for %s', async (id) => {
    mockEventId = id;
    await renderDetail();
    expect(await screen.findByText('Event not found')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Browse events' }));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });

  it('shares the same message from both buttons', async () => {
    await renderDetail();
    expect(await screen.findByText('41 spots left')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Share event' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Share with a friend' }));
    const share = Share.share as jest.Mock;
    expect(share).toHaveBeenCalledTimes(2);
    const first = share.mock.calls[0][0].message as string;
    const second = share.mock.calls[1][0].message as string;
    expect(second).toBe(first);
    expect(first).toContain('Dinner in Chamberí, Madrid · Sun 13 Dec, 18:30 Madrid time');
    expect(first).toContain('exp://127.0.0.1:8081/--/event/evt_1197');
    expect(share.mock.calls[0][0].url).toBeUndefined();
  });

  it('shows your time when the device zone differs', async () => {
    jest.spyOn(time, 'currentTimeZone').mockReturnValue('Europe/London');
    await renderDetail();
    expect(await screen.findByText('17:30 your time (London)')).toBeTruthy();
  });

  it('hides your time when the device zone matches the event', async () => {
    jest.spyOn(time, 'currentTimeZone').mockReturnValue('Europe/Madrid');
    await renderDetail();
    expect(await screen.findByText('18:30 Madrid time · in 2 days')).toBeTruthy();
    expect(screen.queryByText(/your time/)).toBeNull();
  });

  it('goes back when the stack has history, and replaces the list when it does not', async () => {
    await renderDetail();
    expect(await screen.findByText('41 spots left')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '‹ Events' }));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);

    mockRouter.canGoBack.mockReturnValue(false);
    await fireEvent.press(screen.getByRole('button', { name: '‹ Events' }));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });
});
