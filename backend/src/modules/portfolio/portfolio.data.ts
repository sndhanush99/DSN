import type {
  Profile, PortfolioProject, TechnologyCategory,
  ProfessionalExperience, Education, Certification, PortfolioSnapshot
} from './portfolio.schema.js';

// Reviewed public-content snapshot from the existing Angular portfolio.
// Do not copy internal employer information, credentials or private records here.

const PROFILE = {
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
} satisfies Profile;

const SOFTWARE_PROJECTS = [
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
] satisfies PortfolioProject[];

const PHOTOGRAPHY_PROJECTS = [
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

  },
] satisfies PortfolioProject[];

const VIDEO_PROJECTS = [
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


  },
] satisfies PortfolioProject[];

const TECHNOLOGY_CATEGORIES = [
  {
    id: 'frontend', title: 'Frontend Development', wide: true,
    technologies: [
      { id: 'angular', name: 'Angular', stage: 'used' },
      { id: 'typescript', name: 'TypeScript', stage: 'used' },
      { id: 'javascript', name: 'JavaScript', stage: 'used' },
      { id: 'html', name: 'HTML5', stage: 'used' },
      { id: 'css', name: 'CSS3', stage: 'used' },
      { id: 'tailwind', name: 'Tailwind CSS', stage: 'used' },
      { id: 'gsap', name: 'GSAP', stage: 'used' },
    ],
  },
  {
    id: 'backend', title: 'Backend Development', wide: true,
    technologies: [
      { id: 'node', name: 'Node.js', stage: 'used' },
      { id: 'express', name: 'Express.js', stage: 'used' },
      { id: 'java', name: 'Java', stage: 'used' },
      { id: 'spring', name: 'Spring Boot', stage: 'used' },
      { id: 'rest', name: 'REST APIs', stage: 'used' },
      { id: 'openapi', name: 'Swagger / OpenAPI', stage: 'used' },
    ],
  },
  {
    id: 'ai', title: 'AI & Machine Learning',
    technologies: [
      { id: 'python', name: 'Python', stage: 'used' },
      { id: 'tensorflow', name: 'TensorFlow', stage: 'used' },
      { id: 'sklearn', name: 'Scikit-learn', stage: 'planned' },
      { id: 'pandas', name: 'Pandas', stage: 'learning' },
      { id: 'numpy', name: 'NumPy', stage: 'learning' },
      { id: 'fastapi', name: 'FastAPI', stage: 'planned' },
      { id: 'gemini', name: 'Gemini', stage: 'planned' },
      { id: 'langchain', name: 'LangChain', stage: 'planned' },
      { id: 'rag', name: 'RAG', stage: 'planned' },
    ],
  },
  {
    id: 'data', title: 'Database & Storage',
    technologies: [
      { id: 'sql', name: 'SQL', stage: 'used' },
      { id: 'postgres', name: 'PostgreSQL', stage: 'planned' },
      { id: 'mysql', name: 'MySQL', stage: 'planned' },
      { id: 'supabase', name: 'Supabase', stage: 'planned' },
      { id: 'pgvector', name: 'pgvector', stage: 'planned' },
    ],
  },
  {
    id: 'tools', title: 'Cloud & Engineering Tools',
    technologies: [
      { id: 'git', name: 'Git', stage: 'used' },
      { id: 'github', name: 'GitHub', stage: 'used' },
      { id: 'gh', name: 'GitHub CLI', stage: 'used' },
      { id: 'vscode', name: 'VS Code', stage: 'used' },
      { id: 'postman', name: 'Postman', stage: 'used' },
      { id: 'aws', name: 'AWS', stage: 'learning' },
      { id: 'vercel', name: 'Vercel', stage: 'planned' },
      { id: 'actions', name: 'GitHub Actions', stage: 'planned' },
    ],
  },
  {
    id: 'quality', title: 'Testing & Quality', wide: true,
    technologies: [
      { id: 'vitest', name: 'Vitest', stage: 'used' },
      { id: 'jest', name: 'Jest', stage: 'used' },
      { id: 'devtools', name: 'Chrome DevTools', stage: 'used' },
      { id: 'lighthouse', name: 'Lighthouse', stage: 'used' },
      { id: 'pytest', name: 'Pytest', stage: 'planned' },
    ],
  },
  {
    id: 'creative', title: 'Photography & Video Editing', wide: true,
    technologies: [
      { id: 'photography', name: 'Photography', stage: 'used' },
      { id: 'video-editing', name: 'Video Editing', stage: 'used' },
    ],
  },
] satisfies TechnologyCategory[];

const PROFESSIONAL_EXPERIENCE = [

  {
    id: 'clarivate-futures-engineer',
    kind: 'professional',
    title: 'Futures Technology Engineer',
    organization: 'Clarivate',
    current: true,

    description:
      'Growing as a software engineer through hands-on development, technical learning, collaboration and problem-solving.',
  },

] satisfies ProfessionalExperience[];

const EDUCATION = [

  {
    id: 'presidency-university',
    kind: 'education',
    title: 'Computer Engineering (AI & ML)',
    organization: 'Presidency University',
    start: '2022',
    end: '2026',
    location: 'Bengaluru, Karnataka',

    description:
      'Academic foundation in computer engineering with a specialization in Artificial Intelligence and Machine Learning.',

    technologies: [
      'Artificial Intelligence',
      'Machine Learning',
      'Computer Engineering',
    ],
  },

  {
    id: 'accord-school-12',
    kind: 'education',
    title: 'Higher Secondary Education — 12th Grade',
    organization: 'Accord School',
    start: '2020',
    end: '2022',
    location: 'Tirupati, Andhra Pradesh',
  },

  {
    id: 'accord-school-10',
    kind: 'education',
    title: 'Secondary Education — 10th Grade',
    organization: 'Accord School',
    start: '2019',
    end: '2020',
    location: 'Tirupati, Andhra Pradesh',
  },

] satisfies Education[];

const CERTIFICATIONS = [

  {
    id: 'hackerrank-java-basic',
    kind: 'certification',
    title: 'Java (Basic)',
    organization: 'HackerRank',
    technologies: ['Java'],
  },

  {
    id: 'hackerrank-sql-intermediate',
    kind: 'certification',
    title: 'SQL (Intermediate)',
    organization: 'HackerRank',
    technologies: ['SQL'],
  },

  {
    id: 'codechef-dsa-java',
    kind: 'certification',
    title: 'DSA using Java',
    organization: 'CodeChef',

    technologies: [
      'Java',
      'Data Structures',
      'Algorithms',
    ],
  },

  {
    id: 'codechef-java-problem-solving',
    kind: 'certification',
    title: 'Java for Problem Solving',
    organization: 'CodeChef',
    technologies: ['Java', 'Problem Solving'],
  },

  {
    id: 'udemy-frontend-development',
    kind: 'certification',
    title: 'Front-End Development (HTML, CSS)',
    organization: 'Udemy',
    technologies: ['HTML', 'CSS'],
  },

] satisfies Certification[];

export const portfolioData: PortfolioSnapshot = {
  profile: PROFILE,
  projects: [...SOFTWARE_PROJECTS, ...PHOTOGRAPHY_PROJECTS, ...VIDEO_PROJECTS],
  skills: TECHNOLOGY_CATEGORIES,
  experience: PROFESSIONAL_EXPERIENCE,
  education: EDUCATION,
  certifications: CERTIFICATIONS
};
