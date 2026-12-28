import { Component, computed, input } from '@angular/core';
import {
  TechnologyCategory,
  TECHNOLOGY_STAGES,
  STAGE_LABELS,
} from '../../models/technology.model';

@Component({
  selector: 'app-technology-card',
  standalone: true,
  templateUrl: './technology-card.html',
  styleUrl: './technology-card.css',
})
export class TechnologyCard {
  readonly category = input.required<TechnologyCategory>();
  readonly groups = computed(() => TECHNOLOGY_STAGES
    .map(stage => ({
      stage,
      label: STAGE_LABELS[stage],
      technologies: this.category().technologies.filter(item => item.stage === stage),
    }))
    .filter(group => group.technologies.length > 0)
  );
}
