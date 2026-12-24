import { env } from '../../config/env';
import { app } from './app';

app.listen(env.PORT, () => {
  console.log(`[API] Listening on http://127.0.0.1:${env.PORT} (${env.NODE_ENV})`);
});
