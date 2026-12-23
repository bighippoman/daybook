# Daybook

[Open the interactive demo](https://bighippoman.github.io/daybook/)

Daybook helps a reviewer decide what to do with a supplier invoice, a support request or an article draft. The demo runs in your browser with 22 fictional records. No account, credentials or model download is needed.

Try **Ask Daybook → How much is over budget?** Open invoice **INV-8042** to see how a £600 discrepancy gets referred to the project manager.

[![An invoice next to its purchase order and the checks that identified a £600 excess](docs/preview.png)](https://bighippoman.github.io/daybook/)

| Desk | Example | Human decision |
| --- | --- | --- |
| Invoices | Compare a supplier invoice with a purchase order and completion receipt | Request approval, decline or refer |
| Support | Match a ticket to a product guide | Review the suggested reply or escalate |
| Editorial | Compare claims, numbers and quotations with source notes | Recheck suggested copy or refer to an editor |

All transactions, support tickets and editorial examples are synthetic. No connection to a live supplier, customer or newsroom system is required.

## Invoice walkthrough

1. Open **Ask Daybook** and choose **How much is over budget?** Open INV-8042 from the answer. The £10,080 invoice exceeds PO-4108 by £600 even though the work receipt matches. Open **Review note**. The project manager needs to verify a variation or obtain a corrected invoice. Use **Refer for review** to log the handover.
2. Select **INV-6231**. The £1,440 property management invoice matches. Select **Request approval**, then **Log request**. In this demo you also play the budget holder. Check the evidence, then select **Record approval** and confirm.
3. Open **Review log**. The simulated register now contains £1,440 in approvals. Download the activity CSV or queue JSON. **Add invoice** preloads another copy of INV-6231. Analyse it to demonstrate the repeat approval block.
4. Open the source of another case and choose **Edit a copy**. A new reference, different supplier, unexpected line or changed amount is checked against fixed sample records. New suppliers require verification. Reset the desk at the foot of the page to restore the original queue.

Eight submitted invoices have a total face value of £20,844.90, including exceptions. Five need attention. The other three total £3,174.90 and require a person's decision. One order is allowed one local approval. Totals illustrate fictional submissions and do not represent savings.

## Customer support

Open LC-241. Compare **Draft response** with VID-01, then log a local decision. LC-246 is a duplicate charge that requires a billing reviewer. Try a fictional request for another customer's invoice and check the handover. The small support library covers sign-in, video captions, billing documents and course exports. Four of eight sample tickets have grounded replies. One needs detail and three require escalation.

## MBN editorial workflow

Open Quayfern Ferries. Compare the original source and draft, particularly the number of crossings and the quotation. **Suggested copy → Recheck suggested copy** creates a new record and preserves the original. To start from notes, keep [Source] and leave [Draft] empty. Use the built-in template and a fictional .example link.

The article check compares supplied wording, links, figures, quotations, headline and byline. It may refer an accurate paraphrase for review. It cannot determine whether a press statement is true. Always verify primary sources and review the final copy independently. Two of six initial examples pass comparison, two need fact checks and two are held.

## How it works

- **src/model.js** fits a supervised text classifier in memory from labelled examples. It uses word and two-word TF–IDF features, class centroids and nearest-example cosine similarity. A weak or ambiguous match can return unknown. Similarity is not the probability of correctness.
- **src/ask.js** selects read-only queue lookups through text classification and exact reference matching. Counts and totals come from the matching rows. It is designed for the sample questions and can misunderstand unfamiliar or compound requests. Check the selected lookup and source records. It cannot execute an approval or payment.
- **src/ops.js**, **support.js** and **editorial.js** hold the demo data, guides and rules. Drafts use templates, source extraction or guide retrieval. No generative AI service is involved.
- **src/engine.js** manages the permitted decisions. Browser decisions are simulated in a single tab. Requester and reviewer are roles played by the same user. Session storage is used where available. The log is editable browser data, not an authenticated audit trail. Added copies count as additional submissions. Export before closing the tab.
- The browser accepts structured pasted text, not PDFs, scanned invoices or images. Use fictional data only. Original text remains visible in its tab. Redaction checks are limited. The activity CSV includes decision notes. Queue JSON includes proposed text. Treat exports as private.

## Automation

Each JSON in **n8n/** is an independent, inactive, manual workflow. Use **Import from File** in a test n8n editor, inspect the five steps and run the workflow. No credentials are required. The default input is synthetic. The last node returns queue rows, evidence diagnostics and packetJson. The workflows prepare review queues. The browser's human decisions are separate and do not synchronise.

**microsoft/README.md** explains how to use the Excel Office Script in an instant Power Automate flow. Paste the packetJson string or the contents of a downloaded Queue JSON file into its text input. Use a dedicated synthetic workbook. This is a handoff script and setup guide, not an installed Microsoft flow. It was tested against a simulated workbook only. Treat any conflicts as items for human review.

## Run locally

Download [the standalone page](https://raw.githubusercontent.com/bighippoman/daybook/main/docs/index.html) and save as an HTML file, or clone this repository and open `docs/index.html`. The app works without a server. Reports are held within the active tab. The static site contains only the page, preview image and Pages configuration.

## Rebuild and verify

Use Node.js 24 for the local build and tests. No install step is required.

    node build.cjs
    node --test test/*.test.cjs microsoft/*.test.cjs

The build writes the same standalone file to `Daybook.html` and `docs/index.html`. GitHub Pages publishes the `docs` directory on `main`. Rebuild the page after changing browser code.

To build the three n8n exports, run the next command from this folder. Each rebuild assigns fresh node IDs.

    node workflow/build.cjs

For a separate native integration run, use Node.js 22 with the n8n CLI on PATH or set N8N_CLI to its absolute executable. The harness uses a temporary home and SQLite database. It checks the original fixtures against the exported queues.

    node workflow/check-native.cjs

The supplied native results record the exact tested version and export hashes. They demonstrate agreement between the two implementations on 22 examples. They do not measure generalisation to new customer data. Use a supported current platform for any further evaluation. No external workflow was activated.

## Evidence

The qa folder includes the browser checks and native workflow results. The Playwright CLI checks are in qa/browser.js for a local preview at http://127.0.0.1:8481/Daybook.html. Run them only in an isolated test browser. The script resets Daybook’s own session key. qa/offline.js checks that the same HTML response runs as a standalone document with browser networking disabled.

The two browser checks are Playwright CLI callbacks. From the project root, run the local preview in one terminal, then run the callbacks in another terminal using a dedicated browser session. These commands assume Playwright CLI is installed.

    node build.cjs
    python3 -m http.server 8481 --bind 127.0.0.1

    playwright-cli --session daybook open http://127.0.0.1:8481/Daybook.html
    playwright-cli --session daybook run-code "$(cat qa/browser.js)"
    playwright-cli --session daybook run-code "$(cat qa/offline.js)"
    playwright-cli --session daybook close
