<template>
  <div class="schedule-tool">
    <!-- 左侧：时间表规划 -->
    <div class="left-panel">
      <div class="panel-header">
        <h1>作息规划</h1>
        <div class="header-actions">
          <button @click="saveSchedule" class="btn-sm btn-save" title="保存为文件">💾</button>
          <button @click="triggerLoad" class="btn-sm btn-load" title="从文件读取">📂</button>
          <button @click="clearSchedule" class="btn-sm btn-clear" title="清空">🗑️</button>
          <input 
            ref="fileInput"
            type="file" 
            accept=".json" 
            style="display: none"
            @change="loadSchedule"
          />
        </div>
      </div>

      <!-- 起床时间设置 -->
      <div class="wake-section">
        <label>起床时间（基准）：</label>
        <input type="time" v-model="wakeUpTime" class="input-wake" />
      </div>

      <!-- 添加事件 -->
      <div class="add-section">
        <div class="form-row">
          <input type="text" v-model="newEvent.name" placeholder="事件名" class="input-name" />
          <select v-model="newEvent.type" class="input-type">
            <option value="point">点</option>
            <option value="range">段</option>
          </select>
          <template v-if="newEvent.type === 'point'">
            <input type="time" v-model="newEvent.time" class="input-time" />
          </template>
          <template v-else>
            <input type="time" v-model="newEvent.startTime" class="input-time" />
            <span class="sep">-</span>
            <input type="time" v-model="newEvent.endTime" class="input-time" />
          </template>
          <button @click="addEvent" class="btn-add">+</button>
        </div>
      </div>

      <!-- 事件列表 -->
      <div class="event-list">
        <div v-if="events.length === 0" class="empty">暂无事件</div>
        <div 
          v-for="event in sortedEvents" 
          :key="event.id" 
          class="event-item"
          @contextmenu.prevent="showContextMenu($event, event)"
        >
          <span class="event-time">{{ formatEventTime(event) }}</span>
          <span class="event-name">{{ event.name }}</span>
          <div class="event-actions">
            <button @click="editEvent(event)" class="btn-icon" title="编辑">✏️</button>
            <button @click="deleteEvent(event.id)" class="btn-icon" title="删除">✖</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 右侧：生成输出 -->
    <div class="right-panel">
      <div class="generate-section">
        <label>新起床时间：</label>
        <input type="time" v-model="newWakeUpTime" class="input-wake" />
        <button @click="generateSchedule" class="btn-generate">生成时间表</button>
      </div>

      <div class="output-section">
        <div class="output-header">
          <span>输出结果</span>
          <button @click="copyOutput" class="btn-copy">📋 复制</button>
        </div>
        <textarea 
          ref="outputRef"
          v-model="outputText" 
          readonly 
          class="output-text"
          placeholder="点击「生成时间表」查看结果..."
        ></textarea>
      </div>
    </div>

    <!-- 编辑对话框 -->
    <div v-if="editingEvent" class="modal-overlay" @click.self="editingEvent = null">
      <div class="modal-content">
        <h3>编辑事件</h3>
        <div class="form-row">
          <input type="text" v-model="editingEvent.name" placeholder="事件名称" />
          <select v-model="editingEvent.type">
            <option value="point">时间点</option>
            <option value="range">时间段</option>
          </select>
          <template v-if="editingEvent.type === 'point'">
            <input type="time" v-model="editingEvent.time" />
          </template>
          <template v-else>
            <input type="time" v-model="editingEvent.startTime" />
            <span>-</span>
            <input type="time" v-model="editingEvent.endTime" />
          </template>
        </div>
        <div class="modal-actions">
          <button @click="saveEdit" class="btn-primary">保存</button>
          <button @click="editingEvent = null" class="btn-secondary">取消</button>
        </div>
      </div>
    </div>

    <!-- 右键菜单 -->
    <div 
      v-if="contextMenu.show" 
      class="context-menu"
      :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }"
    >
      <div @click="editEvent(contextMenu.event)">编辑</div>
      <div @click="deleteEvent(contextMenu.event.id)">删除</div>
    </div>

    <!-- 重叠提示 -->
    <div v-if="overlapWarning" class="modal-overlay" @click.self="cancelOverlap">
      <div class="warning-content">
        <p>⚠️ 时间重叠：{{ overlapWarning }}</p>
        <p>是否继续？</p>
        <div class="modal-actions">
          <button @click="confirmOverlap" class="btn-primary">确定</button>
          <button @click="cancelOverlap" class="btn-secondary">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'

