import React, { useState } from 'react'
import api from '../lib/api'
import PageLayout from '../components/PageLayout'
import { useNavigate } from '../lib/router'
import { adminPanelPath } from './adminRoutes'

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('')

    if (!email.trim() || !password) {
      setStatus('Bitte E-Mail und Passwort eingeben.')
      return
    }

    try {
      setIsLoading(true)
      await api.post('/api/admin/login', {
        email,
        password,
      })
      navigate(adminPanelPath, { replace: true })
    } catch (err: any) {
      const message = err?.response?.data?.error || err?.message || 'Login fehlgeschlagen'
      setStatus(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <PageLayout containerClassName="bg-white text-neutral-900" mainClassName="pb-20">
      <div className="px-5 pt-10 md:pt-14">
        <div className="max-w-md mx-auto rounded-2xl border border-neutral-200 p-6 md:p-8">
          <p className="text-xs tracking-[0.16em] text-neutral-500 mb-3 uppercase">Admin</p>
          <h1 className="text-3xl font-semibold tracking-tight mb-3">Anmelden</h1>
          <p className="text-sm text-neutral-600 mb-8">Melde dich an, um Artikel zu verwalten.</p>

          <form onSubmit={submit} className="space-y-6">
            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-neutral-900 mb-2">E-Mail</label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-black transition-colors"
                placeholder="admin@example.com"
                required
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-neutral-900 mb-2">Passwort</label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-black transition-colors"
                placeholder="********"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-black px-8 py-4 text-sm font-medium text-white hover:bg-neutral-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'PRÜFE...' : 'LOGIN'}
            </button>

            {status && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {status}
              </div>
            )}
          </form>
        </div>
      </div>
    </PageLayout>
  )
}
