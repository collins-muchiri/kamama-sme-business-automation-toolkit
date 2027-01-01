# Kamama SME Business Automation Toolkit
**Build specification and implementation prompt | v0.1 planning baseline | 1 January 2027**

## 1. Executive Recommendation

Create one Next.js/TypeScript full-stack application, not six vertical products or a collection of microservices. Repository: `kamama-sme-business-automation-toolkit`. Use Prisma, SQLite for independent local installations, and PostgreSQL for server deployments. Adopt Kenya-first defaults (KES, Africa/Nairobi, English) with configurable currencies, languages, tax rates and client branding. Release the core under MIT.

The immediate goal is a reliable, demonstrable MVP that converts a customer enquiry into a quotation, invoice, payment record and follow-up. Add basic stock alerts and management summaries without recreating a complete ERP. A permitted customer-facing quote PDF is valuable even before a sophisticated customer portal exists.

This business runs alongside, not instead of, the employment campaign targeting a written offer by 15 February 2027. Prioritize a stable job and a small number of recurring support agreements. Reuse configuration and validated templates instead of long custom projects. Demonstrate with synthetic records; acquire a paid pilot before committing to infrastructure costs or major feature development.

## 2. Repo Structure

Use one application repository with feature modules and shared domain services. The initial deployment is one organization per database; model organization boundaries from day one. A later hosted edition can share PostgreSQL only after tenant-isolation verification.

```text
kamama-sme-business-automation-toolkit/
├── app/                    # Next.js App Router
│   ├── (auth)/
│   ├── (workspace)/
│   │   ├── enquiries/
│   │   ├── quotations/
│   │   ├── sales/
│   │   ├── payments/
│   │   ├── reminders/
│   │   ├── inventory/
│   │   ├── dashboard/
│   │   └── settings/
│   └── api/                # authenticated endpoints; intake later
├── src/
│   ├── modules/            # enquiries, quotes, sales, payments,
│   │                        # reminders, inventory, dashboards
│   ├── domain/             # money, state transitions, permissions
│   ├── db/                 # scoped repositories and transactions
│   ├── auth/               # authentication and membership checks
│   ├── automation/         # jobs, outbox, retries, delivery adapters
│   ├── templates/          # PDF layouts, safe renderers, email texts
│   ├── industries/         # validated presets, fields, widgets
│   │   ├── hardware/
│   │   ├── real-estate/
│   │   ├── education/
│   │   ├── distribution/
│   │   ├── services/
│   │   └── retail/
│   └── ui/                 # reusable forms, tables, charts
├── prisma/
│   ├── sqlite/             # schema and independent migrations
│   ├── postgres/           # schema and independent migrations
│   └── seed.ts
├── scripts/                # configure-db, setup, worker, backup
├── tests/                  # unit, integration, E2E, isolation
├── docs/                   # install, deploy, security, user guides
├── .github/workflows/      # CI: both databases, lint, test, build
├── .env.example
├── Dockerfile
├── compose.yaml
├── package.json
├── README.md
├── CONTRIBUTING.md
├── CHANGELOG.md
└── LICENSE
```

Use Next.js server-side domain services for mutations and queries, with shared validation schemas. UI never accesses the database directly. Keep Prisma schemas structurally equivalent and run parity checks; generate the provider-specific client during installation/build. Never treat a SQLite migration as a PostgreSQL migration. Promote between providers using a tested export/import utility, not by replacing the connection string.

## 3. Data Model

All business records carry organizationId, UUID identifier, createdAt and updatedAt; use scoped unique keys and relational integrity. Membership is the authorization boundary, not an organization ID supplied by a browser.

| Entity | Principal fields and purpose |
|---|---|
| Organization, Settings | name, industry preset/version, timezone, currency, locale, tax policy, branding, enabled modules |
| User, Membership | email, authentication reference, organizationId, role, active flag |
| Customer, Contact | display name, contact details, consent/preferences, notes, tags |
| Enquiry | customerId, source, subject, structured details, assignee, stage, nextActionAt |
| CatalogueItem | SKU/service code, description, unit, unit price, tax class, stockTracked |
| Quote, QuoteLine | quote number, customer, enquiry, revision, validity, currency, state, immutable line snapshots |
| SalesInvoice, InvoiceLine | invoice number, accepted quote reference, issue/due dates, line snapshots, state |
| Payment, PaymentAllocation | invoice, amount, method, external reference, receivedAt, reversal reference |
| Location, StockMovement | item, location, signed quantity, reason, source reference, occurredAt |
| StockThreshold | item, location, reorder level, alert state |
| Reminder, OutboxJob | subject type/id, recipient, dueAt, channel, status, idempotency key, attempt count |
| AuditEvent, Document | actor, action, entity, timestamp, safe change summary; attachment metadata, private storage reference |
| CustomFieldDefinition, Preset | field key/type, required flag, permitted values, layout, template versions |

