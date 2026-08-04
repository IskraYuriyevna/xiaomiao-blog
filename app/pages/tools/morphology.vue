<template>
  <div class="min-h-screen bg-slate-950 text-gray-100 p-4 md:p-6 font-sans antialiased">
    <div class="max-w-7xl mx-auto space-y-4">

      <!-- 标题栏 -->
      <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-extrabold text-white tracking-tight">多语种形态与语法分析</h1>
          <p class="text-gray-400 text-xs md:text-sm mt-1">流式输出 · 逐词实时显示 · 支持 OpenAI / Anthropic</p>
        </div>
        <div class="flex gap-2">
          <button @click="showDebug = !showDebug"
            class="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-gray-200 rounded-lg border border-slate-700 transition font-medium text-xs md:text-sm">
            🐞 {{ showDebug ? '隐藏调试' : '调试' }}
          </button>
          <button @click="showSettings = true"
            class="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-gray-200 rounded-lg border border-slate-700 transition font-medium text-xs md:text-sm">
            ⚙️ 设置
          </button>
        </div>
      </div>

      <!-- 主内容区：桌面端左右，移动端上下 -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">

        <!-- 左侧：输入区 -->
        <div class="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg space-y-3">
          <div class="flex gap-2">
            <div class="flex-1">
              <label class="block text-xs font-semibold text-gray-300 mb-1.5 uppercase">目标语言</label>
              <select v-model="selectedLang" class="w-full p-2 rounded-lg outline-none transition appearance-none cursor-pointer form-select-dark text-sm">
                <option value="auto">🌍 自动检测</option>
                <option value="English">🇬🇧 英语</option>
                <option value="Russian">🇷🇺 俄语</option>
                <option value="Spanish">🇪🇸 西班牙语</option>
                <option value="Latin">🏛️ 拉丁语</option>
                <option value="Japanese">🇯🇵 日语</option>
                <option value="Arabic">🇸🇦 阿拉伯语</option>
                <option value="Classical Chinese">📜 古汉语</option>
              </select>
            </div>
          </div>

          <textarea v-model="inputText" rows="6" placeholder="在此粘贴或输入需要分析的外文文本..."
            class="w-full p-3 rounded-lg outline-none resize-none text-base leading-relaxed form-input-dark"></textarea>
          
          <!-- 按钮组 -->
          <div class="flex gap-2">
            <button v-if="isLoading" @click="abortRequest"
              class="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold text-sm shadow-lg shadow-red-600/20 transition-all">
              ⏹ 中断
            </button>
            <button v-else @click="analyzeText" :disabled="!inputText.trim()"
              class="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-sm shadow-lg shadow-blue-600/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
              🚀 分析
            </button>
            <button @click="exportResult" :disabled="analysisResult.length === 0"
              title="导出结果"
              class="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-gray-200 rounded-lg border border-slate-700 transition disabled:opacity-40 disabled:cursor-not-allowed text-sm">
              📤
            </button>
            <label title="导入结果"
              class="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-gray-200 rounded-lg border border-slate-700 transition cursor-pointer text-sm">
              📥
              <input type="file" accept=".json" class="hidden" @change="importResult">
            </label>
          </div>
          
          <!-- 进度提示 -->
          <div v-if="isLoading || analysisResult.length > 0" class="text-xs">
            <div v-if="isLoading" class="flex items-center gap-2 text-blue-400">
              <span class="animate-pulse">⏳</span>
              <span>分析中... {{ analysisResult.length }} 个词</span>
              <span v-if="isThinking" class="text-yellow-400">🧠 思考中</span>
            </div>
            <div v-else-if="analysisResult.length > 0" class="text-emerald-400">
              ✅ 完成，共 {{ analysisResult.length }} 个词
            </div>
          </div>
        </div>

        <!-- 右侧：结果区 -->
        <div class="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg">
          <div v-if="analysisResult.length > 0">
            <h2 class="text-base font-bold text-gray-200 mb-3 flex items-center gap-2">
              <span class="w-1.5 h-5 bg-blue-500 rounded-full"></span>
              分析结果
              <span class="ml-auto text-xs font-normal text-gray-500">{{ analysisResult.length }} 个词</span>
            </h2>

            <div class="max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              <div class="flex flex-wrap gap-y-2 gap-x-2 text-lg md:text-xl leading-relaxed"
                :dir="selectedLang === 'Arabic' ? 'rtl' : 'ltr'">

                <div v-for="(word, wIdx) in analysisResult" :key="wIdx" 
                  class="relative inline-block group cursor-pointer"
                  :class="{ 'animate-pulse': isLoading && wIdx === analysisResult.length - 1 }">
                  <span class="inline rounded px-0.5 transition-colors group-hover:bg-slate-800/60">
                    <span v-for="(morph, mIdx) in word.morphemes" :key="mIdx"
                      :class="getMorphemeClass(word.morphemes, mIdx)">
                      {{ morph.text }}
                    </span>
                  </span>

                  <!-- 悬浮窗 -->
                  <div class="absolute bottom-full left-0 md:left-1/2 md:-translate-x-1/2 mb-2 w-72 p-4 bg-slate-950 text-gray-100 text-xs rounded-lg shadow-2xl border border-slate-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 z-50 pointer-events-none">
                    <div class="absolute top-full left-4 md:left-1/2 md:-translate-x-1/2 border-6 border-transparent border-t-slate-700"></div>
                    <div class="space-y-2">
                      <div class="flex justify-between items-center border-b border-slate-800 pb-2">
                        <span class="font-bold text-base text-white">{{ word.original }}</span>
                        <span class="text-xs px-2 py-0.5 bg-slate-800 border border-slate-700 rounded-full text-blue-300 font-semibold">{{ word.pos }}</span>
                      </div>
                      <div class="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1.5 text-xs">
                        <template v-if="word.pronunciation">
                          <span class="text-gray-500">发音:</span>
                          <span class="text-sky-300 font-mono">{{ word.pronunciation }}</span>
                        </template>
                        <template v-if="word.lemma">
                          <span class="text-gray-500">原形:</span>
                          <span class="text-emerald-400 font-semibold">{{ word.lemma }}</span>
                        </template>
                        <span class="text-gray-500">释义:</span>
                        <span class="text-amber-300">{{ word.meaning }}</span>
                        <span class="text-gray-500">语法:</span>
                        <span class="text-fuchsia-300">{{ word.grammar }}</span>
                      </div>
                      <div class="pt-2 border-t border-slate-800">
                        <div class="text-gray-400 mb-1.5 text-xs font-bold uppercase">
                          {{ selectedLang === 'Classical Chinese' ? '单字拆解' : '词素拆解' }}
                        </div>
                        <div class="space-y-1 bg-slate-900/50 rounded p-2 border border-slate-800">
                          <div v-for="(morph, mIdx) in word.morphemes" :key="mIdx" class="flex items-center gap-2 text-xs">
                            <span :class="getMorphemeClass(word.morphemes, mIdx)" class="font-mono font-bold min-w-[30px]">{{ morph.text }}</span>
                            <span class="text-gray-500 text-xs bg-slate-800 px-1.5 py-0.5 rounded">{{ morph.type }}</span>
                            <span class="text-gray-200 flex-1">{{ morph.meaning }}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="flex items-center justify-center h-64 text-gray-500 text-sm">
            <div class="text-center">
              <div class="text-4xl mb-2">📝</div>
              <div>输入文本后点击"分析"按钮</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 错误提示 -->
      <div v-if="errorMsg" class="p-3 bg-red-950/50 text-red-300 rounded-lg border border-red-900 flex items-center gap-2 text-sm">
        <span>⚠️</span><span>{{ errorMsg }}</span>
      </div>

      <!-- 调试面板 -->
      <div v-if="showDebug" class="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg space-y-3">
        <h2 class="text-sm font-bold text-gray-200 flex items-center gap-2">
          <span class="w-1.5 h-4 bg-yellow-500 rounded-full"></span>
          🐞 Debug 信息
          <span v-if="lastRequestTime" class="ml-auto text-xs font-normal text-gray-500">
            耗时: {{ lastRequestTime }}ms
          </span>
        </h2>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <details class="bg-slate-950/50 rounded-lg border border-slate-800">
            <summary class="p-2 cursor-pointer text-xs font-semibold text-gray-300 hover:text-white">
              📝 System Prompt
            </summary>
            <pre class="p-3 text-xs text-gray-400 overflow-x-auto whitespace-pre-wrap font-mono border-t border-slate-800 max-h-48 custom-scrollbar">{{ debugPrompt }}</pre>
          </details>

          <details class="bg-slate-950/50 rounded-lg border border-slate-800">
            <summary class="p-2 cursor-pointer text-xs font-semibold text-gray-300 hover:text-white">
              🧠 思考过程 (Thinking)
            </summary>
            <pre class="p-3 text-xs text-yellow-300/70 overflow-x-auto whitespace-pre-wrap font-mono border-t border-slate-800 max-h-48 custom-scrollbar">{{ debugReasoning || '(暂无)' }}</pre>
          </details>

          <details class="bg-slate-950/50 rounded-lg border border-slate-800 md:col-span-2">
            <summary class="p-2 cursor-pointer text-xs font-semibold text-gray-300 hover:text-white">
              📥 LLM 最终输出 (Text)
            </summary>
            <pre class="p-3 text-xs text-gray-400 overflow-x-auto whitespace-pre-wrap font-mono border-t border-slate-800 max-h-64 custom-scrollbar">{{ debugContent || '(暂无)' }}</pre>
          </details>
        </div>
      </div>

      <!-- 设置弹窗 -->
      <Teleport to="body">
        <div v-if="showSettings" class="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4" @click.self="showSettings = false">
          <div class="bg-slate-900 p-6 rounded-xl w-full max-w-md space-y-4 shadow-2xl border border-slate-800">
            <div>
              <h3 class="text-xl font-bold text-white">AI 模型设置</h3>
              <p class="text-xs text-gray-400 mt-1">支持 OpenAI 兼容协议与 Anthropic 协议</p>
            </div>
            <div class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-gray-300 mb-1">API 协议 (Provider)</label>
                <select v-model="settings.provider" @change="onProviderChange" class="w-full p-2 rounded-lg outline-none form-select-dark text-sm">
                  <option value="openai">OpenAI 兼容 (含百度千帆/DeepSeek等)</option>
                  <option value="anthropic">Anthropic (Claude)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-300 mb-1">Base URL</label>
                <input v-model="settings.baseUrl" type="text" class="w-full p-2 rounded-lg outline-none form-input-dark text-sm">
                <p class="text-xs text-gray-500 mt-1">{{ providerUrlHint }}</p>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-300 mb-1">API Key</label>
                <input v-model="settings.apiKey" type="password" class="w-full p-2 rounded-lg outline-none form-input-dark text-sm">
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-300 mb-1">模型名称 (Model)</label>
                <input v-model="settings.model" type="text" class="w-full p-2 rounded-lg outline-none form-input-dark text-sm">
                <p class="text-xs text-gray-500 mt-1">{{ providerModelHint }}</p>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-300 mb-1">语法标注语言</label>
                <select v-model="settings.grammarLanguage" class="w-full p-2 rounded-lg outline-none form-select-dark text-sm">
                  <option value="chinese">中文</option>
                  <option value="english">English</option>
                </select>
              </div>
            </div>
            <div class="flex justify-end gap-2 pt-1">
              <button @click="showSettings = false" class="px-4 py-2 text-gray-400 hover:text-white hover:bg-slate-800 rounded-lg transition font-medium text-sm">取消</button>
              <button @click="saveSettings" class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition font-bold text-sm">保存</button>
            </div>
          </div>
        </div>
      </Teleport>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Morpheme { text: string; type: string; meaning: string }
