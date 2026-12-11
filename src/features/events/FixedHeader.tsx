import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip } from '../../components/Chip';
import type { CityOption } from '../../domain/stats';
import { colors, radius, spacing, type } from '../../theme/tokens';

type Props = {
  query: string;
  editable: boolean;
  onChangeQuery: (value: string) => void;
  onClearQuery: () => void;
  cities: CityOption[];
  cityId: number | null;
  onSelectCity: (cityId: number | null) => void;
};

export function FixedHeader({
  query,
  editable,
  onChangeQuery,
  onClearQuery,
  cities,
  cityId,
  onSelectCity,
}: Props) {
  const showClear = query.length > 0;
  return (
    <View style={styles.header}>
      <Text style={styles.title}>Events</Text>
      <View>
        <TextInput
          accessibilityLabel="Search type, area or city"
          autoCapitalize="none"
          autoCorrect={false}
          editable={editable}
          onChangeText={onChangeQuery}
          placeholder="Search type, area or city"
          placeholderTextColor={colors.inkMuted}
          style={[styles.search, showClear && styles.searchWithClear]}
          testID="search-field"
          value={query}
        />
        {showClear ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={onClearQuery}
            style={styles.clear}
          >
            <Text style={styles.clearLabel}>×</Text>
          </Pressable>
        ) : null}
      </View>
      {cities.length > 0 ? (
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cities}
        >
          <Chip label="All cities" selected={cityId == null} onPress={() => onSelectCity(null)} />
          {cities.map((city) => (
            <Chip
              key={city.id}
              label={city.name}
              selected={cityId === city.id}
              onPress={() => onSelectCity(city.id)}
            />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.screenList,
    paddingTop: spacing.headerBlock,
    paddingBottom: spacing.headerBlock,
    gap: spacing.headerBlock,
    backgroundColor: colors.bg,
  },
  title: {
    color: colors.ink,
    fontFamily: type.title.fontFamily,
    fontSize: type.title.fontSize,
    lineHeight: type.title.lineHeight,
    fontWeight: type.title.fontWeight,
  },
  search: {
    minHeight: 44,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.ink,
    fontFamily: type.body.fontFamily,
    fontSize: type.body.fontSize,
    paddingHorizontal: spacing.screenList,
  },
  searchWithClear: {
    paddingRight: 44,
  },
  clear: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearLabel: {
    color: colors.ink,
    fontFamily: type.cardTitle.fontFamily,
    fontSize: type.cardTitle.fontSize,
    fontWeight: type.cardTitle.fontWeight,
  },
  cities: {
    gap: spacing.two,
  },
});
