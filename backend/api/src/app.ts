import cors from 'cors';
import express from 'express';
import { env } from '../../config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { downloadRouter } from './routes/downloadRoutes';
import { extractRouter } from './routes/extractRoutes';
import { fileRouter } from './routes/fileRoutes';
import { healthRouter } from './routes/healthRoutes';

export const app = express();

const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((item) => item.trim());
app.use(
  cors({
    origin: allowedOrigins.includes('*') ? true : allowedOrigins,
  }),
);
app.use(express.json({ limit: '1mb' }));

app.use('/api/health', healthRouter);
app.use('/api/extract', extractRouter);
app.use('/api/download', downloadRouter);
app.use('/api/file', fileRouter);

app.use(notFoundHandler);
app.use(errorHandler);
