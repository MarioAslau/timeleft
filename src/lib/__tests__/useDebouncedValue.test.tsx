import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useDebouncedValue } from '../useDebouncedValue';

function Probe({ value }: { value: string }) {
  const debounced = useDebouncedValue(value, 200);
  return <Text testID="debounced">{debounced}</Text>;
}

describe('useDebouncedValue', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('updates only after the delay', async () => {
    const view = await render(<Probe value="" />);
    await view.rerender(<Probe value="brixton" />);
    expect(screen.getByTestId('debounced').props.children).toBe('');

    await act(async () => {
      jest.advanceTimersByTime(199);
    });
    expect(screen.getByTestId('debounced').props.children).toBe('');

    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.getByTestId('debounced').props.children).toBe('brixton');
  });
});
