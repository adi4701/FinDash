const crypto = require("crypto");
const dotenv = require("dotenv");
const { z } = require("zod");

dotenv.config();

const runtimeJwtSecret = crypto.randomBytes(32).toString("hex");

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  MONGODB_URI: z.string().optional().default(""),
  JWT_SECRET: z
    .string()
    .optional()
    .transform((val) => (val && val.trim().length >= 16 ? val.trim() : runtimeJwtSecret)),
  JWT_EXPIRES_IN: z.string().default("1d"),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),
  ADMIN_PASSCODE: z.string().optional().default(""),
  APP_URL: z.string().optional().default(""),
  SHARED_APP_URL: z.string().optional().default(""),
  CORS_ORIGIN: z.string().optional().default(""),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const envData = { ...parsed.data };
if (!envData.CORS_ORIGIN) {
  const autoOrigins = [
    envData.APP_URL,
    envData.SHARED_APP_URL,
    `http://localhost:${envData.PORT}`,
  ]
    .map((val) => (val || "").trim())
    .filter(Boolean);
  envData.CORS_ORIGIN = Array.from(new Set(autoOrigins)).join(",");
}

module.exports = envData;
