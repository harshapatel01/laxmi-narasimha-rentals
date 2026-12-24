import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'

import { adminSessionQueryKey, fetchAdminSession, logoutAdminSession } from './adminSession'
import { customerSessionQueryKey } from './customerSession'

describe('admin session lookup', () => {
  it('checks the admin session endpoint with credentials included', async () => {
    const admin = {
      id: 'admin-1',
      username: 'admin',
      email: 'admin@example.test',
      role: 'owner',
    }
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(admin), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchAdminSession()).resolves.toEqual(admin)

    expect(fetchMock).toHaveBeenCalledOnce()
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/v1/admin/auth/me')
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ credentials: 'include' })
    vi.unstubAllGlobals()
  })

  it('treats an unauthorized admin session as anonymous without logging out', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Authentication required.' }), { status: 401 }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchAdminSession()).resolves.toBeNull()
    expect(fetchMock).toHaveBeenCalledOnce()

    vi.unstubAllGlobals()
  })

  it('logs out the admin, clears only admin session data, and preserves customer authentication', async () => {
    const queryClient = new QueryClient()
    const admin = {
      id: 'admin-1',
      username: 'admin',
      email: 'admin@example.test',
      role: 'owner',
    }
    const customer = {
      id: 'customer-1',
      mobile: '+919876543210',
      email: 'customer@example.test',
      mobile_verified: true,
      status: 'active',
      first_name: 'Test',
      last_name: 'Customer',
    }
    queryClient.setQueryData(adminSessionQueryKey, admin)
    queryClient.setQueryData(customerSessionQueryKey, customer)
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('document', { cookie: '' })
    vi.stubGlobal('fetch', fetchMock)

    await expect(logoutAdminSession(queryClient)).resolves.toBeUndefined()

    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/v1/admin/auth/logout')
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'POST',
      credentials: 'include',
    })
    expect(queryClient.getQueryData(adminSessionQueryKey)).toBeUndefined()
    expect(queryClient.getQueryData(customerSessionQueryKey)).toEqual(customer)

    queryClient.clear()
    vi.unstubAllGlobals()
  })

  it('preserves both session caches when admin logout fails', async () => {
    const queryClient = new QueryClient()
    const admin = {
      id: 'admin-1',
      username: 'admin',
      email: 'admin@example.test',
      role: 'owner',
    }
    const customer = {
      id: 'customer-1',
      mobile: '+919876543210',
      email: 'customer@example.test',
      mobile_verified: true,
      status: 'active',
      first_name: 'Test',
      last_name: 'Customer',
    }
    queryClient.setQueryData(adminSessionQueryKey, admin)
    queryClient.setQueryData(customerSessionQueryKey, customer)
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Logout unavailable.' }), { status: 500 }),
    )
    vi.stubGlobal('document', { cookie: '' })
    vi.stubGlobal('fetch', fetchMock)

    await expect(logoutAdminSession(queryClient)).rejects.toThrow('Logout unavailable.')

    expect(queryClient.getQueryData(adminSessionQueryKey)).toEqual(admin)
    expect(queryClient.getQueryData(customerSessionQueryKey)).toEqual(customer)

    queryClient.clear()
    vi.unstubAllGlobals()
  })
})
