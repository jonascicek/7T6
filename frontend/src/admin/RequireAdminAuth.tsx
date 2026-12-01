import React, { useEffect, useState } from 'react'
import api from '../lib/api'
import { Navigate } from '../lib/router'
import { adminLoginPath } from './adminRoutes'

type AuthState = 'checking' | 'ok' | 'unauthorized'

interface RequireAdminAuthProps {
  children: React.ReactNode
}

export default function RequireAdminAuth({ children }: RequireAdminAuthProps) {
  const [authState, setAuthState] = useState<AuthState>('checking')

  useEffect(() => {
    api
      .get('/api/admin/me')
      .then(() => setAuthState('ok'))
      .catch(() => setAuthState('unauthorized'))
  }, [])

  if (authState === 'checking') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div role="status" aria-label="Anmeldung wird geprüft" className="animate-spin rounded-full h-12 w-12 border-2 border-neutral-200 border-t-neutral-900" />
      </div>
    )
  }

  if (authState === 'unauthorized') {
    return <Navigate to={adminLoginPath} replace />
  }

  return <>{children}</>
}
