import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useEvents } from '@/src/api/useEvents';
import { StateView } from '@/src/components/StateView';
import { deriveStatus } from '@/src/domain/status';
import { currentTimeZone } from '@/src/domain/time';
import { DetailSections } from '@/src/features/event-detail/DetailSections';
import { DetailSkeleton } from '@/src/features/event-detail/DetailSkeleton';
import { shareEvent } from '@/src/lib/share';
import { colors, radius, spacing, type } from '@/src/theme/tokens';

export default function EventDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const eventId = Array.isArray(params.id) ? params.id[0] : params.id;
  const query = useEvents();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useFocusEffect(
    useCallback(() => {
      setNowMs(Date.now());
    }, []),
  );

  const event = query.data?.find((item) => item.id === eventId);
  const status = event ? deriveStatus(event, nowMs) : null;

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);

  const share = useCallback(() => {
    if (!event) return;
    void shareEvent(event, nowMs);
  }, [event, nowMs]);

  let body;
  if (query.isPending && query.data == null) {
    body = <DetailSkeleton />;
  } else if (query.isError && query.data == null) {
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
  } else if (!event || !status) {
    body = (
      <StateView
        title="Event not found"
        body="This link may be out of date, or the event is no longer listed."
        action="Browse events"
        tone="primary"
        symbol="questionmark.circle"
        onPress={() => router.replace('/')}
      />
    );
  } else {
    body = (
      <ScrollView contentContainerStyle={styles.scroll}>
        <DetailSections event={event} status={status} nowMs={nowMs} deviceTimeZone={currentTimeZone()} />
      </ScrollView>
    );
  }

  return (
    <SafeAreaView testID="event-detail" style={styles.screen} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="‹ Events" onPress={goBack}>
          <Text style={styles.back}>‹ Events</Text>
        </Pressable>
        {event ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Share event" onPress={share} style={styles.shareIcon}>
            <SymbolView
              name={{ ios: 'square.and.arrow.up' }}
              size={20}
              tintColor={colors.ink}
              fallback={<Text style={styles.shareFallback}>↑</Text>}
            />
          </Pressable>
        ) : null}
      </View>
      {body}
      {event ? (
        <Pressable accessibilityRole="button" onPress={share} style={styles.shareButton}>
          <Text style={styles.shareLabel}>Share with a friend</Text>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    minHeight: 44,
    paddingHorizontal: spacing.screenDetail,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    color: colors.ink,
    fontFamily: type.body.fontFamily,
    fontSize: type.body.fontSize,
    fontWeight: '600',
  },
  shareIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareFallback: {
    color: colors.ink,
    fontFamily: type.cardTitle.fontFamily,
    fontSize: type.cardTitle.fontSize,
  },
  scroll: {
    paddingBottom: spacing.screenDetail,
  },
  shareButton: {
    minHeight: 44,
    marginHorizontal: spacing.screenDetail,
    marginBottom: spacing.headerBlock,
    borderRadius: radius.button,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareLabel: {
    color: colors.surface,
    fontFamily: type.bodySmall.fontFamily,
    fontSize: type.bodySmall.fontSize,
    fontWeight: '600',
  },
});
