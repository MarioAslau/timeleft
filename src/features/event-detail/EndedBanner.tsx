import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, type } from '../../theme/tokens';

export function EndedBanner() {
  return (
    <View style={styles.banner}>
      <Text style={styles.text}>This event has ended · Details are shown for reference.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.section,
    padding: spacing.screenList,
  },
  text: {
    color: colors.ink,
    fontFamily: type.body.fontFamily,
    fontSize: type.body.fontSize,
  },
});
