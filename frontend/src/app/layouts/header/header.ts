
import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header {

  readonly menuOpen = signal(false);

  readonly navLinks = [
    { label: 'Home', path: '/', enabled: true },
    { label: 'About', path: '/about', enabled: false },
    { label: 'Projects', path: '/projects', enabled: false },
    { label: 'Photography', path: '/photography', enabled: false },
    { label: 'Videography', path: '/videography', enabled: false },
    { label: 'Contact', path: '/contact', enabled: false }
  ];

  toggleMenu(): void {
    this.menuOpen.update(value => !value);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

}
