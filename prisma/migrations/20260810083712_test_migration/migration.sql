/*
  Warnings:

  - Made the column `file_url` on table `Submission` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Submission" ALTER COLUMN "file_url" SET NOT NULL;
