-- DSN public portfolio seed; derived from the reviewed static snapshot.
-- Empty database only. Run the complete script as one transaction.
BEGIN;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.profiles) OR
     EXISTS (SELECT 1 FROM public.profile_identities) OR
     EXISTS (SELECT 1 FROM public.projects) OR
     EXISTS (SELECT 1 FROM public.project_media) OR
     EXISTS (SELECT 1 FROM public.skill_categories) OR
     EXISTS (SELECT 1 FROM public.skills) OR
     EXISTS (SELECT 1 FROM public.timeline_entries) THEN
    RAISE EXCEPTION 'Seed requires empty portfolio tables';
  END IF;
END $$;

-- profiles: 1 records
INSERT INTO public.profiles ("id", "name", "headline", "roles", "tagline", "about_headline", "about_introduction", "about_descriptions", "hero_desktop", "hero_mobile", "about_portrait", "sort_order") VALUES
  ('dsn', 'Dhanush SN', 'Beyond The Code.', ARRAY['Software Developer', 'Photographer', 'Video Editor']::text[], 'I build. I capture. I create.', 'Where logic meets creativity.', 'I''m Dhanush, a software developer with a passion for technology, photography and visual storytelling.', ARRAY['I enjoy exploring the intersection of engineering and creativity, combining technical problem-solving with a visual perspective.', 'Beyond writing code, photography and video editing allow me to explore different perspectives, communicate ideas and tell stories through visuals.']::text[], '/assets/images/hero/hero-desktop.webp', '/assets/images/hero/hero-mobile.webp', '/assets/images/about/about-portrait.webp', 0);

-- profile_identities: 3 records
INSERT INTO public.profile_identities ("id", "title", "description", "interests", "profile_id", "sort_order") VALUES
  ('engineering', 'Software Development', 'Building thoughtful digital experiences through clean code, technology and problem-solving.', ARRAY['Engineering', 'Web Development', 'Technology']::text[], 'dsn', 0),
  ('photography', 'Photography', 'Exploring light, composition and perspective to capture meaningful moments.', ARRAY['Composition', 'Storytelling', 'Visual Arts']::text[], 'dsn', 1),
  ('editing', 'Video Editing', 'Transforming ideas and captured moments into engaging visual stories.', ARRAY['Editing', 'Cinematic Visuals', 'Creative Direction']::text[], 'dsn', 2);

-- projects: 4 records
INSERT INTO public.projects ("id", "title", "category", "description", "technologies", "featured", "status", "overview", "problem", "features", "architecture", "github_url", "slug", "gallery_present", "sort_order", "preview_url") VALUES
  ('dsn-beyond-the-code', 'DSN — Beyond the Code', 'development', 'A personal portfolio combining software development, photography and video editing.', ARRAY['Angular', 'TypeScript', 'Tailwind CSS', 'GSAP']::text[], TRUE, 'In development', 'A cinematic personal portfolio built as a monorepo, with separate frontend, backend and AI service areas.', 'Bring technical and creative work together in a single personal portfolio.', ARRAY['Responsive monochrome design system', 'Cinematic portrait hero and accessible navigation', 'Software, photography and video portfolio experiences', 'Reduced-motion support and component tests']::text[], 'Standalone Angular components, centralized design tokens and motion utilities. Backend, database and AI integration are planned separately.', 'https://github.com/sndhanush99/DSN', 'dsn-beyond-the-code', FALSE, 0, NULL),
  ('ai-tool-for-dermatology', 'AI Tool for Dermatology', 'ai-ml', 'An academic machine learning project exploring dermatological image classification.', ARRAY['Python', 'TensorFlow', 'ResNet50', 'MobileNetV2']::text[], TRUE, 'Academic project', 'Academic exploration of deep learning for skin image classification; not presented as a clinical diagnostic service.', NULL, ARRAY['Image classification', 'Image augmentation', 'Model evaluation']::text[], 'Convolutional neural network experiments using ResNet50 and MobileNetV2.', NULL, 'ai-tool-for-dermatology', FALSE, 1, NULL),
  ('sample-photography', 'Photography Collection', 'photography', 'A sample collection showcasing photographic composition and visual storytelling.', ARRAY[]::text[], TRUE, 'Sample Collection', 'A sample photography gallery exploring composition, lighting and perspective.', NULL, NULL, NULL, NULL, 'sample-photography', TRUE, 2, NULL),
  ('sample-video', 'Cinematic Video Edit', 'video-editing', 'A sample video project showcasing cinematic visual storytelling.', ARRAY[]::text[], TRUE, 'Sample Project', 'A sample video editing project demonstrating visual composition, transitions and pacing.', NULL, NULL, NULL, NULL, 'sample-video', FALSE, 3, '/assets/work/video/video-01.mp4');

