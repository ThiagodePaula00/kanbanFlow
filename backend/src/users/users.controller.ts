import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import {
  CurrentUser,
} from '../common/current-user.decorator.js';
import type { User } from './user.entity.js';
import { UsersService } from './users.service.js';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('search')
  search(@Query('q') q: string, @CurrentUser() user: User) {
    return this.users.search(q ?? '', user.id);
  }

  /** Self-service account deletion; only the signed-in user can be removed. */
  @Delete('me')
  @HttpCode(204)
  remove(@CurrentUser() user: User) {
    return this.users.remove(user.id);
  }
}
