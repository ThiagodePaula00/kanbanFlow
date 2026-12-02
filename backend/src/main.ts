import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule, ObserveInstrument } from './app.module.js';
import { corsOptions } from './common/cors.js';

async function bootstrap() {
  const instrument =
    process.env.OBSERVE_APP_KEY && process.env.OBSERVE_APP_SECRET
      ? { instrument: ObserveInstrument }
      : {};
  const app = await NestFactory.create(AppModule, {
    ...instrument,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );
  // Baseline browser hardening: content-type sniffing, frame embedding,
  // referrer leakage and (for any HTML the API may return) a restrictive CSP.
  // helmet also hides the X-Powered-By banner.
  app.use(helmet());
  app.enableCors(corsOptions());

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
await bootstrap();
