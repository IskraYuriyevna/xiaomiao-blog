<template>
  <div class="app">
    <header class="topbar">
      <div>
        <h1>⏱️ 智能时间规划器</h1>
        <p class="subtitle">LLM 辅助优化 · 规则驱动 · 完全可控</p>
      </div>
      <div class="top-actions">
        <button class="icon-btn" @click="showSettings = !showSettings">⚙️ API 设置</button>
        <button class="icon-btn" :class="{ active: debug }" @click="debug = !debug">🐛 Debug: {{ debug ? 'ON' : 'OFF' }}</button>
      </div>
    </header>

    <!-- 设置面板 -->
    <div v-if="showSettings" class="settings">
      <div class="field">
        <label>协议 (Provider)</label>
        <select v-model="settings.provider" @change="onProtocolChange">
          <option value="openai">OpenAI 兼容协议</option>
          <option value="anthropic">Anthropic 兼容协议</option>
        </select>
      </div>
      <div class="field">
        <label>Base URL</label>
        <input v-model="settings.baseUrl" placeholder="https://api.openai.com/v1" />
      </div>
      <div class="field">
        <label>API Key</label>
        <input v-model="settings.apiKey" type="password" placeholder="sk-... 或 sk-ant-..." />
      </div>
      <div class="field">
        <label>Model</label>
        <input v-model="settings.model" placeholder="gpt-4o-mini 或 claude-3-7-sonnet-20250219" />
      </div>
    </div>

    <!-- 待确认面板 -->
    <div v-if="pendingEvents.length > 0" class="pending-panel">
      <h3>📋 LLM 建议的更改 (待您确认)</h3>
      <p class="explanation">{{ pendingExplanation }}</p>
      <div v-if="pendingSleepDelay" class="warning-badge">
        🌙 建议延迟睡觉最多 30 分钟以完成必要事项。
      </div>
      <div class="actions">
        <button class="btn primary" @click="applyPendingChanges">✅ 接受并应用</button>
        <button class="btn danger" @click="discardPendingChanges">❌ 拒绝</button>
      </div>
    </div>

    <!-- 主工作区：左右分栏 -->
    <main class="main">
      <!-- 左栏：输入与完整事件编辑 -->
      <section class="pane">
        <div class="pane-header">
          <h2>📝 今日待办事项 (手动输入)</h2>
        </div>
        <textarea 
          v-model="rawTextInput" 
          class="dark-input textarea-large" 
          placeholder="请手动输入今天需要做的事情，例如：&#10;1. 早上7点起床&#10;2. 上午9点-11点深度工作 (不可打扰)&#10;3. 中午12点吃饭&#10;4. 下午洗衣服 (可并行)&#10;5. 晚上11点前睡觉"
          :disabled="isGenerating"
        ></textarea>

        <div class="pane-header" style="margin-top: 20px;">
          <h2>🛠️ 规划操作</h2>
        </div>
        <div class="action-buttons">
          <button class="btn primary" :disabled="isGenerating || !rawTextInput.trim()" @click="triggerLLM('base')">✨ 生成基础时间表</button>
          <button class="btn" :disabled="isGenerating" @click="showInsertModal = true">➕ 插入新事件</button>
          <button class="btn" :disabled="isGenerating" @click="showDisruptModal = true">⚠️ 处理计划打乱</button>
        </div>

        <div v-if="isGenerating" class="generating-status">
          <span class="spinner">⏳</span> LLM 正在思考规划中...
          <button class="btn danger small" @click="abortGeneration">⏹ 切断输出</button>
        </div>

        <div class="pane-header" style="margin-top: 24px;">
          <h2>📅 详细事件列表 (可手动微调)</h2>
          <button class="btn small" @click="addEmptyEvent" :disabled="isGenerating">+ 手动添加</button>
        </div>
        
        <div class="event-list">
          <div v-for="(evt, idx) in events" :key="evt.id" class="event-card">
            <div class="event-header">
              <input v-model="evt.title" class="dark-input title-input" placeholder="事件名称" />
              <button class="icon-btn danger small-icon" @click="removeEvent(idx)" title="删除">🗑️</button>
            </div>
            <div class="event-meta">
              <input v-model="evt.startTime" type="time" class="dark-input time-input" />
              <span class="meta-sep">至</span>
              <input v-model="evt.endTime" type="time" class="dark-input time-input" />
              <input v-model="evt.location" class="dark-input location-input" placeholder="📍 地点" />
            </div>
            <div class="event-tags">
              <label class="tag-check">
                <input type="checkbox" v-model="evt.isMandatory" />
                <span :class="{ active: evt.isMandatory }">⚠️ 必须</span>
              </label>
              <label class="tag-check">
                <input type="checkbox" v-model="evt.isParallel" />
                <span :class="{ active: evt.isParallel }">⏱️ 可并行</span>
              </label>
              <label class="tag-check">
                <input type="checkbox" v-model="evt.isInterruptible" />
                <span :class="{ active: evt.isInterruptible }">⏸️ 可中断</span>
              </label>
              <label class="tag-check">
                <input type="checkbox" v-model="evt.canShorten" />
                <span :class="{ active: evt.canShorten }">✂️ 可缩短</span>
              </label>
            </div>
            <input v-model="evt.notes" class="dark-input notes-input" placeholder="备注 (如: 需要全神贯注，不可打扰)" />
          </div>
          <div v-if="events.length === 0" class="empty-state">暂无事件，请生成或手动添加</div>
        </div>
      </section>

      <!-- 右栏：纯文本输出与数据管理 -->
      <section class="pane">
        <div class="pane-header">
          <h2>📄 纯文本时间表 (可复制)</h2>
          <div class="actions">
            <button class="btn small" @click="exportJSON">📤 导出 JSON</button>
            <button class="btn small" @click="$refs.fileInput.click()">📥 导入 JSON</button>
            <button class="btn primary small" @click="copyText">📋 复制文本</button>
          </div>
        </div>
        
        <textarea 
          v-model="textOutput" 
          class="dark-input textarea-output" 
          placeholder="生成的时间表将显示在这里，您可以直接全选复制..."
          readonly
        ></textarea>

        <div class="pane-header" style="margin-top: 20px;">
          <h2>💡 属性图例</h2>
        </div>
        <div class="legend-box">
          <div class="legend-item"><span class="dot mandatory"></span> 必须：不可放弃的核心事项</div>
          <div class="legend-item"><span class="dot parallel"></span> 可并行：可与其他事同时做 (如烧水)</div>
          <div class="legend-item"><span class="dot interruptible"></span> 可中断：可点状暂停</div>
          <div class="legend-item"><span class="dot shorten"></span> 可缩短：计划打乱时可压缩时间</div>
        </div>

        <input type="file" ref="fileInput" accept=".json" style="display: none" @change="importJSON" />
      </section>
    </main>

    <!-- 🔥 重构后的 Debug 面板：分为三个独立清晰的区块 -->
    <section v-if="debug" class="debug-section">
      <div class="pane-header">
        <h2>🐛 LLM Debug 面板 (Prompt / 思考 / 输出)</h2>
        <button class="btn small" @click="clearDebug">清空日志</button>
      </div>
      
      <div class="debug-blocks">
        <details open class="debug-block">
          <summary>📤 实际发送的完整 Prompt</summary>
          <pre class="debug-content prompt">{{ currentPrompt || '(尚未发送)' }}</pre>
        </details>
        
        <details open class="debug-block">
          <summary>🧠 LLM 思考过程 (Thinking) <span v-if="isGenerating" class="badge-active">生成中...</span></summary>
          <pre class="debug-content thinking">{{ rawThinking || '(无思考过程或非思考模型)' }}</pre>
        </details>
        
        <details open class="debug-block">
          <summary>📝 LLM 最终输出 (Text / JSON) <span v-if="isGenerating" class="badge-active">生成中...</span></summary>
          <pre class="debug-content text">{{ rawText || '(等待输出...)' }}</pre>
        </details>
      </div>
    </section>

    <!-- 弹窗：插入事件 -->
    <div v-if="showInsertModal" class="modal-overlay">
      <div class="modal">
        <h3>插入新事件</h3>
        <textarea v-model="insertPrompt" rows="3" class="dark-input textarea" placeholder="例如：下午3点需要去银行办理业务，大概需要1小时，地点在市中心。"></textarea>
        <div class="modal-actions">
          <button class="btn" @click="showInsertModal = false">取消</button>
          <button class="btn primary" @click="triggerLLM('insert')">让 LLM 重新排程</button>
        </div>
      </div>
    </div>

    <!-- 弹窗：计划打乱 -->
    <div v-if="showDisruptModal" class="modal-overlay">
      <div class="modal">
        <h3 class="text-amber">⚠️ 处理计划打乱</h3>
        <p class="modal-hint">LLM 将优先缩短或放弃非必须事件。若必要，会建议延迟睡觉（最多30分钟）。</p>
        <textarea v-model="disruptPrompt" rows="3" class="dark-input textarea" placeholder="例如：早上起床晚了1小时，且临时接到通知下午2点要开会。"></textarea>
        <div class="modal-actions">
          <button class="btn" @click="showDisruptModal = false">取消</button>
          <button class="btn primary" @click="triggerLLM('disrupt')">重新规划今日</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'

