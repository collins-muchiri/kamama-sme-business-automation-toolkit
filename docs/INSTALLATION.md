# Installation and operations

## Configuration
Use Node 24 LTS and npm ci (lockfile committed). DATABASE_PROVIDER=sqlite selects prisma/sqlite/schema.prisma. Relative file: URLs resolve against prisma/sqlite, not the project root. Use a dedicated persistent directory and restrict database access. DATABASE_PROVIDER=postgres requires a PostgreSQL URL and corresponding generated Prisma client. APP_URL must use https:// on externally reachable sites to set secure cookies. DEMO_MODE=true is required for seeding. OUTBOUND_ENABLED is reserved; the app never sends messages. DEFAULT_TIMEZONE is reserved; v0.2 interprets date-only inputs as end of day EAT and uses KES with two decimals. No live tax calculation service.

ADMIN_EMAIL and ADMIN_PASSWORD bootstrap one owner only. ORGANIZATION_NAME and INDUSTRY specify branding and preset. For each new client use a fresh database. Change preset by creating a separate demonstration installation, not by editing live records.

## PostgreSQL
Provision a database under your control; do not purchase a service without approval. Set DATABASE_PROVIDER=postgres, DATABASE_URL=postgresql://... and APP_URL=https://... in private environment. Run npm run setup:local (provider-aware), npm run build, npm start and npm run worker. Use encrypted TLS connections where appropriate, a private network, migrations with a backup first, a reverse proxy and supervised processes. PostgreSQL runtime and migration must pass CI and hosting smoke checks before production.

## Backup and recovery
Stop all application and worker processes before copying a SQLite database; copy the database and any WAL/shm files as a set, encrypt and restrict backup access, then restart. Restore to a separate directory and verify table integrity and discrepancies before replacing a live database. For PostgreSQL use pg_dump and pg_restore (tested in a staging database). Never delete original data as part of restoration. Document retention and ownership. No automatic paid hosting, email, or payment integration.

## Troubleshooting
- Prisma provider mismatch: check DATABASE_URL, run npm run db:generate with the right provider. Never point SQLite migrations at PostgreSQL.
- Login failure: verify bootstrap email/password; no default credentials or password reset service is included. Ask the installer to recover locally under authorized procedure.
- Demo seed refused: check DEMO_MODE and industry at bootstrap; create a fresh demo database rather than resetting a live one.
- Quote/payment error: verify state, acceptance evidence, balance and unique references.
- Deployment error: keep the app local until security and CI checks are complete.

## Client handover
Agree on approved workflow, roles, tax review, privacy notice, backup test, sample reports, training and support terms. Demonstrate using synthetic data before importing actual data. Validate a sample of migrated records against originals.
