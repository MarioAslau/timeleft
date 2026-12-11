import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { SortKey } from '../domain/filters';
import { colors, radius, spacing, type } from '../theme/tokens';

const SEGMENTS: { key: SortKey; label: string }[] = [
  { key: 'date', label: 'Date' },
  { key: 'spots', label: 'Spots left' },
];

type Props = {
  sort: SortKey;
  onChange: (sort: SortKey) => void;
};

export function SortToggle({ sort, onChange }: Props) {
  return (
    <View style={styles.track}>
      {SEGMENTS.map((segment) => {
        const selected = sort === segment.key;
        return (
          <Pressable
            key={segment.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={segment.label}
            onPress={() => onChange(segment.key)}
            style={[styles.segment, selected && styles.selected]}
          >
            <Text style={[styles.label, selected ? styles.selectedLabel : styles.idleLabel]}>{segment.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.chip,
    padding: spacing.one,
  },
  segment: {
    minHeight: 44,
    paddingHorizontal: spacing.headerBlock,
    borderRadius: radius.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: colors.ink,
  },
  label: {
    fontFamily: type.bodySmall.fontFamily,
    fontSize: type.bodySmall.fontSize,
    fontWeight: '600',
  },
  selectedLabel: {
    color: colors.surface,
  },
  idleLabel: {
    color: colors.ink,
  },
});
