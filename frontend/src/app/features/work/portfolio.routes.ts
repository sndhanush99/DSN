import { Routes } from '@angular/router';

export const PORTFOLIO_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'software' },
  { path: 'software', data: { group: 'software' }, title: 'Software Development — DSN', loadComponent: () => import('./pages/portfolio-list').then(m => m.PortfolioList) },
  { path: 'software/:id', data: { group: 'software' }, title: 'Project Details — DSN', loadComponent: () => import('./pages/portfolio-detail').then(m => m.PortfolioDetail) },
  { path: 'photography', data: { group: 'photography' }, title: 'Photography — DSN', loadComponent: () => import('./pages/portfolio-list').then(m => m.PortfolioList) },
  { path: 'photography/:id', data: { group: 'photography' }, title: 'Photography Album — DSN', loadComponent: () => import('./pages/portfolio-detail').then(m => m.PortfolioDetail) },
  { path: 'video', data: { group: 'video' }, title: 'Video Editing — DSN', loadComponent: () => import('./pages/portfolio-list').then(m => m.PortfolioList) },
  { path: 'video/:id', data: { group: 'video' }, title: 'Video Project — DSN', loadComponent: () => import('./pages/portfolio-detail').then(m => m.PortfolioDetail) },
  { path: '**', redirectTo: 'software' },
];
