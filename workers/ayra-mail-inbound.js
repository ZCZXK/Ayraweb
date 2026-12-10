const API_URL = 'https://ayramail.ayrabot.fun/api/mailbox/inbound'

function header(raw, name) {
  const wanted = `${name.toLowerCase()}:`
  const line = raw.split(String.fromCharCode(10)).find((item) => item.toLowerCase().startsWith(wanted))
  return line ? line.slice(wanted.length).trim() : ''
}

function address(value) {
  const start = value.indexOf('<')
  const end = value.indexOf('>')
  return start >= 0 && end > start ? value.slice(start + 1, end).trim() : value.trim()
}

export default {
  async email(message, env) {
    if (!message.to.toLowerCase().endsWith('@ayramail.ayrabot.fun')) {
      message.setReject('No Ayra Mail route')
      return
    }

    const raw = await new Response(message.raw).text()
    const newline = String.fromCharCode(10)
    const normalized = raw.replaceAll(String.fromCharCode(13) + newline, newline).replaceAll(String.fromCharCode(13), newline)
    const separator = normalized.indexOf(newline + newline)
    const rawHeaders = separator >= 0 ? normalized.slice(0, separator) : normalized
    const rawBody = separator >= 0 ? normalized.slice(separator + 2) : ''
    const fromHeader = header(rawHeaders, 'From')
    const displayName = fromHeader.indexOf('<') >= 0
      ? fromHeader.slice(0, fromHeader.indexOf('<')).trim().replace(/^['"]|['"]$/g, '')
      : ''

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.MAIL_INBOUND_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipient: message.to,
        senderAddress: address(message.from),
        senderName: displayName,
        subject: message.headers.get('subject') || header(rawHeaders, 'Subject') || '(no subject)',
        body: rawBody.slice(0, 100000),
        receivedAt: new Date().toISOString(),
      }),
    })

    if (!response.ok) message.setReject('Ayra Mail intake unavailable')
  },
}
