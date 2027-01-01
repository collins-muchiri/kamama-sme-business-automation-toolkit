# Changelog

## Client showcase upgrade (v0.3.0 public demo)
- Guided enquiry-to-cash walkthrough and preloaded fictional business.
- Multiple independent enquiries, multi-line quotes, immutable issue/acceptance, invoice print, CSV, activity and per-item stock alerts.
- Six-preset automated model tests and browser acceptance checks.

## 0.3.0 - pilot readiness
- Owner-managed staff, organization settings and audit viewer; deactivation and password change revoke sessions.
- Database-backed per-account login throttling; anonymous error messages.
- Internal invoice PDF and organization-scoped CSV downloads; spreadsheet formula escaping.
- Encrypted SQLite snapshots, verified restore to new files, and automated tests for permissions and backup integrity.
- Remaining production gates: MFA, recovery, public intake, durable notifications, fiscal compliance and client acceptance.

## 0.2.0 - initial MVP
- Shared authenticated workspace, enquiry pipeline, catalogue, quote PDF, invoice and manual payment tracking.
- Inventory movements, internal alerts, dashboard and six fictional industry presets.
- SQLite and PostgreSQL schema/migrations; local SQLite checksum migration runner, tests, CI and guides.
- Known limits documented in SECURITY.md and ROADMAP.md; no live deployment or fiscal certification.
