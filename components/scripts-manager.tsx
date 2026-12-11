'use client'

import { FormEvent, useState } from 'react'
import { POPULAR_GAMES } from '@/lib/popular-games'
import type { ScriptMeta } from '@/lib/scripts-store'

type ApiResponse = { script?: ScriptMeta; code?: string; error?: string }

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
}

export function ScriptsManager({ initialScripts }: { initialScripts: ScriptMeta[] }) {
  const [scripts, setScripts] = useState(initialScripts)
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [game, setGame] = useState('')
  const [lootlabsUrl, setLootlabsUrl] = useState('')
  const [description, setDescription] = useState('')
  const [code, setCode] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const gameOptions = [...new Set([...scripts.map((item) => item.game).filter(Boolean), ...POPULAR_GAMES])]

  function resetForm(keepGame = '') {
    setTitle('')
    setSlug('')
    setSlugTouched(false)
    setGame(keepGame)
    setLootlabsUrl('')
    setDescription('')
    setCode('')
    setEditing(null)
  }

  function changeTitle(value: string) {
    setTitle(value)
    if (!editing && !slugTouched) setSlug(slugify(value))
  }

  async function startEdit(script: ScriptMeta) {
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/scripts/${encodeURIComponent(script.slug)}`, { credentials: 'same-origin' })
      const result = await response.json() as ApiResponse
      if (!response.ok) throw new Error(result.error ?? 'Unable to load this script.')
      setTitle(script.title)
      setSlug(script.slug)
      setSlugTouched(true)
      setGame(script.game)
      setLootlabsUrl(script.lootlabsUrl)
      setDescription(script.description)
      setCode(result.code ?? '')
      setEditing(script.slug)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load this script.')
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')

    try {
      const response = await fetch(editing ? `/api/scripts/${encodeURIComponent(editing)}` : '/api/scripts', {
        method: editing ? 'PATCH' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, title, game, description, lootlabsUrl, code }),
      })
      const result = await response.json() as ApiResponse
      if (!response.ok || !result.script) throw new Error(result.error ?? 'Unable to save this script.')

      if (editing) {
        setScripts((current) => current.map((item) => item.slug === editing ? result.script! : item))
        setMessage('Script updated.')
      } else {
        setScripts((current) => [result.script!, ...current])
        setMessage('Script published. The game is kept so you can add the next one quickly.')
      }
      resetForm(editing ? '' : game)
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Unable to save this script.')
    } finally {
      setBusy(false)
    }
  }

  async function deleteScript(script: ScriptMeta) {
    if (!window.confirm(`Delete “${script.title}”? Its page will stop working.`)) return
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/scripts/${encodeURIComponent(script.slug)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      const result = await response.json() as ApiResponse
      if (!response.ok) throw new Error(result.error ?? 'Unable to delete this script.')
      setScripts((current) => current.filter((item) => item.slug !== script.slug))
      if (editing === script.slug) resetForm()
      setMessage('Script deleted.')
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete this script.')
    }
  }

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Link copied.')
      setError('')
    } catch {
      setError('Could not copy the link. Select and copy it instead.')
    }
  }

  async function logout() {
    const response = await fetch('/api/auth/discord/logout', { method: 'POST', credentials: 'same-origin' })
    if (response.ok) window.location.assign('/admin/login')
    else setError('Could not sign out. Please refresh and try again.')
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <a className="admin-brand" href="/">
          <span className="admin-brand-mark">A</span>
          <span>Ayra <small>SCRIPTS</small></span>
        </a>
        <div className="admin-header-actions">
          <a className="admin-logout" href="/admin/redirects">Redirects</a>
          <button className="admin-logout" type="button" onClick={logout}>Sign out</button>
        </div>
      </header>

      <div className="admin-content">
        <div className="admin-heading">
          <p className="eyebrow">OWNER DASHBOARD</p>
          <h1>Scripts</h1>
          <p>Upload Roblox scripts for scripts.ayrabot.fun. Add a Lootlabs link to put a key gate in front of a script, or leave it empty to share it for free.</p>
        </div>

        <section className="admin-panel admin-create-panel">
          <div className="admin-panel-heading">
            <div>
              <p className="eyebrow">{editing ? 'EDITING' : 'NEW SCRIPT'}</p>
              <h2>{editing ? 'Edit script' : 'Upload a script'}</h2>
            </div>
            {editing && <button className="admin-text-button" type="button" onClick={() => resetForm()}>Cancel edit</button>}
          </div>
          <form className="admin-form admin-form--stacked" onSubmit={submit}>
            <div className="admin-form-row">
              <label>
                <span>Title</span>
                <input maxLength={80} placeholder="Blox Fruits auto farm" required value={title} onChange={(event) => changeTitle(event.target.value)} />
              </label>
              <label>
                <span>Link name</span>
                <input
                  autoComplete="off"
                  disabled={Boolean(editing)}
                  maxLength={40}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  placeholder="blox-fruits-auto-farm"
                  required
                  value={slug}
                  onChange={(event) => { setSlug(event.target.value); setSlugTouched(true) }}
                />
                <small>scripts.ayrabot.fun/s/{slug || 'link-name'}</small>
              </label>
              <label>
                <span>Game</span>
                <input list="game-options" maxLength={60} placeholder="Pick or type a game" value={game} onChange={(event) => setGame(event.target.value)} />
                <datalist id="game-options">
                  {gameOptions.map((name) => <option key={name} value={name} />)}
                </datalist>
              </label>
            </div>
            <label>
              <span>Lootlabs link (optional)</span>
              <input
                autoComplete="off"
                inputMode="url"
                placeholder="https://loot-link.com/s?xxxxx"
                type="url"
                value={lootlabsUrl}
                onChange={(event) => setLootlabsUrl(event.target.value)}
              />
              <small>Set this Lootlabs link’s destination to https://scripts.ayrabot.fun/s/{slug || 'link-name'}. Leave empty for a free script.</small>
            </label>
            <label>
              <span>Description</span>
              <input maxLength={500} placeholder="What the script does, supported executors, features…" value={description} onChange={(event) => setDescription(event.target.value)} />
            </label>
            <label>
              <span>Script code</span>
              <textarea
                className="admin-code-input"
                placeholder={'-- paste your Lua script here'}
                required
                rows={12}
                spellCheck={false}
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
            </label>
            <button className="glass-button glass-button--primary admin-submit" disabled={busy} type="submit">
              {busy ? 'Saving…' : editing ? 'Save changes' : 'Publish script'}
            </button>
          </form>
          {error && <p className="admin-message admin-message--error" role="alert">{error}</p>}
          {message && <p className="admin-message" role="status">{message}</p>}
        </section>

        <section className="admin-links-section">
          <div className="admin-list-heading">
            <div>
              <p className="eyebrow">LIBRARY</p>
              <h2>Your scripts <span>{scripts.length}</span></h2>
            </div>
          </div>
          <div className="admin-link-list">
            {scripts.map((script) => {
              const url = `https://scripts.ayrabot.fun/s/${script.slug}`
              return (
                <article className="admin-link-row" key={script.slug}>
                  <div className="admin-link-main">
                    <div className="admin-link-title">
                      {script.game && <span className="admin-link-type">{script.game.toUpperCase()}</span>}
                      <span className="admin-link-system">{script.lootlabsUrl ? 'LOOTLABS' : 'FREE'}</span>
                    </div>
                    <a className="admin-link-url" href={url} target="_blank" rel="noreferrer">{script.title}</a>
                    <span className="admin-link-destination">{url}</span>
                  </div>
                  <div className="admin-link-actions">
                    <button type="button" onClick={() => void copyLink(url)}>Copy link</button>
                    <button type="button" onClick={() => void startEdit(script)}>Edit</button>
                    <button className="admin-delete-button" type="button" onClick={() => void deleteScript(script)}>Delete</button>
                  </div>
                </article>
              )
            })}
            {scripts.length === 0 && <p className="admin-empty">No scripts yet. Publish your first one above.</p>}
          </div>
        </section>
      </div>
    </main>
  )
}
