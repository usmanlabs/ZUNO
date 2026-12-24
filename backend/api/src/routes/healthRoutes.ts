import { Router } from 'express';
import { API_VERSION } from '../../../config/constants';
import { checkWorkerHealth } from '../../../services/workerClient';
import { sendSuccess } from '../utils/response';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  try {
    const worker = await checkWorkerHealth();
    sendSuccess(res, {
      status: 'ok',
      apiVersion: API_VERSION,
      worker: { reachable: true, ...worker },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Worker unreachable.';
    res.status(503).json({
      ok: false,
      data: {
        status: 'degraded',
        apiVersion: API_VERSION,
        worker: { reachable: false, error: message },
      },
      error: {
        code: 'WORKER_UNREACHABLE',
        message,
        retryable: true,
      },
    });
  }
});
