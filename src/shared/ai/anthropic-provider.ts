import type { AiConfig } from '../types'

export async function callAnthropic(
  config: AiConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const baseUrl = config.baseUrl.replace(/\/+$/, '')
  const url = `${baseUrl}/v1/messages`

  const payload = JSON.stringify({
    model: config.model,
    max_tokens: 8192,
    system: systemPrompt,
    messages: [
      { role: 'user', content: userPrompt }
    ]
  })

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: new TextEncoder().encode(payload)
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Anthropic API error (${response.status}): ${errorText}`)
  }

  const data = await response.json()
  const textBlock = data.content?.find((b: any) => b.type === 'text')
  return textBlock?.text || ''
}
