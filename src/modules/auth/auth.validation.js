const { z } = require("../../common/middleware/validate");

const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6).max(72),
  }),
  query: z.object({}).optional().default({}),
  params: z.object({}).optional().default({}),
});

const bootstrapSchema = z.object({
  body: z.object({
    email: z.string().email().optional(),
    name: z.string().min(2).max(100).optional(),
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
  }),
  query: z.object({}).optional().default({}),
  params: z.object({}).optional().default({}),
});

module.exports = {
  loginSchema,
  bootstrapSchema,
};
