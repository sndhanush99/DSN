// Test-only provider preserving all existing rendering expectations.
import { of } from 'rxjs';
import type { Provider } from '@angular/core';
import { PortfolioApi } from './portfolio.api';
import type { PortfolioEndpoints } from './portfolio.models';
import { PORTFOLIO_PROJECTS } from '../../features/work/data/portfolio.data';
import { TECHNOLOGY_CATEGORIES } from '../../features/toolkit/data/technologies.data';
import { PROFESSIONAL_EXPERIENCE, EDUCATION, CERTIFICATIONS, chronological } from '../../features/experience/data/experience.data';

export const PORTFOLIO_FIXTURES: PortfolioEndpoints = {
  profile: {
    name: 'Dhanush SN',
    headline: 'Beyond The Code.',
    roles: ['Software Developer', 'Photographer', 'Video Editor'],
    tagline: 'I build. I capture. I create.',
    about: {
      headline: 'Where logic meets creativity.',
      introduction: 'I\'m Dhanush, a software developer with a passion for technology, photography and visual storytelling.',
      descriptions: [
        'I enjoy exploring the intersection of engineering and creativity, combining technical problem-solving with a visual perspective.',
        'Beyond writing code, photography and video editing allow me to explore different perspectives, communicate ideas and tell stories through visuals.'
      ],
      identities: [
        {
          id: 'engineering',
          title: 'Software Development',
          description: 'Building thoughtful digital experiences through clean code, technology and problem-solving.',
          interests: ['Engineering', 'Web Development', 'Technology']
        },
        {
          id: 'photography',
          title: 'Photography',
          description: 'Exploring light, composition and perspective to capture meaningful moments.',
          interests: ['Composition', 'Storytelling', 'Visual Arts']
        },
        {
          id: 'editing',
          title: 'Video Editing',
          description: 'Transforming ideas and captured moments into engaging visual stories.',
          interests: ['Editing', 'Cinematic Visuals', 'Creative Direction']
        }
      ]
    },
    images: {
      heroDesktop: '/assets/images/hero/hero-desktop.webp',
      heroMobile: '/assets/images/hero/hero-mobile.webp',
      aboutPortrait: '/assets/images/about/about-portrait.webp'
    }
  },
  projects: PORTFOLIO_PROJECTS,
  skills: TECHNOLOGY_CATEGORIES,
  experience: chronological(PROFESSIONAL_EXPERIENCE),
  education: chronological(EDUCATION),
  certifications: chronological(CERTIFICATIONS),
};

export function providePortfolioFixtures(): Provider {
  return { provide: PortfolioApi, useValue: {
    get: (endpoint: keyof PortfolioEndpoints) => of(PORTFOLIO_FIXTURES[endpoint]),
  } };
}
