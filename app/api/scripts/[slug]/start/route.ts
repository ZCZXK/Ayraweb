import { NextRequest, NextResponse } from 'next/server'
import { GATE_MAX_AGE_SECONDS, createGateToken, gateCookieName } from '@/lib/scripts-gate'
import { SCRIPTS_ORIGIN, getScript } from '@/lib/scripts-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ slug: string }> }

// Visitors click "Get script" and land here: we start the unlock timer, then send them to Lootlabs.
export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { slug } = await params

  let script
  try {
    script = await getScript(slug, true)
  } catch {
    return NextResponse.redirect(`${SCRIPTS_ORIGIN}/`, 302)
  }
  if (!script) return NextResponse.redirect(`${SCRIPTS_ORIGIN}/`, 302)

  // Free script, or no Lootlabs link configured: go straight to the script page.
  if (!script.lootlabsUrl) return NextResponse.redirect(`${SCRIPTS_ORIGIN}/s/${script.slug}`, 302)

  const response = NextResponse.redirect(script.lootlabsUrl, 302)
  response.cookies.set(gateCookieName(script.slug), createGateToken(script.slug), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: GATE_MAX_AGE_SECONDS,
  })
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}