// --- 状态管理 ---
const settings = reactive({
  provider: 'openai',
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini'
})

const rawTextInput = ref('')
const textOutput = ref('')
const events = ref([])
const fileInput = ref(null)

const showSettings = ref(false)
const debug = ref(false)
const isGenerating = ref(false)
let abortController = null

// 🔥 Debug 面板专用状态 (替代之前混乱的日志数组)
const currentPrompt = ref('')
const rawThinking = ref('')
const rawText = ref('')

const showInsertModal = ref(false)
const insertPrompt = ref('')
const showDisruptModal = ref(false)
const disruptPrompt = ref('')

const pendingEvents = ref([])
const pendingExplanation = ref('')
const pendingSleepDelay = ref(false)

// --- 持久化设置 ---
onMounted(() => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('planner-settings')
    if (saved) {
      try {
        const s = JSON.parse(saved)
        if (s.provider) settings.provider = s.provider
        if (s.baseUrl) settings.baseUrl = s.baseUrl
        if (s.apiKey) settings.apiKey = s.apiKey
        if (s.model) settings.model = s.model
        if (typeof s.debug === 'boolean') debug.value = s.debug
      } catch {}
    }
  }
})

const saveSettings = () => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('planner-settings', JSON.stringify({
      provider: settings.provider,
      baseUrl: settings.baseUrl,
      apiKey: settings.apiKey,
      model: settings.model,
      debug: debug.value
    }))
  }
}
watch([() => settings.provider, () => settings.baseUrl, () => settings.apiKey, () => settings.model, debug], saveSettings)

