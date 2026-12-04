const { z } = require("../../common/middleware/validate");

const upsertBudgetSchema = z.object({
  body: z.object({
    category: z.string().trim().min(1, "Category is required").max(80),
    monthlyLimit: z.coerce.number().positive("Monthly limit must be positive").max(100000000),
  }),
  query: z.object({}).optional().default({}),
  params: z.object({}).optional().default({}),
});

const budgetIdParamSchema = z.object({
  body: z.object({}).optional().default({}),
  query: z.object({}).optional().default({}),
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid budget id"),
  }),
});

module.exports = {
  upsertBudgetSchema,
  budgetIdParamSchema,
};
