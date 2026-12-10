import 'server-only'

import { get, list, put } from '@vercel/blob'

export const MAIL_DOMAIN = 'ayramail.ayrabot.fun'
export const DAILY_LIMIT = 2
const MAILBOX_LIFETIME_MS = 24 * 60 * 60 * 1000
const STORAGE_PREFIX = 'mailbox-sessions/'
const ADDRESS_INDEX_PATH = 'mailbox-addresses/index.json'

export type MailMessage = {
  id: string
  senderName: string
  senderAddress: string
  subject: string
  body: string
  receivedAt: string
  isRead: boolean
}

export type Mailbox = {
  id: string
  address: string
  localPart: string
  domain: string
  createdAt: string
  expiresAt: string
  messages: MailMessage[]
}

export type MailboxSession = {
  mailboxes: Mailbox[]
}

const memoryStore = new Map<string, MailboxSession>()
const memoryAddressIndex = new Map<string, { visitorId: string; mailboxId: string }>()

function storagePath(visitorId: string) {
  return `${STORAGE_PREFIX}${visitorId}.json`
}

function defaultSession(): MailboxSession {
  return { mailboxes: [] }
}

export async function readMailboxSession(visitorId: string): Promise<MailboxSession> {
  try {
    const blob = await get(storagePath(visitorId), { access: 'private', useCache: false })
    if (blob?.statusCode === 200 && blob.stream) {
      const parsed = JSON.parse(await new Response(blob.stream).text()) as MailboxSession
      if (parsed && Array.isArray(parsed.mailboxes)) return parsed
    }
  } catch {
    // Preview and local development can use the process-local fallback.
  }
  return memoryStore.get(visitorId) ?? defaultSession()
}

export async function writeMailboxSession(visitorId: string, session: MailboxSession) {
  memoryStore.set(visitorId, session)
  try {
    await put(storagePath(visitorId), JSON.stringify(session), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 0,
      contentType: 'application/json; charset=utf-8',
    })
  } catch {
    // The in-memory fallback keeps Preview functional when Blob is not configured.
  }
}

type MailboxAddressIndex = Record<string, { visitorId: string; mailboxId: string }>

async function readAddressIndex(): Promise<MailboxAddressIndex> {
  try {
    const blob = await get(ADDRESS_INDEX_PATH, { access: 'private', useCache: false })
    if (blob?.statusCode === 200 && blob.stream) {
      const parsed = JSON.parse(await new Response(blob.stream).text()) as MailboxAddressIndex
      if (parsed && typeof parsed === 'object') return parsed
    }
  } catch {
    // Preview and local development can use the process-local fallback.
  }
  return Object.fromEntries(memoryAddressIndex)
}

async function writeAddressIndex(index: MailboxAddressIndex) {
  for (const [address, value] of Object.entries(index)) memoryAddressIndex.set(address, value)
  try {
    await put(ADDRESS_INDEX_PATH, JSON.stringify(index), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 0,
      contentType: 'application/json; charset=utf-8',
    })
  } catch {
    // The in-memory fallback keeps Preview functional when Blob is not configured.
  }
}

function normalizeAddress(address: string) {
  return address.trim().toLowerCase()
}

export async function registerMailboxAddress(visitorId: string, mailbox: Mailbox) {
  const index = await readAddressIndex()
  index[normalizeAddress(mailbox.address)] = { visitorId, mailboxId: mailbox.id }
  await writeAddressIndex(index)
}

export async function findMailboxOwner(address: string) {
  const index = await readAddressIndex()
  const normalized = normalizeAddress(address)
  if (index[normalized]) return index[normalized]

  try {
    const blobs = await list({ prefix: STORAGE_PREFIX, limit: 1000 })
    for (const blob of blobs.blobs) {
      const visitorId = blob.pathname.slice(STORAGE_PREFIX.length).replace(/\.json$/, '')
      const sessionBlob = await get(blob.pathname, { access: 'private', useCache: false })
      if (!sessionBlob?.stream) continue
      const session = JSON.parse(await new Response(sessionBlob.stream).text()) as MailboxSession
      const mailbox = session.mailboxes?.find((item) => normalizeAddress(item.address) === normalized)
      if (mailbox) {
        index[normalized] = { visitorId, mailboxId: mailbox.id }
        await writeAddressIndex(index)
        return index[normalized]
      }
    }
  } catch {
    // A missing or unavailable Blob index simply behaves like an unknown mailbox.
  }
  return null
}

export function todayStart() {
  const now = new Date()
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
}

export function usedToday(session: MailboxSession) {
  const start = todayStart().getTime()
  return session.mailboxes.filter((mailbox) => new Date(mailbox.createdAt).getTime() >= start).length
}

export function activeMailboxes(session: MailboxSession) {
  const now = Date.now()
  return session.mailboxes
    .filter((mailbox) => new Date(mailbox.expiresAt).getTime() > now)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export function createMailbox(): Mailbox {
  const words = ['quiet', 'lumen', 'orbit', 'pixel', 'fresh', 'nova', 'drift', 'moss', 'echo', 'mint']
  const alphabet = 'abcdefghijklmnopqrstuvwxyz'
  const word = words[Math.floor(Math.random() * words.length)]
  const letters = Array.from({ length: 5 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')
  const localPart = `${word}.${letters}${Math.floor(100 + Math.random() * 900)}`
  const createdAt = new Date()
  return {
    id: crypto.randomUUID(),
    address: `${localPart}@${MAIL_DOMAIN}`,
    localPart,
    domain: MAIL_DOMAIN,
    createdAt: createdAt.toISOString(),
    expiresAt: new Date(createdAt.getTime() + MAILBOX_LIFETIME_MS).toISOString(),
    messages: [],
  }
}

export function publicMailbox(mailbox: Mailbox) {
  const unreadCount = mailbox.messages.filter((message) => !message.isRead).length
  return {
    id: mailbox.id,
    address: mailbox.address,
    localPart: mailbox.localPart,
    domain: mailbox.domain,
    createdAt: mailbox.createdAt,
    expiresAt: mailbox.expiresAt,
    unreadCount,
  }
}
