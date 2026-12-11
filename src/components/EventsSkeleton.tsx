import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '../theme/tokens';

export function EventsSkeleton() {
  return (
    <View style={styles.wrap} testID="events-skeleton">
      <View style={styles.tiles}>
        {Array.from({ length: 4 }, (_, index) => (
          <View key={index} style={styles.tile} />
        ))}
      </View>
      <View style={styles.chips}>
        {Array.from({ length: 4 }, (_, index) => (
          <View key={index} style={styles.chip} />
        ))}
      </View>
      {Array.from({ length: 5 }, (_, index) => (
        <View key={index} style={styles.card} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.screenList,
    gap: spacing.cardGap,
  },
  tiles: {
    flexDirection: 'row',
    gap: spacing.two,
  },
  tile: {
    flex: 1,
    height: 64,
    borderRadius: radius.tile,
    backgroundColor: colors.skeleton,
  },
  chips: {
    flexDirection: 'row',
    gap: spacing.two,
  },
  chip: {
    width: 72,
    height: 32,
    borderRadius: radius.chip,
    backgroundColor: colors.skeleton,
  },
  card: {
    height: 96,
    borderRadius: radius.card,
    backgroundColor: colors.skeleton,
  },
});