-- project_media: 5 records
INSERT INTO public.project_media ("src", "alt", "width", "height", "project_id", "media_type", "sort_order") VALUES
  ('/assets/work/photography/photo-01.webp', 'Photography collection cover', 1200, 800, 'sample-photography', 'thumbnail', 0),
  ('/assets/work/photography/photo-01.webp', 'Sample photograph one', 1200, 800, 'sample-photography', 'gallery', 0),
  ('/assets/work/photography/photo-02.webp', 'Sample photograph two', 1200, 800, 'sample-photography', 'gallery', 1),
  ('/assets/work/photography/photo-03.webp', 'Sample photograph three', 1200, 800, 'sample-photography', 'gallery', 2),
  ('/assets/work/video/video-cover.webp', 'Cinematic video preview cover', 1280, 720, 'sample-video', 'thumbnail', 0);

-- skill_categories: 7 records
INSERT INTO public.skill_categories ("id", "title", "wide", "sort_order") VALUES
  ('frontend', 'Frontend Development', TRUE, 0),
  ('backend', 'Backend Development', TRUE, 1),
  ('ai', 'AI & Machine Learning', NULL, 2),
  ('data', 'Database & Storage', NULL, 3),
  ('tools', 'Cloud & Engineering Tools', NULL, 4),
  ('quality', 'Testing & Quality', TRUE, 5),
  ('creative', 'Photography & Video Editing', TRUE, 6);

-- skills: 42 records
INSERT INTO public.skills ("id", "name", "stage", "category_id", "sort_order") VALUES
  ('angular', 'Angular', 'used', 'frontend', 0),
  ('typescript', 'TypeScript', 'used', 'frontend', 1),
  ('javascript', 'JavaScript', 'used', 'frontend', 2),
  ('html', 'HTML5', 'used', 'frontend', 3),
  ('css', 'CSS3', 'used', 'frontend', 4),
  ('tailwind', 'Tailwind CSS', 'used', 'frontend', 5),
  ('gsap', 'GSAP', 'used', 'frontend', 6),
  ('node', 'Node.js', 'used', 'backend', 0),
  ('express', 'Express.js', 'used', 'backend', 1),
  ('java', 'Java', 'used', 'backend', 2),
  ('spring', 'Spring Boot', 'used', 'backend', 3),
  ('rest', 'REST APIs', 'used', 'backend', 4),
  ('openapi', 'Swagger / OpenAPI', 'used', 'backend', 5),
  ('python', 'Python', 'used', 'ai', 0),
  ('tensorflow', 'TensorFlow', 'used', 'ai', 1),
  ('sklearn', 'Scikit-learn', 'planned', 'ai', 2),
  ('pandas', 'Pandas', 'learning', 'ai', 3),
  ('numpy', 'NumPy', 'learning', 'ai', 4),
  ('fastapi', 'FastAPI', 'planned', 'ai', 5),
  ('gemini', 'Gemini', 'planned', 'ai', 6),
  ('langchain', 'LangChain', 'planned', 'ai', 7),
  ('rag', 'RAG', 'planned', 'ai', 8),
  ('sql', 'SQL', 'used', 'data', 0),
  ('postgres', 'PostgreSQL', 'planned', 'data', 1),
  ('mysql', 'MySQL', 'planned', 'data', 2),
  ('supabase', 'Supabase', 'planned', 'data', 3),
  ('pgvector', 'pgvector', 'planned', 'data', 4),
  ('git', 'Git', 'used', 'tools', 0),
  ('github', 'GitHub', 'used', 'tools', 1),
  ('gh', 'GitHub CLI', 'used', 'tools', 2),
  ('vscode', 'VS Code', 'used', 'tools', 3),
  ('postman', 'Postman', 'used', 'tools', 4),
  ('aws', 'AWS', 'learning', 'tools', 5),
  ('vercel', 'Vercel', 'planned', 'tools', 6),
  ('actions', 'GitHub Actions', 'planned', 'tools', 7),
  ('vitest', 'Vitest', 'used', 'quality', 0),
  ('jest', 'Jest', 'used', 'quality', 1),
  ('devtools', 'Chrome DevTools', 'used', 'quality', 2),
  ('lighthouse', 'Lighthouse', 'used', 'quality', 3),
  ('pytest', 'Pytest', 'planned', 'quality', 4),
  ('photography', 'Photography', 'used', 'creative', 0),
  ('video-editing', 'Video Editing', 'used', 'creative', 1);

