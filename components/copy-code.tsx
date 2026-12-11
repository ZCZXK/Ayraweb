'use client'

import { useState } from 'react'

export function CopyCode({ code }: { code: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setState('copied')
    } catch {
      setState('failed')
    }
    window.setTimeout(() => setState('idle'), 2200)
  }

  return (
    <div className="scripts-code">
      <div className="scripts-code-bar">
        <span>script.lua</span>
        <button className="glass-button glass-button--small glass-button--primary" type="button" onClick={() => void copy()}>
          {state === 'copied' ? 'Copied!' : state === 'failed' ? 'Press Ctrl+C to copy' : 'Copy script'}
        </button>
      </div>
      <pre tabIndex={0}><code>{code}</code></pre>
    </div>
  )
}