const onProtocolChange = () => {
  if (settings.provider === 'openai') {
    if (settings.baseUrl.includes('anthropic')) settings.baseUrl = 'https://api.openai.com/v1'
    if (settings.model.startsWith('claude')) settings.model = 'gpt-4o-mini'
  } else {
    if (settings.baseUrl.includes('openai')) settings.baseUrl = 'https://api.anthropic.com'
    if (settings.model.startsWith('gpt')) settings.model = 'claude-3-7-sonnet-20250219'
  }
}

// --- 辅助函数 ---
const clearDebug = () => { 
  currentPrompt.value = ''
  rawThinking.value = ''
  rawText.value = ''
}

const generateId = () => Math.random().toString(36).substr(2, 9)
const removeEvent = (idx) => { events.value.splice(idx, 1) }
const addEmptyEvent = () => {
  events.value.push({
    id: generateId(), title: '新事件', startTime: '09:00', endTime: '10:00', location: '',
    isParallel: false, isInterruptible: false, isMandatory: false, canShorten: true, notes: ''
  })
}

const updateTextOutput = () => {
  const source = pendingEvents.value.length > 0 ? pendingEvents.value : events.value
  const sorted = [...source].sort((a, b) => a.startTime.localeCompare(b.startTime))
  
  textOutput.value = sorted.map(e => {
    const tags = []
    if (e.isMandatory) tags.push('必须')
    if (e.isParallel) tags.push('可并行')
    if (e.isInterruptible) tags.push('可中断')
    if (e.canShorten) tags.push('可缩短')
    const tagStr = tags.length > 0 ? ` [${tags.join(', ')}]` : ''
    const loc = e.location ? ` @ ${e.location}` : ''
    return `${e.startTime} - ${e.endTime} | ${e.title}${loc}${tagStr}${e.notes ? ' (' + e.notes + ')' : ''}`
  }).join('\n')
}