-- timeline_entries: 9 records
INSERT INTO public.timeline_entries ("id", "kind", "title", "organization", "current", "description", "sort_order", "start_date", "end_date", "location", "technologies") VALUES
  ('clarivate-futures-engineer', 'professional', 'Futures Technology Engineer', 'Clarivate', TRUE, 'Growing as a software engineer through hands-on development, technical learning, collaboration and problem-solving.', 0, NULL, NULL, NULL, NULL),
  ('presidency-university', 'education', 'Computer Engineering (AI & ML)', 'Presidency University', NULL, 'Academic foundation in computer engineering with a specialization in Artificial Intelligence and Machine Learning.', 0, '2022', '2026', 'Bengaluru, Karnataka', ARRAY['Artificial Intelligence', 'Machine Learning', 'Computer Engineering']::text[]),
  ('accord-school-12', 'education', 'Higher Secondary Education — 12th Grade', 'Accord School', NULL, NULL, 1, '2020', '2022', 'Tirupati, Andhra Pradesh', NULL),
  ('accord-school-10', 'education', 'Secondary Education — 10th Grade', 'Accord School', NULL, NULL, 2, '2019', '2020', 'Tirupati, Andhra Pradesh', NULL),
  ('hackerrank-java-basic', 'certification', 'Java (Basic)', 'HackerRank', NULL, NULL, 0, NULL, NULL, NULL, ARRAY['Java']::text[]),
  ('hackerrank-sql-intermediate', 'certification', 'SQL (Intermediate)', 'HackerRank', NULL, NULL, 1, NULL, NULL, NULL, ARRAY['SQL']::text[]),
  ('codechef-dsa-java', 'certification', 'DSA using Java', 'CodeChef', NULL, NULL, 2, NULL, NULL, NULL, ARRAY['Java', 'Data Structures', 'Algorithms']::text[]),
  ('codechef-java-problem-solving', 'certification', 'Java for Problem Solving', 'CodeChef', NULL, NULL, 3, NULL, NULL, NULL, ARRAY['Java', 'Problem Solving']::text[]),
  ('udemy-frontend-development', 'certification', 'Front-End Development (HTML, CSS)', 'Udemy', NULL, NULL, 4, NULL, NULL, NULL, ARRAY['HTML', 'CSS']::text[]);

DO $$ BEGIN
  IF (SELECT count(*) FROM public.profiles) <> 1 THEN RAISE EXCEPTION 'Unexpected profiles count'; END IF;
  IF (SELECT count(*) FROM public.profile_identities) <> 3 THEN RAISE EXCEPTION 'Unexpected profile_identities count'; END IF;
  IF (SELECT count(*) FROM public.projects) <> 4 THEN RAISE EXCEPTION 'Unexpected projects count'; END IF;
  IF (SELECT count(*) FROM public.project_media) <> 5 THEN RAISE EXCEPTION 'Unexpected project_media count'; END IF;
  IF (SELECT count(*) FROM public.skill_categories) <> 7 THEN RAISE EXCEPTION 'Unexpected skill_categories count'; END IF;
  IF (SELECT count(*) FROM public.skills) <> 42 THEN RAISE EXCEPTION 'Unexpected skills count'; END IF;
  IF (SELECT count(*) FROM public.timeline_entries) <> 9 THEN RAISE EXCEPTION 'Unexpected timeline_entries count'; END IF;
END $$;
COMMIT;
