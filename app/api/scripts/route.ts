import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession, hasSameOrigin } from '@/lib/auth'
import { createScript, listScripts } from '@/lib/scripts-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET() {
  if (!await getAdminSession()) return json({ error: 'Sign in required.' }, 401)
  try {
    return json({ scripts: await listScripts(true) })
  } catch {
    return json({ error: 'The private script store is temporarily unavailable.' }, 503)
  }
}

export async function POST(request: NextRequest) {
  if (!await getAdminSession()) return json({ error: 'Sign in required.' }, 401)
  if (!hasSameOrigin(request)) return json({ error: 'Invalid request origin.' }, 403)

  try {
    const script = await createScript(await request.json())
    return json({ script }, 201)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to save this script.'
    const clientError = /Use |That |Enter |limit of/i.test(message)
    return json({ error: clientError ? message : 'The script could not be saved.' }, clientError ? 400 : 503)
  }
}
