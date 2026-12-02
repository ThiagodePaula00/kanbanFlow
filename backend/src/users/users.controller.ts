import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import {
  CurrentUser,
} from '../common/current-user.decorator.js';
import type { User } from './user.entity.js';
import { DeleteAccountDto } from './users.dto.js';
import { UsersService } from './users.service.js';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('search')
  @Throttle({ short: { limit: 60, ttl: 60_000 } })
  search(@Query('q') q: string, @CurrentUser() user: User) {
    return this.users.search(q ?? '', user.id);
  }

  /**
   * Self-service account deletion; only the signed-in user can be removed, and
   * only after confirming the current password. Throttled because the password
   * check is otherwise an oracle for guessing it.
   */
  @Delete('me')
  @HttpCode(204)
  @Throttle({
    short: { limit: 10, ttl: 15 * 60_000 },
    long: { limit: 30, ttl: 60 * 60_000 },
  })
  remove(@CurrentUser() user: User, @Body() dto: DeleteAccountDto) {
    return this.users.remove(user.id, dto.password);
  }
}
