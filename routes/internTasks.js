const express = require("express");

const router = express.Router();

const {
    PrismaClient
} = require("../generated/prisma");

const {
    PrismaPg
} = require("@prisma/adapter-pg");

const authMiddleware =
    require("../middleware/auth.middleware");

const allowRoles =
    require("../middleware/role.middleware");


const adapter = new PrismaPg({

    connectionString:
        process.env.DATABASE_URL

});


const prisma = new PrismaClient({

    adapter

});


// ===========================================
// GET MY TASKS
// ===========================================

router.get(
    "/",
    authMiddleware,
    allowRoles("INTERN"),
    async (req, res) => {

        try {

            const taskInterns =
                await prisma.taskIntern.findMany({

                    where: {

                        intern_id:
                            req.user.id

                    },

                    include: {

                        task: {

                            include: {

                                project: true,

                                submissions: {

                                    where: {

                                        intern_id:
                                            req.user.id

                                    }

                                },

                                feedbacks: {

                                    where: {

                                        intern_id:
                                            req.user.id

                                    }

                                }

                            }

                        }

                    },

                    orderBy: {

                        task: {

                            deadline:
                                "asc"

                        }

                    }

                });


            const tasks =
                taskInterns.map(
                    (taskIntern) => ({

                        task_id:
                            taskIntern.task.id,

                        project_id:
                            taskIntern.task.project_id,

                        title:
                            taskIntern.task.title,

                        description:
                            taskIntern.task.description,

                        deadline:
                            taskIntern.task.deadline,

                        documentation:
                            taskIntern.task.documentation,

                        status:
                            taskIntern.status,

                        intern_id:
                            taskIntern.intern_id,

                        project:
                            taskIntern.task.project,

                        submissions:
                            taskIntern.task.submissions,

                        feedbacks:
                            taskIntern.task.feedbacks

                    })
                );


            res.json(tasks);

        } catch (error) {

            console.error(
                "GET INTERN TASKS ERROR:",
                error
            );

            res.status(500).json({

                error:
                    error.message

            });

        }

    }
);


// ===========================================
// GET MY TASK BY ID
// ===========================================

router.get(
    "/:id",
    authMiddleware,
    allowRoles("INTERN"),
    async (req, res) => {

        try {

            const taskId =
                Number(req.params.id);


            if (Number.isNaN(taskId)) {

                return res.status(400).json({

                    message:
                        "Invalid task ID"

                });

            }


            const taskIntern =
                await prisma.taskIntern.findUnique({

                    where: {

                        task_id_intern_id: {

                            task_id:
                                taskId,

                            intern_id:
                                req.user.id

                        }

                    },

                    include: {

                        task: {

                            include: {

                                project: true,

                                submissions: {

                                    where: {

                                        intern_id:
                                            req.user.id

                                    }

                                },

                                feedbacks: {

                                    where: {

                                        intern_id:
                                            req.user.id

                                    }

                                }

                            }

                        }

                    }

                });


            if (!taskIntern) {

                return res.status(404).json({

                    message:
                        "Task not found for this intern"

                });

            }


            res.json({

                task_id:
                    taskIntern.task.id,

                project_id:
                    taskIntern.task.project_id,

                title:
                    taskIntern.task.title,

                description:
                    taskIntern.task.description,

                deadline:
                    taskIntern.task.deadline,

                documentation:
                    taskIntern.task.documentation,

                status:
                    taskIntern.status,

                intern_id:
                    taskIntern.intern_id,

                project:
                    taskIntern.task.project,

                submissions:
                    taskIntern.task.submissions,

                feedbacks:
                    taskIntern.task.feedbacks

            });

        } catch (error) {

            console.error(
                "GET INTERN TASK ERROR:",
                error
            );

            res.status(500).json({

                error:
                    error.message

            });

        }

    }
);


// ===========================================
// START TASK
// NEW → IN_PROGRESS
// ===========================================

router.patch(
    "/:id/start",
    authMiddleware,
    allowRoles("INTERN"),
    async (req, res) => {

        try {

            const taskId =
                Number(req.params.id);


            if (Number.isNaN(taskId)) {

                return res.status(400).json({

                    message:
                        "Invalid task ID"

                });

            }


            const taskIntern =
                await prisma.taskIntern.findUnique({

                    where: {

                        task_id_intern_id: {

                            task_id:
                                taskId,

                            intern_id:
                                req.user.id

                        }

                    }

                });


            if (!taskIntern) {

                return res.status(404).json({

                    message:
                        "Task not found for this intern"

                });

            }


            if (
                taskIntern.status !==
                "NEW"
            ) {

                return res.status(400).json({

                    message:
                        `Task cannot be started because its current status is ${taskIntern.status}`

                });

            }


            const updatedTask =
                await prisma.taskIntern.update({

                    where: {

                        task_id_intern_id: {

                            task_id:
                                taskId,

                            intern_id:
                                req.user.id

                        }

                    },

                    data: {

                        status:
                            "IN_PROGRESS"

                    }

                });


            res.json({

                message:
                    "Task started successfully",

                task_id:
                    updatedTask.task_id,

                intern_id:
                    updatedTask.intern_id,

                status:
                    updatedTask.status

            });

        } catch (error) {

            console.error(
                "START INTERN TASK ERROR:",
                error
            );

            res.status(500).json({

                error:
                    error.message

            });

        }

    }
);

// ===========================================
// UPDATE MY TASK STATUS - DRAG & DROP
// ===========================================

router.patch(
    "/:id/status",
    authMiddleware,
    allowRoles("INTERN"),
    async (req, res) => {

        try {

            const taskId = Number(req.params.id);
            const { status } = req.body;

            const allowedStatuses = [
                "NEW",
                "IN_PROGRESS",
                "SUBMITTED",
                "FAILED",
                "COMPLETED"
            ];

            if (Number.isNaN(taskId)) {
                return res.status(400).json({
                    message: "Invalid task ID"
                });
            }

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid task status"
                });
            }

            const taskIntern =
                await prisma.taskIntern.findUnique({

                    where: {
                        task_id_intern_id: {
                            task_id: taskId,
                            intern_id: req.user.id
                        }
                    }

                });

            if (!taskIntern) {
                return res.status(404).json({
                    message:
                        "Task not found for this intern"
                });
            }

            const updated =
                await prisma.taskIntern.update({

                    where: {
                        task_id_intern_id: {
                            task_id: taskId,
                            intern_id: req.user.id
                        }
                    },

                    data: {
                        status
                    }

                });

            res.json({

                message:
                    "Task status updated successfully",

                task_id: updated.task_id,

                intern_id: updated.intern_id,

                status: updated.status

            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                error: error.message
            });

        }

    }
);

module.exports = router;