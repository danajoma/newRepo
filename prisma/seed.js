require("dotenv").config();

const { PrismaClient } = require("../generated/prisma");
const { PrismaPg } = require("@prisma/adapter-pg");
const bcrypt = require("bcrypt");

// ===========================================
// DATABASE CONNECTION
// ===========================================

const databaseUrl =
    process.env.NODE_ENV === "test"
        ? process.env.TEST_DATABASE_URL
        : process.env.DATABASE_URL;

const adapter = new PrismaPg({
    connectionString: databaseUrl
});

const prisma = new PrismaClient({
    adapter
});


// ===========================================
// MAIN SEED
// ===========================================

async function main() {

    console.log("Starting seed process...");

    const hashedPassword = await bcrypt.hash("Test@123", 10);


    // ===========================================
    // ADMIN
    // ===========================================

    const adminUser = await prisma.users.upsert({

        where: {
            email: "admin@test.com"
        },

        update: {
            password: hashedPassword,
            role: "ADMIN"
        },

        create: {
            name: "Admin Test",
            email: "admin@test.com",
            password: hashedPassword,
            role: "ADMIN"
        }

    });


    const admin = await prisma.admins.upsert({

        where: {
            id: adminUser.id
        },

        update: {
            experience_years: 5
        },

        create: {
            id: adminUser.id,
            experience_years: 5
        }

    });


    // ===========================================
    // SUPERVISOR
    // ===========================================

    const supervisorUser = await prisma.users.upsert({

        where: {
            email: "supervisor@test.com"
        },

        update: {
            password: hashedPassword,
            role: "SUPERVISOR"
        },

        create: {
            name: "Supervisor Test",
            email: "supervisor@test.com",
            password: hashedPassword,
            role: "SUPERVISOR"
        }

    });


    const supervisor = await prisma.supervisors.upsert({

        where: {
            id: supervisorUser.id
        },

        update: {
            admin_id: admin.id,
            company: "Tech Corp"
        },

        create: {
            id: supervisorUser.id,
            admin_id: admin.id,
            company: "Tech Corp"
        }

    });


    // ===========================================
    // INTERN
    // ===========================================

    const internUser = await prisma.users.upsert({

        where: {
            email: "intern@test.com"
        },

        update: {
            password: hashedPassword,
            role: "INTERN"
        },

        create: {
            name: "Intern Test",
            email: "intern@test.com",
            password: hashedPassword,
            role: "INTERN"
        }

    });


    const intern = await prisma.interns.upsert({

        where: {
            id: internUser.id
        },

        update: {
            admin_id: admin.id,
            university: "Test University",
            major: "Computer Systems Engineering",
            attendance_ratio: 90
        },

        create: {
            id: internUser.id,
            admin_id: admin.id,
            university: "Test University",
            major: "Computer Systems Engineering",
            attendance_ratio: 90
        }

    });


    // ===========================================
    // PROJECT
    // ===========================================

    let project = await prisma.projects.findFirst({

        where: {
            title: "Test Project"
        }

    });


    if (!project) {

        project = await prisma.projects.create({

            data: {

                created_by_admin_id: admin.id,

                supervisor_id: supervisor.id,

                title: "Test Project",

                description: "Project used for automated testing",

                start_date: new Date("2026-01-01"),

                end_date: new Date("2026-12-31")

            }

        });

    }


    // ===========================================
    // PROJECT INTERN
    // ===========================================

    await prisma.projectIntern.upsert({

        where: {
            project_id_intern_id: {
                project_id: project.id,
                intern_id: intern.id
            }
        },

        update: {},

        create: {

            project_id: project.id,

            intern_id: intern.id

        }

    });


    // ===========================================
    // TASK
    // ===========================================

    let task = await prisma.tasks.findFirst({

        where: {
            project_id: project.id,
            title: "Task 1"
        }

    });


    if (!task) {

        task = await prisma.tasks.create({

            data: {

                project_id: project.id,

                title: "Task 1",

                description: "Task used for automated testing",

                deadline: new Date("2026-12-31")

            }

        });

    }


    // ===========================================
    // TASK INTERN
    // ===========================================

    await prisma.taskIntern.upsert({

        where: {
            task_id_intern_id: {
                task_id: task.id,
                intern_id: intern.id
            }
        },

        update: {
            status: "NEW"
        },

        create: {

            task_id: task.id,

            intern_id: intern.id,

            status: "NEW"

        }

    });


    // ===========================================
    // SUBMISSION
    // ===========================================

    let submission = await prisma.submission.findFirst({

        where: {

            intern_id: intern.id,

            task_id: task.id

        }

    });


    if (!submission) {

        submission = await prisma.submission.create({

            data: {

                intern_id: intern.id,

                task_id: task.id,

                submission_date: new Date(),

                status: "PENDING",

                file_url: "test-file.pdf"

            }

        });

    }


    // ===========================================
    // FINISHED
    // ===========================================

    console.log("-----------------------------------");

    console.log("SEED COMPLETED SUCCESSFULLY");

    console.log("Admin ID:", admin.id);

    console.log("Supervisor ID:", supervisor.id);

    console.log("Intern ID:", intern.id);

    console.log("Project ID:", project.id);

    console.log("Task ID:", task.id);

    console.log("Submission ID:", submission.id);

    console.log("-----------------------------------");

}


// ===========================================
// RUN SEED
// ===========================================

main()

    .catch((error) => {

        console.error("SEED ERROR:");

        console.error(error);

        process.exit(1);

    })

    .finally(async () => {

        await prisma.$disconnect();

    });