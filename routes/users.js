const express = require("express");

const router = express.Router();

const userSchema = require("../validation/user.validation");

const bcrypt = require("bcrypt");

const authMiddleware = require("../middleware/auth.middleware");

const allowRoles = require("../middleware/role.middleware");

const prisma = require("../lib/prisma");

// GET ALL USERS
/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get all users
 *     description: Get all users with pagination, search, and role filtering
 *     tags:
 *       - Users
 *
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           example: 1
 *         description: Page number
 *
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           example: 10
 *         description: Number of users per page
 *
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *           example: dana
 *         description: Search users by name or email
 *
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum:
 *             - ADMIN
 *             - SUPERVISOR
 *             - INTERN
 *           example: INTERN
 *         description: Filter users by role
 *
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *
 *       401:
 *         description: Unauthorized
 *
 *       403:
 *         description: Forbidden - Admin access required
 *
 *       500:
 *         description: Server error
 */
router.get("/", authMiddleware,
allowRoles("ADMIN"), async (req, res) => {

    try {


        // 1- أخذ بيانات الصفحة من الرابط

        const page = Number(req.query.page) || 1;

        const limit = Number(req.query.limit) || 10;



        // 2- حساب عدد العناصر التي نتخطاها

        const skip = (page - 1) * limit;



        // 3- جلب المستخدمين حسب الصفحة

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

}

});


        res.json({

            page: page,

            limit: limit,

            users: users

        });



    } catch (error) {


        res.status(500).json({

            error: error.message

        });


    }

});


// CREATE USER
router.post("/", authMiddleware,
allowRoles("ADMIN"), async (req, res) => {

    try {

        // 1- validation
        const data = userSchema.parse(req.body);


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


        // 5- create role-specific record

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


        // 6- response
        res.json({

            message: "User created successfully",

            user

        });


    } catch (error) {

        res.status(400).json({

            error: error.message

        });

    }

});

// GET USER BY ID
router.get("/:id", authMiddleware,
    allowRoles("ADMIN"), async (req, res) => {

    try {

        const user = await prisma.users.findUnique({

            where: {
                id: Number(req.params.id)
            }

        });


        res.json(user);


    } catch(error) {

        res.status(500).json({
            error:error.message
        });

    }

});


// UPDATE USER
router.put("/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {

    try {

        // 1- أخذ الـ id من الرابط

        const id = Number(req.params.id);



        // 2- التأكد أن المستخدم موجود

        const existingUser = await prisma.users.findUnique({

            where:{
                id:id
            }

        });



        if(!existingUser){

            return res.status(404).json({

                message:"User not found"

            });

        }



        // 3- تعديل بيانات المستخدم

        const updatedUser = await prisma.users.update({

            where:{
                id:id
            },

            data:req.body

        });



        // 4- إرجاع النتيجة

        res.json({

            message:"User updated successfully",

            user:updatedUser

        });



    } catch(error){


        res.status(500).json({

            error:error.message

        });


    }

});


// DELETE USER
router.delete("/:id",authMiddleware,
    allowRoles("ADMIN"),  async(req,res)=>{

    try {

        const user = await prisma.users.delete({

            where:{
                id:Number(req.params.id)
            }

        });


        res.json({
            message:"User deleted",
            user
        });


    } catch(error){

        res.status(500).json({
            error:error.message
        });

    }

});


// لازم يكون آخر شيء
module.exports = router;