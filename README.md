<div align="center">
  <img src="./public/logo.png" alt="MBGHub logo" width="96" />

  <h1>MBGHub</h1>

  <h3>Role-based supply, production, distribution, and school nutrition operations for Indonesia's MBG program.</h3>

  <p>
    <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-black" />
    <img alt="React" src="https://img.shields.io/badge/React-19-149eca" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178c6" />
    <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ecf8e" />
    <img alt="Package Manager" src="https://img.shields.io/badge/package-pnpm-f69220" />
  </p>

  <p>
    <a href="#why-mbghub">Why MBGHub?</a>
    ◆ <a href="#quick-start">Quick Start</a>
    ◆ <a href="#features">Features</a>
    ◆ <a href="#architecture">Architecture</a>
    ◆ <a href="#database">Database</a>
    ◆ <a href="#deployment">Deployment</a>
  </p>
</div>

## Overview

**MBGHub** is a private web management system for the *Makan Bergizi Gratis* (MBG) operating model. It coordinates foundations (*Yayasan*), SPPG branches, suppliers, schools, staff, students, and government supervisors from one authenticated dashboard.

The application is built with **Next.js App Router**, **React Server Actions**, **Supabase Auth/Postgres**, **Row Level Security**, and **PostGIS-aware supplier recommendation logic**. Its core workflow connects purchase requests, supplier matching, orders, branch production, last-mile meal distribution, school confirmations, attendance, payroll, stock opname, and asset management.

## Latest Updates

The current README history records the project through **Version 1.1.0**.

- **1.1.0** - Adds purchase request estimated amount updates, map picker coordinates, clearer permission pages, dashboard subordinate linking/unlinking, and summaries across main pages.
- **1.0.8** - Updates landing page flow and fixes organization order submission from purchase requests.
- **1.0.7** - Improves selected supplier-product visibility and supplier assignment clearing on purchase request details.
- **1.0.5 - 1.0.6** - Adds forgot password, edit/reject purchase requests, system expiration for open requests, organization order submission, and several role-specific access fixes.

