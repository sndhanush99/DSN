import { TechnologyCategory } from '../models/technology.model';

/** Stages describe exposure, not proficiency or qualifications. */
export const TECHNOLOGY_CATEGORIES: readonly TechnologyCategory[] = [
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
];
