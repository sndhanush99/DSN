import { Component, inject } from '@angular/core';

import {
  DESKTOP_NAVIGATION_ITEMS,
  CONTACT_NAVIGATION_ITEM,
} from '../../../core/navigation/navigation.config';

import { SectionId } from '../../../core/navigation/navigation.model';

import { NavigationService } from '../../../core/navigation/navigation.service';

@Component({
  selector: 'app-desktop-navigation',
  standalone: true,
  templateUrl: './desktop-navigation.html',
  styleUrl: './desktop-navigation.css',
})
export class DesktopNavigation {
  private readonly navigation = inject(NavigationService);

  readonly desktopNavItems = DESKTOP_NAVIGATION_ITEMS;
  readonly contactNavItem = CONTACT_NAVIGATION_ITEM;
  readonly activeSection = this.navigation.activeSection;

  onNavigate(event: MouseEvent, id: SectionId): void {
    this.navigation.navigate(event, id);
  }
}