watch([events, pendingEvents], () => { updateTextOutput() }, { deep: true })

const exportJSON = () => {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(events.value, null, 2))
  const downloadAnchorNode = document.createElement('a')
  downloadAnchorNode.setAttribute("href", dataStr)
  downloadAnchorNode.setAttribute("download", `schedule_${new Date().toISOString().slice(0,10)}.json`)
  document.body.appendChild(downloadAnchorNode)
  downloadAnchorNode.click()
  downloadAnchorNode.remove()
}

const importJSON = (event) => {
  const file = event.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result)
      if (Array.isArray(imported)) {
        events.value = imported
        pendingEvents.value = []
        alert('✅ 时间表导入成功！')
      } else {
        throw new Error('JSON 根节点必须是数组')
      }
    } catch (err) {
      alert('❌ JSON 格式错误: ' + err.message)
    }
  }
  reader.readAsText(file)
  event.target.value = ''
}

const copyText = () => {
  if (!textOutput.value) return
  navigator.clipboard.writeText(textOutput.value).then(() => {
    alert('✅ 已复制到剪贴板')
  }).catch(() => {
    alert('❌ 复制失败，请手动复制')
  })
}

// --- LLM 交互逻辑 ---
const buildSystemPrompt = () => {
  return `你是一个专业的时间规划助手。你的任务是帮助用户管理时间表。
规则：
1. 时空一致性：事件必须有合理的地点转换时间，不能出现地点冲突。
2. 事件属性严格遵守：
   - isParallel: 可与其他事件并行（如烧水、洗衣服）。
   - isInterruptible: 可点状中断。
   - isMandatory: 必须进行，不可放弃（如睡觉、核心工作）。
   - canShorten: 可以缩短时间以应对突发情况。
3. 计划打乱时：优先缩短或放弃非必须且可缩短/放弃的事件。如果必须延迟睡觉，最多延迟30分钟，并在 explanation 中明确询问用户。
4. 输出格式：必须且仅输出一个合法的 JSON 对象，不要包含 markdown 代码块标记，格式如下：
{
  "events": [
    {"id": "唯一ID", "title": "事件名", "startTime": "HH:mm", "endTime": "HH:mm", "location": "地点", "isParallel": false, "isInterruptible": false, "isMandatory": true, "canShorten": false, "notes": "备注"}
  ],
  "requiresSleepDelay": false,
  "explanation": "向用户解释调整的原因，并征求同意。"
}`
}

const buildUserPrompt = (action) => {
  const currentSchedule = JSON.stringify(events.value, null, 2)
  if (action === 'base') {
    return `用户今日待办事项：\n${rawTextInput.value}\n\n请基于上述待办事项，生成一个合理的基础时间表，填补空白，确保符合时空一致性和事件属性规则。返回完整的 JSON。`
  } else if (action === 'insert') {
    return `当前时间表：${currentSchedule}\n用户希望插入新事件：${insertPrompt.value}\n请重新排程，确保时空一致性，并返回完整的更新后时间表 JSON。`
  } else if (action === 'disrupt') {
    return `当前时间表：${currentSchedule}\n计划被打乱，情况：${disruptPrompt.value}\n请重新规划今日剩余时间。优先缩短/放弃非必须事件。如需延迟睡觉，最多30分钟。返回完整更新后的时间表 JSON。`
  }
}

