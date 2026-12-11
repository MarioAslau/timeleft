/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FlashList } from '@shopify/flash-list';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { FlatList } from 'react-native';

import EventsScreen from '../app/(tabs)/index';
import { normaliseEvents } from '../src/domain/normalise';
import { colors } from '../src/theme/tokens';

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useFocusEffect: (effect: () => void | (() => void)) => {
      React.useEffect(() => {
        const cleanup = effect();
        return typeof cleanup === 'function' ? cleanup : undefined;
      }, [effect]);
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
    await waitFor(() => expect(screen.getAllByRole('button').length).toBeGreaterThan(1));

    expect(screen.queryByText('2 of 6 booked')).toBeNull();
    expect(screen.queryByText('Cancelled')).toBeNull();
    const ids = screen
      .getAllByRole('button')
      .map((card) => String(card.props.testID ?? '').replace('event-card-', ''))
      .filter((id) => id.startsWith('evt_'));
    const byId = new Map(normaliseEvents(payload).events.map((event) => [event.id, event.startsAtMs]));
    expect(byId.get(ids[0] ?? '')).toBeLessThanOrEqual(byId.get(ids[1] ?? '') ?? 0);
  });

  it('recovers from an error when Try again succeeds', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    await renderScreen();
    expect(await screen.findByText("Couldn't load events", {}, { timeout: 4000 })).toBeTruthy();

    fetchMock.mockResolvedValue(jsonResponse(payload));
    fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getAllByRole('button').length).toBeGreaterThan(1));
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
    await waitFor(() => expect(screen.getAllByRole('button').length).toBeGreaterThan(1));
    const calls = fetchMock.mock.calls.length;

    await act(async () => {
      screen.getByTestId('events-list').props.refreshControl.props.onRefresh();
    });
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(calls));
  });
});
