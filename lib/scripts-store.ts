import 'server-only'

import { del, get, put } from '@vercel/blob'

export type ScriptMeta = {
  slug: string
  title: string
  game: string
  description: string
  lootlabsUrl: string
  createdAt: string
  updatedAt: string
}

export type ScriptDraft = Omit<ScriptMeta, 'createdAt' | 'updatedAt'> & { code: string }

export const SCRIPTS_ORIGIN = 'https://scripts.ayrabot.fun'

const INDEX_PATH = 'scripts-hub/index.json'
const MAX_SCRIPTS = 500
const MAX_CODE_LENGTH = 200_000

const codePath = (slug: string) => `scripts-hub/code/${slug}.lua`

export function isValidScriptSlug(value: unknown): value is string {
  return typeof value === 'string' &&
    value.length >= 2 && value.length <= 40 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
}

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function parseIndex(value: unknown): ScriptMeta[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const valid: ScriptMeta[] = []

  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const entry = item as Record<string, unknown>
    if (
      !isValidScriptSlug(entry.slug) ||
      typeof entry.title !== 'string' ||
      typeof entry.game !== 'string' ||
      typeof entry.description !== 'string' ||
      typeof entry.lootlabsUrl !== 'string' ||
      typeof entry.createdAt !== 'string' ||
      typeof entry.updatedAt !== 'string' ||
      seen.has(entry.slug)
    ) continue

    seen.add(entry.slug)
    valid.push({
      slug: entry.slug,
      title: entry.title,
      game: entry.game,
      description: entry.description,
      lootlabsUrl: entry.lootlabsUrl,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    })
  }

  return valid.slice(0, MAX_SCRIPTS)
}

async function readText(path: string, fresh: boolean) {
  const blob = await get(path, { access: 'private', useCache: !fresh })
  if (!blob || blob.statusCode !== 200 || !blob.stream) return null
  return new Response(blob.stream).text()
}

async function readIndex(fresh = false): Promise<ScriptMeta[]> {
  const contents = await readText(INDEX_PATH, fresh)
  if (contents === null) return []

  try {
    return parseIndex(JSON.parse(contents))
  } catch {
    throw new Error('The private script store could not be read')
  }
}

async function writeIndex(scripts: ScriptMeta[]) {
  await put(INDEX_PATH, JSON.stringify(scripts), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
    contentType: 'application/json; charset=utf-8',
  })
}

async function writeCode(slug: string, code: string) {
  await put(codePath(slug), code, {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
    contentType: 'text/plain; charset=utf-8',
  })
}

export function normalizeScriptDraft(input: unknown): ScriptDraft {
  if (!input || typeof input !== 'object') throw new Error('Enter a title and the script code.')
  const draft = input as Record<string, unknown>
  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

  const slug = text(draft.slug)
  const title = text(draft.title)
  const game = text(draft.game)
  const description = text(draft.description)
  const lootlabsUrl = text(draft.lootlabsUrl)
  const code = typeof draft.code === 'string' ? draft.code.replace(/\r\n/g, '\n').trim() : ''

  if (!isValidScriptSlug(slug)) {
    throw new Error('Use 2–40 lowercase letters or numbers, separated by single hyphens, for the link name.')
  }
  if (title.length < 2 || title.length > 80) throw new Error('Enter a title between 2 and 80 characters.')
  if (game.length > 60) throw new Error('Use a game name of 60 characters or fewer.')
  if (description.length > 500) throw new Error('Use a description of 500 characters or fewer.')
  if (lootlabsUrl && (lootlabsUrl.length > 500 || !isHttpsUrl(lootlabsUrl))) {
    throw new Error('Use a valid HTTPS Lootlabs link, or leave it empty for a free script.')
  }
  if (!code) throw new Error('Enter the script code.')
  if (code.length > MAX_CODE_LENGTH) throw new Error(`Use script code of ${MAX_CODE_LENGTH.toLocaleString('en-US')} characters or fewer.`)

  return { slug, title, game, description, lootlabsUrl, code }
}

export async function listScripts(fresh = false) {
  const scripts = await readIndex(fresh)
  return scripts.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function getScript(slug: string, fresh = false) {
  if (!isValidScriptSlug(slug)) return null
  const scripts = await readIndex(fresh)
  return scripts.find((item) => item.slug === slug) ?? null
}

export async function getScriptCode(slug: string, fresh = false) {
  if (!isValidScriptSlug(slug)) return null
  return readText(codePath(slug), fresh)
}

export async function createScript(input: unknown) {
  const { code, ...meta } = normalizeScriptDraft(input)
  const scripts = await readIndex(true)
  if (scripts.some((item) => item.slug === meta.slug)) throw new Error('That link name is already in use.')
  if (scripts.length >= MAX_SCRIPTS) throw new Error(`The script limit of ${MAX_SCRIPTS} has been reached.`)

  const now = new Date().toISOString()
  const created: ScriptMeta = { ...meta, createdAt: now, updatedAt: now }
  await writeCode(created.slug, code)
  await writeIndex([...scripts, created])
  return created
}

export async function updateScript(originalSlug: string, input: unknown) {
  const { code, ...meta } = normalizeScriptDraft(input)
  if (meta.slug !== originalSlug) throw new Error('The link name cannot be changed after a script is created.')

  const scripts = await readIndex(true)
  const index = scripts.findIndex((item) => item.slug === originalSlug)
  if (index < 0) return null

  const updated: ScriptMeta = { ...meta, createdAt: scripts[index].createdAt, updatedAt: new Date().toISOString() }
  await writeCode(updated.slug, code)
  const next = [...scripts]
  next[index] = updated
  await writeIndex(next)
  return updated
}

export async function deleteScript(slug: string) {
  const scripts = await readIndex(true)
  const next = scripts.filter((item) => item.slug !== slug)
  if (next.length === scripts.length) return false

  await writeIndex(next)
  try {
    await del(codePath(slug))
  } catch {
    // The script is already unlisted; a leftover private blob is harmless.
  }
  return true
}
