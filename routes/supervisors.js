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


// =========================
// GET ALL SUPERVISORS
// =========================

router.get(
    "/",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const supervisors = await prisma.supervisors.findMany({

                include: {
                    user: true,
                    admin: true,
                    projects: true,
                    feedbacks: true
                }

            });


            const safeSupervisors = supervisors.map(supervisor => {

                if (supervisor.user) {

                    const {
                        password,
                        ...safeUser
                    } = supervisor.user;

                    return {
                        ...supervisor,
                        user: safeUser
                    };

                }

                return supervisor;

            });


            res.json(safeSupervisors);


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// =========================
// GET SUPERVISOR BY ID
// =========================

router.get(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const supervisor = await prisma.supervisors.findUnique({

                where: {
                    id: Number(req.params.id)
                },

                include: {
                    user: true,
                    admin: true,
                    projects: true,
                    feedbacks: true
                }

            });


            if (!supervisor) {

                return res.status(404).json({
                    message: "Supervisor not found"
                });

            }


            if (supervisor.user) {

                const {
                    password,
                    ...safeUser
                } = supervisor.user;

                supervisor.user = safeUser;

            }


            res.json(supervisor);


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// =========================
// CREATE SUPERVISOR
// =========================

router.post(
    "/",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const userId = Number(req.body.id);


            // Check user exists

            const user = await prisma.users.findUnique({

                where: {
                    id: userId
                }

            });


            if (!user) {

                return res.status(404).json({
                    message: "User not found"
                });

            }


            // User must be SUPERVISOR

            if (user.role !== "SUPERVISOR") {

                return res.status(400).json({
                    message: "User role must be SUPERVISOR"
                });

            }


            // Check supervisor already exists

            const existingSupervisor =
                await prisma.supervisors.findUnique({

                    where: {
                        id: userId
                    }

                });


            if (existingSupervisor) {

                return res.status(400).json({
                    message: "Supervisor already exists"
                });

            }


            // Check admin if provided

            if (req.body.admin_id !== undefined) {

                const admin = await prisma.admins.findUnique({

                    where: {
                        id: Number(req.body.admin_id)
                    }

                });


                if (!admin) {

                    return res.status(404).json({
                        message: "Admin not found"
                    });

                }

            }


            const supervisor =
                await prisma.supervisors.create({

                    data: {

                        id: userId,

                        admin_id:
                            req.body.admin_id !== undefined
                                ? Number(req.body.admin_id)
                                : null,

                        company:
                            req.body.company || "Not specified"

                    }

                });


            res.status(201).json(supervisor);


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// =========================
// UPDATE SUPERVISOR
// =========================

router.put(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const id = Number(req.params.id);


            // Check supervisor exists

            const existingSupervisor =
                await prisma.supervisors.findUnique({

                    where: {
                        id: id
                    }

                });


            if (!existingSupervisor) {

                return res.status(404).json({
                    message: "Supervisor not found"
                });

            }


            const data = {};


            // Update admin_id

            if (req.body.admin_id !== undefined) {

                if (req.body.admin_id === null) {

                    data.admin_id = null;

                } else {

                    const admin =
                        await prisma.admins.findUnique({

                            where: {
                                id: Number(req.body.admin_id)
                            }

                        });


                    if (!admin) {

                        return res.status(404).json({
                            message: "Admin not found"
                        });

                    }


                    data.admin_id = Number(req.body.admin_id);

                }

            }


            // Update company

            if (req.body.company !== undefined) {

                data.company = req.body.company;

            }


            const updatedSupervisor =
                await prisma.supervisors.update({

                    where: {
                        id: id
                    },

                    data: data

                });


            res.json({

                message: "Supervisor updated successfully",

                supervisor: updatedSupervisor

            });


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// =========================
// DELETE SUPERVISOR
// =========================

router.delete(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const id = Number(req.params.id);


            // Check supervisor exists

            const existingSupervisor =
                await prisma.supervisors.findUnique({

                    where: {
                        id: id
                    }

                });


            if (!existingSupervisor) {

                return res.status(404).json({
                    message: "Supervisor not found"
                });

            }


            const supervisor =
                await prisma.supervisors.delete({

                    where: {
                        id: id
                    }

                });


            res.json({

                message: "Supervisor deleted successfully",

                supervisor

            });


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);


module.exports = router;