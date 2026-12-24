import { Router } from 'express';
import { handleGetFileInfo } from '../controllers/fileController';

export const fileRouter = Router();

fileRouter.get('/:id', handleGetFileInfo);
