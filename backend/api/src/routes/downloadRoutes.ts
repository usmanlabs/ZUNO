import { Router } from 'express';
import {
  handleCancelDownload,
  handleCreateDownload,
  handleGetDownload,
} from '../controllers/downloadController';

export const downloadRouter = Router();

downloadRouter.post('/', handleCreateDownload);
downloadRouter.get('/:id', handleGetDownload);
downloadRouter.post('/:id/cancel', handleCancelDownload);
