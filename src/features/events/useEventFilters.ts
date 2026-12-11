import { useReducer } from 'react';

import { DEFAULT_FILTERS, filtersReducer } from '../../domain/filters';

export function useEventFilters() {
  return useReducer(filtersReducer, DEFAULT_FILTERS);
}
