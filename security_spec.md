# Security Specification — Personal Bio & Portfolio

## 1. Data Invariants
1. Public portfolio content (`publicPortfolio/*` and `portfolioItems/*` with `isPublic == true`) is readable by visitors, but ONLY verified Admins (`request.auth.token.email_verified == true` matching the configured owner email or registered in `/admins/{uid}`) may create, update, or delete any portfolio data.
2. Hidden/unpublished `portfolioItems` (`isPublic == false`) are NEVER readable via `get` or `list` by non-admins.
3. Visitor form submissions (`messages/*` and `appointments/*`) are strictly write-only for public visitors: visitors can ONLY `create` documents with exact allowed keys, forced initial status (`unread` / `pending`), valid field lengths/formats, and server timestamp (`request.time`). Visitors can NEVER `get`, `list`, `update`, or `delete` any message or appointment.
4. Admin security configuration (`adminSecurity/*`) and the admin registry (`admins/*`) are strictly isolated: zero read/write access for non-admins.
5. Every document ID path variable is validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `size() <= 128`) on single-document operations (`get`, `create`, `update`, `delete`).
6. No unverified email (`email_verified == false`) is ever granted Admin access.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated `list` on `/messages` -> `PERMISSION_DENIED`
2. Unauthenticated `get` on `/appointments/{id}` -> `PERMISSION_DENIED`
3. Unauthenticated `write` / `update` / `delete` on `/publicPortfolio/profile` -> `PERMISSION_DENIED`
4. Authenticated non-admin `create` on `/admins/{uid}` (privilege escalation) -> `PERMISSION_DENIED`
5. Spoofed admin email with `email_verified: false` attempting `update` on `/publicPortfolio/settings` -> `PERMISSION_DENIED`
6. Visitor `create` on `/messages/{id}` with shadow field `{ isVerified: true }` -> `PERMISSION_DENIED`
7. Visitor `create` on `/messages/{id}` with `status: "replied"` instead of `"unread"` -> `PERMISSION_DENIED`
8. Visitor `create` on `/appointments/{id}` with forged past `createdAt` instead of `request.time` -> `PERMISSION_DENIED`
9. Visitor `create` on `/appointments/{id}` with invalid date string (`"not-a-date"`) -> `PERMISSION_DENIED`
10. Visitor `create` on `/messages/{id}` with 10KB oversized `message` payload -> `PERMISSION_DENIED`
11. Public visitor `get` or `list` on `/portfolioItems/{id}` where `isPublic == false` -> `PERMISSION_DENIED`
12. Non-admin `get` on `/adminSecurity/pinConfig` -> `PERMISSION_DENIED`
