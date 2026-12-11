import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { EventStatus } from '../../domain/types';
import { countLabel } from './copy';
import { colors, radius, spacing, type } from '../../theme/tokens';

const TILES: { status: EventStatus; label: string; dot: string }[] = [
  { status: 'live', label: 'Live', dot: colors.live },
  { status: 'upcoming', label: 'Upcoming', dot: colors.upcomingDot },
  { status: 'past', label: 'Past', dot: colors.pastDot },
  { status: 'cancelled', label: 'Cancelled', dot: colors.cancelledDot },
];

type Props = {
  counts: Record<EventStatus, number>;
  selected: EventStatus[];
  onToggle: (status: EventStatus) => void;
};

export function StatusTiles({ counts, selected, onToggle }: Props) {
  return (
    <View style={styles.row}>
      {TILES.map((tile) => {
        const isSelected = selected.includes(tile.status);
        const count = counts[tile.status];
        return (
          <Pressable
            key={tile.status}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${tile.label}, ${countLabel(count)}`}
            onPress={() => onToggle(tile.status)}
            style={[styles.tile, isSelected ? styles.selected : styles.idle]}
          >
            {isSelected ? (
              <Text accessibilityElementsHidden importantForAccessibility="no" style={styles.check}>
                ✓
              </Text>
            ) : null}
            <View style={styles.nameRow}>
              <View style={[styles.dot, { backgroundColor: tile.dot }]} />
              <Text style={[styles.name, isSelected ? styles.selectedText : styles.idleText]} numberOfLines={1}>
                {tile.label}
              </Text>
            </View>
            <Text style={[styles.count, isSelected ? styles.selectedText : styles.idleText]}>{count}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.two,
  },
  tile: {
    flex: 1,
    minHeight: 64,
    borderRadius: radius.tile,
    borderWidth: 1,
    padding: spacing.two,
    justifyContent: 'space-between',
  },
  selected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  idle: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
  },
  check: {
    position: 'absolute',
    top: spacing.one,
    right: spacing.one,
    color: colors.surface,
    fontFamily: type.label.fontFamily,
    fontSize: type.label.fontSize,
    fontWeight: '700',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.one,
    paddingRight: spacing.headerBlock,
  },
  dot: {
    width: spacing.two,
    height: spacing.two,
    borderRadius: radius.chip,
  },
  name: {
    flex: 1,
    fontFamily: type.label.fontFamily,
    fontSize: type.label.fontSize,
    fontWeight: '600',
  },
  count: {
    fontFamily: type.cardTitle.fontFamily,
    fontSize: type.cardTitle.fontSize,
    fontWeight: type.cardTitle.fontWeight,
  },
  selectedText: {
    color: colors.surface,
  },
  idleText: {
    color: colors.ink,
  },
});