interface WordAnalysis {
  original: string;
  lemma?: string;
  pos: string;
  meaning: string;
  grammar: string;
  pronunciation?: string;
  morphemes: Morpheme[]
}

const inputText = ref('')
const selectedLang = ref('auto')
const isLoading = ref(false)
const isThinking = ref(false)
const errorMsg = ref('')
const analysisResult = ref<WordAnalysis[]>([])
const showSettings = ref(false)
const showDebug = ref(false)

const debugPrompt = ref('')
const debugReasoning = ref('')
const debugContent = ref('')
const lastRequestTime = ref<number | null>(null)

let abortController: AbortController | null = null

const settings = reactive({
  provider: 'openai' as 'openai' | 'anthropic',
  baseUrl: 'https://qianfan.baidubce.com/v2',
  apiKey: '',
  model: 'ernie-speed-128k',
  grammarLanguage: 'chinese'
})

const providerUrlHint = computed(() => 
  settings.provider === 'openai' ? '千帆: https://qianfan.baidubce.com/v2 | DeepSeek: https://api.deepseek.com/v1' : '官方: https://api.anthropic.com/v1'
)
const providerModelHint = computed(() => 
  settings.provider === 'openai' ? '推荐: ernie-speed-128k, gpt-4o-mini, deepseek-chat' : '推荐: claude-3-5-sonnet-20241022, claude-3-7-sonnet-20250219'
)

