# Human review queue for Excel

This optional Office Script appends synthetic cases to **Sample Review Queue**. It preserves the original intake record and leaves the reviewer, decision, review date and note blank. It sends no messages and cannot approve, publish or pay anything.

## Set up a manual Power Automate flow

1. Use a dedicated test workbook in OneDrive for Business or SharePoint. In Excel for the web, open **Automate → New Script**, replace the starter code with `ReviewQueue.ts` and save as **ReviewQueue**. Leave the script to create its own worksheet.
2. In Power Automate, create an **Instant cloud flow** with **Manually trigger a flow**. Add a **Text** input named `packetJson`. Set trigger concurrency to **1** and keep a single writer for this workbook.
3. Add **Excel Online (Business) → Run script**. Choose the workbook and **ReviewQueue**. Map the trigger’s text input to the `packetJson` parameter.
4. Test the flow with the JSON below, or copy the plain `packetJson` value from **Prepare review queue** in one sample n8n workflow. Paste the object as text without enclosing quotes or escape characters.
5. Inspect the action’s **result** string. The first run inserts one row. Repeat it to see `alreadyPresent` increase without another insert. A changed record with the same desk and ID appears in `conflictIds` for manual comparison.
6. Have a person enter the review outcome in columns **K–N**. The imported source status in column **F** is only a snapshot. Restrict workbook access to the reviewers who need it.

```json
{
  "version": 1,
  "items": [{
    "id": "TRAINING-8042",
    "desk": "ops",
    "subject": "Rooftop solar installation",
    "route": "Check discrepancy",
    "owner": "Project manager",
    "status": "open",
    "amountPence": 1008000,
    "issue": "The invoice is £600 above the order value.",
    "action": "Confirm the variation before review."
  }]
}
```

## Limits and local checks

Each packet contains 1–200 records for a single desk (`ops`, `support` or `editorial`). Amounts are integer pence or null. IDs are case-insensitive within a desk. The script rejects malformed packets and unexpected sheet layouts. It marks formula-like text with `[literal]` and preserves the first version on conflicts. Keep columns A–J and the header intact. The sample limit is 5,000 rows.

Run `node --test ReviewQueue.test.cjs` with Node.js 24. The tests run the script against an in-memory Excel mock. They check replay, conflicting updates, desk isolation, invalid input, formula handling and preservation of manual work. No Microsoft tenant, connector, permissions, concurrent writes or Excel rendering were tested. Anyone with workbook edit access can change its contents.

The browser also exports a compatible file under **Review log → Queue JSON**. Use its contents as the input string. Approval status is a snapshot. Recording the workbook decision does not update the browser.

Microsoft reference links are [Run Office Scripts from Power Automate](https://learn.microsoft.com/en-us/office/dev/scripts/develop/power-automate-integration) and [Pass data to and from Office Scripts](https://learn.microsoft.com/office/dev/scripts/develop/power-automate-parameters-returns).
