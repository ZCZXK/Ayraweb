import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ScriptsManager } from '@/components/scripts-manager'
import { getAdminSession } from '@/lib/auth'
import { listScripts } from '@/lib/scripts-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Script manager — Ayra',
  robots: { index: false, follow: false, noarchive: true },
}

export default async function ScriptManagerPage() {
  if (!await getAdminSession()) redirect('/admin/login')
  const scripts = await listScripts(true)
  return <ScriptsManager initialScripts={scripts} />
}
