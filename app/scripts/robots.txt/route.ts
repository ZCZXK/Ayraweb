import { SCRIPTS_ORIGIN } from '@/lib/scripts-store'

export const runtime = 'nodejs'

export function GET() {
  const body = ['User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /api', '', `Sitemap: ${SCRIPTS_ORIGIN}/sitemap.xml`, ''].join('\n')
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, s-maxage=86400' } })
}
