import { PortfolioStore } from '../../../core/api/portfolio.store';
import { LoadState } from '../../../core/api/load-state';
import { AfterViewInit, Component, ElementRef, ViewChild, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { DOCUMENT } from '@angular/common';
import { ProjectCard } from '../components/project-card/project-card';
import { PORTFOLIO_GROUPS, projectGroup } from '../models/project.model';

@Component({
  selector: 'app-portfolio-list',
  standalone: true,
  imports: [RouterLink, ProjectCard, LoadState],
  templateUrl: './portfolio-list.html',
  styleUrl: './portfolio-list.css',
})
export class PortfolioList implements AfterViewInit {
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  private readonly routeData = toSignal(this.route.data, { initialValue: this.route.snapshot.data });
  readonly group = computed(() => PORTFOLIO_GROUPS.find(group => group.id === this.routeData()['group'])!);
  readonly projectsResource = inject(PortfolioStore).projects.ensure();
  readonly projects = computed(() => (this.projectsResource.data() ?? [])
    .filter(project => projectGroup(project.category) === this.group().id));
  @ViewChild('title', { static: true }) private title!: ElementRef<HTMLElement>;

  ngAfterViewInit(): void {
    this.document.documentElement.scrollTop = 0;
    this.document.body.scrollTop = 0;
    this.title.nativeElement.focus({ preventScroll: true });
  }
}
