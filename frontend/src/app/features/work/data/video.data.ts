import { PortfolioProject } from '../models/project.model';

export const VIDEO_PROJECTS: readonly PortfolioProject[] = [
  {
    id: 'sample-video',
    title: 'Cinematic Video Edit',
    category: 'video-editing',

    description:
      'A sample video project showcasing cinematic visual storytelling.',

    technologies: [],

    featured: true,

    status: 'Sample Project',

    thumbnail: {
      src: '/assets/work/video/video-cover.webp',
      alt: 'Cinematic video preview cover',
      width: 1280,
      height: 720,
    },

    overview:
      'A sample video editing project demonstrating visual composition, transitions and pacing.',

    previewUrl: '/assets/work/video/video-01.mp4',

    // previewCaptionsUrl: '/assets/work/video/captions.vtt',

    // driveUrl: 'YOUR_GOOGLE_DRIVE_VIDEO_URL',
  },
];