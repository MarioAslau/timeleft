export function countLabel(count: number): string {
  return `${count} ${count === 1 ? 'event' : 'events'}`;
}

export function noResultsBody(query: string, cityName: string | null): string {
  const trimmed = query.trim();
  let lead: string;
  if (trimmed && cityName) lead = `Nothing for "${trimmed}" in ${cityName}.`;
  else if (trimmed) lead = `Nothing for "${trimmed}".`;
  else if (cityName) lead = `Nothing in ${cityName}.`;
  else lead = 'Nothing matches these filters.';
  const tail = trimmed
    ? 'Try another spelling, or clear your filters.'
    : 'Try clearing your filters.';
  return `${lead} ${tail}`;
}
