const { z } = require("../../common/middleware/validate");

const ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"];

const parseEntrySchema = z.object({
  body: z
    .object({
      text: z.string().trim().max(2000).optional().default(""),
      imageBase64: z.string().max(5500000, "Image payload too large (max ~4MB)").optional(),
      mimeType: z.enum(ALLOWED_MIME_TYPES).optional(),
    })
    .refine(
      (data) => Boolean(data.text) || Boolean(data.imageBase64),
      "Provide either transaction text or a receipt image"
    )
    .refine(
      (data) => !data.imageBase64 || Boolean(data.mimeType),
      "mimeType is required when uploading an image"
    ),
  query: z.object({}).optional().default({}),
  params: z.object({}).optional().default({}),
});

module.exports = {
  parseEntrySchema,
};
