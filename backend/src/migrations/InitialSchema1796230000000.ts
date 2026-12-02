import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1796230000000 implements MigrationInterface {
  name = 'InitialSchema1796230000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "board_members_role_enum" AS ENUM ('owner', 'admin', 'member');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
      DO $$ BEGIN
        CREATE TYPE "invitations_role_enum" AS ENUM ('owner', 'admin', 'member');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
      DO $$ BEGIN
        CREATE TYPE "invitations_status_enum" AS ENUM ('pending', 'accepted', 'declined');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
      DO $$ BEGIN
        CREATE TYPE "tasks_priority_enum" AS ENUM ('low', 'medium', 'high', 'urgent');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;

      CREATE TABLE IF NOT EXISTS "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(120) NOT NULL,
        "email" character varying(180) NOT NULL,
        "password" character varying NOT NULL,
        "avatar" character varying,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email")
      );

      CREATE TABLE IF NOT EXISTS "boards" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "title" character varying(160) NOT NULL,
        "description" text,
        "color" character varying(32),
        "owner_id" uuid NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_boards_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_boards_owner_id" FOREIGN KEY ("owner_id")
          REFERENCES "users"("id") ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS "board_members" (
        "board_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "role" "board_members_role_enum" NOT NULL DEFAULT 'member',
        "joined_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_board_members" PRIMARY KEY ("board_id", "user_id"),
        CONSTRAINT "FK_board_members_board_id" FOREIGN KEY ("board_id")
          REFERENCES "boards"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_board_members_user_id" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS "columns" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "board_id" uuid NOT NULL,
        "title" character varying(120) NOT NULL,
        "position" integer NOT NULL DEFAULT 1000,
        "color" character varying(32),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_columns_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_columns_board_id" FOREIGN KEY ("board_id")
          REFERENCES "boards"("id") ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS "tasks" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "board_id" uuid NOT NULL,
        "column_id" uuid NOT NULL,
        "title" character varying(200) NOT NULL,
        "description" text,
        "priority" "tasks_priority_enum" NOT NULL DEFAULT 'medium',
        "due_date" TIMESTAMP WITH TIME ZONE,
        "assignee_id" uuid,
        "created_by" uuid,
        "position" integer NOT NULL DEFAULT 1000,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_tasks_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_tasks_board_id" FOREIGN KEY ("board_id")
          REFERENCES "boards"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_tasks_column_id" FOREIGN KEY ("column_id")
          REFERENCES "columns"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_tasks_assignee_id" FOREIGN KEY ("assignee_id")
          REFERENCES "users"("id") ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS "activities" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "board_id" uuid NOT NULL,
        "user_id" uuid,
        "action" character varying(60) NOT NULL,
        "message" text NOT NULL,
        "metadata" jsonb,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_activities_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_activities_board_id" FOREIGN KEY ("board_id")
          REFERENCES "boards"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_activities_user_id" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS "invitations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "board_id" uuid NOT NULL,
        "inviter_id" uuid NOT NULL,
        "invitee_id" uuid NOT NULL,
        "role" "invitations_role_enum" NOT NULL DEFAULT 'member',
        "status" "invitations_status_enum" NOT NULL DEFAULT 'pending',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "responded_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_invitations_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_invitations_board_id" FOREIGN KEY ("board_id")
          REFERENCES "boards"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_invitations_inviter_id" FOREIGN KEY ("inviter_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_invitations_invitee_id" FOREIGN KEY ("invitee_id")
          REFERENCES "users"("id") ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS "IDX_tasks_board_id" ON "tasks" ("board_id");
      CREATE INDEX IF NOT EXISTS "IDX_tasks_column_id" ON "tasks" ("column_id");
      CREATE INDEX IF NOT EXISTS "IDX_invitations_invitee_status"
        ON "invitations" ("invitee_id", "status");
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS "invitations";
      DROP TABLE IF EXISTS "activities";
      DROP TABLE IF EXISTS "tasks";
      DROP TABLE IF EXISTS "columns";
      DROP TABLE IF EXISTS "board_members";
      DROP TABLE IF EXISTS "boards";
      DROP TABLE IF EXISTS "users";
      DROP TYPE IF EXISTS "tasks_priority_enum";
      DROP TYPE IF EXISTS "invitations_status_enum";
      DROP TYPE IF EXISTS "invitations_role_enum";
      DROP TYPE IF EXISTS "board_members_role_enum";
    `);
  }
}
