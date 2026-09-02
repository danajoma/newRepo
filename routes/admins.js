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
// GET ALL ADMINS
// =========================

router.get(
    "/",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const admins = await prisma.admins.findMany({

                include: {
                    user: true,
                    projects: true,
                    supervisors: true,
                    interns: true
                }

            });


            res.json(admins);


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);



// =========================
// GET ADMIN BY ID
// =========================

router.get(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const adminId = Number(req.params.id);


            const admin = await prisma.admins.findUnique({

                where: {
                    id: adminId
                },

                include: {
                    user: true,
                    projects: true,
                    supervisors: true,
                    interns: true
                }

            });


            if (!admin) {

                return res.status(404).json({
                    message: "Admin not found"
                });

            }


            res.json(admin);


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);



// =========================
// CREATE ADMIN
// =========================

router.post(
    "/",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const adminId = Number(req.body.id);
            const experienceYears = Number(
                req.body.experience_years
            );


            if (!adminId || Number.isNaN(experienceYears)) {

                return res.status(400).json({
                    message: "Invalid admin data"
                });

            }


            // Check if admin already exists

            const existingAdmin = await prisma.admins.findUnique({

                where: {
                    id: adminId
                }

            });


            if (existingAdmin) {

                return res.status(400).json({
                    message: "Admin already exists"
                });

            }


            const admin = await prisma.admins.create({

                data: {

                    id: adminId,

                    experience_years: experienceYears

                }

            });


            res.status(201).json(admin);


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);



// =========================
// UPDATE ADMIN
// =========================

router.put(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const adminId = Number(req.params.id);


            const existingAdmin = await prisma.admins.findUnique({

                where: {
                    id: adminId
                }

            });


            if (!existingAdmin) {

                return res.status(404).json({
                    message: "Admin not found"
                });

            }


            const data = {};


            if (req.body.experience_years !== undefined) {

                data.experience_years = Number(
                    req.body.experience_years
                );

            }


            const updatedAdmin = await prisma.admins.update({

                where: {
                    id: adminId
                },

                data: data

            });


            res.json({

                message: "Admin updated successfully",

                admin: updatedAdmin

            });


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);



// =========================
// DELETE ADMIN
// =========================

router.delete(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const adminId = Number(req.params.id);


            const existingAdmin = await prisma.admins.findUnique({

                where: {
                    id: adminId
                }

            });


            if (!existingAdmin) {

                return res.status(404).json({
                    message: "Admin not found"
                });

            }


            const deletedAdmin = await prisma.admins.delete({

                where: {
                    id: adminId
                }

            });


            res.json({

                message: "Admin deleted successfully",

                admin: deletedAdmin

            });


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);



module.exports = router;