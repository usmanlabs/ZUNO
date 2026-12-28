import { env } from '../../config/env';
import { app } from './app';

app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`[API] Listening on http://0.0.0.0:${env.PORT} (${env.NODE_ENV})`);
});
