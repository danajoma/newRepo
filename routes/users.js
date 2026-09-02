const express = require("express");

const router = express.Router();

const userSchema = require("../validation/user.validation");

const bcrypt = require("bcrypt");

const authMiddleware = require("../middleware/auth.middleware");

const allowRoles = require("../middleware/role.middleware");

const prisma = require("../lib/prisma");


// =========================
// GET ALL USERS
// =========================

/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get all users
 *     description: Get all users with pagination, search, and role filtering
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           example: 10
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *           example: dana
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum:
 *             - ADMIN
 *             - SUPERVISOR
 *             - INTERN
 *           example: INTERN
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin access required
 *       500:
 *         description: Server error
 */

router.get(
    "/",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 10;

            const skip = (page - 1) * limit;

            const search = req.query.search || "";
            const role = req.query.role;


            const users = await prisma.users.findMany({

                skip: skip,
                take: limit,

                where: {

                    AND: [

                        search
                            ? {
                                OR: [
                                    {
                                        name: {
                                            contains: search,
                                            mode: "insensitive"
                                        }
                                    },
                                    {
                                        email: {
                                            contains: search,
                                            mode: "insensitive"
                                        }
                                    }
                                ]
                            }
                            : {},

                        role
                            ? {
                                role: role
                            }
                            : {}

                    ]

                },

                // IMPORTANT:
                // Show newest users first
                orderBy: {
                    id: "desc"
                }

            });


            const safeUsers = users.map(user => {

                const { password, ...userWithoutPassword } = user;

                return userWithoutPassword;

            });


            res.json({

                page: page,
                limit: limit,
                users: safeUsers

            });


        } catch (error) {

            res.status(500).json({
                error: error.message
            });

        }

    }
);


// =========================
// CREATE USER
// =========================

/**
 * @swagger
 * /users:
 *   post:
 *     summary: Create a new user
 *     description: Create a new user account. Only administrators can create users.
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 */

router.post(
    "/",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            // 1- Validation

            const data = userSchema.parse(req.body);


            // 2- Check email exists

            const existingUser = await prisma.users.findUnique({

                where: {
                    email: data.email
                }

            });


            if (existingUser) {

                return res.status(400).json({

                    message: "Email already exists"

                });

            }


            // 3- Hash password

            const hashedPassword = await bcrypt.hash(
                data.password,
                10
            );


            // 4- Create user

            const user = await prisma.users.create({

                data: {

                    name: data.name,

                    email: data.email,

                    password: hashedPassword,

                    role: data.role

                }

            });


            // 5- Create role-specific record

            if (data.role === "ADMIN") {

                await prisma.admins.create({

                    data: {

                        id: user.id,

                        experience_years: 0

                    }

                });

            }


            if (data.role === "SUPERVISOR") {

                await prisma.supervisors.create({

                    data: {

                        id: user.id,

                        company: "Not specified"

                    }

                });

            }


            if (data.role === "INTERN") {

                await prisma.interns.create({

                    data: {

                        id: user.id,

                        university: "Not specified",

                        major: "Not specified",

                        attendance_ratio: 0

                    }

                });

            }


            // Remove password from response

            const { password, ...safeUser } = user;


            res.status(201).json({

                message: "User created successfully",

                user: safeUser

            });


        } catch (error) {

            res.status(400).json({

                error: error.message

            });

        }

    }
);


// =========================
// GET USER BY ID
// =========================

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: Get user by ID
 *     description: Retrieve a specific user by their ID. Only administrators can access this endpoint.
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 */

router.get(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const user = await prisma.users.findUnique({

                where: {
                    id: Number(req.params.id)
                }

            });


            if (!user) {

                return res.status(404).json({

                    message: "User not found"

                });

            }


            const { password, ...safeUser } = user;


            res.json(safeUser);


        } catch (error) {

            res.status(500).json({

                error: error.message

            });

        }

    }
);


// =========================
// UPDATE USER
// =========================

/**
 * @swagger
 * /users/{id}:
 *   put:
 *     summary: Update a user
 *     description: Update an existing user's information. Only administrators can update users.
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 */

router.put(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const id = Number(req.params.id);


            // Check user exists

            const existingUser = await prisma.users.findUnique({

                where: {
                    id: id
                }

            });


            if (!existingUser) {

                return res.status(404).json({

                    message: "User not found"

                });

            }


            const data = {};


            // Update name

            if (req.body.name !== undefined) {

                data.name = req.body.name;

            }


            // Update email

            if (req.body.email !== undefined) {

                const emailExists = await prisma.users.findFirst({

                    where: {

                        email: req.body.email,

                        NOT: {
                            id: id
                        }

                    }

                });


                if (emailExists) {

                    return res.status(400).json({

                        message: "Email already exists"

                    });

                }


                data.email = req.body.email;

            }


            // Update role

            if (req.body.role !== undefined) {

                const allowedRoles = [
                    "ADMIN",
                    "SUPERVISOR",
                    "INTERN"
                ];


                if (!allowedRoles.includes(req.body.role)) {

                    return res.status(400).json({

                        message: "Invalid role"

                    });

                }


                data.role = req.body.role;

            }


            // Update password

            if (req.body.password !== undefined) {

                data.password = await bcrypt.hash(
                    req.body.password,
                    10
                );

            }


            const updatedUser = await prisma.users.update({

                where: {
                    id: id
                },

                data: data

            });


            const { password, ...safeUser } = updatedUser;


            res.json({

                message: "User updated successfully",

                user: safeUser

            });


        } catch (error) {

            res.status(500).json({

                error: error.message

            });

        }

    }
);


// =========================
// DELETE USER
// =========================

/**
 * @swagger
 * /users/{id}:
 *   delete:
 *     summary: Delete a user
 *     description: Delete a user by ID. Only administrators can delete users.
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 */

router.delete(
    "/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

        try {

            const id = Number(req.params.id);


            // Check user exists

            const existingUser = await prisma.users.findUnique({

                where: {
                    id: id
                }

            });


            if (!existingUser) {

                return res.status(404).json({

                    message: "User not found"

                });

            }


            const deletedUser = await prisma.users.delete({

                where: {
                    id: id
                }

            });


            const { password, ...safeUser } = deletedUser;


            res.json({

                message: "User deleted successfully",

                user: safeUser

            });


        } catch (error) {

            res.status(500).json({

                error: error.message

            });

        }

    }
);


// =========================
// EXPORT
// =========================

module.exports = router;
