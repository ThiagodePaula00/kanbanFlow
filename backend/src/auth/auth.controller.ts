import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../common/current-user.decorator.js';
import { toUserView } from '../common/mappers.js';
import type { User } from '../users/user.entity.js';
import { LoginDto, RegisterDto } from './auth.dto.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Throttled: the endpoint creates accounts and hashes passwords. */
  @Post('register')
  @Throttle({
    short: { limit: 5, ttl: 60_000 },
    long: { limit: 30, ttl: 60 * 60_000 },
  })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  /**
   * Throttled per IP: without a limit, a leaked email address can be brute
   * forced (or stuffed with breached passwords) at full request speed.
   */
  @Post('login')
  @HttpCode(200)
  @Throttle({
    short: { limit: 5, ttl: 60_000 },
    long: { limit: 30, ttl: 60 * 60_000 },
  })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: User) {
    return toUserView(user);
  }
}
