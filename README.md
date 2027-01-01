# Kamama SME Business Automation Toolkit

A Kenya-first, reusable, open-source SME workflow toolkit. One codebase for hardware, real estate, schools, distribution, professional services and retail. Configure a new organization instead of maintaining a client fork.

**Release candidate v0.3.0:** local-first pilot toolkit, not a certified accounting system or production SaaS. All outbound delivery is disabled. Do not enter real customer data until a client-specific security, privacy, backup and pilot review is complete.

## Problem solved, approach and evidence

**Problem:** disconnected enquiry, quotation, receivables and stock records make it difficult to trace a customer request from intake to collection. I designed one shared workflow with guarded transitions, immutable issued quote snapshots, payment reconciliation, stock movements and actionable internal reminders. Industry presets adapt the same foundation.

**Demonstrated result (fictional hardware scenario):** KES 13,200 invoice, KES 6,600 sample receipt and KES 6,600 balance; a subsequent sample payment reconciles the balance to zero. Replenishment moves stock from 3 to 13 sheets and clears the stock alert. A second enquiry remains visible. Run `node --test pages/model.test.js` to reproduce, including all six industry presets.

**How I track improvement:** [engineering case study and measurement protocol](docs/CASE_STUDY.md) and [blank pilot evidence log](docs/PILOT_EVIDENCE_LOG.csv). Actual client outcomes are **not yet measured**; no savings, sales increases or real payment collection are claimed.

## What the toolkit does

- Authenticated organization workspace; server-side OWNER, SALES, INVENTORY and VIEWER checks.
- Customer enquiry and pipeline with industry-specific detail, internal follow-up.
- Catalogue, multi-line quotation, immutable issued amount snapshots, branded downloadable PDF and manually recorded acceptance.
- Accepted quotation to internal invoice record, partial/full payment records, balance and owner-only reversal. No actual money transfer.
- Single-location stock ledger and low-stock reminders.
- Overview showing invoiced amounts, cash received and outstanding balance separately.
- Six versioned-in-code industry presets and idempotent fictional demo seeds.
- Owner-managed staff roles and account deactivation, login throttling and password changes.
- Tenant-scoped internal invoice PDFs and CSV reports; encrypted SQLite backup and restore. See the operations guide.

## Start locally (Windows, macOS or Linux)

Requires Node.js 22.13+ (Node 24 LTS recommended), npm and Git. Run from the repository root. Use a **fresh demo database**.

```bash
git clone https://github.com/collins-muchiri/kamama-sme-business-automation-toolkit.git
cd kamama-sme-business-automation-toolkit
npm ci
cp .env.example .env
```

PowerShell: use `Copy-Item .env.example .env` instead of cp. Edit .env: set ADMIN_EMAIL and a unique ADMIN_PASSWORD of at least 14 characters, INDUSTRY (one of hardware, real-estate, education, distribution, services, retail), ORGANIZATION_NAME and DEMO_MODE=true. Do not commit .env. No shared demo passwords are supplied.

```bash
npm run setup:local
npm run seed:demo -- --industry=hardware
npm run dev
```

Open http://localhost:3000 and sign in with your bootstrap account. The seed industry must match the bootstrap industry. Keep ADMIN_EMAIL but remove ADMIN_PASSWORD from .env after bootstrap; setup never changes an existing account. In another terminal run `npm run worker` to expire old quotes and check low stock once a minute. `npm run worker:once` performs a single sweep.

SQLite uses Prisma-generated SQL and a transactional checksum ledger (Node's built-in SQLite module), not Prisma migrate deploy. The ledger refuses to import an existing untracked database. PostgreSQL uses its separate Prisma migration history. To demo another industry, use a new database file and change INDUSTRY and ORGANIZATION_NAME; do not share live databases.

## Demonstration

1. Add a customer enquiry and product, or start with seeded demo data.
2. Create a quote, add lines, download PDF, and explicitly confirm it was sent manually.
3. Record acceptance evidence. Create invoice record and enter a due date.
4. Record a verified partial payment. Compare cash and remaining balance.
5. Receive stock then dispatch enough to cross the configured threshold.
6. Review the internal follow-ups and management metrics.

## Backups

Set a unique BACKUP_PASSPHRASE of at least 20 characters in a private environment. Back up SQLite to a new file, restore to a separate new database and verify before replacing any live data. See [operations](docs/INSTALLATION.md).

## Build and tests

```bash
npm run db:generate
npm run lint
npm run typecheck
npm run test
npm run build
```

Run integration tests **only** against a dedicated disposable test database: they create synthetic organizations and records. Set DATABASE_URL to a distinct file (e.g. file:./test.db) and run npm run db:migrate before npm test. For production builds use npm start only after setup and build. See [Installation guide](docs/INSTALLATION.md), [Security and limitations](docs/SECURITY.md), [Specification](docs/SPECIFICATION.md) and [Roadmap](docs/ROADMAP.md).

## Deployment and support

Local installations avoid cloud service fees. PostgreSQL is an optional deployment target, not a guaranteed free hosted service. Do not use GitHub Pages for the private app. No paid services are required for local demonstration. Paid client installation, training and maintenance may be agreed separately. The toolkit is supplied under MIT; client data and logos are not included in that licence.

## Public GitHub Pages demonstration

The separate static demonstration in `pages/` is designed for prospective clients to explore the same core workflow with synthetic data: enquiry → quotation → accepted quote → invoice record → sample payment → stock alerts. It supports six industry presets, a guided click-through, multiple sample enquiries, itemised quotations, immutable issued prices, partial and full sample payments, stock movements, context-aware follow-ups, management totals, activity history, CSV export, and quotation/invoice print-to-PDF. Start with **Perform next step** or **Load sample business**. All state is temporary (in memory); it does not use the private application's database or send messages. Never enter real customer data. The private application still requires a Node.js runtime and database.

[Open the public demo when Pages is enabled](https://collins-muchiri.github.io/kamama-sme-business-automation-toolkit/).

For a structured five-minute demo and acceptance checklist, see [Client showcase guide](docs/CLIENT_SHOWCASE.md).

For the repository owner: Settings → Pages → Build and deployment → Source → GitHub Actions. Run the **Deploy interactive demo to Pages** workflow from the Actions tab after enabling Pages. Only the four application files and .nojekyll are uploaded. No databases, credentials, environment files, or private application files are deployed.
