

const express = require("express");
 
const router = express.Router();
 
const { PrismaClient } = require("../generated/prisma");
const { PrismaPg } = require("@prisma/adapter-pg");
 
const { projectSchema } = require("../validation/project.validation");
 
const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL
});
 
const prisma = new PrismaClient({
    adapter
});
 
const authMiddleware = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");
const upload = require("../uploads/middleware");
 
 
// =====================================================
// GET ALL PROJECTS
// =====================================================
 
router.get(
    "/",
    authMiddleware,
    allowRoles("ADMIN", "SUPERVISOR"),
    async (req, res) => {
 
        try {
 
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 10;
            const skip = (page - 1) * limit;
            const search = req.query.search || "";
 
            let where = {
                OR: [
                    {
                        title: {
                            contains: search,
                            mode: "insensitive"
                        }
                    },
                    {
                        description: {
                            contains: search,
                            mode: "insensitive"
                        }
                    }
                ]
            };
 
 
            // =====================================================
            // SUPERVISOR → SEE ONLY HIS PROJECTS
            // =====================================================
 
            if (req.user.role === "SUPERVISOR") {
 
                where.supervisor_id = req.user.id;
 
            }
 
 
            const projects =
                await prisma.projects.findMany({
 
                    skip,
                    take: limit,
 
                    where,
 
                    include: {
 
                        admin: true,
 
                        supervisor: {
                            include: {
                                user: true
                            }
                        },
 
                        interns: {
                            include: {
                                intern: {
                                    include: {
                                        user: true
                                    }
                                }
                            }
                        },
 
                        tasks: true
 
                    }
 
                });
 
 
            const total =
                await prisma.projects.count({
                    where
                });
 
 
            res.json({
                page,
                limit,
                total,
                projects
            });
 
 
        } catch (error) {
 
            console.error(
                "GET PROJECTS ERROR:",
                error
            );
 
            res.status(500).json({
                error: error.message
            });
 
        }
 
    }
);
 
 
// =====================================================
// GET PROJECT BY ID
// =====================================================
 
router.get(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN", "SUPERVISOR"),
    async (req, res) => {
 
        try {
 
            const projectId =
                Number(req.params.id);
 
 
            if (Number.isNaN(projectId)) {
 
                return res.status(400).json({
                    message: "Invalid project ID"
                });
 
            }
 
 
            const project =
                await prisma.projects.findUnique({
 
                    where: {
                        id: projectId
                    },
 
                    include: {
 
                        admin: true,
 
                        supervisor: {
                            include: {
                                user: true
                            }
                        },
 
                        interns: {
                            include: {
                                intern: {
                                    include: {
                                        user: true
                                    }
                                }
                            }
                        },
 
                        tasks: true
 
                    }
 
                });
 
 
            console.log(
                "PROJECT FROM DATABASE:"
            );
 
            console.log(project);
 
            console.log(
                "DOCUMENTATION:",
                project?.documentation
            );
 
 
            if (!project) {
 
                return res.status(404).json({
                    error: "Project not found"
                });
 
            }
 
 
            // =====================================================
            // SUPERVISOR → ONLY HIS PROJECT
            // =====================================================
 
            if (
                req.user.role === "SUPERVISOR" &&
                project.supervisor_id !== req.user.id
            ) {
 
                return res.status(403).json({
                    message:
                        "You cannot view this project"
                });
 
            }
 
 
            res.json(project);
 
 
        } catch (error) {
 
            console.error(
                "GET PROJECT ERROR:",
                error
            );
 
            res.status(500).json({
                error: error.message
            });
 
        }
 
    }
);
 
 
// =====================================================
// CREATE PROJECT
// =====================================================
 
