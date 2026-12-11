'use client'

import { useMemo, useState } from 'react'

export type PublicScript = {
  slug: string
  title: string
  game: string
  description: string
  gated: boolean
  updatedAt: string
}

export function ScriptsBrowser({ scripts }: { scripts: PublicScript[] }) {
  const [query, setQuery] = useState('')
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return scripts
    return scripts.filter((script) =>
      `${script.title} ${script.game} ${script.description}`.toLowerCase().includes(needle))
  }, [query, scripts])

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

      <div className="scripts-grid">
        {visible.map((script) => (
          <a className="scripts-card" href={`/s/${script.slug}`} key={script.slug}>
            <div className="scripts-card-top">
              {script.game ? <span className="scripts-tag">{script.game}</span> : <span />}
              <span className="scripts-tag scripts-tag--quiet">{script.gated ? 'Key link' : 'Free'}</span>
            </div>
            <h2>{script.title}</h2>
            {script.description && <p>{script.description}</p>}
            <span className="scripts-card-cta">View script →</span>
          </a>
        ))}
      </div>

      {visible.length === 0 && (
        <p className="scripts-empty">
          {scripts.length === 0 ? 'No scripts have been uploaded yet. Check back soon.' : 'No scripts match your search.'}
        </p>
      )}
    </>
  )
}
