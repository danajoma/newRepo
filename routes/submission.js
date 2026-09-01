const express = require("express");

const router = express.Router();

const { PrismaClient } = require("../generated/prisma");
const { PrismaPg } = require("@prisma/adapter-pg");

const authMiddleware = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL
});

const prisma = new PrismaClient({
    adapter
});


// ======================================================
// CREATE SUBMISSION - INTERN
// ======================================================

router.post(
    "/",
    authMiddleware,
    allowRoles("INTERN"),
    async (req, res) => {

        try {

            const taskId = Number(req.body.task_id);
            const fileUrl = req.body.file_url;


            // ------------------------------------------
            // VALIDATE INPUT
            // ------------------------------------------

            if (!taskId || !fileUrl) {

                return res.status(400).json({
                    message: "task_id and file_url are required"
                });

            }


            // ------------------------------------------
            // CHECK TASK ASSIGNMENT
            // ------------------------------------------

            const taskIntern = await prisma.taskIntern.findFirst({

                where: {
                    task_id: taskId,
                    intern_id: req.user.id
                }

            });


            if (!taskIntern) {

                return res.status(404).json({
                    message: "Task not found or not assigned to you"
                });

            }


            // ------------------------------------------
            // CHECK TASK STATUS
            // ------------------------------------------

            if (
                taskIntern.status !== "IN_PROGRESS" &&
                taskIntern.status !== "FAILED"
            ) {

                return res.status(400).json({
                    message:
                        "Task must be IN_PROGRESS or FAILED before submitting"
                });

            }


            // ------------------------------------------
            // CREATE SUBMISSION
            // ------------------------------------------

            const submission = await prisma.submission.create({

                data: {

                    intern_id: req.user.id,

                    task_id: taskId,

                    submission_date: new Date(),

                    status: "PENDING",

                    file_url: fileUrl

                }

            });


            // ------------------------------------------
            // TASK → SUBMITTED
            // ------------------------------------------

            await prisma.taskIntern.update({

                where: {
                    id: taskIntern.id
                },

                data: {
                    status: "SUBMITTED"
                }

            });


            // ------------------------------------------
            // RESPONSE
            // ------------------------------------------

            res.status(201).json({

                message: "Submission created successfully",

                submission

            });


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// ======================================================
// GET MY SUBMISSIONS - INTERN
// ======================================================

router.get(
    "/my",
    authMiddleware,
    allowRoles("INTERN"),
    async (req, res) => {

        try {

            const submissions = await prisma.submission.findMany({

                where: {
                    intern_id: req.user.id
                },

                include: {
                    task: true
                },

                orderBy: {
                    submission_date: "desc"
                }

            });


            res.json(submissions);


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// ======================================================
// GET SUBMISSIONS FOR TASK - SUPERVISOR
// ======================================================

router.get(
    "/task/:taskId",
    authMiddleware,
    allowRoles("SUPERVISOR"),
    async (req, res) => {

        try {

            const taskId = Number(req.params.taskId);


            // ------------------------------------------
            // GET TASK
            // ------------------------------------------

            const task = await prisma.tasks.findUnique({

                where: {
                    id: taskId
                },

                include: {
                    project: true
                }

            });


            if (!task) {

                return res.status(404).json({
                    message: "Task not found"
                });

            }


            // ------------------------------------------
            // CHECK SUPERVISOR
            // ------------------------------------------

            if (
                task.project.supervisor_id !== req.user.id
            ) {

                return res.status(403).json({
                    message: "You cannot view these submissions"
                });

            }


            // ------------------------------------------
            // GET SUBMISSIONS
            // ------------------------------------------

            const submissions =
                await prisma.submission.findMany({

                    where: {
                        task_id: taskId
                    },

                    include: {

                        intern: {

                            include: {
                                user: true
                            }

                        }

                    },

                    orderBy: {
                        submission_date: "desc"
                    }

                });


            res.json(submissions);


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// ======================================================
// REVIEW SUBMISSION - SUPERVISOR
// ======================================================

router.patch(
    "/:id/review",
    authMiddleware,
    allowRoles("SUPERVISOR"),
    async (req, res) => {

        try {

            const submissionId = Number(req.params.id);

            const { decision } = req.body;


            // ------------------------------------------
            // VALIDATE DECISION
            // ------------------------------------------

            if (
                decision !== "COMPLETED" &&
                decision !== "FAILED"
            ) {

                return res.status(400).json({
                    message:
                        "Decision must be COMPLETED or FAILED"
                });

            }


            // ------------------------------------------
            // GET SUBMISSION
            // ------------------------------------------

            const submission =
                await prisma.submission.findUnique({

                    where: {
                        id: submissionId
                    },

                    include: {

                        task: {

                            include: {
                                project: true
                            }

                        }

                    }

                });


            if (!submission) {

                return res.status(404).json({
                    message: "Submission not found"
                });

            }


            // ------------------------------------------
            // CHECK SUPERVISOR
            // ------------------------------------------

            if (
                submission.task.project.supervisor_id !==
                req.user.id
            ) {

                return res.status(403).json({
                    message:
                        "You cannot review this submission"
                });

            }


            // ------------------------------------------
            // ONLY PENDING CAN BE REVIEWED
            // ------------------------------------------

            if (submission.status !== "PENDING") {

                return res.status(400).json({
                    message:
                        "This submission has already been reviewed"
                });

            }


            // ------------------------------------------
            // UPDATE SUBMISSION
            // ------------------------------------------

            const updatedSubmission =
                await prisma.submission.update({

                    where: {
                        id: submissionId
                    },

                    data: {

                        status:
                            decision === "COMPLETED"
                                ? "APPROVED"
                                : "REJECTED"

                    }

                });


            // ------------------------------------------
            // GET TASK-INTERN
            // ------------------------------------------

            const taskIntern =
                await prisma.taskIntern.findFirst({

                    where: {

                        task_id: submission.task_id,

                        intern_id: submission.intern_id

                    }

                });


            // ------------------------------------------
            // UPDATE TASK-INTERN STATUS
            // ------------------------------------------

            if (taskIntern) {

                await prisma.taskIntern.update({

                    where: {
                        id: taskIntern.id
                    },

                    data: {

                        status: decision

                    }

                });

            }


            // ------------------------------------------
            // RESPONSE
            // ------------------------------------------

            res.json({

                message:
                    decision === "COMPLETED"
                        ? "Submission approved and task completed"
                        : "Submission rejected and task returned to intern",

                submission: updatedSubmission

            });


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);


module.exports = router;