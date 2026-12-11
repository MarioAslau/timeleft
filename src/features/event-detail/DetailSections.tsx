import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import { CapacityBar } from '../../components/CapacityBar';
import { StatusBadge } from '../../components/StatusBadge';
import { availabilityLabel } from '../../domain/availability';
import { formatDetailDate, formatDetailTime, formatYourTime } from '../../domain/time';
import type { Event, EventStatus } from '../../domain/types';
import { colors, radius, spacing, type } from '../../theme/tokens';
import { detailAvailability } from './copy';
import { EndedBanner } from './EndedBanner';

const DETAIL_BAR_HEIGHT = 8;

const TYPE_SYMBOLS: Record<string, SFSymbol> = {
  dinner: 'fork.knife',
  drink: 'wineglass',
  run: 'figure.run',
  brunch: 'cup.and.saucer',
  other: 'calendar',
};

type Props = {
  event: Event;
  status: EventStatus;
  nowMs: number;
  deviceTimeZone: string;
};

function titleWord(value: string): string {
  if (value.length === 0) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function DetailSections({ event, status, nowMs, deviceTimeZone }: Props) {
  const yours = formatYourTime(event, deviceTimeZone);
  const availability = detailAvailability(event, status);
  const bar = availabilityLabel(event, status);
  const symbol = TYPE_SYMBOLS[event.type] ?? TYPE_SYMBOLS.other;
  const title = titleWord(event.type);

  return (
    <View style={styles.wrap}>
      {status === 'past' ? <EndedBanner /> : null}
      <View style={styles.header}>
        <View style={styles.icon}>
          <SymbolView
            name={{ ios: symbol }}
            size={22}
            tintColor={colors.ink}
            fallback={<Text style={styles.fallback}>{title.charAt(0)}</Text>}
          />
        </View>
        <View style={styles.heading}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{title}</Text>
            <StatusBadge status={status} />
          </View>
          <Text style={styles.place}>
            {event.zone.name}, {event.zone.city.name}
          </Text>
        </View>
      </View>
      <View style={styles.section}>
        <Text style={styles.label}>When</Text>
        <Text style={styles.body}>{formatDetailDate(event)}</Text>
        <Text style={styles.sub}>{formatDetailTime(event, nowMs)}</Text>
        {yours ? <Text style={styles.sub}>{yours}</Text> : null}
      </View>
      <View style={styles.section}>
        <Text style={styles.label}>Where</Text>
        <Text style={styles.body}>{event.zone.name}</Text>
        <Text style={styles.sub}>
          {event.zone.city.name}, {event.zone.city.country.name}
        </Text>
      </View>
      {availability && bar ? (
        <View style={styles.section}>
          <Text style={styles.label}>Availability</Text>
          <Text style={styles.headline}>{availability.headline}</Text>
          <CapacityBar fill={bar.fill} tone={bar.tone} label={bar.label} height={DETAIL_BAR_HEIGHT} />
          {availability.subline ? <Text style={styles.sub}>{availability.subline}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.screenDetail,
    padding: spacing.screenDetail,
  },
  header: {
    flexDirection: 'row',
    gap: spacing.headerBlock,
    alignItems: 'center',
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.tile,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    color: colors.ink,
    fontFamily: type.cardTitle.fontFamily,
    fontSize: type.cardTitle.fontSize,
    fontWeight: type.cardTitle.fontWeight,
  },
  heading: {
    flex: 1,
    gap: spacing.one,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
  },
  title: {
    color: colors.ink,
    fontFamily: type.cardTitle.fontFamily,
    fontSize: type.cardTitle.fontSize,
    fontWeight: type.cardTitle.fontWeight,
  },
  place: {
    color: colors.inkMuted,
    fontFamily: type.body.fontFamily,
    fontSize: type.body.fontSize,
  },
  section: {
    gap: spacing.two,
  },
  label: {
    color: colors.inkSubtle,
    fontFamily: type.sectionLabel.fontFamily,
    fontSize: type.sectionLabel.fontSize,
    fontWeight: type.sectionLabel.fontWeight,
    letterSpacing: type.sectionLabel.letterSpacing,
    textTransform: type.sectionLabel.textTransform,
  },
  body: {
    color: colors.ink,
    fontFamily: type.body.fontFamily,
    fontSize: type.body.fontSize,
  },
  headline: {
    color: colors.ink,
    fontFamily: type.title.fontFamily,
    fontSize: type.title.fontSize,
    lineHeight: type.title.lineHeight,
    fontWeight: type.title.fontWeight,
  },
  sub: {
    color: colors.inkMuted,
    fontFamily: type.body.fontFamily,
    fontSize: type.body.fontSize,
  },
});
