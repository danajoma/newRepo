const { z } = require("zod");

const submissionSchema = z.object({

    task_id: z.number()
        .positive(),

    submission_date: z.string(),

    status: z.string(),

    file_url: z.string()
        .optional()

});

module.exports = submissionSchema;