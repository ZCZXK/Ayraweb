import { NextRequest, NextResponse } from 'next/server'
import { activeMailboxes, createMailbox, DAILY_LIMIT, MAIL_DOMAIN, publicMailbox, readMailboxSession, registerMailboxAddress, usedToday, writeMailboxSession } from '@/lib/mailbox-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VISITOR_COOKIE = 'ayra_mail_visitor'

function visitorId(request: NextRequest) {
  return request.cookies.get(VISITOR_COOKIE)?.value || crypto.randomUUID().replaceAll('-', '')
}

export async function POST(request: NextRequest) {
  const id = visitorId(request)
  const session = await readMailboxSession(id)
  const used = usedToday(session)
  if (used >= DAILY_LIMIT) {
    const response = NextResponse.json({ error: 'You have used both mailbox slots for today. New addresses unlock tomorrow.' }, { status: 429, headers: { 'Cache-Control': 'private, no-store' } })
    response.cookies.set(VISITOR_COOKIE, id, { httpOnly: true, sameSite: 'lax', secure: request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https', maxAge: 31536000, path: '/' })
    return response
  }

  const mailbox = createMailbox()
  session.mailboxes = [...session.mailboxes, mailbox]
  await writeMailboxSession(id, session)
  await registerMailboxAddress(id, mailbox)

  const response = NextResponse.json({
    domain: MAIL_DOMAIN,
    mailbox: publicMailbox(mailbox),
    remaining: DAILY_LIMIT - used - 1,
    mailboxes: activeMailboxes(session).map(publicMailbox),
  }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } })
  response.cookies.set(VISITOR_COOKIE, id, { httpOnly: true, sameSite: 'lax', secure: request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https', maxAge: 31536000, path: '/' })
  return response
}
