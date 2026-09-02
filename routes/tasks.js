const taskSchema = require("../validation/task.validation");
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
const upload = require("../uploads/middleware");


// ======================================================
// GET ALL TASKS
// ======================================================

router.get("/", authMiddleware, async (req, res) => {

    try {

        let tasks;

        // ==================================================
        // ADMIN
        // ==================================================

        if (req.user.role === "ADMIN") {

            tasks = await prisma.tasks.findMany({

                include: {

                    project: true,

                    taskInterns: {
                        include: {
                            intern: {
                                include: {
                                    user: true
                                }
                            }
                        }
                    },

                    submissions: true,

                    feedbacks: true

                },

                orderBy: {
                    deadline: "asc"
                }

            });

        }

        // ==================================================
        // SUPERVISOR
        // ==================================================

        else if (req.user.role === "SUPERVISOR") {

            tasks = await prisma.tasks.findMany({

                where: {

                    project: {
                        supervisor_id: req.user.id
                    }

                },

                include: {

                    project: true,

                    taskInterns: {
                        include: {
                            intern: {
                                include: {
                                    user: true
                                }
                            }
                        }
                    },

                    submissions: true,

                    feedbacks: true

                },

                orderBy: {
                    deadline: "asc"
                }

            });

        }

        // ==================================================
        // INTERN
        // ==================================================

        else if (req.user.role === "INTERN") {

            tasks = await prisma.tasks.findMany({

                where: {

                    taskInterns: {
                        some: {
                            intern_id: req.user.id
                        }
                    }

                },

                include: {

                    project: true,

                    taskInterns: {

                        where: {
                            intern_id: req.user.id
                        },

                        include: {

                            intern: {
                                include: {
                                    user: true
                                }
                            }

                        }

                    },

                    submissions: {

                        where: {
                            intern_id: req.user.id
                        }

                    },

                    feedbacks: {

                        where: {
                            intern_id: req.user.id
                        }

                    }

                },

                orderBy: {
                    deadline: "asc"
                }

            });

        }

        else {

            return res.status(403).json({
                message: "Access denied"
            });

        }


        // ==================================================
        // FORMAT TASKS
        // ==================================================

        const formattedTasks = tasks.flatMap((task) => {

            if (!task.taskInterns?.length) {

                return [{
                    ...task,
                    status: "NEW",
                    intern_id: null,
                    taskIntern_id: null,
                    assignedIntern: null
                }];

            }

            return task.taskInterns.map((taskIntern) => ({

                ...task,

                status: taskIntern.status,

                intern_id: taskIntern.intern_id,

                taskIntern_id: taskIntern.id,

                assignedIntern: taskIntern.intern,

                // Reassignment information
                reassignment_status:
                    taskIntern.reassignment_status,

                requested_intern_id:
                    taskIntern.requested_intern_id

            }));

        });


        res.json(formattedTasks);

    } catch (error) {

        console.error("GET TASKS ERROR:", error);

        res.status(500).json({
            error: error.message
        });

    }

});


// ======================================================
// GET REASSIGNMENT REQUESTS - SUPERVISOR
// IMPORTANT:
// This route must COME BEFORE /:id
// ======================================================

