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



// GET ALL TASKS
/**
 * @swagger
 * /tasks:
 *   get:
 *     summary: Get all tasks
 *     description: Retrieve all tasks. Only admins and supervisors can access this endpoint.
 *     tags:
 *       - Tasks
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Tasks retrieved successfully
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


        const tasks = await prisma.tasks.findMany({

            include:{
                
            }

        });


        res.json(tasks);



    }catch(error){

        res.status(500).json({
            error:error.message
        });

    }

});





// GET TASK BY ID
/**
 * @swagger
 * /tasks/{id}:
 *   get:
 *     summary: Get task by ID
 *     description: Retrieve a specific task by its ID, including its project and feedbacks.
 *     tags:
 *       - Tasks
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *         description: Task ID
 *     responses:
 *       200:
 *         description: Task retrieved successfully
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Forbidden - Admin or Supervisor access required
 *       404:
 *         description: Task not found
 *       500:
 *         description: Server error
 */

router.get("/:id",authMiddleware,
    allowRoles("ADMIN","SUPERVISOR"),  async(req,res)=>{


    try {


        const task = await prisma.tasks.findUnique({

            where:{
                id:Number(req.params.id)
            },


            include:{
                project:true,
              
                feedbacks:true
            }

        });



        if(!task){

            return res.status(404).json({
                error:"Task not found"
            });

        }


        res.json(task);



    }catch(error){


        res.status(500).json({
            error:error.message
        });

    }


});






// CREATE TASK
/**
 * @swagger
 * /tasks:
 *   post:
 *     summary: Create a new task
 *     description: Create a new task for a project. Only the supervisor assigned to the project can create tasks for it.
 *     tags:
 *       - Tasks
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - project_id
 *               - title
 *               - description
 *               - status
 *               - deadline
 *             properties:
 *               project_id:
 *                 type: integer
 *                 example: 1
 *                 description: ID of the project
 *               title:
 *                 type: string
 *                 example: Implement authentication API
 *               description:
 *                 type: string
 *                 example: Implement JWT authentication for the backend
 *               status:
 *                 type: string
 *                 example: TODO
 *                 description: Task status
 *               deadline:
 *                 type: string
 *                 format: date
 *                 example: "2026-08-30"
 *                 description: Task deadline
 *     responses:
 *       200:
 *         description: Task created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Supervisor is not assigned to the project
 *       404:
 *         description: Project not found
 *       500:
 *         description: Server error
 */

router.post("/",authMiddleware,
allowRoles("SUPERVISOR"), async(req,res)=>{


    try {

const result = taskSchema.safeParse(req.body);


if(!result.success){

    return res.status(400).json({

        error: result.error.errors

    });

}

const project = await prisma.projects.findUnique({

    where:{
        id:req.body.project_id
    }

});

if(!project){

    return res.status(404).json({
        message:"Project not found"
    });

}
if(project.supervisor_id !== req.user.id){

    return res.status(403).json({
        message:"You cannot create task for this project"
    });

}

        const task = await prisma.tasks.create({

            data:{


                project_id:req.body.project_id,

                
                title:req.body.title,

                description:req.body.description,

                status:req.body.status,

                deadline:new Date(req.body.deadline)


            }

        });
 


        res.json(task);



    }catch(error){


        res.status(500).json({
            error:error.message
        });


    }


});







// UPDATE TASK
/**
 * @swagger
 * /tasks/{id}:
 *   put:
 *     summary: Update a task
 *     description: Update a task. Only the supervisor assigned to the task's project can update it.
 *     tags:
 *       - Tasks
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *         description: Task ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: Updated authentication task
 *               description:
 *                 type: string
 *                 example: Updated task description
 *               status:
 *                 type: string
 *                 example: IN_PROGRESS
 *               deadline:
 *                 type: string
 *                 format: date
 *                 example: "2026-09-05"
 *     responses:
 *       200:
 *         description: Task updated successfully
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Supervisor is not assigned to the task's project
 *       404:
 *         description: Task not found
 *       500:
 *         description: Server error
 */

router.put(
    "/:id",
    authMiddleware,
    allowRoles("SUPERVISOR"),
    async(req,res)=>{

    try {


        const task = await prisma.tasks.findUnique({

            where:{
                id:Number(req.params.id)
            },

            include:{
                project:true
            }

        });


        if(!task){

            return res.status(404).json({
                message:"Task not found"
            });

        }


        if(task.project.supervisor_id !== req.user.id){

            return res.status(403).json({
                message:"You cannot update this task"
            });

        }



        const updatedTask = await prisma.tasks.update({

            where:{
                id:Number(req.params.id)
            },

            data:{

                title:req.body.title,

                description:req.body.description,

                status:req.body.status,

                deadline:new Date(req.body.deadline)

            }

        });



        res.json(updatedTask);



    }catch(error){

        res.status(500).json({
            error:error.message
        });

    }


});







// DELETE TASK

/**
 * @swagger
 * /tasks/{id}:
 *   delete:
 *     summary: Delete a task
 *     description: Delete a task. Only the supervisor assigned to the task's project can delete it.
 *     tags:
 *       - Tasks
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *         description: Task ID
 *     responses:
 *       200:
 *         description: Task deleted successfully
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Supervisor is not assigned to the task's project
 *       404:
 *         description: Task not found
 *       500:
 *         description: Server error
 */

router.delete("/:id",authMiddleware,
    allowRoles("SUPERVISOR"), async(req,res)=>{


    try {


    const task = await prisma.tasks.findUnique({

        where:{
            id:Number(req.params.id)
        },

        include:{
            project:true
        }

    });



    if(!task){

        return res.status(404).json({
            message:"Task not found"
        });

    }



    if(task.project.supervisor_id !== req.user.id){

        return res.status(403).json({
            message:"You cannot delete this task"
        });

    }



    const deletedTask = await prisma.tasks.delete({

        where:{
            id:Number(req.params.id)
        }

    });



    res.json({

        message:"Task deleted successfully",

        task: deletedTask

    });



}

    catch(error){


        res.status(500).json({
            error:error.message
        });


    }


});





module.exports = router;