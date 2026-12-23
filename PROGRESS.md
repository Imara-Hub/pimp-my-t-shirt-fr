# Progress

Updated after each feature is **confirmed** by the user. See `pimp-my-tshirt-shop-frontend-prompt.md` section 6 for the full feature list.

**Next:** Feature 1, Project setup (Plan step).

## Finished features

| #   | Feature | Confirmed on | Notes |
| --- | ------- | ------------ | ----- |

## Starting point (2026-12-23, before Feature 1)

- Next.js 16.5.3 with the App Router (`src/app`), TypeScript 6.0 strict, Yarn 4.19, Node 26.
- Chakra UI 3 (`@emotion/react`, `next-themes`) and Apollo Client 4 with `@apollo/client-integration-nextjs` (client wrapper `src/lib/apollo/client.tsx`, server client `src/lib/apollo/server.ts`).
- Env: `NEXT_PUBLIC_GRAPHQL_URL` (default `http://localhost:4000/graphql`).

## Build order

- [ ] 1. Project setup
- [ ] 2. Admin login and session
- [ ] 3. Dashboard catalogue and stock
- [ ] 4. Storefront catalogue
- [ ] 5. Cart
- [ ] 6. Checkout and orders
- [ ] 7. Dashboard orders
- [ ] 8. TikTok live
- [ ] 9. Discount codes
- [ ] 10. Custom DTF orders
- [ ] 11. Dashboard settings, delivery, staff and audit
- [ ] 12. Reports
- [ ] 13. Security, performance and deployment

## Follow-ups

- Design: colours, logo and fonts from the user (or a proposal in the Feature 1 plan).
- The backend has no demo data script: Feature 3 creates real products through the dashboard.