// 数据
const wakeUpTime = ref('07:00')
const events = ref([])
const newEvent = ref({ name: '', type: 'point', time: '', startTime: '', endTime: '' })
const editingEvent = ref(null)
const contextMenu = ref({ show: false, x: 0, y: 0, event: null })
const overlapWarning = ref(null)
const pendingEvent = ref(null)
const newWakeUpTime = ref('07:00')
const outputText = ref('')
const outputRef = ref(null)
const fileInput = ref(null)

// 默认范例数据
const defaultEvents = [
  { id: 1, name: '起床', type: 'point', time: '07:00' },
  { id: 2, name: '洗漱', type: 'point', time: '07:15' },
  { id: 3, name: '早餐', type: 'range', startTime: '07:30', endTime: '08:00' },
  { id: 4, name: '通勤', type: 'range', startTime: '08:00', endTime: '09:00' },
  { id: 5, name: '上午工作', type: 'range', startTime: '09:00', endTime: '12:00' },
  { id: 6, name: '午餐+午休', type: 'range', startTime: '12:00', endTime: '13:00' },
  { id: 7, name: '下午工作', type: 'range', startTime: '13:00', endTime: '18:00' },
  { id: 8, name: '通勤', type: 'range', startTime: '18:00', endTime: '19:00' },
  { id: 9, name: '晚餐', type: 'range', startTime: '19:00', endTime: '20:00' },
  { id: 10, name: '休闲/学习', type: 'range', startTime: '20:00', endTime: '22:00' },
  { id: 11, name: '洗漱', type: 'point', time: '22:00' },
  { id: 12, name: '睡觉', type: 'point', time: '22:30' }
]

// 排序事件
const sortedEvents = computed(() => {
  return [...events.value].sort((a, b) => {
    const timeA = a.type === 'point' ? a.time : a.startTime
    const timeB = b.type === 'point' ? b.time : b.startTime
    return timeToMinutes(timeA) - timeToMinutes(timeB)
  })
})

// 时间工具函数
const timeToMinutes = (timeStr) => {
  if (!timeStr) return 0
  const [h, m] = timeStr.split(':').map(Number)
  return h * 60 + m
}

