<script setup lang="ts">
useHead({
  title: '健身计算器',
  link: [{ rel: 'stylesheet', href: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css' }],
  script: [{ src: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js', defer: true }],
})

/* ───── helpers ───── */
const tex = (s: string, display = false) => {
  try {
    if (typeof window !== 'undefined' && (window as any).katex)
      return (window as any).katex.renderToString(s, { throwOnError: false, displayMode: display })
  } catch { /* */ }
  return `<code class="tex-fallback">${s}</code>`
}
const fmt = (n: number, d = 2) => (isFinite(n) && n > 0 ? n.toFixed(d) : '—')
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

const activeTab = ref('speed')
const tabs = [
  { id: 'speed', label: '⚡ 速度换算' },
  { id: 'avg', label: '📊 平均速度' },
  { id: 'cal', label: '🔥 热量消耗' },
  { id: 'bar', label: '🏋️ 杠铃配重' },
]

/* ═══════════════════════════════════════════
   1. 速度换算
   ═══════════════════════════════════════════ */
interface SpeedUnit { id: string; label: string; toMs: (v: number) => number; fromMs: (v: number) => number; pace: boolean }
const speedUnits: SpeedUnit[] = [
  { id: 'ms',    label: 'm/s',    toMs: v => v,                fromMs: v => v,                pace: false },
  { id: 'kmh',   label: 'km/h',   toMs: v => v / 3.6,          fromMs: v => v * 3.6,          pace: false },
  { id: 'mph',   label: 'mph',    toMs: v => v * 0.44704,      fromMs: v => v / 0.44704,      pace: false },
  { id: 'fts',   label: 'ft/s',   toMs: v => v * 0.3048,       fromMs: v => v / 0.3048,       pace: false },
  { id: 'minkm', label: 'min/km', toMs: v => 1000 / (v * 60),  fromMs: v => 1000 / (v * 60),  pace: true },
  { id: 'minmi', label: 'min/mi', toMs: v => 1609.344 / (v * 60), fromMs: v => 1609.344 / (v * 60), pace: true },
]
const speedVal = ref('')
const speedUnit = ref('kmh')
const parsePace = (s: string): number => {
  if (s.includes(':')) { const [m, sec] = s.split(':').map(Number); return m + (sec || 0) / 60 }
  return parseFloat(s)
}
const fmtPace = (decMin: number) => {
  if (!isFinite(decMin) || decMin <= 0) return '—'
  const m = Math.floor(decMin), s = Math.round((decMin - m) * 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

const speedResults = computed(() => {
  const raw = speedUnit.value === 'minkm' || speedUnit.value === 'minmi' ? parsePace(speedVal.value) : parseFloat(speedVal.value)
  if (!raw || raw <= 0) return speedUnits.map(u => ({ ...u, display: '—' }))
  const unit = speedUnits.find(u => u.id === speedUnit.value)!
  const ms = unit.toMs(raw)
  return speedUnits.map(u => {
    const val = u.fromMs(ms)
    const display = u.pace ? `${fmtPace(val)}  (${fmt(val, 3)})` : fmt(val, 4)
    return { ...u, display }
  })
})

const presets = [
  { label: '步行 5 km/h', unit: 'kmh', val: '5' },
  { label: '慢跑 8 km/h', unit: 'kmh', val: '8' },
  { label: '跑步 12 km/h', unit: 'kmh', val: '12' },
  { label: '配速 5:00 /km', unit: 'minkm', val: '5:00' },
  { label: '配速 6:00 /km', unit: 'minkm', val: '6:00' },
]
const applyPreset = (p: typeof presets[0]) => { speedUnit.value = p.unit; speedVal.value = p.val }

/* ═══════════════════════════════════════════
   2. 平均速度
   ═══════════════════════════════════════════ */
interface Segment { speed: string; unit: string; mode: 'dist' | 'time'; value: string; reps: number }
const segments = ref<Segment[]>([
  { speed: '8', unit: 'kmh', mode: 'time', value: '20', reps: 3 },
  { speed: '12', unit: 'kmh', mode: 'time', value: '10', reps: 3 },
])
const addSegment = () => segments.value.push({ speed: '', unit: 'kmh', mode: 'time', value: '', reps: 1 })
const removeSegment = (i: number) => { if (segments.value.length > 1) segments.value.splice(i, 1) }

const avgResult = computed(() => {
  let totalDist = 0, totalTime = 0, valid = true
  for (const seg of segments.value) {
    const spd = parseFloat(seg.speed), val = parseFloat(seg.value)
    const reps = seg.reps || 1
    if (!spd || spd <= 0 || !val || val <= 0) { valid = false; continue }
    const ms = speedUnits.find(u => u.id === seg.unit)!.toMs(spd)
    if (seg.mode === 'dist') {
      const d = val * 1000 * reps // km → m, 乘以次数
      totalDist += d; totalTime += (d / reps) / ms * reps
    } else {
      const t = val * 60 * reps // min → s, 乘以次数
      totalTime += t; totalDist += ms * (t / reps) * reps
    }
  }
  if (!valid || totalTime <= 0) return null
  const avgMs = totalDist / totalTime
  return {
    ms: avgMs,
    kmh: avgMs * 3.6,
    minkm: 1000 / (avgMs * 60),
    totalDistKm: totalDist / 1000,
    totalTimeMin: totalTime / 60,
  }
})

/* ═══════════════════════════════════════════
   3. 热量消耗
   ═══════════════════════════════════════════ */
const activities = [
  { id: 'walk',    label: '步行 (5 km/h)',     met: 3.5 },
  { id: 'jog',     label: '慢跑 (8 km/h)',      met: 7.0 },
  { id: 'run10',   label: '跑步 (10 km/h)',     met: 9.8 },
  { id: 'run12',   label: '跑步 (12 km/h)',     met: 11.5 },
  { id: 'run16',   label: '快跑 (16 km/h)',     met: 14.5 },
  { id: 'cycle',   label: '骑行 (中等)',         met: 6.8 },
  { id: 'swim',    label: '游泳 (中等)',         met: 7.0 },
  { id: 'hiit',    label: 'HIIT',               met: 8.0 },
  { id: 'rope',    label: '跳绳',               met: 10.0 },
  { id: 'stair',   label: '爬楼梯',             met: 9.0 },
  { id: 'weight',  label: '力量训练',            met: 5.0 },
  { id: 'yoga',    label: '瑜伽',               met: 2.5 },
]
const calActivity = ref('run10')
const calWeight = ref(70)
const calDuration = ref(30)
const calCustomMet = ref(false)
const calMetVal = ref(9.8)

const calResult = computed(() => {
  const met = calCustomMet.value ? calMetVal.value : activities.find(a => a.id === calActivity.value)!.met
  const hrs = calDuration.value / 60
  const kcal = met * calWeight.value * hrs
  return { met, kcal, kj: kcal * 4.184 }
})

/* ═══════════════════════════════════════════
   4. 杠铃配重
   ═══════════════════════════════════════════ */
const barWeight = ref(20)
const targetWeight = ref(100)
const plateSizes = [25, 20, 15, 10, 5, 2.5, 1.5, 1.25]
const plateColors: Record<number, string> = {
  25: '#e03131', 20: '#1971c2', 15: '#e8a317', 10: '#2f9e44',
  5: '#868e96', 2.5: '#495057', 1.5: '#7048e8', 1.25: '#adb5bd',
}
interface PlateInfo { size: number; limit: number; enabled: boolean }
const plates = ref<PlateInfo[]>(plateSizes.map(s => ({ size: s, limit: 99, enabled: s === 20 || s === 10 || s === 5 || s === 2.5 })))

const barResult = computed(() => {
  const perSide = (targetWeight.value - barWeight.value) / 2
  if (perSide < 0) return { error: '目标重量不能低于杠铃杆重量', perSide: 0, used: [], achievable: 0 }
  let remaining = perSide
  const used: { size: number; count: number }[] = []
  for (const p of plates.value.filter(p => p.enabled).sort((a, b) => b.size - a.size)) {
    const maxPerSide = Math.floor(p.limit / 2)
    const count = Math.min(maxPerSide, Math.floor(remaining / p.size * 100) / 100)
    const intCount = Math.floor(count)
    if (intCount > 0) { used.push({ size: p.size, count: intCount }); remaining -= intCount * p.size }
  }
  remaining = Math.round(remaining * 100) / 100
  const achievable = barWeight.value + 2 * (perSide - remaining)
  return { error: null, perSide, used, achievable, remaining }
})

const totalUsedWeight = computed(() => {
  if (barResult.value.error) return 0
  return barResult.value.used.reduce((s, p) => s + p.size * p.count * 2, 0) + barWeight.value
})
</script>

<template>
  <div class="app">
    <h1 class="title">🏋️ 健身计算器</h1>

    <!-- Tabs -->
    <nav class="tabs">
      <button v-for="t in tabs" :key="t.id" :class="{ active: activeTab === t.id }" @click="activeTab = t.id">
        {{ t.label }}
      </button>
    </nav>

    <!-- ═══ 1. 速度换算 ═══ -->
    <section v-if="activeTab === 'speed'" class="panel">
      <h2>速度单位换算</h2>
      <p class="formula">
        <span class="formula-text" v-html="tex('v = \\dfrac{d}{t},\\quad 1\\;\\text{m/s} = 3.6\\;\\text{km/h}', true)" />
        <span class="tooltip-trigger" data-tooltip="v: 速度 (velocity)；d: 距离 (distance)；t: 时间 (time)">ⓘ</span>
      </p>

      <div class="presets">
        <button v-for="p in presets" :key="p.label" class="preset-btn" @click="applyPreset(p)">{{ p.label }}</button>
      </div>

      <div class="input-row">
        <select v-model="speedUnit" class="sel">
          <option v-for="u in speedUnits" :key="u.id" :value="u.id">{{ u.label }}</option>
        </select>
        <input v-model="speedVal" class="inp" :placeholder="speedUnit.includes('min') ? '如 5:30 或 5.5' : '输入数值'" />
      </div>

      <div class="result-grid">
        <div v-for="r in speedResults" :key="r.id" class="result-card" :class="{ highlight: r.id === speedUnit }">
          <span class="unit-label">{{ r.label }}</span>
          <span class="unit-val">{{ r.display }}</span>
        </div>
      </div>
    </section>

    <!-- ═══ 2. 平均速度 ═══ -->
    <section v-if="activeTab === 'avg'" class="panel">
      <h2>分段平均速度</h2>
      <p class="formula">
        <span class="formula-text" v-html="tex('\\bar{v} = \\dfrac{\\sum d_i}{\\sum t_i} = \\dfrac{\\sum d_i}{\\sum \\frac{d_i}{v_i}}', true)" />
        <span class="tooltip-trigger" data-tooltip="v̄: 平均速度；dᵢ: 第 i 段距离；tᵢ: 第 i 段时间；vᵢ: 第 i 段速度">ⓘ</span>
      </p>

      <div v-for="(seg, i) in segments" :key="i" class="seg-row">
        <span class="seg-idx">#{{ i + 1 }}</span>
        <input v-model="seg.speed" class="inp sm" placeholder="速度" />
        <select v-model="seg.unit" class="sel sm">
          <option v-for="u in speedUnits.filter(u => !u.pace)" :key="u.id" :value="u.id">{{ u.label }}</option>
        </select>
        <select v-model="seg.mode" class="sel sm">
          <option value="time">时长(min)</option>
          <option value="dist">距离(km)</option>
        </select>
        <input v-model="seg.value" class="inp sm" :placeholder="seg.mode === 'time' ? '分钟' : '公里'" />
        <input v-model.number="seg.reps" type="number" class="inp xs" min="1" placeholder="次数" title="重复次数" />
        <button class="btn-del" @click="removeSegment(i)" title="删除">✕</button>
      </div>
      <button class="btn-add" @click="addSegment">＋ 添加分段</button>

      <div v-if="avgResult" class="avg-result">
        <div class="big-val">{{ fmt(avgResult.kmh, 2) }} <small>km/h</small></div>
        <div class="sub-vals">
          <span>{{ fmt(avgResult.ms, 2) }} m/s</span>
          <span>配速 {{ fmtPace(avgResult.minkm) }} /km</span>
        </div>
        <div class="sub-vals">
          <span>总距离 {{ fmt(avgResult.totalDistKm, 2) }} km</span>
          <span>总时长 {{ fmt(avgResult.totalTimeMin, 1) }} min</span>
        </div>
      </div>
      <p v-else class="hint">请填写有效的分段数据</p>
    </section>

    <!-- ═══ 3. 热量消耗 ═══ -->
    <section v-if="activeTab === 'cal'" class="panel">
      <h2>运动热量消耗</h2>
      <p class="formula">
        <span class="formula-text" v-html="tex('E = \\text{MET} \\times m_{\\text{kg}} \\times t_{\\text{h}} \\quad (\\text{kcal})', true)" />
        <span class="tooltip-trigger" data-tooltip="E: 能量消耗 (kcal)；MET: 代谢当量 (1 MET = 1 kcal/kg/h，静息代谢率)；m: 体重 (kg)；t: 运动时长 (小时)">ⓘ</span>
      </p>

      <div class="form-grid">
        <label>运动类型
          <select v-model="calActivity" class="sel" :disabled="calCustomMet">
            <option v-for="a in activities" :key="a.id" :value="a.id">{{ a.label }} (MET {{ a.met }})</option>
          </select>
        </label>
        <label>
          <input type="checkbox" v-model="calCustomMet" /> 自定义 MET
          <input v-if="calCustomMet" v-model.number="calMetVal" type="number" step="0.1" min="0.5" class="inp sm" />
        </label>
        <label>体重 (kg)
          <div class="num-row">
            <button class="btn-sm" @click="calWeight = Math.max(30, calWeight - 1)">−</button>
            <input v-model.number="calWeight" type="number" class="inp sm" min="30" max="200" />
            <button class="btn-sm" @click="calWeight = Math.min(200, calWeight + 1)">＋</button>
          </div>
        </label>
        <label>时长 (min)
          <div class="num-row">
            <button class="btn-sm" @click="calDuration = Math.max(1, calDuration - 5)">−</button>
            <input v-model.number="calDuration" type="number" class="inp sm" min="1" />
            <button class="btn-sm" @click="calDuration += 5">＋</button>
          </div>
        </label>
      </div>

      <div class="cal-result">
        <div class="big-val fire">🔥 {{ fmt(calResult.kcal, 0) }} <small>kcal</small></div>
        <div class="sub-vals">
          <span>{{ fmt(calResult.kj, 0) }} kJ</span>
          <span>MET = {{ calResult.met }}</span>
        </div>
      </div>
    </section>

    <!-- ═══ 4. 杠铃配重 ═══ -->
    <section v-if="activeTab === 'bar'" class="panel">
      <h2>杠铃片配重计算</h2>
      <p class="formula">
        <span class="formula-text" v-html="tex('W_{\\text{total}} = W_{\\text{bar}} + 2\\sum n_i\\, w_i', true)" />
        <span class="tooltip-trigger" data-tooltip="W_total: 总重量；W_bar: 杠铃杆重量；nᵢ: 第 i 种杠铃片每侧数量；wᵢ: 第 i 种杠铃片单片重量">ⓘ</span>
      </p>

      <div class="form-grid">
        <label>杠铃杆 (kg)
          <div class="num-row">
            <button class="btn-sm" @click="barWeight = Math.max(0, barWeight - 5)">−</button>
            <input v-model.number="barWeight" type="number" class="inp sm" min="0" step="5" />
            <button class="btn-sm" @click="barWeight += 5">＋</button>
          </div>
        </label>
        <label>目标总重 (kg)
          <div class="num-row">
            <button class="btn-sm" @click="targetWeight = Math.max(0, targetWeight - 2.5)">−</button>
            <input v-model.number="targetWeight" type="number" class="inp sm" min="0" step="2.5" />
            <button class="btn-sm" @click="targetWeight += 2.5">＋</button>
          </div>
        </label>
      </div>

      <h3>可用杠铃片 <small>(总数，双侧共用)</small></h3>
      <div class="plate-config">
        <div v-for="p in plates" :key="p.size" class="plate-item" :class="{ off: !p.enabled }">
          <label class="plate-toggle">
            <input type="checkbox" v-model="p.enabled" />
            <span class="plate-dot" :style="{ background: plateColors[p.size] }" />
            {{ p.size }} kg
          </label>
          <input v-if="p.enabled" v-model.number="p.limit" type="number" class="inp xs" min="0" max="99" title="可用总数" />
        </div>
      </div>

      <div v-if="barResult.error" class="warn">{{ barResult.error }}</div>
      <template v-else>
        <!-- Visual barbell -->
        <div class="barbell-vis">
          <div class="plates-side">
            <template v-for="p in [...barResult.used].reverse()" :key="'l' + p.size">
              <span v-for="c in p.count" :key="c" class="plate-block" :style="{ background: plateColors[p.size], width: Math.max(12, p.size * 2.5) + 'px' }">{{ p.size }}</span>
            </template>
          </div>
          <div class="bar-shaft">
            <span>{{ barWeight }}kg</span>
          </div>
          <div class="plates-side">
            <template v-for="p in barResult.used" :key="'r' + p.size">
              <span v-for="c in p.count" :key="c" class="plate-block" :style="{ background: plateColors[p.size], width: Math.max(12, p.size * 2.5) + 'px' }">{{ p.size }}</span>
            </template>
          </div>
        </div>

        <div class="bar-result">
          <div class="big-val">{{ fmt(totalUsedWeight, 1) }} <small>kg</small></div>
          <div v-if="barResult.remaining > 0.01" class="warn">
            ⚠ 无法精确配重，差 {{ fmt(barResult.remaining, 2) }} kg/侧（实际 {{ fmt(barResult.achievable, 1) }} kg）
          </div>
        </div>

        <table class="plate-table">
          <thead><tr><th>片重</th><th>每侧</th><th>共需</th></tr></thead>
          <tbody>
            <tr v-for="p in barResult.used" :key="p.size">
              <td><span class="plate-dot" :style="{ background: plateColors[p.size] }" /> {{ p.size }} kg</td>
              <td>{{ p.count }}</td>
              <td>{{ p.count * 2 }}</td>
            </tr>
          </tbody>
        </table>
      </template>
    </section>

    <footer class="foot">Fitness Calculator · Built with Vue 3 + Nuxt</footer>
  </div>
</template>

<style scoped>
/* ───── reset & base ───── */
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
.app{
  max-width:780px;margin:0 auto;padding:24px 16px 48px;
  font-family:'Inter','Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;
  color:#e0e0e8;background:#0c0c18;min-height:100vh;
}
.title{text-align:center;font-size:1.8rem;margin-bottom:20px;color:#fff}

/* ───── tabs ───── */
.tabs{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-bottom:24px}
.tabs button{
  padding:8px 16px;border:1px solid #2a2a4a;border-radius:8px;
  background:#14142a;color:#a0a0c0;cursor:pointer;font-size:.9rem;transition:.2s;
}
.tabs button:hover{background:#1e1e3a;color:#fff}
.tabs button.active{background:linear-gradient(135deg,#1a6bff,#00c6ff);color:#fff;border-color:transparent;font-weight:600}

/* ───── panel ───── */
.panel{background:#13132a;border:1px solid #22224a;border-radius:14px;padding:24px 20px}
.panel h2{font-size:1.25rem;margin-bottom:6px;color:#fff}
.panel h3{font-size:1rem;margin:16px 0 8px;color:#c0c0e0}
.panel h3 small{color:#707090;font-weight:400}
.formula{text-align:center;margin:10px 0 16px;min-height:28px;color:#ffd43b;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
.formula-text{display:inline-block}
:deep(.tex-fallback){color:#ffd43b;font-size:.85em}
:deep(.katex){color:#ffd43b !important;font-size:1.05em}

/* ───── tooltip ───── */
.tooltip-trigger{
  display:inline-flex;align-items:center;justify-content:center;
  width:20px;height:20px;border-radius:50%;
  background:#2a2a5a;color:#80b0ff;cursor:help;font-size:.75rem;font-weight:700;
  position:relative;transition:.2s;
}
.tooltip-trigger:hover{background:#3a3a7a;color:#fff}
.tooltip-trigger::after{
  content:attr(data-tooltip);
  position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);
  background:#1a1a3a;border:1px solid #3a3a6a;border-radius:6px;
  padding:8px 12px;font-size:.8rem;color:#d0d0e0;white-space:nowrap;
  opacity:0;pointer-events:none;transition:.2s;z-index:10;
  max-width:280px;white-space:normal;text-align:left;line-height:1.4;
}
.tooltip-trigger:hover::after,.tooltip-trigger:focus::after{opacity:1}
@media(hover:none){
  .tooltip-trigger:active::after{opacity:1}
}

/* ───── inputs ───── */
.inp,.sel{
  background:#0a0a1a;border:1px solid #2a2a50;border-radius:6px;
  color:#e0e0f0;padding:8px 10px;font-size:.95rem;outline:none;transition:.2s;
}
.inp:focus,.sel:focus{border-color:#4a8aff;box-shadow:0 0 0 2px rgba(74,138,255,.2)}
.inp.sm{width:90px;text-align:center}
.inp.xs{width:54px;text-align:center;padding:4px 6px;font-size:.85rem}
.sel.sm{width:100px}
.input-row{display:flex;gap:10px;margin-bottom:16px;align-items:center}
.input-row .inp{flex:1}
.input-row .sel{width:120px}
.num-row{display:flex;gap:4px;align-items:center}
.btn-sm{
  width:32px;height:32px;border:1px solid #2a2a50;border-radius:6px;
  background:#1a1a3a;color:#80b0ff;cursor:pointer;font-size:1.1rem;
  display:flex;align-items:center;justify-content:center;transition:.15s;
}
.btn-sm:hover{background:#2a2a5a;color:#fff}

/* ───── presets ───── */
.presets{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}
.preset-btn{
  padding:4px 10px;border:1px solid #2a2a50;border-radius:20px;
  background:#1a1a30;color:#80c0ff;cursor:pointer;font-size:.8rem;transition:.15s;
}
.preset-btn:hover{background:#2a3a6a;color:#fff}

/* ───── result grid (speed) ───── */
.result-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}
.result-card{
  background:#0e0e22;border:1px solid #22224a;border-radius:8px;padding:12px;text-align:center;
}
.result-card.highlight{border-color:#4a8aff;background:#141440}
.unit-label{display:block;font-size:.8rem;color:#7080a0;margin-bottom:4px}
.unit-val{font-size:1.1rem;color:#fff;font-weight:600}

/* ───── segments (avg) ───── */
.seg-row{display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap}
.seg-idx{color:#5070a0;font-weight:700;min-width:28px}
.btn-del{background:none;border:none;color:#ff6b6b;cursor:pointer;font-size:1rem;padding:4px}
.btn-del:hover{color:#ff4040}
.btn-add{
  margin-top:4px;padding:6px 14px;border:1px dashed #3a3a6a;border-radius:6px;
  background:transparent;color:#6090d0;cursor:pointer;font-size:.85rem;
}
.btn-add:hover{background:#1a1a3a;color:#fff}
.avg-result,.cal-result,.bar-result{
  margin-top:18px;padding:16px;background:#0e0e22;border-radius:10px;text-align:center;
  border:1px solid #22224a;
}
.big-val{font-size:2rem;font-weight:700;color:#fff}
.big-val small{font-size:.9rem;color:#8090b0;font-weight:400}
.big-val.fire{color:#ff8c42}
.sub-vals{display:flex;gap:16px;justify-content:center;margin-top:6px;color:#8090b0;font-size:.9rem;flex-wrap:wrap}
.hint{color:#506080;text-align:center;margin-top:14px;font-size:.9rem}

/* ───── calorie form ───── */
.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px}
.form-grid label{display:flex;flex-direction:column;gap:4px;font-size:.85rem;color:#9090b0}
.form-grid label .sel,.form-grid label .inp{width:100%}
@media(max-width:500px){.form-grid{grid-template-columns:1fr}}

/* ───── barbell ───── */
.plate-config{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.plate-item{
  display:flex;align-items:center;gap:6px;padding:6px 10px;
  background:#0e0e22;border:1px solid #22224a;border-radius:8px;
}
.plate-item.off{opacity:.35}
.plate-toggle{display:flex;align-items:center;gap:4px;font-size:.85rem;cursor:pointer;color:#c0c0e0}
.plate-dot{display:inline-block;width:12px;height:12px;border-radius:50%;vertical-align:middle}
.warn{color:#ff6b6b;font-size:.9rem;text-align:center;margin:8px 0}

/* barbell visual */
.barbell-vis{
  display:flex;align-items:center;justify-content:center;gap:0;
  margin:16px 0;padding:12px 0;overflow-x:auto;
}
.plates-side{display:flex;align-items:center;gap:2px}
.plate-block{
  display:inline-flex;align-items:center;justify-content:center;
  height:48px;border-radius:4px;color:#fff;font-size:.7rem;font-weight:700;
  text-shadow:0 1px 2px rgba(0,0,0,.6);min-width:14px;
}
.bar-shaft{
  width:120px;height:14px;background:linear-gradient(90deg,#555,#888,#555);
  border-radius:3px;display:flex;align-items:center;justify-content:center;
  color:#ccc;font-size:.65rem;font-weight:600;
}

/* plate table */
.plate-table{width:100%;max-width:320px;margin:12px auto 0;border-collapse:collapse;font-size:.9rem}
.plate-table th{color:#7080a0;font-weight:600;padding:6px 8px;border-bottom:1px solid #22224a;text-align:center}
.plate-table td{padding:6px 8px;text-align:center;color:#d0d0e0;border-bottom:1px solid #1a1a3a}

.foot{text-align:center;margin-top:32px;color:#3a3a5a;font-size:.75rem}
</style>