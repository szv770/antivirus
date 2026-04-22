import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { SignOutButton } from '@clerk/nextjs'

export default async function PendingPage() {
  const { userId } = await auth()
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
            Your account hasn&apos;t been added to a school organization yet.
          </p>
        </div>

        {/* Dev instructions */}
        <div
          className="rounded-lg px-3 py-3 flex flex-col gap-2"
          style={{
            background: 'var(--bg-3)',
            border: '0.5px solid var(--border)',
          }}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.07em]" style={{ color: 'var(--text-3)' }}>
            Developer access
          </p>
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-2)' }}>
            In the Clerk dashboard, open your user&apos;s <strong>Public Metadata</strong> and set:
          </p>
          <code
            className="text-[11px] rounded px-2 py-1.5 block"
            style={{ background: 'var(--bg)', color: 'var(--accent-gold)', border: '0.5px solid var(--border)' }}
          >
            {`{ "role": "superdev" }`}
          </code>
          <p className="text-[11px]" style={{ color: 'var(--text-3)' }}>
            Then sign out and back in.
          </p>
        </div>

        <SignOutButton redirectUrl="/sign-in">
          <button
            className="w-full h-9 rounded-md text-[13px] font-medium transition-colors cursor-pointer"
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
