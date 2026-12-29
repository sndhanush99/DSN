import { z } from 'zod';
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';

// Loaded once before API schema modules by app.ts and openapi.ts.
extendZodWithOpenApi(z);
