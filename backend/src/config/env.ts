import { z } from 'zod';

const originSchema = z.string().refine((value) => {
  try {
    const url = new URL(value);
    return (
      ['http:', 'https:'].includes(url.protocol) &&
      url.origin === value
    );
  } catch {
    return false;
  }
}, 'Expected an exact HTTP or HTTPS origin');

const boolSchema = z.enum(['true', 'false']).transform((value) => value === 'true');

const optionalEmail = z.preprocess(
  (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().trim().email().max(254).optional()
);

const optionalKey = z.preprocess(
  (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().trim().min(1).max(256).optional()
);

const blankToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const supabaseUrl = z.preprocess(
  blankToUndefined,
  z.string().trim().refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' &&
        !url.username && !url.password &&
        url.pathname === '/' && !url.search && !url.hash &&
        (value === url.origin || value === url.origin + '/');
    } catch {
      return false;
    }
  }, 'Expected an HTTPS project origin').optional()
);

const publishableKey = z.preprocess(
  blankToUndefined,
  z.string().trim().regex(/^sb_publishable_[A-Za-z0-9_-]+$/).optional()
);

const aiServiceOrigin = z.string().refine((value) => {
  try {
    const url = new URL(value);
    return url.origin === value && !url.username && !url.password &&
      (url.protocol === 'https:' ||
        (url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)));
  } catch {
    return false;
  }
}, 'Expected an HTTPS origin or local HTTP origin');

const aiProxyToken = z.preprocess(
  blankToUndefined,
  z.string().regex(/^[A-Za-z0-9_-]{32,128}$/).optional()
);

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),

  CORS_ORIGINS: z.string()
    .default('http://localhost:4200')
    .transform((value) =>
      value.split(',').map((origin) => origin.trim()).filter(Boolean)
    )
    .pipe(z.array(originSchema).min(1)),

  JSON_BODY_LIMIT: z.enum(['8kb', '16kb', '32kb']).default('16kb'),

  RATE_LIMIT_WINDOW_MS: z.coerce.number()
    .int().min(1000).max(3600000).default(60000),

  RATE_LIMIT_MAX: z.coerce.number()
    .int().min(1).max(1000).default(100),

  SWAGGER_ENABLED: boolSchema.optional(),
  DEPLOYMENT_TARGET: z.enum(['local', 'vercel']).default('local'),
  QUOTA_TOKEN: z.preprocess(blankToUndefined, z.string().regex(/^[a-f0-9]{64}$/).optional()),
  AI_VERCEL_BYPASS: z.preprocess(blankToUndefined, z.string().min(16).max(512).regex(/^[A-Za-z0-9_-]+$/).optional()),

  PORTFOLIO_DATA_SOURCE: z.enum(['static', 'supabase']).default('static'),
  SUPABASE_URL: supabaseUrl,
  SUPABASE_PUBLISHABLE_KEY: publishableKey,

  AI_ENABLED: boolSchema.default(false),
  AI_SERVICE_URL: aiServiceOrigin.default('http://127.0.0.1:8000'),
  AI_PROXY_TOKEN: aiProxyToken,
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(90000),
  AI_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(4).default(4),

  CONTACT_ENABLED: boolSchema.default(false),
  CONTACT_PROVIDER: z.literal('resend').default('resend'),
  CONTACT_FROM_EMAIL: optionalEmail,
  CONTACT_TO_EMAIL: optionalEmail,
  CONTACT_API_KEY: optionalKey,
  CONTACT_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(10000),
  CONTACT_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).max(3600000).default(900000),
  CONTACT_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(20).default(5)
}).superRefine((config, context) => {
  if (config.DEPLOYMENT_TARGET === 'vercel') {
    if (config.NODE_ENV !== 'production' || config.PORTFOLIO_DATA_SOURCE !== 'supabase' ||
        !config.QUOTA_TOKEN || !config.SUPABASE_URL ||
        !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(config.SUPABASE_URL) || config.CONTACT_ENABLED || config.SWAGGER_ENABLED === true ||
        config.CORS_ORIGINS.some(origin => !origin.startsWith('https://'))) {
      context.addIssue({ code: 'custom', path: ['DEPLOYMENT_TARGET'],
        message: 'Vercel requires production, Supabase, quota credentials, HTTPS origins, and disabled contact/docs' });
    }
    if (config.AI_ENABLED && (!config.AI_VERCEL_BYPASS ||
        !/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(config.AI_SERVICE_URL))) {
      context.addIssue({ code: 'custom', path: ['AI_SERVICE_URL'],
        message: 'Vercel AI requires a protected Vercel HTTPS origin and automation bypass' });
    }
  }
  if (config.PORTFOLIO_DATA_SOURCE === 'supabase') {
    for (const field of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'] as const) {
      if (!config[field]) {
        context.addIssue({ code: 'custom', path: [field], message: 'Required in Supabase mode' });
      }
    }
  }

  if (config.AI_ENABLED) {
    const local = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(?::[0-9]+)?$/.test(config.AI_SERVICE_URL);
    if ((!local || config.NODE_ENV === 'production') && !config.AI_PROXY_TOKEN) {
      context.addIssue({ code: 'custom', path: ['AI_PROXY_TOKEN'], message: 'Required for remote or production AI' });
    }
    if (config.NODE_ENV === 'production' && !config.AI_SERVICE_URL.startsWith('https://')) {
      context.addIssue({ code: 'custom', path: ['AI_SERVICE_URL'], message: 'Production AI requires HTTPS' });
    }
  }

  if (!config.CONTACT_ENABLED) return;

  for (const field of ['CONTACT_FROM_EMAIL', 'CONTACT_TO_EMAIL', 'CONTACT_API_KEY'] as const) {
    if (!config[field]) {
      context.addIssue({ code: 'custom', path: [field], message: 'Required when contact is enabled' });
    }
  }

  if (config.NODE_ENV === 'production' && config.CONTACT_FROM_EMAIL?.toLowerCase().endsWith('@resend.dev')) {
    context.addIssue({
      code: 'custom', path: ['CONTACT_FROM_EMAIL'],
      message: 'Production requires a verified sender domain'
    });
  }
}).transform((config) => ({
  ...config,
  SWAGGER_ENABLED: config.SWAGGER_ENABLED ?? config.NODE_ENV !== 'production'
}));

export type AppConfig = z.infer<typeof envSchema>;

export function parseEnv(
  env: Record<string, unknown> = process.env
): AppConfig {
  const result = envSchema.safeParse(env);

  if (!result.success) {
    const fields = result.error.issues
      .map((issue) => issue.path.join('.'))
      .join(', ');

    throw new Error(`Invalid environment configuration: ${fields}`);
  }

  return result.data;
}
