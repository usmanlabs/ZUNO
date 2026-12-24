import { Router } from 'express';
import { handleGetFileInfo, handleStreamFile } from '../controllers/fileController';

export const fileRouter = Router();

fileRouter.get('/:id', handleGetFileInfo);
fileRouter.get('/:id/stream', handleStreamFile);
