<template>
  <div class="calculator-container">
    <!-- 左侧：控制面板 -->
    <aside class="left-panel">
      <header class="header">
        <h1>🥗 营养计算器</h1>
        <p class="subtitle">精准到克 · 科学配比</p>
      </header>

      <div class="panel-section">
        <h3 class="section-title">基础设置</h3>
        <div class="input-group">
          <label>目标人群</label>
          <select v-model="selectedGroup">
            <option v-for="group in groups" :key="group.id" :value="group.id">{{ group.name }}</option>
          </select>
        </div>
        
        <div class="input-group">
          <label>当前体重 (kg)</label>
          <input type="number" v-model.number="weight" min="20" max="300" step="0.1" placeholder="体重" />
        </div>

        <div class="input-group sub-option" v-if="selectedGroup === 'weight_loss'">
          <label>减重速度 (kg/周)</label>
          <input type="number" v-model.number="lossSpeed" min="0.1" max="1.0" step="0.1" />
          <span class="hint">推荐0.5~1.0，防肌肉流失</span>
        </div>

        <div class="input-group sub-option" v-if="isDiseaseGroup">
          <label>病情严重程度</label>
          <select v-model="diseaseSeverity">
            <option v-for="level in diseaseLevels[selectedGroup]" :key="level.id" :value="level.id">
              {{ level.name }} ({{ level.indicator }})
            </option>
          </select>
        </div>
      </div>

      <div class="panel-section">
        <h3 class="section-title">餐次配置</h3>
        <div class="meal-mode-selector">
          <button v-for="mode in [2, 3, 4, 5]" :key="mode" :class="{ active: mealMode === mode }" @click="setMealMode(mode)">
            {{ mode }}餐
          </button>
        </div>
        
        <div class="meal-type-list">
          <div class="meal-type-item" v-for="(meal, index) in currentMeals" :key="index">
            <span class="meal-name">{{ meal.name }} <small>({{ Math.round(meal.ratio * 100) }}%)</small></span>
            <select v-model="mealTypes[index]" class="meal-type-select">
              <option value="main">正餐</option>
              <option value="snack">点心</option>
            </select>
          </div>
        </div>
      </div>
    </aside>

    <!-- 右侧：结果展示 -->
    <main class="right-panel">
      <!-- 宏量营养素 -->
      <div class="card">
        <h2>📊 今日营养素需求</h2>
        <div class="stat-grid">
          <div class="stat-item">
            <span class="stat-value">{{ totalEnergy }}</span>
            <span class="stat-label">总能量 (kcal)</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ totalProtein }}</span>
            <span class="stat-label">蛋白质 (g)</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ totalFat }}</span>
            <span class="stat-label">脂肪 (g)</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ totalCarb }}</span>
            <span class="stat-label">碳水 (g)</span>
          </div>
        </div>
      </div>

      <!-- 总食物重量 -->
      <div class="card">
        <h2>🛒 今日总食物重量 (生重)</h2>
        <div class="food-list">
          <div class="food-item" v-for="food in totalFoodList" :key="food.name">
            <span class="food-icon">{{ food.icon }}</span>
            <span class="food-name">{{ food.name }}</span>
            <span class="food-weight">{{ food.weight }}g</span>
          </div>
        </div>
      </div>

      <!-- 每餐分配详情 -->
      <div class="card">
        <h2>🍱 每餐食物分配建议</h2>
        <div class="meal-details">
          <div class="meal-detail-item" v-for="(meal, index) in currentMeals" :key="index">
            <div class="meal-detail-header">
              <span>{{ meal.name }}</span>
              <span class="badge" :class="mealTypes[index]">{{ mealTypes[index] === 'main' ? '正餐' : '点心' }}</span>
            </div>
            <div class="meal-detail-grid">
              <div v-for="food in mealFoodList[index]" :key="food.name" class="meal-food-tag">
                {{ food.icon }} {{ food.name }} <strong>{{ food.weight }}g</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 咖啡因提示 -->
      <div class="card caffeine-card">
        <h2>☕ 咖啡因摄入指南</h2>
        <p class="caffeine-limit">
          今日上限：<strong>{{ caffeineLimit }} mg</strong> 
          <span class="hint-text">(健康≤400mg，疾病≤200mg)</span>
        </p>
        <div class="caffeine-grid">
          <div class="caffeine-item" v-for="drink in caffeineDrinks" :key="drink.name">
            <span class="drink-icon">{{ drink.icon }}</span>
            <span class="drink-name">{{ drink.name }}</span>
            <span class="drink-max">≤{{ drink.maxMl }}ml</span>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, reactive, watch } from 'vue'

