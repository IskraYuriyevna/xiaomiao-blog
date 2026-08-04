<template>
  <ClientOnly>
    <div class="command-parser">
      <!-- 顶部全局工具栏 -->
      <div class="main-header">
        <h2 class="title">🎖️ 战术命令解析器</h2>
        <label class="debug-toggle">
          <input type="checkbox" v-model="debugMode" />
          <span>Debug 模式</span>
        </label>
      </div>

      <!-- 响应式布局容器：手机上下，电脑左右 -->
      <div class="layout-container">
        
        <!-- 左侧列：输入与控制 -->
        <div class="left-column">
          <!-- API 设置 -->
          <div class="settings" v-if="showSettings">
            <h3>⚙️ API 配置</h3>
            <label>协议</label>
            <select v-model="settings.provider">
              <option value="openai">OpenAI 兼容</option>
              <option value="anthropic">Anthropic 兼容 (支持 3-7 思考模型)</option>
            </select>
            
            <label>Base URL</label>
            <input v-model="settings.baseUrl" placeholder="例如: https://api.anthropic.com/v1" />
            
            <label>API Key</label>
            <input v-model="settings.apiKey" type="password" placeholder="sk-..." />
            
            <label>Model</label>
            <input v-model="settings.model" :placeholder="settings.provider === 'openai' ? 'gpt-4o-mini' : 'claude-3-7-sonnet-20250219'" />
            
            <button class="btn-primary" @click="saveSettings">保存配置</button>
          </div>

          <!-- 输入区域 -->
          <div class="input-area">
            <label class="input-label">输入战术指令</label>
            <textarea
              v-model="inputText"
              placeholder="例如：刘亚楼你记一下，以四纵、十一纵强化塔山防线；二、三、七纵队包打锦州；十纵在黑山阻击。"
              :disabled="loading"
              @keydown.ctrl.enter="submit"
              @keydown.meta.enter="submit"
            />
            <div class="button-group">
              <button 
                v-if="!loading"
                class="btn-primary" 
                @click="submit" 
                :disabled="!inputText.trim()"
              >
                解析命令 (Ctrl+Enter)
              </button>
              <button 
                v-else
                class="btn-cancel" 
                @click="cancel"
              >
                ⏹ 中断
              </button>
            </div>
          </div>

          <!-- 状态提示 -->
          <div v-if="error" class="error" :class="{ 'cancelled': isCancelled }">
            {{ isCancelled ? '⏸ 已中断' : '❌' }} {{ error }}
          </div>

          <div v-if="loading" class="loading-indicator">
            <span class="pulse-dot"></span>
            <span>LLM 正在深度解析命令...</span>
          </div>

          <button class="toggle-settings" @click="showSettings = !showSettings">
            {{ showSettings ? '隐藏 API 设置' : '显示 API 设置' }}
          </button>
        </div>

        <!-- 右侧列：输出与调试 -->
        <div class="right-column">
          <!-- 解析结果 -->
          <div v-if="resultCommands.length > 0" class="results-container">
            <div class="results-header">
              <h3 class="results-title">📋 解析结果 ({{ resultCommands.length }} 条)</h3>
              <button class="btn-toggle-all" @click="toggleAll">
                {{ allExpanded ? '全部折叠' : '全部展开' }}
              </button>
            </div>

            <div class="command-list">
              <div 
                v-for="(cmd, index) in resultCommands" 
                :key="index" 
                class="command-item"
                :class="{ 'expanded': expandedSet.has(index) }"
                @click="toggleExpand(index)"
              >
                <div class="item-row">
                  <div class="step-num">{{ index + 1 }}</div>
                  <div class="item-main">
                    <div class="item-top">
                      <span class="category-tag">{{ categoryMap[cmd.category] || cmd.category }}</span>
                      <span class="action-name">{{ cmd.action }}</span>
                      <span v-if="cmd.warnings?.length" class="warn-icon" :title="cmd.warnings.join('; ')">⚠️</span>
                    </div>
                    <div class="key-params">{{ getKeyParams(cmd) }}</div>
                  </div>
                  <div class="item-right">
                    <span class="confidence" :class="getConfidenceClass(cmd.confidence)">
                      {{ (cmd.confidence * 100).toFixed(0) }}%
                    </span>
                    <span class="expand-arrow">{{ expandedSet.has(index) ? '▾' : '▸' }}</span>
                  </div>
                </div>

                <div v-if="expandedSet.has(index)" class="item-detail">
                  <div class="detail-title">完整参数：</div>
                  <div v-for="(v, k) in cmd.params" :key="k" class="detail-param">
                    <span class="param-key">{{ k }}</span>
                    <span class="param-value">{{ formatValue(k, v) }}</span>
                  </div>
                  <div v-if="cmd.warnings?.length" class="detail-warnings">
                    <div v-for="w in cmd.warnings" :key="w">⚠️ {{ w }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 空状态提示 (仅在没有结果且未加载时显示) -->
          <div v-else-if="!loading" class="empty-state">
            <div class="empty-icon">📡</div>
            <p>等待输入战术指令...</p>
            <p class="empty-hint">解析后的原子命令将按执行顺序显示在这里</p>
          </div>

          <!-- Debug 窗口 -->
          <details v-if="debugMode" class="debug-panel">
            <summary>🐞 Debug 调试信息</summary>
            <div class="debug-content">
              <div class="debug-block">
                <h4>1. 原始输入</h4>
                <pre>{{ debugLog.originalText }}</pre>
              </div>
              <div class="debug-block">
                <h4>2. System Prompt</h4>
                <pre>{{ debugLog.systemPrompt }}</pre>
              </div>
              <div class="debug-block">
                <h4>3. 完整思考过程 (Thinking)</h4>
                <pre class="thinking-text">{{ debugLog.fullThinking || '(无思考过程输出)' }}</pre>
              </div>
              <div class="debug-block">
                <h4>4. 完整正文返回 (Text)</h4>
                <pre>{{ debugLog.fullText || '(无)' }}</pre>
              </div>
              <div class="debug-block">
                <h4>5. 最终解析 JSON</h4>
                <pre>{{ debugLog.parsedJson || '(等待中...)' }}</pre>
              </div>
              <div v-if="debugLog.error" class="debug-block error-block">
                <h4>6. 错误信息</h4>
                <pre>{{ debugLog.error }}</pre>
              </div>
            </div>
          </details>
        </div>

      </div>
    </div>
    
    <template #fallback>
      <div class="command-parser loading">加载组件中...</div>
    </template>
  </ClientOnly>
</template>

<script setup lang="ts">
// ==========================================
// 1. 配置区域 (辽沈战役历史背景版)
// ==========================================
const COMMAND_SPEC = `
## 总体命令: 呼叫<部队番号> / <部队番号>加入<部队番号> / <部队番号>解散
## 汇报: <部队番号>立即汇报<位置/部队状态/侦察情况/战斗状态>
## 步兵: <部队番号>立即<快速/正常/缓慢>移动到<地名/坐标> / <部队A>与<部队B>汇合 / <部队番号><警戒/休整/隐藏位置/避免交战> / 撤退 / 停止行动
## 载具: <部队A>装载/卸载<部队B> / 移动汇合同步兵 / 补给附近部队
## 炮兵: 移动汇合同步兵 / <部队番号>攻击<地名/坐标>
## 支援: 空中部队侦察/轰炸/向...空投补给 <地名/坐标>
`.trim()

const UNIT_ROSTER = [
  '第四纵队', '第十一纵队', '独立第4师', '独立第6师',
  '第二纵队', '第三纵队', '第七纵队', '第八纵队', '第九纵队', '第六纵队十七师',
  '第十纵队', '第一纵队第三师', '第一纵队', '第五纵队', '第十二纵队', '炮兵纵队', '铁道纵队', '骑兵第一师'
]

const LOCATION_ROSTER = [
  '塔山', '锦州', '黑山', '大虎山', '义县', '配水池', '白老虎屯', 
  '亮马山', '罕王殿山', '沈阳', '长春', '营口', '高桥', '西海口', '沟帮子', '新民'
]

// ==========================================
// 2. 状态管理
// ==========================================
const STORAGE_KEY = 'cmd-parser-settings'
const defaultSettings = {
  provider: 'anthropic' as 'openai' | 'anthropic',
  baseUrl: 'https://api.anthropic.com/v1',
  apiKey: '',
  model: 'claude-3-7-sonnet-20250219'
}

const settings = ref({ ...defaultSettings })
const showSettings = ref(false)
const inputText = ref('')
const loading = ref(false)
const error = ref('')
const isCancelled = ref(false)
const resultCommands = ref<any[]>([])
const abortController = ref<AbortController | null>(null)

const streamingThought = ref('')
const streamingText = ref('')

const expandedSet = ref<Set<number>>(new Set())
const allExpanded = computed(() => 
  resultCommands.value.length > 0 && expandedSet.value.size === resultCommands.value.length
)

const debugMode = ref(false)
const debugLog = ref({
  originalText: '',
  systemPrompt: '',
  fullThinking: '',
  fullText: '',
  parsedJson: '',
  error: ''
})

const categoryMap: Record<string, string> = {
  overall: '总体', report: '汇报', infantry: '步兵',
  vehicle: '载具', artillery: '炮兵', support: '支援'
}

function getKeyParams(cmd: any): string {
  const p = cmd.params || {}
  const parts: string[] = []
  if (p.unitIdA && p.unitIdB) parts.push(`${p.unitIdA} → ${p.unitIdB}`)
  else if (p.unitId) parts.push(p.unitId)
  if (p.speed) parts.push(`[${p.speed}]`)
  if (p.destination) parts.push(`→ ${p.destination}`)
  else if (p.coordinate) parts.push(`→ (${p.coordinate.x}, ${p.coordinate.y})`)
  if (p.state) parts.push(`[${p.state}]`)
  if (p.unitType) parts.push(`[${p.unitType}]`)
  return parts.join(' ') || '(无参数)'
}

function getConfidenceClass(c: number): string {
  if (c >= 0.8) return 'high'
  if (c >= 0.5) return 'mid'
  return 'low'
}

function toggleExpand(index: number) {
  const newSet = new Set(expandedSet.value)
  newSet.has(index) ? newSet.delete(index) : newSet.add(index)
  expandedSet.value = newSet
}

function toggleAll() {
  if (allExpanded.value) expandedSet.value = new Set()
  else expandedSet.value = new Set(resultCommands.value.map((_, i) => i))
}

// ==========================================
// 3. 核心解析逻辑 (支持 NDJSON 流式解析)
// ==========================================
async function parseCommand(text: string, cfg: typeof defaultSettings, signal: AbortSignal) {
  debugLog.value = { originalText: text, systemPrompt: '', fullThinking: '', fullText: '', parsedJson: '', error: '' }
  streamingThought.value = ''
  streamingText.value = ''

  const systemPrompt = `你是军事游戏命令解析器。你的任务是将用户的长串口述命令拆分为多个独立的"原子命令"，并按执行顺序输出。

命令格式规范：
${COMMAND_SPEC}

可用部队番号(必须从中选取，不可编造): ${UNIT_ROSTER.join(', ')}
可用地名(必须从中选取，不可编造): ${LOCATION_ROSTER.join(', ')}
坐标格式: {"x": 数字, "y": 数字}

【重要输出要求】
1. 必须输出一个严格的 JSON 对象，包含一个 "commands" 数组。
2. 数组中的每个对象代表一个原子命令，按用户口述的逻辑顺序排列。
3. 示例输出格式：
{
  "commands": [
    {"category": "overall", "action": "呼叫", "params": {"unitId": "第四纵队"}, "confidence": 0.95, "warnings": []},
    {"category": "infantry", "action": "移动", "params": {"unitId": "第二纵队", "speed": "快速", "destination": "锦州"}, "confidence": 0.9, "warnings": []}
  ]
}
4. 严格输出 JSON，不要任何解释文字。`

  debugLog.value.systemPrompt = systemPrompt

  const res = await fetch('/api/llm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, settings: cfg, systemPrompt }),
    signal: signal
  })
  
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}))
    throw new Error(errData.statusMessage || `请求失败: ${res.status}`)
  }

  const reader = res.body!.getReader()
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
      if (!t) continue
      
      try {
        const json = JSON.parse(t)
        if (json.t === 'thinking') {
          streamingThought.value += json.c
        } else if (json.t === 'text') {
          streamingText.value += json.c
        }
      } catch (e) {
        // 忽略不完整的 JSON 块解析错误
      }
    }
  }
  
  debugLog.value.fullThinking = streamingThought.value
  debugLog.value.fullText = streamingText.value

  try {
    const cleanText = streamingText.value.replace(/```(?:json)?\s*([\s\S]*?)```/g, '$1').trim()
    const parsed = JSON.parse(cleanText)
    debugLog.value.parsedJson = JSON.stringify(parsed, null, 2)

    let commands = []
    if (parsed.commands && Array.isArray(parsed.commands)) {
      commands = parsed.commands
    } else if (Array.isArray(parsed)) {
      commands = parsed
    } else {
      commands = [parsed]
    }
    return commands
  } catch (e: any) {
    throw new Error('LLM 返回的不是合法 JSON: ' + streamingText.value.slice(-200))
  }
}

