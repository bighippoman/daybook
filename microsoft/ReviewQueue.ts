// Excel Office Script for synthetic packets. Run one writer at a time.
// Columns A–J hold an intake snapshot. Only a human fills in columns K–N.
interface QueueItem {
  id: string;
  desk: string;
  subject: string;
  route: string;
  owner: string;
  status: string;
  amountPence: number | null;
  issue: string;
  action: string;
}

interface ReviewPacket {
  version: number;
  items: QueueItem[];
}

function main(workbook: ExcelScript.Workbook, packetJson: string): string {
  const sheetName = "Sample Review Queue";
  const headers = [
    "Review desk (sample v1)", "Record ID", "Subject", "Suggested route",
    "Review owner", "Source status", "Amount (pence)", "Issue", "Suggested action",
    "Imported UTC", "Reviewer", "Decision", "Reviewed UTC", "Review note"
  ];
  if (typeof packetJson !== "string" || packetJson.length > 500000)
    throw new Error("Supply a version 1 JSON packet of at most 500,000 characters.");
  let packet: ReviewPacket;
  try {
    packet = JSON.parse(packetJson) as ReviewPacket;
  } catch {
    throw new Error("The packet must be valid JSON.");
  }
  if (!packet || packet.version !== 1 || !Array.isArray(packet.items) ||
      packet.items.length < 1 || packet.items.length > 200)
    throw new Error("Expected a version 1 packet containing 1 to 200 items.");

  // Validate every row before even creating a sheet. A malformed row rejects the batch.
  const incoming: (string | number)[][] = [];
  let desk = "";
  for (const item of packet.items) {
    if (!item || !validDesk(item.desk) || !validID(item.id))
      throw new Error("Check the desk and record ID on every item.");
    if (desk && item.desk !== desk) throw new Error("Use one desk per packet.");
    desk = item.desk;
    const amount = item.amountPence;
    if (amount !== null && (!Number.isSafeInteger(amount) || amount < 0 || amount > 999999999999999))
      throw new Error("Amounts must be non-negative integer pence of up to 15 digits or null.");
    incoming.push([
      desk, item.id, safeText(item.subject, true), safeText(item.route, true),
      safeText(item.owner, true), safeText(item.status, true), amount === null ? "" : amount,
      safeText(item.issue, false), safeText(item.action, false)
    ]);
  }

  let sheet = workbook.getWorksheet(sheetName);
  const saved = new Map<string, string>();
  let next = 1;
  if (sheet) {
    const used = sheet.getUsedRange();
    if (!used || used.getRowIndex() !== 0 || used.getColumnIndex() !== 0 ||
        used.getColumnCount() !== headers.length || used.getRowCount() > 5001)
      throw new Error("Unexpected sheet layout. Use a separate sample workbook.");
    const rows = used.getValues();
    if (!headers.every((heading, i) => rows[0][i] === heading))
      throw new Error("Header mismatch. The existing sheet was left untouched.");
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      const source = row[0], id = row[1];
      if (typeof source !== "string" || typeof id !== "string" ||
          !validDesk(source) || !validID(id) || !row[9])
        throw new Error("Check the existing queue for blank or unrelated rows.");
      const key = source + "/" + id.toLowerCase();
      if (saved.has(key)) throw new Error("Duplicate key in the existing queue. Review it first.");
      saved.set(key, JSON.stringify(row.slice(0, 9)));
    }
    next = rows.length;
  }

  // A desk and ID identify a single immutable intake record. Preserve the first
  // snapshot and the human review, even when a later export changes its status.
  const toAdd: (string | number)[][] = [];
  const conflictIds: string[] = [];
  const importedAt = new Date().toISOString();
  let alreadyPresent = 0;
  for (const row of incoming) {
    const id = String(row[1]);
    const key = desk + "/" + id.toLowerCase();
    const snapshot = JSON.stringify(row);
    const existing = saved.get(key);
    if (existing === snapshot) {
      alreadyPresent++;
    } else if (existing !== undefined) {
      conflictIds.push(id);
    } else {
      saved.set(key, snapshot);
      toAdd.push(row.concat([importedAt, "", "", "", ""]));
    }
  }
  if (next - 1 + toAdd.length > 5000)
    throw new Error("This demonstration supports up to 5,000 queue entries.");

  if (!sheet) {
    sheet = workbook.addWorksheet(sheetName);
    const heading = sheet.getRangeByIndexes(0, 0, 1, headers.length);
    heading.setValues([headers]);
    heading.getFormat().getFill().setColor("#18374C");
    heading.getFormat().getFont().setColor("#FFFFFF");
    heading.getFormat().getFont().setBold(true);
    sheet.getRangeByIndexes(0, 10, 1, 4).getFormat().getFill().setColor("#006857");
    const widths = [135, 100, 175, 125, 120, 105, 108, 235, 260, 150, 115, 115, 150, 225];
    for (let i = 0; i < widths.length; i++) {
      sheet.getRangeByIndexes(0, i, 1, 1).getFormat().setColumnWidth(widths[i]);
    }
    sheet.getFreezePanes().freezeRows(1);
  }
  if (toAdd.length) {
    const target = sheet.getRangeByIndexes(next, 0, toAdd.length, headers.length);
    target.setNumberFormat("@");
    sheet.getRangeByIndexes(next, 6, toAdd.length, 1).setNumberFormat("0");
    target.setValues(toAdd);
    target.getFormat().setWrapText(true);
    target.getFormat().autofitRows();
  }
  return JSON.stringify({
    desk, received: incoming.length, inserted: toAdd.length, alreadyPresent,
    conflicts: conflictIds.length, conflictIds, sheet: sheetName
  });
}

function validDesk(desk: string): boolean {
  return desk === "ops" || desk === "support" || desk === "editorial";
}

function validID(id: string): boolean {
  return typeof id === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(id);
}

function safeText(value: string, required: boolean): string {
  if (typeof value !== "string" || value.length > 8000 ||
      /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value))
    throw new Error("Expected text fields of at most 8,000 characters without control codes.");
  const text = value.replace(/\r\n?/g, "\n").replace(/\t/g, " ").trim();
  if (required && !text) throw new Error("Subject, route, owner and status are required.");
  // A visible marker survives workbook and text exports. Avoid relying on
  // apostrophe behaviour, which can vary when reading cells back from Excel.
  return /^[\s\u200B-\u200F\u202A-\u202E\u2060-\u206F]*[=+@'\-]/.test(text)
    ? "[literal] " + text : text;
}
