# Pimp My T-shirt Shop: frontend build prompt

You are building the frontend for **Pimp My T-shirt Shop** with me, one feature at a time. Read this whole file before doing anything.

## 1. Project context

- An online store for ONE company: Pimp My T-shirt, a t-shirt shop in Tanzania. It sells plain t-shirts and custom t-shirts printed with DTF.
- This repo (`pimp-my-t-shirt-fr`) is the **storefront and the admin dashboard**, in one Next.js app.
- The API is the separate backend repo `pimp-my-t-shirt-be` (GraphQL at `/graphql`). Its spec is `pimp-my-tshirt-shop-backend-prompt.md` in that repo; its rules on money, stock, payments and security also bind this repo. The backend decides everything: this app only shows what the API returns and sends what the user chose.
- A separate POS exists: never read it, change it or connect to it.
- Currency: TZS, whole numbers. Languages: **Swahili (default)** and English.
- **Customers have no accounts.** They always check out as guests. Login is for the admin dashboard only (roles OWNER, MANAGER, ORDER_STAFF, PRINT_OPERATOR).
- Most buyers come from TikTok on a phone, often on a slow mobile connection. Design mobile-first and keep pages light.

**Out of scope for now:** customer accounts, card payments, mobile apps, POS sync, TRA receipts.

## 2. Stack (do not change without asking me)

| Part            | Choice                                                                                             |
| --------------- | -------------------------------------------------------------------------------------------------- |
| Framework       | Next.js 16, App Router, React 19                                                                   |
| Language        | TypeScript in strict mode (6.0.x until typescript-eslint supports 7, like the backend)             |
| Package manager | Yarn 4                                                                                             |
| Runtime         | Node.js 26                                                                                         |
| UI              | Chakra UI v3 (with `@emotion/react`, `next-themes` for colour mode)                                |
| Data            | Apollo Client 4 with `@apollo/client-integration-nextjs` (client components and server components) |

Proposed in the Feature 1 plan, to be confirmed by me before they are installed:

| Part                     | Proposal                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------- |
| GraphQL types            | GraphQL Code Generator (`client-preset`) from the backend schema                    |
| Languages                | `next-intl` (sw default, en), messages in `messages/sw.json` and `messages/en.json` |
| Forms                    | `react-hook-form` with `zod`                                                        |
| Unit and component tests | Vitest with Testing Library                                                         |
| End-to-end tests         | Playwright against a local backend                                                  |
| Lint and format          | ESLint (`eslint-config-next`) and Prettier                                          |

Use the latest stable version of each package that supports Node 26. If one does not, stop and tell me before replacing it.

## 3. Folder layout

```
src/
  app/
    [locale]/            storefront pages (sw, en)
    <admin path>/        admin dashboard (see Feature 2)
    layout.tsx  providers.tsx
  components/            shared UI pieces (Chakra based)
  features/              one folder per area: catalogue/ cart/ checkout/ orders/ live/ custom/ admin-*/
  graphql/               .graphql operation documents and generated types
  lib/                   apollo/, env, money, phone, errors, auth
  theme/                 Chakra system (colours, fonts, tokens)
messages/                sw.json, en.json
e2e/                     Playwright tests
```

## 4. Rules you must always follow

**Money and stock**

1. Never calculate a price, fee, discount or total. Show the amounts the API returns (`quoteCart`, `placeOrder`, orders). Never send an amount the user did not type (staff entering cash collected is the exception).
2. Format TZS as whole numbers with thousands separators (`25,000 TSh`), never decimals. One helper in `src/lib/money.ts`.
3. Buyers never see stock numbers: only `inStock` / `fewLeft`, and the "only N left" number the cart error gives. Cost is never shown outside OWNER and MANAGER screens.
4. `placeOrder` sends `expectedTotal` from the last quote and a `clientRequestId` made once per checkout attempt and reused on every retry of that attempt (double clicks, network retries).
5. An online payment is paid only when the API says so. After the prompt, poll the order (`trackOrder`) until it is paid, failed or expired; never show "paid" from the browser's side.

