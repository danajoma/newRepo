const { z } = require("zod");

const taskSchema = z.object({
    project_id: z.number(),
    intern_id: z.number(),

    title: z.string().min(1),
    description: z.string().min(1),

    deadline: z.string().min(1)
});

module.exports = taskSchema;