import { countLabel, noResultsBody } from '../copy';

describe('noResultsBody', () => {
  it('keeps the query and the city when both are set', () => {
    expect(noResultsBody('x', 'London')).toBe(
      'Nothing for "x" in London. Try another spelling, or clear your filters.',
    );
  });

  it('drops the city when none is selected', () => {
    expect(noResultsBody('x', null)).toBe('Nothing for "x". Try another spelling, or clear your filters.');
  });

  it('drops the query when the field is empty', () => {
    expect(noResultsBody('   ', 'London')).toBe('Nothing in London. Try clearing your filters.');
  });

  it('uses the generic line when nothing is set', () => {
    expect(noResultsBody('', null)).toBe('Nothing matches these filters. Try clearing your filters.');
  });
});

describe('countLabel', () => {
  it('uses the singular for one event', () => {
    expect(countLabel(1)).toBe('1 event');
    expect(countLabel(0)).toBe('0 events');
    expect(countLabel(612)).toBe('612 events');
  });
});