// ==========================================
// 4. 生命周期与事件
// ==========================================
onMounted(() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      settings.value = { ...defaultSettings, ...parsed }
    }
    showSettings.value = !settings.value.apiKey
  } catch (e) {
    console.error('读取设置失败', e)
    showSettings.value = true
  }
})

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.value))
  } catch (e) {
    console.error('保存设置失败', e)
  }
  showSettings.value = false
}

async function submit() {
  if (!settings.value.apiKey) {
    error.value = '请先在设置中填写 API Key'
    showSettings.value = true
    return
  }
  
  const controller = new AbortController()
  abortController.value = controller
  
  loading.value = true
  error.value = ''
  isCancelled.value = false
  resultCommands.value = []
  expandedSet.value = new Set()
  
  try {
    resultCommands.value = await parseCommand(inputText.value, settings.value, controller.signal)
  } catch (e: any) {
    if (e.name === 'AbortError' || e.message?.includes('abort')) {
      isCancelled.value = true
      error.value = '已中断 LLM 思考过程'
      debugLog.value.error = '用户主动取消了请求 (AbortError)'
    } else {
      isCancelled.value = false
      error.value = e.message || '解析失败，请检查网络或 API Key'
    }
  } finally {
    loading.value = false
    abortController.value = null
  }
}

