-- AlterEnum: add Jira-style statuses (additive, safe on existing rows)
ALTER TYPE "TaskStatus" ADD VALUE IF NOT EXISTS 'BACKLOG' BEFORE 'TODO';
ALTER TYPE "TaskStatus" ADD VALUE IF NOT EXISTS 'IN_REVIEW' BEFORE 'DONE';

-- CreateEnum
CREATE TYPE "TaskPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- AlterTable: all new columns are nullable or defaulted, so existing rows stay valid
ALTER TABLE "Task" ADD COLUMN "priority" "TaskPriority" NOT NULL DEFAULT 'MEDIUM',
ADD COLUMN "position" INTEGER NOT NULL DEFAULT 1000,
ADD COLUMN "dueDate" TIMESTAMP(3),
ADD COLUMN "reporterId" TEXT;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "Task_projectId_status_position_idx" ON "Task"("projectId", "status", "position");
CREATE INDEX "Task_assigneeId_idx" ON "Task"("assigneeId");
CREATE INDEX "Comment_taskId_createdAt_idx" ON "Comment"("taskId", "createdAt");
CREATE INDEX "Project_workspaceId_idx" ON "Project"("workspaceId");
