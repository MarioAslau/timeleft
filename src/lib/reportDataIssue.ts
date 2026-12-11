import type { DataIssue } from '../domain/types';

export function reportDataIssue(issue: DataIssue): void {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn(`[data-issue] ${issue.kind} ${issue.id}: ${issue.detail}`);
  }
}
