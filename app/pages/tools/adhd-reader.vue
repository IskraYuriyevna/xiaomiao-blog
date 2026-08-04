<script setup>
import { ref, watch, onMounted, computed } from 'vue' // 🔑 确保这里引入了 computed

// --- 状态管理 ---
const protocol = ref('openai')
const baseUrl = ref('https://api.openai.com')
const apiKey = ref('')
const model = ref('gpt-4o-mini')
const debug = ref(false)
const showSettings = ref(false)

const inputText = ref('')
const rawStream = ref('')      
const outputText = ref('')     // 🔑 仅包含正文
const currentPrompt = ref('') 
const isLoading = ref(false)
let abortController = null

// 🔑 【关键修复】：必须先定义 renderAnnotated 函数
const renderAnnotated = (text) => {
  const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const escaped = escape(text)
  let html = escaped.replace(/«(.*?)»/g, (match, p1) => `<b class="root">${p1}</b>`)
  html = html.replace(/«([^»]*)$/, (match, p1) => `<b class="root generating">${p1}</b>`)
  return html.replace(/\n/g, '<br>')
}

// 🔑 【关键修复】：现在再使用它，就不会报 is not defined 了
const outputHtml = computed(() => renderAnnotated(outputText.value))

// --- 极速版 Prompt ---
const SYSTEM_PROMPT = `Highlight ONLY key English content words (nouns, main verbs, adjectives, adverbs) by wrapping the ENTIRE word in « and ».
Ignore function words (e.g., the, a, is, to, of, and, in).
Output ONLY the annotated text. Preserve exact original spacing, punctuation, and casing.
No markdown, no code blocks, no explanations.
Example: The «quick» brown «fox» «jumps» over the «lazy» «dog».`;
// --- 持久化设置 ---
onMounted(() => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('adhd-reader-settings')
    if (saved) {
      try {
        const s = JSON.parse(saved)
        if (s.protocol) protocol.value = s.protocol
        if (s.baseUrl) baseUrl.value = s.baseUrl
        if (s.apiKey) apiKey.value = s.apiKey
        if (s.model) model.value = s.model
        if (typeof s.debug === 'boolean') debug.value = s.debug
      } catch {}
    }
  }
})

const saveSettings = () => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('adhd-reader-settings', JSON.stringify({
      protocol: protocol.value,
      baseUrl: baseUrl.value,
      apiKey: apiKey.value,
      model: model.value,
      debug: debug.value
    }))
  }
}
watch([protocol, baseUrl, apiKey, model, debug], saveSettings)

const onProtocolChange = () => {
  if (protocol.value === 'openai') {
    if (baseUrl.value.includes('anthropic')) baseUrl.value = 'https://api.openai.com'
    if (model.value.startsWith('claude')) model.value = 'gpt-4o-mini'
  } else {
    if (baseUrl.value.includes('openai')) baseUrl.value = 'https://api.anthropic.com'
    if (model.value.startsWith('gpt')) model.value = 'claude-3-7-sonnet-latest'
  }
}

