import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { CopyCode } from '@/components/copy-code'
import { ScriptsShell } from '@/components/scripts-shell'
import { GATE_MIN_SECONDS, checkGateToken, gateCookieName } from '@/lib/scripts-gate'
import { getScript, getScriptCode, isValidScriptSlug } from '@/lib/scripts-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type ScriptPageProps = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: ScriptPageProps): Promise<Metadata> {
  const { slug } = await params
  try {
    const script = isValidScriptSlug(slug) ? await getScript(slug) : null
    if (!script) return { title: 'Script not found — Ayra Scripts' }
    const label = script.game ? `${script.title} (${script.game})` : script.title
    const description = script.description || `Copy the ${label} Roblox script from Ayra Scripts.`
    return {
      title: `${label} Roblox Script | Ayra Scripts`,
      description,
      keywords: [`${script.title} script`, script.game ? `${script.game} script` : 'Roblox script', 'Roblox scripts', 'rblx scripts'],
      alternates: { canonical: `https://scripts.ayrabot.fun/s/${script.slug}` },
      openGraph: { type: 'article', url: `https://scripts.ayrabot.fun/s/${script.slug}`, siteName: 'Ayra Scripts', title: `${label} Roblox Script`, description },
      twitter: { card: 'summary', title: `${label} Roblox Script`, description },
    }
  } catch {
    return { title: 'Ayra Scripts' }
  }
}

export default async function ScriptPage({ params }: ScriptPageProps) {
  const { slug } = await params
  if (!isValidScriptSlug(slug)) notFound()

  let script
  try {
    script = await getScript(slug)
  } catch {
    return (
      <ScriptsShell>
        <p className="scripts-empty">This script is temporarily unavailable. Please try again in a moment.</p>
      </ScriptsShell>
    )
  }
  if (!script) notFound()

  let gate: 'unlocked' | 'too-early' | 'locked' = 'unlocked'
  if (script.lootlabsUrl) {
    const cookieStore = await cookies()
    gate = checkGateToken(script.slug, cookieStore.get(gateCookieName(script.slug))?.value)
  }

  const code = gate === 'unlocked' ? await getScriptCode(script.slug, true) : null

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: script.title,
    description: script.description || undefined,
    about: script.game || 'Roblox',
    url: `https://scripts.ayrabot.fun/s/${script.slug}`,
    datePublished: script.createdAt,
    dateModified: script.updatedAt,
    isPartOf: { '@type': 'WebSite', name: 'Ayra Scripts', url: 'https://scripts.ayrabot.fun/' },
  }

  return (
    <ScriptsShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <a className="scripts-back" href="/">← All scripts</a>
      <article className="scripts-detail">
        <div className="scripts-card-top">
          {script.game ? <span className="scripts-tag">{script.game}</span> : <span />}
          <span className="scripts-tag scripts-tag--quiet">{script.lootlabsUrl ? 'Key link' : 'Free'}</span>
        </div>
        <h1>{script.title}</h1>
        {script.description && <p className="scripts-detail-copy">{script.description}</p>}

        {gate === 'unlocked' && code !== null && <CopyCode code={code} />}
        {gate === 'unlocked' && code === null && (
          <p className="scripts-empty">The script code could not be loaded. Please try again in a moment.</p>
        )}

        {gate !== 'unlocked' && (
          <div className="scripts-lock">
            <h2>{gate === 'too-early' ? 'Almost there' : 'Unlock this script'}</h2>
            <p>
              {gate === 'too-early'
                ? `We couldn’t confirm that you finished the steps (this takes at least ${GATE_MIN_SECONDS} seconds). Complete the key link, then you’ll land back here with the script.`
                : 'Complete the short key link and you’ll be sent straight back here to copy the script. It stays unlocked on this browser for a few hours.'}
            </p>
            <a className="glass-button glass-button--primary" href={`/api/scripts/${script.slug}/start`} rel="nofollow">
              {gate === 'too-early' ? 'Start again' : 'Get script'}
            </a>
          </div>
        )}
      </article>
    </ScriptsShell>
  )
}
