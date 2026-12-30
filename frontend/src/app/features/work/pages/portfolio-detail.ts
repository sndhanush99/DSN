import { PortfolioStore } from '../../../core/api/portfolio.store';
import { LoadState } from '../../../core/api/load-state';
import { AfterViewInit, Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { ImageLightbox } from '../components/image-lightbox/image-lightbox';
import { PORTFOLIO_GROUPS, PortfolioGroup, externalUrl, projectGroup } from '../models/project.model';

@Component({
  selector: 'app-portfolio-detail',
  standalone: true,
  imports: [RouterLink, ImageLightbox, LoadState],
  templateUrl: './portfolio-detail.html',
  styleUrl: './portfolio-detail.css',
})
export class PortfolioDetail implements AfterViewInit {
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  private readonly params = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });
  private readonly data = toSignal(this.route.data, { initialValue: this.route.snapshot.data });
  readonly group = computed(() => this.data()['group'] as PortfolioGroup);
  readonly groupTitle = computed(() => PORTFOLIO_GROUPS.find(group => group.id === this.group())?.title ?? 'Work');
  readonly projectsResource = inject(PortfolioStore).projects.ensure();
  readonly project = computed(() => this.projectsResource.data()?.find(project =>
    project.id === this.params().get('id') && projectGroup(project.category) === this.group()));
  readonly liveUrl = computed(() => externalUrl(this.project()?.liveDemoUrl));
  readonly repositoryUrl = computed(() => externalUrl(this.project()?.githubUrl));
  readonly driveUrl = computed(() => externalUrl(this.project()?.driveUrl));
  readonly videoUrl = computed(() => externalUrl(this.project()?.videoUrl));
  readonly failedCover = signal<string | null>(null);
  readonly failedPreview = signal<string | null>(null);
  @ViewChild('heading', { static: true }) private heading!: ElementRef<HTMLElement>;

  ngAfterViewInit(): void {
    this.document.documentElement.scrollTop = 0;
    this.document.body.scrollTop = 0;
    this.heading.nativeElement.focus({ preventScroll: true });
  }
}
