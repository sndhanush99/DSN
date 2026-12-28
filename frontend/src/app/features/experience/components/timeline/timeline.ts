import { Component, input } from '@angular/core';
import { TimelineGroup, TimelineEntry } from '../../models/experience.model';
import { safeHttps } from '../../../../core/content/public-profile';

@Component({
  selector: 'app-timeline',
  standalone: true,
  templateUrl: './timeline.html',
  styleUrl: './timeline.css',
})
export class Timeline {
  readonly group = input.required<TimelineGroup>();
  readonly pageMode = input(false);
  readonly safeHttps = safeHttps;

  dateLabel(entry: TimelineEntry): string {
    const start = entry.start ?? '';
    const end = entry.current ? 'Present' : (entry.end ?? '');
    return [start, end].filter(Boolean).join(' — ');
  }
}
