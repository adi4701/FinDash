const ApiError = require("../../common/utils/apiError");
const { isDbConnected } = require("../../config/db");
const memoryStore = require("../../config/memoryStore");
const CategoryBudget = require("./budget.model");
const FinancialRecord = require("../records/record.model");
const { recordAudit } = require("../audit/audit.service");

function computeBudgetStatus(spent, limit) {
  const ratio = limit > 0 ? (spent / limit) * 100 : 0;
  const utilization = Math.round(ratio * 10) / 10;
  let status = "on_track";
  if (utilization > 100) status = "exceeded";
  else if (utilization >= 80) status = "near_limit";

  return {
    spent: Math.round(spent * 100) / 100,
    remaining: Math.round((limit - spent) * 100) / 100,
    utilization,
    status,
  };
}

async function getCurrentMonthExpenseMap() {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const map = new Map();

  if (!isDbConnected()) {
    const records = memoryStore.getAllRecords({ type: "expense", startDate: monthStart });
    for (const r of records) {
      const key = r.category.toLowerCase();
      map.set(key, (map.get(key) || 0) + Number(r.amount || 0));
    }
    return map;
  }

  const rows = await FinancialRecord.aggregate([
    { $match: { type: "expense", date: { $gte: monthStart } } },
    { $group: { _id: { $toLower: "$category" }, total: { $sum: "$amount" } } },
  ]);

  for (const row of rows) {
    map.set(row._id, Number(row.total || 0));
  }
  return map;
}

async function listBudgetsWithSpend() {
  const budgets = isDbConnected()
    ? await CategoryBudget.find({}).sort({ category: 1 }).lean()
    : memoryStore.listBudgets();

  const spendMap = await getCurrentMonthExpenseMap();

  return budgets.map((b) => {
    const spent = spendMap.get(b.category.toLowerCase()) || 0;
    const stats = computeBudgetStatus(spent, b.monthlyLimit);
    return {
      _id: b._id,
      category: b.category,
      monthlyLimit: b.monthlyLimit,
      ...stats,
      updatedAt: b.updatedAt,
    };
  });
}

async function upsertBudget(payload, actor) {
  const category = payload.category.trim();
  const monthlyLimit = Number(payload.monthlyLimit);

  let budget;
  if (!isDbConnected()) {
    budget = memoryStore.upsertBudget({
      category,
      monthlyLimit,
      createdBy: actor._id || actor.id,
    });
  } else {
    budget = await CategoryBudget.findOneAndUpdate(
      { category: new RegExp(`^${category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      {
        $set: { category, monthlyLimit },
        $setOnInsert: { createdBy: actor._id || actor.id },
      },
      { new: true, upsert: true, runValidators: true }
    );
  }

  await recordAudit({
    actor,
    action: "budget.saved",
    entityType: "budget",
    entityId: budget._id,
    summary: `Set monthly budget for ${category} to $${monthlyLimit.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
  });

  const spendMap = await getCurrentMonthExpenseMap();
  const spent = spendMap.get(category.toLowerCase()) || 0;
  return {
    _id: budget._id,
    category: budget.category,
    monthlyLimit: budget.monthlyLimit,
    ...computeBudgetStatus(spent, budget.monthlyLimit),
    updatedAt: budget.updatedAt,
  };
}

async function deleteBudget(id, actor) {
  let removed;
  if (!isDbConnected()) {
    removed = memoryStore.deleteBudget(id);
  } else {
    removed = await CategoryBudget.findByIdAndDelete(id);
  }

  if (!removed) {
    throw new ApiError(404, "Budget not found");
  }

  await recordAudit({
    actor,
    action: "budget.deleted",
    entityType: "budget",
    entityId: id,
    summary: `Removed monthly budget for ${removed.category}`,
  });

  return { id };
}

module.exports = {
  computeBudgetStatus,
  listBudgetsWithSpend,
  upsertBudget,
  deleteBudget,
};