// ================= 状态管理 =================
const weight = ref(65)
const selectedGroup = ref('healthy_light')
const lossSpeed = ref(0.5)
const diseaseSeverity = ref('mild')
const mealMode = ref(3)
const mealTypes = reactive(['main', 'main', 'main'])

// ================= 基础配置 =================
const groups = [
  { id: 'healthy_light', name: '健康成人 (轻体力)', energy: 30, protein: 1.0, salt: 5, veg: 500, fruit: 300, oil: 25 },
  { id: 'healthy_mid', name: '健康成人 (中体力)', energy: 35, protein: 1.0, salt: 5, veg: 500, fruit: 300, oil: 25 },
  { id: 'weight_loss', name: '减肥/减脂人群', energy: 30, protein: 1.2, salt: 5, veg: 500, fruit: 200, oil: 20 },
  { id: 'muscle_gain', name: '增肌人群', energy: 35, protein: 1.8, salt: 5, veg: 500, fruit: 300, oil: 25 },
  { id: 'weight_gain', name: '增重/偏瘦人群', energy: 45, protein: 1.2, salt: 5, veg: 400, fruit: 300, oil: 30 },
  { id: 'diabetes', name: '糖尿病患者', energy: 25, protein: 1.0, salt: 5, veg: 500, fruit: 200, oil: 25 },
  { id: 'hypertension', name: '高血压患者', energy: 25, protein: 1.0, salt: 5, veg: 500, fruit: 250, oil: 25 },
  { id: 'ckd', name: '慢性肾病 (CKD)', energy: 25, protein: 0.8, salt: 3, veg: 300, fruit: 200, oil: 25 }
]

const diseaseLevels = {
  diabetes: [
    { id: 'mild', name: '轻度', indicator: '仅饮食控制' },
    { id: 'moderate', name: '中度', indicator: '口服降糖药' },
    { id: 'severe', name: '重度', indicator: '注射胰岛素/并发症' }
  ],
  hypertension: [
    { id: 'mild', name: '轻度', indicator: '<160/100 mmHg' },
    { id: 'severe', name: '中重度', indicator: '≥160/100 或 靶器官损害' }
  ],
  ckd: [
    { id: 'early', name: '早期(1-2期)', indicator: 'GFR≥60' },
    { id: 'mid', name: '中期(3-5期)', indicator: 'GFR<60 低蛋白' },
    { id: 'dialysis', name: '透析期', indicator: '需高蛋白' }
  ]
}

const mealTemplates = {
  2: [{ name: '早中餐', ratio: 0.5 }, { name: '晚餐', ratio: 0.5 }],
  3: [{ name: '早餐', ratio: 0.3 }, { name: '午餐', ratio: 0.4 }, { name: '晚餐', ratio: 0.3 }],
  4: [{ name: '早点', ratio: 0.1 }, { name: '午餐', ratio: 0.4 }, { name: '午点', ratio: 0.1 }, { name: '晚餐', ratio: 0.4 }],
  5: [{ name: '早点', ratio: 0.1 }, { name: '早中餐', ratio: 0.3 }, { name: '午点', ratio: 0.1 }, { name: '晚餐', ratio: 0.3 }, { name: '夜宵', ratio: 0.2 }]
}

// ================= 计算属性 =================
const isDiseaseGroup = computed(() => ['diabetes', 'hypertension', 'ckd'].includes(selectedGroup.value))
const currentGroup = computed(() => {
  const base = groups.find(g => g.id === selectedGroup.value)
  let config = { ...base }
  if (isDiseaseGroup.value) {
    if (selectedGroup.value === 'diabetes' && diseaseSeverity.value === 'severe') config.protein = 0.9
    else if (selectedGroup.value === 'hypertension' && diseaseSeverity.value === 'severe') config.salt = 3
    else if (selectedGroup.value === 'ckd') {
      if (diseaseSeverity.value === 'mid') config.protein = 0.6
      if (diseaseSeverity.value === 'dialysis') config.protein = 1.2
    }
  }
  return config
})

const currentMeals = computed(() => mealTemplates[mealMode.value])

const totalEnergy = computed(() => {
  let energy = weight.value * currentGroup.value.energy
  if (selectedGroup.value === 'weight_loss') {
    const deficit = lossSpeed.value * 1100
    energy = Math.max(energy - deficit, weight.value * 20) 
  }
  return Math.round(energy)
})

