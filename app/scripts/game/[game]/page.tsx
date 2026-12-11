import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ScriptsBrowser, type PublicScript } from '@/components/scripts-browser'
import { ScriptsShell } from '@/components/scripts-shell'
import { gameSlug } from '@/lib/game-slug'
import { listScripts } from '@/lib/scripts-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type GamePageProps = { params: Promise<{ game: string }> }

async function loadGame(slug: string) {
  const scripts = (await listScripts()).filter((script) => gameSlug(script.game) === slug)
  return { name: scripts[0]?.game ?? '', scripts }
}

export async function generateMetadata({ params }: GamePageProps): Promise<Metadata> {
  const { game } = await params
  try {
    const { name, scripts } = await loadGame(game)
    if (scripts.length === 0) return { title: 'Game not found — Ayra Scripts' }
    const title = `${name} Roblox Scripts | Ayra Scripts`
    const description = `Copy ${name} Roblox scripts. ${scripts.length} ${name} script${scripts.length === 1 ? '' : 's'} available on Ayra Scripts, updated regularly.`
    return {
      title: { absolute: title },
      description,
      keywords: [`${name} script`, `${name} scripts`, `${name} Roblox script`, 'Roblox scripts', 'rblx scripts'],
      alternates: { canonical: `https://scripts.ayrabot.fun/g/${game}` },
      openGraph: { type: 'website', url: `https://scripts.ayrabot.fun/g/${game}`, siteName: 'Ayra Scripts', title, description },
      twitter: { card: 'summary', title, description },
    }
  } catch {
    return { title: 'Ayra Scripts' }
  }
}

export default async function GamePage({ params }: GamePageProps) {
  const { game } = await params
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(game)) notFound()

  let loaded
  try {
    loaded = await loadGame(game)
  } catch {
    return (
      <ScriptsShell>
        <p className="scripts-empty">Scripts are temporarily unavailable. Please try again in a moment.</p>
      </ScriptsShell>
    )
  }
  if (loaded.scripts.length === 0) notFound()

  const scripts: PublicScript[] = loaded.scripts.map((script) => ({
    slug: script.slug,
    title: script.title,
    game: script.game,
    gameSlug: game,
    description: script.description,
    gated: Boolean(script.lootlabsUrl),
    updatedAt: script.updatedAt,
  }))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${loaded.name} Roblox scripts`,
    itemListElement: scripts.slice(0, 50).map((script, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: script.title,
      url: `https://scripts.ayrabot.fun/s/${script.slug}`,
    })),
  }

  return (
    <ScriptsShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <a className="scripts-back" href="/">← All scripts</a>
      <section className="scripts-hero">
        <p className="eyebrow"><span className="eyebrow-line" />ROBLOX SCRIPTS</p>
        <h1>{loaded.name} scripts</h1>
        <p>Copy {loaded.name} Roblox scripts. Pick a script, unlock it if needed, and copy it.</p>
      </section>
      <ScriptsBrowser scripts={scripts} flat />
    </ScriptsShell>
  )
}
