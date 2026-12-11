import { FlashList } from '@shopify/flash-list';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useEvents } from '@/src/api/useEvents';
import { EventCard } from '@/src/components/EventCard';
import { EventsSkeleton } from '@/src/components/EventsSkeleton';
import { StateView } from '@/src/components/StateView';
import { applyFilters, sortEvents, type SortKey } from '@/src/domain/filters';
import { buildIndex } from '@/src/domain/search';
import { cityOptions, statusCounts, typeOptions } from '@/src/domain/stats';
import { withDayHeaders } from '@/src/domain/time';
import type { Event, EventStatus } from '@/src/domain/types';
import { noResultsBody } from '@/src/features/events/copy';
import { DayHeader } from '@/src/features/events/DayHeader';
import { FixedHeader } from '@/src/features/events/FixedHeader';
import { ListHeader } from '@/src/features/events/ListHeader';
import { useEventFilters } from '@/src/features/events/useEventFilters';
import { useDebouncedValue } from '@/src/lib/useDebouncedValue';
import { colors, spacing } from '@/src/theme/tokens';

const EMPTY_EVENTS: Event[] = [];
const SEARCH_DELAY_MS = 200;

export default function EventsScreen() {
  const query = useEvents();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [state, dispatch] = useEventFilters();
  const [text, setText] = useState('');
  const debounced = useDebouncedValue(text, SEARCH_DELAY_MS);

  useFocusEffect(
    useCallback(() => {
      setNowMs(Date.now());
    }, []),
  );

  useEffect(() => {
    dispatch({ type: 'setQuery', query: debounced });
  }, [debounced, dispatch]);

  const events = query.data ?? EMPTY_EVENTS;
  const index = useMemo(() => buildIndex(events), [events]);
  const context = useMemo(() => ({ nowMs, index }), [nowMs, index]);
  const rows = useMemo(
    () => sortEvents(applyFilters(events, state, context), state.sort, nowMs),
    [events, state, context, nowMs],
  );
  const counts = useMemo(() => statusCounts(events, state, context), [events, state, context]);
  const types = useMemo(() => typeOptions(events), [events]);
  const cities = useMemo(() => cityOptions(events), [events]);
  const cityName = cities.find((city) => city.id === state.cityId)?.name ?? null;
  const listRows = useMemo(() => {
    if (state.sort !== 'date') {
      return rows.map((event) => ({ kind: 'event' as const, event }));
    }
    return withDayHeaders(rows, nowMs);
  }, [rows, state.sort, nowMs]);
  const stickyHeaderIndices = useMemo(
    () => listRows.flatMap((row, index) => (row.kind === 'header' ? [index] : [])),
    [listRows],
  );

  const refresh = useCallback(() => {
    setNowMs(Date.now());
    return query.refetch();
  }, [query]);

  const changeQuery = useCallback((value: string) => setText(value), []);
  const clearQuery = useCallback(() => {
    setText('');
    dispatch({ type: 'setQuery', query: '' });
  }, [dispatch]);
  const selectCity = useCallback((cityId: number | null) => {
    dispatch({ type: 'setCity', cityId });
  }, [dispatch]);
  const toggleStatus = useCallback((status: EventStatus) => {
    dispatch({ type: 'toggleStatus', status });
  }, [dispatch]);
  const toggleType = useCallback((eventType: string) => {
    dispatch({ type: 'toggleType', eventType });
  }, [dispatch]);
  const changeSort = useCallback((sort: SortKey) => {
    dispatch({ type: 'setSort', sort });
  }, [dispatch]);
  const clearFilters = useCallback(() => {
    setText('');
    dispatch({ type: 'clear' });
  }, [dispatch]);

  const header = useMemo(
    () => (
      <ListHeader
        counts={counts}
        statuses={state.statuses}
        onToggleStatus={toggleStatus}
        types={types}
        eventType={state.type}
        onToggleType={toggleType}
        resultCount={rows.length}
        sort={state.sort}
        onSort={changeSort}
      />
    ),
    [counts, state.statuses, state.type, state.sort, toggleStatus, types, toggleType, rows.length, changeSort],
  );

  let body;
  if (query.isPending) {
    body = <EventsSkeleton />;
  } else if (query.isError) {
    body = (
      <StateView
        title="Couldn't load events"
        body="Check your connection and try again."
        action="Try again"
        tone="primary"
        symbol="exclamationmark.triangle"
        onPress={() => {
          void query.refetch();
        }}
      />
    );
  } else if (events.length === 0) {
    body = (
      <StateView
        title="No events yet"
        body="New events are added every week. Pull down to refresh, or check back soon."
        action="Refresh"
        tone="secondary"
        symbol="calendar"
        onPress={() => {
          void refresh();
        }}
      />
    );
  } else {
    body = (
      <FlashList
        testID="events-list"
        data={listRows}
        keyExtractor={(item) => (item.kind === 'header' ? item.key : item.event.id)}
        getItemType={(item) => item.kind}
        stickyHeaderIndices={stickyHeaderIndices}
        renderItem={({ item }) =>
          item.kind === 'header' ? (
            <DayHeader title={item.title} />
          ) : (
            <EventCard event={item.event} nowMs={nowMs} onPress={() => router.push(`/event/${item.event.id}`)} />
          )
        }
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header}
        ListEmptyComponent={
          <StateView
            title="No events match these filters"
            body={noResultsBody(state.query, cityName)}
            action="Clear filters"
            tone="secondary"
            symbol="magnifyingglass"
            onPress={clearFilters}
          />
        }
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={Separator}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isPending}
            onRefresh={() => {
              void refresh();
            }}
            tintColor={colors.ink}
            colors={[colors.ink]}
          />
        }
      />
    );
  }

  return (
    <SafeAreaView testID="events-screen" style={styles.screen} edges={['top']}>
      <FixedHeader
        query={text}
        editable={!query.isPending}
        onChangeQuery={changeQuery}
        onClearQuery={clearQuery}
        cities={query.isPending ? [] : cities}
        cityId={state.cityId}
        onSelectCity={selectCity}
      />
      {body}
    </SafeAreaView>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  list: {
    paddingHorizontal: spacing.screenList,
    paddingBottom: spacing.cardGap,
  },
  separator: {
    height: spacing.cardGap,
  },
});
