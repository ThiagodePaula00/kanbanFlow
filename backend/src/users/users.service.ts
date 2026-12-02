import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { compare } from 'bcryptjs';
import { Repository } from 'typeorm';
import { initialsOf } from '../common/mappers.js';
import { User } from './user.entity.js';

/** Escapes LIKE wildcards so a search term cannot broaden the query. */
const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  findById(id: string) {
    return this.users.findOne({ where: { id } });
  }

  findByEmail(email: string, withPassword = false) {
    // Emails are stored bare: trim the input so a pasted address still matches.
    const query = this.users
      .createQueryBuilder('user')
      .where("LOWER(user.email) = LOWER(:email)", { email: email.trim() });

    if (withPassword) query.addSelect('user.password');
    return query.getOne();
  }

  async create(data: { name: string; email: string; password: string }) {
    const user = this.users.create({
      name: data.name,
      email: data.email.toLowerCase(),
      password: data.password,
      avatar: null,
    });
    return this.users.save(user);
  }

  /**
   * Used by the invite and assignee pickers. Names, avatars, and initials are
   * enough to identify someone; email addresses are intentionally not exposed
   * because any authenticated user can call this endpoint.
   *
   * Results are limited to people who already share a board with the caller.
   * Without that scope the endpoint works as a directory: anyone could probe
   * names and e-mail addresses across the whole installation.
   */
  async search(term: string, currentUserId: string) {
    const query = term.trim();
    if (query.length < 2) return [];

    const results = await this.users
      .createQueryBuilder('user')
      .where(
        '(LOWER(user.name) LIKE LOWER(:term) OR LOWER(user.email) LIKE LOWER(:term))',
        { term: `%${escapeLike(query)}%` },
      )
      .andWhere(
        `EXISTS (
          SELECT 1
            FROM board_members AS mine
            JOIN board_members AS shared ON shared.board_id = mine.board_id
           WHERE mine.user_id = :currentUserId
             AND shared.user_id = user.id
        )`,
        { currentUserId },
      )
      .orderBy('user.name', 'ASC')
      .take(10)
      .getMany();

    return results
      .filter((user) => user.id !== currentUserId)
      .map((user) => ({
        id: user.id,
        name: user.name,
        avatar: user.avatar ?? null,
        initials: initialsOf(user.name),
      }));
  }

  async requireById(id: string) {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  /** Loads the bcrypt hash that is excluded from default selects. */
  private async findWithPassword(id: string) {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id })
      .getOne();
  }

  /** True when the password matches the stored bcrypt hash. */
  async verifyPassword(id: string, password: string) {
    const user = await this.findWithPassword(id);
    if (!user) throw new NotFoundException('User not found');
    return compare(password, user.password);
  }

  /**
   * Deletes the account and everything that belongs to it. Boards the user
   * owns cascade to their columns, tasks and activity; memberships and
   * invitations cascade too, and tasks assigned to them become unassigned.
   *
   * The current password is verified first so a leaked or shared token alone is
   * not enough to destroy the account. A rejected attempt deletes nothing.
   */
  async remove(id: string, password: string) {
    const valid = await this.verifyPassword(id, password);
    if (!valid) throw new UnauthorizedException('Current password is incorrect');

    const result = await this.users.delete({ id });
    if (!result.affected) throw new NotFoundException('User not found');
  }
}