// --- 请求控制 ---
const annotate = async () => {
  if (!inputText.value.trim()) return
  if (!apiKey.value) {
    alert('请先在设置中配置 API Key')
    return
  }
  
  isLoading.value = true
  rawStream.value = ''
  outputText.value = '' 
  currentPrompt.value = `[System Prompt]\n${SYSTEM_PROMPT}\n\n[User Input]\n${inputText.value}`
  abortController = new AbortController()

  try {
    const res = await fetch('/api/llm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: inputText.value,
        settings: {
          provider: protocol.value,
          baseUrl: baseUrl.value,
          apiKey: apiKey.value,
          model: model.value
        },
        systemPrompt: SYSTEM_PROMPT
      }),
      signal: abortController.signal
    })

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${await res.text()}`)
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || '' 
      
      for (const line of lines) {
        if (!line.trim()) continue
        try {
          // 解析后端传来的 NDJSON
          const json = JSON.parse(line)
          if (json.t === 'thinking') {
            rawStream.value += json.c // 思考过程只进 Debug
          } else if (json.t === 'text') {
            rawStream.value += json.c
            outputText.value += json.c // 正文进主窗口
          }
        } catch (e) {}
      }
    }
  } catch (e) {
    if (e.name === 'AbortError') {
      // 切断时保留已有内容
    } else {
      outputText.value = '' 
      rawStream.value = `请求失败: ${e.message}`
    }
  } finally {
    isLoading.value = false
    abortController = null
  }
}

const stop = () => { if (abortController) abortController.abort() }
const clearAll = () => {
  inputText.value = ''
  rawStream.value = ''
  outputText.value = '' 
  currentPrompt.value = ''
}
</script>

<template>
  <div class="app">
    <header class="topbar">
      <h1>ADHD Reader</h1>
      <button class="icon-btn" @click="showSettings = !showSettings" title="设置">⚙ 设置</button>
    </header>

    <!-- 设置面板 -->
    <div v-if="showSettings" class="settings">
      <div class="field">
        <label>协议 (Provider)</label>
        <select v-model="protocol" @change="onProtocolChange">
          <option value="openai">OpenAI</option>
          <option value="anthropic">Anthropic</option>
        </select>
      </div>
      <div class="field">
        <label>Base URL</label>
        <input v-model="baseUrl" placeholder="https://api.openai.com" />
      </div>
      <div class="field">
        <label>API Key</label>
        <input v-model="apiKey" type="password" placeholder="sk-... 或 sk-ant-..." />
      </div>
      <div class="field">
        <label>Model</label>
        <input v-model="model" placeholder="gpt-4o-mini" />
      </div>
      <div class="field row">
        <label class="check">
          <input type="checkbox" v-model="debug" />
          <span>Debug 模式 (显示完整 Prompt 与 LLM 原始流)</span>
        </label>
      </div>
    </div>

    <!-- 主工作区 -->
    <main class="main">
      <section class="pane">
        <h2>输入文本</h2>
        <textarea
          v-model="inputText"
          placeholder="在此粘贴需要阅读的文本 (支持 English, 中文, tiếng Việt 等)..."
          :disabled="isLoading"
        ></textarea>
      </section>

      <section class="pane">
        <div class="pane-header">
          <h2>标注结果</h2>
          <div class="actions">
            <button class="btn primary" :disabled="isLoading" @click="annotate">
              {{ isLoading ? '标注中...' : '开始标注' }}
            </button>
            <button class="btn danger" v-if="isLoading" @click="stop">⏹ 切断</button>
            <button class="btn" @click="clearAll" :disabled="isLoading">清空</button>
          </div>
        </div>
        
        <div
          class="output"
          v-html="outputHtml || '<span class=\'muted\'>标注后的文本将实时显示在这里...</span>'"
        ></div>

        <!-- 🚀 升级的 Debug 区域 -->
        <div v-if="debug" class="debug-panel">
          <details open>
            <summary>📥 LLM 原始流输出 (包含思考过程/标签)</summary>
            <pre class="stream-box">{{ rawStream || '(等待输出...)' }}</pre>
          </details>
          
          <details>
            <summary>📤 实际发送的完整 Prompt</summary>
            <pre class="prompt-box">{{ currentPrompt || '(尚未发送)' }}</pre>
          </details>
        </div>
      </section>
    </main>
  </div>
</template>

<style>
/* 全局深色主题重置 */
html, body { 
  background: #121212; 
  color: #e8e6e3; 
  margin: 0; 
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; 
}
</style>

<style scoped>
.app { 
  max-width: 1200px; 
  margin: 0 auto; 
  padding: 24px; 
}

/* 顶部栏 */
.topbar {
  display: flex; 
  justify-content: space-between; 
  align-items: center;
  margin-bottom: 8px;
}
.topbar h1 {
  font-size: 1.6rem; 
  margin: 0; 
  color: #ffd700; 
  letter-spacing: 0.02em;
  font-weight: 700;
}
.icon-btn {
  background: #1f1f1f; 
  border: 1px solid #333; 
  color: #e8e6e3;
  padding: 8px 16px; 
  border-radius: 6px; 
  cursor: pointer; 
  font-size: 0.95rem;
  transition: background 0.2s;
}
.icon-btn:hover { background: #2a2a2a; }

/* 设置面板 */
.settings {
  background: #1a1a1a; 
  border: 1px solid #333; 
  border-radius: 8px;
  padding: 20px; 
  margin: 16px 0;
  display: grid; 
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); 
  gap: 16px;
}
.field { display: flex; flex-direction: column; gap: 6px; }
.field label { font-size: 0.85rem; color: #9a9a9a; font-weight: 500; }
.field.row { flex-direction: row; align-items: center; padding-top: 24px; }
.field input, .field select {
  background: #0d0d0d; 
  border: 1px solid #333; 
  color: #e8e6e3;
  padding: 10px; 
  border-radius: 6px; 
  font-family: inherit; 
  font-size: 0.95rem;
  transition: border-color 0.2s;
}
.field input:focus, .field select:focus { 
  outline: none; 
  border-color: #ffd700; 
}
.check { 
  display: flex; 
  align-items: center; 
  gap: 8px; 
  cursor: pointer; 
  color: #e8e6e3; 
  font-size: 0.95rem;
}
.check input { width: auto; accent-color: #ffd700; }

/* 主布局 */
.main {
  display: grid; 
  grid-template-columns: 1fr 1fr; 
  gap: 24px; 
  margin-top: 24px;
}
@media (max-width: 900px) { 
  .main { grid-template-columns: 1fr; } 
}

.pane { display: flex; flex-direction: column; min-width: 0; }
.pane h2 {
  font-size: 0.85rem; 
  margin: 0 0 12px 0; 
  color: #9a9a9a;
  text-transform: uppercase; 
  letter-spacing: 0.08em; 
  font-weight: 600;
}
.pane-header {
  display: flex; 
  justify-content: space-between; 
  align-items: center; 
  margin-bottom: 12px;
}
.pane-header h2 { margin: 0; }

/* 输入输出区域 */
textarea {
  background: #0d0d0d; 
  border: 1px solid #333; 
  color: #e8e6e3;
  padding: 16px; 
  border-radius: 8px;
  font-family: Georgia, "Times New Roman", serif; 
  font-size: 1.05rem; 
  line-height: 1.7;
  min-height: 400px; 
  resize: vertical;
  transition: border-color 0.2s;
}
textarea:focus { outline: none; border-color: #ffd700; }
textarea:disabled { opacity: 0.6; cursor: not-allowed; }

.output {
  background: #0d0d0d; 
  border: 1px solid #333; 
  border-radius: 8px;
  padding: 20px; 
  min-height: 400px;
  font-family: Georgia, "Times New Roman", serif; 
  font-size: 1.1rem; 
  line-height: 1.9;
  white-space: pre-wrap; 
  word-wrap: break-word;
}

/* 标注样式：高对比度暖金色加粗 */
.output :deep(.root) {
  color: #ffd700; 
  font-weight: 800;
  text-decoration: underline;
  text-decoration-color: rgba(255, 215, 0, 0.4);
  text-underline-offset: 4px;
  text-decoration-thickness: 2px;
}

/* 正在生成中的词根：添加微弱闪烁提示 */
.output :deep(.generating) {
  animation: pulse 1.5s infinite;
  text-decoration-color: rgba(255, 215, 0, 0.8);
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.muted { color: #5a5a5a; font-style: italic; }
.error { color: #ff6b6b; font-family: sans-serif; font-size: 0.95rem; }

/* 按钮组 */
.actions { display: flex; gap: 10px; }
.btn {
  background: #1f1f1f; 
  border: 1px solid #333; 
  color: #e8e6e3;
  padding: 8px 16px; 
  border-radius: 6px; 
  cursor: pointer; 
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 500;
  transition: all 0.2s;
}
.btn:hover:not(:disabled) { background: #2a2a2a; }
.btn:disabled { opacity: 0.4; cursor: not-allowed; }
.btn.primary { 
  background: #2d4a22; 
  border-color: #3d6a32; 
  color: #e8f5e9;
}
.btn.primary:hover:not(:disabled) { background: #3d6a32; }
.btn.danger { 
  background: #5a2a2a; 
  border-color: #7a3a3a; 
  color: #ffebee;
}
.btn.danger:hover { background: #7a3a3a; }

/* 🚀 升级的 Debug 面板样式 */
.debug-panel {
  margin-top: 20px; 
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.debug-panel details {
  background: #080808; 
  border: 1px solid #333;
  border-radius: 8px; 
  overflow: hidden;
}
.debug-panel summary {
  padding: 12px 16px;
  font-size: 0.85rem;
  color: #ffd700;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  background: #111;
  border-bottom: 1px solid #222;
}
.debug-panel summary:hover {
  background: #1a1a1a;
}
.debug-panel pre {
  margin: 0; 
  padding: 16px;
  font-family: ui-monospace, "SF Mono", Menlo, monospace;
  font-size: 0.8rem; 
  color: #b0b0b0;
  white-space: pre-wrap; 
  word-break: break-all;
  line-height: 1.5;
  max-height: 300px;
  overflow-y: auto;
}
.prompt-box {
  color: #888 !important;
  font-size: 0.75rem !important;
}
</style>