Store money as integer minor units, currency code and configured exponent; perform calculations using safe integer/BigInt arithmetic. Serialize BigInt as strings across API boundaries. Store fractional quantities as scaled integers with a documented fixed precision. Determine line discounts, tax and rounding deterministically; preserve snapshots when issuing documents. Reject currency mismatch and over-allocation. Invoice numbers are unique per organization and sequence; allocate atomically. Changes to issued documents require recorded void/credit/reversal workflows, never silent edits.

## 4. Module Specifications

### 4.1 Customer enquiry automation
- Capture enquiries manually or from a validated intake endpoint in a later release; include source, request, contact, assignee and follow-up date.
- Stages: New, Qualified, Quote Sent, Won, Lost. Validate transitions and retain history. Link an existing customer or create one with duplicate warnings.
- On creation, schedule an internal follow-up; notify the assigned owner through in-app reminders. Public intake needs rate limiting, spam controls and a clear privacy notice before activation.
- Acceptance: a new enquiry appears on the pipeline and creates exactly one reminder.

### 4.2 Quotation generator
- Add stock products or services, quantities, prices, discounts, tax settings, validity and notes. Preview totals and PDF before issuing.
- States: Draft, Sent, Accepted, Rejected, Expired. Sent quotes are frozen; revisions use a new numbered version. Record acceptance manually with evidence.
- Generate branded PDF locally/server-side from versioned templates. Send or download after review; recording “Sent” requires a delivery action or manual confirmation.
- Acceptance: a quote remains financially unchanged after catalogue prices change; its PDF reconciles with stored totals.

### 4.3 Sales and payment tracking
- Convert accepted quote to an invoice using its snapshot, once per quote version in MVP; allow draft review before issue.
- Record verified cash, bank or mobile-money receipts manually. Use unique references where available, partial payments, balances and overdue status. No automatic collection or live payment integration initially.
- Payment reversal creates a compensating record. Invoice payment state is derived from valid allocations; overdue if balance is positive after due date.
- Acceptance: duplicate clicks cannot create two invoices or payments; a KES 10,000 invoice with KES 4,000 received shows KES 6,000 outstanding.

### 4.4 Follow-up reminders
- Triggers: new enquiry, quote validity approaching, unpaid invoice due/overdue, low stock. Default internal reminders only; allow client-approved email/WhatsApp handoff later.
- A scheduled worker scans due events and creates uniquely keyed outbox jobs (organization/event/recipient/scheduled occurrence). Claim with a lease, retry transient failure with bounded backoff, log terminal errors; retries must not silently duplicate delivery. External delivery is not exactly-once unless provider supports idempotency.
- Respect preferences and opt-outs; stop payment reminders when settled, quote reminders when closed. Pause outbound delivery in demo mode.

### 4.5 Inventory alerts
- Enable tracking only for physical goods. Store opening balance, receipts, dispatch, returns and adjustments as signed movements; derive stock per location.
- In MVP, issue stock dispatch manually against invoice lines; require explicit authorization for adjustment, and prohibit negative balances transactionally. Complex reservations and purchasing are later features.
- Create one alert on crossing below or equal to reorder threshold; resolve after replenishment.
- Acceptance: receipt of 20 and dispatch of 17 leaves 3; threshold 5 creates a single active alert.

### 4.6 Management dashboards
- Calculate enquiry counts, quote conversion by cohort, issued invoice value, cash received, overdue balances, low-stock items and outstanding follow-ups.
- Filter by date, status and authorized scope; label invoiced revenue separately from cash. Do not sum across currencies without an explicit conversion policy.
- CSV export and accessible table equivalents. No fabricated analytics; use live queries against authorized records.

### 4.7 Installation guides and demo data
- Ship tested README, technical installation, owner/admin workflow, backup/restore and troubleshooting guides.
- Provide deterministic seed data per industry; explicitly mark demos, disable external delivery and use invented customers. No real client records in Git.

## 5. Industry Reuse Matrix

Presets are versioned JSON/TypeScript configuration validated at install and editable through settings. They select labels, typed custom fields, active modules, templates and dashboard widgets. Structured custom fields are stored in validated JSON with a schema version. Use a controlled renderer, not arbitrary uploaded JavaScript. Client-specific branding and permissions remain data.

| Industry | Extra fields | Quote template | Dashboard widgets | Demo dataset |
|---|---|---|---|---|
| Hardware | SKU, unit, delivery site | Material supply | Stock alerts, open quotes | Cement, paint, pipes |
| Real estate | Property code, area, budget, viewing date | Viewing/service proposal | Leads, viewings, follow-ups | Properties, prospects |
| Schools | Term, programme, service code | Fee or service proposal | Outstanding balances, admissions enquiries | Fictional programmes |
| Distribution | Route, depot, carton size | Wholesale order | Dispatch, stock, overdue invoices | Cases, depots |
| Professional services | Scope, milestone, estimated hours | Service proposal | Pipeline, invoices, tasks | Consultations, retainers |
| Retail | SKU, category, pickup/delivery | Product quotation | Receipts, stock, quotes | Household goods |

