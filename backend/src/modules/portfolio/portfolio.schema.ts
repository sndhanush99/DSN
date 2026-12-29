import { z } from 'zod';

export const slugSchema = z.string().min(1).max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const text = z.string().min(1);
const textList = z.array(text);
const dateSchema = z.string().regex(/^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/);
const assetPath = z.string().regex(/^\/assets\/(?:[A-Za-z0-9][A-Za-z0-9._-]*\/)*[A-Za-z0-9][A-Za-z0-9._-]*$/);
const httpsUrl = z.string().url().refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}, 'Expected a public HTTPS URL');
const mediaUrl = z.union([assetPath, httpsUrl]);

export const emptyQuerySchema = z.strictObject({});
export const projectParamsSchema = z.strictObject({ slug: slugSchema });

export const profileSchema = z.strictObject({
  name: text,
  headline: text,
  roles: textList.min(1),
  tagline: text,
  about: z.strictObject({
    headline: text,
    introduction: text,
    descriptions: textList,
    identities: z.array(z.strictObject({
      id: slugSchema,
      title: text,
      description: text,
      interests: textList
    }))
  }),
  images: z.strictObject({
    heroDesktop: assetPath,
    heroMobile: assetPath,
    aboutPortrait: assetPath
  })
});

export const projectImageSchema = z.strictObject({
  src: mediaUrl,
  alt: text,
  width: z.number().int().positive(),
  height: z.number().int().positive()
});

export const projectSchema = z.strictObject({
  id: slugSchema,
  title: text,
  category: z.enum(['development', 'ai-ml', 'photography', 'video-editing']),
  description: text,
  technologies: textList,
  featured: z.boolean(),
  status: text.optional(),
  thumbnail: projectImageSchema.optional(),
  gallery: z.array(projectImageSchema).optional(),
  overview: text.optional(),
  problem: text.optional(),
  features: textList.optional(),
  architecture: text.optional(),
  learnings: textList.optional(),
  githubUrl: httpsUrl.optional(),
  liveDemoUrl: httpsUrl.optional(),
  videoUrl: httpsUrl.optional(),
  driveUrl: httpsUrl.optional(),
  previewUrl: mediaUrl.optional(),
  previewCaptionsUrl: mediaUrl.optional(),
  previewHasAudio: z.boolean().optional()
});

export const projectsSchema = z.array(projectSchema);

export const technologySchema = z.strictObject({
  id: slugSchema,
  name: text,
  stage: z.enum(['used', 'learning', 'planned'])
});

export const technologyCategorySchema = z.strictObject({
  id: slugSchema,
  title: text,
  technologies: z.array(technologySchema),
  wide: z.boolean().optional()
});

export const skillsSchema = z.array(technologyCategorySchema);

export const timelineEntrySchema = z.strictObject({
  id: slugSchema,
  kind: z.enum(['professional', 'education', 'certification']),
  title: text,
  organization: text,
  start: dateSchema.optional(),
  end: dateSchema.optional(),
  current: z.boolean().optional(),
  location: text.optional(),
  employmentType: text.optional(),
  description: text.optional(),
  highlights: textList.optional(),
  technologies: textList.optional(),
  credentialUrl: httpsUrl.optional()
});

export const professionalEntrySchema = timelineEntrySchema.extend({
  kind: z.literal('professional')
});
export const educationEntrySchema = timelineEntrySchema.extend({
  kind: z.literal('education')
});
export const certificationEntrySchema = timelineEntrySchema.extend({
  kind: z.literal('certification')
});

export const experienceSchema = z.array(professionalEntrySchema);
export const educationSchema = z.array(educationEntrySchema);
export const certificationsSchema = z.array(certificationEntrySchema);

export const portfolioSnapshotSchema = z.strictObject({
  profile: profileSchema,
  projects: projectsSchema,
  skills: skillsSchema,
  experience: experienceSchema,
  education: educationSchema,
  certifications: certificationsSchema
}).superRefine((snapshot, context) => {
  const ids = new Set<string>();
  snapshot.projects.forEach((project, index) => {
    if (ids.has(project.id)) {
      context.addIssue({
        code: 'custom',
        path: ['projects', index, 'id'],
        message: 'Project IDs must be unique'
      });
    }
    ids.add(project.id);
  });
});

export type Profile = z.infer<typeof profileSchema>;
export type PortfolioProject = z.infer<typeof projectSchema>;
export type TechnologyCategory = z.infer<typeof technologyCategorySchema>;
export type TimelineEntry = z.infer<typeof timelineEntrySchema>;
export type ProfessionalExperience = z.infer<typeof professionalEntrySchema>;
export type Education = z.infer<typeof educationEntrySchema>;
export type Certification = z.infer<typeof certificationEntrySchema>;
export type PortfolioSnapshot = z.infer<typeof portfolioSnapshotSchema>;
