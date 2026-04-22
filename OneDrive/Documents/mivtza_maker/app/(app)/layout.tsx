import { auth, currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopBar } from '@/components/layout/TopBar'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { userId, orgId, orgSlug } = await auth()

  if (!userId) redirect('/sign-in')

  // Superdevs can access the app shell without an org (for setup / god mode).
  // We use currentUser() here because publicMetadata is not in session claims
  // unless a custom JWT template is configured in Clerk.
  const user = await currentUser()
  const isSuperDev =
    !!process.env.SUPERDEV_ROLE &&
    (user?.publicMetadata?.role as string | undefined) === process.env.SUPERDEV_ROLE

  // Signed in but not part of any school organization yet
  if (!orgId && !isSuperDev) redirect('/pending')

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--bg)' }}>
      <Sidebar orgNameHeb={null} />
      <div className="flex flex-col flex-1 min-w-0">
        <TopBar orgName={orgSlug ?? orgId ?? null} />
        <main className="flex-1 p-0">
          {children}
        </main>
      </div>
    </div>
  )
}
