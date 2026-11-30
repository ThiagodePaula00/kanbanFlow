import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { toUserView } from '../common/mappers.js';
import { UsersService } from '../users/users.service.js';
import type { User } from '../users/user.entity.js';
import type { LoginDto, RegisterDto } from './auth.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.users.findByEmail(dto.email);
    if (existing) throw new ConflictException('Email already in use');

    const user = await this.users.create({
      name: dto.name.trim(),
      email: dto.email,
      password: await hash(dto.password, 10),
    });

    return this.session(user);
  }

  async login(dto: LoginDto) {
    const user = await this.users.findByEmail(dto.email, true);
    const valid = user
      ? await compare(dto.password, user.password)
      : false;

    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.session(user);
  }

  private async session(user: User) {
    const token = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      name: user.name,
    });

    return { user: toUserView(user), token };
  }
}