router.get(
    "/reassignment-requests",
    authMiddleware,
    allowRoles("SUPERVISOR"),
    async (req, res) => {

        try {

            const requests =
                await prisma.taskIntern.findMany({

                    where: {

                        reassignment_status: "PENDING",

                        task: {

                            project: {

                                supervisor_id:
                                    req.user.id

                            }

                        }

                    },

                    include: {

                        task: true,

                        intern: {

                            include: {
                                user: true
                            }

                        }

                    }

                });


            return res.json(requests);

        } catch (error) {

            console.error(
                "GET REASSIGNMENT REQUESTS ERROR:",
                error
            );

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// ======================================================
// GET INTERNS BY PROJECT
// SUPERVISOR / ADMIN
//
// Returns ONLY the interns assigned to the selected
// project.
// This is used when creating a task.
// ======================================================

router.get(
    "/project/:projectId/interns",
    authMiddleware,
    allowRoles("SUPERVISOR", "ADMIN"),
    async (req, res) => {

        try {

            const projectId =
                Number(req.params.projectId);


            // ==================================================
            // VALIDATE PROJECT ID
            // ==================================================

            if (Number.isNaN(projectId)) {

                return res.status(400).json({

                    message:
                        "Invalid project ID"

                });

            }


            // ==================================================
            // GET PROJECT WITH ITS INTERNS
            // ==================================================

            const project =
                await prisma.projects.findUnique({

                    where: {

                        id: projectId

                    },

                    include: {

                        interns: {

                            include: {

                                intern: {

                                    include: {

                                        user: true

                                    }

                                }

                            }

                        }

                    }

                });


            // ==================================================
            // PROJECT NOT FOUND
            // ==================================================

            if (!project) {

                return res.status(404).json({

                    message:
                        "Project not found"

                });

            }


            // ==================================================
            // SUPERVISOR PERMISSION
            // ==================================================

            if (

                req.user.role === "SUPERVISOR" &&

                project.supervisor_id !== req.user.id

            ) {

                return res.status(403).json({

                    message:
                        "You can only view interns assigned to your projects"

                });

            }


            // ==================================================
            // FORMAT INTERNS
            // ==================================================

            const interns =
                project.interns.map(
                    (projectIntern) => ({

                        id:
                            projectIntern.intern.id,

                        user_id:
                            projectIntern.intern.user.id,

                        first_name:
                            projectIntern.intern.user.first_name,

                        last_name:
                            projectIntern.intern.user.last_name,

                        email:
                            projectIntern.intern.user.email

                    })
                );


            // ==================================================
            // RESPONSE
            // ==================================================

            return res.json({

                project_id:
                    project.id,

                project_name:
                    project.name,

                interns

            });

        } catch (error) {

            console.error(
                "GET PROJECT INTERNS ERROR:",
                error
            );

            return res.status(500).json({

                error:
                    error.message

            });

        }

    }
);


// ======================================================
// GET TASK BY ID
// ======================================================

router.get("/:id", authMiddleware, async (req, res) => {

    try {

        const taskId =
            Number(req.params.id);


        if (Number.isNaN(taskId)) {

            return res.status(400).json({

                message:
                    "Invalid task ID"

            });

        }


        const task =
            await prisma.tasks.findUnique({

                where: {
                    id: taskId
                },

                include: {

                    project: true,

                    taskInterns: {

                        include: {

                            intern: {

                                include: {
                                    user: true
                                }

                            }

                        }

                    },

                    submissions: true,

                    feedbacks: true

                }

            });


        if (!task) {

            return res.status(404).json({

                message:
                    "Task not found"

            });

        }


        // ==================================================
        // ADMIN
        // ==================================================

        if (req.user.role === "ADMIN") {

            return res.json(task);

        }


        // ==================================================
        // SUPERVISOR
        // ==================================================

        if (req.user.role === "SUPERVISOR") {

            if (
                task.project.supervisor_id !==
                req.user.id
            ) {

                return res.status(403).json({

                    message:
                        "You cannot view this task"

                });

            }

            return res.json(task);

        }


        // ==================================================
        // INTERN
        // ==================================================

        if (req.user.role === "INTERN") {

            const taskIntern =
                task.taskInterns.find(
                    item =>
                        item.intern_id ===
                        req.user.id
                );


            if (!taskIntern) {

                return res.status(403).json({

                    message:
                        "You cannot view this task"

                });

            }


            const ownSubmissions =
                task.submissions.filter(
                    submission =>
                        submission.intern_id ===
                        req.user.id
                );


            const ownFeedbacks =
                task.feedbacks.filter(
                    feedback =>
                        feedback.intern_id ===
                        req.user.id
                );


            return res.json({

                ...task,

                taskInterns: [taskIntern],

                submissions:
                    ownSubmissions,

                feedbacks:
                    ownFeedbacks,

                status:
                    taskIntern.status,

                intern_id:
                    req.user.id,

                reassignment_status:
                    taskIntern.reassignment_status,

                requested_intern_id:
                    taskIntern.requested_intern_id

            });

        }


        return res.status(403).json({

            message:
                "Access denied"

        });


    } catch (error) {

        console.error(
            "GET TASK BY ID ERROR:",
            error
        );

        res.status(500).json({

            error:
                error.message

        });

    }

});


// ======================================================
// CREATE TASK
// ======================================================

router.post(
    "/",
    authMiddleware,
    allowRoles("SUPERVISOR"),
    upload.single("documentation"),
    async (req, res) => {

        try {

            console.log(
                "CREATE TASK BODY:",
                req.body
            );

            console.log(
                "CREATE TASK FILE:",
                req.file
            );


            // ==================================================
            // CONVERT FORM DATA
            // ==================================================

            req.body.project_id =
                Number(req.body.project_id);


            // ==================================================
            // GET INTERN IDS
            // ==================================================

            let internIds =
                req.body.intern_ids;


            if (!Array.isArray(internIds)) {

                internIds =
                    internIds
                        ? [internIds]
                        : [];

            }


            internIds =
                internIds
                    .map(Number)
                    .filter(
                        id =>
                            !Number.isNaN(id)
                    );


            // ==================================================
            // BACKWARD COMPATIBILITY
            // ==================================================

            if (
                internIds.length === 0 &&
                req.body.intern_id
            ) {

                const oldInternId =
                    Number(
                        req.body.intern_id
                    );


                if (
                    !Number.isNaN(
                        oldInternId
                    )
                ) {

                    internIds =
                        [oldInternId];

                }

            }


            // ==================================================
            // VALIDATION
            // ==================================================

            const result =
                taskSchema.safeParse({

                    ...req.body,

                    project_id:
                        Number(
                            req.body.project_id
                        ),

                    intern_id:
                        internIds[0]

                });


            if (!result.success) {

                console.log(
                    "TASK VALIDATION ERROR:",
                    result.error.issues
                );


                return res.status(400).json({

                    error:
                        result.error.issues

                });

            }


            const {
                project_id,
                title,
                description,
                deadline
            } = result.data;


            // ==================================================
            // CHECK INTERNS
            // ==================================================

            if (internIds.length === 0) {

                return res.status(400).json({

                    message:
                        "Please select at least one intern"

                });

            }


            // ==================================================
            // CHECK PROJECT
            // ==================================================

            const project =
                await prisma.projects.findUnique({

                    where: {
                        id: project_id
                    },

                    include: {
                        interns: true
                    }

                });


            if (!project) {

                return res.status(404).json({

                    message:
                        "Project not found"

                });

            }


            // ==================================================
            // CHECK SUPERVISOR
            // ==================================================

            if (
                project.supervisor_id !==
                req.user.id
            ) {

                return res.status(403).json({

                    message:
                        "You cannot create task for this project"

                });

            }


            // ==================================================
            // CHECK ALL INTERNS
            // ==================================================

            const assignedInternIds =
                project.interns.map(
                    item =>
                        item.intern_id
                );


            const invalidIntern =
                internIds.find(
                    id =>
                        !assignedInternIds.includes(id)
                );


            if (invalidIntern) {

                return res.status(400).json({

                    message:
                        `Intern ${invalidIntern} is not assigned to this project`

                });

            }


            // ==================================================
            // CREATE TASK
            // ==================================================

            const task =
                await prisma.tasks.create({

                    data: {

                        project_id,

                        title,

                        description,

                        deadline:
                            new Date(deadline),

                        documentation:
                            req.file
                                ? `/uploads/${req.file.filename}`
                                : null

                    }

                });


            // ==================================================
            // ASSIGN TASK TO INTERNS
            // ==================================================

            await prisma.taskIntern.createMany({

                data:
                    internIds.map(
                        internId => ({

                            task_id:
                                task.id,

                            intern_id:
                                internId,

                            status:
                                "NEW"

                        })
                    ),

                skipDuplicates:
                    true

            });


            // ==================================================
            // GET CREATED TASK
            // ==================================================

            const createdTask =
                await prisma.tasks.findUnique({

                    where: {
                        id: task.id
                    },

                    include: {

                        project: true,

                        taskInterns: {

                            include: {

                                intern: {

                                    include: {
                                        user: true
                                    }

                                }

                            }

                        }

                    }

                });


            res.status(201).json({

                ...createdTask,

                status:
                    "NEW"

            });


        } catch (error) {

            console.error(
                "CREATE TASK ERROR:",
                error
            );

            res.status(500).json({

                error:
                    error.message

            });

        }

    }
);


// ======================================================
// REQUEST TASK REASSIGNMENT - INTERN
// ======================================================

router.post(
    "/:id/reassign",
    authMiddleware,
    allowRoles("INTERN"),
    async (req, res) => {

        try {

            const taskId =
                Number(req.params.id);


            const requestedInternId =
                Number(
                    req.body.requested_intern_id
                );


            // ==================================================
            // VALIDATION
            // ==================================================

            if (Number.isNaN(taskId)) {

                return res.status(400).json({
                    message:
                        "Invalid task ID"
                });

            }


            if (
                Number.isNaN(
                    requestedInternId
                )
            ) {

                return res.status(400).json({
                    message:
                        "Invalid intern ID"
                });

            }


            // Intern cannot choose himself

            if (
                requestedInternId ===
                req.user.id
            ) {

                return res.status(400).json({

                    message:
                        "You cannot reassign the task to yourself"

                });

            }


            // ==================================================
            // GET CURRENT ASSIGNMENT
            // ==================================================

            const currentTaskIntern =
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

                                project: {

                                    include: {
                                        interns: true
                                    }

                                }

                            }

                        }

                    }

                });


            if (!currentTaskIntern) {

                return res.status(404).json({

                    message:
                        "Task not found for this intern"

                });

            }


            // ==================================================
            // CHECK PENDING REQUEST
            // ==================================================

            if (
                currentTaskIntern.reassignment_status ===
                "PENDING"
            ) {

                return res.status(400).json({

                    message:
                        "A reassignment request is already pending"

                });

            }


            // ==================================================
            // CHECK TARGET INTERN
            // ==================================================

            const requestedIntern =
                await prisma.interns.findUnique({

                    where: {
                        id: requestedInternId
                    },

                    include: {

                        projects: true

                    }

                });


            if (!requestedIntern) {

                return res.status(404).json({

                    message:
                        "Requested intern not found"

                });

            }


            // ==================================================
            // CHECK SAME PROJECT
            // ==================================================

            const isInSameProject =
                currentTaskIntern
                    .task
                    .project
                    .interns
                    .some(
                        projectIntern =>
                            projectIntern.intern_id ===
                            requestedInternId
                    );


            if (!isInSameProject) {

                return res.status(400).json({

                    message:
                        "The requested intern is not assigned to this project"

                });

            }


            // ==================================================
            // CREATE REASSIGNMENT REQUEST
            // ==================================================

            const updatedTaskIntern =
                await prisma.taskIntern.update({

                    where: {
                        id:
                            currentTaskIntern.id
                    },

                    data: {

                        requested_intern_id:
                            requestedInternId,

                        reassignment_status:
                            "PENDING"

                    }

                });


            return res.json({

                message:
                    "Task reassignment request sent successfully",

                task_id:
                    taskId,

                current_intern_id:
                    req.user.id,

                requested_intern_id:
                    requestedInternId,

                reassignment_status:
                    updatedTaskIntern.reassignment_status

            });


        } catch (error) {

            console.error(
                "REQUEST TASK REASSIGNMENT ERROR:",
                error
            );

            res.status(500).json({

                error:
                    error.message

            });

        }

    }
);


