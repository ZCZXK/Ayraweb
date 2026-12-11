import type { Metadata } from 'next'
import { ScriptsBrowser, type PublicScript } from '@/components/scripts-browser'
import { ScriptsShell } from '@/components/scripts-shell'
import { gameSlug } from '@/lib/game-slug'
import { listScripts } from '@/lib/scripts-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const TITLE = 'Roblox Scripts — Free Roblox Script Hub for Popular Games | Ayra Scripts'
const DESCRIPTION = 'Find and copy Roblox scripts for your favorite Roblox games. Ayra Scripts is a Roblox script hub with new scripts added regularly — search by game and copy in one click.'

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: ['Roblox scripts', 'Roblox script', 'rblx scripts', 'Roblox game scripts', 'Roblox script hub', 'Roblox Lua scripts'],
  alternates: { canonical: 'https://scripts.ayrabot.fun/' },
  openGraph: { type: 'website', url: 'https://scripts.ayrabot.fun/', siteName: 'Ayra Scripts', title: TITLE, description: DESCRIPTION },
  twitter: { card: 'summary', title: TITLE, description: DESCRIPTION },
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
}

export default async function ScriptsPage() {
  let scripts: PublicScript[] = []
  let unavailable = false

  try {
    scripts = (await listScripts()).map((script) => ({
      slug: script.slug,
      title: script.title,
      game: script.game,
      gameSlug: gameSlug(script.game),
      description: script.description,
      gated: Boolean(script.lootlabsUrl),
      updatedAt: script.updatedAt,
    }))
  } catch {
    unavailable = true
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: 'Ayra Scripts',
        url: 'https://scripts.ayrabot.fun/',
        description: DESCRIPTION,
      },
      {
        '@type': 'ItemList',
        name: 'Roblox scripts',
        itemListElement: scripts.slice(0, 50).map((script, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: script.title,
          url: `https://scripts.ayrabot.fun/s/${script.slug}`,
        })),
      },
    ],
  }

  return (
    <ScriptsShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <section className="scripts-hero">
        <p className="eyebrow"><span className="eyebrow-line" />ROBLOX SCRIPT HUB</p>
        <h1>Roblox Scripts</h1>
        <p>Find Roblox scripts for your favorite Roblox games. Pick a script, unlock it, and copy it. New scripts are added regularly.</p>
      </section>
      {unavailable
        ? <p className="scripts-empty">Scripts are temporarily unavailable. Please try again in a moment.</p>
        : <ScriptsBrowser scripts={scripts} />}
    </ScriptsShell>
  )
}
