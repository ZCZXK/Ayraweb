import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession, hasSameOrigin } from '@/lib/auth'
import { deleteScript, getScript, getScriptCode, updateScript } from '@/lib/scripts-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ slug: string }> }

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  if (!await getAdminSession()) return json({ error: 'Sign in required.' }, 401)

  try {
    const { slug } = await params
    const script = await getScript(slug, true)
    if (!script) return json({ error: 'Script not found.' }, 404)
    return json({ script, code: await getScriptCode(slug, true) ?? '' })
  } catch {
    return json({ error: 'The private script store is temporarily unavailable.' }, 503)
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  if (!await getAdminSession()) return json({ error: 'Sign in required.' }, 401)
  if (!hasSameOrigin(request)) return json({ error: 'Invalid request origin.' }, 403)

  try {
    const { slug } = await params
    const updated = await updateScript(slug, await request.json())
    if (!updated) return json({ error: 'Script not found.' }, 404)
    return json({ script: updated })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update this script.'
    const clientError = /Use |That |Enter |The link name|limit of/i.test(message)
    return json({ error: clientError ? message : 'The script could not be updated.' }, clientError ? 400 : 503)
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  if (!await getAdminSession()) return json({ error: 'Sign in required.' }, 401)
  if (!hasSameOrigin(request)) return json({ error: 'Invalid request origin.' }, 403)

  try {
    const { slug } = await params
    const deleted = await deleteScript(slug)
    if (!deleted) return json({ error: 'Script not found.' }, 404)
    return json({ ok: true })
  } catch {
    return json({ error: 'The script could not be deleted.' }, 503)
  }
}
