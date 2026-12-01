import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { initialsOf } from '../common/mappers.js';
import { User } from './user.entity.js';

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
    const query = this.users
      .createQueryBuilder('user')
      .where('LOWER(user.email) = LOWER(:email)', { email });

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
   */
  async search(term: string, currentUserId: string) {
    const query = term.trim();
    if (query.length < 2) return [];

    const results = await this.users.find({
      where: [{ name: ILike(`%${query}%`) }, { email: ILike(`%${query}%`) }],
      take: 10,
      order: { name: 'ASC' },
    });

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

  /**
   * Deletes the account and everything that belongs to it. Boards the user
   * owns cascade to their columns, tasks and activity; memberships and
   * invitations cascade too, and tasks assigned to them become unassigned.
   */
  async remove(id: string) {
    const result = await this.users.delete({ id });
    if (!result.affected) throw new NotFoundException('User not found');
  }
}