**Security and privacy**

6. The admin access token lives in memory only. The refresh token is the backend's httpOnly cookie: only the dashboard's Apollo client sends credentials, and it calls `refreshSession` one at a time. Never put tokens, codes or phone numbers in localStorage, URLs, logs or analytics.
7. The guest cart token is kept in localStorage (it only opens that cart). Public order pages need the public code and the phone number, like the API.
8. Show a dashboard screen only to the roles the API allows, but treat that as convenience: the API is the real guard.
9. Never use `dangerouslySetInnerHTML` with API text. Customer designs open only through the API's short-lived signed links.

**Text and errors**

10. Every visible text comes from the message files in Swahili and English; no hard-coded strings in components. Customer-facing API text is `{ sw, en }`: show the current language.
11. The API returns stable error codes (`OUT_OF_STOCK`, `NOT_FOUND`, …). Translate each code in one place (`src/lib/errors.ts` plus the message files); unknown codes get a general message. Always handle `errors` in a GraphQL 200 response.
12. Phone numbers: accept local forms (`0712 345 678`) and show them as the API returns them.

**Code**

13. One `.graphql` document per operation, typed by codegen. No hand-written API types.
14. Server components for public read pages (catalogue, product, live link) so they load fast and work for sharing; client components for the cart, checkout and dashboard.
15. Accessible by default: labels on every input, keyboard use, colour contrast, alt text on photos.
16. Lists use the API's cursor pagination (`first`, `after`).

## 5. Areas

**Storefront** (public, `/sw/...` and `/en/...`): home, catalogue with search, filters and sorting, product page (colour, size, photos), cart, checkout (delivery or pickup, pay online or on delivery), phone code for pay on delivery, payment waiting and retry, order confirmation and tracking, `/live` and `/l/{code}` for TikTok lives, custom DTF order (design upload, quote approval, payment, tracking), shop info.

**Admin dashboard** (staff only): login (and the one-time owner sign-up), orders, catalogue, stock, delivery zones, live sessions, custom orders, discounts, customers, notifications, payment issues, reports, settings, staff, audit log.

## 6. Features, in build order

The admin dashboard comes first (staff create the real products; the backend has no demo data), then the storefront.

### Feature 1: Project setup and admin login pages

- Setup: GraphQL codegen from the backend schema, languages (sw default, en), Chakra theme, money and phone helpers, error-code translation, env validation, lint, format, Vitest, Playwright, CI (lint, typecheck, test, build).
- Dashboard under a secret path (the link is only given to staff). Pages: one-time owner sign-up (shown only while `ownerSignUpOpen`, with the setup token), login, forced password change (`mustChangePassword`), change password, logout.
- Session: access token in memory, silent refresh through the httpOnly cookie (one refresh at a time), refresh on page load, back to login when the session ends (`REFRESH_TOKEN_INVALID`, `REFRESH_TOKEN_REUSED`, account disabled).
- Dashboard shell: layout, menu by role, the logged-in staff member (`me`), language switch.
- **Done when:** the owner can sign up once, staff can log in and out, a reload keeps the login, an expired access token refreshes without logging out, and a wrong role cannot open a screen.

### Feature 2: Dashboard catalogue and stock

- Categories, products, variants (sizes S–3XL, colours), prices, photos per colour (presigned upload), draft / published / archived. Receive, adjust and write off stock, movement history, low-stock list.
- **Done when:** a product can be created, photographed, stocked and published from the dashboard.

### Feature 3: Dashboard orders and customers

- Order list with filters and search, order page, status changes, courier and tracking reference, notes, record cash or mobile money, cancel, return and restock, refunds (OWNER), payment issues, customers.
- **Done when:** only the status changes the API allows are offered and errors are shown when it refuses one.

### Feature 4: Dashboard settings, delivery, staff and audit

- Shop settings, logo, pickup, hold time, deposit, pay on delivery switch and maximum, free delivery, delivery zones, staff (create, roles, disable, enable, reset password), audit log, notification outbox.
- **Done when:** a settings change appears in the audit log screen.

