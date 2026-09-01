/*
  Warnings:

  - You are about to drop the column `status` on the `Tasks` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Tasks" DROP COLUMN "status";

-- CreateTable
CREATE TABLE "TaskIntern" (
    "id" SERIAL NOT NULL,
    "task_id" INTEGER NOT NULL,
    "intern_id" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',

    CONSTRAINT "TaskIntern_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TaskIntern_task_id_intern_id_key" ON "TaskIntern"("task_id", "intern_id");

-- AddForeignKey
ALTER TABLE "TaskIntern" ADD CONSTRAINT "TaskIntern_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "Tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskIntern" ADD CONSTRAINT "TaskIntern_intern_id_fkey" FOREIGN KEY ("intern_id") REFERENCES "Interns"("id") ON DELETE CASCADE ON UPDATE CASCADE;
