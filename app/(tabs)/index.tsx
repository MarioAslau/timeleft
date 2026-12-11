import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useEvents } from '@/src/api/useEvents';
import { EventCard } from '@/src/components/EventCard';
import { EventsSkeleton } from '@/src/components/EventsSkeleton';
import { StateView } from '@/src/components/StateView';
import { applyFilters, DEFAULT_FILTERS, sortEvents } from '@/src/domain/filters';
import { buildIndex } from '@/src/domain/search';
import type { Event } from '@/src/domain/types';
import { colors, radius, spacing, type } from '@/src/theme/tokens';

const EMPTY_EVENTS: Event[] = [];

export default function EventsScreen() {
  const query = useEvents();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useFocusEffect(
    useCallback(() => {
      setNowMs(Date.now());
    }, []),
  );

  const events = query.data ?? EMPTY_EVENTS;
  const index = useMemo(() => buildIndex(events), [events]);
  const rows = useMemo(
    () => sortEvents(applyFilters(events, DEFAULT_FILTERS, { nowMs, index }), 'date', nowMs),
    [events, index, nowMs],
  );

  const refresh = useCallback(() => {
    setNowMs(Date.now());
    return query.refetch();
  }, [query]);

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
  } else if (rows.length === 0) {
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
        data={rows}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <EventCard event={item} nowMs={nowMs} />}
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
      <View style={styles.header}>
        <Text style={styles.title}>Events</Text>
        <TextInput
          accessibilityLabel="Search type, area or city"
          editable={!query.isPending}
          placeholder="Search type, area or city"
          placeholderTextColor={colors.inkMuted}
          style={styles.search}
          testID="search-field"
        />
      </View>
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
  header: {
    paddingHorizontal: spacing.screenList,
    paddingTop: spacing.headerBlock,
    paddingBottom: spacing.headerBlock,
    gap: spacing.headerBlock,
  },
  title: {
    color: colors.ink,
    fontSize: type.title.fontSize,
    lineHeight: type.title.lineHeight,
    fontWeight: type.title.fontWeight,
  },
  search: {
    minHeight: 44,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.ink,
    fontSize: type.body.fontSize,
    paddingHorizontal: spacing.screenList,
  },
  list: {
    paddingHorizontal: spacing.screenList,
    paddingBottom: spacing.cardGap,
  },
  separator: {
    height: spacing.cardGap,
  },
});
