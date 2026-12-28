import {
  TimelineEntry,
  TimelineGroup,
} from '../models/experience.model';

export const PROFESSIONAL_EXPERIENCE:
  readonly TimelineEntry[] = [

  {
    id: 'clarivate-futures-engineer',
    kind: 'professional',
    title: 'Futures Technology Engineer',
    organization: 'Clarivate',
    current: true,

    description:
      'Growing as a software engineer through hands-on development, technical learning, collaboration and problem-solving.',
  },

];

export const EDUCATION:
  readonly TimelineEntry[] = [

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

];

export const CERTIFICATIONS:
  readonly TimelineEntry[] = [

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

];

export function chronological(
  entries: readonly TimelineEntry[],
): readonly TimelineEntry[] {

  return [...entries].sort(
    (a, b) =>
      Number(!!b.current) - Number(!!a.current) ||
      (b.start ?? b.end ?? '').localeCompare(
        a.start ?? a.end ?? '',
      ),
  );

}

export const EXPERIENCE_GROUPS:
  readonly TimelineGroup[] = [

  {
    id: 'professional',
    heading: 'Professional Experience',
    emptyMessage:
      'Professional experience will be published here.',
    entries: chronological(PROFESSIONAL_EXPERIENCE),
  },

  {
    id: 'education',
    heading: 'Education',
    emptyMessage:
      'Education details will be published here.',
    entries: chronological(EDUCATION),
  },

  ...(CERTIFICATIONS.length
    ? [
        {
          id: 'certification' as const,
          heading: 'Certifications & Learning',
          emptyMessage: '',
          entries: chronological(CERTIFICATIONS),
        },
      ]
    : []),

];