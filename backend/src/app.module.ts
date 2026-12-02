import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createObserveModule } from '@nestjs/observe';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AiModule } from './ai/ai.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { BoardsModule } from './boards/boards.module.js';
import { resolveSynchronize } from './common/database.js';
import { RealtimeModule } from './realtime/realtime.module.js';
import { UsersModule } from './users/users.module.js';
import { InitialSchema1796230000000 } from './migrations/InitialSchema1796230000000.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

const observabilityModules = () => {
  const appKey = process.env.OBSERVE_APP_KEY;
  const appSecret = process.env.OBSERVE_APP_SECRET;
  if (Boolean(appKey) !== Boolean(appSecret)) {
    throw new Error(
      'OBSERVE_APP_KEY and OBSERVE_APP_SECRET must both be configured',
    );
  }
  if (!appKey || !appSecret) return [];
  return [
    ObserveModule.forRoot({
      appKey,
      appSecret,
      serviceId: 'backend',
    }),
  ];
};

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Two windows: a short burst limit and an hourly ceiling, both per IP.
    // Sensitive routes override them with @Throttle (auth, account deletion).
    ThrottlerModule.forRoot({
      throttlers: [
        { name: 'short', ttl: 60_000, limit: 300 },
        { name: 'long', ttl: 60 * 60_000, limit: 5_000 },
      ],
      errorMessage: 'Too many requests. Please try again later.',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_HOST') ?? 'localhost',
        port: Number(config.get<string>('DB_PORT') ?? 5432),
        username: config.get<string>('DB_USER') ?? 'kanbanflow',
        password: config.get<string>('DB_PASSWORD') ?? 'kanbanflow',
        database: config.get<string>('DB_NAME') ?? 'kanbanflow',
        autoLoadEntities: true,
        migrations: [InitialSchema1796230000000],
        migrationsRun: true,
        synchronize: resolveSynchronize((key) => config.get<string>(key)),
      }),
    }),
    ...observabilityModules(),
    AuthModule,
    UsersModule,
    BoardsModule,
    AiModule,
    RealtimeModule,
  ],
  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
