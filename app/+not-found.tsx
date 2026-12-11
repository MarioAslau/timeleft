import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, type } from '@/src/theme/tokens';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <View style={styles.container}>
        <Text style={styles.title}>{"This screen doesn't exist."}</Text>
        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>Go to home screen!</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.screenDetail,
    backgroundColor: colors.bg,
  },
  title: {
    color: colors.ink,
    fontFamily: type.cardTitle.fontFamily,
    fontSize: type.cardTitle.fontSize,
    fontWeight: type.cardTitle.fontWeight,
  },
  link: {
    marginTop: spacing.headerBlock,
    paddingVertical: spacing.headerBlock,
  },
  linkText: {
    color: colors.ink,
    fontFamily: type.bodySmall.fontFamily,
    fontSize: type.bodySmall.fontSize,
  },
});
