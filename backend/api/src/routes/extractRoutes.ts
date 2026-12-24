import { Router } from 'express';
import { handleExtract } from '../controllers/extractController';

export const extractRouter = Router();

extractRouter.post('/', handleExtract);
