'use client'

import { FormEvent, useState } from 'react'

export function PasswordLoginForm() {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      const response = await fetch('/api/auth/password/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const result = await response.json() as { ok?: boolean; error?: string }
      if (!response.ok) throw new Error(result.error ?? 'Could not sign in.')
      window.location.assign('/admin/redirects')
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Could not sign in.')
      setBusy(false)
    }
  }

  return (
    <form className="admin-password-form" onSubmit={submit}>
      <label>
        <span className="sr-only">Password</span>
        <input
          autoComplete="current-password"
          placeholder="Password"
          required
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      <button className="glass-button admin-auth-button" disabled={busy} type="submit">
        {busy ? 'Signing in…' : 'Sign in with password'}
      </button>
      {error && <p className="admin-message admin-message--error" role="alert">{error}</p>}
    </form>
  )
}
