const express = require("express");

const router = express.Router();

const bcrypt = require("bcrypt");

const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/auth.middleware");

const { PrismaClient } = require("../generated/prisma");

const { PrismaPg } = require("@prisma/adapter-pg");

const {
    registerSchema,
    loginSchema
} = require("../validation/auth.validation");


const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL
});


const prisma = new PrismaClient({
    adapter
});



// REGISTER

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     description: Create a new user account
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *               - role
 *             properties:
 *               name:
 *                 type: string
 *                 example: Dana
 *               email:
 *                 type: string
 *                 example: dana@example.com
 *               password:
 *                 type: string
 *                 example: "12345678"
 *               role:
 *                 type: string
 *                 enum:
 *                   - ADMIN
 *                   - SUPERVISOR
 *                   - INTERN
 *                 example: INTERN
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Email already exists or validation error
 */

router.post("/register", async (req, res) => {

    try {

        // 1- validation

        const data = registerSchema.parse(req.body);


        // 2- check email exists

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


        // 3- hash password

        const hashedPassword = await bcrypt.hash(
            data.password,
            10
        );


        // 4- create user

        const user = await prisma.users.create({

            data: {

                name: data.name,

                email: data.email,

                password: hashedPassword,

                role: data.role

            }

        });


        // 5- remove password from response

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

});





// LOGIN

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login user
 *     description: Login using email and password and receive a JWT token
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: dana@example.com
 *               password:
 *                 type: string
 *                 example: "12345678"
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Login successful
 *                 token:
 *                   type: string
 *                   example: eyJhbGciOiJIUzI1NiIs...
 *       401:
 *         description: Wrong password
 *       404:
 *         description: User not found
 *       400:
 *         description: Validation error
 */

router.post("/login", async (req, res) => {

    try {

        // validation

        const data = loginSchema.parse(req.body);


        // find user

        const user = await prisma.users.findUnique({

            where: {
                email: data.email
            }

        });


        if (!user) {

            return res.status(404).json({

                message: "User not found"

            });

        }


        // compare passwords

        const passwordMatch = await bcrypt.compare(
            data.password,
            user.password
        );


        if (!passwordMatch) {

            return res.status(401).json({

                message: "Wrong password"

            });

        }


        // create token

        const token = jwt.sign(

            {
                id: user.id,
                role: user.role
            },

            process.env.JWT_SECRET,

            {
                expiresIn: "1d"
            }

        );


        res.json({

            message: "Login successful",

            token

        });


    } catch (error) {

        res.status(400).json({

            error: error.message

        });

    }

});





// CURRENT USER

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current user
 *     description: Get the currently authenticated user's information
 *     tags:
 *       - Authentication
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Current user
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     role:
 *                       type: string
 *                       example: INTERN
 *       401:
 *         description: Unauthorized - invalid or missing token
 *       500:
 *         description: Server error
 */

router.get("/me", authMiddleware, async (req, res) => {

    try {

        res.json({

            message: "Current user",

            user: req.user

        });


    } catch (error) {

        res.status(500).json({

            message: "Server error"

        });

    }

});


module.exports = router;