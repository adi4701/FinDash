const express = require("express");
const authenticate = require("../../common/middleware/authenticate");
const { authorize, requireActive } = require("../../common/middleware/authorize");
const validate = require("../../common/middleware/validate");
const asyncHandler = require("../../common/utils/asyncHandler");
const auditService = require("./audit.service");
const auditScannerService = require("./auditScanner.service");

const { z } = validate;

const listAuditSchema = z.object({
  body: z.object({}).optional().default({}),
  params: z.object({}).optional().default({}),
  query: z.object({
    entityType: z.enum(["record", "budget", "user", "ai"]).optional(),
    limit: z.coerce.number().int().positive().max(200).default(50),
  }),
});

const updateFlagSchema = z.object({
  body: z.object({
    status: z.enum(["open", "acknowledged", "dismissed"]),
  }),
  query: z.object({}).optional().default({}),
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid discrepancy flag id"),
  }),
});

const router = express.Router();

router.use(authenticate, requireActive, authorize("analyst", "admin"));

router.get(
  "/",
  validate(listAuditSchema),
  asyncHandler(async (req, res) => {
    const items = await auditService.listAuditLogs(req.query);
    res.status(200).json({ success: true, data: items });
  })
);

router.get(
  "/anomalies",
  asyncHandler(async (_req, res) => {
    const result = await auditScannerService.listAuditAnomalies();
    res.status(200).json({ success: true, data: result });
  })
);

router.post(
  "/scan",
  asyncHandler(async (req, res) => {
    const result = await auditScannerService.runTransactionAuditScan({
      actor: req.user,
      triggerSource: "manual",
    });
    res.status(200).json({ success: true, data: result });
  })
);

router.patch(
  "/anomalies/:id",
  validate(updateFlagSchema),
  asyncHandler(async (req, res) => {
    const updated = await auditScannerService.updateAuditFlagStatus(
      req.params.id,
      req.body.status,
      req.user
    );
    res.status(200).json({ success: true, data: updated });
  })
);

module.exports = router;
