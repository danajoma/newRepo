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


// =====================================================
// GET ALL INTERNS
// =====================================================

router.get(
    "/",
    authMiddleware,
    allowRoles("ADMIN", "SUPERVISOR"),
    async (req, res) => {

        try {

            let interns;


            // =================================================
            // ADMIN
            // يشوف كل الـ interns
            // =================================================

            if (req.user.role === "ADMIN") {

                interns = await prisma.interns.findMany({

                    include: {

                        user: true,

                        admin: true,

                        feedbacks: true,

                        submissions: true,

                        projects: {
                            include: {
                                project: true
                            }
                        }

                    }

                });

            }


            // =================================================
            // SUPERVISOR
            // يشوف interns الموجودين في مشاريعه
            // =================================================

            else if (req.user.role === "SUPERVISOR") {

                interns = await prisma.interns.findMany({

                    where: {

                        projects: {

                            some: {

                                project: {

                                    supervisor_id: req.user.id

                                }

                            }

                        }

                    },

                    include: {

                        user: true,

                        admin: true,

                        feedbacks: true,

                        submissions: true,

                        projects: {

                            include: {

                                project: true

                            }

                        }

                    }

                });

            }


            // =================================================
            // RESPONSE
            // =================================================

            res.json(interns);


        } catch (error) {

            console.error(
                "GET INTERNS ERROR:",
                error
            );

            res.status(500).json({

                error: error.message

            });

        }

    }
);


// =====================================================
// GET INTERN BY ID
// =====================================================

router.get(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN", "SUPERVISOR"),
    async (req, res) => {

        try {

            const internId = Number(req.params.id);


            const intern = await prisma.interns.findUnique({

                where: {
                    id: internId
                },

                include: {

                    user: true,

                    admin: true,

                    feedbacks: true,

                    submissions: {

                        include: {

                            task: {

                                include: {

                                    project: true

                                }

                            }

                        }

                    },

                    projects: {

                        include: {

                            project: true

                        }

                    }

                }

            });


            if (!intern) {

                return res.status(404).json({

                    error: "Intern not found"

                });

            }


            // =================================================
            // ADMIN
            // =================================================

            if (req.user.role === "ADMIN") {

                return res.json(intern);

            }


            // =================================================
            // SUPERVISOR
            // يتأكد أن الـ intern موجود في أحد مشاريعه
            // =================================================

            if (req.user.role === "SUPERVISOR") {

                const belongsToSupervisor =
                    intern.projects.some(

                        projectIntern =>
                            projectIntern.project.supervisor_id ===
                            req.user.id

                    );


                if (!belongsToSupervisor) {

                    return res.status(403).json({

                        message:
                            "You cannot view this intern"

                    });

                }


                return res.json(intern);

            }


            return res.status(403).json({

                message: "Access denied"

            });


        } catch (error) {

            console.error(
                "GET INTERN ERROR:",
                error
            );

            res.status(500).json({

                error: error.message

            });

        }

    }
);


// =====================================================
// CREATE INTERN
// =====================================================

router.post(
    "/",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const intern = await prisma.interns.create({

                data: {

                    id: Number(req.body.id),

                    admin_id: req.body.admin_id
                        ? Number(req.body.admin_id)
                        : null,

                    university: req.body.university,

                    major: req.body.major,

                    attendance_ratio:
                        Number(req.body.attendance_ratio)

                }

            });


            res.status(201).json(intern);


        } catch (error) {

            console.error(
                "CREATE INTERN ERROR:",
                error
            );

            res.status(500).json({

                error: error.message

            });

        }

    }
);


// =====================================================
// UPDATE INTERN
// =====================================================

router.put(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const internId = Number(req.params.id);


            const existingIntern =
                await prisma.interns.findUnique({

                    where: {
                        id: internId
                    }

                });


            if (!existingIntern) {

                return res.status(404).json({

                    message: "Intern not found"

                });

            }


            const updatedIntern =
                await prisma.interns.update({

                    where: {
                        id: internId
                    },

                    data: {

                        ...(req.body.admin_id !== undefined && {

                            admin_id: req.body.admin_id
                                ? Number(req.body.admin_id)
                                : null

                        }),

                        ...(req.body.university !== undefined && {

                            university:
                                req.body.university

                        }),

                        ...(req.body.major !== undefined && {

                            major:
                                req.body.major

                        }),

                        ...(req.body.attendance_ratio !== undefined && {

                            attendance_ratio:
                                Number(
                                    req.body.attendance_ratio
                                )

                        })

                    }

                });


            res.json({

                message:
                    "Intern updated successfully",

                intern: updatedIntern

            });


        } catch (error) {

            console.error(
                "UPDATE INTERN ERROR:",
                error
            );

            res.status(500).json({

                error: error.message

            });

        }

    }
);


// =====================================================
// DELETE INTERN
// =====================================================

router.delete(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const internId = Number(req.params.id);


            const existingIntern =
                await prisma.interns.findUnique({

                    where: {
                        id: internId
                    }

                });


            if (!existingIntern) {

                return res.status(404).json({

                    message: "Intern not found"

                });

            }


            const deletedIntern =
                await prisma.interns.delete({

                    where: {
                        id: internId
                    }

                });


            res.json({

                message:
                    "Intern deleted successfully",

                intern: deletedIntern

            });


        } catch (error) {

            console.error(
                "DELETE INTERN ERROR:",
                error
            );

            res.status(500).json({

                error: error.message

            });

        }

    }
);


module.exports = router;