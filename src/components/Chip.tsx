import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing, type } from '../theme/tokens';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

export function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.chip, selected ? styles.selected : styles.idle]}
    >
      <Text style={[styles.label, selected ? styles.selectedLabel : styles.idleLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.screenList,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  selected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  idle: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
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
