import { SymbolView } from 'expo-symbols';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import { availabilityLabel } from '../domain/availability';
import { deriveStatus } from '../domain/status';
import { formatCardTime, formatDateBlock, formatDetailDate } from '../domain/time';
import type { Availability, Event } from '../domain/types';
import { colors, radius, spacing, type } from '../theme/tokens';
import { CapacityBar } from './CapacityBar';
import { StatusBadge } from './StatusBadge';

const TYPE_SYMBOLS: Record<string, SFSymbol> = {
  dinner: 'fork.knife',
  drink: 'wineglass',
  run: 'figure.run',
  brunch: 'cup.and.saucer',
  other: 'calendar',
};

type Props = {
  event: Event;
  nowMs: number;
  onPress?: () => void;
};

function titleCase(value: string): string {
  if (value.length === 0) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function accessibilityDetail(event: Event, availability: Availability): string {
  if (/^\d+ spots? left$/.test(availability.label) && event.booked != null) {
    const left = event.capacity - event.booked;
    return `${left} of ${event.capacity} spots left`;
  }
  return availability.label;
}

export function eventCardLabel(event: Event, nowMs: number): string {
  const date = formatDetailDate(event).replace(/ \d{4}$/, '');
  const clock = formatCardTime(event, nowMs).match(/\d{2}:\d{2}/)?.[0] ?? '';
  const head = `${titleCase(event.type)}, ${date} at ${clock}, ${event.zone.name}, ${event.zone.city.name}`;
  const availability = availabilityLabel(event, deriveStatus(event, nowMs));
  if (!availability) return head;
  return `${head}, ${accessibilityDetail(event, availability)}`;
}

function EventCardComponent({ event, nowMs, onPress }: Props) {
  const status = deriveStatus(event, nowMs);
  const availability = availabilityLabel(event, status);
  const block = formatDateBlock(event);
  const title = titleCase(event.type);
  const symbol = TYPE_SYMBOLS[event.type] ?? TYPE_SYMBOLS.other;

  return (
    <Pressable accessible={false} onPress={onPress} style={styles.card}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.date}
      >
        <Text style={styles.weekday}>{block.weekday}</Text>
        <Text style={styles.day}>{block.day}</Text>
        <Text style={styles.month}>{block.month}</Text>
      </View>
      <View style={styles.body}>
        <View
          accessible
          accessibilityRole="button"
          accessibilityLabel={eventCardLabel(event, nowMs)}
          style={styles.copy}
          testID={`event-card-${event.id}`}
        >
          <View style={styles.titleRow}>
            <View style={styles.icon} testID={`type-icon-${symbol}`}>
              <SymbolView
                name={{ ios: symbol }}
                size={18}
                tintColor={colors.ink}
                fallback={<Text style={styles.fallback}>{title.charAt(0)}</Text>}
              />
            </View>
            <Text style={styles.title}>{title}</Text>
            <StatusBadge status={status} />
          </View>
          <Text style={styles.meta}>
            {formatCardTime(event, nowMs)} · {event.zone.name}, {event.zone.city.name}
          </Text>
          {availability ? (
            <Text style={[styles.availability, availability.tone === 'almostFull' && styles.almostFull]}>
              {availability.label}
            </Text>
          ) : null}
        </View>
        {availability ? (
          <CapacityBar fill={availability.fill} tone={availability.tone} label={availability.label} />
        ) : null}
      </View>
    </Pressable>
  );
}

export const EventCard = memo(EventCardComponent);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.headerBlock,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.screenList,
  },
  date: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.input,
    paddingVertical: spacing.two,
  },
  weekday: {
    color: colors.inkMuted,
    fontFamily: type.sectionLabel.fontFamily,
    fontSize: type.sectionLabel.fontSize,
    fontWeight: type.sectionLabel.fontWeight,
    letterSpacing: type.sectionLabel.letterSpacing,
  },
  day: {
    color: colors.ink,
    fontFamily: type.cardTitle.fontFamily,
    fontSize: type.cardTitle.fontSize,
    fontWeight: type.cardTitle.fontWeight,
  },
  month: {
    color: colors.inkMuted,
    fontFamily: type.label.fontFamily,
    fontSize: type.label.fontSize,
  },
  body: {
    flex: 1,
    gap: spacing.two,
  },
  copy: {
    gap: spacing.two,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
  },
  icon: {
    width: 28,
    height: 28,
    borderRadius: radius.input,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    color: colors.ink,
    fontFamily: type.label.fontFamily,
    fontSize: type.label.fontSize,
    fontWeight: '600',
  },
  title: {
    flex: 1,
    color: colors.ink,
    fontFamily: type.cardTitle.fontFamily,
    fontSize: type.cardTitle.fontSize,
    fontWeight: type.cardTitle.fontWeight,
  },
  meta: {
    color: colors.inkMuted,
    fontFamily: type.bodySmall.fontFamily,
    fontSize: type.bodySmall.fontSize,
  },
  availability: {
    color: colors.inkSubtle,
    fontFamily: type.caption.fontFamily,
    fontSize: type.caption.fontSize,
  },
  almostFull: {
    color: colors.almostFullText,
  },
});
