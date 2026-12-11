import 'server-only'

import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto'

// A visitor must wait at least this long between clicking "Get script" and coming back from Lootlabs.
export const GATE_MIN_SECONDS = 20
// Once unlocked, a script stays unlocked in that browser for this long.
export const GATE_MAX_AGE_SECONDS = 60 * 60 * 6

export type GateState = 'unlocked' | 'too-early' | 'locked'

export function gateCookieName(slug: string) {
  return `ayra-gate-${slug}`
}

function gateKey() {
  const secret = process.env.DISCORD_CLIENT_SECRET
  if (!secret) throw new Error('Script gate is not configured')

  return Buffer.from(
    hkdfSync(
      'sha256',
      Buffer.from(secret, 'utf8'),
      Buffer.from('ayrabot.fun/scripts-gate/v1', 'utf8'),
      Buffer.from('ayra:script-gate', 'utf8'),
      32,
    ),
  )
}

function sign(value: string) {
  return createHmac('sha256', gateKey()).update(value).digest('base64url')
}

export function createGateToken(slug: string) {
  const payload = `${slug}:${Math.floor(Date.now() / 1000)}`
  return `${payload}.${sign(payload)}`
}

export function checkGateToken(slug: string, token: string | undefined): GateState {
  if (!token) return 'locked'
  const separator = token.lastIndexOf('.')
  if (separator < 1) return 'locked'

  const payload = token.slice(0, separator)
  const signature = Buffer.from(token.slice(separator + 1))
  const expected = Buffer.from(sign(payload))
  if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) return 'locked'

  const [tokenSlug, issuedAt] = payload.split(':')
  const issued = Number(issuedAt)
  if (tokenSlug !== slug || !Number.isInteger(issued)) return 'locked'

  const age = Math.floor(Date.now() / 1000) - issued
  if (age < 0 || age > GATE_MAX_AGE_SECONDS) return 'locked'
  return age < GATE_MIN_SECONDS ? 'too-early' : 'unlocked'
}
