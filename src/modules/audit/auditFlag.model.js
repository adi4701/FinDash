const mongoose = require("mongoose");

const auditFlagSchema = new mongoose.Schema(
  {
    recordId: {
      type: String,
      default: null,
      index: true,
    },
    patternType: {
      type: String,
      enum: [
        "outlier_amount",
        "duplicate_suspect",
        "split_structuring",
        "velocity_spike",
        "unusual_category",
        "policy_discrepancy",
      ],
      required: true,
    },
    severity: {
      type: String,
      enum: ["high", "medium", "low"],
      required: true,
      index: true,
    },
    riskScore: {
      type: Number,
      min: 1,
      max: 100,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    explanation: {
      type: String,
      required: true,
      trim: true,
    },
    recommendedAction: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["open", "acknowledged", "dismissed"],
      default: "open",
      index: true,
    },
    triggerSource: {
      type: String,
      enum: ["auto", "manual"],
      default: "manual",
    },
    model: {
      type: String,
      default: "gemini-4-hydrogen",
    },
    resolvedBy: {
      type: String,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

auditFlagSchema.index({ recordId: 1, patternType: 1 });
auditFlagSchema.index({ status: 1, severity: 1, createdAt: -1 });

module.exports = mongoose.model("AuditFlag", auditFlagSchema);
