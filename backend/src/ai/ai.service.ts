import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { GoogleGenAI } from '@google/genai';
import { Repository } from 'typeorm';
import { ActivitiesService } from '../boards/activities.service.js';
import { touchBoard } from '../common/board-timestamp.js';
import { Board } from '../boards/board.entity.js';
import { BoardColumn } from '../boards/column.entity.js';
import { ColumnsService } from '../boards/columns.service.js';
import { Task } from '../boards/task.entity.js';
import { TaskPriority } from '../common/enums.js';
import {
  normalizePriority,
  toColumnView,
  toTaskView,
} from '../common/mappers.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import type { User } from '../users/user.entity.js';
import type { BreakdownDto, GenerateTasksDto } from './ai.dto.js';

type TaskSuggestion = {
  title: string;
  description: string;
  priority: string;
};

type SummaryPayload = {
  headline: string;
  completed: string[];
  inProgress: string[];
  risks: string[];
  recommendations: string[];
};

const labelOf = (value: TaskPriority) =>
  value.charAt(0).toUpperCase() + value.slice(1);

const clamp = (value: number | undefined, min: number, max: number) =>
  Math.min(max, Math.max(min, value ?? min));

/** Safely reads a scalar from model output without stringifying objects. */
const textOf = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

/** Removes markdown fences and picks the outermost JSON block. */
function extractJson(text: string): unknown {
  const cleaned = text
    .replace(/^\s*```(?:json)?/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    const arrayStart = cleaned.indexOf('[');
    const arrayEnd = cleaned.lastIndexOf(']');
    if (arrayStart >= 0 && arrayEnd > arrayStart) {
      try {
        return JSON.parse(cleaned.slice(arrayStart, arrayEnd + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly model: string;
  private readonly client: GoogleGenAI | null;

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(Board)
    private readonly boards: Repository<Board>,
    @InjectRepository(BoardColumn)
    private readonly columns: Repository<BoardColumn>,
    @InjectRepository(Task)
    private readonly tasks: Repository<Task>,
    private readonly columnsService: ColumnsService,
    private readonly activities: ActivitiesService,
    private readonly realtime: RealtimeService,
  ) {
    this.model = this.config.get<string>('GEMINI_MODEL') ?? 'gemini-2.0-flash';
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    this.client = apiKey ? new GoogleGenAI({ apiKey }) : null;
  }

  async generateTasks(
    boardId: string,
    dto: GenerateTasksDto,
    actor: User,
  ) {
    const count = clamp(dto.count, 1, 15);
    const suggestions = await this.suggestTasks(dto.goal, count);

    if (!dto.columnId && !dto.column) {
      return { source: this.client ? 'gemini' : 'local', tasks: suggestions };
    }

    const column = await this.columnsService.require(boardId, dto);
    const raw = await this.tasks
      .createQueryBuilder('task')
      .select('MAX(task.position)', 'max')
      .where('task.column_id = :columnId', { columnId: column.id })
      .getRawOne<{ max: string | null }>();

    let position = (Number(raw?.max) || 0) + 1000;
    const created: Task[] = [];

    for (const suggestion of suggestions) {
      const task = await this.tasks.save(
        this.tasks.create({
          boardId,
          columnId: column.id,
          // Attach the already-loaded column so views need no extra query.
          column,
          title: suggestion.title,
          description: suggestion.description || null,
          priority:
            normalizePriority(suggestion.priority) ?? TaskPriority.Medium,
          position,
          createdById: actor.id,
        }),
      );
      position += 1000;
      created.push(task);
    }

    await touchBoard(this.boards, boardId);
    await this.activities.log({
      boardId,
      userId: actor.id,
      action: 'ai.generated',
      message: `${actor.name} generated ${created.length} tasks with AI`,
      metadata: { goal: dto.goal, columnId: column.id },
    });

    // New tasks are unassigned, and the column was loaded above, so the saved
    // entities already contain every relation a task view needs.
    const views = created.map((task) => {
      const view = toTaskView(task);
      this.realtime.emit(boardId, 'task:created', view);
      return view;
    });

    return {
      source: this.client ? 'gemini' : 'local',
      column: toColumnView(column),
      tasks: views,
    };
  }

  async breakdown(boardId: string, dto: BreakdownDto) {
    let title = dto.title?.trim() ?? '';
    let description = dto.description?.trim() ?? '';

    if (dto.taskId) {
      const task = await this.tasks.findOne({
        where: { id: dto.taskId, boardId },
      });
      if (!task) throw new NotFoundException('Task not found');
      title = task.title;
      description = task.description ?? '';
    }

    if (!title) throw new NotFoundException('Provide a task to break down');

    const count = clamp(dto.count, 1, 12);
    const tasks = await this.suggestBreakdown(title, description, count);
    return { source: this.client ? 'gemini' : 'local', tasks };
  }

  async summary(boardId: string) {
    const board = await this.boards.findOne({ where: { id: boardId } });
    if (!board) throw new NotFoundException('Board not found');

    const [columns, tasks] = await Promise.all([
      this.columns.find({ where: { boardId }, order: { position: 'ASC' } }),
      this.tasks.find({
        where: { boardId },
        relations: { column: true, assignee: true },
      }),
    ]);

    const fallback = this.localSummary(columns, tasks);
    const prompt = [
      'You are a Scrum Master reviewing a Kanban board.',
      'Reply with a single JSON object with keys: headline (string),',
      'completed (string[]), inProgress (string[]), risks (string[]),',
      'recommendations (string[]). Use short, concrete sentences.',
      '',
      `Board: ${board.title}`,
      `Columns: ${columns.map((column) => column.title).join(', ') || 'none'}`,
      'Tasks:',
      ...tasks.map(
        (task) =>
          `- [${task.column?.title ?? '?'}][${task.priority}] ${task.title}` +
          (task.assignee ? ` (assignee: ${task.assignee.name})` : '') +
          (task.dueDate
            ? ` (due: ${task.dueDate.toISOString().slice(0, 10)})`
            : ''),
      ),
    ].join('\n');

    const generated = await this.ask<SummaryPayload>(prompt);
    return {
      source: generated ? 'gemini' : 'local',
      ...this.sanitizeSummary(generated, fallback),
      stats: {
        total: tasks.length,
        progress: fallback.progress,
      },
    };
  }

  private async suggestTasks(goal: string, count: number) {
    const prompt = [
      'Turn the following project goal into a prioritized backlog.',
      `Return a JSON array with exactly ${count} objects and the shape`,
      '{"title": string, "description": string, "priority": "low"|"medium"|"high"|"urgent"}.',
      'Titles must be under 200 characters and descriptions under 1000.',
      'Do not wrap the JSON in markdown.',
      '',
      `Goal: ${goal}`,
    ].join('\n');

    const generated = await this.ask<unknown>(prompt);
    return this.sanitizeTasks(generated, count) ?? this.localTasks(goal, count);
  }

  private async suggestBreakdown(
    title: string,
    description: string,
    count: number,
  ) {
    const prompt = [
      'Break the task below into smaller, sequential subtasks.',
      `Return a JSON array with ${count} objects shaped like`,
      '{"title": string, "description": string, "priority": "low"|"medium"|"high"|"urgent"}.',
      'Do not wrap the JSON in markdown.',
      '',
      `Task: ${title}`,
      description ? `Details: ${description}` : '',
    ].join('\n');

    const generated = await this.ask<unknown>(prompt);
    return (
      this.sanitizeTasks(generated, count) ??
      this.localBreakdown(title, count)
    );
  }

  private async ask<T>(prompt: string): Promise<T | null> {
    if (!this.client) return null;
    try {
      const response = await this.client.models.generateContent({
        model: this.model,
        contents: prompt,
        config: { responseMimeType: 'application/json', temperature: 0.6 },
      });
      const text = response.text ?? '';
      if (!text) return null;
      return extractJson(text) as T;
    } catch (cause) {
      this.logger.warn(
        `Gemini request failed, using local fallback: ${
          cause instanceof Error ? cause.message : String(cause)
        }`,
      );
      return null;
    }
  }

  private sanitizeTasks(
    payload: unknown,
    count: number,
  ): TaskSuggestion[] | null {
    const list = Array.isArray(payload)
      ? payload
      : (payload as { tasks?: unknown })?.tasks;

    if (!Array.isArray(list) || !list.length) return null;

    return list
      .slice(0, count)
      .map((item) => {
        const record = (item ?? {}) as Record<string, unknown>;
        const title = textOf(record.title).trim();
        if (!title) return null;

        return {
          title: title.slice(0, 200),
          description: textOf(record.description).trim().slice(0, 1000),
          priority: labelOf(
            normalizePriority(
              typeof record.priority === 'string'
                ? record.priority
                : undefined,
            ) ?? TaskPriority.Medium,
          ),
        };
      })
      .filter((item): item is TaskSuggestion => item !== null);
  }

  private sanitizeSummary(
    payload: SummaryPayload | null,
    fallback: SummaryPayload & { progress: number },
  ) {
    if (!payload) return fallback;

    const list = (value: unknown) =>
      Array.isArray(value)
        ? value.map((item) => String(item)).filter(Boolean)
        : [];

    return {
      headline: String(payload.headline ?? fallback.headline),
      completed: list(payload.completed),
      inProgress: list(payload.inProgress),
      risks: list(payload.risks),
      recommendations: list(payload.recommendations),
      progress: fallback.progress,
    };
  }

  private localTasks(goal: string, count: number): TaskSuggestion[] {
    const clean = goal.trim().replace(/\s+/g, ' ');
    const templates = [
      {
        title: `Define scope for ${clean}`,
        description: 'Agree on goals, constraints, and what is out of scope.',
        priority: TaskPriority.High,
      },
      {
        title: `Draft an approach for ${clean}`,
        description: 'Sketch the solution and list the main technical steps.',
        priority: TaskPriority.High,
      },
      {
        title: `Build the first version of ${clean}`,
        description: 'Deliver a minimal usable slice to validate the idea.',
        priority: TaskPriority.Medium,
      },
      {
        title: `Review ${clean} with the team`,
        description: 'Collect feedback and decide what to ship next.',
        priority: TaskPriority.Medium,
      },
      {
        title: `Test ${clean} end to end`,
        description: 'Cover the happy path and the most likely failure cases.',
        priority: TaskPriority.Medium,
      },
      {
        title: `Announce ${clean}`,
        description: 'Prepare the release note and let the team know.',
        priority: TaskPriority.Low,
      },
      {
        title: `Measure results of ${clean}`,
        description: 'Track adoption and note what to improve next cycle.',
        priority: TaskPriority.Low,
      },
    ];

    return Array.from({ length: count }, (_, index) => {
      const template = templates[index % templates.length];
      return {
        title: template.title.slice(0, 200),
        description: template.description,
        priority: labelOf(template.priority),
      };
    });
  }

  private localBreakdown(title: string, count: number): TaskSuggestion[] {
    const templates = [
      `Define scope for “${title}”`,
      `Draft an approach for “${title}”`,
      `Build the core of “${title}”`,
      `Review “${title}” with the team`,
      `Test “${title}”`,
      `Ship “${title}”`,
      `Document “${title}”`,
      `Monitor “${title}” after release`,
    ];

    return Array.from({ length: Math.min(count, templates.length) }, (_, index) => ({
      title: templates[index].slice(0, 200),
      description: 'Generated from the parent task.',
      priority: labelOf(index < 2 ? TaskPriority.High : TaskPriority.Medium),
    }));
  }

  private localSummary(columns: BoardColumn[], tasks: Task[]) {
    const doneTitles = new Set(
      columns
        .filter((column) => /done|complete|shipped/i.test(column.title))
        .map((column) => column.id),
    );
    const progressTitles = new Set(
      columns
        .filter((column) => /progress|doing|review|testing/i.test(column.title))
        .map((column) => column.id),
    );

    const completed = tasks
      .filter((task) => doneTitles.has(task.columnId))
      .map((task) => task.title);
    const inProgress = tasks
      .filter((task) => progressTitles.has(task.columnId))
      .map((task) => task.title);
    const open = tasks.filter((task) => !doneTitles.has(task.columnId));
    const risks = open
      .filter(
        (task) =>
          task.priority === TaskPriority.Urgent ||
          task.priority === TaskPriority.High,
      )
      .map((task) => `“${task.title}” is ${task.priority} priority`);
    const recommendations = open
      .slice(0, 3)
      .map((task) => `Move “${task.title}” forward`);

    const progress = tasks.length
      ? Math.round((completed.length / tasks.length) * 100)
      : 0;

    return {
      headline: tasks.length
        ? `The board is ${progress}% complete with ${open.length} open task${
            open.length === 1 ? '' : 's'
          }.`
        : 'This board has no tasks yet.',
      completed,
      inProgress,
      risks,
      recommendations,
      progress,
    };
  }
}
