import express, { Express } from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { createApiRouter } from './routes/sosRoutes';
import { createSosController } from './controllers/sosController';
import { SosService } from './services/sosService';
import { errorHandler } from './middleware/errorHandler';

export interface AppOptions {
  db: Database.Database;
  corsOrigin?: string;
  serveStatic?: boolean;
  staticDir?: string;
}

export function createApp(options: AppOptions): Express {
  const app = express();
  const { db } = options;

  const corsOriginEnv = options.corsOrigin ?? process.env.CORS_ORIGIN ?? '*';
  const origin =
    corsOriginEnv === '*'
      ? true
      : corsOriginEnv
          .split(',')
          .map((item) => item.trim().replace(/\/+$/, ''))
          .filter(Boolean);

  app.use(
    cors({
      origin,
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    })
  );

  app.use(express.json({ limit: '256kb' }));

  const apiRouter = createApiRouter(db);
  app.use('/api', apiRouter);

  // Root-level /health endpoint in addition to /api/health
  const sosService = new SosService(db);
  const controller = createSosController(db, sosService);
  app.get('/health', controller.getHealth);

  // Unknown /api/* routes always return JSON 404 (never HTML)
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'Not found' });
  });

  // Serve built React frontend in production (or when staticDir exists and serveStatic is enabled)
  const shouldServeStatic =
    options.serveStatic ?? process.env.NODE_ENV === 'production';

  const staticDir =
    options.staticDir ?? path.resolve(process.cwd(), 'dist', 'client');

  if (shouldServeStatic && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));

    // SPA fallback for non-API routes
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path === '/health') {
        next();
        return;
      }
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.status(200).json({
        ok: true,
        service: 'hoplink-dispatch-api',
        health: '/api/health',
        sos: '/api/sos',
      });
    });
  }

  app.use(errorHandler);

  return app;
}
