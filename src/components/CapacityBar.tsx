import { StyleSheet, View } from 'react-native';

import type { AvailabilityTone } from '../domain/types';
import { colors, radius } from '../theme/tokens';

const BAR_HEIGHT = 6;

const FILL: Record<Exclude<AvailabilityTone, 'unknown'>, string> = {
  ink: colors.ink,
  almostFull: colors.almostFullFill,
  past: colors.pastFill,
};

type Props = {
  fill: number;
  tone: AvailabilityTone;
  label: string;
  height?: number;
};

export function CapacityBar({ fill, tone, label, height = BAR_HEIGHT }: Props) {
  const dashed = tone === 'unknown';
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fill * 100) }}
      style={[styles.track, { height }, dashed && styles.dashed]}
      testID={dashed ? 'capacity-bar-dashed' : 'capacity-bar'}
    >
      {dashed ? null : (
        <View
          testID="capacity-fill"
          style={{ height, width: `${Math.min(1, Math.max(0, fill)) * 100}%`, backgroundColor: FILL[tone] }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    borderRadius: radius.chip,
    backgroundColor: colors.skeleton,
    overflow: 'hidden',
  },
  dashed: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
  },
});
