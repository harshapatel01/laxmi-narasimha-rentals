import { describe, expect, it, vi } from 'vitest'

import { fetchAdminSession } from './adminSession'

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
})
