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



// GET ALL PROJECTS
/**
 * @swagger
 * /projects:
 *   get:
 *     summary: Get all projects
 *     description: Get all projects with pagination and search. Only admins and supervisors can access this endpoint.
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           example: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           example: 10
 *         description: Number of projects per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *           example: internship
 *         description: Search projects by title or description
 *     responses:
 *       200:
 *         description: Projects retrieved successfully
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Forbidden - Admin or Supervisor access required
 *       500:
 *         description: Server error
 */

router.get("/", authMiddleware,
allowRoles("ADMIN","SUPERVISOR"), async (req,res)=>{

    try {


        const page = Number(req.query.page) || 1;

        const limit = Number(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const search = req.query.search || "";



        const projects = await prisma.projects.findMany({

            skip: skip,

            take: limit,


            where:{ OR:[ { title:{
                            contains:search,
                            mode:"insensitive"
                        }
                    },
                    {
                        description:{
                            contains:search,
                            mode:"insensitive"
                        }
                    }

                ]

            },


            include:{
                admin:true,
                supervisor:true,
                tasks:true
            }

        });



        res.json({

            page:page,

            limit:limit,

            projects:projects

        });



    } catch(error){

        res.status(500).json({
            error:error.message
        });

    }

});






// GET PROJECT BY ID
/**
 * @swagger
 * /projects/{id}:
 *   get:
 *     summary: Get project by ID
 *     description: Retrieve a specific project by its ID. Only admins and supervisors can access this endpoint.
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *         description: Project ID
 *     responses:
 *       200:
 *         description: Project retrieved successfully
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Forbidden - Admin or Supervisor access required
 *       404:
 *         description: Project not found
 *       500:
 *         description: Server error
 */

router.get("/:id",authMiddleware,
allowRoles("ADMIN","SUPERVISOR"),  async (req, res) => {

    try {

        const project = await prisma.projects.findUnique({

            where: {
                id: Number(req.params.id)
            },

            include: {
                admin: true,
                supervisor: true,
                tasks: true
            }

        });


        if (!project) {

            return res.status(404).json({
                error: "Project not found"
            });

        }


        res.json(project);


    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});





// CREATE PROJECT
/**
 * @swagger
 * /projects:
 *   post:
 *     summary: Create a new project
 *     description: Create a new project. Only administrators can create projects.
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - supervisor_id
 *               - title
 *               - description
 *               - start_date
 *               - end_date
 *             properties:
 *               supervisor_id:
 *                 type: integer
 *                 example: 2
 *                 description: ID of the supervisor assigned to the project
 *               title:
 *                 type: string
 *                 example: Internship Management System
 *               description:
 *                 type: string
 *                 example: Backend API development project
 *               start_date:
 *                 type: string
 *                 format: date
 *                 example: "2026-08-01"
 *               end_date:
 *                 type: string
 *                 format: date
 *                 example: "2026-09-01"
 *     responses:
 *       200:
 *         description: Project created successfully
 *       400:
 *         description: Validation error, invalid dates, or supervisor not found
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Forbidden - Admin access required
 *       500:
 *         description: Server error
 */

router.post("/", authMiddleware,
allowRoles("ADMIN") , async (req, res) => {

    try {
        const result = projectSchema.safeParse(req.body);


if(!result.success){

    return res.status(400).json({
        error: result.error.errors
    });

}

const startDate = new Date(req.body.start_date);
        const endDate = new Date(req.body.end_date);


        if(endDate < startDate){

            return res.status(400).json({
                message:"End date must be after start date"
            });

        }

        const supervisor = await prisma.supervisors.findUnique({

    where:{
        id: req.body.supervisor_id
    }

});


if(!supervisor){

    return res.status(400).json({
        message:"Supervisor not found"
    });

}

        const project = await prisma.projects.create({

            data: {

                created_by_admin_id:  req.user.id,

                supervisor_id: req.body.supervisor_id,

                title: req.body.title,

                description: req.body.description,

                start_date: new Date(req.body.start_date),

                end_date: new Date(req.body.end_date)

            }

        });


        res.json(project);


    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});





// UPDATE PROJECT

/**
 * @swagger
 * /projects/{id}:
 *   put:
 *     summary: Update a project
 *     description: Update an existing project. Only admins and supervisors can update projects.
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *         description: Project ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: Updated Internship Project
 *               description:
 *                 type: string
 *                 example: Updated project description
 *               start_date:
 *                 type: string
 *                 format: date
 *                 example: "2026-08-01"
 *               end_date:
 *                 type: string
 *                 format: date
 *                 example: "2026-09-15"
 *     responses:
 *       200:
 *         description: Project updated successfully
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Forbidden - Admin or Supervisor access required
 *       404:
 *         description: Project not found
 *       500:
 *         description: Server error
 */
router.put("/:id",authMiddleware,
allowRoles("ADMIN","SUPERVISOR") ,  async (req, res) => {

    try {


        const project = await prisma.projects.update({

            where: {
                id: Number(req.params.id)
            },


            data: {

                title: req.body.title,

                description: req.body.description,

                start_date: new Date(req.body.start_date),

                end_date: new Date(req.body.end_date)

            }

        });


        res.json(project);



    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});





// DELETE PROJECT

/**
 * @swagger
 * /projects/{id}:
 *   delete:
 *     summary: Delete a project
 *     description: Delete a project by ID. Only administrators can delete projects.
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *         description: Project ID
 *     responses:
 *       200:
 *         description: Project deleted successfully
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Forbidden - Admin access required
 *       404:
 *         description: Project not found
 *       500:
 *         description: Server error
 */
router.delete("/:id",authMiddleware,
    allowRoles("ADMIN"), async (req, res) => {

    try {


        const project = await prisma.projects.delete({

            where: {
                id: Number(req.params.id)
            }

        });


        res.json({

            message: "Project deleted successfully",

            project

        });



    } catch (error) {

        res.status(500).json({
            error: error.message
        });

    }

});




module.exports = router;