import { AfterViewInit, Component, ElementRef, ViewChild, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Timeline } from '../components/timeline/timeline';
import { CERTIFICATIONS, EDUCATION, chronological } from '../data/experience.data';
import type { TimelineGroup } from '../models/experience.model';

@Component({
  selector: 'app-learning-page',
  standalone: true,
  imports: [RouterLink, Timeline],
  templateUrl: './learning-page.html',
  styleUrl: './learning-page.css',
})
export class LearningPage implements AfterViewInit {
  private readonly document = inject(DOCUMENT);
  private readonly route = inject(ActivatedRoute);
  private readonly isEducation = this.route.snapshot.data['kind'] === 'education';
  readonly group: TimelineGroup = this.isEducation
    ? { id: 'education', heading: 'Education', emptyMessage: 'Education details will be published here.', entries: chronological(EDUCATION) }
    : { id: 'certification', heading: 'Certifications', emptyMessage: 'Certifications will be published here.', entries: chronological(CERTIFICATIONS) };
  @ViewChild('pageTitle', { static: true }) private title!: ElementRef<HTMLElement>;

  ngAfterViewInit(): void {
    const view = this.document.defaultView;
    if (view) {
      this.document.documentElement.scrollTop = 0;
      this.document.body.scrollTop = 0;
    }
    this.title.nativeElement.focus({ preventScroll: true });
  }
}
