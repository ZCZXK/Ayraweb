'use client'

import { useMemo, useState } from 'react'

export type PublicScript = {
  slug: string
  title: string
  game: string
  gameSlug: string
  description: string
  gated: boolean
  updatedAt: string
}

const SECTION_PREVIEW = 6

function ScriptCard({ script }: { script: PublicScript }) {
  return (
    <a className="scripts-card" href={`/s/${script.slug}`}>
      <div className="scripts-card-top">
        {script.game ? <span className="scripts-tag">{script.game}</span> : <span />}
        <span className="scripts-tag scripts-tag--quiet">{script.gated ? 'Key link' : 'Free'}</span>
      </div>
      <h2>{script.title}</h2>
      {script.description && <p>{script.description}</p>}
      <span className="scripts-card-cta">View script →</span>
    </a>
  )
}

export function ScriptsBrowser({ scripts, flat = false }: { scripts: PublicScript[]; flat?: boolean }) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()

  const visible = useMemo(() => {
    if (!needle) return scripts
    return scripts.filter((script) =>
      `${script.title} ${script.game} ${script.description}`.toLowerCase().includes(needle))
  }, [needle, scripts])

  const games = useMemo(() => {
    const byGame = new Map<string, { name: string; slug: string; scripts: PublicScript[] }>()
    for (const script of scripts) {
      if (!script.gameSlug) continue
      const group = byGame.get(script.gameSlug) ?? { name: script.game, slug: script.gameSlug, scripts: [] }
      group.scripts.push(script)
      byGame.set(script.gameSlug, group)
    }
    return [...byGame.values()].sort((a, b) => b.scripts.length - a.scripts.length || a.name.localeCompare(b.name))
  }, [scripts])

  const ungrouped = useMemo(() => scripts.filter((script) => !script.gameSlug), [scripts])
  const sectioned = !flat && !needle && games.length > 0

  return (
    <>
      <label className="scripts-search">
        <span className="sr-only">Search scripts</span>
        <input
          autoComplete="off"
          placeholder="Search by script or game…"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      {!flat && games.length > 0 && (
        <nav className="scripts-games" aria-label="Browse Roblox scripts by game">
          {games.map((game) => (
            <a className="scripts-game-chip" href={`/g/${game.slug}`} key={game.slug}>
              {game.name}<span>{game.scripts.length}</span>
            </a>
          ))}
        </nav>
      )}

      {sectioned ? (
        <>
          {games.map((game) => (
            <section className="scripts-section" key={game.slug}>
              <div className="scripts-section-heading">
                <h2>{game.name} scripts</h2>
                <a href={`/g/${game.slug}`}>View all {game.scripts.length} →</a>
              </div>
              <div className="scripts-grid">
                {game.scripts.slice(0, SECTION_PREVIEW).map((script) => <ScriptCard script={script} key={script.slug} />)}
              </div>
            </section>
          ))}
          {ungrouped.length > 0 && (
            <section className="scripts-section">
              <div className="scripts-section-heading"><h2>More scripts</h2></div>
              <div className="scripts-grid">
                {ungrouped.map((script) => <ScriptCard script={script} key={script.slug} />)}
              </div>
            </section>
          )}
        </>
      ) : (
        <div className="scripts-grid">
          {visible.map((script) => <ScriptCard script={script} key={script.slug} />)}
        </div>
      )}

      {visible.length === 0 && (
        <p className="scripts-empty">
          {scripts.length === 0 ? 'No scripts have been uploaded yet. Check back soon.' : 'No scripts match your search.'}
        </p>
      )}
    </>
  )
}
