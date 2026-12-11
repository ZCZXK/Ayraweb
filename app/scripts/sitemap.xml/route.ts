import { gameSlug } from '@/lib/game-slug'
import { SCRIPTS_ORIGIN, listScripts } from '@/lib/scripts-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function escapeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Served at scripts.ayrabot.fun/sitemap.xml (see proxy.ts) so Search Console can read it for that property.
export async function GET() {
  let entries = ''
  try {
    const scripts = await listScripts()
    const games = new Map<string, string>()
    for (const script of scripts) {
      const slug = gameSlug(script.game)
      if (slug && (games.get(slug) ?? '') < script.updatedAt) games.set(slug, script.updatedAt)
    }
    entries = [...games].map(([slug, updatedAt]) =>
      `<url><loc>${escapeXml(`${SCRIPTS_ORIGIN}/g/${slug}`)}</loc><lastmod>${escapeXml(updatedAt)}</lastmod></url>`).join('') +
      scripts.map((script) =>
        `<url><loc>${escapeXml(`${SCRIPTS_ORIGIN}/s/${script.slug}`)}</loc><lastmod>${escapeXml(script.updatedAt)}</lastmod></url>`).join('')
  } catch {
    // Fall back to just the home page if the store is briefly unavailable.
  }

  const xml = '<?xml version="1.0" encoding="UTF-8"?>' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    `<url><loc>${SCRIPTS_ORIGIN}/</loc></url>${entries}</urlset>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=86400',
    },
  })
}