const totalProtein = computed(() => Math.round(weight.value * currentGroup.value.protein))
const totalFat = computed(() => {
  let fatRatio = (selectedGroup.value === 'diabetes' && diseaseSeverity.value !== 'mild') ? 0.30 : 0.25
  return Math.round(totalEnergy.value * fatRatio / 9)
})
const totalCarb = computed(() => {
  const carbEnergy = totalEnergy.value - (totalProtein.value * 4) - (totalFat.value * 9)
  return Math.round(carbEnergy / 4)
})

const totalFoodList = computed(() => {
  const g = currentGroup.value
  return [
    { name: '主食 (谷薯类)', icon: '🍚', weight: Math.round(totalCarb.value * 1.3) },
    { name: '肉/蛋/奶/豆', icon: '🥩', weight: Math.round(totalProtein.value * 2.5) },
    { name: '蔬菜', icon: '🥬', weight: g.veg },
    { name: '水果', icon: '🍎', weight: g.fruit },
    { name: '烹调油', icon: '🫒', weight: g.oil },
    { name: '总盐 (含酱油等)', icon: '🧂', weight: g.salt }
  ]
})

const mealFoodList = computed(() => {
  return currentMeals.value.map((meal, index) => {
    const type = mealTypes[index] || 'main'
    const factors = type === 'main' 
      ? { staple: 1, meat: 1, veg: 1, fruit: 1, oil: 1, salt: 1 }
      : { staple: 0.3, meat: 0.4, veg: 0, fruit: 0.3, oil: 0, salt: 0 }
      
    return totalFoodList.value.map(food => {
      const key = food.name.includes('主食') ? 'staple' : food.name.includes('肉') ? 'meat' : food.name.includes('蔬菜') ? 'veg' : food.name.includes('水果') ? 'fruit' : food.name.includes('油') ? 'oil' : 'salt'
      return { name: food.name, icon: food.icon, weight: Math.round(food.weight * meal.ratio * factors[key]) }
    }).filter(f => f.weight > 0)
  })
})

const caffeineLimit = computed(() => isDiseaseGroup.value ? 200 : 400)
const caffeineDrinks = computed(() => {
  const limit = caffeineLimit.value
  return [
    { name: '茶 (红/绿茶)', icon: '🍵', maxMl: Math.round(limit / 25 * 100) },
    { name: '浓缩咖啡', icon: '☕', maxMl: Math.round(limit / 210 * 100) },
    { name: '可乐', icon: '🥤', maxMl: Math.round(limit / 10 * 100) },
    { name: '能量饮料', icon: '🔋', maxMl: Math.round(limit / 32 * 100) }
  ]
})

const setMealMode = (mode) => {
  mealMode.value = mode
  mealTypes.splice(0, mealTypes.length, ...Array(mode).fill('main'))
}

watch(selectedGroup, (newVal) => {
  if (!['diabetes', 'hypertension', 'ckd'].includes(newVal)) diseaseSeverity.value = 'mild'
})
</script>

<style scoped>
/* ================= 全局与左右布局 ================= */
.calculator-container {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 20px;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  background-color: #0d1117;
  color: #c9d1d9;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px; /* 基础字体缩小以提升密度 */
}

/* 左侧控制面板 (Sticky 固定) */
.left-panel {
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 12px;
  padding: 20px;
  height: fit-content;
  position: sticky;
  top: 20px;
}

