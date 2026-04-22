import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

// Routes that require auth — the (app) group and broadcast
const isProtected = createRouteMatcher([
  '/dashboard(.*)',
  '/missions(.*)',
  '/students(.*)',
  '/calendar(.*)',
  '/god-mode(.*)',
  '/broadcast(.*)',
])

// God Mode requires superdev role
const isGodMode = createRouteMatcher(['/god-mode(.*)'])

export default clerkMiddleware(async (auth, req) => {
  if (!isProtected(req)) return NextResponse.next()

  const { userId, orgId, sessionClaims } = await auth()

  // Not signed in at all
  if (!userId) {
    const signIn = new URL('/sign-in', req.url)
    return NextResponse.redirect(signIn)
  }

  // God Mode: require superdev role
  if (isGodMode(req)) {
    const role = (sessionClaims?.metadata as any)?.role
    if (role !== process.env.SUPERDEV_ROLE) {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
