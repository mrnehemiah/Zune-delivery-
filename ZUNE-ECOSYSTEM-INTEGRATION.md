# ZUNE Ecosystem Integration — Delivery Surface

Status: integration baseline / Phase 0.

## Delivery ownership
ZUNE Delivery owns driver registration/onboarding, document submission, driver readiness, available/assigned jobs, pickup confirmation, in-transit location updates, proof of delivery, driver notifications, driver wallet views and payout history.

## Admin-controlled capabilities consumed by Delivery
- Driver application review, identity/document verification and activation/suspension.
- Delivery pricing, service coverage and operational rules.
- Assignment policy, job visibility and exception handling.
- Commission split, payout eligibility, dispute holds and payment operations.
- Notification templates, security policy, support and audit/reporting.

## Seller and Buyer contracts
- Seller creates/marks an order ready for dispatch and confirms handover; Seller cannot confirm buyer receipt.
- Driver accepts/receives an authorized job, confirms pickup, reports permitted status/location updates and submits proof of delivery.
- Buyer sees tracking for their own order and explicitly confirms receipt where required.
- Admin resolves disputes, handles exceptional reassignment and authorizes payout release according to policy.

## Integration and safety rules
1. Driver identity and eligibility must be checked server-side; an unapproved driver must not receive jobs.
2. A driver can read/update only assigned jobs and their own documents, profile, notifications and ledger.
3. Buyer tracking is restricted to the buyer who owns the associated order; seller views are restricted to the owning store.
4. GPS updates require authenticated, assigned-job scope, bounded frequency and safe retention. Browser geolocation is not guaranteed after a page/app is closed; background tracking requires a supported native Android implementation and explicit permissions.
5. Pickup, delivery, buyer receipt and payout are separate state transitions. Never infer receipt from GPS proximity.
6. Proof-of-delivery and buyer confirmation must be auditable. Disputes/payout holds must prevent premature settlement.
7. Driver wallet is a read view of the authoritative ledger; no client-side balance credit or payout settlement.
8. Use the shared API Gateway only for implemented allowlisted routes; existing direct Supabase calls remain until route parity is proven.
9. No service-role key or privileged Admin capability may ship in client assets.

## Phased work
- P1: driver approval/eligibility and assignment consistency with Admin.
- P2: seller dispatch/handover and driver job queue.
- P3: buyer tracking and notification event consistency.
- P4: proof of delivery, buyer confirmation, disputes, commission split and payout lifecycle.
- P5: native Android/background tracking and full role-based regression.

## Acceptance tests
- Pending/rejected/suspended drivers cannot accept jobs.
- Driver cannot access another driver's job or private documents.
- Buyer and seller cannot access another party's tracking details.
- Pickup, transit, delivery proof, buyer receipt and payout follow valid transitions.
- Duplicate pickup/receipt/payout requests are idempotent.
- Payout remains held until the configured confirmation/dispute rules are satisfied.
- GPS failure/offline/retry states are clear and do not fabricate a completed delivery.
