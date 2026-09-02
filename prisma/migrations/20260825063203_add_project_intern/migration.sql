-- CreateTable
CREATE TABLE "ProjectIntern" (
    "id" SERIAL NOT NULL,
    "project_id" INTEGER NOT NULL,
    "intern_id" INTEGER NOT NULL,

    CONSTRAINT "ProjectIntern_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProjectIntern_project_id_intern_id_key" ON "ProjectIntern"("project_id", "intern_id");

-- AddForeignKey
ALTER TABLE "ProjectIntern" ADD CONSTRAINT "ProjectIntern_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectIntern" ADD CONSTRAINT "ProjectIntern_intern_id_fkey" FOREIGN KEY ("intern_id") REFERENCES "Interns"("id") ON DELETE CASCADE ON UPDATE CASCADE;