router.post(
    "/",
    authMiddleware,
    allowRoles("ADMIN"),
    upload.single("documentation"),
    async (req, res) => {
 
        try {
 
            console.log(
                "REQ BODY:",
                req.body
            );
 
            console.log(
                "REQ FILE:",
                req.file
            );
 
 
            // =====================================================
            // CONVERT SUPERVISOR ID
            // =====================================================
 
            req.body.supervisor_id =
                Number(req.body.supervisor_id);
 
 
            // =====================================================
            // VALIDATION
            // =====================================================
 
            const result =
                projectSchema.safeParse(req.body);
 
 
            if (!result.success) {
 
                console.log(
                    "VALIDATION ERROR:",
                    result.error.issues
                );
 
                return res.status(400).json({
                    error: result.error.issues
                });
 
            }
 
 
            // =====================================================
            // DATES
            // =====================================================
 
            const startDate =
                new Date(req.body.start_date);
 
            const endDate =
                new Date(req.body.end_date);
 
 
            if (
                Number.isNaN(startDate.getTime()) ||
                Number.isNaN(endDate.getTime())
            ) {
 
                return res.status(400).json({
                    message:
                        "Invalid start or end date"
                });
 
            }
 
 
            if (endDate < startDate) {
 
                return res.status(400).json({
                    message:
                        "End date must be after start date"
                });
 
            }
 
 
            // =====================================================
            // CHECK SUPERVISOR
            // =====================================================
 
            const supervisor =
                await prisma.supervisors.findUnique({
 
                    where: {
                        id: Number(
                            req.body.supervisor_id
                        )
                    }
 
                });
 
 
            if (!supervisor) {
 
                return res.status(400).json({
                    message:
                        "Supervisor not found"
                });
 
            }
 
 
            // =====================================================
            // GET INTERN IDS
            // =====================================================
 
            let internIds =
                req.body.intern_ids;
 
 
            /*
             * FormData can send:
             *
             * One intern:
             * "5"
             *
             * Multiple interns:
             * ["5", "7", "9"]
             *
             * So we handle both cases.
             */
 
            if (internIds === undefined) {
 
                internIds = [];
 
            } else if (!Array.isArray(internIds)) {
 
                internIds = [internIds];
 
            }
 
 
            internIds =
                internIds
                    .map(Number)
                    .filter(
                        (id) =>
                            Number.isInteger(id) &&
                            id > 0
                    );
 
 
            // =====================================================
            // REMOVE DUPLICATE INTERN IDS
            // =====================================================
 
            internIds = [
                ...new Set(internIds)
            ];
 
 
            // =====================================================
            // REQUIRE AT LEAST ONE INTERN
            // =====================================================
 
            if (internIds.length === 0) {
 
                return res.status(400).json({
                    message:
                        "Please select at least one intern"
                });
 
            }
 
 
            // =====================================================
            // CHECK INTERNS EXIST
            // =====================================================
 
            const interns =
                await prisma.interns.findMany({
 
                    where: {
                        id: {
                            in: internIds
                        }
                    }
 
                });
 
 
            if (
                interns.length !==
                internIds.length
            ) {
 
                return res.status(400).json({
                    message:
                        "One or more interns were not found"
                });
 
            }
 
 
            // =====================================================
            // DOCUMENTATION PATH
            // =====================================================
 
            const documentation =
                req.file
                    ? `/uploads/${req.file.filename}`
                    : null;
 
 
            // =====================================================
            // CREATE PROJECT
            // =====================================================
 
            console.log(
                "CREATING PROJECT..."
            );
 
 
            const project =
                await prisma.projects.create({
 
                    data: {
 
                        created_by_admin_id:
                            req.user.id,
 
                        supervisor_id:
                            Number(
                                req.body.supervisor_id
                            ),
 
                        title:
                            req.body.title,
 
                        description:
                            req.body.description,
 
                        start_date:
                            startDate,
 
                        end_date:
                            endDate,
 
                        documentation:
                            documentation,
 
 
                        // =====================================================
                        // ASSIGN INTERNS TO PROJECT
                        // =====================================================
 
                        interns: {
 
                            create:
                                internIds.map(
                                    (internId) => ({
 
                                        intern: {
                                            connect: {
                                                id:
                                                    internId
                                            }
                                        }
 
                                    })
                                )
 
                        }
 
                    },
 
 
                    include: {
 
                        admin: true,
 
                        supervisor: {
                            include: {
                                user: true
                            }
                        },
 
                        interns: {
                            include: {
                                intern: {
                                    include: {
                                        user: true
                                    }
                                }
                            }
                        },
 
                        tasks: true
 
                    }
 
                });
 
 
            console.log(
                "PROJECT CREATED:",
                project
            );
 
 
            // =====================================================
            // RESPONSE
            // =====================================================
 
            res.status(201).json(project);
 
 
        } catch (error) {
 
            console.error(
                "CREATE PROJECT ERROR:",
                error
            );
 
            res.status(500).json({
                error: error.message
            });
 
        }
 
    }
);
 
 
// =====================================================
// GET PROJECT INTERNS
//
// ADMIN / SUPERVISOR can view interns of any project
// they own (or any project, for ADMIN).
//
// INTERN can view the interns of a project ONLY if they
// are themselves assigned to that project — used for the
// "Request Reassignment" flow, so an intern can pick a
// teammate on the same project.
// =====================================================
 
