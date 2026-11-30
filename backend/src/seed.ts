/**
 * Idempotent development seed.
 *
 * Run with `npm run db:seed` (builds first) or `node dist/seed.js`.
 *
 * Every record is matched by its natural key before insertion: users by email,
 * boards by title and owner, columns by title, and tasks by title within a
 * board. Existing records are left untouched, so re-running the seed neither
 * duplicates data nor rewrites edits, and a partially seeded board is repaired
 * without recreating what already exists. The `board.seeded` activity is logged
 * once per board.
 */
import { NestFactory } from '@nestjs/core';
import { hash } from 'bcryptjs';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module.js';
import { Activity } from './boards/activity.entity.js';
import { BoardMember } from './boards/board-member.entity.js';
import { Board } from './boards/board.entity.js';
import { BoardColumn } from './boards/column.entity.js';
import { Task } from './boards/task.entity.js';
import { BoardRole, TaskPriority } from './common/enums.js';
import { User } from './users/user.entity.js';

const PASSWORD = 'password123';

const people = [
  { name: 'Alex Morgan', email: 'alex@kanbanflow.app' },
  { name: 'Jamie Lee', email: 'jamie@kanbanflow.app' },
  { name: 'Sam Kim', email: 'sam@kanbanflow.app' },
  { name: 'Taylor Reed', email: 'taylor@kanbanflow.app' },
];