// ======================================================
// APPROVE / REJECT TASK REASSIGNMENT
// SUPERVISOR
// ======================================================

router.patch(
    "/:id/reassign",
    authMiddleware,
    allowRoles("SUPERVISOR"),
    async (req, res) => {

        try {

            const taskInternId =
                Number(req.params.id);


            const {
                action
            } = req.body;


            // ==================================================
            // VALIDATION
            // ==================================================

            if (
                Number.isNaN(
                    taskInternId
                )
            ) {

                return res.status(400).json({

                    message:
                        "Invalid task assignment ID"

                });

            }


            if (
                !["APPROVE", "REJECT"]
                    .includes(action)
            ) {

                return res.status(400).json({

                    message:
                        "Action must be APPROVE or REJECT"

                });

            }


            // ==================================================
            // GET TASK ASSIGNMENT
            // ==================================================

            const taskIntern =
                await prisma.taskIntern.findUnique({

                    where: {
                        id:
                            taskInternId
                    },

                    include: {

                        task: {

                            include: {
                                project: true
                            }

                        }

                    }

                });


            if (!taskIntern) {

                return res.status(404).json({

                    message:
                        "Task assignment not found"

                });

            }


            // ==================================================
            // CHECK SUPERVISOR
            // ==================================================

            if (
                taskIntern
                    .task
                    .project
                    .supervisor_id !==
                req.user.id
            ) {

                return res.status(403).json({

                    message:
                        "You cannot manage this reassignment request"

                });

            }


            // ==================================================
            // CHECK PENDING REQUEST
            // ==================================================

            if (
                taskIntern.reassignment_status !==
                "PENDING"
            ) {

                return res.status(400).json({

                    message:
                        "There is no pending reassignment request"

                });

            }


            // ==================================================
            // REJECT
            // ==================================================

            if (action === "REJECT") {

                const updated =
                    await prisma.taskIntern.update({

                        where: {
                            id:
                                taskIntern.id
                        },

                        data: {

                            requested_intern_id:
                                null,

                            reassignment_status:
                                null

                        }

                    });


                return res.json({

                    message:
                        "Task reassignment rejected",

                    task_id:
                        taskIntern.task_id,

                    intern_id:
                        taskIntern.intern_id,

                    reassignment_status:
                        updated.reassignment_status

                });

            }


            // ==================================================
            // APPROVE
            // ==================================================

            const requestedInternId =
                taskIntern.requested_intern_id;


            if (!requestedInternId) {

                return res.status(400).json({

                    message:
                        "No intern was requested"

                });

            }


            // ==================================================
            // CHECK TARGET ASSIGNMENT
            // ==================================================

            const targetAssignment =
                await prisma.taskIntern.findUnique({

                    where: {

                        task_id_intern_id: {

                            task_id:
                                taskIntern.task_id,

                            intern_id:
                                requestedInternId

                        }

                    }

                });


            // ==================================================
            // TRANSACTION
            // ==================================================

            await prisma.$transaction(
                async (tx) => {

                    // If target intern already
                    // has this task, remove
                    // the old assignment.

                    if (targetAssignment) {

                        await tx.taskIntern.delete({

                            where: {
                                id:
                                    targetAssignment.id
                            }

                        });

                    }


                    // Move task assignment
                    // to requested intern.

                    await tx.taskIntern.update({

                        where: {
                            id:
                                taskIntern.id
                        },

                        data: {

                            intern_id:
                                requestedInternId,

                            status:
                                "NEW",

                            requested_intern_id:
                                null,

                            reassignment_status:
                                null

                        }

                    });

                }
            );


            return res.json({

                message:
                    "Task reassigned successfully",

                task_id:
                    taskIntern.task_id,

                old_intern_id:
                    taskIntern.intern_id,

                new_intern_id:
                    requestedInternId

            });


        } catch (error) {

            console.error(
                "REASSIGN TASK ERROR:",
                error
            );

            res.status(500).json({

                error:
                    error.message

            });

        }

    }
);


