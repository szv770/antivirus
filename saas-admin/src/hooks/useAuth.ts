import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'

export interface AuthUser {
  authenticated: boolean
  type: string
  tenantId: string
  adminId: string
}

export function useAuth() {
  return useQuery<AuthUser>({
    queryKey: ['auth', 'me'],
    queryFn: () => api.get<AuthUser>('/api/auth/me'),
    retry: false,
    staleTime: 60_000,
  })
}
