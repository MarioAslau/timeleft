/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FlashList } from '@shopify/flash-list';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { FlatList } from 'react-native';

import EventsScreen from '../app/(tabs)/index';
import { applyFilters, DEFAULT_FILTERS, sortEvents } from '../src/domain/filters';
import { normaliseEvents } from '../src/domain/normalise';
import { buildIndex } from '../src/domain/search';
import { statusCounts } from '../src/domain/stats';
import { deriveStatus } from '../src/domain/status';
import type { DayRow } from '../src/domain/time';
import type { Event } from '../src/domain/types';
import { colors } from '../src/theme/tokens';

const mockPush = jest.fn();

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useFocusEffect: (effect: () => void | (() => void)) => {
      React.useEffect(() => {
        const cleanup = effect();
        return typeof cleanup === 'function' ? cleanup : undefined;
      }, [effect]);
    },
    router: {
      push: (href: string) => mockPush(href),
    },
  };
});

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
const events = normaliseEvents(payload).events;
const searchIndex = buildIndex(events);
const filterContext = { nowMs: NOW_MS, index: searchIndex };

function cardIds(): string[] {
  return screen.getAllByTestId(/^event-card-/).map((card) => String(card.props.testID));
}

function listData(): Event[] {
  const data = screen.getByTestId('events-list').props.data as DayRow<Event>[];
  return data.flatMap((row) => (row.kind === 'event' ? [row.event] : []));
}

function insideList(node: { parent?: { props?: { testID?: string }; parent?: unknown } | null } | null): boolean {
  let current: { props?: { testID?: string }; parent?: unknown } | null | undefined = node;
  while (current) {
    if (current.props?.testID === 'events-list') return true;
    current = current.parent as typeof current;
  }
  return false;
}

function jsonResponse(body: unknown) {
  return { ok: true, json: async () => body };
}

let client = new QueryClient();

function renderScreen() {
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={client}>
      <EventsScreen />
    </QueryClientProvider>,
  );
}

