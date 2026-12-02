import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

/** Minimum length for the HMAC signing key (32 bytes = 256 bits). */
export const MIN_JWT_SECRET_LENGTH = 32;

/** Resolves the signing secret, refusing to start with a missing or weak key. */
export const resolveJwtSecret = (config: ConfigService) => {
  const secret = config.get<string>('JWT_SECRET')?.trim();
  if (!secret) {
    // Never fall back to a known secret: a predictable signing key would let
    // anyone mint valid tokens. The message omits the value itself.
    throw new Error(
      'JWT_SECRET is required. Configure it in the environment before starting the API.',
    );
  }
  if (secret.length < MIN_JWT_SECRET_LENGTH) {
    // Short keys are guessable/forgeable; only the length is reported, never
    // the value. Generate one with `openssl rand -hex 32`.
    throw new Error(
      `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long. Generate one with: openssl rand -hex 32`,
    );
  }
  return secret;
};

@Global()
@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: resolveJwtSecret(config),
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard],
  exports: [AuthService, JwtAuthGuard, UsersModule],
})
export class AuthModule {}
