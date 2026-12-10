import { NextRequest, NextResponse } from 'next/server'
import { activeMailboxes, DAILY_LIMIT, MAIL_DOMAIN, publicMailbox, readMailboxSession, usedToday } from '@/lib/mailbox-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VISITOR_COOKIE = 'ayra_mail_visitor'

function visitorId(request: NextRequest) {
  return request.cookies.get(VISITOR_COOKIE)?.value || crypto.randomUUID().replaceAll('-', '')
}

export async function GET(request: NextRequest) {
  const id = visitorId(request)
  const session = await readMailboxSession(id)
  const used = usedToday(session)
  const response = NextResponse.json({
    domain: MAIL_DOMAIN,
    limit: DAILY_LIMIT,
    usedToday: used,
    remaining: Math.max(0, DAILY_LIMIT - used),
    mailboxes: activeMailboxes(session).map(publicMailbox),
  }, { headers: { 'Cache-Control': 'private, no-store' } })
  if (!request.cookies.get(VISITOR_COOKIE)) {
    response.cookies.set(VISITOR_COOKIE, id, { httpOnly: true, sameSite: 'lax', secure: request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https', maxAge: 31536000, path: '/' })
  }
  return response
}
