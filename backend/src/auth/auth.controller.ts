import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { CurrentUser } from '../common/current-user.decorator.js';
import { toUserView } from '../common/mappers.js';
import type { User } from '../users/user.entity.js';
import {
  ACCESS_TOKEN_COOKIE,
  accessCookieOptions,
  readCookie,
  REFRESH_TOKEN_COOKIE,
  refreshCookieOptions,
} from './auth.cookies.js';
import { LoginDto, RegisterDto } from './auth.dto.js';
import { AuthService, type AuthSession } from './auth.service.js';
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
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.startSession(response, await this.auth.register(dto));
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
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.startSession(response, await this.auth.login(dto));
  }

  /** Silently renews the session from the 30-day refresh cookie. */
  @Post('refresh')
  @HttpCode(200)
  @Throttle({ short: { limit: 60, ttl: 60_000 } })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = readCookie(request.headers.cookie, REFRESH_TOKEN_COOKIE);
    return this.startSession(response, await this.auth.refresh(token));
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) response: Response) {
    this.clearSession(response);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: User) {
    return toUserView(user);
  }

  /**
   * Writes both tokens as httpOnly cookies and returns only the profile, so
   * the tokens never reach JavaScript (and an XSS cannot steal them).
   */
  private startSession(response: Response, session: AuthSession) {
    response.cookie(
      ACCESS_TOKEN_COOKIE,
      session.accessToken,
      accessCookieOptions(),
    );
    response.cookie(
      REFRESH_TOKEN_COOKIE,
      session.refreshToken,
      refreshCookieOptions(),
    );
    return { user: session.user };
  }

  private clearSession(response: Response) {
    response.clearCookie(ACCESS_TOKEN_COOKIE, { path: '/' });
    response.clearCookie(REFRESH_TOKEN_COOKIE, { path: '/' });
  }
}
