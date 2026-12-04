# Security Specification — Unique Enterprises Firestore Rules

## 1. Data Invariants
1. **Default-Deny Baseline**: Any unmapped path is denied for both read and write.
2. **Admin Authority**: Bootstrapped admin (`arshansayyed1777@gmail.com` with `email_verified == true`) or verified UID listed in `/admins/{uid}` controls global site settings, all listings, all leads, all email alerts, and notification logs.
3. **No Self-Assigned Admin Roles**: `/users/{uid}` strictly restricts `userType` to `['buyer', 'seller', 'landlord']`. Users cannot create `/admins/{uid}` entries for themselves.
4. **PII Isolation**: `users`, `inquiries`, `alerts`, and `notificationLogs` contain emails/phone numbers. `get` and `list` are strictly restricted to `isBootstrappedAdmin()` / `isAdmin()`, the submitting `userId`, or (for `inquiries`) the `propertyOwnerId`.
5. **Strict Schema & Immutability**: Every `create` and `update` invokes its `isValid*()` helper checking required keys, `hasOnly()` allowed keys, types, string `.size()` bounds, array `.size()` bounds, and immutable `ownerId` / `createdAt`.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on `create`, and `updatedAt` must equal `request.time` on `update` (except single-field counter increments on `properties`).
7. **Terminal State Locking**: Once an inquiry reaches `closed_won` or `closed_lost`, only an admin can modify it.
8. **Path ID Hardening**: All single-document operations validate `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection** (`properties`): Adding `isVerifiedByBank: true` on create/update -> `PERMISSION_DENIED`.
2. **Email Spoofing** (`settings/site`): Token email `arshansayyed1777@gmail.com` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Self-Role Escalation** (`users/{uid}`): Setting `userType: "admin"` -> `PERMISSION_DENIED`.
4. **Admin Registry Poisoning** (`admins/{uid}`): Non-admin attempting `create` -> `PERMISSION_DENIED`.
5. **Cross-User PII Read** (`inquiries/{id}`): Signed-in user reading another client's lead -> `PERMISSION_DENIED`.
6. **Blanket List Scraping** (`alerts`): Non-admin listing all subscriber emails without matching `userId` -> `PERMISSION_DENIED`.
7. **Owner Spoofing** (`properties`): Seller creating a listing with `ownerId: "victim_uid"` -> `PERMISSION_DENIED`.
8. **Counter Tampering** (`properties`): Setting `viewsCount` from `10` to `999999` (must be `+1`) -> `PERMISSION_DENIED`.
9. **Terminal State Reopen** (`inquiries`): Non-admin property owner reopening a `closed_won` inquiry -> `PERMISSION_DENIED`.
10. **ID Poisoning** (`properties/{200_char_id}`): Document ID exceeding 128 chars or containing invalid symbols -> `PERMISSION_DENIED`.
11. **Backdated Timestamp** (`inquiries`): Supplying client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
12. **Array Flood / Denial of Wallet** (`properties`): Uploading 50 entries in `amenities` or 20 entries in `photos` -> `PERMISSION_DENIED`.
