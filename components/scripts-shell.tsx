import Image from 'next/image'
import type { ReactNode } from 'react'

export function ScriptsShell({ children }: { children: ReactNode }) {
  return (
    <div className="scripts-shell">
      <header className="scripts-header">
        <a className="brand" href="/" aria-label="Ayra Scripts home">
          <Image src="/bot-icon.png" alt="" width={36} height={36} className="brand-icon" priority />
          <span className="brand-name">AYRA<span className="brand-period">.</span>SCRIPTS</span>
        </a>
        <a className="glass-button glass-button--small glass-button--quiet" href="https://www.ayrabot.fun/">Ayra bot</a>
      </header>
      <main className="scripts-main">{children}</main>
      <footer className="scripts-footer">
        <p>
          Scripts are provided as-is and run at your own risk. Always read a script before you run it.
          Ayra Scripts is not affiliated with or endorsed by Roblox Corporation.
        </p>
        <p><a href="https://policy.ayrabot.fun/">Privacy</a> · <a href="https://terms.ayrabot.fun/">Terms</a> · <a href="https://cookies.ayrabot.fun/">Cookies</a></p>
      </footer>
    </div>
  )
}
