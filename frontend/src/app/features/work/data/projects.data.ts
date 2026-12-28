import { PortfolioProject } from '../models/project.model';

export const SOFTWARE_PROJECTS: readonly PortfolioProject[] = [
  {
    id: 'dsn-beyond-the-code',
    title: 'DSN — Beyond the Code',
    category: 'development',
    description: 'A personal portfolio combining software development, photography and video editing.',
    technologies: ['Angular', 'TypeScript', 'Tailwind CSS', 'GSAP'],
    featured: true,
    status: 'In development',
    overview: 'A cinematic personal portfolio built as a monorepo, with separate frontend, backend and AI service areas.',
    problem: 'Bring technical and creative work together in a single personal portfolio.',
    features: [
      'Responsive monochrome design system',
      'Cinematic portrait hero and accessible navigation',
      'Software, photography and video portfolio experiences',
      'Reduced-motion support and component tests',
    ],
    architecture: 'Standalone Angular components, centralized design tokens and motion utilities. Backend, database and AI integration are planned separately.',
    githubUrl: 'https://github.com/sndhanush99/DSN',
  },
  {
    id: 'ai-tool-for-dermatology',
    title: 'AI Tool for Dermatology',
    category: 'ai-ml',
    description: 'An academic machine learning project exploring dermatological image classification.',
    technologies: ['Python', 'TensorFlow', 'ResNet50', 'MobileNetV2'],
    featured: true,
    status: 'Academic project',
    overview: 'Academic exploration of deep learning for skin image classification; not presented as a clinical diagnostic service.',
    features: ['Image classification', 'Image augmentation', 'Model evaluation'],
    architecture: 'Convolutional neural network experiments using ResNet50 and MobileNetV2.',
  },
];
