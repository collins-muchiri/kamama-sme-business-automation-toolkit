# Installation and operations

## Configuration
Use Node 24 LTS and npm ci (lockfile committed). DATABASE_PROVIDER=sqlite selects prisma/sqlite/schema.prisma. Relative file: URLs resolve against prisma/sqlite, not the project root. Use a dedicated persistent directory and restrict database access. DATABASE_PROVIDER=postgres requires a PostgreSQL URL and corresponding generated Prisma client. APP_URL must use https:// on externally reachable sites to set secure cookies. DEMO_MODE=true is required for seeding. OUTBOUND_ENABLED is reserved; the app never sends messages. DEFAULT_TIMEZONE is reserved; the toolkit interprets date-only inputs as end of day EAT and uses KES with two decimals. No live tax calculation service.

ADMIN_EMAIL and ADMIN_PASSWORD bootstrap one owner only. ORGANIZATION_NAME and INDUSTRY specify branding and preset. For each new client use a fresh database. Change preset by creating a separate demonstration installation, not by editing live records.

## PostgreSQL
Provision a database under your control; do not purchase a service without approval. Set DATABASE_PROVIDER=postgres, DATABASE_URL=postgresql://... and APP_URL=https://... in private environment. Run npm run setup:local (provider-aware), npm run build, npm start and npm run worker. Use encrypted TLS connections where appropriate, a private network, migrations with a backup first, a reverse proxy and supervised processes. PostgreSQL runtime and migration must pass CI and hosting smoke checks before production.

## Backup and recovery
SQLite: run from the repository root. Set a unique BACKUP_PASSPHRASE (20+ characters) in a private environment, never Git. Use the actual database file path (relative Prisma URLs resolve under prisma/sqlite). Create the destination folder first. Example:

```bash
npm run backup:create -- prisma/sqlite/local.db backups/2027-01-01.kbackup
npm run backup:restore -- backups/2027-01-01.kbackup backups/restore-check.db
```

Each command refuses to overwrite an existing file. Online SQLite backup captures a consistent snapshot; AES-256-GCM authenticates the encrypted data, with a scrypt-derived key. Restore checks integrity before writing a new database. Validate row counts and business totals in a separate test installation. Store encrypted backups off the device and passphrases separately; schedule backup and recovery drills with the client. Never overwrite a running live database. These commands load the snapshot into memory, so plan native backup tooling for large databases. For PostgreSQL use pg_dump and pg_restore with a staging recovery drill; this CLI does not support PostgreSQL. Document retention and ownership. No automatic paid hosting, email, or payment integration.

## Troubleshooting
- Prisma provider mismatch: check DATABASE_URL, run npm run db:generate with the right provider. Never point SQLite migrations at PostgreSQL.
- Login failure: verify bootstrap email/password; no default credentials or password reset service is included. Ask the installer to recover locally under authorized procedure.
- Demo seed refused: check DEMO_MODE and industry at bootstrap; create a fresh demo database rather than resetting a live one.
- Quote/payment error: verify state, acceptance evidence, balance and unique references.
- Deployment error: keep the app local until security and CI checks are complete.

## Client handover
Agree on approved workflow, roles, tax review, privacy notice, backup test, sample reports, training and support terms. Demonstrate using synthetic data before importing actual data. Validate a sample of migrated records against originals.
