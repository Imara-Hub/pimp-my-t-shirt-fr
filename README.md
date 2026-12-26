# pimp-my-t-shirt-fr

Storefront and admin dashboard for **Pimp My T-shirt Shop** (Next.js). The API is the separate repo `pimp-my-t-shirt-be`.

## Requirements

- Node.js 26 and Yarn 4 (Node 26 has no bundled corepack: `npm i -g corepack@latest && corepack enable`)
- The backend running locally (`yarn dev` in `pimp-my-t-shirt-be`, port 4000). Its `CORS_ORIGINS` must include this app's address (`http://localhost:3000` by default).

## Getting started

```sh
yarn install                 # also generates the GraphQL types
cp .env.example .env.local   # set ADMIN_ACCESS_KEY; adjust the API URL if needed
yarn dev                     # http://localhost:3000
```

Open the dashboard once through `http://localhost:3000/admin?key=<ADMIN_ACCESS_KEY>`: the browser is then remembered for 180 days and the key is dropped from the address. Without it `/admin` answers 404 on purpose. The dashboard can be installed as an app (Chrome or Edge: the install icon in the address bar; iPhone: Share, Add to Home Screen). On a fresh backend the first visit shows the one-time owner sign-up.

## Scripts

| Script                      | What it does                                                                                                                                                                                                      |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `yarn dev`                  | Development server                                                                                                                                                                                                |
| `yarn build` / `yarn start` | Production build and server                                                                                                                                                                                       |
| `yarn codegen`              | GraphQL types from `schema.graphql` and the `.graphql` files under `src`                                                                                                                                          |
| `yarn schema:pull`          | Copy the backend's schema into `schema.graphql` (needs `../pimp-my-t-shirt-be` or `BACKEND_DIR`), then codegen                                                                                                    |
| `yarn typecheck`            | TypeScript check                                                                                                                                                                                                  |
| `yarn lint` / `yarn format` | ESLint / Prettier                                                                                                                                                                                                 |
| `yarn test`                 | Unit and component tests (Vitest)                                                                                                                                                                                 |
| `yarn test:e2e`             | Browser tests (Playwright). Starts a throwaway backend (`yarn e2e:server` in the backend folder, fresh in-memory database) on port 4100 and this app on port 3100. First run: `yarn playwright install chromium`. |

## Environment

| Variable                  | Default                         | Meaning                                                                                                                                                               |
| ------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_GRAPHQL_URL` | `http://localhost:4000/graphql` | Backend GraphQL endpoint (public: never a secret)                                                                                                                     |
| `ADMIN_ACCESS_KEY`        | none (required to run)          | Dashboard access key, 32-128 of `A-Z`, `a-z`, `0-9`, `-`, `_`. Used in the link `/admin?key=…`; server-only, never in the browser bundle. Not needed by `yarn build`. |

## Dashboard login

- The access token lives only in memory; the refresh token is the API's httpOnly cookie. Reloading the page restores the login from the cookie.
- Refreshes never overlap (one per browser at a time, through Web Locks), because the API ends the whole login when a refresh token is used twice.
- In production the dashboard and the API must be on the same site (for example `shop.example` and `api.shop.example`), or browsers may block the refresh cookie.

## How we work

See `CLAUDE.md`, `pimp-my-tshirt-shop-frontend-prompt.md` and `PROGRESS.md`.
