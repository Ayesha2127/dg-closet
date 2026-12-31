# DATABASE_BACKUP_AND_RECOVERY.md

**Project:** DG Closet  
**Date:** 30 December 2026  
**Provider:** Supabase PostgreSQL  
**Active application schema:** `public.store_documents` JSONB document store

## 1. Current database and storage inventory

The live database contains eight active document keys:

- `admin.json`
- `audit.json`
- `catalog.json`
- `email-logs.json`
- `notifications.json`
- `orders.json`
- `rate-limits.json`
- `store-config.json`

An `inventory.json` document is created only when a real inventory movement occurs. No such document exists in the live database after implementation.

Payment proofs are binary files under `data/payment-proofs/` and are not included in a database dump. Product media may exist in the configured Supabase Storage bucket or local `data/media/`.

Sensitive data requiring protected handling includes order/customer records, private proofs, admin session hashes, activation-key hashes, push VAPID keys and environment credentials.

## 2. Current backup and recovery status

**NOT VERIFIED / NOT ESTABLISHED.**

- No new backup was created because the owner explicitly instructed the implementation to proceed without spending time on backup creation during this phase.
- No successful restore drill has been performed.
- No verified provider-managed backup configuration was available from the project environment.
- `pg_dump`, `pg_restore` and Supabase CLI are not available on PATH.
- Docker is installed, but the Docker daemon is not running and no isolated restore environment was created.
- The project is not a Git repository, so there is no verified source checkpoint or commit rollback point.
- The existing separate C: drive backup was not inspected, overwritten or deleted.

A backup file alone must not be treated as proof of recoverability. Recovery remains unverified until an isolated restore succeeds.

## 3. Required backup scope

Before any future risky database or private proof-storage change, the owner must approve a destination and method for:

1. Source and configuration checkpoint without exposing `.env.local` secrets.
2. Full database backup where available.
3. Per-key JSON exports of all `store_documents` records with checksums and counts.
4. Encrypted private payment-proof backup without opening or printing proof contents.
5. Relevant media metadata and storage-object inventory.
6. Environment-variable recovery notes stored securely, never in plain documentation.

## 4. Proposed backup procedure — documented, not executed

1. Obtain explicit owner approval for the exact private destination and encryption method.
2. Create a source checkpoint or private source archive in the approved location.
3. Use an available Supabase-managed backup or approved PostgreSQL tooling/direct connection for a full database backup.
4. Create read-only per-document exports for targeted recovery of one key without overwriting newer orders.
5. Copy private payment proofs to an encrypted, access-controlled location.
6. Record timestamp, document counts, product/collection/order/admin counts and checksums where suitable.
7. Verify backup readability and archive listing.
8. Store the restore runbook and access instructions separately from the public project documentation.

Never include plaintext credentials, activation keys, session tokens or bank values in a source archive or report.

## 5. Proposed isolated restore verification — not executed

1. Create an isolated local PostgreSQL/Docker database or owner-approved scratch Supabase project.
2. Restore the database backup into that isolated environment only.
3. Never restore into the live DG Closet database.
4. Point a separate local application instance at the restored database.
5. Verify:
   - All eight document keys are readable.
   - Product and collection counts match the recorded backup.
   - The existing order and its relationships are readable without exposing customer data in reports.
   - Admin accounts and permission sets are present.
   - Private proof access works if proof backup is included.
   - Catalogue pages, order lookup and admin login work in the isolated environment.
6. Record restore duration, issues and manual steps.
7. Do not claim recovery is verified until this drill succeeds.

## 6. Migration procedure for future approved changes

1. Approve destination, backup method and recovery plan.
2. Create and verify the approved backup.
3. Inspect actual live schema and data in read-only mode.
4. Prepare additive/reversible migrations where possible.
5. Avoid destructive statements and bulk rewriting of `store_documents.data`.
6. Record before/after product, collection, order and admin counts.
7. Preserve existing stock values unless an explicit approved operation changes them.
8. Verify the pending order, proof access and catalogue relationships after the change.
9. Record exact rollback steps and limitations.

`supabase/migrations/0001_init.sql` is a reference-only relational schema. It was not applied because it is non-idempotent, unused by the active application and incompatible with parts of the live model.

## 7. Rollback procedure — documented, not executed

### Application rollback

Redeploy a previously verified source/build artefact. This requires retaining a known-good source checkpoint or build. No reliable Git rollback point currently exists.

### Document-level recovery

1. Stop application writes.
2. Restore only the affected key from its per-key export where possible.
3. Verify document counts and relationships.
4. Resume writes after validation.

Do not restore the whole production database merely to fix one document because that can discard newer orders.

### Inventory rollback limitation

Stock deducted under the new policy remains deducted if code is rolled back. Cancellation/restoration must be reconciled explicitly. Existing stock must never be reset to guessed values.

### Private proof rollback limitation

Do not delete the original local proof until a migrated copy has been copied, verified and tested. A failed storage migration must retain the original reference and file.

## 8. Recovery verification checklist

- [ ] Owner-approved backup destination recorded.
- [ ] Source checkpoint created.
- [ ] Database backup and per-key exports created.
- [ ] Private proof backup created and protected.
- [ ] Counts/checksums recorded.
- [ ] Isolated restore completed successfully.
- [ ] Catalogue and admin access verified in restored environment.
- [ ] Existing order/proof relationships verified without public exposure.
- [ ] Rollback steps reviewed and dated.

## 9. Recovery limitations

- No verified restore drill exists.
- No RPO/RTO has been approved.
- Provider backup retention and plan capabilities remain unverified.
- Local payment proofs are vulnerable on ephemeral hosting until a verified private-storage migration is completed.
- Source rollback is limited until a private Git repository or equivalent checkpoint is established.
- The owner has explicitly deferred backup work and approved implementation proceeding without it. This recovery limitation remains open and must be resolved before risky database/proof-storage changes or production launch.