Schools' MVP handles administrative service enquiries and billing, not learner records or academic systems. Real estate handles enquiries/services; no escrow or property conveyancing. Customer requirements outside presets must become reusable extensions with tests, not permanent client forks.

## 6. Installation & Setup Guides Outline

Define and test these proposed commands in the repository before claiming they work:

```bash
git clone https://github.com/collins-muchiri/kamama-sme-business-automation-toolkit.git
cd kamama-sme-business-automation-toolkit
npm ci
cp .env.example .env
npm run setup:local
npm run seed:demo -- --industry=hardware
npm run dev
# Separate terminal
npm run worker
```

Windows uses PowerShell Copy-Item for the environment file. Pin a supported Node LTS and package versions in the repo; commit the lockfile. Setup generates the matching Prisma client, creates/migrates the database and creates an administrator through a secure bootstrap; never ship a shared password.

Environment: DATABASE_PROVIDER, DATABASE_URL, AUTH_SECRET, APP_URL, DEFAULT_TIMEZONE, STORAGE_PATH, DEMO_MODE, OUTBOUND_ENABLED, optional SMTP_HOST/PORT/USER/PASSWORD/FROM. Validate required fields; exclude secrets and SQLite databases from Git.

Deployment: local Node process with persistent disk, or container plus PostgreSQL volume/database; build provider-specific image, run migrations once, HTTPS/reverse proxy, secure cookies, private file storage, scheduled worker, smoke tests and documented restore. Free hosting is optional only after verifying persistence, worker execution, privacy and limits. Do not use GitHub Pages as a private database-backed application host. Backups must be encrypted, access-restricted and restore-tested.

Contributing: feature branches, issue templates, PR tests and architecture decisions. Use Semantic Versioning, release notes and migration instructions. CI performs lint, typecheck, unit/integration tests on SQLite and PostgreSQL, production build and end-to-end permission tests. Pilot tags are pre-1.0; stable version follows operational acceptance.

## 7. Demo Data Plan

Each seed creates one organization, fictional contacts, sample products/services, quote, invoice, payment, reminders and stock movements where relevant. Example synthetic records (KES):

| Preset | Enquiry | Quote line | Invoice/payment |
|---|---|---|---|
| Hardware | DEMO-HW-01: roofing | 10 sheets × 1,250 | 12,500 / 5,000 |
| Real estate | DEMO-RE-01: viewing | 1 advisory service × 4,000 | 4,000 / 0 |
| Schools | DEMO-SC-01: course intake | 1 programme × 8,000 | 8,000 / 3,000 |
| Distribution | DEMO-DI-01: supplies | 20 cartons × 900 | 18,000 / 10,000 |
| Services | DEMO-SV-01: reporting | 1 setup × 15,000 | 15,000 / 7,500 |
| Retail | DEMO-RT-01: bulk order | 5 packs × 600 | 3,000 / 3,000 |

Use zero tax in demo fixtures only, explicitly labelled illustrative; test taxable cases separately. Add overdue, expired, rejected, partially paid and low-stock fixtures. Re-running a seed must be idempotent; reset only dedicated demo databases after explicit confirmation.

## 8. Roadmap & Effort Estimates

Estimates are focused developer days for one experienced engineer, not calendar commitments. Prioritize the employment campaign and use bounded evening/weekend sessions rather than promising immediate production delivery.

| Phase | Scope | Effort | Exit |
|---|---|---:|---|
| 0 | Shared data, repo, auth, preset and wireframes | 2–3 days | Bootstrap and tests |
| 1 | Enquiry, quote/PDF, invoice/payment, internal tasks | 5–8 days | First demo v0.1 |
| 2 | Stock movements, alerts, dashboards, six demo presets | 4–6 days | MVP v0.2 |
| 3 | PostgreSQL, dual-provider CI, backup/restore, security | 4–7 days | Pilot release v0.3 |
| 4 | Client pilot, usability, documentation, fixes | 3–5 days | Accepted independent deployment |
| 5 | Optional shared cloud tenancy, onboarding, integrations | 10–20+ days | Verified tenant isolation |

First demo in 7–11 focused days; full MVP in 11–17. Pilot readiness in 18–29, subject to tests. Measure client response time and manual work before promising improvement. Do not wait for SaaS before demonstrating v0.1.

## 9. Monetization & Licensing Options