const onProviderChange = () => {
  if (settings.provider === 'openai') {
    if (settings.baseUrl.includes('anthropic')) settings.baseUrl = 'https://qianfan.baidubce.com/v2'
    if (settings.model.includes('claude')) settings.model = 'ernie-speed-128k'
  } else {
    if (settings.baseUrl.includes('qianfan') || settings.baseUrl.includes('deepseek')) settings.baseUrl = 'https://api.anthropic.com/v1'
    if (!settings.model.includes('claude')) settings.model = 'claude-3-5-sonnet-20241022'
  }
}

onMounted(() => {
  const saved = localStorage.getItem('morph_settings_v2')
  if (saved) Object.assign(settings, JSON.parse(saved))
})

const saveSettings = () => {
  localStorage.setItem('morph_settings_v2', JSON.stringify(settings))
  showSettings.value = false
}

const buildPrompt = (): string => {
  const lang = selectedLang.value === 'auto' ? '自动检测' : selectedLang.value
  const grammarLang = settings.grammarLanguage === 'chinese' ? '中文' : 'English'
  const autoDetectInstruction = `如果输入文本的实际语言与指定语言"${lang}"明显不符，请按实际语言进行分析。`

  if (selectedLang.value === 'Classical Chinese') {
    return `语言:古汉语。${autoDetectInstruction}
按单字分析，每个字输出一行JSON。字段:original(单字),pos(词性),meaning(${grammarLang}释义),grammar(${grammarLang}语法成分，如主语/谓语/宾语/定语/状语/补语/虚词等),pronunciation(现代汉语拼音),morphemes:[{text:单字,type:"char",meaning:${grammarLang}含义}]
规则:忽略标点符号;仅输出JSON Lines,无其他文字。`
  } else if (selectedLang.value === 'Arabic') {
    return `语言:阿拉伯语。${autoDetectInstruction}
逐词分析，每个词输出一行JSON。字段:original,lemma(词典原形),pos,meaning(${grammarLang}),grammar(${grammarLang}变格变位信息),morphemes:[{text,type,meaning}]
特殊规则:
1. 词根(root)必须用拉丁字母转写（如k-t-b表示كتب）
2. 元音模式用type="infix"
3. 前缀用type="prefix"，后缀用type="suffix"
规则:忽略标点符号;仅输出JSON Lines。`
  } else if (selectedLang.value === 'Japanese') {
    return `语言:日语。${autoDetectInstruction}
逐词分析，每个词输出一行JSON。字段:original,lemma(词典原形),pos,meaning(${grammarLang}),grammar(${grammarLang}活用形),pronunciation(罗马音),morphemes:[{text,type,meaning}]
特殊规则:
1. 词干用type="root"
2. 词尾变化用type="suffix"
3. 助词用type="particle"
规则:忽略标点符号;仅输出JSON Lines。`
  } else if (['English', 'Russian', 'Spanish', 'Latin'].includes(selectedLang.value)) {
    return `语言:${lang}。${autoDetectInstruction}
逐词分析，每个词输出一行JSON。字段:original,lemma(词典原形),pos,meaning(${grammarLang}),grammar(${grammarLang}变格变位时态等),morphemes:[{text,type,meaning}]
特殊规则:
1. 词根用type="root"
2. 前缀用type="prefix"
3. 后缀用type="suffix"
规则:忽略标点符号;仅输出JSON Lines。`
  } else {
    return `${autoDetectInstruction}
逐词分析，每个词输出一行JSON。字段:original,lemma(如有),pos,meaning(${grammarLang}),grammar(${grammarLang}),morphemes:[{text,type,meaning}]
规则:忽略标点符号;仅输出JSON Lines。`
  }
}