// ======================================================
// START TASK - INTERN
// ======================================================

router.patch(
    "/:id/start",
    authMiddleware,
    allowRoles("INTERN"),
    async (req, res) => {

        try {

            const taskId =
                Number(req.params.id);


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
                taskIntern.status ===
                "COMPLETED"
            ) {

                return res.status(400).json({

                    message:
                        "This task is already completed"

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


            const updated =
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
                    updated.task_id,

                intern_id:
                    updated.intern_id,

                status:
                    updated.status

            });


        } catch (error) {

            console.error(
                "START TASK ERROR:",
                error
            );

            res.status(500).json({

                error:
                    error.message

            });

        }

    }
);


// ======================================================
// UPDATE TASK STATUS - DRAG & DROP
// ======================================================

router.patch(
    "/:id/status",
    authMiddleware,
    allowRoles("SUPERVISOR", "INTERN"),
    async (req, res) => {

        try {

            const taskId =
                Number(req.params.id);


            const {
                status,
                intern_id
            } = req.body;


            const allowedStatuses = [

                "NEW",
                "IN_PROGRESS",
                "SUBMITTED",
                "FAILED",
                "COMPLETED"

            ];


            // ==================================================
            // VALIDATE TASK ID
            // ==================================================

            if (Number.isNaN(taskId)) {

                return res.status(400).json({

                    message:
                        "Invalid task ID"

                });

            }


            // ==================================================
            // VALIDATE STATUS
            // ==================================================

            if (
                !allowedStatuses.includes(status)
            ) {

                return res.status(400).json({

                    message:
                        "Invalid task status"

                });

            }


            // ==================================================
            // INTERN
            // ==================================================

            if (
                req.user.role ===
                "INTERN"
            ) {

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


                const updated =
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

                            status

                        }

                    });


                return res.json({

                    message:
                        "Task status updated successfully",

                    task_id:
                        updated.task_id,

                    intern_id:
                        updated.intern_id,

                    status:
                        updated.status

                });

            }


            // ==================================================
            // SUPERVISOR
            // ==================================================

            if (
                req.user.role ===
                "SUPERVISOR"
            ) {

                if (!intern_id) {

                    return res.status(400).json({

                        message:
                            "intern_id is required"

                    });

                }


                const targetInternId =
                    Number(intern_id);


                if (
                    Number.isNaN(
                        targetInternId
                    )
                ) {

                    return res.status(400).json({

                        message:
                            "Invalid intern ID"

                    });

                }


                const task =
                    await prisma.tasks.findUnique({

                        where: {
                            id:
                                taskId
                        },

                        include: {
                            project: true
                        }

                    });


                if (!task) {

                    return res.status(404).json({

                        message:
                            "Task not found"

                    });

                }


                if (
                    task.project.supervisor_id !==
                    req.user.id
                ) {

                    return res.status(403).json({

                        message:
                            "You cannot update this task"

                    });

                }


                const taskIntern =
                    await prisma.taskIntern.findUnique({

                        where: {

                            task_id_intern_id: {

                                task_id:
                                    taskId,

                                intern_id:
                                    targetInternId

                            }

                        }

                    });


                if (!taskIntern) {

                    return res.status(404).json({

                        message:
                            "This intern is not assigned to this task"

                    });

                }


                const updated =
                    await prisma.taskIntern.update({

                        where: {

                            task_id_intern_id: {

                                task_id:
                                    taskId,

                                intern_id:
                                    targetInternId

                            }

                        },

                        data: {

                            status

                        }

                    });


                return res.json({

                    message:
                        "Task status updated successfully",

                    task_id:
                        updated.task_id,

                    intern_id:
                        updated.intern_id,

                    status:
                        updated.status

                });

            }


            return res.status(403).json({

                message:
                    "Access denied"

            });


        } catch (error) {

            console.error(
                "UPDATE TASK STATUS ERROR:",
                error
            );

            res.status(500).json({

                error:
                    error.message

            });

        }

    }
);


