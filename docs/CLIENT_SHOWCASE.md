# Client showcase and pilot handover

Use the public GitHub Pages demo for a five-minute discovery call. It uses fictional data, resets in memory and does not send email, issue statutory invoices or process payments. Do not enter personal or production data.

## Five-minute walkthrough

1. Choose the prospect's industry (hardware, property, school, distribution, professional services or retail). Describe their actual enquiry-to-payment process; do not assume all businesses work the same way.
2. Click **Perform next step**, or start from **Load sample business**. Capture an enquiry and create a quote with multiple catalogue lines. Record issue and acceptance with fictional events. Issued quotes are immutable.
3. Create an invoice record, record a partial sample payment and verify cash and outstanding balances. Settle it. Print the sample quote or invoice record and export CSV.
4. For inventory businesses, dispatch stock to trigger the reorder alert. Review reminders, then receive stock and verify the alert clears. For service businesses, inventory is intentionally disabled.
5. Create a second enquiry and switch between records. Demonstrate dashboard aggregation, pending follow-ups and activity history. Reset after the meeting.

## Discovery and paid pilot

Ask about current enquiry channel, quotation template, approval process, product catalogue, payment reconciliation and owner reporting. Identify one measurable bottleneck (for example time to create quotes, uncontacted leads or overdue balances). Agree a limited paid pilot scope and acceptance criteria before configuration. Use the same codebase and industry preset, not a client fork. Provide training, backup/restore validation and a client-owned export before handover. Quote hosting and support separately; the public demo is free and does not include hosted private data.

## Acceptance checklist

- [ ] All six presets load with their own catalogue and contextual fields.
- [ ] Multiple demo enquiries remain independent and dashboard totals reconcile.
- [ ] Issue locks quote lines; accepted quote creates one and only one invoice.
- [ ] Invalid discounts, quantity, stock negativity and overpayment are rejected.
- [ ] Partial and full payment update balances and reminder state.
- [ ] Low-stock alert triggers at five and clears on replenishment; service presets disable inventory.
- [ ] Print documents and CSV contain the chosen fictional records.
- [ ] Desktop and phone layouts are usable; keyboard controls and visible focus work.
- [ ] A reset restores an empty demo; no external submission or persistence.

Run `node --test pages/model.test.js`, and after `npx playwright install chromium`, run `node pages/browser.test.js`. Private deployment uses the separate authenticated Next.js/database application, not Pages. Before production, complete the security/privacy review, client-approved tax/documentation workflow, database backups and restoration drill, deployment and user acceptance testing.
