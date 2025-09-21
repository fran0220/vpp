# Auth Service (Better Auth + Hono + MySQL)

This service provides a clean authentication and authorization system using Better Auth, Hono, and MySQL (via Drizzle ORM). It includes:

- Email + password authentication (cookie-based sessions)
- Organizations (multi-tenant) with optional teams
- RBAC (role-based access control) endpoints (admin/trader/viewer/member)
- Session bridge endpoint for backend services

## Stack

- Runtime: Node.js (ESM)
- Web framework: Hono
- Auth: Better Auth (+ plugins: `admin`, `organization`, `multiSession`)
- DB: MySQL via `drizzle-orm` + `mysql2` adapter

## Getting Started

1) Create `.env`

Copy `.env.example` to `.env` and set values:

```
MYSQL_URL=mysql://root:password@127.0.0.1:3306/powertrading_auth
AUTH_BASE_URL=http://localhost:8787
FRONTEND_ORIGIN=http://localhost:3000
PORT=8787
HOST=0.0.0.0
```

2) Install deps

```
cd auth-service
npm i
```

3) Generate/Apply schema

Better Auth + Drizzle setup supports schema generation via CLI. Choose one approach:

- Better Auth CLI:
```
npm run schema:generate
```
This generates the required auth schema. Then apply via your tool of choice (or use Drizzle Kit below if a schema file is produced).

- Drizzle Kit (if you define local schema):
```
npm run drizzle:generate
npm run drizzle:migrate
```

Note: For a minimal start, Better Auth may auto-manage core tables depending on version. Prefer running the CLI in non-production.

4) Run

```
npm run dev
```

The service will listen on `http://localhost:8787` by default.

## Endpoints

- `GET /healthz` — health check
- `GET /api/auth/get-session` — returns full session (user + session) or null
- `ALL /api/auth/*` — Better Auth handler (sign-in, sign-out, organization, etc.)
- `GET /api/rbac/role-permissions?role=trader` — RBAC map (full or per-role)
- `POST /api/rbac/has-permission` — Check permissions

Request body example:
```
{
  "role": "trader",
  "permissions": {
    "operation": ["write"],
    "module": ["trading"]
  }
}
```
Response:
```
{ "granted": true }
```

## RBAC Mapping (based on current system)

We ported the existing role-permission logic (previous Python FastAPI endpoint) to a consistent access model:

- Roles: `owner`, `admin`, `member` (a.k.a `trader`), `viewer`
- Resources:
  - `operation`: ["read", "write", "admin", "delete", "export"]
  - `module`: ["dashboard", "trading", "settlement", "data", "admin"]

Mappings:
- `admin`/`owner`:
  - `operation`: [read, write, admin, delete, export]
  - `module`: [dashboard, trading, settlement, data, admin]
- `member`/`trader`:
  - `operation`: [read, write, export]
  - `module`: [dashboard, trading, settlement, data]
- `viewer`:
  - `operation`: [read]
  - `module`: [dashboard, data]

This mirrors existing behavior in `backend/app/api/endpoints/auth.py` where admin/trader/viewer had respective permissions and accessible modules.

## Frontend Integration (high level)

- Replace NextAuth client with `better-auth/client` (or `better-auth/react`)
- Protect routes using a Next middleware that calls `auth.api.getSession` or checks cookie optimistically
- Call `/api/auth/*` for sign-in/out, organization, etc.
- Use `/api/rbac/role-permissions` to drive UI gating; optionally `/api/rbac/has-permission` for checks

## Backend Integration (FastAPI)

- Remove legacy `/api/auth/*` endpoints
- For protected routes, forward request cookies to `GET {AUTH_SERVICE}/api/auth/get-session` to fetch session; reject if null
- Perform resource-level authorization based on returned user and active organization; for RBAC, either call `/api/rbac/has-permission` or re-use the same mapping locally

## Notes & Next Steps

- You can add plugins later: `emailOTP`, `magicLink`, `twoFactor`, `sso` (support org provisioning + role mapping)
- To centralize permissions in DB, move `ACCESS_CONTROL` to a table and add CRUD endpoints
- Use `customSession` plugin to attach active organization role into session payload, or query membership dynamically per request

