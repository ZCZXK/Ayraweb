const API_URL = 'https://ayramail.ayrabot.fun/api/mailbox/inbound'

function header(raw, name) {
  const match = raw.match(new RegExp(`^${name}:\\s*(.*(?:\\n[ \\t].*)*)$`, 'im'))
  return match ? match[1].replace(/\r?\n[ \t]+/g, ' ').trim() : ''
}

function address(value) {
  const match = value.match(/<([^>]+)>/)
  return (match ? match[1] : value).trim()
}

export default {
  async email(message, env) {
    if (!message.to.toLowerCase().endsWith('@ayramail.ayrabot.fun')) {
      message.setReject('No Ayra Mail route')
      return
    }

    const raw = await new Response(message.raw).text()
    const separator = raw.search(/\r?\n\r?\n/)
    const rawHeaders = separator >= 0 ? raw.slice(0, separator) : raw
    const rawBody = separator >= 0 ? raw.slice(separator).replace(/^\r?\n\r?\n/, '') : ''
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.MAIL_INBOUND_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipient: message.to,
        senderAddress: address(message.from),
        senderName: header(rawHeaders, 'From').replace(/<[^>]+>/, '').replace(/^\s*['"]|['"]\s*$/g, '').trim(),
        subject: message.headers.get('subject') || header(rawHeaders, 'Subject') || '(no subject)',
        body: rawBody.slice(0, 100000),
        receivedAt: new Date().toISOString(),
      }),
    })

    if (!response.ok) message.setReject('Ayra Mail intake unavailable')
  },
}
