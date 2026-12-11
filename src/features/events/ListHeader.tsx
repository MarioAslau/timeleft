import { memo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip } from '../../components/Chip';
import { SortToggle } from '../../components/SortToggle';
import type { SortKey } from '../../domain/filters';
import type { EventStatus } from '../../domain/types';
import { colors, spacing, type } from '../../theme/tokens';
import { countLabel } from './copy';
import { StatusTiles } from './StatusTiles';

type Props = {
  counts: Record<EventStatus, number>;
  statuses: EventStatus[];
  onToggleStatus: (status: EventStatus) => void;
  types: string[];
  eventType: string | null;
  onToggleType: (eventType: string) => void;
  resultCount: number;
  sort: SortKey;
  onSort: (sort: SortKey) => void;
};

function titleCase(value: string): string {
  if (value.length === 0) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function ListHeaderComponent({
  counts,
  statuses,
  onToggleStatus,
  types,
  eventType,
  onToggleType,
  resultCount,
  sort,
  onSort,
}: Props) {
  return (
    <View style={styles.wrap}>
      <StatusTiles counts={counts} selected={statuses} onToggle={onToggleStatus} />
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.types}
      >
        <Chip label="All types" selected={eventType == null} onPress={() => eventType != null && onToggleType(eventType)} />
        {types.map((option) => (
          <Chip
            key={option}
            label={titleCase(option)}
            selected={eventType === option}
            onPress={() => onToggleType(option)}
          />
        ))}
      </ScrollView>
      <View style={styles.results}>
        <Text style={styles.count} testID="result-count">
          {countLabel(resultCount)}
        </Text>
        <SortToggle sort={sort} onChange={onSort} />
      </View>
    </View>
  );
}

export const ListHeader = memo(ListHeaderComponent);

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.headerBlock,
    paddingBottom: spacing.headerBlock,
  },
  types: {
    gap: spacing.two,
  },
  results: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.two,
  },
  count: {
    color: colors.ink,
    fontFamily: type.body.fontFamily,
    fontSize: type.body.fontSize,
    fontWeight: '600',
  },
});
