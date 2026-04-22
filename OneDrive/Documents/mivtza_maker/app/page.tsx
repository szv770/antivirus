import { redirect } from 'next/navigation'

// Root route — redirect everyone to the dashboard.
// The (app) layout handles auth: unauthenticated users are sent to /sign-in.
export default function RootPage() {
  redirect('/dashboard')
}
