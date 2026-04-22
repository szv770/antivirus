import { auth, currentUser } from '@clerk/nextjs/server'

/**
 * Returns the Clerk organizationId for the current request.
 * This is the moised_id used in all tenant-scoped DB queries.
 * Returns null if the user has no active org (e.g. superdev browsing god-mode).
 */
export async function getMoisedId(): Promise<string | null> {
  const { orgId } = await auth()
  return orgId ?? null
}

/**
 * Like getMoisedId but throws if there is no active organization.
 * Use in Server Actions and API routes that must have a tenant context.
 */
export async function requireAuth(): Promise<string> {
  const moisedId = await getMoisedId()
  if (!moisedId) throw new Error('No active organization in session')
  return moisedId
}

/**
 * Returns true if the current user has the superdev role.
 * Reads from Clerk publicMetadata via currentUser() — sessionClaims.metadata
 * is only populated when a custom JWT template is configured in Clerk, so we
 * use the full user object instead.
 */
export async function isSuperDev(): Promise<boolean> {
  if (!process.env.SUPERDEV_ROLE) return false
  const user = await currentUser()
  return (user?.publicMetadata?.role as string | undefined) === process.env.SUPERDEV_ROLE
}
