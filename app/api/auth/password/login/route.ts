import { NextRequest, NextResponse } from 'next/server'
import {
  createPasswordSessionToken,
  hasSameOrigin,
  isPasswordLoginConfigured,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  verifyAdminPassword,
} from '@/lib/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_FAILURES = 5
const WINDOW_MS = 15 * 60 * 1000
// Best-effort limiter: it lives in this server instance's memory, so it slows guessing but is not a hard guarantee.
const failures = new Map<string, { count: number; resetAt: number }>()

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

function clientKey(request: NextRequest) {
  return (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return json({ error: 'Invalid request origin.' }, 403)
  if (!isPasswordLoginConfigured()) return json({ error: 'Password sign-in is not set up yet.' }, 503)

  const key = clientKey(request)
  const now = Date.now()
  const record = failures.get(key)
  if (record && record.resetAt > now && record.count >= MAX_FAILURES) {
    return json({ error: 'Too many attempts. Try again in a few minutes.' }, 429)
  }

  let password = ''
  try {
    const body = await request.json() as { password?: unknown }
    if (typeof body.password === 'string') password = body.password.slice(0, 200)
  } catch {
    return json({ error: 'Enter your password.' }, 400)
  }

  if (!password || !verifyAdminPassword(password)) {
    const current = record && record.resetAt > now ? record : { count: 0, resetAt: now + WINDOW_MS }
    failures.set(key, { count: current.count + 1, resetAt: current.resetAt })
    await new Promise((resolve) => setTimeout(resolve, 700))
    return json({ error: 'Incorrect password.' }, 401)
  }

  failures.delete(key)
  const response = json({ ok: true })
  response.cookies.set(SESSION_COOKIE, createPasswordSessionToken(), {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
  return response
}