describe('Events screen', () => {
  const fetchMock = jest.fn();

  const pending: ((value: unknown) => void)[] = [];

  beforeEach(() => {
    fetchMock.mockReset();
    pending.length = 0;
    global.fetch = fetchMock as typeof fetch;
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockPush.mockClear();
  });

  afterEach(async () => {
    pending.splice(0).forEach((resolve) => resolve(jsonResponse([])));
    await client.cancelQueries();
    client.clear();
    jest.restoreAllMocks();
  });

  it('renders the cream background', async () => {
    fetchMock.mockImplementation(() => new Promise((resolve) => pending.push(resolve)));
    await renderScreen();

    expect(screen.getByText('Events')).toBeTruthy();
    expect(screen.getByTestId('events-screen')).toHaveStyle({ backgroundColor: colors.bg });
    expect(FlashList).toBe(FlatList);
  });

  it('shows the skeleton, then live and upcoming events soonest first', async () => {
    let finish: (body: unknown) => void = () => undefined;
    fetchMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = (body) => resolve(jsonResponse(body));
        }),
    );
    await renderScreen();
    expect(screen.getByTestId('events-skeleton')).toBeTruthy();
    expect(screen.getByTestId('search-field').props.editable).toBe(false);

    finish(payload);
    await waitFor(() => expect(cardIds().length).toBeGreaterThan(1));

    expect(screen.queryByText('2 of 6 booked')).toBeNull();
    const data = listData();
    const now = Date.now();
    expect(data.every((event) => !event.cancelled)).toBe(true);
    expect(data.every((event) => deriveStatus(event, now) !== 'past')).toBe(true);
    expect(data[0]?.startsAtMs).toBeLessThanOrEqual(data[1]?.startsAtMs ?? 0);
  });

  it('recovers from an error when Try again succeeds', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    await renderScreen();
    expect(await screen.findByText("Couldn't load events", {}, { timeout: 4000 })).toBeTruthy();

    fetchMock.mockResolvedValue(jsonResponse(payload));
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(cardIds().length).toBeGreaterThan(1));
  });

  it('shows the empty feed when the payload has no events', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));
    await renderScreen();
    expect(await screen.findByText('No events yet')).toBeTruthy();
    expect(screen.getByText('Refresh')).toBeTruthy();
  });

  it('refetches from pull to refresh', async () => {
    fetchMock.mockResolvedValue(jsonResponse(payload));
    await renderScreen();
    await waitFor(() => expect(cardIds().length).toBeGreaterThan(1));
    const calls = fetchMock.mock.calls.length;

    await act(async () => {
      screen.getByTestId('events-list').props.refreshControl.props.onRefresh();
    });
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(calls));
  });

  it('opens the detail route when a card is pressed', async () => {
    fetchMock.mockResolvedValue(jsonResponse(payload));
    await renderScreen();
    await waitFor(() => expect(cardIds().length).toBeGreaterThan(1));
    const card = screen.getAllByTestId(/^event-card-/)[0];
    if (!card) throw new Error('missing card');
    await fireEvent.press(card);
    expect(mockPush).toHaveBeenCalledWith(`/event/${String(card.props.testID).replace('event-card-', '')}`);
  });

  it('keeps the search field outside the list while typing', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    fetchMock.mockResolvedValue(jsonResponse(payload));
    await renderScreen();
    await waitFor(() => expect(cardIds().length).toBeGreaterThan(1));

    const field = screen.getByTestId('search-field');
    expect(insideList(field)).toBe(false);
    fireEvent.changeText(field, 'b');
    await waitFor(() => expect(screen.getByTestId('search-field').props.value).toBe('b'));
    expect(insideList(screen.getByTestId('search-field'))).toBe(false);
    expect(screen.getAllByPlaceholderText('Search type, area or city')).toHaveLength(1);
  });

  it('narrows the count and rows to Brixton', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    fetchMock.mockResolvedValue(jsonResponse(payload));
    await renderScreen();
    await waitFor(() => expect(cardIds().length).toBeGreaterThan(1));

    fireEvent.changeText(screen.getByTestId('search-field'), 'brixton');
    const expected = sortEvents(
      applyFilters(events, { ...DEFAULT_FILTERS, query: 'brixton' }, filterContext),
      'date',
      NOW_MS,
    );
    await waitFor(() => {
      expect(screen.getByTestId('result-count').props.children).toBe(`${expected.length} events`);
    });
    for (const card of screen.getAllByTestId(/^event-card-/)) {
      expect(String(card.props.accessibilityLabel)).toContain('Brixton');
    }
  });

  it('clears the search straight away', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    fetchMock.mockResolvedValue(jsonResponse(payload));
    await renderScreen();
    await waitFor(() => expect(cardIds().length).toBeGreaterThan(1));
    expect(screen.queryByLabelText('Clear search')).toBeNull();

    fireEvent.changeText(screen.getByTestId('search-field'), 'brixton');
    await waitFor(() => expect(screen.getByLabelText('Clear search')).toBeTruthy());
    const open = applyFilters(events, DEFAULT_FILTERS, filterContext).length;
    await fireEvent.press(screen.getByLabelText('Clear search'));
    expect(screen.getByTestId('search-field').props.value).toBe('');
    await waitFor(() => expect(screen.getByTestId('result-count').props.children).toBe(`${open} events`));
  });

  it('toggles Past and then lists past events most recent first', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    fetchMock.mockResolvedValue(jsonResponse(payload));
    await renderScreen();
    await waitFor(() => expect(cardIds().length).toBeGreaterThan(1));

    expect(screen.getByRole('button', { name: /^Past,/, selected: false })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /^Past,/ }));
    expect(screen.getByRole('button', { name: /^Past,/, selected: true })).toBeTruthy();

    const data = listData();
    const statuses = data.map((event) => deriveStatus(event, NOW_MS));
    const firstPast = statuses.indexOf('past');
    expect(firstPast).toBeGreaterThan(0);
    expect(statuses.slice(0, firstPast).every((status) => status === 'live' || status === 'upcoming')).toBe(true);
    const past = data.filter((event) => deriveStatus(event, NOW_MS) === 'past');
    expect(past.length).toBeGreaterThan(1);
    for (let index = 1; index < past.length; index += 1) {
      expect(past[index - 1]?.startsAtMs).toBeGreaterThanOrEqual(past[index]?.startsAtMs ?? 0);
    }
  });

  it('updates the tile counts when London is chosen', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    fetchMock.mockResolvedValue(jsonResponse(payload));
    await renderScreen();
    await waitFor(() => expect(cardIds().length).toBeGreaterThan(1));

    await fireEvent.press(screen.getByRole('button', { name: 'London' }));
    const counts = statusCounts(events, { ...DEFAULT_FILTERS, cityId: 11 }, filterContext);
    expect(screen.getByRole('button', { name: `Upcoming, ${counts.upcoming} events` })).toBeTruthy();
    expect(listData().every((event) => event.zone.city.id === 11)).toBe(true);
  });

  it('resets from no results when Clear filters is pressed', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    fetchMock.mockResolvedValue(jsonResponse(payload));
    await renderScreen();
    await waitFor(() => expect(cardIds().length).toBeGreaterThan(1));

    fireEvent.changeText(screen.getByTestId('search-field'), 'xyzzy');
    await waitFor(() => expect(screen.getByText('No events match these filters')).toBeTruthy());
    expect(screen.getByText('Nothing for "xyzzy". Try another spelling, or clear your filters.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Upcoming, 0 events' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Clear filters' }));
    const open = applyFilters(events, DEFAULT_FILTERS, filterContext).length;
    await waitFor(() => expect(screen.getByTestId('result-count').props.children).toBe(`${open} events`));
    expect(screen.getByTestId('search-field').props.value).toBe('');
    expect(screen.getByRole('button', { name: /^Live,/, selected: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Upcoming,/, selected: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'All cities', selected: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Date', selected: true })).toBeTruthy();
  });

  it('sticks day headers on the date sort and drops them for spots left', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    fetchMock.mockResolvedValue(jsonResponse(payload));
    await renderScreen();
    await waitFor(() => expect(cardIds().length).toBeGreaterThan(1));

    const list = screen.getByTestId('events-list');
    const data = list.props.data as DayRow<Event>[];
    expect(data.some((row) => row.kind === 'header')).toBe(true);
    expect(list.props.stickyHeaderIndices.length).toBeGreaterThan(0);
    expect(screen.getAllByText('Sun 13 Dec').length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByRole('button', { name: 'Spots left' }));
    await waitFor(() => {
      const next = screen.getByTestId('events-list').props.data as DayRow<Event>[];
      expect(next.every((row) => row.kind === 'event')).toBe(true);
    });
    expect(screen.getByTestId('events-list').props.stickyHeaderIndices).toEqual([]);
    expect(screen.queryByText('Sun 13 Dec')).toBeNull();
  });
});
