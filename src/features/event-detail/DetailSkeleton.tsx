import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '../../theme/tokens';

export function DetailSkeleton() {
  return (
    <View style={styles.wrap} testID="detail-skeleton">
      <View style={styles.header} />
      <View style={styles.line} />
      <View style={styles.block} />
      <View style={styles.block} />
      <View style={styles.block} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.headerBlock,
    padding: spacing.screenDetail,
  },
  header: {
    height: 72,
    borderRadius: radius.section,
    backgroundColor: colors.skeleton,
  },
  line: {
    height: 18,
    width: '40%',
    borderRadius: radius.input,
    backgroundColor: colors.skeleton,
  },
  block: {
    height: 88,
    borderRadius: radius.section,
    backgroundColor: colors.skeleton,
  },
});
