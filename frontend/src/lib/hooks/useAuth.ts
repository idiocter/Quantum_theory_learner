'use client'
import { useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { authApi } from '@/lib/api/auth'
import { useAuthStore } from '@/lib/store/auth'
import { useConceptsStore } from '@/lib/store/concepts'
import { extractErrorMessage } from '@/lib/api/client'
import toast from 'react-hot-toast'

export function useAuth() {
  const { user, progress, isLoading, setUser, setProgress, setLoading, logout: clearAuth } = useAuthStore()
  const router = useRouter()
  const queryClient = useQueryClient()

  /**
   * Tear down everything scoped to the account, not just the auth store.
   *
   * Clearing `user` alone left the React Query cache holding the previous
   * user's progress, bookmarks, unlocks and quiz attempts, and left their
   * visited-topic history in localStorage — so the next person to sign in on
   * this browser saw the previous account's data until each query refetched.
   */
  const clearUserData = useCallback(() => {
    clearAuth()
    queryClient.clear()
    useConceptsStore.getState().reset()
  }, [clearAuth, queryClient])

  const fetchUser = useCallback(async () => {
    setLoading(true)
    try {
      const [userRes, progressRes] = await Promise.all([authApi.me(), authApi.myProgress()])
      setUser(userRes.data)
      setProgress(progressRes.data)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [setUser, setProgress, setLoading])

  const loginWithGoogle = useCallback(
    async (credential: string) => {
      const res = await authApi.google(credential)
      setUser(res.data.user)
      router.push('/dashboard')
    },
    [setUser, router]
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // best-effort
    } finally {
      clearUserData()
      router.push('/login')
    }
  }, [clearUserData, router])

  // Listen for session expiry dispatched by axios interceptor. This path leaves
  // the browser on a shared machine just as logout does, so it has to tear down
  // the same state.
  useEffect(() => {
    const handler = () => {
      clearUserData()
      toast.error('Session expired. Please log in again.')
      router.push('/login')
    }
    window.addEventListener('qls:session-expired', handler)
    return () => window.removeEventListener('qls:session-expired', handler)
  }, [clearUserData, router])

  return { user, progress, isLoading, loginWithGoogle, logout, fetchUser, extractErrorMessage }
}
