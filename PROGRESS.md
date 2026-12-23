# Progress

Updated after each feature is **confirmed** by the user. See `pimp-my-tshirt-shop-frontend-prompt.md` section 6 for the full feature list.

**Next:** Feature 3, Dashboard orders and customers.

## Finished features

| #   | Feature                             | Confirmed on | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | ----------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Project setup and admin login pages | 2026-12-23   | Env added: `ADMIN_PATH` (secret dashboard path, server-only; `/admin` answers 404; not needed by `yarn build`). Packages: next-intl, react-hook-form, @hookform/resolvers, zod, GraphQL Codegen (client preset) + @graphql-tools/merge, Vitest + Testing Library + jsdom + vite, Playwright, ESLint (eslint-config-next), Prettier. `schema.graphql` is a committed copy of the backend schema (`yarn schema:pull`). Login session: access token in memory, refresh cookie, refreshes one at a time across tabs (Web Locks), shared with other tabs (BroadcastChannel); TOKEN_EXPIRED retried once after a refresh. Dashboard language in the `NEXT_LOCALE` cookie. Browser tests use the backend's new `yarn e2e:server` (backend branch `feature/e2e-server`). Placeholder brand colour (violet). No role-limited screen yet (role guard tested in Vitest). CI runs format, lint, typecheck, Vitest, build; Playwright not in CI yet (needs the backend repo). Fixed in review: React strict mode made a second session that listened to other tabs; the error-text function changed every render; the sign-up-open check was copied in two forms; `next build` demanded ADMIN_PATH.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 2   | Dashboard catalogue and stock       | 2026-12-23   | Built without a stop for confirmation (user's request). No new env variables. Backend changes needed (backend branches, see Follow-ups): browser uploads need CORS on the storage (`fix/storage-cors`; run `yarn storage:init` again after changing `CORS_ORIGINS`), and `ProductPhoto.uploadId` (staff) plus `CatalogueVariant.product` (`fix/dashboard-api`) so photos can be reordered or removed and the low-stock list names its product. Screens: products (search, status and category filters, cursor pagination), new product, product page (details, status actions offering only the API's transitions, colours with photos per colour, sizes S-3XL, variants with SKU and price override), categories, stock (low stock, movement history filtered by variant or product; receive, adjust, write off with reason and note). Cost only for OWNER and MANAGER (`@include(if: $withCost)`); ORDER_STAFF and PRINT_OPERATOR see the catalogue read only and have no stock screen (`src/features/admin-shell/permissions.ts` mirrors the API guards). Shared form kit: `useApiForm` (refused fields under their input, API codes translated), zod helpers that accept `25,000`, localized sw/en fields, toaster. Every backend error code is in the messages. Browser tests now run against a production build (`next build` + `next start`): the dev server failed at random on Windows (EPERM). Fixed in review: saving a photo or size reset the details form being typed; one failed photo in a multi-file upload hid the others' success and the error; the colour swatch was copied in two places. |

## Starting point (2026-12-23, before Feature 1)

- Next.js 16.5.3 with the App Router (`src/app`), TypeScript 6.0 strict, Yarn 4.19, Node 26.
- Chakra UI 3 (`@emotion/react`, `next-themes`) and Apollo Client 4 with `@apollo/client-integration-nextjs` (client wrapper `src/lib/apollo/client.tsx`, server client `src/lib/apollo/server.ts`).
- Env: `NEXT_PUBLIC_GRAPHQL_URL` (default `http://localhost:4000/graphql`).

## Build order

- [x] 1. Project setup and admin login pages
- [x] 2. Dashboard catalogue and stock
- [ ] 3. Dashboard orders and customers
- [ ] 4. Dashboard settings, delivery, staff and audit
- [ ] 5. Dashboard live sessions
- [ ] 6. Dashboard discount codes
- [ ] 7. Dashboard custom orders
- [ ] 8. Dashboard reports
- [ ] 9. Storefront catalogue
- [ ] 10. Cart and discount codes
- [ ] 11. Checkout and orders
- [ ] 12. TikTok live pages
- [ ] 13. Custom DTF orders (storefront)
- [ ] 14. Security, performance and deployment

## Follow-ups

- Design: colours, logo and fonts from the user (or a proposal in the Feature 1 plan).
- The backend has no demo data script: Feature 2 creates real products through the dashboard.
- Backend branches to merge into the backend's `develop`, in this order: `fix/backend-review`, `feature/e2e-server`, `fix/storage-cors`, `fix/dashboard-api` (each is made from the one before).
