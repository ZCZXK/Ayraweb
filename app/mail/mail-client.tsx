'use client'

import { useEffect, useMemo, useState } from 'react'

type Mailbox = {
  id: string
  address: string
  localPart: string
  domain: string
  createdAt: string
  expiresAt: string
  unreadCount: number
}

type Message = {
  id: string
  senderName: string
  senderAddress: string
  subject: string
  body: string
  receivedAt: string
  isRead: boolean
}

type Status = { domain: string; limit: number; usedToday: number; remaining: number; mailboxes: Mailbox[] }

const formatTime = (value: string) => new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date(value))
const formatExpiry = (value: string) => {
  const hours = Math.floor(Math.max(0, new Date(value).getTime() - Date.now()) / 3600000)
  return hours <= 1 ? 'expires soon' : `expires in ${hours}h`
}

export default function MailClient() {
  const [status, setStatus] = useState<Status | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')

  const activeMailbox = useMemo(() => status?.mailboxes.find((mailbox) => mailbox.id === selectedId) ?? status?.mailboxes[0] ?? null, [selectedId, status])

  async function loadStatus() {
    setError('')
    try {
      const response = await fetch('/api/mailbox/status', { cache: 'no-store' })
      if (!response.ok) throw new Error('Mailbox status is temporarily unavailable.')
      const next = await response.json() as Status
      setStatus(next)
      setSelectedId((current) => current && next.mailboxes.some((mailbox) => mailbox.id === current) ? current : next.mailboxes[0]?.id ?? null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Mailbox status is temporarily unavailable.')
    } finally {
      setLoading(false)
    }
  }

  async function loadMessages(mailboxId: string) {
    try {
      const response = await fetch(`/api/mailbox/messages?mailboxId=${encodeURIComponent(mailboxId)}`, { cache: 'no-store' })
      if (!response.ok) throw new Error('Messages could not be refreshed.')
      const next = await response.json() as { messages: Message[] }
      setMessages(next.messages)
      setSelectedMessage((current) => current && next.messages.some((message) => message.id === current.id) ? current : null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Messages could not be refreshed.')
    }
  }

  useEffect(() => { void loadStatus() }, [])
  useEffect(() => { if (activeMailbox) void loadMessages(activeMailbox.id); else { setMessages([]); setSelectedMessage(null) } }, [activeMailbox?.id])

  async function generateMailbox() {
    setGenerating(true)
    setError('')
    try {
      const response = await fetch('/api/mailbox/generate', { method: 'POST' })
      const body = await response.json() as { error?: string }
      if (!response.ok) throw new Error(body.error ?? 'A new mailbox could not be created.')
      await loadStatus()
      setSelectedMessage(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'A new mailbox could not be created.')
    } finally {
      setGenerating(false)
    }
  }

  async function copyAddress() {
    if (!activeMailbox) return
    await navigator.clipboard.writeText(activeMailbox.address)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  async function openMessage(message: Message) {
    if (!activeMailbox) return
    setSelectedMessage(message)
    if (!message.isRead) {
      await fetch('/api/mailbox/messages', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mailboxId: activeMailbox.id, messageId: message.id }) })
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, isRead: true } : item))
    }
  }

  const remaining = status?.remaining ?? 2

  return (
    <main className="mail-shell">
      <div className="mail-grid" aria-hidden="true" />
      <div className="mail-glow mail-glow--one" aria-hidden="true" />
      <div className="mail-glow mail-glow--two" aria-hidden="true" />
      <header className="mail-header">
        <a className="mail-brand" href="https://www.ayrabot.fun/" aria-label="Ayra home"><span className="mail-brand-mark"><span /></span><span>AYRA<span>.</span></span><small>MAIL</small></a>
        <div className="mail-header-actions"><a href="https://www.ayrabot.fun/">Ayra home</a><span className="mail-operational"><i /> System operational</span></div>
      </header>

      <section className="mail-hero">
        <div className="mail-copy">
          <p className="mail-eyebrow"><b /> AYRA MAIL / 01</p>
          <h1>A quieter inbox for your <em>next thing.</em></h1>
          <p className="mail-lede">Fresh disposable email addresses for signups, previews, and everything that should not follow you home. No account. No noise.</p>
          <div className="mail-trust"><span>private by default</span><span>auto-expires in 24h</span><span>no signup</span></div>
        </div>
        <div className="mail-generator">
          <div className="mail-card-top"><span><i /> Temporary inbox</span><b>24H</b></div>
          <div className="mail-generator-body">
            <div className="mail-label-row"><span>Your address</span><small>{remaining} of 2 left today</small></div>
            <div className="mail-address-box"><span className="mail-at">@</span><strong>{activeMailbox?.address ?? `your-next-inbox@${status?.domain ?? 'ayramail.ayrabot.fun'}`}</strong>{activeMailbox && <button type="button" onClick={copyAddress} aria-label="Copy address">{copied ? '✓' : 'Copy'}</button>}</div>
            <button className="mail-generate-button" type="button" onClick={generateMailbox} disabled={generating || remaining === 0}>{generating ? 'Creating fresh inbox…' : remaining === 0 ? 'Come back tomorrow' : activeMailbox ? 'Generate another address ↗' : 'Generate a fresh address ↗'}</button>
            <div className="mail-meta"><span>{status?.usedToday ?? 0} generated today</span><span>Random letters · no tracking</span></div>
            {error && <p className="mail-error" role="alert">{error}</p>}
          </div>
        </div>
      </section>

      <section className="mail-inbox-section" id="inbox">
        <div className="mail-section-heading"><div><p className="mail-eyebrow"><b /> LIVE MAILBOX</p><h2>Your inbox, minus the baggage.</h2></div><button type="button" className="mail-refresh" onClick={() => activeMailbox ? loadMessages(activeMailbox.id) : loadStatus()}>{loading ? 'Loading…' : '↻ Refresh inbox'}</button></div>
        <div className="mail-inbox">
          <div className="mail-tabs">{status?.mailboxes.length ? status.mailboxes.map((mailbox) => <button key={mailbox.id} type="button" className={mailbox.id === activeMailbox?.id ? 'active' : ''} onClick={() => { setSelectedId(mailbox.id); setSelectedMessage(null) }}><i />{mailbox.address}{mailbox.unreadCount > 0 && <b>{mailbox.unreadCount}</b>}</button>) : <span>No active addresses yet — create one above.</span>}</div>
          <div className="mail-inbox-grid">
            <div className="mail-message-list"><div className="mail-list-heading"><span>Messages</span><small>{messages.length} total</small></div>{messages.length === 0 ? <div className="mail-empty"><span>⌁</span><strong>{activeMailbox ? 'Your inbox is ready.' : 'Nothing here yet.'}</strong><p>{activeMailbox ? 'Messages will land here when they arrive.' : 'Generate an address above to open your first inbox.'}</p></div> : messages.map((message) => <button key={message.id} type="button" className={`mail-message-row ${selectedMessage?.id === message.id ? 'active' : ''}`} onClick={() => openMessage(message)}><i className={message.isRead ? 'read' : ''} /><span><strong>{message.senderName}</strong><small>{message.subject}</small></span><time>{formatTime(message.receivedAt)}</time></button>)}</div>
            <div className="mail-message-detail">{selectedMessage ? <article><button type="button" onClick={() => setSelectedMessage(null)}>← all messages</button><p className="mail-eyebrow"><b /> MESSAGE</p><h3>{selectedMessage.subject}</h3><p className="mail-from">{selectedMessage.senderName} &lt;{selectedMessage.senderAddress}&gt; · {formatTime(selectedMessage.receivedAt)}</p><div>{selectedMessage.body}</div></article> : <div className="mail-detail-empty"><span>✉</span><strong>Select a message to read it.</strong><p>Your temporary inbox stays here until it expires.</p></div>}</div>
          </div>
        </div>
      </section>

      <section className="mail-how"><p className="mail-eyebrow"><b /> BUILT FOR THE IN-BETWEEN</p><h2>Useful for the five minutes you need it.</h2><div className="mail-steps"><article><b>01</b><strong>Generate</strong><p>One tap gives you a randomized address with no account attached.</p></article><article><b>02</b><strong>Use it</strong><p>Drop it into a signup, a preview build, or anywhere you need a buffer.</p></article><article><b>03</b><strong>Let it go</strong><p>Addresses expire automatically. Nothing follows you home.</p></article></div></section>
      <footer className="mail-footer"><span>Ayra Mail · fresh address, zero baggage.</span><a href="https://www.ayrabot.fun/">Back to Ayra ↗</a></footer>
    </main>
  )
}
