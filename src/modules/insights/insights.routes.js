const express = require("express");
const authenticate = require("../../common/middleware/authenticate");
const { authorize, requireActive } = require("../../common/middleware/authorize");
const asyncHandler = require("../../common/utils/asyncHandler");
const { isDbConnected } = require("../../config/db");
const memoryStore = require("../../config/memoryStore");
const FinancialRecord = require("../records/record.model");
const budgetsService = require("../budgets/budgets.service");
const { analyzeFinancialHealth } = require("./insights.engine");

const router = express.Router();

router.use(authenticate, requireActive, authorize("viewer", "analyst", "admin"));

router.get(
  "/overview",
  asyncHandler(async (_req, res) => {
    const [records, budgets] = await Promise.all([
      isDbConnected() ? FinancialRecord.find({}).lean() : Promise.resolve(memoryStore.getAllRecords()),
      budgetsService.listBudgetsWithSpend(),
    ]);

    const analysis = analyzeFinancialHealth(records, budgets);

    res.status(200).json({
      success: true,
      data: {
        ...analysis,
        budgets,
      },
    });
  })
);

module.exports = router;
