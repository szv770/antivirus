export type StaffRole = 'ADMIN' | 'TEACHER' | 'VIEWER'

export interface Moised {
  id: string
  clerkOrgId: string
  name: string
  nameHeb: string | null
  tier: 'TRIAL' | 'ACTIVE' | 'ENTERPRISE'
  createdAt: Date
}

export interface Staff {
  id: string
  moisedId: string
  clerkUserId: string
  role: StaffRole
  createdAt: Date
}
