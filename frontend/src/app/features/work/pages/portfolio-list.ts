import { AfterViewInit, Component, ElementRef, ViewChild, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { DOCUMENT } from '@angular/common';
import { ProjectCard } from '../components/project-card/project-card';
import { PORTFOLIO_GROUPS, PortfolioGroup } from '../models/project.model';
import { projectsFor } from '../data/portfolio.data';

@Component({
  selector: 'app-portfolio-list',
  standalone: true,
  imports: [RouterLink, ProjectCard],
  templateUrl: './portfolio-list.html',
  styleUrl: './portfolio-list.css',
})
export class PortfolioList implements AfterViewInit {
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  private readonly routeData = toSignal(this.route.data, { initialValue: this.route.snapshot.data });
  readonly group = computed(() => PORTFOLIO_GROUPS.find(group => group.id === this.routeData()['group'])!);
  readonly projects = computed(() => projectsFor(this.group().id as PortfolioGroup));
  @ViewChild('title', { static: true }) private title!: ElementRef<HTMLElement>;

  ngAfterViewInit(): void {
    this.document.documentElement.scrollTop = 0;
    this.document.body.scrollTop = 0;
    this.title.nativeElement.focus({ preventScroll: true });
  }
}
