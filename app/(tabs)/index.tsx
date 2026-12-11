import { StyleSheet, Text, View } from 'react-native';

import { normaliseText } from '@/src/domain/search';
import { formatDetailDate, formatDetailTime } from '@/src/domain/time';
import type { Event } from '@/src/domain/types';
import { colors, spacing, type } from '@/src/theme/tokens';

const REFERENCE_NOW_MS = Date.parse('2026-12-11T12:00:00Z');

const SPIKE_EVENT: Event = {
  id: 'evt_813',
  type: 'dinner',
  startsAtMs: Date.parse('2027-03-28T00:30:00Z'),
  zone: {
    id: 13,
    name: 'Pinheiros',
    city: { id: 5, name: 'São Paulo', country: { id: 3, name: 'Brazil' } },
  },
  booked: 5,
  capacity: 8,
  cancelled: false,
};

function spikeLines(): string[] {
  const lines: string[] = [];
  try {
    lines.push(formatDetailDate(SPIKE_EVENT), formatDetailTime(SPIKE_EVENT, REFERENCE_NOW_MS));
  } catch (error) {
    lines.push(error instanceof Error ? error.message : 'Intl timeZone failed');
  }
  try {
    lines.push(normaliseText('Zürich · Malasaña'));
  } catch (error) {
    lines.push(error instanceof Error ? error.message : 'normalize failed');
  }
  return lines;
}

export default function EventsScreen() {
  return (
    <View testID="events-screen" style={styles.screen}>
      <Text style={styles.title}>Events</Text>
      {spikeLines().map((line) => (
        <Text key={line} style={styles.spike}>
          {line}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: spacing.screenList,
    justifyContent: 'center',
  },
  title: {
    color: colors.ink,
    fontSize: type.title.fontSize,
    lineHeight: type.title.lineHeight,
    fontWeight: type.title.fontWeight,
  },
  spike: {
    marginTop: spacing.headerBlock,
    color: colors.inkMuted,
    fontSize: type.body.fontSize,
  },
});
