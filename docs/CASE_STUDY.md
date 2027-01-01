# Case study: connecting enquiry, quotation, payment and stock

**Research status:** engineering case study with reproducible fictional-data demonstration. No actual client deployment, time saving, revenue uplift or production performance is claimed.

## Problem and research question

A hardware retailer or distributor may receive a materials list by phone, WhatsApp or email, calculate a quotation separately, and record payments and stock in different places. The resulting risks are missing follow-ups, changing issued prices, duplicate invoices, incorrect outstanding balances and stock shortages. These are hypotheses to validate with each prospective business, not findings about a named company.

**Question:** Can a single configurable workflow keep the operational record consistent from enquiry through to collection and replenishment, with evidence an owner can inspect?

## How I approached the problem

1. Map the current process with the owner: trigger, staff role, input, decision, output, handoff and exception. Separate observed facts from hypotheses.
2. Define acceptance criteria and shared business entities (organization, enquiry, catalogue, quote, invoice, payment, stock movement, reminder, audit event). Treat a quotation as a proposal, invoiced amount as a receivable, and payment as recorded cash, not the same metric.
3. Build an industry preset for contextual fields, sample catalogue and document template, not a fork. Six presets exercise the same state transitions.
4. Implement guarded transitions: draft -> issued -> accepted -> one invoice; partial or full recorded payment. Integer minor-unit arithmetic avoids common floating-point money errors. Issued quote values are locked. Negative stock and overpayments are rejected. The private app adds authorization, scoped data, backup and server-side controls.
5. Make exceptions visible: outstanding payments, uncontacted enquiries and low-stock thresholds generate internal reminders; a manager can inspect the records, activity history and CSV.
6. Test invalid operations, repeated actions, independent enquiries and industry variations; run regression checks before release. The browser demo is deliberately temporary and fictional.

## Reproducible verification

Run from the repository root:

```bash
node --test pages/model.test.js
```

The case-study test uses the hardware preset: 10 roofing sheets at KES 1,250 and 2 fastener packs at KES 350. One additional enquiry remains open. The starting sample already records one fictional partial payment and stock dispatch. The intervention here is settling the remaining balance and recording receipt of 10 sheets.

| Measure | Sample before | Sample after | Interpretation |
|---|---:|---:|---|
| Invoice value (KES) | 13,200 | 13,200 | Issued snapshot preserved |
| Recorded sample cash (KES) | 6,600 | 13,200 | Partial then full payment |
| Outstanding balance (KES) | 6,600 | 0 | Invoice minus recorded cash |
| Roofing sheets in stock | 3 | 13 | Receipt updates ledger |
| Open reminders | 3 | 1 | Payment and stock reminders clear; second enquiry remains |

The test checks funds reconciliation, stock and internal reminders, activity messages, and the exported CSV. These are simulated state changes, not evidence that the toolkit caused real cash collection, improved sales or saved employee time. All six industry presets are covered by the model test. Browser and private application tests are separate validation layers.

## How change will be measured during a paid pilot

Use [pilot evidence log](PILOT_EVIDENCE_LOG.csv). Before configuration, agree a baseline observation window, a comparable post-pilot window, staff roles, eligible transactions, and a target with the client. Use pseudonymous reference IDs only; never publish customer data. Record changes, release SHA, source log, owner and exclusions. For example, compare median minutes from complete customer request to issue, not an average of selected fast quotes. Record count, median and range and explain missing events. Match volume/complexity; avoid comparing a quiet week with a seasonal peak without qualification.

| Indicator | Formula / definition | Source / frequency |
|---|---|---|
| Quote turnaround | Median minutes: complete enquiry to issued quote | Timestamp register; weekly |
| Enquiry follow-up coverage | Followed up eligible enquiries / eligible enquiries | Follow-up register; weekly |
| Quote conversion | Accepted matured quotes / issued matured quotes for same cohort | Quote register; monthly |
| Collection ratio | Verified cash against invoices in same cohort / invoiced value | Payment reconciliation; weekly |
| Stock discrepancy | Counted on-hand minus ledger balance, per SKU | Physical count + ledger; weekly |
| Reconciliation defects | Count of duplicate invoices, negative stock or mismatched balances | Audit and exceptions; weekly |

Missing baseline means improvement is **not measured**. Zero denominator means not applicable, not 0%. For lower-is-better positive baselines: relative reduction = (baseline - follow-up) / baseline x 100. For rates, report percentage-point changes as well as numerator and denominator. Quote conversion may reflect pricing, marketing, seasonality or staffing; before/after alone does not establish causation. Obtain permission before publishing any aggregate outcome.

## Scope and limits

The public GitHub Pages app is a sample, not a live CRM, statutory invoice system or payment processor. The private candidate requires client acceptance, security, backups and local tax/document requirements. International localization needs validation. No real-world efficiency claim is justified until the evidence log is completed.

## Methodological references

- [HM Treasury, Magenta Book](https://www.gov.uk/government/publications/the-magenta-book): evaluation questions, implementation, results and attribution. Adapted to a proportionate small business pilot.
- [Source and regression tests](../pages/model.test.js): executable engineering evidence.
- [Client showcase and acceptance checklist](CLIENT_SHOWCASE.md): discovery and handover procedure.
