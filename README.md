# Invoice Desk

**[Open the live demo](https://victor-dixon.github.io/invoice-desk/)** · Fictional jobs are loaded automatically.

An independent Dream.OS portfolio demo for HVAC and other field-service back offices. Take a job export, find work that is ready for billing review, and hand office staff a list of records to fix. This is not a WorkHero product or integration.

## Try it in 60 seconds

1. Download **index.html** and open it in a modern browser. The fictional sample loads automatically.
2. Click **Needs review**. The missing purchase order, missing amount, and duplicate job records explain why they were held.
3. Click **Ready**. Two records total **$1,735.00**. Click **Export this view as CSV** to save just those two rows.
4. Try **Open CSV** with the downloadable sample or a file using its headers. Use fictional data for a portfolio walkthrough.

No install, account, uploads, network requests, or external dependencies. Nothing is sent to a billing provider. Your data is kept in the current page session; exported copies remain on your device.

## What the rules do

| Queue | Condition |
| --- | --- |
| Ready | Unique job ID, known customer and states, completed work with a valid date on or before the review date, a valid positive USD amount, required PO present, invoice not yet sent. |
| Needs review | Missing identifiers, duplicate IDs, unknown states, missing required PO, or incomplete/invalid details on completed unbilled work. |
| Excluded | With known identifiers and states: already invoiced or paid, cancelled work, or work still in progress. |

Amounts are taken from the export, not computed as invoices. Duplicate detection is scoped to one imported file, and a CSV is only a snapshot. The demo does not check a live system for invoices created since export. Confirm invoice state in the source system before billing. Actual exports may require an adapter and approval from the organization that owns the data.

## Verify the work

```sh
node build.cjs --check
node --test test.cjs ui-smoke.cjs
```

No npm install. Use Node.js 18 or newer. To change the UI or decision rules, edit **desk.template.html** or **engine.js**, then run `node build.cjs` to regenerate the standalone **index.html**.

## Portfolio walkthrough

- **Problem:** Office staff need to know which completed jobs can move to billing without rechecking every row by hand.
- **Design decision:** Use explicit, repeatable rules instead of asking a model to guess whether a job can be billed. Flag uncertainty; leave the action to a human.
- **Failure to demonstrate:** A duplicate job already marked sent still blocks the unsent copy. A bad CSV clears the prior queue instead of letting someone export old results by mistake.
- **Delivery evidence:** The acceptance cases and test file show what this version does. For a live pilot, agree on the export format and business rules with an office manager, run in parallel with their existing process, and measure discrepancies and review time before expanding.

The UI smoke tests exercise the standalone page script against a test DOM, not a real browser. To run the full browser check locally after installing Playwright and its Chromium browser: `python3 browser-check.py`.

## Definition of pushed to production

- **Release target:** Fictional-data demonstration.
- **Acceptance:** Build, browser invoice/CSV smoke, exact deployed artifact and rollback; real billing separately approved.
- **Existing release route:** Existing site/demo publication path.
- **Unresolved gate at 2026-12-31 audit:** Demo scope; deployment route unverified. This is a gap to verify, not a task assignment or grant.
- **Evidence:** reviewed exact revision, required CI and approvals, immutable artifact or version, destination/audience, installed or published readback, real scoped consumer verification where applicable, and rollback or restore evidence. Record the receipt and next action on the existing [Dream.OS Command Desk](https://github.com/Victor-Dixon/DreamVault/issues/487). Source merge is not deployment; a readiness file or workflow is not runtime proof.
