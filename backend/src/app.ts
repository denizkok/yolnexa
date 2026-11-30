import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, APP_VERSION } from './config/env';
import { errorHandler } from './lib/errors';
import { healthRouter } from './routes/health.routes';
import { dashboardRouter } from './routes/dashboard.routes';
import { shipmentsRouter } from './routes/shipments.routes';
import { riskRouter } from './routes/risk.routes';
import { recommendationsRouter } from './routes/recommendations.routes';
import { alertsRouter } from './routes/alerts.routes';
import { reportsRouter } from './routes/reports.routes';
import { demoRouter } from './routes/demo.routes';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.NODE_ENV === 'production' ? env.FRONTEND_ORIGIN : true,
      credentials: false,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      product: 'YOLNEXA Intelligence',
      tagline: 'Predict. Prevent. Perform.',
      version: APP_VERSION,
      status: 'running',
      apiBase: '/api',
    });
  });

  app.use('/api/health', healthRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/shipments', shipmentsRouter);
  app.use('/api/risk', riskRouter);
  app.use('/api/recommendations', recommendationsRouter);
  app.use('/api/alerts', alertsRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/demo', demoRouter);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'İstenen API uç noktası bulunamadı.',
      },
    });
  });

  app.use(errorHandler);

  return app;
}
