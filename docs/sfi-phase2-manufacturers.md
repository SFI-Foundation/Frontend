> Private runtime files now live under the backend instance directory. See
> Backend/docs/sfi-instance-storage.md for migration and deployment instructions.

# Authenticated manufacturer records

The manufacturer dashboard reads the existing private database through the
staff-authorized API. No sample records or fallback manufacturers are supplied.
Use [current administrative operation](sfi-phase2b-document-imports.md) for ports,
configuration, document review, history and verification commands.

Records preserve source descriptions, materials/classifications, report numbers,
individual test dates, shared-report associations and source-row references.
Missing or ambiguous source information remains unconfirmed. Report presence does
not imply a passed test, complete required testing or certification.

Expiration status uses the actual current date in America/Los_Angeles. Real-record
reminder previews retain calendar-month clamping, two-week and expiration dates,
and affected-model coverage. Delivery is disabled until SFI confirms its policy.

All private API responses are no-store. Password authentication, the server Admin
role and UID allowlist are required. Session changes clear confidential DOM;
external translation is suppressed on private pages without changing public
language or accessibility preferences. Default/production builds exclude the
private views/controllers and reject private opt-in under production.

Automated fixtures remain isolated under tests/scripts and outside public builds.
Actual source documents, database backups, staged extraction and credentials stay
under the ignored Backend/instance/sfi directory, never tracked by Git.
