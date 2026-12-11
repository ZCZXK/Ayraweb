import type { Metadata } from 'next'
import { ScriptsBrowser, type PublicScript } from '@/components/scripts-browser'
import { ScriptsShell } from '@/components/scripts-shell'
import { listScripts } from '@/lib/scripts-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Ayra Scripts — Roblox script hub',
  description: 'Browse and copy Roblox scripts shared by Ayra.',
  alternates: { canonical: 'https://scripts.ayrabot.fun/' },
}

export default async function ScriptsPage() {
  let scripts: PublicScript[] = []
  let unavailable = false

  try {
    scripts = (await listScripts()).map((script) => ({
      slug: script.slug,
      title: script.title,
      game: script.game,
      description: script.description,
      gated: Boolean(script.lootlabsUrl),
      updatedAt: script.updatedAt,
    }))
  } catch {
    unavailable = true
  }

  return (
    <ScriptsShell>
      <section className="scripts-hero">
        <p className="eyebrow"><span className="eyebrow-line" />ROBLOX SCRIPT HUB</p>
        <h1>Ayra Scripts</h1>
        <p>Pick a script, unlock it, and copy it. New scripts are added regularly.</p>
      </section>
      {unavailable
        ? <p className="scripts-empty">Scripts are temporarily unavailable. Please try again in a moment.</p>
        : <ScriptsBrowser scripts={scripts} />}
    </ScriptsShell>
  )
}
