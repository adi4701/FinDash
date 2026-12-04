function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function analyzeFinancialHealth(records = [], budgets = []) {
  const expenses = records.filter((r) => r.type === "expense");
  const incomes = records.filter((r) => r.type === "income");

  const totalIncome = round2(incomes.reduce((acc, r) => acc + Number(r.amount || 0), 0));
  const totalExpenses = round2(expenses.reduce((acc, r) => acc + Number(r.amount || 0), 0));
  const netBalance = round2(totalIncome - totalExpenses);
  const operatingMargin =
    totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 1000) / 10 : null;

  const avgExpense =
    expenses.length > 0 ? round2(totalExpenses / expenses.length) : 0;

  const uniqueMonths = new Set(
    records.map((r) => {
      const d = new Date(r.date);
      return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`;
    })
  );
  const monthCount = Math.max(uniqueMonths.size, 1);
  const monthlyBurnRate = round2(totalExpenses / monthCount);

  const anomalies = [];

  // 1. Budget threshold anomalies
  for (const b of budgets) {
    if (b.status === "exceeded") {
      anomalies.push({
        id: `budget-exceeded-${b.category.toLowerCase()}`,
        type: "budget_exceeded",
        severity: "high",
        title: `${b.category} exceeded monthly budget`,
        detail: `Spent $${b.spent.toLocaleString("en-US", { minimumFractionDigits: 2 })} against a $${b.monthlyLimit.toLocaleString("en-US", { minimumFractionDigits: 2 })} limit (${b.utilization}%).`,
        category: b.category,
        amount: b.spent,
      });
    } else if (b.status === "near_limit") {
      anomalies.push({
        id: `budget-near-${b.category.toLowerCase()}`,
        type: "budget_near_limit",
        severity: "medium",
        title: `${b.category} is nearing its monthly limit`,
        detail: `${b.utilization}% of the $${b.monthlyLimit.toLocaleString("en-US", { minimumFractionDigits: 2 })} budget is used ($${b.remaining.toLocaleString("en-US", { minimumFractionDigits: 2 })} remaining).`,
        category: b.category,
        amount: b.spent,
      });
    }
  }

  // 2. Single-transaction expense outliers
  if (expenses.length >= 2 && totalExpenses > 0) {
    for (const exp of expenses) {
      const amt = Number(exp.amount || 0);
      const share = Math.round((amt / totalExpenses) * 1000) / 10;
      const isStatisticalOutlier = expenses.length >= 3 && avgExpense > 0 && amt >= avgExpense * 1.75;
      const isDominantExpense = share >= 50 && amt >= 500;

      if (isStatisticalOutlier || isDominantExpense) {
        anomalies.push({
          id: `outlier-${exp._id || exp.category}`,
          type: "expense_outlier",
          severity: share >= 60 ? "high" : "medium",
          title: `High single outflow in ${exp.category}`,
          detail: `$${amt.toLocaleString("en-US", { minimumFractionDigits: 2 })} accounts for ${share}% of recorded expenses (avg expense: $${avgExpense.toLocaleString("en-US", { minimumFractionDigits: 2 })}).`,
          category: exp.category,
          amount: amt,
        });
      }
    }
  }

  // 3. Revenue concentration check
  if (incomes.length >= 2 && totalIncome > 0) {
    const byIncomeCategory = new Map();
    for (const inc of incomes) {
      const key = inc.category;
      byIncomeCategory.set(key, (byIncomeCategory.get(key) || 0) + Number(inc.amount || 0));
    }
    for (const [category, catTotal] of byIncomeCategory.entries()) {
      const share = Math.round((catTotal / totalIncome) * 1000) / 10;
      if (share >= 80) {
        anomalies.push({
          id: `concentration-${category.toLowerCase()}`,
          type: "revenue_concentration",
          severity: "low",
          title: `Revenue concentrated in ${category}`,
          detail: `${category} represents ${share}% ($${round2(catTotal).toLocaleString("en-US", { minimumFractionDigits: 2 })}) of total recorded inflows.`,
          category,
          amount: round2(catTotal),
        });
      }
    }
  }

  const severityOrder = { high: 0, medium: 1, low: 2 };
  anomalies.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return {
    metrics: {
      totalIncome,
      totalExpenses,
      netBalance,
      operatingMargin,
      monthlyBurnRate,
      avgExpense,
      transactionCount: records.length,
      activeBudgets: budgets.length,
      flaggedCount: anomalies.length,
    },
    anomalies,
  };
}

module.exports = {
  analyzeFinancialHealth,
};
