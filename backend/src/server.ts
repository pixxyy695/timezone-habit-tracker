import { app } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env, getJwtSecret } from './config/env.js';

const start = async () => {
  getJwtSecret();
  await connectDatabase();
  const server = app.listen(env.PORT, () => {
    console.log(`Habit Tracker API listening on port ${env.PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      void disconnectDatabase().finally(() => process.exit(0));
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

start().catch((error) => {
  console.error('Failed to start API', error);
  process.exit(1);
});
