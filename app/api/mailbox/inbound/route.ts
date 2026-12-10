import { NextRequest, NextResponse } from 'next/server'
import { findMailboxOwner, readMailboxSession, writeMailboxSession } from '@/lib/mailbox-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type InboundMessage = {
  recipient?: string
  senderAddress?: string
  senderName?: string
  subject?: string
  body?: string
  receivedAt?: string
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: NextRequest) {
  const expectedToken = process.env.MAIL_INBOUND_TOKEN
  const authorization = request.headers.get('authorization')
  if (!expectedToken || authorization !== `Bearer ${expectedToken}`) return json({ error: 'Unauthorized.' }, 401)

  const body = await request.json().catch(() => ({})) as InboundMessage
  const recipient = body.recipient?.trim().toLowerCase()
  if (!recipient || !recipient.includes('@')) return json({ error: 'Recipient is required.' }, 400)

  const owner = await findMailboxOwner(recipient)
  if (!owner) return json({ accepted: false, reason: 'Mailbox not found.' }, 202)

  const session = await readMailboxSession(owner.visitorId)
  const mailbox = session.mailboxes.find((item) => item.id === owner.mailboxId)
  if (!mailbox || new Date(mailbox.expiresAt).getTime() <= Date.now()) return json({ accepted: false, reason: 'Mailbox expired.' }, 202)

  mailbox.messages.push({
    id: crypto.randomUUID(),
    senderName: body.senderName?.trim() || '',
    senderAddress: body.senderAddress?.trim() || 'unknown sender',
    subject: body.subject?.trim() || '(no subject)',
    body: (body.body || '').slice(0, 100_000),
    receivedAt: body.receivedAt && !Number.isNaN(new Date(body.receivedAt).getTime()) ? new Date(body.receivedAt).toISOString() : new Date().toISOString(),
    isRead: false,
  })
  mailbox.messages = mailbox.messages.slice(-100)
  await writeMailboxSession(owner.visitorId, session)
  return json({ accepted: true })
}