// ======================================================
// UPDATE TASK
// ======================================================

router.put(
    "/:id",
    authMiddleware,
    allowRoles("SUPERVISOR"),
    async (req, res) => {

        try {

            const taskId =
                Number(req.params.id);


            const task =
                await prisma.tasks.findUnique({

                    where: {
                        id:
                            taskId
                    },

                    include: {
                        project: true
                    }

                });


            if (!task) {

                return res.status(404).json({

                    message:
                        "Task not found"

                });

            }


            if (
                task.project.supervisor_id !==
                req.user.id
            ) {

                return res.status(403).json({

                    message:
                        "You cannot update this task"

                });

            }


            const updatedTask =
                await prisma.tasks.update({

                    where: {
                        id:
                            taskId
                    },

                    data: {

                        ...(req.body.title !== undefined && {

                            title:
                                req.body.title

                        }),

                        ...(req.body.description !== undefined && {

                            description:
                                req.body.description

                        }),

                        ...(req.body.deadline !== undefined && {

                            deadline:
                                new Date(
                                    req.body.deadline
                                )

                        })

                    }

                });


            res.json(updatedTask);


        } catch (error) {

            console.error(
                "UPDATE TASK ERROR:",
                error
            );

            res.status(500).json({

                error:
                    error.message

            });

        }

    }
);


// ======================================================
// DELETE TASK
// ======================================================

router.delete(
    "/:id",
    authMiddleware,
    allowRoles("SUPERVISOR"),
    async (req, res) => {

        try {

            const taskId =
                Number(req.params.id);


            const task =
                await prisma.tasks.findUnique({

                    where: {
                        id:
                            taskId
                    },

                    include: {
                        project: true
                    }

                });


            if (!task) {

                return res.status(404).json({

                    message:
                        "Task not found"

                });

            }


            if (
                task.project.supervisor_id !==
                req.user.id
            ) {

                return res.status(403).json({

                    message:
                        "You cannot delete this task"

                });

            }


            const deletedTask =
                await prisma.tasks.delete({

                    where: {
                        id:
                            taskId
                    }

                });


            res.json({

                message:
                    "Task deleted successfully",

                task:
                    deletedTask

            });


        } catch (error) {

            console.error(
                "DELETE TASK ERROR:",
                error
            );

            res.status(500).json({

                error:
                    error.message

            });

        }

    }
);


module.exports = router;