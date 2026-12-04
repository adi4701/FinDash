const asyncHandler = require("../../common/utils/asyncHandler");
const recordsService = require("./records.service");
const { recordAudit } = require("../audit/audit.service");
const { scheduleAutomatedTransactionAudit } = require("../audit/auditScanner.service");

const createRecord = asyncHandler(async (req, res) => {
  const record = await recordsService.createRecord(req.body, req.user._id);
  await recordAudit({
    actor: req.user,
    action: "record.created",
    entityType: "record",
    entityId: record._id,
    summary: `Added ${record.type} in ${record.category} ($${Number(record.amount).toLocaleString("en-US")})${record.notes ? ` — ${record.notes}` : ""}`,
  });
  scheduleAutomatedTransactionAudit(req.user);
  res.status(201).json({ success: true, data: record });
});

const listRecords = asyncHandler(async (req, res) => {
  const records = await recordsService.listRecords(req.query);
  res.status(200).json({ success: true, data: records.items, meta: records.meta });
});

const exportRecords = asyncHandler(async (req, res) => {
  const { csv, count } = await recordsService.exportRecordsCsv(req.query);
  await recordAudit({
    actor: req.user,
    action: "record.exported",
    entityType: "record",
    entityId: null,
    summary: `Exported ${count} ledger records to CSV`,
  });
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="findash-records.csv"');
  res.status(200).send(csv);
});

const getRecord = asyncHandler(async (req, res) => {
  const record = await recordsService.getRecordById(req.params.id);
  res.status(200).json({ success: true, data: record });
});

const updateRecord = asyncHandler(async (req, res) => {
  const record = await recordsService.updateRecord(req.params.id, req.body);
  await recordAudit({
    actor: req.user,
    action: "record.updated",
    entityType: "record",
    entityId: record._id,
    summary: `Updated ${record.type} in ${record.category} ($${Number(record.amount).toLocaleString("en-US")})`,
  });
  scheduleAutomatedTransactionAudit(req.user);
  res.status(200).json({ success: true, data: record });
});

const deleteRecord = asyncHandler(async (req, res) => {
  const result = await recordsService.deleteRecord(req.params.id);
  const deleted = result.record;
  await recordAudit({
    actor: req.user,
    action: "record.deleted",
    entityType: "record",
    entityId: result.id,
    summary: deleted
      ? `Deleted ${deleted.type} in ${deleted.category} ($${Number(deleted.amount).toLocaleString("en-US")})`
      : `Deleted record ${result.id}`,
  });
  scheduleAutomatedTransactionAudit(req.user);
  res.status(200).json({ success: true, data: { id: result.id } });
});

module.exports = {
  createRecord,
  listRecords,
  exportRecords,
  getRecord,
  updateRecord,
  deleteRecord,
};
