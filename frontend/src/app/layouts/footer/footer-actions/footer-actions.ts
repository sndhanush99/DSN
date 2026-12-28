import { Component, inject } from '@angular/core';
import { NavigationService } from '../../../core/navigation/navigation.service';
import { PUBLIC_PROFILE, approvedLinks } from '../../../core/content/public-profile';

@Component({
  selector: 'app-footer-actions',
  standalone: true,
  templateUrl: './footer-actions.html',
  styleUrl: './footer-actions.css',
})
export class FooterActions {
  private readonly navigation = inject(NavigationService);
  readonly links = approvedLinks(PUBLIC_PROFILE.socialLinks);
  backToTop(event: MouseEvent): void {
    this.navigation.navigate(event, 'home');
  }
}
