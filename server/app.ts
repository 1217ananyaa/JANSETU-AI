import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { getServerConfig, type ServerConfig } from './config/env.js';
import { createSecurityMiddleware, errorHandler } from './middleware/security.js';
import { createApiRouter } from './routes/api.js';

export function createApp(customConfig?: ServerConfig) {
  const config = customConfig ?? getServerConfig();
  const app = express();

  const { helmetMiddleware, corsMiddleware, limiter } = createSecurityMiddleware(config);
  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(express.json({ limit: '3mb' }));
  app.use('/api', limiter);

  app.use('/api', createApiRouter(config));

  // Serve built frontend in production when dist exists
  const distDir = path.resolve(process.cwd(), 'dist');
  if (config.nodeEnv === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
