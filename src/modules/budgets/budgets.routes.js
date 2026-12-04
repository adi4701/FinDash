const express = require("express");
const authenticate = require("../../common/middleware/authenticate");
const { authorize, requireActive } = require("../../common/middleware/authorize");
const validate = require("../../common/middleware/validate");
const asyncHandler = require("../../common/utils/asyncHandler");
const budgetsService = require("./budgets.service");
const { upsertBudgetSchema, budgetIdParamSchema } = require("./budgets.validation");

const router = express.Router();

router.use(authenticate, requireActive);

router.get(
  "/",
  authorize("viewer", "analyst", "admin"),
  asyncHandler(async (_req, res) => {
    const data = await budgetsService.listBudgetsWithSpend();
    res.status(200).json({ success: true, data });
  })
);

router.post(
  "/",
  authorize("admin"),
  validate(upsertBudgetSchema),
  asyncHandler(async (req, res) => {
    const data = await budgetsService.upsertBudget(req.body, req.user);
    res.status(201).json({ success: true, data });
  })
);

router.delete(
  "/:id",
  authorize("admin"),
  validate(budgetIdParamSchema),
  asyncHandler(async (req, res) => {
    const data = await budgetsService.deleteBudget(req.params.id, req.user);
    res.status(200).json({ success: true, data });
  })
);

module.exports = router;
