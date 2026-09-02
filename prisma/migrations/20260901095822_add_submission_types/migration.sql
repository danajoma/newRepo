-- AlterTable
ALTER TABLE "Submission" ADD COLUMN     "link_url" TEXT,
ADD COLUMN     "submission_type" TEXT NOT NULL DEFAULT 'FILE',
ADD COLUMN     "text_content" TEXT,
ALTER COLUMN "file_url" DROP NOT NULL;
