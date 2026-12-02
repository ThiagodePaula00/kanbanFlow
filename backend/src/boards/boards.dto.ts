import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { BoardRole, TaskPriority } from '../common/enums.js';

const emptyToNull = ({ value }: { value: unknown }) =>
  value === '' || value === undefined ? null : value;

const lowercase = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.toLowerCase() : value;

/** Trims and lowercases an email so a pasted address still matches. */
const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

const toNumber = ({ value }: { value: unknown }) =>
  value === '' || value === null || value === undefined
    ? undefined
    : Number(value);

export class CreateBoardDto {
  @IsString()
  @Length(1, 160)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  color?: string;
}

export class UpdateBoardDto {
  @IsOptional()
  @IsString()
  @Length(1, 160)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  color?: string;
}

export class AddMemberDto {
  @Transform(normalizeEmail)
  @IsEmail()
  email: string;

  @IsOptional()
  @IsEnum(BoardRole)
  role?: BoardRole;
}

export class CreateInvitationDto {
  @Transform(normalizeEmail)
  @IsEmail()
  email: string;

  @IsOptional()
  @IsEnum(BoardRole)
  role?: BoardRole;
}

export class CreateColumnDto {
  @IsString()
  @Length(1, 120)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  color?: string;
}

export class UpdateColumnDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  title?: string;

  @IsOptional()
  @Transform(toNumber)
  @Type(() => Number)
  @IsInt()
  @Min(0)
  position?: number;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  color?: string;
}

export class CreateTaskDto {
  @IsString()
  @Length(1, 200)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @Transform(lowercase)
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @IsOptional()
  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  due?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  dueDate?: string | null;

  @IsOptional()
  @IsUUID()
  columnId?: string;

  /** Column title, accepted so the web client can move cards by name. */
  @IsOptional()
  @IsString()
  column?: string;

  @IsOptional()
  @IsUUID()
  assigneeId?: string;

  /** Assignee name, used by the existing task modal. */
  @IsOptional()
  @IsString()
  owner?: string;
}

export class UpdateTaskDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @Transform(lowercase)
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @IsOptional()
  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  due?: string | null;

  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  dueDate?: string | null;

  @IsOptional()
  @IsUUID()
  columnId?: string;

  @IsOptional()
  @IsString()
  column?: string;

  @IsOptional()
  @IsUUID()
  assigneeId?: string | null;

  @IsOptional()
  @IsString()
  owner?: string;

  @IsOptional()
  @Transform(toNumber)
  @IsInt()
  @Min(0)
  position?: number;
}

export class MoveTaskDto {
  @IsOptional()
  @IsUUID()
  columnId?: string;

  @IsOptional()
  @IsString()
  column?: string;

  @IsOptional()
  @Transform(toNumber)
  @IsInt()
  @Min(0)
  position?: number;

  /** Zero-based insertion index in the target column. */
  @IsOptional()
  @Transform(toNumber)
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  index?: number;
}

export class MoveColumnDto {
  /** Zero-based insertion index in the board. */
  @Transform(toNumber)
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  index: number;
}

export class TaskQueryDto {
  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsUUID()
  assigneeId?: string;

  @IsOptional()
  @IsUUID()
  columnId?: string;

  @IsOptional()
  @IsString()
  search?: string;
}
