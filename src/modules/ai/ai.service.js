const ApiError = require("../../common/utils/apiError");
const { isDbConnected } = require("../../config/db");
const memoryStore = require("../../config/memoryStore");
const FinancialRecord = require("../records/record.model");
const budgetsService = require("../budgets/budgets.service");
const { analyzeFinancialHealth } = require("../insights/insights.engine");
const { recordAudit } = require("../audit/audit.service");

const GEMINI_MODEL = "gemini-4-hydrogen";

let cachedSdk = null;

async function getGenAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new ApiError(
      503,
      "AI features require GEMINI_API_KEY to be configured in Settings > Secrets."
    );
  }

  if (!cachedSdk) {
    cachedSdk = await import("@google/genai");
  }

  const { GoogleGenAI, Type } = cachedSdk;
  const ai = new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  return { ai, Type };
}

function handleGeminiError(error) {
  const status = error?.status || error?.statusCode;
  const msg = error?.message || "";
  if (status === 400 || status === 403 || msg.includes("API_KEY_INVALID") || msg.includes("PERMISSION_DENIED")) {
    throw new ApiError(
      502,
      "Gemini API key was rejected. Check GEMINI_API_KEY in Settings > Secrets."
    );
  }
  if (status === 429 || msg.includes("RESOURCE_EXHAUSTED")) {
    throw new ApiError(
      429,
      "Gemini API rate limit reached. Please retry in a moment or check your quota in Settings > Secrets."
    );
  }
  if (error instanceof ApiError) {
    throw error;
  }
  throw new ApiError(502, "Unable to complete AI analysis right now. Please try again.");
}

async function parseFinancialEntry({ text, imageBase64, mimeType }, actor) {
  const { ai, Type } = await getGenAiClient();
  const todayIso = new Date().toISOString().split("T")[0];

  const systemInstruction = [
    "You extract structured financial ledger entries from unstructured notes, emails, or receipt/invoice images.",
    `Today's date is ${todayIso}. If no date is mentioned, default to ${todayIso}.`,
    "Use clean, concise business categories such as Salary, Freelance, SaaS, Cloud Hosting, Payroll, Rent, Travel, Utilities, Groceries, Marketing, or Consulting.",
    "Always return positive numeric amounts (never negative). Classify inflows as 'income' and outflows as 'expense'.",
    "Keep notes under 160 characters and rationale to one short sentence explaining how the fields were inferred.",
  ].join(" ");

  const parts = [];
  if (imageBase64 && mimeType) {
    parts.push({
      inlineData: {
        mimeType,
        data: imageBase64,
      },
    });
  }
  parts.push({
    text: text
      ? `Extract the financial transaction from this input:\n${text}`
      : "Extract the financial transaction from the attached receipt or invoice image.",
  });

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: { parts },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            amount: { type: Type.NUMBER, description: "Positive transaction amount in USD." },
            type: { type: Type.STRING, description: "Either 'income' or 'expense'." },
            category: { type: Type.STRING, description: "Concise financial category name." },
            date: { type: Type.STRING, description: "ISO date YYYY-MM-DD." },
            notes: { type: Type.STRING, description: "Concise memo or vendor summary." },
            confidence: { type: Type.STRING, description: "high, medium, or low." },
            rationale: { type: Type.STRING, description: "One-line explanation of extracted fields." },
          },
          required: ["amount", "type", "category", "date", "notes", "confidence", "rationale"],
        },
      },
    });

    const parsed = JSON.parse((response.text || "{}").trim());
    const normalizedType = parsed.type === "income" ? "income" : "expense";
    const normalizedAmount = Math.abs(Number(parsed.amount) || 0);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(parsed.date || "") ? parsed.date : todayIso;

    await recordAudit({
      actor,
      action: "ai.entry_parsed",
      entityType: "ai",
      entityId: null,
      summary: `Parsed ${normalizedType} draft ($${normalizedAmount.toFixed(2)} · ${parsed.category || "General"}) via Smart Capture`,
    });

    return {
      amount: normalizedAmount,
      type: normalizedType,
      category: String(parsed.category || "General").slice(0, 80),
      date: validDate,
      notes: String(parsed.notes || "").slice(0, 500),
      confidence: ["high", "medium", "low"].includes(parsed.confidence)
        ? parsed.confidence
        : "medium",
      rationale: String(parsed.rationale || ""),
    };
  } catch (error) {
    handleGeminiError(error);
  }
}

async function generateExecutiveBrief(actor) {
  const { ai, Type } = await getGenAiClient();

  const [records, budgets] = await Promise.all([
    isDbConnected() ? FinancialRecord.find({}).lean() : Promise.resolve(memoryStore.getAllRecords()),
    budgetsService.listBudgetsWithSpend(),
  ]);

  const analysis = analyzeFinancialHealth(records, budgets);

  const categoryMap = new Map();
  for (const r of records) {
    const key = `${r.type}:${r.category}`;
    categoryMap.set(key, (categoryMap.get(key) || 0) + Number(r.amount || 0));
  }
  const categoryBreakdown = Array.from(categoryMap.entries()).map(([k, total]) => {
    const [type, category] = k.split(":");
    return { type, category, total: Math.round(total * 100) / 100 };
  });

  const payloadContext = {
    metrics: analysis.metrics,
    categoryBreakdown,
    budgets: budgets.map((b) => ({
      category: b.category,
      monthlyLimit: b.monthlyLimit,
      spent: b.spent,
      utilization: b.utilization,
      status: b.status,
    })),
    detectedAnomalies: analysis.anomalies,
  };

  const systemInstruction = [
    "You are a concise, data-grounded CFO analyst reviewing an organization's financial ledger.",
    "Cite only numbers present in the provided JSON snapshot. Never fabricate figures, dates, or trends.",
    "Write crisp, executive-ready prose with concrete operational actions.",
    "Return 1 headline, 1 two-to-three sentence executive summary, up to 3 riskFlags, and up to 3 savingsOpportunities.",
  ].join(" ");

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Analyze this financial ledger snapshot and return the executive brief JSON:\n${JSON.stringify(payloadContext)}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING, description: "One crisp executive takeaway headline." },
            executiveSummary: { type: Type.STRING, description: "2-3 sentence financial overview grounded strictly in the provided figures." },
            riskFlags: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  severity: { type: Type.STRING, description: "high, medium, or low" },
                  evidence: { type: Type.STRING },
                  action: { type: Type.STRING },
                },
                required: ["title", "severity", "evidence", "action"],
              },
            },
            savingsOpportunities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  recommendation: { type: Type.STRING },
                  expectedImpact: { type: Type.STRING },
                },
                required: ["category", "recommendation", "expectedImpact"],
              },
            },
          },
          required: ["headline", "executiveSummary", "riskFlags", "savingsOpportunities"],
        },
      },
    });

    const brief = JSON.parse((response.text || "{}").trim());

    await recordAudit({
      actor,
      action: "ai.brief_generated",
      entityType: "ai",
      entityId: null,
      summary: `Generated executive CFO brief across ${records.length} ledger records`,
    });

    return {
      ...brief,
      generatedAt: new Date().toISOString(),
      model: GEMINI_MODEL,
    };
  } catch (error) {
    handleGeminiError(error);
  }
}

module.exports = {
  GEMINI_MODEL,
  getGenAiClient,
  handleGeminiError,
  parseFinancialEntry,
  generateExecutiveBrief,
};
