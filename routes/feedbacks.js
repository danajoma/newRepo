const express = require("express");
const router = express.Router();

const { PrismaClient } = require("../generated/prisma");
const { PrismaPg } = require("@prisma/adapter-pg");

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL
});

const prisma = new PrismaClient({
    adapter
});

const authMiddleware = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");


// ======================================================
// GET FEEDBACK CHAT FOR TASK
// GET /feedback/task/:taskId
// ======================================================

router.get(
    "/task/:taskId",
    authMiddleware,
    allowRoles("ADMIN", "SUPERVISOR", "INTERN"),
    async (req, res) => {

        try {

            const taskId = Number(req.params.taskId);

            if (!taskId) {
                return res.status(400).json({
                    message: "Invalid task ID"
                });
            }


            const task = await prisma.tasks.findUnique({
                where: {
                    id: taskId
                },

                include: {
                    project: true,
                    taskInterns: true
                }
            });


            if (!task) {
                return res.status(404).json({
                    message: "Task not found"
                });
            }


            // ==================================================
            // AUTHORIZATION
            // ==================================================

            if (req.user.role === "SUPERVISOR") {

                if (
                    task.project?.supervisor_id !==
                    req.user.id
                ) {

                    return res.status(403).json({
                        message:
                            "You cannot view feedback for this task"
                    });

                }

            }


            if (req.user.role === "INTERN") {

                const isAssigned =
                    task.taskInterns?.some(
                        taskIntern =>
                            Number(taskIntern.intern_id) ===
                            Number(req.user.id)
                    );


                if (!isAssigned) {

                    return res.status(403).json({
                        message:
                            "You are not assigned to this task"
                    });

                }

            }


            // ==================================================
            // GET ALL MESSAGES
            // ==================================================

            const feedbacks =
                await prisma.feedbacks.findMany({

                    where: {
                        task_id: taskId
                    },

                    include: {
                        intern: {
                            include: {
                                user: true
                            }
                        },

                        supervisor: {
                            include: {
                                user: true
                            }
                        }
                    },

                    orderBy: {
                        date: "asc"
                    }

                });


            res.json(feedbacks);

        } catch (error) {

            console.error(
                "GET FEEDBACK ERROR:",
                error
            );

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// ======================================================
// CREATE FEEDBACK MESSAGE
// POST /feedback
// ======================================================

router.post(
    "/",
    authMiddleware,
    allowRoles("SUPERVISOR", "INTERN"),
    async (req, res) => {

        try {

            const {
                task_id,
                comment,
                rating
            } = req.body;


            const taskId = Number(task_id);


            if (!taskId) {

                return res.status(400).json({
                    message: "Task ID is required"
                });

            }


            if (
                !comment ||
                !comment.trim()
            ) {

                return res.status(400).json({
                    message: "Comment is required"
                });

            }


            // ==================================================
            // GET TASK
            // ==================================================

            const task =
                await prisma.tasks.findUnique({

                    where: {
                        id: taskId
                    },

                    include: {
                        project: true,
                        taskInterns: true
                    }

                });


            if (!task) {

                return res.status(404).json({
                    message: "Task not found"
                });

            }


            // ==================================================
            // SUPERVISOR
            // ==================================================

            if (
                req.user.role === "SUPERVISOR"
            ) {

                if (
                    task.project?.supervisor_id !==
                    req.user.id
                ) {

                    return res.status(403).json({
                        message:
                            "You cannot send feedback for this task"
                    });

                }

            }


            // ==================================================
            // INTERN
            // ==================================================

            let internId;


            if (
                req.user.role === "INTERN"
            ) {

                const assignedIntern =
                    task.taskInterns?.find(
                        taskIntern =>
                            Number(
                                taskIntern.intern_id
                            ) ===
                            Number(req.user.id)
                    );


                if (!assignedIntern) {

                    return res.status(403).json({
                        message:
                            "You are not assigned to this task"
                    });

                }


                internId =
                    Number(req.user.id);

            }


            // ==================================================
            // SUPERVISOR NEEDS INTERN ID
            // ==================================================

            if (
                req.user.role === "SUPERVISOR"
            ) {

                internId =
                    Number(req.body.intern_id);


                if (!internId) {

                    return res.status(400).json({
                        message:
                            "Intern ID is required"
                    });

                }


                const isAssigned =
                    task.taskInterns?.some(
                        taskIntern =>
                            Number(
                                taskIntern.intern_id
                            ) === internId
                    );


                if (!isAssigned) {

                    return res.status(400).json({
                        message:
                            "This intern is not assigned to this task"
                    });

                }

            }


            // ==================================================
            // CREATE MESSAGE
            // ==================================================

            const feedback =
                await prisma.feedbacks.create({

                    data: {

                        task_id: taskId,

                        intern_id:
                            internId,

                        supervisor_id:
                            task.project.supervisor_id,

                        comment:
                            comment.trim(),

                        rating:
                            rating !== undefined &&
                            rating !== null &&
                            rating !== ""
                                ? Number(rating)
                                : 0,

                        date:
                            new Date()

                    },

                    include: {

                        intern: {
                            include: {
                                user: true
                            }
                        },

                        supervisor: {
                            include: {
                                user: true
                            }
                        }

                    }

                });


            res.status(201).json(
                feedback
            );

        } catch (error) {

            console.error(
                "CREATE FEEDBACK ERROR:",
                error
            );

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// ======================================================
// UPDATE FEEDBACK MESSAGE
// PUT /feedback/:id
// ======================================================

router.put(
    "/:id",
    authMiddleware,
    allowRoles("SUPERVISOR", "INTERN"),
    async (req, res) => {

        try {

            const feedbackId =
                Number(req.params.id);


            const feedback =
                await prisma.feedbacks.findUnique({

                    where: {
                        id: feedbackId
                    }

                });


            if (!feedback) {

                return res.status(404).json({
                    message: "Feedback not found"
                });

            }


            // Only the supervisor can edit
            // supervisor messages.
            if (
                req.user.role === "SUPERVISOR" &&
                feedback.supervisor_id !==
                req.user.id
            ) {

                return res.status(403).json({
                    message:
                        "You cannot update this feedback"
                });

            }


            // Intern can only edit messages
            // belonging to their own intern ID.
            if (
                req.user.role === "INTERN" &&
                feedback.intern_id !==
                req.user.id
            ) {

                return res.status(403).json({
                    message:
                        "You cannot update this feedback"
                });

            }


            if (
                !req.body.comment ||
                !req.body.comment.trim()
            ) {

                return res.status(400).json({
                    message:
                        "Comment is required"
                });

            }


            const updatedFeedback =
                await prisma.feedbacks.update({

                    where: {
                        id: feedbackId
                    },

                    data: {

                        comment:
                            req.body.comment.trim()

                    }

                });


            res.json(
                updatedFeedback
            );

        } catch (error) {

            console.error(
                "UPDATE FEEDBACK ERROR:",
                error
            );

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// ======================================================
// DELETE FEEDBACK MESSAGE
// DELETE /feedback/:id
// ======================================================

router.delete(
    "/:id",
    authMiddleware,
    allowRoles("SUPERVISOR", "INTERN"),
    async (req, res) => {

        try {

            const feedbackId =
                Number(req.params.id);


            const feedback =
                await prisma.feedbacks.findUnique({

                    where: {
                        id: feedbackId
                    }

                });


            if (!feedback) {

                return res.status(404).json({
                    message: "Feedback not found"
                });

            }


            if (
                req.user.role === "SUPERVISOR" &&
                feedback.supervisor_id !==
                req.user.id
            ) {

                return res.status(403).json({
                    message:
                        "You cannot delete this feedback"
                });

            }


            if (
                req.user.role === "INTERN" &&
                feedback.intern_id !==
                req.user.id
            ) {

                return res.status(403).json({
                    message:
                        "You cannot delete this feedback"
                });

            }


            await prisma.feedbacks.delete({

                where: {
                    id: feedbackId
                }

            });


            res.json({
                message:
                    "Feedback deleted successfully"
            });

        } catch (error) {

            console.error(
                "DELETE FEEDBACK ERROR:",
                error
            );

            res.status(500).json({
                error: error.message
            });

        }

    }
);


module.exports = router;