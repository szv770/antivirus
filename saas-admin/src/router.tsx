import { createBrowserRouter, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Slides from './pages/Slides'
import Schedule from './pages/Schedule'
import Messages from './pages/Messages'
import CustomDays from './pages/CustomDays'
import Media from './pages/Media'
import RSSFeeds from './pages/RSSFeeds'
import Style from './pages/Style'
import Settings from './pages/Settings'
import Devices from './pages/Devices'
import { AppLayout } from './components/layout/AppLayout'
import { AuthGuard } from './components/layout/AuthGuard'

function Protected({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <AppLayout>{children}</AppLayout>
    </AuthGuard>
  )
}

export const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  { path: '/dashboard', element: <Protected><Dashboard /></Protected> },
  { path: '/slides', element: <Protected><Slides /></Protected> },
  { path: '/schedule', element: <Protected><Schedule /></Protected> },
  { path: '/messages', element: <Protected><Messages /></Protected> },
  { path: '/custom-days', element: <Protected><CustomDays /></Protected> },
  { path: '/media', element: <Protected><Media /></Protected> },
  { path: '/rss', element: <Protected><RSSFeeds /></Protected> },
  { path: '/style', element: <Protected><Style /></Protected> },
  { path: '/settings', element: <Protected><Settings /></Protected> },
  { path: '/devices', element: <Protected><Devices /></Protected> },
])