function cancel() {
  if (abortController.value) {
    abortController.value.abort()
  }
}

function formatValue(key: string, v: any): string {
  if (key === 'coordinate' && v) return `(${v.x}, ${v.y})`
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}
</script>

<style scoped>
/* 基础容器 */
.command-parser { 
  max-width: 700px; /* 移动端默认宽度 */
  margin: 20px auto; 
  padding: 20px; 
  border: 1px solid #334155; 
  border-radius: 12px; 
  background: #0f172a; 
  color: #f1f5f9; 
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.3);
}
.command-parser.loading { text-align: center; color: #94a3b8; }

/* 顶部全局工具栏 */
.main-header { 
  display: flex; 
  justify-content: space-between; 
  align-items: center; 
  margin-bottom: 20px; 
  padding-bottom: 16px;
  border-bottom: 1px solid #1e293b;
}
.title { margin: 0; font-size: 18px; font-weight: 700; color: #f8fafc; }
.debug-toggle { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #94a3b8; cursor: pointer; }
.debug-toggle input { cursor: pointer; accent-color: #3b82f6; }

/* 🔑 响应式布局核心：Grid */
.layout-container {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* 桌面端 (≥768px) 切换为左右双列布局 */
@media (min-width: 768px) {
  .command-parser {
    max-width: 1100px; /* 桌面端加宽 */
    padding: 24px 32px;
  }
  .layout-container {
    display: grid;
    grid-template-columns: 1fr 1fr; /* 左右等宽 */
    align-items: start; /* 防止右侧内容少时被拉伸 */
    gap: 32px;
  }
  /* 桌面端给左右列加一点视觉区分（可选，这里用极淡的左边框） */
  .right-column {
    border-left: 1px solid #1e293b;
    padding-left: 32px;
  }
}

.left-column, .right-column {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 表单与输入 */
.settings { padding: 16px; background: #1e293b; border-radius: 8px; border: 1px solid #334155; }
.settings h3 { margin-top: 0; font-size: 15px; color: #f8fafc; border-bottom: 1px solid #334155; padding-bottom: 8px; margin-bottom: 12px; }
.settings label { display: block; font-size: 12px; color: #cbd5e1; margin-top: 10px; font-weight: 600; }
.settings input, .settings select, textarea { 
  display: block; width: 100%; padding: 10px 12px; margin-top: 4px; 
  background: #0f172a; color: #f1f5f9; border: 1px solid #475569; 
  border-radius: 6px; box-sizing: border-box; font-size: 14px; transition: all 0.2s ease; 
}
.settings input:focus, .settings select:focus, textarea:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2); }
.settings input::placeholder, textarea::placeholder { color: #64748b; }
textarea:disabled { opacity: 0.6; cursor: not-allowed; }

@media (min-width: 768px) {
  textarea { min-height: 180px; } /* 桌面端输入框更高 */
}

.input-label { font-size: 13px; color: #93c5fd; font-weight: 600; margin-bottom: 4px; display: block; }

.button-group { display: flex; gap: 8px; margin-top: 12px; }
.btn-primary { flex: 1; padding: 10px 16px; background: #3b82f6; color: #ffffff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 14px; transition: background 0.2s, transform 0.1s; }
.btn-primary:hover { background: #2563eb; }
.btn-primary:active { transform: scale(0.98); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

.btn-cancel { flex: 1; padding: 10px 16px; background: #dc2626; color: #ffffff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 14px; transition: background 0.2s, transform 0.1s; animation: pulse 1.5s ease-in-out infinite; }
.btn-cancel:hover { background: #b91c1c; }
.btn-cancel:active { transform: scale(0.98); }
@keyframes pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.4); } 50% { box-shadow: 0 0 0 8px rgba(220, 38, 38, 0); } }

.toggle-settings { margin-top: 8px; width: 100%; background: transparent; color: #94a3b8; border: 1px solid #475569; font-size: 13px; padding: 8px 12px; border-radius: 6px; cursor: pointer; transition: all 0.2s; }
.toggle-settings:hover { background: #1e293b; color: #f1f5f9; border-color: #64748b; }

/* 状态提示 */
.error { padding: 12px; background: #450a0a; color: #fca5a5; border: 1px solid #7f1d1d; border-radius: 6px; font-size: 14px; font-weight: 500; }
.error.cancelled { background: #422006; color: #fbbf24; border-color: #78350f; }

.loading-indicator {
  padding: 12px;
  background: #172554;
  border: 1px solid #1e40af;
  border-radius: 6px;
  font-size: 14px;
  color: #93c5fd;
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 500;
}
.pulse-dot {
  width: 8px; height: 8px; background: #3b82f6; border-radius: 50%;
  animation: pulse-dot 1.5s ease-in-out infinite;
}
@keyframes pulse-dot { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(0.8); } }

/* 右侧：空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  text-align: center;
  color: #64748b;
  border: 1px dashed #334155;
  border-radius: 8px;
  background: #0f172a;
}
.empty-icon { font-size: 32px; margin-bottom: 12px; opacity: 0.5; }
.empty-state p { margin: 0; font-size: 14px; }
.empty-hint { font-size: 12px !important; color: #475569; margin-top: 8px !important; }

/* 右侧：结果列表 */
.results-container { }
.results-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.results-title { margin: 0; font-size: 15px; color: #f8fafc; font-weight: 600; }
.btn-toggle-all { background: transparent; color: #94a3b8; border: 1px solid #475569; font-size: 12px; padding: 4px 10px; border-radius: 4px; cursor: pointer; transition: all 0.2s; }
.btn-toggle-all:hover { background: #1e293b; color: #f1f5f9; border-color: #64748b; }

.command-list { display: flex; flex-direction: column; gap: 8px; }
.command-item { background: #172554; border: 1px solid #1e3a8a; border-radius: 6px; overflow: hidden; cursor: pointer; transition: all 0.2s ease; }
.command-item:hover, .command-item.expanded { border-color: #3b82f6; background: #1e3a8a; }

.item-row { display: flex; align-items: center; gap: 10px; padding: 10px 12px; min-height: 44px; }
.step-num { flex-shrink: 0; width: 24px; height: 24px; background: #3b82f6; color: #ffffff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; }
.item-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.item-top { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.category-tag { background: #475569; color: #f1f5f9; padding: 2px 6px; border-radius: 3px; font-size: 11px; font-weight: 600; letter-spacing: 0.02em; }
.action-name { color: #f8fafc; font-weight: 600; font-size: 14px; }
.warn-icon { font-size: 12px; cursor: help; }
.key-params { color: #cbd5e1; font-size: 12px; font-family: 'Fira Code', 'Consolas', monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.item-right { flex-shrink: 0; display: flex; align-items: center; gap: 8px; }
.confidence { font-size: 12px; font-weight: 700; padding: 2px 6px; border-radius: 3px; }
.confidence.high { background: #065f46; color: #6ee7b7; }
.confidence.mid { background: #78350f; color: #fbbf24; }
.confidence.low { background: #7f1d1d; color: #fca5a5; }
.expand-arrow { color: #94a3b8; font-size: 12px; transition: transform 0.2s; }

.item-detail { padding: 12px 12px 12px 46px; background: #0f172a; border-top: 1px dashed #334155; animation: slideDown 0.2s ease; }
@keyframes slideDown { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
.detail-title { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px; font-weight: 600; }
.detail-param { display: flex; gap: 8px; font-size: 12px; padding: 3px 0; line-height: 1.5; }
.param-key { color: #93c5fd; font-weight: 600; font-family: 'Fira Code', 'Consolas', monospace; min-width: 80px; }
.param-value { color: #f1f5f9; font-family: 'Fira Code', 'Consolas', monospace; word-break: break-all; }
.detail-warnings { margin-top: 8px; padding-top: 8px; border-top: 1px solid #334155; color: #fbbf24; font-size: 12px; line-height: 1.6; }

/* Debug 窗口 (跨列或放在右侧底部均可，这里放在右侧) */
.debug-panel { margin-top: 8px; border: 1px solid #334155; border-radius: 8px; background: #020617; overflow: hidden; }
.debug-panel summary { padding: 10px 16px; cursor: pointer; font-weight: 600; color: #94a3b8; background: #0f172a; user-select: none; transition: background 0.2s; font-size: 13px; }
.debug-panel summary:hover { background: #1e293b; color: #f1f5f9; }
.debug-content { padding: 16px; max-height: 500px; overflow-y: auto; }
.debug-block { margin-bottom: 16px; }
.debug-block h4 { margin: 0 0 8px 0; font-size: 12px; color: #93c5fd; text-transform: uppercase; letter-spacing: 0.05em; }
.debug-block pre { background: #0f172a; border: 1px solid #1e293b; border-radius: 6px; padding: 12px; font-family: 'Fira Code', 'Consolas', monospace; font-size: 12px; color: #cbd5e1; white-space: pre-wrap; word-break: break-all; margin: 0; }
.debug-block .thinking-text { color: #a5b4fc; font-style: italic; }
.debug-block.error-block pre { background: #450a0a; border-color: #7f1d1d; color: #fca5a5; }
</style>