/* 右侧数据展示区 */
.right-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* ================= 左侧面板内部样式 ================= */
.header { margin-bottom: 16px; }
.header h1 { font-size: 1.5rem; color: #fff; margin: 0 0 4px 0; }
.subtitle { color: #8b949e; font-size: 0.8rem; margin: 0; }

.panel-section {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #21262d;
}
.panel-section:first-of-type { margin-top: 16px; padding-top: 0; border-top: none; }
.section-title {
  font-size: 0.75rem;
  color: #8b949e;
  margin: 0 0 12px 0;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-weight: 600;
}

.input-group { margin-bottom: 12px; }
.input-group:last-child { margin-bottom: 0; }
.input-group.sub-option {
  background: #0d1117;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid #21262d;
  margin-top: 12px;
}
label { display: block; margin-bottom: 6px; font-size: 0.8rem; color: #8b949e; font-weight: 500; }
.hint { font-size: 0.75rem; color: #58a6ff; margin-top: 4px; display: block; }

input, select {
  width: 100%;
  background-color: #0d1117;
  border: 1px solid #30363d;
  color: #f0f6fc;
  border-radius: 6px;
  padding: 8px 10px;
  font-size: 0.85rem;
  box-sizing: border-box;
  transition: border-color 0.2s;
}
input:focus, select:focus {
  outline: none;
  border-color: #58a6ff;
}

/* 餐次配置 */
.meal-mode-selector { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 12px; }
.meal-mode-selector button {
  padding: 6px 0;
  background: #21262d;
  border: 1px solid #30363d;
  color: #c9d1d9;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.8rem;
  font-weight: 500;
  transition: all 0.2s;
}
.meal-mode-selector button.active, .meal-mode-selector button:hover {
  background: #1f6feb;
  border-color: #1f6feb;
  color: #fff;
}
.meal-type-list { display: flex; flex-direction: column; gap: 6px; }
.meal-type-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  background: #0d1117;
  border-radius: 6px;
  font-size: 0.85rem;
}
.meal-name { color: #f0f6fc; font-weight: 500; }
.meal-name small { color: #8b949e; font-weight: normal; margin-left: 4px; }
.meal-type-select { width: auto; padding: 4px 8px; font-size: 0.8rem; }

/* ================= 右侧卡片通用样式 ================= */
.card {
  background-color: #161b22;
  border: 1px solid #30363d;
  border-radius: 12px;
  padding: 16px;
}
.card h2 {
  font-size: 1rem;
  color: #fff;
  margin: 0 0 12px 0;
  padding-bottom: 8px;
  border-bottom: 1px solid #21262d;
}

/* 营养素 2x2 紧凑网格 */
.stat-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.stat-item { text-align: center; background: #0d1117; padding: 12px 8px; border-radius: 8px; border: 1px solid #21262d; }
.stat-value { display: block; font-size: 1.4rem; font-weight: bold; color: #3fb950; margin-bottom: 2px; }
.stat-label { font-size: 0.75rem; color: #8b949e; }

/* 食物列表 */
.food-list { display: flex; flex-direction: column; }
.food-item {
  display: flex;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px dashed #21262d;
}
.food-item:last-child { border-bottom: none; }
.food-icon { font-size: 1.2rem; margin-right: 10px; }
.food-name { flex: 1; color: #c9d1d9; font-size: 0.9rem; }
.food-weight { font-weight: bold; color: #d29922; font-size: 0.95rem; min-width: 50px; text-align: right; }

/* 每餐详情 */
.meal-details { display: flex; flex-direction: column; gap: 10px; }
.meal-detail-item { background: #0d1117; border-radius: 8px; padding: 12px; border: 1px solid #21262d; }
.meal-detail-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-weight: bold; color: #fff; font-size: 0.9rem; }
.badge { font-size: 0.7rem; padding: 2px 6px; border-radius: 10px; font-weight: normal; }
.badge.main { background: rgba(63, 185, 80, 0.15); color: #3fb950; }
.badge.snack { background: rgba(210, 153, 34, 0.15); color: #d29922; }
.meal-detail-grid { display: flex; flex-wrap: wrap; gap: 6px; }
.meal-food-tag {
  background: #161b22;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 0.8rem;
  color: #c9d1d9;
}
.meal-food-tag strong { color: #f0f6fc; margin-left: 2px; }

/* 咖啡因 */
.caffeine-card { border-left: 3px solid #bc8cff; }
.caffeine-limit { margin: 0 0 12px 0; color: #c9d1d9; font-size: 0.9rem; }
.caffeine-limit strong { color: #bc8cff; font-size: 1.1rem; }
.hint-text { font-size: 0.75rem; color: #8b949e; margin-left: 6px; }
.caffeine-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.caffeine-item {
  display: flex;
  align-items: center;
  background: #0d1117;
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #21262d;
}
.drink-icon { font-size: 1.2rem; margin-right: 8px; }
.drink-name { flex: 1; color: #c9d1d9; font-size: 0.85rem; }
.drink-max { font-weight: bold; color: #bc8cff; font-size: 0.9rem; }

/* ================= 响应式：手机端单列布局 ================= */
@media (max-width: 900px) {
  .calculator-container {
    grid-template-columns: 1fr;
    padding: 16px;
    gap: 16px;
  }
  .left-panel {
    position: static; /* 取消 sticky */
  }
  .stat-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 480px) {
  .stat-grid {
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .caffeine-grid {
    grid-template-columns: 1fr;
  }
}
</style>