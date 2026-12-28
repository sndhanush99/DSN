import { PortfolioProject } from '../models/project.model';

export const PHOTOGRAPHY_PROJECTS: readonly PortfolioProject[] = [
  {
    id: 'sample-photography',
    title: 'Photography Collection',
    category: 'photography',

    description:
      'A sample collection showcasing photographic composition and visual storytelling.',

    technologies: [],

    featured: true,

    thumbnail: {
      src: '/assets/work/photography/photo-01.webp',
      alt: 'Photography collection cover',
      width: 1200,
      height: 800,
    },

    overview:
      'A sample photography gallery exploring composition, lighting and perspective.',

    gallery: [
      {
        src: '/assets/work/photography/photo-01.webp',
        alt: 'Sample photograph one',
        width: 1200,
        height: 800,
      },
      {
        src: '/assets/work/photography/photo-02.webp',
        alt: 'Sample photograph two',
        width: 1200,
        height: 800,
      },
      {
        src: '/assets/work/photography/photo-03.webp',
        alt: 'Sample photograph three',
        width: 1200,
        height: 800,
      },
    ],

    status: 'Sample Collection',

    // driveUrl: 'YOUR_GOOGLE_DRIVE_ALBUM_URL',
  },
];