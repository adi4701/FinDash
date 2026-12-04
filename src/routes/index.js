const express = require("express");
const authRoutes = require("../modules/auth/auth.routes");
const usersRoutes = require("../modules/users/users.routes");
const recordsRoutes = require("../modules/records/records.routes");
const dashboardRoutes = require("../modules/dashboard/dashboard.routes");
const budgetsRoutes = require("../modules/budgets/budgets.routes");
const auditRoutes = require("../modules/audit/audit.routes");
const insightsRoutes = require("../modules/insights/insights.routes");
const aiRoutes = require("../modules/ai/ai.routes");

const router = express.Router();

router.get("/health", (_req, res) => {
  res.status(200).json({ success: true, message: "Service is healthy" });
});

router.use("/auth", authRoutes);
router.use("/users", usersRoutes);
router.use("/records", recordsRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/budgets", budgetsRoutes);
router.use("/audit", auditRoutes);
router.use("/insights", insightsRoutes);
router.use("/ai", aiRoutes);

module.exports = router;
