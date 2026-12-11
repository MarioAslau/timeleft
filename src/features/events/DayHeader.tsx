import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, type } from '../../theme/tokens';

type Props = {
  title: string;
};

export function DayHeader({ title }: Props) {
  return (
    <View accessibilityRole="header" style={styles.header}>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.bg,
    paddingTop: spacing.headerBlock,
    paddingBottom: spacing.two,
  },
  title: {
    color: colors.ink,
    fontFamily: type.cardTitle.fontFamily,
    fontSize: type.cardTitle.fontSize,
    fontWeight: type.cardTitle.fontWeight,
  },
});