const abortRequest = () => {
  if (abortController) {
    abortController.abort()
    abortController = null
    isLoading.value = false
    isThinking.value = false
    errorMsg.value = '⏹ 已手动中断本次分析'
  }
}

const analyzeText = async () => {
  if (!settings.apiKey) {
    errorMsg.value = '请先在设置中配置 API Key！'
    showSettings.value = true
    return
  }

  isLoading.value = true
  isThinking.value = true
  errorMsg.value = ''
  analysisResult.value = []
  debugReasoning.value = ''
  debugContent.value = ''

  abortController = new AbortController()
  const systemPrompt = buildPrompt()
  debugPrompt.value = systemPrompt

  const startTime = Date.now()

  try {
    const response = await fetch('/api/llm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: inputText.value,
        settings: {
          provider: settings.provider,
          baseUrl: settings.baseUrl,
          apiKey: settings.apiKey,
          model: settings.model
        },
        systemPrompt: systemPrompt
      }),
      signal: abortController.signal
    })

    if (!response.ok) {
      const errText = await response.text()
      throw new Error(errText || `HTTP ${response.status}`)
    }

    const reader = response.body?.getReader()
    if (!reader) throw new Error('无法读取响应流')

    const decoder = new TextDecoder()
    let reasoningContent = ''
    let finalContent = ''
    let buffer = ''
    let lastParsedIndex = 0

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue

        // 兼容 SSE (data: ...) 和 纯 NDJSON
        const jsonStr = trimmed.startsWith('data:') ? trimmed.slice(5).trim() : trimmed
        if (jsonStr === '[DONE]') continue

        try {
          const json = JSON.parse(jsonStr)
          
          if (json.t === 'thinking') {
            reasoningContent += json.c
            debugReasoning.value = reasoningContent
          } else if (json.t === 'text') {
            if (isThinking.value) isThinking.value = false
            
            finalContent += json.c
            debugContent.value = finalContent
            
            // 解析 JSON Lines
            const newContent = finalContent.slice(lastParsedIndex)
            const contentLines = newContent.split('\n')
            const lastLine = contentLines.pop() || ''
            
            for (const cLine of contentLines) {
              const cTrimmed = cLine.trim()
              if (cTrimmed) {
                try {
                  const wordData = JSON.parse(cTrimmed)
                  // 过滤纯标点符号
                  if (/^[^\w\s\u4e00-\u9fff\u0600-\u06ff\u3040-\u309f\u30a0-\u30ff]$/.test(wordData.original)) {
                    continue
                  }
                  if (!analysisResult.value.find(w => w.original === wordData.original)) {
                    analysisResult.value.push(wordData)
                  }
                } catch {}
              }
            }
            lastParsedIndex = finalContent.length - lastLine.length
          }
        } catch {}
      }
    }

    // 处理最后剩余的内容
    const remaining = finalContent.slice(lastParsedIndex).trim()
    if (remaining) {
      try {
        const wordData = JSON.parse(remaining)
        if (!/^[^\w\s\u4e00-\u9fff\u0600-\u06ff\u3040-\u309f\u30a0-\u30ff]$/.test(wordData.original)) {
          if (!analysisResult.value.find(w => w.original === wordData.original)) {
            analysisResult.value.push(wordData)
          }
        }
      } catch {}
    }

    lastRequestTime.value = Date.now() - startTime

  } catch (e: any) {
    if (e.name === 'AbortError') {
      errorMsg.value = '⏹ 已手动中断本次分析'
    } else {
      errorMsg.value = `分析失败: ${e.message}`
    }
  } finally {
    isLoading.value = false
    isThinking.value = false
    abortController = null
  }
}

