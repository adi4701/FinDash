const express = require("express");
const authenticate = require("../../common/middleware/authenticate");
const { authorize, requireActive } = require("../../common/middleware/authorize");
const validate = require("../../common/middleware/validate");
const asyncHandler = require("../../common/utils/asyncHandler");
const aiService = require("./ai.service");
const { parseEntrySchema } = require("./ai.validation");

const router = express.Router();

router.use(authenticate, requireActive);

router.post(
  "/parse-entry",
  authorize("admin"),
  validate(parseEntrySchema),
  asyncHandler(async (req, res) => {
    const draft = await aiService.parseFinancialEntry(req.body, req.user);
    res.status(200).json({ success: true, data: draft });
  })
);

router.post(
  "/brief",
  authorize("viewer", "analyst", "admin"),
  asyncHandler(async (req, res) => {
    const brief = await aiService.generateExecutiveBrief(req.user);
    res.status(200).json({ success: true, data: brief });
  })
);

module.exports = router;
