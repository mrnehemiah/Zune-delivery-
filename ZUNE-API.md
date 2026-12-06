# ZUNE API Contract — v1

This repository is one client surface of the ZUNE ecosystem. API access is provided by the existing shared Supabase project; this document defines the repository's supported scope and safe integration rules. It does **not** create a separate database or expose privileged credentials.

## Shared API base

- Project: `https://rpkogiieegqgxqbzwxwo.supabase.co`
- REST Data API: `/rest/v1`
- Authentication: `/auth/v1`
- Realtime: `/realtime/v1`
- Storage: `/storage/v1`
- Edge Functions: `/functions/v1/{function-slug}`

Use the existing Supabase JavaScript client already configured by this repository. Send the public publishable key as the `apikey` header and the signed-in user's access token as `Authorization: Bearer <access_token>` when calling user-authorized endpoints. Let Supabase RLS enforce row-level access.

## Common response and error rules

- Treat successful Supabase responses as data returned by the requested operation; do not assume a write succeeded until the response has no error.
- Surface safe, localized messages to users; keep technical details in diagnostics.
- Handle `401` as an expired/missing session and `403` as insufficient permission.
- Use bounded pagination, explicit selected columns, and request timeouts where appropriate.
- Do not retry non-idempotent writes automatically unless an idempotency mechanism is present.

## Security rules

- Browser/mobile code may contain only the Supabase publishable key.
- Never place a Supabase secret/service-role key, SMTP credential, payment-provider secret, or private signing key in this repository's client assets.
- Never authorize based on editable `user_metadata`; use verified auth claims, trusted server-side role checks, and RLS.
- Admin-only actions must be performed by a server-side Edge Function that independently verifies the caller's admin role.
- Do not expose generic unrestricted table CRUD as an external public API.
- Keep sensitive tables protected by RLS. A publishable key is not an authorization mechanism.

## Versioning and compatibility

This is the client contract label `v1`, not a claim that a new public gateway route has already been deployed. Existing Supabase REST, Auth, Realtime, Storage and Edge Function routes remain the actual transport. Breaking contract changes require a documented version update and coordinated client rollout.

## Operational status

The shared Supabase project and authenticated ZUNE API Gateway v1 are deployed. Per-repository public API keys, external partner access and a usage dashboard are not part of this release.

## Repository scope — Delivery

Owns driver onboarding state, assigned delivery jobs, pickup/drop-off workflow, proof of delivery, tracking updates and driver notifications.

### Data access
Use the existing Supabase client and current delivery tables/RPCs under RLS. Driver requests must be scoped to the authenticated driver; assignment and reassignment must be controlled by trusted backend logic. Validate delivery state transitions server-side and retain audit evidence for pickup, handover and completion. Do not let a browser mark an order paid or self-assign an unassigned delivery.


## API Gateway v1 implementation status

The authenticated gateway implementation is maintained in the Marketplace repository at `supabase/functions/zune-api-gateway/index.ts` and deployed to the shared Supabase project. Changes to its route set still require merge, security checks and a separately authorized production deployment. Each repository also contains `zune-api-client.js`, a small helper that calls the gateway through its existing authenticated Supabase client.

### Initial gateway routes
All requests use the Supabase Edge Function endpoint `/functions/v1/zune-api-gateway` with a signed-in user's session. The client helper sends a JSON body containing the route.

- `POST { route: "/v1/health" }` — authenticated service health response.
- `POST { route: "/v1/me" }` — returns the authenticated user's ID, email and trusted `app_metadata.role` (never editable `user_metadata`).
- `POST { route: "/v1/services" }` — returns the static repository ownership/capability registry.
- `POST { route: "/v1/checkout/quote", params: { items, address, coupon_code? } }` — read-only checkout quote using the existing buyer-session RPC.
- `POST { route: "/v1/seller/overview" }` — seller overview using the existing seller-identity-scoped RPC.
- `POST { route: "/v1/delivery/driver/queue" }` — active driver assigned-delivery queue.
- `POST { route: "/v1/delivery/seller/queue" }` — seller-owned delivery queue.
- `POST { route: "/v1/delivery/buyer/tracking", params: { delivery_id } }` — buyer-owned delivery tracking.

The gateway enforces a strict route allowlist, an 8 KB request-body cap, parameter validation, sanitized error envelopes, request IDs and no-store responses. It forwards the caller's JWT to existing RPCs, uses only the publishable key, and does not expose generic table CRUD or partner API keys.

### Client integration
Import `requestZuneApi` and the available route helpers from `zune-api-client.js`, passing the repository's existing authenticated Supabase client. The branch adds helpers for checkout quotes, seller overview, delivery queues and buyer tracking; those new routes are not live until the Gateway update is separately deployed. Existing direct Supabase/Auth/Realtime features remain unchanged during this staged rollout.
