# Security Specification — Portal Web Apps & Tools

## 1. Data Invariants
1. Public visitors can read `portal_config/main` and `apps` entries where `isPublic == true`, without exposing any admin private tokens or internal credentials.
2. Only a verified administrator (`reyhan.masamune@gmail.com` with `email_verified == true` or a document in `/admins/{uid}`) may create, update, or delete `/apps/{appId}` or write `/portal_config/main`.
3. Every `PortalApp` document must contain strictly the allowed schema fields, a valid `http://` or `https://` URL, an allowed icon enum, `ownerId == request.auth.uid` on create (immutable on update), and server-generated `createdAt`/`updatedAt` timestamps (`request.time`).
4. Users cannot self-assign admin privileges via `/admins/{uid}` (`allow write: if false`).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. Unauthenticated `create` on `/apps/app-1`
2. Authenticated non-admin `create` on `/apps/app-1`
3. Spoofed admin email with `email_verified == false` attempting `create` on `/apps/app-1`
4. Admin `create` on `/apps/bad..id` (invalid path ID)
5. Admin `create` on `/apps/app-1` with ghost field `{ isVerified: true }`
6. Admin `create` on `/apps/app-1` with `url: "javascript:alert(1)"`
7. Admin `create` on `/apps/app-1` with oversized `name` (> 80 chars) or `description` (> 240 chars)
8. Admin `create` on `/apps/app-1` with client-forged `createdAt` not equal to `request.time`
9. Admin `update` on `/apps/app-1` mutating immutable `ownerId` or `createdAt`
10. Non-admin `update` on `/portal_config/main`
11. Unauthenticated or non-admin `create` on `/admins/attacker-uid`
12. Unscoped `list` query on `/apps` where `isPublic != true` by non-admin
