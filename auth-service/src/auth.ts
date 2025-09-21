import 'dotenv/config'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { admin, organization, multiSession, username, customSession } from 'better-auth/plugins'
import { db } from './db'

if (!process.env.AUTH_BASE_URL) {
  console.error('[auth-service] Missing AUTH_BASE_URL in environment')
  process.exit(1)
}

const trustedOrigins = [
  process.env.FRONTEND_ORIGIN || 'http://localhost:3000',
]

export const auth = betterAuth({
  baseURL: process.env.AUTH_BASE_URL!,
  trustedOrigins,

  // Use Drizzle adapter with MySQL provider
  database: drizzleAdapter(db, {
    provider: 'mysql',
  }),

  // Enable email/password auth
  emailAndPassword: {
    enabled: true,
  },

  // Initial plugin set: RBAC, Organization (multi-tenant), Multi-session
  plugins: [
    admin({
      defaultRole: 'member',
      adminRoles: ['admin', 'owner'],
    }),
    organization({
      teams: { enabled: true },
    }),
    multiSession(),
    username(),
    // Inject commonly-used fields to session to avoid extra queries
    customSession(async ({ user, session }) => {
      // NOTE: For now, we default role to 'member' when not present.
      // You can enhance this to reflect membership role in active organization.
      const role = (user as any)?.role || 'member'
      const activeOrganizationId = (session as any)?.activeOrganizationId || null
      return {
        user: {
          ...user,
          role,
        },
        activeOrganizationId,
        session,
      }
    }),
  ],
})
