import { NextRequest, NextResponse } from 'next/server'
import { readMailboxSession, writeMailboxSession } from '@/lib/mailbox-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VISITOR_COOKIE = 'ayra_mail_visitor'

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

function visitorId(request: NextRequest) {
  return request.cookies.get(VISITOR_COOKIE)?.value || crypto.randomUUID().replaceAll('-', '')
}

export async function GET(request: NextRequest) {
  const mailboxId = request.nextUrl.searchParams.get('mailboxId')
  if (!mailboxId) return json({ error: 'Mailbox id is required.' }, 400)
  const session = await readMailboxSession(visitorId(request))
  const mailbox = session.mailboxes.find((item) => item.id === mailboxId)
  if (!mailbox || new Date(mailbox.expiresAt).getTime() <= Date.now()) return json({ error: 'Mailbox not found or expired.' }, 404)
  return json({ messages: mailbox.messages })
}

export async function PATCH(request: NextRequest) {
  const id = visitorId(request)
  const body = await request.json().catch(() => ({})) as { mailboxId?: string; messageId?: string }
  if (!body.mailboxId || !body.messageId) return json({ error: 'Mailbox id and message id are required.' }, 400)
  const session = await readMailboxSession(id)
  const mailbox = session.mailboxes.find((item) => item.id === body.mailboxId)
  const message = mailbox?.messages.find((item) => item.id === body.messageId)
  if (!mailbox || !message) return json({ error: 'Message not found.' }, 404)
  message.isRead = true
  await writeMailboxSession(id, session)
  return json({ success: true })
}