router.get(
    "/:id/interns",
    authMiddleware,
    allowRoles("ADMIN", "SUPERVISOR", "INTERN"),
    async (req, res) => {
 
        try {
 
            const projectId =
                Number(req.params.id);
 
 
            if (Number.isNaN(projectId)) {
 
                return res.status(400).json({
                    message:
                        "Invalid project ID"
                });
 
            }
 
 
            const project =
                await prisma.projects.findUnique({
 
                    where: {
                        id: projectId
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
 
 
            // =====================================================
            // SUPERVISOR → ONLY HIS PROJECT
            // =====================================================
 
            if (
                req.user.role === "SUPERVISOR" &&
                project.supervisor_id !== req.user.id
            ) {
 
                return res.status(403).json({
                    message:
                        "You cannot view interns of this project"
                });
 
            }
 
 
            // =====================================================
            // INTERN → ONLY A PROJECT HE BELONGS TO
            // =====================================================
 
            if (req.user.role === "INTERN") {
 
                const isMember =
                    project.interns.some(
                        (projectIntern) =>
                            projectIntern.intern_id ===
                            req.user.id
                    );
 
 
                if (!isMember) {
 
                    return res.status(403).json({
                        message:
                            "You can only view interns of a project you belong to"
                    });
 
                }
 
            }
 
 
            // =====================================================
            // GET INTERNS OF THIS PROJECT
            // =====================================================
 
            const projectInterns =
                await prisma.projectIntern.findMany({
 
                    where: {
                        project_id: projectId
                    },
 
                    include: {
 
                        intern: {
                            include: {
                                user: true
                            }
                        }
 
                    }
 
                });
 
 
            res.json(projectInterns);
 
 
        } catch (error) {
 
            console.error(
                "GET PROJECT INTERNS ERROR:",
                error
            );
 
            res.status(500).json({
                error: error.message
            });
 
        }
 
    }
);
 
 
// =====================================================
// ADD INTERNS TO PROJECT
// =====================================================
 
router.post(
    "/:id/interns",
    authMiddleware,
    allowRoles("ADMIN", "SUPERVISOR"),
    async (req, res) => {
 
        try {
 
            const projectId =
                Number(req.params.id);
 
 
            if (Number.isNaN(projectId)) {
 
                return res.status(400).json({
                    message:
                        "Invalid project ID"
                });
 
            }
 
 
            const project =
                await prisma.projects.findUnique({
 
                    where: {
                        id: projectId
                    }
 
                });
 
 
            if (!project) {
 
                return res.status(404).json({
                    message:
                        "Project not found"
                });
 
            }
 
 
            // =====================================================
            // SUPERVISOR → ONLY HIS PROJECT
            // =====================================================
 
            if (
                req.user.role === "SUPERVISOR" &&
                project.supervisor_id !== req.user.id
            ) {
 
                return res.status(403).json({
                    message:
                        "You cannot modify this project"
                });
 
            }
 
 
            let internIds =
                req.body.intern_ids;
 
 
            if (!Array.isArray(internIds)) {
 
                return res.status(400).json({
                    message:
                        "intern_ids must be an array"
                });
 
            }
 
 
            internIds =
                internIds
                    .map(Number)
                    .filter(
                        (id) =>
                            Number.isInteger(id) &&
                            id > 0
                    );
 
 
            internIds = [
                ...new Set(internIds)
            ];
 
 
            if (internIds.length === 0) {
 
                return res.status(400).json({
                    message:
                        "Please select at least one intern"
                });
 
            }
 
 
            // =====================================================
            // CHECK INTERNS EXIST
            // =====================================================
 
            const interns =
                await prisma.interns.findMany({
 
                    where: {
                        id: {
                            in: internIds
                        }
                    }
 
                });
 
 
            if (
                interns.length !==
                internIds.length
            ) {
 
                return res.status(400).json({
                    message:
                        "One or more interns were not found"
                });
 
            }
 
 
            // =====================================================
            // ADD INTERNS
            // =====================================================
 
            const addedInterns = [];
 
 
            for (
                const internId
                of internIds
            ) {
 
                const existing =
                    await prisma.projectIntern.findUnique({
 
                        where: {
                            project_id_intern_id: {
 
                                project_id:
                                    projectId,
 
                                intern_id:
                                    internId
 
                            }
                        }
 
                    });
 
 
                if (!existing) {
 
                    const projectIntern =
                        await prisma.projectIntern.create({
 
                            data: {
 
                                project_id:
                                    projectId,
 
                                intern_id:
                                    internId
 
                            },
 
                            include: {
 
                                intern: {
                                    include: {
                                        user: true
                                    }
                                }
 
                            }
 
                        });
 
 
                    addedInterns.push(
                        projectIntern
                    );
 
                }
 
            }
 
 
            res.status(201).json({
 
                message:
                    "Interns added to project successfully",
 
                interns:
                    addedInterns
 
            });
 
 
        } catch (error) {
 
            console.error(
                "ADD INTERNS ERROR:",
                error
            );
 
            res.status(500).json({
                error: error.message
            });
 
        }
 
    }
);
 
 
// =====================================================
// REMOVE INTERN FROM PROJECT
// =====================================================
 
router.delete(
    "/:id/interns/:internId",
    authMiddleware,
    allowRoles("ADMIN", "SUPERVISOR"),
    async (req, res) => {
 
        try {
 
            const projectId =
                Number(req.params.id);
 
            const internId =
                Number(req.params.internId);
 
 
            if (
                Number.isNaN(projectId) ||
                Number.isNaN(internId)
            ) {
 
                return res.status(400).json({
                    message:
                        "Invalid project or intern ID"
                });
 
            }
 
 
            const project =
                await prisma.projects.findUnique({
 
                    where: {
                        id: projectId
                    }
 
                });
 
 
            if (!project) {
 
                return res.status(404).json({
                    message:
                        "Project not found"
                });
 
            }
 
 
            // =====================================================
            // SUPERVISOR → ONLY HIS PROJECT
            // =====================================================
 
            if (
                req.user.role === "SUPERVISOR" &&
                project.supervisor_id !== req.user.id
            ) {
 
                return res.status(403).json({
                    message:
                        "You cannot modify this project"
                });
 
            }
 
 
            const projectIntern =
                await prisma.projectIntern.findUnique({
 
                    where: {
                        project_id_intern_id: {
 
                            project_id:
                                projectId,
 
                            intern_id:
                                internId
 
                        }
                    }
 
                });
 
 
            if (!projectIntern) {
 
                return res.status(404).json({
                    message:
                        "This intern is not assigned to this project"
                });
 
            }
 
 
            await prisma.projectIntern.delete({
 
                where: {
                    project_id_intern_id: {
 
                        project_id:
                            projectId,
 
                        intern_id:
                            internId
 
                    }
                }
 
            });
 
 
            res.json({
 
                message:
                    "Intern removed from project successfully"
 
            });
 
 
        } catch (error) {
 
            console.error(
                "REMOVE INTERN ERROR:",
                error
            );
 
            res.status(500).json({
                error: error.message
            });
 
        }
 
    }
);
 
 
// =====================================================
// UPDATE PROJECT
// =====================================================
 
router.put(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN", "SUPERVISOR"),
    async (req, res) => {
 
        try {
 
            const projectId =
                Number(req.params.id);
 
 
            if (Number.isNaN(projectId)) {
 
                return res.status(400).json({
                    message:
                        "Invalid project ID"
                });
 
            }
 
 
            const project =
                await prisma.projects.findUnique({
 
                    where: {
                        id: projectId
                    }
 
                });
 
 
            if (!project) {
 
                return res.status(404).json({
                    message:
                        "Project not found"
                });
 
            }
 
 
            // =====================================================
            // SUPERVISOR → ONLY HIS PROJECT
            // =====================================================
 
            if (
                req.user.role === "SUPERVISOR" &&
                project.supervisor_id !== req.user.id
            ) {
 
                return res.status(403).json({
                    message:
                        "You cannot update this project"
                });
 
            }
 
 
            // =====================================================
            // DATES
            // =====================================================
 
            const startDate =
                req.body.start_date
                    ? new Date(
                        req.body.start_date
                    )
                    : project.start_date;
 
 
            const endDate =
                req.body.end_date
                    ? new Date(
                        req.body.end_date
                    )
                    : project.end_date;
 
 
            if (
                Number.isNaN(startDate.getTime()) ||
                Number.isNaN(endDate.getTime())
            ) {
 
                return res.status(400).json({
                    message:
                        "Invalid start or end date"
                });
 
            }
 
 
            if (endDate < startDate) {
 
                return res.status(400).json({
                    message:
                        "End date must be after start date"
                });
 
            }
 
 
            // =====================================================
            // UPDATE
            // =====================================================
 
            const updatedProject =
                await prisma.projects.update({
 
                    where: {
                        id: projectId
                    },
 
                    data: {
 
                        ...(req.body.title !==
                            undefined && {
 
                            title:
                                req.body.title
 
                        }),
 
 
                        ...(req.body.description !==
                            undefined && {
 
                            description:
                                req.body.description
 
                        }),
 
 
                        ...(req.body.start_date !==
                            undefined && {
 
                            start_date:
                                startDate
 
                        }),
 
 
                        ...(req.body.end_date !==
                            undefined && {
 
                            end_date:
                                endDate
 
                        })
 
                    },
 
 
                    include: {
 
                        admin: true,
 
                        supervisor: {
                            include: {
                                user: true
                            }
                        },
 
                        interns: {
                            include: {
                                intern: {
                                    include: {
                                        user: true
                                    }
                                }
                            }
                        },
 
                        tasks: true
 
                    }
 
                });
 
 
            res.json(updatedProject);
 
 
        } catch (error) {
 
            console.error(
                "UPDATE PROJECT ERROR:",
                error
            );
 
            res.status(500).json({
                error: error.message
            });
 
        }
 
    }
);
 
 
// =====================================================
// DELETE PROJECT
// =====================================================
 
router.delete(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {
 
        try {
 
            const projectId =
                Number(req.params.id);
 
 
            if (Number.isNaN(projectId)) {
 
                return res.status(400).json({
                    message:
                        "Invalid project ID"
                });
 
            }
 
 
            const project =
                await prisma.projects.findUnique({
 
                    where: {
                        id: projectId
                    }
 
                });
 
 
            if (!project) {
 
                return res.status(404).json({
                    message:
                        "Project not found"
                });
 
            }
 
 
            const deletedProject =
                await prisma.projects.delete({
 
                    where: {
                        id: projectId
                    }
 
                });
 
 
            res.json({
 
                message:
                    "Project deleted successfully",
 
                project:
                    deletedProject
 
            });
 
 
        } catch (error) {
 
            console.error(
                "DELETE PROJECT ERROR:",
                error
            );
 
            res.status(500).json({
                error: error.message
            });
 
        }
 
    }
);
 
 
module.exports = router;
 