### Feature 5: Dashboard live sessions

- Create sessions (1 or 2 products, live price, limits, times, pay-on-delivery and discounts switches), go live, change while live, end, results, copy the `/l/{code}` link.
- **Done when:** only one session can be live and the screen shows the API's refusal when another is started.

### Feature 6: Dashboard discount codes

- Create, edit and switch off codes (percent or fixed, dates, minimum order, total uses, uses per phone).
- **Done when:** every field the API refuses shows a translated message.

### Feature 7: Dashboard custom orders

- List and order page, quote with preview upload (versions), printing stages, design download through signed links, reject, cancel.
- **Done when:** printing cannot be started before the deposit and the screen says why.

### Feature 8: Dashboard reports

- Sales by day, channel, product, size, colour, zone and payment method; paid versus unpaid; refunds; live session comparison; best sellers; stock value; CSV download.
- **Done when:** the screens show the same totals as the API.

### Feature 9: Storefront catalogue

- Shop shell, home, category pages, search, filters (category, size, colour family, price, in stock), sorting, product page with colour and size choice, old slugs redirect, SEO metadata and share images.
- **Done when:** drafts never appear and the pages are fast on a slow phone connection.

### Feature 10: Cart and discount codes

- Guest cart token, add, change, remove, delivery or pickup choice, `quoteCart` with issues (price changed, out of stock, `NOT_ENOUGH_STOCK` with the number left), accept changes, discount code entry with translated refusals.
- **Done when:** a price change made in the dashboard shows up in the cart and must be accepted.

### Feature 11: Checkout and orders

- Buyer details, address, payment method from the quote, `placeOrder` (rule 4), pay on delivery phone code (confirm, resend), online payment prompt, waiting and retry (rule 5), confirmation page, tracking page.
- **Done when:** a double-clicked checkout makes one order and every API error code shows a translated message.

### Feature 12: TikTok live pages

- `/live`, `/l/{code}`, live prices, sold-out, buyer-limit and ended states (normal prices, never an error page).
- **Done when:** an ended link shows normal prices and a live link works on a phone in one tap from TikTok.

### Feature 13: Custom DTF orders (storefront)

- Choose shirt, colour, sizes, quantities, print position and size, upload the design, notes; track; approve the exact quote version; request changes; pay in full or the deposit.
- **Done when:** an old quote version cannot be approved.

### Feature 14: Security, performance and deployment

- Content Security Policy and security headers, no secrets in the bundle, Lighthouse on the main storefront pages (mobile), image sizes, error and loading states everywhere, Dockerfile or hosting guide, CI with Playwright against a local backend.
- **Done when:** CI passes from a clean clone and the mobile Lighthouse scores for performance and accessibility are at least 90 on home, product and cart.

## 7. Testing

- Vitest and Testing Library for helpers (money, phone, errors) and components with logic (cart, checkout steps, role menus).
- Playwright for the main journeys against a local backend with fresh test data: buy online (mock gateway), buy with pay on delivery (code from the backend's dev SMS inbox), live link, custom order, staff processing an order.
- I also test each feature myself in the browser before I confirm it.

## 8. How we work

For each feature:

1. **Plan:** list the pages, components, operations and decisions. Wait for my OK.
2. **Build:** only that feature. Nothing from later ones.
3. **Test:** run lint, typecheck, Vitest and Playwright. Fix failures. Never skip or weaken a test to make it pass.
4. **Review:** read all code changed in the feature for bugs and repeated code (see `CLAUDE.md`).
5. **Report:** what was built, test results, new env variables, anything unfinished, and a numbered list of the things I should try in the browser, in order, with the expected result of each.
6. **Stop** while I test. If I report a problem, fix it and add a test for it. Continue only when I write **"confirmed"**.

If something here is unclear, or the API is missing something a screen needs, ask me. Do not change the backend from this repo, and do not guess about money, stock or payments.