const triggerLLM = async (action) => {
  if (!settings.apiKey) {
    alert('请先在设置中配置 API Key')
    showSettings.value = true
    return
  }
  if (action === 'insert') showInsertModal.value = false
  if (action === 'disrupt') showDisruptModal.value = false

  isGenerating.value = true
  pendingEvents.value = []
  abortController = new AbortController()
  
  // 🔥 准备 Debug 数据
  const sysPrompt = buildSystemPrompt()
  const userPrompt = buildUserPrompt(action)
  currentPrompt.value = `[System Prompt]\n${sysPrompt}\n\n[User Input]\n${userPrompt}`
  rawThinking.value = ''
  rawText.value = ''

  try {
    const res = await fetch('/api/llm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: userPrompt,
        settings: { ...settings },
        systemPrompt: sysPrompt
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
      
      // 🔥 核心修复：后端返回的是纯 NDJSON，没有 "data:" 前缀！直接按行解析
      for (const line of lines) {
        const t = line.trim()
        if (!t) continue // 跳过空行
        
        try {
          const json = JSON.parse(t)
          if (json.t === 'thinking') {
            rawThinking.value += json.c
          } else if (json.t === 'text') {
            rawText.value += json.c
          }
        } catch (e) {
          // 忽略单行解析错误，可能是 buffer 截断导致的，下次循环会拼起来
        }
      }
    }

    // 🔥 流式结束后，从 rawText 中提取 JSON
    try {
      const jsonMatch = rawText.value.match(/\{[\s\S]*\}/)
      const cleanedText = jsonMatch ? jsonMatch[0] : rawText.value
      
      if (!cleanedText || cleanedText.trim() === '') {
        throw new Error('LLM 未返回任何有效内容 (rawText 为空)')
      }

      const result = JSON.parse(cleanedText)
      if (result.events && Array.isArray(result.events)) {
        pendingEvents.value = result.events
        pendingExplanation.value = result.explanation || '已生成新的时间表建议。'
        pendingSleepDelay.value = result.requiresSleepDelay || false
      } else {
        throw new Error('返回的 JSON 缺少 events 数组')
      }
    } catch (parseErr) {
      // 解析失败时，原始输出已经完整显示在 Debug 面板的 "📝 LLM 最终输出" 区块中
      alert('LLM 返回的数据格式有误，请查看下方 Debug 面板的【📝 LLM 最终输出】区块以排查原因。\n\n错误信息: ' + parseErr.message)
    }

  } catch (e) {
    if (e.name === 'AbortError') {
      rawText.value += '\n\n[⏹ 请求已被用户手动切断]'
    } else {
      rawText.value += `\n\n[❌ 请求失败: ${e.message}]`
      alert('请求失败: ' + e.message)
    }
  } finally {
    isGenerating.value = false
    abortController = null
  }
}

const abortGeneration = () => { if (abortController) abortController.abort() }

const applyPendingChanges = () => {
  events.value = [...pendingEvents.value]
  pendingEvents.value = []
  pendingExplanation.value = ''
  pendingSleepDelay.value = false
}

const discardPendingChanges = () => {
  pendingEvents.value = []
  pendingExplanation.value = ''
  pendingSleepDelay.value = false
}
</script>

