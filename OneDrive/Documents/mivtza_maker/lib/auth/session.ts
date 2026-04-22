import { auth } from '@clerk/nextjs/server'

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
 * Reads from Clerk publicMetadata — set this in the Clerk dashboard.
 */
export async function isSuperDev(): Promise<boolean> {
  const { sessionClaims } = await auth()
  return (sessionClaims?.metadata as any)?.role === process.env.SUPERDEV_ROLE
}
