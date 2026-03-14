import type { AiConfig } from '../types'

export async function callOpenAi(
  config: AiConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const baseUrl = config.baseUrl.replace(/\/+$/, '')
  // Support both /v1/chat/completions and base URLs that already include the path
  const url = baseUrl.includes('/chat/completions')
    ? baseUrl
    : `${baseUrl}/v1/chat/completions`

  const payload = JSON.stringify({
    model: config.model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.3,
    max_tokens: 8192
  })

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Authorization': `Bearer ${config.apiKey}`
    },
    body: new TextEncoder().encode(payload)
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`OpenAI API error (${response.status}): ${errorText}`)
  }

  const data = await response.json()
  return data.choices?.[0]?.message?.content || ''
}
