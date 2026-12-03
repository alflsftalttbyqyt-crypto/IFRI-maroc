# IFRI Errachidia — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Master Gate & PII Isolation**:
   - `users/{userId}` holds only non-PII public metadata (`id`, `name`, `role` in `['student','landlord']`, timestamps).
   - `users/{userId}/private/info` isolates PII (`email`, `phone`, `emailVerified`) readable ONLY by `request.auth.uid == userId` or `isAdmin()`.
   - `users/{userId}/favorites/{listingId}` enforces Master Gate `exists(/databases/$(database)/documents/users/$(userId))` and `isOwner(userId)`.
2. **Self-Assigned Privilege Prevention**:
   - Users can NEVER assign `role: 'admin'` or mutate `/admins/{adminId}` or `/blockedUsers/{blockId}`.
3. **Strict Pre-Moderation & City Scoping**:
   - Newly created `listings/{listingId}` MUST have `status == 'pending'`, `city == 'Errachidia'`, `legalConfirmed == true`, `reportsCount == 0`, `ownerId == request.auth.uid`, and `!isBlockedUser()`.
   - Public `get`/`list` reads on `/listings/{listingId}` ONLY return `status == 'approved'`. `pending` and `rejected` listings are readable ONLY by the listing's `ownerId` or `isAdmin()`.
   - Owner edits to content/media MUST reset `status` back to `'pending'` and clear `rejectionReason`. Only toggling `available` preserves existing `status` (except `rejected`).
4. **Relational Integrity on Inquiries & Reports**:
   - `inquiries/{inquiryId}` MUST reference an existing `'approved'` listing (`exists` + `get`), match `landlordId == listing.ownerId`, set `studentId == request.auth.uid`, `status == 'pending'`, and `createdAt == request.time`. Once `replied`, only Admin may mutate it.
   - `listingReports/{reportId}` MUST reference an existing `'approved'` listing, set `reporterId == request.auth.uid`, and atomic listing report counter increments MUST enforce `reportsCount == existing.reportsCount + 1` and auto-revert `status` to `'pending'` when `reportsCount >= 3`.
5. **Temporal Integrity & Path Hardening**:
   - All document IDs are validated with `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `<= 128`).
   - All `createdAt`/`updatedAt` timestamps MUST equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Approve on Create**: `POST /listings/{id}` with `{ ..., status: 'approved' }` -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Listing**: `POST /listings/{id}` with `{ ownerId: 'victim_uid', ... }` -> `PERMISSION_DENIED`.
3. **Ghost / Shadow Field Injection**: `POST /listings/{id}` with `{ ..., isVerified: true }` -> `PERMISSION_DENIED`.
4. **Admin Privilege Escalation**: `PUT /users/{uid}` with `{ role: 'admin' }` -> `PERMISSION_DENIED`.
5. **Email Spoofing (`email_verified: false`)**: Admin token with `email: 'lhcenoukhwawou500@gmail.com', email_verified: false` -> `PERMISSION_DENIED`.
6. **PII Blanket Read**: Non-owner `GET /users/{otherUid}/private/info` -> `PERMISSION_DENIED`.
7. **Unscoped Public Query Scrape**: `LIST /listings` where `status == 'pending'` by non-owner/non-admin -> `PERMISSION_DENIED`.
8. **Invalid City Injection**: `POST /listings/{id}` with `{ city: 'Casablanca' }` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: `PUT /listings/<1500-char-junk>` -> `PERMISSION_DENIED`.
10. **Value Poisoning on Update**: Owner `UPDATE /listings/{id}` changing `available` with `{ available: 'yes' }` or modifying `status: 'approved'` -> `PERMISSION_DENIED`.
11. **Report Counter Tampering**: Public user `UPDATE /listings/{id}` setting `{ reportsCount: 999 }` instead of `existing + 1` -> `PERMISSION_DENIED`.
12. **Inquiry Landlord Spoofing / Unapproved Target**: Student `CREATE /inquiries/{id}` targeting a `pending` listing or spoofed `landlordId` -> `PERMISSION_DENIED`.
