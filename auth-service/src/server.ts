import 'dotenv/config'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serve } from '@hono/node-server'
import { auth } from './auth'

const app = new Hono()

// CORS for browser clients
app.use('*', cors({
  origin: (origin) => {
    const allowed = [process.env.FRONTEND_ORIGIN || 'http://localhost:3000']
    if (!origin) return allowed[0]
    return allowed.includes(origin) ? origin : allowed[0]
  },
  credentials: true,
  allowHeaders: ['Content-Type', 'Cookie', 'Authorization'],
  exposeHeaders: ['Set-Cookie'],
}))

// Health
app.get('/healthz', (c) => c.json({ ok: true }))

// Session bridge for server-to-server or middleware usage
// Returns the full session object (user + session) or null
app.get('/api/auth/get-session', async (c) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  return c.json(session || null)
})

// Mount Better Auth handler (all auth routes)
app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw))

// Basic RBAC mapping derived from current system (admin/trader/viewer)
// You can extend or move this to DB later
const ACCESS_CONTROL = {
  roles: {
    owner: {
      operation: ['read', 'write', 'admin', 'delete', 'export'],
      module: ['dashboard', 'trading', 'settlement', 'data', 'admin'],
    },
    admin: {
      operation: ['read', 'write', 'admin', 'delete', 'export'],
      module: ['dashboard', 'trading', 'settlement', 'data', 'admin'],
    },
    member: {
      operation: ['read', 'write', 'export'],
      module: ['dashboard', 'trading', 'settlement', 'data'],
    },
    trader: {
      operation: ['read', 'write', 'export'],
      module: ['dashboard', 'trading', 'settlement', 'data'],
    },
    viewer: {
      operation: ['read'],
      module: ['dashboard', 'data'],
    },
  },
} as const

type PermissionsRequest = {
  role?: string
  permissions?: Record<string, string[]>
}

function hasAll(arr: string[], required: string[]) {
  return required.every((x) => arr.includes(x))
}

// Expose RBAC role-permissions map (for UI gating)
app.get('/api/rbac/role-permissions', (c) => {
  const role = c.req.query('role')
  if (role && role in ACCESS_CONTROL.roles) {
    // @ts-ignore
    return c.json({ role, ...ACCESS_CONTROL.roles[role as keyof typeof ACCESS_CONTROL.roles] })
  }
  return c.json(ACCESS_CONTROL)
})

// Generic role permission check
// body: { role?: string, permissions: { [resource]: [actions] } }
app.post('/api/rbac/has-permission', async (c) => {
  const body = (await c.req.json().catch(() => null)) as PermissionsRequest | null
  if (!body || !body.permissions) return c.json({ granted: false, reason: 'invalid_request' }, 400)

  let role = body.role
  if (!role) {
    // Try infer from session (future: membership role). For now, require explicit role.
    return c.json({ granted: false, reason: 'missing_role' }, 400)
  }

  // Normalize known aliases
  if (role === 'user') role = 'member'

  const roleDef = (ACCESS_CONTROL.roles as any)[role]
  if (!roleDef) return c.json({ granted: false, reason: 'unknown_role' }, 400)

  const granted = Object.entries(body.permissions).every(([resource, actions]) => {
    const allowed = roleDef[resource]
    if (!allowed) return false
    return hasAll(allowed, actions)
  })

  return c.json({ granted })
})

const port = Number(process.env.PORT || 8787)
const host = process.env.HOST || '0.0.0.0'

console.log(`[auth-service] starting on http://${host}:${port}`)
serve({ fetch: app.fetch, port, hostname: host })

