import { reportDataIssue } from '../../lib/reportDataIssue';

describe('reportDataIssue', () => {
  it('warns once in dev', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    reportDataIssue({ kind: 'zone_missing', id: 'evt_1', detail: 'zone is null' });

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toEqual(expect.stringContaining('[data-issue]'));
    warn.mockRestore();
  });
});
