const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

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
// MULTER - SUBMISSION FILE UPLOAD
// ======================================================

const uploadDirectory = path.join(
    __dirname,
    "..",
    "uploads",
    "submissions"
);

if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, {
        recursive: true
    });
}

const storage = multer.diskStorage({

    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {

        const extension =
            path.extname(file.originalname);

        const fileName =
            `submission-${Date.now()}-${Math.round(Math.random() * 1E9)}${extension}`;

        cb(null, fileName);

    }

});

const upload = multer({
    storage
});


// ======================================================
// CREATE SUBMISSION - INTERN
// ======================================================

router.post(
    "/",
    authMiddleware,
    allowRoles("INTERN"),
    upload.single("file"),
    async (req, res) => {

        try {

            const taskId =
                Number(req.body.task_id);


            // ------------------------------------------
            // VALIDATE TASK ID
            // ------------------------------------------

            if (
                !taskId ||
                Number.isNaN(taskId)
            ) {

                return res.status(400).json({
                    message: "task_id is required"
                });

            }


            // ------------------------------------------
            // CHECK TASK ASSIGNMENT
            // ------------------------------------------

            const taskIntern =
                await prisma.taskIntern.findFirst({

                    where: {
                        task_id: taskId,
                        intern_id: req.user.id
                    }

                });


            if (!taskIntern) {

                return res.status(404).json({
                    message:
                        "Task not found or not assigned to you"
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
            // GET SUBMISSION CONTENT
            // ------------------------------------------

            let textContent = null;
            let linkUrl = null;
            let fileUrl = null;


            // ------------------------------------------
            // TEXT
            // ------------------------------------------

            if (
                req.body.text_content !== undefined &&
                req.body.text_content !== null
            ) {

                textContent =
                    String(
                        req.body.text_content
                    ).trim();

                if (textContent === "") {
                    textContent = null;
                }

            }


            // ------------------------------------------
            // LINK
            // ------------------------------------------

            if (
                req.body.link_url !== undefined &&
                req.body.link_url !== null
            ) {

                linkUrl =
                    String(
                        req.body.link_url
                    ).trim();

                if (linkUrl === "") {
                    linkUrl = null;
                }

            }


            // ------------------------------------------
            // FILE
            // ------------------------------------------

            if (req.file) {

                fileUrl =
                    `/uploads/submissions/${req.file.filename}`;

            }


            // ------------------------------------------
            // CHECK THAT SOMETHING WAS SUBMITTED
            // ------------------------------------------

            if (
                !textContent &&
                !linkUrl &&
                !fileUrl
            ) {

                return res.status(400).json({
                    message:
                        "Submission must contain text, a link, or a file"
                });

            }


            // ------------------------------------------
            // DETERMINE SUBMISSION TYPE
            // ------------------------------------------

            let submissionType =
                req.body.submission_type
                    ? String(
                        req.body.submission_type
                    )
                        .trim()
                        .toUpperCase()
                    : "";


            if (!submissionType) {

                const contentTypes = [];

                if (textContent) {
                    contentTypes.push("TEXT");
                }

                if (linkUrl) {
                    contentTypes.push("LINK");
                }

                if (fileUrl) {
                    contentTypes.push("FILE");
                }


                if (contentTypes.length === 1) {

                    submissionType =
                        contentTypes[0];

                } else {

                    submissionType = "OTHER";

                }

            }


            // ------------------------------------------
            // CREATE SUBMISSION
            // ------------------------------------------

            const submission =
                await prisma.submission.create({

                    data: {

                        intern_id:
                            req.user.id,

                        task_id:
                            taskId,

                        submission_date:
                            new Date(),

                        status:
                            "PENDING",

                        submission_type:
                            submissionType,

                        text_content:
                            textContent,

                        link_url:
                            linkUrl,

                        file_url:
                            fileUrl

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

            return res.status(201).json({

                message:
                    "Submission created successfully",

                submission: {

                    id:
                        submission.id,

                    task_id:
                        submission.task_id,

                    intern_id:
                        submission.intern_id,

                    submission_date:
                        submission.submission_date,

                    status:
                        submission.status,

                    submission_type:
                        submission.submission_type,

                    text_content:
                        submission.text_content,

                    link_url:
                        submission.link_url,

                    file_url:
                        submission.file_url

                }

            });


        } catch (error) {

            console.error(
                "CREATE SUBMISSION ERROR:",
                error
            );

            return res.status(500).json({
                error: error.message
            });

        }

    }
);


// ======================================================
// GET MY SUBMISSIONS - INTERN
// IMPORTANT: MUST COME BEFORE /:id
// ======================================================

router.get(
    "/my",
    authMiddleware,
    allowRoles("INTERN"),
    async (req, res) => {

        try {

            const submissions =
                await prisma.submission.findMany({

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


            return res.json(submissions);


        } catch (error) {

            console.error(
                "GET MY SUBMISSIONS ERROR:",
                error
            );

            return res.status(500).json({
                error: error.message
            });

        }

    }
);


// ======================================================
// GET SUBMISSIONS FOR TASK - SUPERVISOR
// IMPORTANT: MUST COME BEFORE /:id
// ======================================================

router.get(
    "/task/:taskId",
    authMiddleware,
    allowRoles("SUPERVISOR"),
    async (req, res) => {

        try {

            const taskId =
                Number(req.params.taskId);


            // ------------------------------------------
            // VALIDATE TASK ID
            // ------------------------------------------

            if (
                !taskId ||
                Number.isNaN(taskId)
            ) {

                return res.status(400).json({
                    message: "Invalid task id"
                });

            }


            // ------------------------------------------
            // GET TASK
            // ------------------------------------------

            const task =
                await prisma.tasks.findUnique({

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
                task.project.supervisor_id !==
                req.user.id
            ) {

                return res.status(403).json({
                    message:
                        "You cannot view these submissions"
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


            return res.json(submissions);


        } catch (error) {

            console.error(
                "GET TASK SUBMISSIONS ERROR:",
                error
            );

            return res.status(500).json({
                error: error.message
            });

        }

    }
);


// ======================================================
// OPEN SUBMISSION FILE
// IMPORTANT: MUST COME BEFORE /:id
// ======================================================

router.get(
    "/file/:id",
    authMiddleware,
    async (req, res) => {

        try {

            const submissionId =
                Number(req.params.id);


            // ------------------------------------------
            // VALIDATE SUBMISSION ID
            // ------------------------------------------

            if (
                !submissionId ||
                Number.isNaN(submissionId)
            ) {

                return res.status(400).json({
                    message:
                        "Invalid submission id"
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
                    message:
                        "Submission not found"
                });

            }


            // ------------------------------------------
            // CHECK FILE
            // ------------------------------------------

            if (!submission.file_url) {

                return res.status(404).json({
                    message:
                        "This submission does not contain a file"
                });

            }


            // ------------------------------------------
            // CHECK PERMISSION
            // ------------------------------------------

            const isIntern =
                req.user.role === "INTERN" &&
                Number(submission.intern_id) ===
                    Number(req.user.id);

            const isSupervisor =
                req.user.role === "SUPERVISOR" &&
                Number(
                    submission.task?.project?.supervisor_id
                ) ===
                    Number(req.user.id);

            const isAdmin =
                req.user.role === "ADMIN";


            if (
                !isIntern &&
                !isSupervisor &&
                !isAdmin
            ) {

                return res.status(403).json({
                    message:
                        "You cannot access this file"
                });

            }


            // ------------------------------------------
            // GET FILE PATH
            // ------------------------------------------

            const fileName =
                path.basename(
                    submission.file_url
                );

            const filePath =
                path.join(
                    uploadDirectory,
                    fileName
                );


            // ------------------------------------------
            // CHECK FILE EXISTS
            // ------------------------------------------

            if (!fs.existsSync(filePath)) {

                return res.status(404).json({
                    message:
                        "Submission file not found"
                });

            }


            // ------------------------------------------
            // SEND FILE
            // ------------------------------------------

            return res.sendFile(filePath);


        } catch (error) {

            console.error(
                "OPEN SUBMISSION FILE ERROR:",
                error
            );

            return res.status(500).json({
                error: error.message
            });

        }

    }
);


// ======================================================
// GET SUBMISSION BY ID
// IMPORTANT: KEEP THIS AFTER /my, /task/:taskId, /file/:id
// ======================================================

router.get(
    "/:id",
    authMiddleware,
    async (req, res) => {

        try {

            const submissionId =
                Number(req.params.id);


            // ------------------------------------------
            // VALIDATE SUBMISSION ID
            // ------------------------------------------

            if (
                !submissionId ||
                Number.isNaN(submissionId)
            ) {

                return res.status(400).json({
                    message:
                        "Invalid submission id"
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

                        },

                        intern: {

                            include: {
                                user: true
                            }

                        }

                    }

                });


            if (!submission) {

                return res.status(404).json({
                    message:
                        "Submission not found"
                });

            }


            // ------------------------------------------
            // CHECK PERMISSION
            // ------------------------------------------

            const isIntern =
                req.user.role === "INTERN" &&
                Number(submission.intern_id) ===
                    Number(req.user.id);

            const isSupervisor =
                req.user.role === "SUPERVISOR" &&
                Number(
                    submission.task?.project?.supervisor_id
                ) ===
                    Number(req.user.id);

            const isAdmin =
                req.user.role === "ADMIN";


            if (
                !isIntern &&
                !isSupervisor &&
                !isAdmin
            ) {

                return res.status(403).json({
                    message:
                        "You cannot view this submission"
                });

            }


            // ------------------------------------------
            // RETURN SUBMISSION DETAILS
            // ------------------------------------------

            return res.json({

                id:
                    submission.id,

                task_id:
                    submission.task_id,

                intern_id:
                    submission.intern_id,

                submission_date:
                    submission.submission_date,

                status:
                    submission.status,

                submission_type:
                    submission.submission_type,

                text_content:
                    submission.text_content,

                link_url:
                    submission.link_url,

                file_url:
                    submission.file_url,

                intern:
                    submission.intern

            });


        } catch (error) {

            console.error(
                "GET SUBMISSION BY ID ERROR:",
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
// REVIEW SUBMISSION - SUPERVISOR
// ======================================================

router.patch(
    "/:id/review",
    authMiddleware,
    allowRoles("SUPERVISOR"),
    async (req, res) => {

        try {

            const submissionId =
                Number(req.params.id);

            const {
                decision
            } = req.body;


            // ------------------------------------------
            // VALIDATE SUBMISSION ID
            // ------------------------------------------

            if (
                !submissionId ||
                Number.isNaN(submissionId)
            ) {

                return res.status(400).json({
                    message:
                        "Invalid submission id"
                });

            }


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
                    message:
                        "Submission not found"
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

            if (
                submission.status !== "PENDING"
            ) {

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

                        task_id:
                            submission.task_id,

                        intern_id:
                            submission.intern_id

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

            return res.json({

                message:
                    decision === "COMPLETED"
                        ? "Submission approved and task completed"
                        : "Submission rejected and task returned to intern",

                submission:
                    updatedSubmission

            });


        } catch (error) {

            console.error(
                "REVIEW SUBMISSION ERROR:",
                error
            );

            return res.status(500).json({
                error:
                    error.message
            });

        }

    }
);


module.exports = router;