const minutesToTime = (minutes) => {
  const normalized = ((minutes % 1440) + 1440) % 1440
  const h = Math.floor(normalized / 60)
  const m = normalized % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

const formatEventTime = (event) => {
  if (event.type === 'point') return event.time
  return `${event.startTime}-${event.endTime}`
}

// 验证时间段
const validateTimeRange = (startTime, endTime) => {
  const startMin = timeToMinutes(startTime)
  const endMin = timeToMinutes(endTime)
  
  if (endMin <= startMin) {
    return confirm('结束时间早于开始时间，是否表示跨夜时间段（如23:00-01:00）？')
  }
  return true
}

// 检测重叠
const checkOverlap = (event) => {
  const getRange = (e) => {
    if (e.type === 'point') {
      const start = timeToMinutes(e.time)
      return { start, end: start + 15 }
    }
    const start = timeToMinutes(e.startTime)
    let end = timeToMinutes(e.endTime)
    // 跨夜情况
    if (end < start) end += 1440
    return { start, end }
  }
  
  const r1 = getRange(event)
  for (const e of events.value) {
    if (e.id === event.id) continue
    const r2 = getRange(e)
    if (r1.start < r2.end && r1.end > r2.start) {
      return `与"${e.name}"重叠`
    }
  }
  return null
}

// 添加事件
const addEvent = () => {
  if (!newEvent.value.name) { alert('请输入事件名'); return }
  if (newEvent.value.type === 'point' && !newEvent.value.time) { alert('请输入时间'); return }
  if (newEvent.value.type === 'range' && (!newEvent.value.startTime || !newEvent.value.endTime)) { alert('请输入时间段'); return }
  
  // 验证时间段
  if (newEvent.value.type === 'range') {
    if (!validateTimeRange(newEvent.value.startTime, newEvent.value.endTime)) return
  }
  
  const event = {
    id: Date.now(),
    name: newEvent.value.name,
    type: newEvent.value.type
  }
  
  if (newEvent.value.type === 'point') {
    event.time = newEvent.value.time
  } else {
    event.startTime = newEvent.value.startTime
    event.endTime = newEvent.value.endTime
  }
  
  const overlap = checkOverlap(event)
  if (overlap) {
    pendingEvent.value = event
    overlapWarning.value = overlap
    return
  }
  
  events.value.push(event)
  resetNewEvent()
}

const confirmOverlap = () => {
  if (pendingEvent.value) events.value.push(pendingEvent.value)
  pendingEvent.value = null
  overlapWarning.value = null
  resetNewEvent()
}

const cancelOverlap = () => {
  pendingEvent.value = null
  overlapWarning.value = null
}

const resetNewEvent = () => {
  newEvent.value = { name: '', type: 'point', time: '', startTime: '', endTime: '' }
}

// 编辑
const editEvent = (event) => {
  editingEvent.value = { ...event }
  contextMenu.value.show = false
}

const saveEdit = () => {
  // 验证时间段
  if (editingEvent.value.type === 'range') {
    if (!validateTimeRange(editingEvent.value.startTime, editingEvent.value.endTime)) return
  }
  
  const idx = events.value.findIndex(e => e.id === editingEvent.value.id)
  if (idx !== -1) {
    const updated = { ...editingEvent.value }
    const overlap = checkOverlap(updated)
    if (overlap) {
      pendingEvent.value = { ...updated, id: editingEvent.value.id }
      overlapWarning.value = overlap
      editingEvent.value = null
      return
    }
    events.value[idx] = updated
  }
  editingEvent.value = null
}

const deleteEvent = (id) => {
  events.value = events.value.filter(e => e.id !== id)
  contextMenu.value.show = false
}

// 右键菜单
const showContextMenu = (e, event) => {
  contextMenu.value = { show: true, x: e.clientX, y: e.clientY, event }
}
const hideContextMenu = () => { contextMenu.value.show = false }

// 生成时间表
const generateSchedule = () => {
  if (events.value.length === 0) {
    outputText.value = '请先添加事件'
    return
  }
  
  const oldWakeMinutes = timeToMinutes(wakeUpTime.value)
  const newWakeMinutes = timeToMinutes(newWakeUpTime.value)
  const offset = newWakeMinutes - oldWakeMinutes
  const lines = []
  
  lines.push(`作息时间表（起床时间：${newWakeUpTime.value}）`)
  lines.push('─'.repeat(40))
  
  const sorted = sortedEvents.value
  
  // 先计算所有行的时间字符串，找出最大长度
  const timeStrings = []
  for (const event of sorted) {
    if (event.type === 'point') {
      const eventMin = timeToMinutes(event.time)
      const newTime = minutesToTime(eventMin + offset)
      const absMin = eventMin + offset
      
      let dayLabel = ''
      if (absMin < 0) dayLabel = '前日 '
      else if (absMin >= 1440) dayLabel = '次日 '
      
      timeStrings.push(`${dayLabel}${newTime}`)
    } else {
      const startMin = timeToMinutes(event.startTime)
      const endMin = timeToMinutes(event.endTime)
      
      // 判断是否跨夜
      const isOvernight = endMin < startMin
      
      const newStart = minutesToTime(startMin + offset)
      let newEnd
      if (isOvernight) {
        // 跨夜时，结束时间加24小时
        newEnd = minutesToTime(endMin + 1440 + offset)
      } else {
        newEnd = minutesToTime(endMin + offset)
      }
      
      // 计算绝对时间用于判断跨日
      const absStart = startMin + offset
      const absEnd = isOvernight ? (endMin + 1440 + offset) : (endMin + offset)
      
      // 判断跨日标签
      let startLabel = '', endLabel = ''
      if (absStart < 0) startLabel = '前日 '
      else if (absStart >= 1440) startLabel = '次日 '
      
      if (absEnd < 0) endLabel = '前日 '
      else if (absEnd >= 1440) endLabel = '次日 '
      
      timeStrings.push(`${startLabel}${newStart}-${endLabel}${newEnd}`)
    }
  }
  
  // 找出时间字符串的最大长度
  const maxTimeLen = Math.max(...timeStrings.map(s => s.length))
  
  // 生成最终输出，事件名称右对齐
  for (let i = 0; i < sorted.length; i++) {
    const event = sorted[i]
    const timeStr = timeStrings[i]
    const padding = ' '.repeat(maxTimeLen - timeStr.length)
    lines.push(`${timeStr}${padding}  ${event.name}`)
  }
  
  outputText.value = lines.join('\n')
}

// 复制
const copyOutput = async () => {
  if (!outputText.value) return
  try {
    await navigator.clipboard.writeText(outputText.value)
    const btn = document.querySelector('.btn-copy')
    const old = btn.textContent
    btn.textContent = '✓ 已复制'
    setTimeout(() => btn.textContent = old, 1500)
  } catch (e) {
    alert('复制失败，请手动选择复制')
  }
}

// 保存为文件
const saveSchedule = () => {
  const data = {
    wakeUpTime: wakeUpTime.value,
    events: events.value
  }
  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `作息时间表_${new Date().toISOString().split('T')[0]}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// 触发文件选择
const triggerLoad = () => {
  fileInput.value.click()
}

// 从文件读取
const loadSchedule = (e) => {
  const file = e.target.files[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (event) => {
    try {
      const data = JSON.parse(event.target.result)
      wakeUpTime.value = data.wakeUpTime
      events.value = data.events
      alert('已读取')
    } catch (err) {
      alert('文件解析失败')
    }
  }
  reader.readAsText(file)
  
  // 清空 input，允许重复选择同一文件
  e.target.value = ''
}

const clearSchedule = () => {
  if (confirm('确定清空所有事件？')) events.value = []
}

// 生命周期
onMounted(() => {
  events.value = JSON.parse(JSON.stringify(defaultEvents))
  document.addEventListener('click', hideContextMenu)
})

onUnmounted(() => {
  document.removeEventListener('click', hideContextMenu)
})
</script>

<style scoped>
.schedule-tool {
  display: flex;
  gap: 12px;
  padding: 12px;
  background: #1a1a1a;
  color: #e0e0e0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  min-height: 100vh;
  font-size: 13px;
}

/* 左侧 */
.left-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #242424;
  border-radius: 6px;
  padding: 10px;
  min-width: 0;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.panel-header h1 {
  margin: 0;
  color: #4fc3f7;
  font-size: 1.2em;
}

.header-actions {
  display: flex;
  gap: 4px;
}

.btn-sm {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  background: #333;
  transition: background 0.2s;
}

.btn-sm:hover { background: #444; }

.wake-section {
  margin-bottom: 10px;
  padding: 8px;
  background: #1a1a1a;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.wake-section label {
  color: #81d4fa;
  white-space: nowrap;
}

.input-wake {
  padding: 5px 8px;
  border: 1px solid #444;
  border-radius: 3px;
  background: #2a2a2a;
  color: #e0e0e0;
  font-size: 13px;
}

.add-section {
  margin-bottom: 10px;
  padding: 8px;
  background: #1a1a1a;
  border-radius: 4px;
}

.form-row {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: nowrap;
}

input, select {
  padding: 5px 8px;
  border: 1px solid #444;
  border-radius: 3px;
  background: #2a2a2a;
  color: #e0e0e0;
  font-size: 13px;
  font-family: inherit;
}

input:focus, select:focus {
  outline: none;
  border-color: #4fc3f7;
}

.input-name { flex: 2; min-width: 0; }
.input-type { width: 55px; }
.input-time { width: 90px; }
.sep { color: #888; }

.btn-add {
  padding: 5px 12px;
  background: #4fc3f7;
  color: #1a1a1a;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-weight: bold;
}

.btn-add:hover { background: #29b6f6; }

.event-list {
  flex: 1;
  overflow-y: auto;
  background: #1a1a1a;
  border-radius: 4px;
  padding: 6px;
}

.event-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  background: #242424;
  border-radius: 3px;
  margin-bottom: 4px;
  border-left: 3px solid #4fc3f7;
}

.event-time {
  color: #81d4fa;
  font-family: 'Consolas', monospace;
  min-width: 95px;
  font-size: 12px;
}

.event-name {
  flex: 1;
  color: #e0e0e0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.event-actions {
  display: flex;
  gap: 4px;
  opacity: 0.6;
}

.event-item:hover .event-actions { opacity: 1; }

.btn-icon {
  padding: 2px 6px;
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 12px;
  border-radius: 3px;
}

.btn-icon:hover { background: #333; }

.empty {
  text-align: center;
  color: #666;
  padding: 20px;
}

/* 右侧 */
.right-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.generate-section {
  background: #242424;
  padding: 10px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.generate-section label {
  color: #81d4fa;
  white-space: nowrap;
}

.btn-generate {
  padding: 6px 16px;
  background: #66bb6a;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
}

.btn-generate:hover { background: #4caf50; }

.output-section {
  flex: 1;
  background: #242424;
  border-radius: 6px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.output-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  color: #81d4fa;
  font-weight: bold;
}

.btn-copy {
  padding: 4px 10px;
  background: #ffa726;
  color: white;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
}

.btn-copy:hover { background: #fb8c00; }

.output-text {
  flex: 1;
  width: 100%;
  padding: 10px;
  background: #1a1a1a;
  color: #e0e0e0;
  border: 1px solid #333;
  border-radius: 4px;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 13px;
  line-height: 1.6;
  resize: none;
  min-height: 400px;
}

.output-text:focus {
  outline: none;
  border-color: #4fc3f7;
}

/* 对话框 */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content, .warning-content {
  background: #2a2a2a;
  padding: 20px;
  border-radius: 6px;
  min-width: 380px;
  border: 1px solid #444;
}

.warning-content { border: 2px solid #ffa726; }

.modal-content h3 {
  color: #4fc3f7;
  margin: 0 0 15px 0;
}

.modal-content .form-row {
  margin-bottom: 15px;
}

.modal-content input, .modal-content select {
  flex: 1;
}

.modal-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 15px;
}

.btn-primary {
  padding: 6px 16px;
  background: #4fc3f7;
  color: #1a1a1a;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-weight: bold;
}

.btn-secondary {
  padding: 6px 16px;
  background: #555;
  color: white;
  border: none;
  border-radius: 3px;
  cursor: pointer;
}

.context-menu {
  position: fixed;
  background: #2a2a2a;
  border: 1px solid #444;
  border-radius: 4px;
  padding: 4px 0;
  z-index: 2000;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}

.context-menu div {
  padding: 6px 20px;
  cursor: pointer;
  transition: background 0.15s;
}

.context-menu div:hover { background: #3a3a3a; }

/* 滚动条 */
.event-list::-webkit-scrollbar,
.output-text::-webkit-scrollbar {
  width: 6px;
}

.event-list::-webkit-scrollbar-thumb,
.output-text::-webkit-scrollbar-thumb {
  background: #444;
  border-radius: 3px;
}

/* 响应式布局 - 手机竖屏 */
@media (max-width: 768px) {
  .schedule-tool {
    flex-direction: column;
    padding: 8px;
    gap: 8px;
  }
  
  .left-panel,
  .right-panel {
    width: 100%;
  }
  
  .panel-header h1 {
    font-size: 1.1em;
  }
  
  .form-row {
    flex-wrap: wrap;
  }
  
  .input-name {
    flex: 1 1 100%;
    margin-bottom: 6px;
  }
  
  .input-type,
  .input-time {
    flex: 1;
    min-width: 80px;
  }
  
  .btn-add {
    flex: 0 0 auto;
  }
  
  .wake-section {
    flex-wrap: wrap;
  }
  
  .generate-section {
    flex-wrap: wrap;
  }
  
  .generate-section label {
    flex: 0 0 100%;
    margin-bottom: 6px;
  }
  
  .input-wake {
    flex: 1;
  }
  
  .btn-generate {
    flex: 0 0 auto;
  }
  
  .output-text {
    min-height: 300px;
    font-size: 12px;
  }
  
  .modal-content,
  .warning-content {
    min-width: auto;
    width: 90%;
    max-width: 400px;
    padding: 15px;
  }
  
  .modal-content .form-row {
    flex-direction: column;
    align-items: stretch;
  }
  
  .modal-content input,
  .modal-content select {
    width: 100%;
  }
}
</style>