import 'reflect-metadata';
import { Module, type HttpException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { json, type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import { db } from './db';
import { Marketplace } from './marketplace';
import { Admin, AdminGuard } from './admin';
import { rateLimit, requireSameOrigin } from './security';

@Module({ controllers: [Marketplace, Admin], providers: [AdminGuard] })
class AppModule {}

async function start() {
  if (process.env.NODE_ENV === 'production' && !process.env.APP_ORIGIN?.startsWith('https://')) {
    throw new Error('Configure an HTTPS APP_ORIGIN for the production API.');
  }
  await db.$connect();
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  app.enableShutdownHooks();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      rateLimit('request:' + req.ip, 500);
      if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !(req.method === 'POST' && req.path === '/api/payments/webhook')) {
        requireSameOrigin(req.get('origin'), req.get('x-marketplace'));
      }
      next();
    } catch (error) {
      const failure = error as HttpException;
      res.status(failure.getStatus()).json({ message: failure.message });
    }
  });
  app.use(json({
    limit: '3mb',
    verify(req: Request & { rawBody?: Buffer }, _res, buffer) {
      if (req.url === '/api/payments/webhook') req.rawBody = buffer;
    }
  }));
  await app.listen(Number(process.env.API_PORT ?? 4000), process.env.API_HOST ?? '127.0.0.1');
}

start().catch(error => {
  console.error('API startup failed:', error instanceof Error ? error.name : 'Unknown error');
  process.exitCode = 1;
  void db.$disconnect();
});
