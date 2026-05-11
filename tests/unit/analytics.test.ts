import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getOrCreateUserId } from '../../src/lib/analytics'

// Store for mock localStorage - persists across calls
const localStorageStore: Record<string, string> = {}
const mockLocalStorage = {
  getItem: vi.fn((key: string) => localStorageStore[key] ?? null),
  setItem: vi.fn((key: string, value: string) => { localStorageStore[key] = value }),
  removeItem: vi.fn((key: string) => { delete localStorageStore[key] }),
  clear: () => { Object.keys(localStorageStore).forEach(k => delete localStorageStore[k]) }
}

// Mock crypto.randomUUID
const mockRandomUUID = vi.fn(() => 'test-uuid-1234')

describe('analytics', () => {
  describe('getOrCreateUserId', () => {
    beforeEach(() => {
      vi.stubGlobal('localStorage', mockLocalStorage)
      vi.stubGlobal('crypto', { randomUUID: mockRandomUUID })
      mockLocalStorage.clear()
      mockRandomUUID.mockClear()
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('returns undefined in server environment', () => {
      // Simulate server environment where window is undefined
      vi.stubGlobal('window', undefined)
      const userId = getOrCreateUserId()
      expect(userId).toBeUndefined()
    })

    it('returns existing userId from localStorage', () => {
      vi.stubGlobal('window', {})
      mockLocalStorage.getItem.mockReturnValue('existing-user-id')
      const userId = getOrCreateUserId()
      expect(userId).toBe('existing-user-id')
      expect(mockRandomUUID).not.toHaveBeenCalled()
    })

    it('generates and stores new UUID when no userId exists', () => {
      vi.stubGlobal('window', {})
      mockLocalStorage.getItem.mockReturnValue(null)
      mockRandomUUID.mockReturnValue('new-generated-uuid')

      const userId = getOrCreateUserId()

      expect(userId).toBe('new-generated-uuid')
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('gs_user_id', 'new-generated-uuid')
    })

    it('persists the generated UUID across calls', () => {
      vi.stubGlobal('window', {})
      // First call: no stored value, generate UUID
      // After setItem in first call, the mock's getItem needs to return the stored value
      mockLocalStorage.getItem.mockImplementation((key: string) => {
        if (key === 'gs_user_id') {
          return localStorageStore['gs_user_id'] ?? null
        }
        return null
      })
      mockRandomUUID.mockReturnValue('persistent-uuid')

      const firstCall = getOrCreateUserId()
      const secondCall = getOrCreateUserId()

      expect(firstCall).toBe('persistent-uuid')
      expect(secondCall).toBe('persistent-uuid')
      expect(mockRandomUUID).toHaveBeenCalledTimes(1) // Only generated once
    })
  })
})