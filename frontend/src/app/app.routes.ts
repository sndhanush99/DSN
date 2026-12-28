
import { Routes } from '@angular/router';
import { MainLayout } from './layouts/main-layout/main-layout';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/home/home').then(m => m.Home),
        title: 'DSN — Beyond the Code'
      },
      {
        path: 'work',
        loadChildren: () => import('./features/work/portfolio.routes').then(m => m.PORTFOLIO_ROUTES),
      },
      {
        path: 'education',
        loadComponent: () => import('./features/experience/pages/learning-page').then(m => m.LearningPage),
        data: { kind: 'education' },
        title: 'Education — DSN',
      },
      {
        path: 'certifications',
        loadComponent: () => import('./features/experience/pages/learning-page').then(m => m.LearningPage),
        data: { kind: 'certification' },
        title: 'Certifications — DSN',
      },
      {
        path: '**',
        redirectTo: ''
      }
    ]
  }
];