const dayOffset = (days: number) => {
  const date = new Date();
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  const dataSource = app.get(DataSource);
  const users = dataSource.getRepository(User);
  const boards = dataSource.getRepository(Board);
  const members = dataSource.getRepository(BoardMember);
  const columns = dataSource.getRepository(BoardColumn);
  const tasks = dataSource.getRepository(Task);
  const activities = dataSource.getRepository(Activity);

  const hashPassword = await hash(PASSWORD, 10);
  const saved = new Map<string, User>();

  for (const person of people) {
    let user = await users.findOne({ where: { email: person.email } });
    if (!user) {
      user = await users.save(
        users.create({ ...person, password: hashPassword, avatar: null }),
      );
      console.log(`created user ${person.email}`);
    }
    saved.set(person.email, user);
  }

  const alex = saved.get('alex@kanbanflow.app')!;
  const jamie = saved.get('jamie@kanbanflow.app')!;
  const sam = saved.get('sam@kanbanflow.app')!;
  const taylor = saved.get('taylor@kanbanflow.app')!;

  const boardSeeds = [
    {
      title: 'Product launch',
      description: 'Ship the first public release of kanbanFlow.',
      color: 'emerald',
      participants: [alex, jamie, sam, taylor],
      columns: ['To Do', 'In Progress', 'Review', 'Done'],
      tasks: [
        {
          title: 'Map out the onboarding journey',
          description: 'Document the current steps and mark friction points.',
          priority: TaskPriority.High,
          column: 'To Do',
          assignee: alex,
          due: 4,
        },
        {
          title: 'Write launch announcement',
          priority: TaskPriority.Medium,
          column: 'To Do',
          assignee: jamie,
          due: 7,
        },
        {
          title: 'Set up analytics events',
          description: 'Track activation, invites, and first task creation.',
          priority: TaskPriority.High,
          column: 'To Do',
          assignee: sam,
          due: -2,
        },
        {
          title: 'Review homepage copy',
          priority: TaskPriority.Low,
          column: 'In Progress',
          assignee: jamie,
          due: 1,
        },
        {
          title: 'Design welcome email',
          priority: TaskPriority.Medium,
          column: 'In Progress',
          assignee: alex,
          due: 3,
        },
        {
          title: 'Build invite flow',
          description: 'Invite by email with a shareable workspace link.',
          priority: TaskPriority.Urgent,
          column: 'Review',
          assignee: taylor,
          due: 2,
        },
        {
          title: 'Agree on launch metrics',
          priority: TaskPriority.Low,
          column: 'Done',
          assignee: sam,
          due: -5,
        },
        {
          title: 'Create social templates',
          priority: TaskPriority.Medium,
          column: 'Done',
          assignee: taylor,
          due: -3,
        },
      ],
    },
    {
      title: 'Website refresh',
      description: 'A new marketing site focused on the product story.',
      color: 'emerald',
      participants: [alex, jamie, taylor],
      columns: ['To Do', 'In Progress', 'Done'],
      tasks: [
        {
          title: 'Audit current pages',
          priority: TaskPriority.Medium,
          column: 'To Do',
          assignee: jamie,
          due: 5,
        },
        {
          title: 'Draft new information architecture',
          priority: TaskPriority.High,
          column: 'In Progress',
          assignee: alex,
          due: 3,
        },
        {
          title: 'Migrate blog posts',
          priority: TaskPriority.Low,
          column: 'Done',
          assignee: taylor,
          due: -1,
        },
      ],
    },
    {
      title: 'Team hiring',
      description: 'Hire the first two engineers for the platform team.',
      color: 'amber',
      participants: [alex, sam],
      columns: ['To Do', 'In Progress', 'Done'],
      tasks: [
        {
          title: 'Write the backend job description',
          priority: TaskPriority.High,
          column: 'To Do',
          assignee: alex,
          due: 6,
        },
        {
          title: 'Screen first applicants',
          priority: TaskPriority.Medium,
          column: 'In Progress',
          assignee: sam,
          due: 2,
        },
        {
          title: 'Define the interview loop',
          priority: TaskPriority.Medium,
          column: 'Done',
          assignee: alex,
          due: -4,
        },
      ],
    },
  ];

  for (const seed of boardSeeds) {
    let board = await boards.findOne({
      where: { title: seed.title, ownerId: alex.id },
    });

    if (!board) {
      board = await boards.save(
        boards.create({
          title: seed.title,
          description: seed.description,
          color: seed.color,
          ownerId: alex.id,
        }),
      );
      console.log(`created board ${seed.title}`);
    }

    for (const user of seed.participants) {
      const exists = await members.findOne({
        where: { boardId: board.id, userId: user.id },
      });
      if (exists) continue;
      await members.save(
        members.create({
          boardId: board.id,
          userId: user.id,
          role: user.id === alex.id ? BoardRole.Owner : BoardRole.Member,
        }),
      );
    }

    const columnMap = new Map<string, BoardColumn>();
    for (const [index, title] of seed.columns.entries()) {
      let column = await columns.findOne({
        where: { boardId: board.id, title },
      });
      if (!column) {
        column = await columns.save(
          columns.create({
            boardId: board.id,
            title,
            position: (index + 1) * 1000,
          }),
        );
      }
      columnMap.set(title, column);
    }

    for (const [index, item] of seed.tasks.entries()) {
      const column = columnMap.get(item.column);
      if (!column) continue;

      const exists = await tasks.findOne({
        where: { boardId: board.id, title: item.title },
      });
      if (exists) continue;

      await tasks.save(
        tasks.create({
          boardId: board.id,
          columnId: column.id,
          title: item.title,
          description: item.description ?? null,
          priority: item.priority,
          dueDate: dayOffset(item.due),
          assigneeId: item.assignee.id,
          createdById: alex.id,
          position: (index + 1) * 1000,
        }),
      );
    }

    const seededActivity = await activities.findOne({
      where: { boardId: board.id, action: 'board.seeded' },
    });
    if (!seededActivity) {
      await activities.save(
        activities.create({
          boardId: board.id,
          userId: alex.id,
          action: 'board.seeded',
          message: `${alex.name} created the board`,
          metadata: { seeded: true },
        }),
      );
    }
  }

  console.log(`seed finished — sign in with ${people[0].email} / ${PASSWORD}`);
  await app.close();
}

main().catch((error) => {
  console.error('seed failed', error);
  process.exitCode = 1;
});
