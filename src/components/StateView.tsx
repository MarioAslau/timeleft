import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import { colors, radius, spacing, type } from '../theme/tokens';

type Props = {
  title: string;
  body: string;
  action: string;
  tone: 'primary' | 'secondary';
  symbol: SFSymbol;
  onPress: () => void;
};

export function StateView({ title, body, action, tone, symbol, onPress }: Props) {
  const primary = tone === 'primary';
  return (
    <View style={styles.wrap}>
      <View style={styles.icon}>
        <SymbolView
          name={{ ios: symbol }}
          size={22}
          tintColor={colors.ink}
          fallback={<Text style={styles.fallback}>{primary ? '!' : '·'}</Text>}
        />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={[styles.button, primary ? styles.primary : styles.secondary]}
      >
        <Text style={[styles.action, primary ? styles.primaryText : styles.secondaryText]}>{action}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.screenDetail,
    gap: spacing.headerBlock,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.tile,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    color: colors.ink,
    fontFamily: type.cardTitle.fontFamily,
    fontSize: type.cardTitle.fontSize,
    fontWeight: type.cardTitle.fontWeight,
  },
  title: {
    color: colors.ink,
    fontFamily: type.cardTitle.fontFamily,
    fontSize: type.cardTitle.fontSize,
    fontWeight: type.cardTitle.fontWeight,
    textAlign: 'center',
  },
  body: {
    color: colors.inkMuted,
    fontFamily: type.body.fontFamily,
    fontSize: type.body.fontSize,
    textAlign: 'center',
  },
  button: {
    minHeight: 44,
    borderRadius: radius.button,
    paddingHorizontal: spacing.screenDetail,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.ink,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  action: {
    fontFamily: type.bodySmall.fontFamily,
    fontSize: type.bodySmall.fontSize,
    fontWeight: '600',
  },
  primaryText: {
    color: colors.surface,
  },
  secondaryText: {
    color: colors.ink,
  },
});
