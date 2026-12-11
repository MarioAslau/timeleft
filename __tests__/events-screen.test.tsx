import { FlashList } from '@shopify/flash-list';
import { render, screen } from '@testing-library/react-native';
import { FlatList } from 'react-native';

import EventsScreen from '../app/(tabs)/index';
import { colors } from '../src/theme/tokens';

it('renders the Events screen on the cream background', async () => {
  await render(<EventsScreen />);

  expect(screen.getByText('Events')).toBeTruthy();
  expect(screen.getByTestId('events-screen')).toHaveStyle({
    backgroundColor: colors.bg,
  });
  expect(FlashList).toBe(FlatList);
});
