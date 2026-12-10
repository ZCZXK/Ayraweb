import type { Metadata } from 'next'
import MailClient from './mail-client'

export const metadata: Metadata = {
  title: 'Ayra Mail · Fresh address, zero baggage.',
  description: 'Generate a disposable email address with Ayra. No account, no noise, and two fresh inboxes per day.',
  alternates: { canonical: 'https://ayramail.ayrabot.fun/' },
  openGraph: {
    type: 'website',
    url: 'https://ayramail.ayrabot.fun/',
    siteName: 'Ayra Mail',
    title: 'Ayra Mail · Fresh address, zero baggage.',
    description: 'Disposable email addresses for signups, previews, and anything that should not follow you home.',
  },
}

export default function MailPage() {
  return <MailClient />
}
