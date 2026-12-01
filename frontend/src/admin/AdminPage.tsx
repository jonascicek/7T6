import React, { useState } from 'react'
import AdminForm from './AdminForm'
import AdminPosts from './AdminPosts'
import api from '../lib/api'
import PageLayout from '../components/PageLayout'
import { useNavigate } from '../lib/router'
import { adminLoginPath } from './adminRoutes'

export default function AdminPage() {
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [status, setStatus] = useState('')

  const logout = async () => {
    try {
      setIsLoggingOut(true)
      await api.post('/api/admin/logout')
      navigate(adminLoginPath, { replace: true })
    } catch (err: any) {
      const message = err?.response?.data?.error || err?.message || 'Logout fehlgeschlagen'
      setStatus(message)
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <PageLayout containerClassName="bg-white text-neutral-900" mainClassName="pb-20">
      <div className="max-w-3xl mx-auto px-5 md:px-8 pt-10 md:pt-14">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs tracking-[0.16em] text-neutral-500 mb-3 uppercase">Admin</p>
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Neuer Artikel</h1>
            <p className="mt-3 text-sm text-neutral-600">Erstelle einen Beitrag für deinen Artikel.</p>
          </div>
            <button
              type="button"
              onClick={logout}
              disabled={isLoggingOut}
              className="rounded-xl border border-neutral-200 px-5 py-3 text-xs tracking-wide hover:border-black transition-colors disabled:opacity-50"
            >
              {isLoggingOut ? 'Abmelden...' : 'Abmelden'}
            </button>
        </div>

        {status && <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{status}</div>}

        <div className="rounded-2xl border border-neutral-200 p-6 md:p-8">
          <AdminForm />
        </div>

        <AdminPosts />
      </div>
    </PageLayout>
  )
}
