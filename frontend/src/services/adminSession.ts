import { type QueryClient, useQuery } from '@tanstack/react-query'

import { ApiError, apiRequest } from './api'

export interface AdminSession {
  id: string
  username: string
  email: string
  role: string
}

export const adminSessionQueryKey = ['admin-session'] as const

export async function logoutAdminSession(queryClient: QueryClient): Promise<void> {
  await apiRequest('/admin/auth/logout', { method: 'POST' })
  queryClient.removeQueries({ queryKey: adminSessionQueryKey, exact: true })
}

export async function fetchAdminSession(): Promise<AdminSession | null> {
  try {
    return await apiRequest<AdminSession>('/admin/auth/me')
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) return null
    throw error
  }
}

export function useAdminSession(enabled = true) {
  return useQuery({
    queryKey: adminSessionQueryKey,
    queryFn: fetchAdminSession,
    enabled,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: true,
  })
}
