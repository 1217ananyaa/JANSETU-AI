import { getServerConfig } from './config/env.js';
import { createApp } from './app.js';

const config = getServerConfig();
const app = createApp(config);

app.listen(config.port, () => {
  console.log(
    JSON.stringify({
      level: 'info',
      service: 'jansetu-ai-api',
      port: config.port,
      demoMode: config.demoMode,
      geminiConfigured: Boolean(config.geminiApiKey),
      timestamp: new Date().toISOString(),
    }),
  );
});
