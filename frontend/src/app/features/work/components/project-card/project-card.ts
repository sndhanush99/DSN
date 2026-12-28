import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PortfolioProject, PORTFOLIO_GROUPS, projectGroup } from '../../models/project.model';

@Component({
  selector: 'app-project-card',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './project-card.html',
  styleUrl: './project-card.css',
})
export class ProjectCard {
  readonly project = input.required<PortfolioProject>();
  readonly group = computed(() => projectGroup(this.project().category));
  readonly action = computed(() => PORTFOLIO_GROUPS.find(item => item.id === this.group())!.action);
  readonly failedSrc = signal<string | null>(null);
  readonly thumbnail = computed(() => {
    const image = this.project().thumbnail;
    return image && image.src !== this.failedSrc() ? image : undefined;
  });
}
