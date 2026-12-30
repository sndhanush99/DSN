import { PortfolioStore } from '../../../core/api/portfolio.store';
import { LoadState } from '../../../core/api/load-state';
import { AfterViewInit, Component, ElementRef, ViewChild, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Timeline } from '../components/timeline/timeline';
import type { TimelineGroup } from '../models/experience.model';

@Component({
  selector: 'app-learning-page',
  standalone: true,
  imports: [RouterLink, Timeline, LoadState],
  templateUrl: './learning-page.html',
  styleUrl: './learning-page.css',
})
export class LearningPage implements AfterViewInit {
  private readonly document = inject(DOCUMENT);
  private readonly route = inject(ActivatedRoute);
  private readonly isEducation = this.route.snapshot.data['kind'] === 'education';
  private readonly store = inject(PortfolioStore);
  readonly entriesResource = (this.isEducation ? this.store.education : this.store.certifications).ensure();
  get group(): TimelineGroup {
    return this.isEducation
      ? { id: 'education', heading: 'Education', emptyMessage: 'Education details will be published here.', entries: this.entriesResource.data() ?? [] }
      : { id: 'certification', heading: 'Certifications', emptyMessage: 'Certifications will be published here.', entries: this.entriesResource.data() ?? [] };
  }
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
