import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { SignOutButton } from '@clerk/nextjs'

export default async function PendingPage() {
  const { userId } = await auth()
  // Not signed in at all — send to sign-in
  if (!userId) redirect('/sign-in')

  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: 'var(--bg)' }}
    >
      <div
        className="w-full max-w-sm rounded-xl p-8 flex flex-col gap-5"
        style={{
          background: 'var(--bg-2)',
          border: '0.5px solid var(--border)',
        }}
      >
        {/* Icon */}
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center text-lg"
          style={{ background: 'var(--bg-3)', border: '0.5px solid var(--border)' }}
        >
          🏫
        </div>

        <div className="flex flex-col gap-1">
          <h1
            className="text-[15px] font-semibold tracking-tight"
            style={{ color: 'var(--text)' }}
          >
            No school assigned
          </h1>
          <p
            className="text-[12px] leading-relaxed"
            style={{ color: 'var(--text-2)' }}
          >
            Your account is set up but hasn&apos;t been added to a school
            organization yet. Ask your administrator to invite you.
          </p>
        </div>

        <div
          className="rounded-lg px-3 py-2.5 text-[11px] leading-relaxed"
          style={{
            background: 'var(--bg-3)',
            border: '0.5px solid var(--border)',
            color: 'var(--text-3)',
          }}
        >
          Once you&apos;re added, refresh this page or sign out and back in.
        </div>

        <SignOutButton redirectUrl="/sign-in">
          <button
            className="w-full h-8 rounded-md text-[12px] font-medium transition-colors"
            style={{
              background: 'var(--bg-3)',
              border: '0.5px solid var(--border)',
              color: 'var(--text-2)',
            }}
          >
            Sign out
          </button>
        </SignOutButton>
      </div>
    </div>
  )
}
