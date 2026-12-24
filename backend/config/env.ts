import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  ALLOWED_ORIGINS: z.string().default('*'),
  WORKER_BASE_URL: z.string().url().default('http://127.0.0.1:8000'),
  WORKER_API_KEY: z.string().min(1).default('dev-local-secret'),
  REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(20000),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const details = parsed.error.flatten().fieldErrors;
  throw new Error(`Invalid API environment configuration: ${JSON.stringify(details)}`);
}

export const env = {
  ...parsed.data,
  WORKER_BASE_URL: parsed.data.WORKER_BASE_URL.replace(/\/+$/, ''),
};
