import './zod-openapi.js';
import { OpenAPIRegistry, OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import type { z } from 'zod';
import { errorResponseSchema, successEnvelope } from '../utils/api-response.js';
import { healthSchema } from '../modules/health/health.schema.js';
import {
  profileSchema, projectsSchema, projectSchema, projectParamsSchema,
  skillsSchema, experienceSchema, educationSchema, certificationsSchema
} from '../modules/portfolio/portfolio.schema.js';
import { chatRequestSchema, chatResponseSchema } from '../modules/chat/chat.schema.js';
import { contactRequestSchema, contactAcceptedSchema } from '../modules/contact/contact.schema.js';

export function createOpenApiDocument() {
  const registry = new OpenAPIRegistry();
  const error = (description: string) => ({
    description,
    content: { 'application/json': { schema: errorResponseSchema } }
  });
  const success = (schema: z.ZodType, description = 'Successful response') => ({
    description,
    content: { 'application/json': { schema: successEnvelope(schema) } }
  });
  const commonErrors = {
    400: error('Malformed request or validation failure'),
    403: error('Origin not allowed'),
    429: error('Rate limit exceeded'),
    500: error('Unexpected server error')
  };

  const read = (
    path: string, tag: string, summary: string, schema: z.ZodType,
    params?: typeof projectParamsSchema
  ) => {
    registry.registerPath({
      method: 'get', path, tags: [tag], summary,
      description: 'No query parameters are supported.',
      ...(params ? { request: { params } } : {}),
      responses: {
        200: success(schema), ...commonErrors,
        ...(params ? { 404: error('Project not found') } : {})
      }
    });
  };

  read('/health', 'Health', 'Check application health', healthSchema);
  read('/api/v1/profile', 'Portfolio', 'Get public profile', profileSchema);
  read('/api/v1/projects', 'Portfolio', 'List projects', projectsSchema);
  read('/api/v1/projects/{slug}', 'Portfolio', 'Get project by slug (existing project ID)', projectSchema, projectParamsSchema);
  read('/api/v1/skills', 'Portfolio', 'List technology categories', skillsSchema);
  read('/api/v1/experience', 'Portfolio', 'List professional experience', experienceSchema);
  read('/api/v1/education', 'Portfolio', 'List education', educationSchema);
  read('/api/v1/certifications', 'Portfolio', 'List certifications', certificationsSchema);

  registry.registerPath({
    method: 'post', path: '/api/v1/contact', tags: ['Contact'],
    summary: 'Submit a contact enquiry',
    description: 'Sends an email only when contact delivery is enabled. The recipient and subject are fixed by the server. HTTP 202 indicates provider acceptance, not inbox delivery. The optional website honeypot must be empty. No query parameters are supported.',
    request: {
      body: {
        required: true,
        content: {
          'application/json': {
            schema: contactRequestSchema,
            example: { name: 'Portfolio visitor', email: 'visitor@example.com', message: 'Hello, I would like to discuss a project.' }
          }
        }
      }
    },
    responses: {
      202: success(contactAcceptedSchema, 'Email provider accepted the request'),
      ...commonErrors,
      413: error('Request body too large'),
      415: error('Unsupported media type'),
      502: error('Email provider error or unknown outcome'),
      503: error('Contact disabled or email provider temporarily unavailable')
    }
  });

  registry.registerPath({
    method: 'post', path: '/api/v1/chat', tags: ['Assistant'],
    summary: 'Ask the portfolio assistant',
    description: 'Validated, bounded, grounded chat. No query parameters are supported.',
    request: { body: { required: true, content: { 'application/json': { schema: chatRequestSchema } } } },
    responses: {
      200: success(chatResponseSchema), ...commonErrors,
      413: error('Request body too large'), 415: error('Unsupported media type'),
      502: error('Invalid assistant response'), 503: error('Assistant unavailable'),
      504: error('Assistant timeout')
    }
  });

  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'DSN — Beyond the Code API',
      version: '1.0.0',
      description: 'Public portfolio, health and contact API. Responses include a server-generated request ID.'
    },
    servers: [{ url: '/' }],
    tags: [
      { name: 'Health', description: 'Application availability' },
      { name: 'Portfolio', description: 'Read-only public portfolio content' },
      { name: 'Contact', description: 'Contact delivery; disabled until configured' },
      { name: 'Assistant', description: 'Grounded public portfolio assistance' }
    ]
  });
}
