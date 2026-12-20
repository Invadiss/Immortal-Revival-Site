# Site Officiel de L'Over

Site officiel de la team Minecraft L'Over sur Moonaris : présentation, ressources, progression, recrutement et administration du contenu.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/over-official-site` — React/Vite web application, routes and theme.
- `artifacts/api-server/src/routes/over.ts` — public content, account and admin API.
- `lib/api-spec/openapi.yaml` — source of truth for generated API hooks and schemas.
- `lib/db/src/schema/over.ts` — PostgreSQL tables for profiles, shops and adventures.

## Architecture decisions

- Clerk owns browser authentication; the app stores a local profile bridge keyed by the Clerk user ID.
- The optional invite code `1109` promotes a newly created local profile to admin.
- Ranks and alloy recipes are stable Moonaris reference data; shops and adventures are persisted and admin-editable.
- Rank artwork is served from the web artifact's public assets so the API stays independent from frontend files.

## Product

Public pages cover L'Over, shop, alloy calculator, ranks, adventures and recruitment. Signed-in users can create a profile, and admins can manage account records, shop entries and adventure entries.

## User preferences

- User wants the site copy and navigation in French.
- User provided the L'Over logo and five rank card images; keep them as first-class brand assets.

## Gotchas

- Run API codegen after changes to `lib/api-spec/openapi.yaml`.
- Run `pnpm run typecheck:libs` after changes to shared DB or generated library code.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
