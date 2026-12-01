import dotenv from 'dotenv';

dotenv.config();

export interface ServerConfig {
  port: number;
  nodeEnv: string;
  corsOrigins: string[];
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  demoMode: boolean;
  officerApiToken: string;
  geminiApiKey: string;
  geminiModel: string;
  geminiEmbeddingModel: string;
  googleMapsClientKeyConfigured: boolean;
  googleCloudProjectId: string;
  googleSpeechApiKey: string;
  googleTranslateApiKey: string;
  firebaseProjectId: string;
  firebaseClientEmail: string;
  firebasePrivateKey: string;
}

export function getServerConfig(): ServerConfig {
  const corsRaw = process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173';
  const origins = corsRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (process.env.VERCEL_URL) {
    origins.push(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    origins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  return {
    port: Number(process.env.PORT ?? 4000),
    nodeEnv: process.env.NODE_ENV ?? 'development',
    corsOrigins: origins,
    rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000),
    rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? 120),
    demoMode: (process.env.DEMO_MODE ?? 'true').toLowerCase() !== 'false',
    officerApiToken: process.env.OFFICER_API_TOKEN ?? '',
    geminiApiKey: process.env.GEMINI_API_KEY ?? '',
    geminiModel: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
    geminiEmbeddingModel: process.env.GEMINI_EMBEDDING_MODEL ?? 'text-embedding-004',
    googleMapsClientKeyConfigured: Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY),
    googleCloudProjectId: process.env.GOOGLE_CLOUD_PROJECT_ID ?? '',
    googleSpeechApiKey: process.env.GOOGLE_CLOUD_SPEECH_API_KEY ?? '',
    googleTranslateApiKey: process.env.GOOGLE_CLOUD_TRANSLATE_API_KEY ?? '',
    firebaseProjectId: process.env.FIREBASE_PROJECT_ID ?? '',
    firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL ?? '',
    firebasePrivateKey: (process.env.FIREBASE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n'),
  };
}
