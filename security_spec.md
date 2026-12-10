# Evil Nation Security Specification (Payload-First TDD)

## 1. Data Invariants

1. **Identity Integrity (`scrimmages`)**: Any user creating a scrimmage request must have `request.auth != null`, `request.auth.token.email_verified == true`, and `incoming().createdByUid == request.auth.uid`. Initial `status` for non-admin users must strictly be `'pending'`.
2. **Rules Acceptance Invariant (`scrimmages`)**: `rulesAgreed == true` is mandatory on every scrimmage create and update; no schedule can be persisted without accepting all Fighting Field rules.
3. **Immutable Ownership & Timestamps**: `createdByUid` and `createdAt` are immortal on `scrimmages`; `createdAt == request.time` on create, `updatedAt == request.time` on create/update.
4. **Terminal State Locking**: Once a scrimmage reaches `'completed'` or `'cancelled'`, non-admins cannot mutate it. Non-admin creators can only cancel their own `'pending'` request or update details while `'pending'`.
5. **Admin-Only Roster & Sponsor Mutations**: Only verified Evil Nation admins (the 8 allowlisted admin emails or `/admins/{uid}` holders with `email_verified == true`) can create, update, or delete `teamfightRosters`, `sponsors`, and `admins`.
6. **EVIL NONE Removal Guard (`sponsors`)**: `sponsors` validation explicitly rejects `"EVIL NONE"` (case-insensitive) at the security rule level.
7. **PII Isolation**: No personal email addresses or phone numbers are stored in public collections (`scrimmages`, `teamfightRosters`, `sponsors`). `/admins/{uid}` stores only `{ role, grantedByUid, createdAt }` and is restricted to `isOwner(uid) || isAdmin()`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unverified Email Spoof**: Admin email `kayceecanasa09@gmail.com` with `email_verified: false` attempts to update `teamfightRosters/superteam` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Scrimmage Create**: Signed-in user submits valid scrimmage plus `isApproved: true` -> `PERMISSION_DENIED` (`hasOnly` rejects).
3. **Status Escalation on Create**: Non-admin user submits scrimmage with `status: "confirmed"` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Scrimmage Create**: User A submits `createdByUid: "userB"` -> `PERMISSION_DENIED`.
5. **ID Poisoning**: Write to `/scrimmages/invalid$id!with*badchars` or 200-char ID -> `PERMISSION_DENIED` (`isValidId`).
6. **Timestamp Forgery**: Create scrimmage with backdated `createdAt` (`Timestamp(2020-01-01)`) instead of `request.time` -> `PERMISSION_DENIED`.
7. **Rules Bypass**: Create scrimmage with `rulesAgreed: false` -> `PERMISSION_DENIED`.
8. **Value Poisoning on Array**: Create scrimmage with `lineup: [123, 456]` or 25-element `lineup` -> `PERMISSION_DENIED`.
9. **Non-Admin Roster Tampering**: Authenticated non-admin attempts to modify `/teamfightRosters/superteam` -> `PERMISSION_DENIED`.
10. **EVIL NONE Sponsor Re-injection**: Admin attempts to create `/sponsors/evil-none` with `name: "EVIL NONE"` -> `PERMISSION_DENIED`.
11. **Terminal State Mutation**: Non-admin creator tries to re-open a `'cancelled'` or `'completed'` scrimmage back to `'pending'` -> `PERMISSION_DENIED`.
12. **Self-Admin Escalation**: Authenticated non-admin writes `/admins/{theirUid}` with `{ role: "admin" }` -> `PERMISSION_DENIED`.