<style>
html, body { 
  background: #121212 !important; 
  color: #e8e6e3 !important; 
  margin: 0; 
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; 
}
input, textarea, select {
  background: #0d0d0d !important;
  color: #e8e6e3 !important;
  border: 1px solid #333 !important;
}
input::placeholder, textarea::placeholder { color: #666 !important; }
:deep(input[type="time"]) {
  background: #0d0d0d !important;
  color: #e8e6e3 !important;
  border: 1px solid #333 !important;
}
</style>

<style scoped>
.app { max-width: 1400px; margin: 0 auto; padding: 24px; }

.topbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; flex-wrap: wrap; gap: 12px; }
.topbar h1 { font-size: 1.6rem; margin: 0; color: #4dabf7; font-weight: 700; }
.subtitle { margin: 4px 0 0 0; font-size: 0.9rem; color: #868e96; }
.top-actions { display: flex; gap: 8px; }

.icon-btn { background: #1f1f1f; border: 1px solid #333; color: #e8e6e3; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-size: 0.9rem; transition: background 0.2s; }
.icon-btn:hover { background: #2a2a2a; }
.icon-btn.active { border-color: #4dabf7; color: #4dabf7; }
.icon-btn.danger { color: #ff6b6b; border-color: #5a2a2a; }
.icon-btn.danger:hover { background: #5a2a2a; }
.icon-btn.small-icon { padding: 4px 8px; font-size: 0.85rem; }

.settings { background: #1a1a1a; border: 1px solid #333; border-radius: 8px; padding: 20px; margin: 16px 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.field { display: flex; flex-direction: column; gap: 6px; }
.field label { font-size: 0.85rem; color: #9a9a9a; font-weight: 500; }
.field input, .field select { background: #0d0d0d; border: 1px solid #333; color: #e8e6e3; padding: 10px; border-radius: 6px; font-family: inherit; font-size: 0.95rem; transition: border-color 0.2s; }
.field input:focus, .field select:focus { outline: none; border-color: #4dabf7; }

.pending-panel { background: #1a253a; border: 1px solid #2c3e50; border-radius: 8px; padding: 16px 20px; margin: 16px 0; }
.pending-panel h3 { margin: 0 0 8px 0; color: #4dabf7; font-size: 1rem; }
.pending-panel .explanation { margin: 0 0 12px 0; color: #a5d8ff; font-style: italic; font-size: 0.95rem; }
.warning-badge { background: #3d2a1a; border: 1px solid #5a3a2a; color: #ffd43b; padding: 8px 12px; border-radius: 6px; font-size: 0.9rem; margin-bottom: 12px; display: inline-block; }

.main { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 24px; }
@media (max-width: 900px) { .main { grid-template-columns: 1fr; } }

.pane { display: flex; flex-direction: column; min-width: 0; }
.pane-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.pane h2 { font-size: 0.85rem; margin: 0; color: #9a9a9a; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600; }

.dark-input { background: #0d0d0d !important; color: #e8e6e3 !important; border: 1px solid #333 !important; border-radius: 6px; padding: 10px 12px; font-family: inherit; font-size: 0.95rem; transition: border-color 0.2s; }
.dark-input:focus { outline: none; border-color: #4dabf7 !important; }

.textarea-large { min-height: 140px; resize: vertical; line-height: 1.6; }
.textarea-output { min-height: 300px; resize: vertical; font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 0.9rem; line-height: 1.6; white-space: pre-wrap; }

.action-buttons { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 16px; }
@media (max-width: 600px) { .action-buttons { grid-template-columns: 1fr; } }

.btn { background: #1f1f1f; border: 1px solid #333; color: #e8e6e3; padding: 10px 16px; border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 0.9rem; font-weight: 500; transition: all 0.2s; text-align: center; }
.btn:hover:not(:disabled) { background: #2a2a2a; }
.btn:disabled { opacity: 0.4; cursor: not-allowed; }
.btn.small { padding: 6px 12px; font-size: 0.8rem; }
.btn.primary { background: #1c4532; border-color: #2f6a46; color: #e8f5e9; }
.btn.primary:hover:not(:disabled) { background: #2f6a46; }
.btn.danger { background: #5a2a2a; border-color: #7a3a3a; color: #ffebee; }
.btn.danger:hover:not(:disabled) { background: #7a3a3a; }

.generating-status { display: flex; align-items: center; gap: 10px; background: #3d2a1a; border: 1px solid #5a3a2a; color: #ffd43b; padding: 10px 14px; border-radius: 6px; font-size: 0.9rem; margin-bottom: 16px; }
.spinner { animation: spin 1s linear infinite; display: inline-block; }
@keyframes spin { 100% { transform: rotate(360deg); } }

.event-list { display: flex; flex-direction: column; gap: 12px; max-height: calc(100vh - 400px); overflow-y: auto; padding-right: 4px; }
.event-list::-webkit-scrollbar { width: 6px; }
.event-list::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }

.event-card { background: #1a1a1a; border: 1px solid #333; border-radius: 8px; padding: 14px; transition: border-color 0.2s; }
.event-card:hover { border-color: #555; }
.event-header { display: flex; gap: 10px; margin-bottom: 10px; }
.title-input { flex: 1; font-size: 1.05rem; font-weight: 600; background: transparent !important; border: none !important; border-bottom: 1px solid #333 !important; border-radius: 0 !important; padding: 4px 0 !important; }
.title-input:focus { border-color: #4dabf7 !important; }
.event-meta { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
.time-input { width: 90px; text-align: center; }
.location-input { flex: 1; min-width: 120px; }
.meta-sep { color: #666; font-size: 0.85rem; }
.event-tags { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 10px; padding-top: 10px; border-top: 1px solid #2a2a2a; }
.tag-check { display: flex; align-items: center; gap: 6px; cursor: pointer; font-size: 0.85rem; color: #666; user-select: none; }
.tag-check input { accent-color: #4dabf7; cursor: pointer; }
.tag-check span.active { color: #e8e6e3; font-weight: 500; }
.notes-input { width: 100%; font-size: 0.85rem; color: #868e96; }
.empty-state { text-align: center; color: #555; padding: 40px 20px; border: 2px dashed #333; border-radius: 8px; font-size: 0.95rem; }

.legend-box { background: #1a1a1a; border: 1px solid #333; border-radius: 8px; padding: 16px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 0.85rem; color: #aaa; }
.legend-item { display: flex; align-items: center; gap: 8px; }
.dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.dot.mandatory { background: #ff6b6b; }
.dot.parallel { background: #4dabf7; }
.dot.interruptible { background: #ffd43b; }
.dot.shorten { background: #51cf66; }

/* 🔥 重构后的 Debug 面板样式 */
.debug-section { margin-top: 32px; border-top: 1px solid #333; padding-top: 24px; }
.debug-blocks { display: flex; flex-direction: column; gap: 16px; }

.debug-block { background: #1a1a1a; border: 1px solid #333; border-radius: 8px; overflow: hidden; }
.debug-block summary {
  padding: 12px 16px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  background: #111;
  border-bottom: 1px solid #222;
  display: flex;
  align-items: center;
  gap: 10px;
}
.debug-block summary:hover { background: #222; }

.badge-active {
  font-size: 0.75rem;
  background: #3d2a1a;
  color: #ffd43b;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: normal;
  animation: pulse 1.5s infinite;
}
@keyframes pulse { 50% { opacity: 0.5; } }

.debug-content {
  margin: 0;
  padding: 16px;
  font-family: ui-monospace, "SF Mono", Menlo, monospace;
  font-size: 0.85rem;
  white-space: pre-wrap;
  word-break: break-all;
  line-height: 1.6;
  max-height: 400px;
  overflow-y: auto;
  color: #e8e6e3;
  background: #0d0d0d;
}
.debug-content.prompt { color: #a5d8ff; }
.debug-content.thinking { color: #eebefa; }
.debug-content.text { color: #b2f2bb; }

.debug-content::-webkit-scrollbar { width: 6px; }
.debug-content::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }

.modal-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.8); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 100; padding: 20px; }
.modal { background: #1a1a1a; border: 1px solid #333; border-radius: 12px; padding: 24px; width: 100%; max-width: 500px; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
.modal h3 { margin: 0 0 12px 0; color: #e8e6e3; font-size: 1.2rem; }
.modal h3.text-amber { color: #ffd43b; }
.modal-hint { color: #868e96; font-size: 0.9rem; margin: 0 0 16px 0; line-height: 1.5; }
.textarea { width: 100%; resize: vertical; min-height: 80px; padding: 12px !important; border-radius: 6px !important; font-family: inherit; font-size: 0.95rem; margin-bottom: 20px; box-sizing: border-box; }
.modal-actions { display: flex; justify-content: flex-end; gap: 12px; }
</style>