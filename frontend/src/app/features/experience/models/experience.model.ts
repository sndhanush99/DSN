export type TimelineKind = 'professional' | 'education' | 'certification';

export interface TimelineEntry {
  readonly id: string;
  readonly kind: TimelineKind;
  readonly title: string;
  readonly organization: string;
  /** Use YYYY-MM where known, YYYY when only the year is approved. */
  readonly start?: string;
  readonly end?: string;
  readonly current?: boolean;
  readonly location?: string;
  readonly employmentType?: string;
  readonly description?: string;
  readonly highlights?: readonly string[];
  readonly technologies?: readonly string[];
  readonly credentialUrl?: string;
}

export interface TimelineGroup {
  readonly id: TimelineKind;
  readonly heading: string;
  readonly emptyMessage: string;
  readonly entries: readonly TimelineEntry[];
}
