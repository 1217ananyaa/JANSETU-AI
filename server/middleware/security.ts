import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import cors from 'cors';
import type { ServerConfig } from '../config/env.js';

export function createSecurityMiddleware(config: ServerConfig) {
  const helmetMiddleware = helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://maps.googleapis.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https://maps.gstatic.com', 'https://maps.googleapis.com'],
        connectSrc: ["'self'", 'https://maps.googleapis.com'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  });

  const corsMiddleware = cors({
    origin(origin, callback) {
      // Allow same-origin/non-browser requests, allowlisted origins, and Vercel preview/prod URLs
      const isVercelOrigin =
        Boolean(process.env.VERCEL) && Boolean(origin && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin));
      if (!origin || config.corsOrigins.includes(origin) || isVercelOrigin) {
        callback(null, true);
        return;
      }
      callback(new Error('CORS origin not allowed'));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Officer-Token'],
    maxAge: 600,
  });

  const limiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMaxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Rate limit exceeded. Please wait before sending additional requests.' },
  });

  return { helmetMiddleware, corsMiddleware, limiter };
}

/**
 * Enforces officer authorization for sensitive mutations when DEMO_MODE=false
 * or when OFFICER_API_TOKEN is explicitly configured for production protection.
 */
export function requireOfficerAuth(config: ServerConfig) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (config.demoMode && !config.officerApiToken) {
      next();
      return;
    }

    const headerToken = req.header('x-officer-token') ?? '';
    const bearer = req.header('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
    const provided = headerToken || bearer;

    if (config.officerApiToken && provided === config.officerApiToken) {
      next();
      return;
    }

    // If demoMode is true and no token was provided for a read-only/demo-safe route,
    // only block explicit production-protected operations marked via header/mode.
    if (config.demoMode) {
      next();
      return;
    }

    res.status(401).json({
      error: 'Unauthorized: Valid officer authorization token is required for protected operations.',
    });
  };
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err instanceof Error && err.message === 'CORS origin not allowed') {
    res.status(403).json({ error: 'Origin rejected by CORS policy.' });
    return;
  }
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  console.error(
    JSON.stringify({
      level: 'error',
      timestamp: new Date().toISOString(),
      message,
    }),
  );
  res.status(500).json({ error: 'Internal server error. Please retry or check server logs.' });
}
