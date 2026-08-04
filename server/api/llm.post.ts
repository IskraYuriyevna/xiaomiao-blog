// server/api/llm.post.ts
import { defineEventHandler, readBody, createError, setResponseHeader } from 'h3'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { text, settings, systemPrompt } = body

  if (!text || !settings?.apiKey) {
    throw createError({ statusCode: 400, statusMessage: '缺少 text 或 apiKey' })
  }

  const url = settings.baseUrl.replace(/\/$/, '')
  const controller = new AbortController()
  
  event.node.req.on('close', () => {
    if (!event.node.res.writableEnded) controller.abort()
  })
  
  try {
    let response: Response
    
    if (settings.provider === 'openai') {
      response = await fetch(`${url}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${settings.apiKey}` },
        body: JSON.stringify({
          model: settings.model || 'gpt-4o-mini', temperature: 0,
          messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: text }],
          stream: true
        }),
        signal: controller.signal
      })
    } else if (settings.provider === 'anthropic') {
      const isThinkingModel = settings.model && settings.model.includes('3-7')
      const anthropicBody: any = {
        model: settings.model || 'claude-3-7-sonnet-20250219',
        max_tokens: 10000, system: systemPrompt,
        messages: [{ role: 'user', content: text }], stream: true
      }
      if (isThinkingModel) {
        anthropicBody.thinking = { type: "enabled", budget_tokens: 5000 }
      } else {
        anthropicBody.temperature = 0 
      }
      response = await fetch(`${url}/messages`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 'x-api-key': settings.apiKey, 
          'anthropic-version': '2023-06-01' 
        },
        body: JSON.stringify(anthropicBody),
        signal: controller.signal
      })
    } else {
      throw new Error('不支持的 API 协议')
    }

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}))
      throw new Error(errData.error?.message || `API 请求失败: ${response.status}`)
    }

    // 🔑 关键修改：改为 NDJSON 格式，方便前端区分思考过程和正文
    setResponseHeader(event, 'Content-Type', 'application/x-ndjson; charset=utf-8')
    setResponseHeader(event, 'Cache-Control', 'no-cache')
    setResponseHeader(event, 'Connection', 'keep-alive')

    const reader = response.body!.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const t = line.trim()
        if (!t.startsWith('data:')) continue
        const data = t.slice(5).trim()
        if (data === '[DONE]') continue

        try {
          const json = JSON.parse(data)
          let textChunk = ''
          let chunkType = 'text' // 默认是正文
          
          if (settings.provider === 'openai') {
            if (json.choices?.[0]?.delta?.reasoning_content) {
              textChunk = json.choices[0].delta.reasoning_content
              chunkType = 'thinking'
            } else if (json.choices?.[0]?.delta?.content) {
              textChunk = json.choices[0].delta.content
            }
          } else {
            if (json.type === 'content_block_delta') {
              if (json.delta?.thinking) {
                textChunk = json.delta.thinking
                chunkType = 'thinking'
              } else if (json.delta?.text) {
                textChunk = json.delta.text
              }
            }
          }

          if (textChunk) {
            // 🔑 关键修改：以 JSON 行格式写入，带上类型标签
            const payload = JSON.stringify({ t: chunkType, c: textChunk }) + '\n'
            event.node.res.write(payload)
          }
        } catch (e) {}
      }
    }
    event.node.res.end()
    
  } catch (error: any) {
    if (error.name === 'AbortError') {
      if (!event.node.res.headersSent) throw createError({ statusCode: 499, statusMessage: '客户端已取消请求' })
      event.node.res.end()
      return
    }
    if (!event.node.res.headersSent) throw createError({ statusCode: 500, statusMessage: error.message || '服务端请求失败' })
    event.node.res.end()
  }
})