const getMorphemeClass = (morphemes: Morpheme[], index: number): string => {
  const currentType = morphemes[index].type
  let typeCount = 0
  for (let i = 0; i < index; i++) {
    if (morphemes[i].type === currentType) typeCount++
  }
  
  const colorSchemes: Record<string, string[]> = {
    root: ['text-amber-400 font-bold'],
    prefix: ['text-cyan-400 font-semibold', 'text-blue-400 font-semibold', 'text-indigo-400 font-semibold', 'text-violet-400 font-semibold'],
    suffix: ['text-emerald-400 font-semibold', 'text-green-400 font-semibold', 'text-teal-400 font-semibold', 'text-lime-400 font-semibold'],
    infix: ['text-fuchsia-400 font-semibold', 'text-pink-400 font-semibold', 'text-rose-400 font-semibold'],
    particle: ['text-sky-400', 'text-blue-300'],
    char: ['text-orange-300 font-bold', 'text-amber-300 font-bold']
  }
  
  const colors = colorSchemes[currentType] || ['text-gray-300']
  return colors[typeCount % colors.length]
}

const exportResult = () => {
  if (analysisResult.value.length === 0) return
  const exportData = {
    version: 2,
    timestamp: Date.now(),
    language: selectedLang.value,
    inputText: inputText.value,
    result: analysisResult.value
  }
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `morphology_${selectedLang.value}_${Date.now()}.json`
  a.click()
  URL.revokeObjectURL(url)
}

const importResult = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target?.result as string)
      if (!data.result || !Array.isArray(data.result)) throw new Error('文件格式不正确')
      selectedLang.value = data.language || 'auto'
      inputText.value = data.inputText || ''
      analysisResult.value = data.result
      errorMsg.value = ''
    } catch (err: any) {
      errorMsg.value = `导入失败: ${err.message}`
    }
  }
  reader.readAsText(file)
  ;(event.target as HTMLInputElement).value = ''
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: #0f172a; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #475569; }

.form-input-dark, .form-select-dark,
input[type="text"], input[type="password"], textarea, select {
  background-color: #1e293b !important;
  color: #f1f5f9 !important;
  border: 1px solid #334155 !important;
  -webkit-text-fill-color: #f1f5f9 !important;
}
select option {
  background-color: #0f172a !important;
  color: #f1f5f9 !important;
}
::placeholder { color: #64748b !important; opacity: 1 !important; }
select.form-select-dark {
  background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e") !important;
  background-position: right 0.5rem center !important;
  background-repeat: no-repeat !important;
  background-size: 1.5em 1.5em !important;
  padding-right: 2rem !important;
}
</style>