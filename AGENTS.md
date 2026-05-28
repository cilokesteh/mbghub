# AGENTS.md

Guidance for AI agents and contributors working in this repository.

## Project Overview

MBGHub is a private operations dashboard for Indonesia's Makan Bergizi Gratis (MBG) program. It manages role-based workflows across organizations, SPPG branches, suppliers, schools, staff, students, procurement, production, deliveries, stock opname, payroll, assets, and supervision.

## Tech Stack

- Framework: Next.js 16 App Router
- Language: TypeScript 5.9 with `strict` enabled
- UI: React 19, Radix UI, shadcn-style components
- Styling: Tailwind CSS 4, CSS variables, `next-themes`
- Icons: `lucide-react`
- Forms: React Hook Form, Zod, `@hookform/resolvers`
- Data/auth: Supabase SSR, Supabase JS, Supabase Auth, Postgres with RLS
- Maps/geospatial: Leaflet, React Leaflet, PostGIS-aware supplier matching
- Charts: Recharts
- Package manager: pnpm
- Deployment: Vercel, including a scheduled cron route

## Common Commands

Use pnpm for all package commands.

```bash
pnpm dev
pnpm lint
pnpm build
pnpm start
```

There is currently no test script. For most changes, run `pnpm lint` and `pnpm build` before handing off.

## Project Structure

- `app/` contains App Router routes, layouts, API routes, and server actions.
- `app/(dashboard)/` contains authenticated dashboard modules.
- `app/auth/` contains login, sign-up, forgot password, and auth result pages.
- `app/api/recommendations/` contains supplier recommendation API logic.
- `app/api/cron/` contains scheduled expiration behavior.
- `components/ui/` contains reusable shadcn-style UI primitives.
- `components/dashboard/` contains shared dashboard shell components.
- `hooks/` contains client hooks.
- `lib/supabase/` contains browser, server, and proxy Supabase clients.
- `lib/types/database.ts` contains domain/database types.
- `lib/utils.ts` contains shared utilities such as `cn`.
- `scripts/` contains ordered SQL schema, policy, function, and seed scripts.
- `public/` contains logos, icons, placeholders, and background assets.
- `proxy.ts` refreshes Supabase sessions for protected routes.

## Coding Conventions

- Prefer Server Components by default. Add `"use client"` only for interactive UI, browser APIs, local state, hooks, or client-only libraries.
- Keep route-specific mutations in nearby `actions.ts` files using React Server Actions.
- Use the `@/*` path alias for project imports.
- Reuse existing UI primitives from `components/ui` before creating new component patterns.
- Use `lucide-react` icons for actions and navigation where icons are needed.
- Use `cn` from `@/lib/utils` for conditional class names.
- Keep TypeScript strict. Avoid `any` unless there is a clear boundary and no practical typed alternative.
- Keep code and comments in English unless matching user-facing Indonesian domain terms already present in the app.
- Follow existing route/module patterns: each dashboard module usually has `page.tsx` plus nearby `actions.ts`, with create/edit/detail subroutes as needed.
- Preserve role-aware behavior. Dashboard changes should consider `admin`, `organization`, `branch`, `supplier`, `school`, `central_supervisor`, and `regional_supervisor`.

## UI and Styling Conventions

- Follow the existing shadcn/Radix composition style.
- Tailwind classes are preferred for layout and styling.
- Global styling belongs in `app/globals.css`; avoid adding unrelated global CSS.
- Respect the existing light/dark/system theme support through `next-themes`.
- Use tables, dialogs, dropdowns, forms, cards, badges, toasts, pagination, and charts from `components/ui` when possible.
- Operational dashboard screens should stay dense, scannable, and work-focused.
- Do not introduce new design systems, icon sets, or component libraries without a strong reason.

## Supabase and Data Conventions

- Use `lib/supabase/server.ts` for server-side Supabase access.
- Use `lib/supabase/client.ts` for browser-side Supabase access.
- Keep service-role access server-only.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` or other secrets to the client.
- Preserve Row Level Security assumptions when changing queries, actions, or SQL.
- When changing database shape or policies, add/update ordered SQL scripts in `scripts/`.
- Apply SQL scripts sequentially; existing files are numbered and order-sensitive.
- For recommendation logic, account for both the Supabase RPC path and the application fallback path.

## Environment Variables

Expected local variables include:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
CRON_SECRET=
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000
```

Keep `.env` and `.env.local` out of version control.

## Quality Checklist

Before finishing a change, consider the affected surface:

- Run `pnpm lint`.
- Run `pnpm build` for user-facing, data, auth, routing, or deployment changes.
- Validate role-specific redirects and permissions when touching dashboard access.
- Validate RLS and server-only secret usage when touching Supabase code.
- Validate purchase request, order, delivery, and cron status transitions when touching procurement flows.
- Validate map/recommendation behavior when touching branch, supplier, product, or geospatial logic.

## Git and Change Hygiene

- Keep changes focused on the requested task.
- Do not reformat unrelated files.
- Do not overwrite user edits.
- Do not commit secrets or generated build output.
- Preserve existing SQL migration numbering and route organization.

