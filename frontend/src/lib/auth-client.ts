import { createAuthClient } from 'better-auth/client'
import { organizationClient } from 'better-auth/client/plugins'

// Better Auth client for frontend. It uses relative /api/auth via Next route
// proxy (see app/api/auth/[...all]/route.ts). Cookies are included by default
// by the browser when same-origin.

export const authClient = createAuthClient({
  plugins: [organizationClient()],
})