See [Version History](#version-history) for the full changelog preserved from the original README.

## Why MBGHub?

MBG operations involve many parties, high daily meal volume, location-sensitive supply chains, and strict accountability requirements. MBGHub turns that into an auditable digital workflow.

- **Role-aware operations** - Admin, foundation, branch, supplier, school, central supervisor, and regional supervisor users see different dashboards and menus.
- **Geo-aware supplier matching** - Supplier recommendations score distance, delivery radius, product coverage, lead time, rating, on-time rate, and spoilage rate.
- **Procurement to delivery flow** - Branches create purchase requests, organizations assign suppliers, orders move through fulfillment states, and deliveries can be reviewed.
- **Production planning** - Recipes, menus, vehicles, deliveries, and confirmations support daily meal preparation and school distribution.
- **Governance visibility** - Supervisors can monitor organizations, branches, schools, suppliers, menus, assets, deliveries, stock opname, analytics, payroll, and students.
- **People and asset operations** - Staff, attendance, payroll, vehicle, inventory, stock opname, asset, student, and student health-check modules are included.

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment variables
# Create .env.local and fill in the values listed in Configuration.

# 3. Run the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The public landing page routes users to `/auth/login`; protected dashboard routes require Supabase authentication and a linked profile.

> **Prerequisites:** Node.js compatible with Next.js 16, pnpm, and a Supabase project with the SQL scripts in `scripts/` applied in order.

## Features

### Authentication and Roles

MBGHub uses Supabase Auth with profile records in `profiles`. The dashboard layout checks the authenticated user, loads the user profile, and redirects unauthenticated users to `/auth/login`.

Supported roles are defined in `lib/types/database.ts`:

| Role | Primary experience |
| --- | --- |
| `admin` | Full management, including users |
| `organization` | Yayasan/foundation operations, branches, procurement, delivery, staff, payroll |
| `branch` | SPPG operations, production, requests, orders, schools, staff, attendance |
| `supplier` | Supplier dashboard, product catalog, orders, staff |
| `school` | Confirmations, staff, attendance, students |
| `central_supervisor` | Monitoring and oversight views |
| `regional_supervisor` | Regional monitoring and oversight views |

Branch users also support sub-roles such as `owner`, `manager`, `driver`, preparation, processing, packing, distribution, washing, cleaning service, and security roles.

### Operations Modules

The dashboard navigation and route structure include:

- **Dashboard** - Role redirects, high-level counts, recent orders, and operational summaries.
- **Yayasan / Organizations** - Foundation records, users, and branch relationships.
- **SPPG / Branches** - Branch records, staff, schools, subordinate linking, and operational ownership.
- **Schools and Students** - School profiles, student records, and student health checks.
- **Suppliers and Products** - Supplier profiles, supplier product catalog, price, capacity, lead time, and availability.
- **Recipes and Production Menus** - Recipe definitions, menu planning, pax totals, and production status.
- **Purchase Requests** - Draft/open/matched/ordered/partially ordered/rejected/cancelled procurement flow.
- **Orders and Deliveries** - Supplier orders, delivery status, ETA, arrival condition, quality checks, and reviews.
- **Stock Opname and Inventory** - Branch inventory, physical counts, variances, and stock history.
- **Vehicles and Assets** - Fleet records, asset lifecycle, maintenance/loss/disposal/retirement transactions.
- **Staff, Attendance, Payroll** - Employee profiles, attendance tracking, work hours, and salary-oriented views.
- **Notifications and Settings** - User notifications, profile settings, and password changes.
- **Analytics** - Operational performance and KPI-oriented reporting screens.

### Supplier Recommendation API

`POST /api/recommendations` accepts a branch, requested products, deadline, and result limit. It first calls the Supabase RPC function `recommend_suppliers`; if the RPC fails, it falls back to an application-side score based on supplier product availability, rating, reliability, on-time delivery, spoilage, and lead time.

Example request body:

```json
{
  "branchId": "branch-uuid",
  "productIds": ["product-uuid-1", "product-uuid-2"],
  "neededBy": "2026-06-01T08:00:00.000Z",
  "limit": 10
}
```

Example response shape:

```json
{
  "recommendations": [
    {
      "supplier_id": "supplier-uuid",
      "supplier_name": "Fresh Farms Indonesia",
      "distance_km": "4.2",
      "avg_price": 12500,
      "estimated_delivery_hours": 6,
      "can_meet_deadline": true,
      "performance": {
        "total_orders": 30,
        "on_time_rate": "92.5",
        "spoilage_rate": "2.1"
      }
    }
  ],
  "branch_id": "branch-uuid",
  "products_requested": 2,
  "hours_until_needed": 48
}
```

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 App Router |
| UI | React 19, Radix UI, shadcn-style components, Lucide icons |
| Styling | Tailwind CSS 4, CSS variables, `next-themes` |
| Forms and validation | React Hook Form, Zod, `@hookform/resolvers` |
| Data and auth | Supabase SSR, Supabase JS, Supabase Auth, Postgres |
| Geospatial | PostGIS geography columns and distance calculations |
| Charts and analytics | Recharts |
| Maps | Leaflet, React Leaflet, custom map picker |
| Deployment | Vercel with scheduled cron route |
| Package manager | pnpm |

## Project Structure

```text
.
|-- app/
|   |-- api/
|   |   |-- cron/                  # Scheduled purchase request expiration
|   |   `-- recommendations/       # Supplier recommendation API
|   |-- auth/                      # Login, sign-up, forgot password, auth result pages
|   |-- (dashboard)/               # Protected dashboard modules
|   |-- layout.tsx                 # Root layout, theme, analytics, toasters
|   `-- page.tsx                   # Public landing page
|-- components/
|   |-- dashboard/                 # Sidebar, header, shared dashboard actions
|   `-- ui/                        # Reusable UI primitives
|-- hooks/                         # Client hooks
|-- lib/
|   |-- supabase/                  # Browser, server, and proxy clients
|   |-- types/database.ts          # Application database/domain types
|   `-- utils.ts                   # Shared utilities
|-- public/                        # Logo, icons, placeholders, background images
|-- scripts/                       # Ordered SQL schema, functions, policies, seed data
|-- proxy.ts                       # Supabase session refresh middleware/proxy
|-- vercel.json                    # Vercel cron schedule
`-- package.json                   # Scripts and dependencies
```

## Architecture

```mermaid
flowchart TD
  Visitor["Public visitor"] --> Landing["Landing page"]
  Landing --> Auth["Supabase Auth pages"]
  Auth --> Proxy["Next proxy session refresh"]
  Proxy --> Dashboard["Protected dashboard layout"]
  Dashboard --> RoleProfile["Profile and linked entity lookup"]
  RoleProfile --> RoleRoutes["Role-specific navigation and redirects"]
  RoleRoutes --> Modules["Dashboard modules"]
  Modules --> ServerActions["React Server Actions"]
  Modules --> ApiRoutes["API routes"]
  ServerActions --> Supabase["Supabase Postgres + RLS"]
  ApiRoutes --> Supabase
  ApiRoutes --> Rpc["Postgres RPC functions"]
  VercelCron["Vercel cron"] --> CronRoute["/api/cron"]
  CronRoute --> ExpireRpc["expire_purchase_orders()"]
  ExpireRpc --> Supabase
```

### Request and Order Flow

```text
Branch/SPPG creates purchase request
  -> Organization reviews request
  -> Organization assigns supplier products
  -> System updates estimated amount
  -> Organization submits full or partial order
  -> Supplier processes order
  -> Delivery and quality information are recorded
  -> Branch or school-side users confirm receipt where applicable
  -> Reviews and supplier metrics feed future recommendations
```

### Supplier Recommendation Scoring

The Postgres function `recommend_suppliers` ranks suppliers with a weighted score:

- 25% proximity within delivery radius
- 20% on-time delivery rate
- 15% supplier rating
- 15% requested product coverage
- 20% deadline and lead-time fit
- 5% low spoilage rate

The API also enriches recommendations with product details and recent supplier performance.

## Database

SQL files in `scripts/` are ordered and should be applied sequentially to a Supabase Postgres database.

| Range | Purpose |
| --- | --- |
| `001` | Extensions, including database features required by later scripts |
| `002` - `005` | Indonesian administrative geography: provinces, cities, districts, subdistricts |
| `006` - `010` | Profiles, organizations, branches, suppliers, schools |
| `011` - `015` | Products, purchase requests, orders, deliveries, reviews, supplier metrics |
| `016` - `022` | Inventory, stock opname, vehicles, recipes, menus, branch deliveries, assets |
| `023` - `025` | Attendance, students, notifications |
| `026` | Seed data for branches, suppliers, products, and supplier products |

Important database behavior:

- RLS policies are enabled across the domain tables.
- `handle_new_user()` creates profile records for new auth users.
- `recommend_suppliers()` performs PostGIS-aware supplier ranking.
- `generate_purchase_order_number()` and `generate_order_number()` create readable order identifiers.
- `expire_purchase_orders()` cancels expired open purchase requests and is called by `/api/cron`.
- Review inserts update supplier metrics such as rating, on-time rate, and spoilage rate.

## Installation

### 1. Clone and Install

```bash
git clone <repository-url>
cd mbghub
pnpm install
```

### 2. Configure Supabase

Create a Supabase project, then run the SQL scripts in numeric order:

```bash
# Apply these in the Supabase SQL editor or with your preferred Supabase workflow.
scripts/001_enable_extensions.sql
scripts/002_create_provinces.sql
...
scripts/026_seed_data.sql
```

The repository does not include a committed `.env.example`, so create `.env.local` manually:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
CRON_SECRET=choose-a-secret-for-cron
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000
```

Environment variable notes:

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are required by browser and server Supabase clients.
- `SUPABASE_SERVICE_ROLE_KEY` is required by user administration actions and the cron route.
- `CRON_SECRET` protects `/api/cron` when configured.
- `NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL` is used for sign-up and password reset redirects.

> **Security note:** Keep `.env`, `.env.local`, and service role keys out of version control. The current `.gitignore` already excludes local environment files.

### 3. Run Locally

```bash
pnpm dev
```

### 4. Build for Production

```bash
pnpm build
pnpm start
```

## Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the local Next.js development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Start the production server after building |
| `pnpm lint` | Run ESLint across the project |

There is currently no `test` script in `package.json`.

## Deployment

The app is configured for Vercel.

`vercel.json` schedules `/api/cron` once per day:

```json
{
  "crons": [
    {
      "path": "/api/cron",
      "schedule": "22 13 * * *"
    }
  ]
}
```

Before deploying:

- Set all Supabase and cron environment variables in Vercel.
- Confirm Supabase redirect URLs include the deployed domain.
- Apply all SQL scripts to the production database.
- Keep `SUPABASE_SERVICE_ROLE_KEY` server-only.

## Design System

The UI uses reusable components under `components/ui`, including buttons, forms, tables, dialogs, dropdowns, charts, pagination, popovers, inputs, sliders, skeletons, toasts, and map picker controls.

Global styles live in:

- `app/globals.css`
- `styles/globals.css`

The application supports light/dark/system themes through `next-themes` and stores the theme under `supplylink-theme`.

## Quality Checklist

Recommended checks before shipping a change:

```bash
pnpm lint
pnpm build
```

For database or role-permission changes, also validate:

- New users receive expected `profiles` rows.
- RLS policies allow each role to read and write only expected records.
- Organization, branch, supplier, and school users redirect to the correct owned entity.
- Purchase request status transitions behave correctly.
- `/api/recommendations` works both through the RPC path and fallback path.
- `/api/cron` rejects unauthorized requests when `CRON_SECRET` is set.

## Contributing

Contributions should preserve the role-based access model and the ordered SQL migration style.

Suggested workflow:

```bash
git checkout -b feature/your-feature-name
pnpm install
pnpm lint
pnpm build
```

Good contribution areas:

- Permission and RLS hardening
- End-to-end tests for role-based workflows
- Supplier scoring improvements
- More complete analytics
- Database migration documentation
- `.env.example` and onboarding automation

## License

This project is licensed under the GNU Lesser General Public License v3.0. See [LICENSE](./LICENSE) for details.

---

<div align="center">
  <strong>MBGHub</strong><br />
  <sub>Built for transparent, accountable, location-aware MBG operations.</sub>
</div>
