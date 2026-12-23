# pimp-my-t-shirt-fr

Storefront and admin dashboard for **Pimp My T-shirt Shop** (Next.js). The API is the separate repo `pimp-my-t-shirt-be`.

## Requirements

- Node.js 26 and Yarn 4 (Node 26 has no bundled corepack: `npm i -g corepack@latest && corepack enable`)
- The backend running locally (`yarn dev` in `pimp-my-t-shirt-be`, port 4000). Its `CORS_ORIGINS` must include this app's address (`http://localhost:3000` by default).

## Getting started

```sh
yarn install
cp .env.example .env.local   # adjust if the backend is not on localhost:4000
yarn dev                     # http://localhost:3000
```

## Scripts

| Script | What it does |
|---|---|
| `yarn dev` | Development server |
| `yarn build` | Production build |
| `yarn start` | Run the production build |
| `yarn typecheck` | TypeScript check |

## Environment

| Variable | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_GRAPHQL_URL` | `http://localhost:4000/graphql` | Backend GraphQL endpoint (public: never a secret) |

## How we work

See `CLAUDE.md`, `pimp-my-tshirt-shop-frontend-prompt.md` and `PROGRESS.md`.
