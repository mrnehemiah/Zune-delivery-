# Smart Chat Central Messaging — Delivery contract

ZUNE Delivery owns driver onboarding, assignment, pickup, transit, proof of delivery and payout workflow. Smart Chat is the customer-facing messaging channel for delivery updates.

## Events
- Buyer: driver assigned, pickup confirmed, in transit, delivery attempt, proof submitted and delivery completed.
- Seller: dispatch readiness, driver handover and delivery exceptions relevant to the seller's order.
- Driver: assignment, job changes, eligibility/security notices and support replies relevant to that driver.
- Admin: operational exceptions and escalation alerts through authorized channels.

## Rules
- Resolve recipients from authoritative order/assignment records on the server.
- Keep buyer, seller and driver payloads strictly separated.
- Do not publish precise live driver location as a general chat message; use an authenticated tracking deep link.
- Pickup, proof of delivery, buyer receipt and payout remain separate state transitions.
- Smart Chat failure must not alter or block delivery workflow. Use idempotent events, retries and delivery audit.

## Acceptance
Each party receives only their own delivery updates and safe links; no private GPS, document or payout data leaks.
