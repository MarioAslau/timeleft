import { useQuery } from '@tanstack/react-query';

import { fetchEvents } from './fetchEvents';

export function useEvents() {
  return useQuery({
    queryKey: ['events'],
    queryFn: fetchEvents,
    retry: 1,
  });
}