- MIT core: preserve copyright/license notices; review third-party dependency obligations. Client logos, data and bespoke private documents are excluded from public Git.
- Sell installation, branding/configuration, training, workflow setup, migration and monthly maintenance rather than exclusive access to open-source code.
- Illustrative starter quote: KES 10,000–15,000 for one workflow; broader setup KES 25,000–40,000; support KES 5,000–15,000/month. Validate scope and willingness to pay first; costs and revenue are not guaranteed.
- Define deliverables, acceptance tests, support hours, response targets and exclusions in a written agreement. Hosting costs, if later needed, require explicit customer approval.

## 10. Risks and Mitigations

| Risk | Control |
|---|---|
| Tenant leakage | Server-side membership checks, scoped relations, cross-tenant tests; independent DB first |
| Lost data | Durable storage, daily backups and tested restore |
| Incorrect balances | Atomic transactions, immutable snapshots, rounding tests, audit/reversals |
| Unwanted messages | Internal-first reminders, opt-out, sandbox, outbound approval |
| Compliance errors | Configurable tax, explicit non-fiscal demo documents; do not claim KRA/eTIMS certification; verify obligations before client billing |
| Overbuilding | Fix MVP scope and validate pilot demand |
| Free-tier disruption | Local deployment fallback; no automatic paid upgrades |

## 11. Next Steps Checklist

- [ ] Create repository, MIT licence, ADRs and milestone issues.
- [ ] Build hardware preset and complete enquiry-to-payment demo.
- [ ] Add six synthetic datasets and screenshots; publish a short demo.
- [ ] Run E2E tests, including partial payments, stock thresholds and permission denial.
- [ ] Demonstrate to verified prospects; collect feedback before expanding.
- [ ] Prepare one pilot installation with restore evidence and written acceptance.
- [ ] Continue daily employment applications and budget a bounded support schedule.

---

## Copy-paste build prompt

```text
You are the senior full-stack engineer and delivery lead for Kamama Consulting Solutions. Scaffold a new GitHub repository named kamama-sme-business-automation-toolkit, licensed MIT. Build an original, practical SME workflow application, not a complete ERP. Follow the approved specification and prioritize a demonstrable hardware sales workflow. Do not purchase services, use paid APIs or provision paid infrastructure.

Use Next.js App Router, TypeScript, Prisma, SQLite for independent local deployments and PostgreSQL for future hosted deployments. Construct one full-stack app with src/modules, domain services, scoped repositories, auth, automation, templates, industry presets, reusable UI, separate provider schemas and migration histories, tests, scripts, docs and GitHub Actions. Pin supported runtime/dependencies and commit the lockfile. Keep provider models equivalent; generate the appropriate Prisma client for each build and test parity. Never reuse SQLite migrations for PostgreSQL.

Implement a shared organization, user and membership foundation. Authorize every query and mutation server-side. Start with one organization per database but enforce organizational scope throughout. Use secure administrator bootstrap, password hashing or vetted authentication library, secure cookies and role-based permissions for owner, sales, inventory and read-only staff. Reject cross-organization IDs and unauthorized actions. Use realistic synthetic fixtures only.

Implement enquiries with customer/contact records, stages, assignees and follow-up. Create quotations with catalogue/service lines, discounts, tax settings, validity, revision snapshots and branded PDF. Record acceptance and convert exactly once to an invoice transactionally. Record manually verified partial and full payments, compute outstanding balances and retain reversal/audit history. Use integer minor units and exact scaled quantities; freeze issued document amounts and verify rounding. Do not claim fiscal compliance or integrate live payments in MVP.

Implement stock movements, locations, reorder thresholds and a single active low-stock alert per item/location. Provide a private in-app reminders queue for new leads, quote expiry and overdue invoices; design a durable outbox, idempotency keys, bounded retries and delivery adapters. Disable outbound notifications in demo mode. Add dashboards for enquiries, quotations, billed amounts, cash receipts, balances and stock; keep financial measures distinct.

Define versioned, validated presets for hardware, real estate, schools, distribution, professional services and retail, using configurable labels, typed fields, module flags, PDF themes and widget choices. Seed each with deterministic fictional records. Avoid client forks; no arbitrary executable template uploads.

Start with phase 0 and 1: scaffold, authentication, hardware preset and enquiry-to-quote-to-invoice-to-partial-payment walkthrough. Add stock, dashboard and remaining presets in phase 2. Include a responsive accessible interface, empty/loading/error states, tests and a README with exact verified Windows/Linux commands, environment variable descriptions, demo setup, backup and restore. Deliver dual-database CI, lint, typecheck, unit, integration and end-to-end tests; do not mark unexecuted tests as passed.

Maintain a changelog, issue milestones, ADRs, contribution guide and acceptance checklist. Report actual test results, remaining gaps and next steps. Create commits in a feature branch and open a reviewable pull request if repository permissions allow; do not publish customer data or credentials. Do not claim deployment, security certification or production readiness without verification.
```
