<template>
  <div class="cover-generator" :class="{ 'mobile-mode': isMobile }">
    <!-- 左侧/上方控制面板 -->
    <aside class="panel">
      <h2 class="panel-title">✨ 封面设计器</h2>

      <!-- 画布模式 -->
      <section class="section">
        <h3>画布模式</h3>
        <div class="mode-toggle">
          <button
            class="mode-btn"
            :class="{ active: canvasMode === 'portrait' }"
            @click="canvasMode = 'portrait'"
          >
            📱 竖屏 3:4
          </button>
          <button
            class="mode-btn"
            :class="{ active: canvasMode === 'landscape' }"
            @click="canvasMode = 'landscape'"
          >
            🖥️ 横屏 16:9
          </button>
        </div>
      </section>

      <!-- 背景选择 -->
      <section class="section">
        <h3>背景</h3>
        <div class="bg-grid">
          <button
            v-for="(bg, idx) in presetBgs"
            :key="idx"
            class="bg-item"
            :class="{ active: selectedBgType === 'preset' && currentPreset === idx }"
            :style="{ background: bg.css }"
            :title="bg.name"
            @click="selectPreset(idx)"
          />
          <label class="bg-item upload-item">
            <input
              type="file"
              accept="image/*"
              hidden
              @change="handleUpload"
            />
            <span>📁 上传</span>
          </label>
        </div>
      </section>

      <!-- 边框样式 -->
      <section class="section">
        <h3>边框样式</h3>
        <div class="border-grid">
          <button
            v-for="(border, idx) in borderStyles"
            :key="idx"
            class="border-item"
            :class="{ active: currentBorder === idx }"
            @click="currentBorder = idx"
          >
            <div class="border-preview" :style="border.previewStyle"></div>
            <span class="border-name">{{ border.name }}</span>
          </button>
          <button
            class="border-item"
            :class="{ active: currentBorder === -1 }"
            @click="currentBorder = -1"
          >
            <div class="border-preview no-border"></div>
            <span class="border-name">无边框</span>
          </button>
        </div>
        
        <!-- 边框颜色 -->
        <div v-if="currentBorder >= 0" class="border-colors">
          <label>主色
            <input type="color" v-model="borderColor1" class="color-input" />
          </label>
          <label>副色
            <input type="color" v-model="borderColor2" class="color-input" />
          </label>
        </div>
      </section>

      <!-- 标题输入 -->
      <section class="section">
        <h3>大标题</h3>
        <input v-model="title" class="input" placeholder="输入大标题" />
        
        <!-- 预设颜色 -->
        <div class="preset-colors">
          <span class="color-label">常用色:</span>
          <button
            v-for="color in presetColors"
            :key="color"
            class="color-dot"
            :style="{ background: color }"
            @click="titleColor = color"
          />
        </div>
        
        <div class="row">
          <label>字号
            <input type="number" v-model.number="titleSize" min="12" max="240" class="mini-input" />
          </label>
          <label>颜色
            <input type="color" v-model="titleColor" class="color-input" />
          </label>
        </div>
        <label class="check">
          <input type="checkbox" v-model="titleBold" /> 加粗
        </label>
        
        <!-- 文字效果 -->
        <div class="text-effect">
          <label class="check">
            <input type="checkbox" v-model="titleStroke" /> 描边
          </label>
          <label v-if="titleStroke" class="check">
            <input type="color" v-model="titleStrokeColor" class="color-input-small" />
          </label>
          <label class="check">
            <input type="checkbox" v-model="titleShadow" /> 阴影
          </label>
          <label class="check">
            <input type="checkbox" v-model="titleBg" /> 背景框
          </label>
        </div>
      </section>

      <section class="section">
        <h3>小标题</h3>
        <input v-model="subtitle" class="input" placeholder="输入小标题" />
        
        <div class="preset-colors">
          <span class="color-label">常用色:</span>
          <button
            v-for="color in presetColors"
            :key="color"
            class="color-dot"
            :style="{ background: color }"
            @click="subtitleColor = color"
          />
        </div>
        
        <div class="row">
          <label>字号
            <input type="number" v-model.number="subtitleSize" min="10" max="160" class="mini-input" />
          </label>
          <label>颜色
            <input type="color" v-model="subtitleColor" class="color-input" />
          </label>
        </div>
        
        <div class="text-effect">
          <label class="check">
            <input type="checkbox" v-model="subtitleStroke" /> 描边
          </label>
          <label v-if="subtitleStroke" class="check">
            <input type="color" v-model="subtitleStrokeColor" class="color-input-small" />
          </label>
          <label class="check">
            <input type="checkbox" v-model="subtitleShadow" /> 阴影
          </label>
          <label class="check">
            <input type="checkbox" v-model="subtitleBg" /> 背景框
          </label>
        </div>
      </section>

      <!-- 文字位置 -->
      <section class="section">
        <h3>文字位置</h3>
        <div class="row">
          <label>水平
            <select v-model="textAlign" class="mini-input">
              <option value="left">左</option>
              <option value="center">中</option>
              <option value="right">右</option>
            </select>
          </label>
          <label>垂直
            <select v-model="textVAlign" class="mini-input">
              <option value="top">上</option>
              <option value="middle">中</option>
              <option value="bottom">下</option>
            </select>
          </label>
        </div>
      </section>

      <!-- 导出 -->
      <section class="section">
        <button class="export-btn" @click="exportImage">📥 导出封面 (PNG)</button>
      </section>
    </aside>

    <!-- 右侧/下方预览区 -->
    <main class="preview-wrap">
      <div class="preview-scaler" ref="scalerRef" :style="{ width: scalerWidth + 'px', height: scalerHeight + 'px' }">
        <div
          ref="coverRef"
          class="cover"
          :class="[`mode-${canvasMode}`]"
          :style="[coverStyle, { transform: `scale(${scaleRatio})` }]"
        >
          <!-- 边框层 -->
          <div v-if="currentBorder >= 0" class="border-layer">
            <!-- 样式0: 简约双线 -->
            <template v-if="currentBorder === 0">
              <svg class="border-svg" :viewBox="canvasMode === 'portrait' ? '0 0 1080 1440' : '0 0 1920 1080'" preserveAspectRatio="none">
                <rect :x="40" :y="40" :width="canvasMode === 'portrait' ? 1000 : 1840" :height="canvasMode === 'portrait' ? 1360 : 1000" fill="none" :stroke="borderColor1" stroke-width="4" rx="15"/>
                <rect :x="55" :y="55" :width="canvasMode === 'portrait' ? 970 : 1810" :height="canvasMode === 'portrait' ? 1330 : 970" fill="none" :stroke="borderColor2" stroke-width="2" rx="10"/>
              </svg>
            </template>
            
            <!-- 样式1: 古典卷草 -->
            <template v-if="currentBorder === 1">
              <svg class="border-svg" :viewBox="canvasMode === 'portrait' ? '0 0 1080 1440' : '0 0 1920 1080'" preserveAspectRatio="none">
                <rect :x="45" :y="45" :width="canvasMode === 'portrait' ? 990 : 1830" :height="canvasMode === 'portrait' ? 1350 : 990" fill="none" :stroke="borderColor1" stroke-width="3" rx="20"/>
                <rect :x="60" :y="60" :width="canvasMode === 'portrait' ? 960 : 1800" :height="canvasMode === 'portrait' ? 1320 : 960" fill="none" :stroke="borderColor2" stroke-width="1.5" rx="15" opacity="0.6"/>
                
                <g :transform="`translate(${45},${45})`">
                  <path d="M 0,70 Q 0,0 70,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 15,55 Q 15,15 55,15" fill="none" :stroke="borderColor2" stroke-width="2"/>
                  <circle cx="25" cy="25" r="6" :fill="borderColor1"/>
                  <path d="M 35,8 Q 55,8 65,25 Q 75,42 55,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 8,35 Q 8,55 25,65 Q 42,75 55,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 20,30 Q 30,20 40,30" fill="none" :stroke="borderColor1" stroke-width="1.5"/>
                </g>
                
                <g :transform="`translate(${canvasMode === 'portrait' ? 1035 : 1875},${45}) scale(-1,1)`">
                  <path d="M 0,70 Q 0,0 70,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 15,55 Q 15,15 55,15" fill="none" :stroke="borderColor2" stroke-width="2"/>
                  <circle cx="25" cy="25" r="6" :fill="borderColor1"/>
                  <path d="M 35,8 Q 55,8 65,25 Q 75,42 55,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 8,35 Q 8,55 25,65 Q 42,75 55,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 20,30 Q 30,20 40,30" fill="none" :stroke="borderColor1" stroke-width="1.5"/>
                </g>
                
                <g :transform="`translate(${45},${canvasMode === 'portrait' ? 1395 : 1035}) scale(1,-1)`">
                  <path d="M 0,70 Q 0,0 70,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 15,55 Q 15,15 55,15" fill="none" :stroke="borderColor2" stroke-width="2"/>
                  <circle cx="25" cy="25" r="6" :fill="borderColor1"/>
                  <path d="M 35,8 Q 55,8 65,25 Q 75,42 55,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 8,35 Q 8,55 25,65 Q 42,75 55,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 20,30 Q 30,20 40,30" fill="none" :stroke="borderColor1" stroke-width="1.5"/>
                </g>
                
                <g :transform="`translate(${canvasMode === 'portrait' ? 1035 : 1875},${canvasMode === 'portrait' ? 1395 : 1035}) scale(-1,-1)`">
                  <path d="M 0,70 Q 0,0 70,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 15,55 Q 15,15 55,15" fill="none" :stroke="borderColor2" stroke-width="2"/>
                  <circle cx="25" cy="25" r="6" :fill="borderColor1"/>
                  <path d="M 35,8 Q 55,8 65,25 Q 75,42 55,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 8,35 Q 8,55 25,65 Q 42,75 55,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 20,30 Q 30,20 40,30" fill="none" :stroke="borderColor1" stroke-width="1.5"/>
                </g>
                
                <g :transform="`translate(${canvasMode === 'portrait' ? 540 : 960},${55})`">
                  <path d="M 0,-12 L 3,-2 L 12,0 L 3,2 L 0,12 L -3,2 L -12,0 L -3,-2 Z" :fill="borderColor1"/>
                </g>
                
                <g :transform="`translate(${canvasMode === 'portrait' ? 540 : 960},${canvasMode === 'portrait' ? 1385 : 1025})`">
                  <path d="M 0,-12 L 3,-2 L 12,0 L 3,2 L 0,12 L -3,2 L -12,0 L -3,-2 Z" :fill="borderColor1"/>
                </g>
              </svg>
            </template>
            
            <!-- 样式2: 复古花纹 -->
            <template v-if="currentBorder === 2">
              <svg class="border-svg" :viewBox="canvasMode === 'portrait' ? '0 0 1080 1440' : '0 0 1920 1080'" preserveAspectRatio="none">
                <rect :x="50" :y="50" :width="canvasMode === 'portrait' ? 980 : 1820" :height="canvasMode === 'portrait' ? 1340 : 980" fill="none" :stroke="borderColor1" stroke-width="3" rx="18"/>
                <rect :x="68" :y="68" :width="canvasMode === 'portrait' ? 944 : 1784" :height="canvasMode === 'portrait' ? 1304 : 944" fill="none" :stroke="borderColor2" stroke-width="1.5" rx="12" opacity="0.5"/>
                
                <g :transform="`translate(${50},${50})`">
                  <path d="M 0,60 Q 0,0 60,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 12,48 Q 12,12 48,12" fill="none" :stroke="borderColor2" stroke-width="2"/>
                  <path d="M 22,38 C 22,28 32,28 32,38 C 32,48 22,48 22,38" fill="none" :stroke="borderColor1" stroke-width="1.5"/>
                  <path d="M 35,8 Q 55,8 65,25" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 8,35 Q 8,55 25,65" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="18" cy="18" r="4" :fill="borderColor1"/>
                </g>
                
                <g :transform="`translate(${canvasMode === 'portrait' ? 1030 : 1870},${50}) scale(-1,1)`">
                  <path d="M 0,60 Q 0,0 60,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 12,48 Q 12,12 48,12" fill="none" :stroke="borderColor2" stroke-width="2"/>
                  <path d="M 22,38 C 22,28 32,28 32,38 C 32,48 22,48 22,38" fill="none" :stroke="borderColor1" stroke-width="1.5"/>
                  <path d="M 35,8 Q 55,8 65,25" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 8,35 Q 8,55 25,65" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="18" cy="18" r="4" :fill="borderColor1"/>
                </g>
                
                <g :transform="`translate(${50},${canvasMode === 'portrait' ? 1390 : 1030}) scale(1,-1)`">
                  <path d="M 0,60 Q 0,0 60,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 12,48 Q 12,12 48,12" fill="none" :stroke="borderColor2" stroke-width="2"/>
                  <path d="M 22,38 C 22,28 32,28 32,38 C 32,48 22,48 22,38" fill="none" :stroke="borderColor1" stroke-width="1.5"/>
                  <path d="M 35,8 Q 55,8 65,25" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 8,35 Q 8,55 25,65" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="18" cy="18" r="4" :fill="borderColor1"/>
                </g>
                
                <g :transform="`translate(${canvasMode === 'portrait' ? 1030 : 1870},${canvasMode === 'portrait' ? 1390 : 1030}) scale(-1,-1)`">
                  <path d="M 0,60 Q 0,0 60,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 12,48 Q 12,12 48,12" fill="none" :stroke="borderColor2" stroke-width="2"/>
                  <path d="M 22,38 C 22,28 32,28 32,38 C 32,48 22,48 22,38" fill="none" :stroke="borderColor1" stroke-width="1.5"/>
                  <path d="M 35,8 Q 55,8 65,25" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 8,35 Q 8,55 25,65" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="18" cy="18" r="4" :fill="borderColor1"/>
                </g>
              </svg>
            </template>
            
            <!-- 样式3: 几何钻石 -->
            <template v-if="currentBorder === 3">
              <svg class="border-svg" :viewBox="canvasMode === 'portrait' ? '0 0 1080 1440' : '0 0 1920 1080'" preserveAspectRatio="none">
                <rect :x="42" :y="42" :width="canvasMode === 'portrait' ? 996 : 1836" :height="canvasMode === 'portrait' ? 1356 : 996" fill="none" :stroke="borderColor1" stroke-width="5" rx="12"/>
                <rect :x="58" :y="58" :width="canvasMode === 'portrait' ? 964 : 1804" :height="canvasMode === 'portrait' ? 1324 : 964" fill="none" :stroke="borderColor2" stroke-width="2" rx="8"/>
                
                <g :transform="`translate(${70},${70})`">
                  <polygon points="0,-15 15,0 0,15 -15,0" :fill="borderColor1"/>
                  <circle cx="-25" cy="-25" r="4" :fill="borderColor2"/>
                </g>
                
                <g :transform="`translate(${canvasMode === 'portrait' ? 1010 : 1850},${70})`">
                  <polygon points="0,-15 15,0 0,15 -15,0" :fill="borderColor1"/>
                  <circle cx="25" cy="-25" r="4" :fill="borderColor2"/>
                </g>
                
                <g :transform="`translate(${70},${canvasMode === 'portrait' ? 1370 : 1010})`">
                  <polygon points="0,-15 15,0 0,15 -15,0" :fill="borderColor1"/>
                  <circle cx="-25" cy="25" r="4" :fill="borderColor2"/>
                </g>
                
                <g :transform="`translate(${canvasMode === 'portrait' ? 1010 : 1850},${canvasMode === 'portrait' ? 1370 : 1010})`">
                  <polygon points="0,-15 15,0 0,15 -15,0" :fill="borderColor1"/>
                  <circle cx="25" cy="25" r="4" :fill="borderColor2"/>
                </g>
              </svg>
            </template>
            
            <!-- 样式4: 自然星辰 -->
            <template v-if="currentBorder === 4">
              <svg class="border-svg" :viewBox="canvasMode === 'portrait' ? '0 0 1080 1440' : '0 0 1920 1080'" preserveAspectRatio="none">
                <rect :x="48" :y="48" :width="canvasMode === 'portrait' ? 984 : 1824" :height="canvasMode === 'portrait' ? 1344 : 984" fill="none" :stroke="borderColor1" stroke-width="3" rx="16"/>
                <rect :x="62" :y="62" :width="canvasMode === 'portrait' ? 956 : 1796" :height="canvasMode === 'portrait' ? 1316 : 956" fill="none" :stroke="borderColor2" stroke-width="1.5" rx="10" opacity="0.5"/>
                
                <g :transform="`translate(${48},${48})`">
                  <path d="M 0,55 Q 0,0 55,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 10,45 Q 10,10 45,10" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="18" cy="18" r="8" fill="none" :stroke="borderColor1" stroke-width="2"/>
                  <circle cx="18" cy="18" r="3" :fill="borderColor1"/>
                  <path d="M 28,5 Q 45,5 55,18" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 5,28 Q 5,45 18,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="35" cy="8" r="2" :fill="borderColor2"/>
                  <circle cx="8" cy="35" r="2" :fill="borderColor2"/>
                </g>
                
                <g :transform="`translate(${canvasMode === 'portrait' ? 1032 : 1872},${48}) scale(-1,1)`">
                  <path d="M 0,55 Q 0,0 55,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 10,45 Q 10,10 45,10" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="18" cy="18" r="8" fill="none" :stroke="borderColor1" stroke-width="2"/>
                  <circle cx="18" cy="18" r="3" :fill="borderColor1"/>
                  <path d="M 28,5 Q 45,5 55,18" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 5,28 Q 5,45 18,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="35" cy="8" r="2" :fill="borderColor2"/>
                  <circle cx="8" cy="35" r="2" :fill="borderColor2"/>
                </g>
                
                <g :transform="`translate(${48},${canvasMode === 'portrait' ? 1392 : 1032}) scale(1,-1)`">
                  <path d="M 0,55 Q 0,0 55,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 10,45 Q 10,10 45,10" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="18" cy="18" r="8" fill="none" :stroke="borderColor1" stroke-width="2"/>
                  <circle cx="18" cy="18" r="3" :fill="borderColor1"/>
                  <path d="M 28,5 Q 45,5 55,18" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 5,28 Q 5,45 18,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="35" cy="8" r="2" :fill="borderColor2"/>
                  <circle cx="8" cy="35" r="2" :fill="borderColor2"/>
                </g>
                
                <g :transform="`translate(${canvasMode === 'portrait' ? 1032 : 1872},${canvasMode === 'portrait' ? 1392 : 1032}) scale(-1,-1)`">
                  <path d="M 0,55 Q 0,0 55,0" fill="none" :stroke="borderColor1" stroke-width="3"/>
                  <path d="M 10,45 Q 10,10 45,10" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="18" cy="18" r="8" fill="none" :stroke="borderColor1" stroke-width="2"/>
                  <circle cx="18" cy="18" r="3" :fill="borderColor1"/>
                  <path d="M 28,5 Q 45,5 55,18" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <path d="M 5,28 Q 5,45 18,55" fill="none" :stroke="borderColor2" stroke-width="1.5"/>
                  <circle cx="35" cy="8" r="2" :fill="borderColor2"/>
                  <circle cx="8" cy="35" r="2" :fill="borderColor2"/>
                </g>
              </svg>
            </template>
          </div>

          <div class="text-layer" :class="[`align-${textAlign}`, `valign-${textVAlign}`]">
            <div
              v-if="title"
              class="title"
              :class="{
                'has-stroke': titleStroke,
                'has-shadow': titleShadow,
                'has-bg': titleBg,
              }"
              :style="titleStyle"
            >{{ title }}</div>
            <div
              v-if="subtitle"
              class="subtitle"
              :class="{
                'has-stroke': subtitleStroke,
                'has-shadow': subtitleShadow,
                'has-bg': subtitleBg,
              }"
              :style="subtitleStyle"
            >{{ subtitle }}</div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

// 预设背景
const presetBgs = [
  { name: '深金奢华', css: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)' },
  { name: '暗夜玫瑰', css: 'radial-gradient(circle at 30% 20%, #4a1942 0%, #1a0a1f 60%, #000 100%)' },
  { name: '墨绿典雅', css: 'linear-gradient(160deg, #0d2818 0%, #1a4d2e 50%, #0a1f14 100%)' },
  { name: '奶白简约', css: 'linear-gradient(180deg, #f5f1ea 0%, #e8e0d0 100%)' },
  { name: '浅灰极简', css: 'linear-gradient(135deg, #ece9e6 0%, #ffffff 100%)' },
  { name: '樱花粉', css: 'linear-gradient(135deg, #ffdde1 0%, #ee9ca7 100%)' },
  { name: '星空紫', css: 'radial-gradient(ellipse at top, #3a1c71, #1a0a3e 50%, #000)' },
  { name: '落日橙', css: 'linear-gradient(180deg, #ff9a56 0%, #ff6a88 50%, #c94b7a 100%)' },
]

// 预设文字颜色
const presetColors = ['#ffffff', '#000000', '#f0d9a0', '#ff4757', '#4a90e2', '#2ed573', '#ffa502', '#ff6b81']

// 边框样式定义
const borderStyles = [
  {
    name: '简约双线',
    previewStyle: { background: '#1a1a2e', border: '3px solid #f0d9a0', boxShadow: 'inset 0 0 0 5px #1a1a2e, inset 0 0 0 7px #d4a574' },
  },
  {
    name: '古典卷草',
    previewStyle: { background: '#1a1a2e', border: '3px solid #f0d9a0' },
  },
  {
    name: '复古花纹',
    previewStyle: { background: '#1a1a2e', border: '3px solid #d4a574' },
  },
  {
    name: '几何钻石',
    previewStyle: { background: '#000', border: '4px solid #4a90e2' },
  },
  {
    name: '自然星辰',
    previewStyle: { background: '#000', border: '3px solid #f0d9a0' },
  },
]

const selectedBgType = ref('preset')
const currentPreset = ref(0)
const uploadedBg = ref('')
const canvasMode = ref('portrait')

const title = ref('大标题示例')
const subtitle = ref('副标题 / 描述文字')
const titleSize = ref(140)
const subtitleSize = ref(64)
const titleColor = ref('#ffffff')
const subtitleColor = ref('#f0d9a0')
const titleBold = ref(true)
const textAlign = ref('center')
const textVAlign = ref('middle')

// 文字效果
const titleStroke = ref(false)
const titleStrokeColor = ref('#000000')
const titleShadow = ref(true)
const titleBg = ref(false)
const subtitleStroke = ref(false)
const subtitleStrokeColor = ref('#000000')
const subtitleShadow = ref(false)
const subtitleBg = ref(false)

const currentBorder = ref(1)
const borderColor1 = ref('#f0d9a0')
const borderColor2 = ref('#d4a574')

const coverRef = ref(null)
const scalerRef = ref(null)
const scaleRatio = ref(0.5)
const scalerWidth = ref(540)
const scalerHeight = ref(720)

const canvasSizes = {
  portrait: { width: 1080, height: 1440 },
  landscape: { width: 1920, height: 1080 }
}

// 检测是否为移动端
const isMobile = ref(false)
function checkMobile() {
  isMobile.value = window.innerWidth <= 768
}

function selectPreset(idx) {
  selectedBgType.value = 'preset'
  currentPreset.value = idx
}

function handleUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (ev) => {
    uploadedBg.value = ev.target.result
    selectedBgType.value = 'upload'
  }
  reader.readAsDataURL(file)
}

const coverStyle = computed(() => {
  if (selectedBgType.value === 'upload' && uploadedBg.value) {
    return {
      backgroundImage: `url(${uploadedBg.value})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }
  }
  return { background: presetBgs[currentPreset.value].css }
})

const titleStyle = computed(() => {
  const style = {
    fontSize: titleSize.value + 'px',
    color: titleColor.value,
    fontWeight: titleBold.value ? '800' : '600',
  }
  
  if (titleBg.value) {
    style.backgroundColor = titleColor.value + '40'
  }
  
  return style
})

const subtitleStyle = computed(() => {
  const style = {
    fontSize: subtitleSize.value + 'px',
    color: subtitleColor.value,
  }
  
  if (subtitleBg.value) {
    style.backgroundColor = subtitleColor.value + '40'
  }
  
  return style
})

function updateScale() {
  checkMobile()
  const currentSize = canvasSizes[canvasMode.value]
  
  let maxWidth, maxHeight
  
  if (isMobile.value) {
    // 手机端：预览区占屏幕宽度的 90%，高度占 45vh
    maxWidth = window.innerWidth * 0.9
    maxHeight = window.innerHeight * 0.45
  } else {
    // 电脑端：预览区最大 700px，高度为屏幕高度减 80px
    maxWidth = Math.min(700, window.innerWidth - 440)
    maxHeight = window.innerHeight - 80
  }
  
  const ratioW = maxWidth / currentSize.width
  const ratioH = maxHeight / currentSize.height
  const ratio = Math.min(ratioW, ratioH, 0.6)
  scaleRatio.value = ratio
  scalerWidth.value = currentSize.width * ratio
  scalerHeight.value = currentSize.height * ratio
}

onMounted(() => {
  updateScale()
  window.addEventListener('resize', updateScale)
})

onUnmounted(() => {
  window.removeEventListener('resize', updateScale)
})

watch(canvasMode, () => {
  updateScale()
})

async function exportImage() {
  const { default: html2canvas } = await import('html2canvas')
  const el = coverRef.value
  if (!el) return
  const currentSize = canvasSizes[canvasMode.value]
  const originalTransform = el.style.transform
  el.style.transform = 'none'
  const canvas = await html2canvas(el, {
    backgroundColor: null,
    scale: 2,
    useCORS: true,
    width: currentSize.width,
    height: currentSize.height,
  })
  el.style.transform = originalTransform
  const link = document.createElement('a')
  link.download = `cover-${canvasMode.value}-${Date.now()}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}
</script>

<style scoped>
.cover-generator {
  display: flex;
  min-height: 100vh;
  background: #141418;
  color: #e8e6e3;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* 手机端布局：上下排列 */
.cover-generator.mobile-mode {
  flex-direction: column;
}

.panel {
  width: 360px;
  padding: 24px;
  background: #1c1c22;
  border-right: 1px solid #2a2a33;
  overflow-y: auto;
  max-height: 100vh;
}

/* 手机端面板样式 */
.mobile-mode .panel {
  width: 100%;
  max-height: none;
  border-right: none;
  border-bottom: 1px solid #2a2a33;
  padding: 16px;
  order: 2; /* 面板在下方 */
}

.panel-title {
  font-size: 20px;
  margin: 0 0 20px;
  color: #f0d9a0;
  font-weight: 700;
}

.mobile-mode .panel-title {
  font-size: 18px;
  margin-bottom: 16px;
}

.section {
  margin-bottom: 22px;
  padding-bottom: 18px;
  border-bottom: 1px solid #2a2a33;
}

.mobile-mode .section {
  margin-bottom: 16px;
  padding-bottom: 14px;
}

.section h3 {
  font-size: 13px;
  margin: 0 0 10px;
  color: #a8a5a0;
  font-weight: 500;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.mobile-mode .section h3 {
  font-size: 12px;
  margin-bottom: 8px;
}

.mode-toggle {
  display: flex;
  gap: 8px;
}

.mode-btn {
  flex: 1;
  padding: 10px;
  background: #25252d;
  border: 1px solid #35353f;
  border-radius: 6px;
  color: #e8e6e3;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  min-height: 44px; /* 触摸友好 */
}

.mobile-mode .mode-btn {
  padding: 12px;
  font-size: 14px;
}

.mode-btn.active {
  background: linear-gradient(135deg, #f0d9a0, #d4a574);
  color: #1a1a2e;
  border-color: #f0d9a0;
  font-weight: 600;
}

.bg-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.mobile-mode .bg-grid {
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.bg-item {
  aspect-ratio: 3/4;
  border: 2px solid transparent;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 11px;
  min-height: 44px;
}

.bg-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(240, 217, 160, 0.2);
}

.bg-item.active {
  border-color: #f0d9a0;
  box-shadow: 0 0 0 2px rgba(240, 217, 160, 0.3);
}

.upload-item {
  background: #2a2a33;
  color: #a8a5a0;
}

.border-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin-bottom: 12px;
}

.mobile-mode .border-grid {
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.border-item {
  padding: 8px;
  background: #25252d;
  border: 2px solid transparent;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-height: 44px;
}

.border-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(240, 217, 160, 0.2);
}

.border-item.active {
  border-color: #f0d9a0;
  box-shadow: 0 0 0 2px rgba(240, 217, 160, 0.3);
}

.border-preview {
  width: 100%;
  aspect-ratio: 3/4;
  border-radius: 4px;
  position: relative;
}

.border-preview.no-border {
  background: #1a1a2e;
  border: 2px dashed #35353f;
}

.border-name {
  font-size: 11px;
  color: #a8a5a0;
}

.mobile-mode .border-name {
  font-size: 10px;
}

.border-colors {
  display: flex;
  gap: 12px;
  align-items: center;
}

.border-colors label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #a8a5a0;
}

.preset-colors {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.color-label {
  font-size: 12px;
  color: #a8a5a0;
  margin-right: 4px;
}

.color-dot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid #35353f;
  cursor: pointer;
  transition: all 0.2s;
  padding: 0;
  min-width: 28px;
}

.mobile-mode .color-dot {
  width: 32px;
  height: 32px;
  min-width: 32px;
}

.color-dot:hover {
  transform: scale(1.1);
  border-color: #f0d9a0;
}

.text-effect {
  display: flex;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
  align-items: center;
}

.input {
  width: 100%;
  padding: 10px 12px;
  background: #25252d;
  border: 1px solid #35353f;
  border-radius: 6px;
  color: #e8e6e3;
  font-size: 14px;
  margin-bottom: 8px;
  box-sizing: border-box;
  min-height: 44px;
}

.mobile-mode .input {
  padding: 12px;
  font-size: 15px;
}

.input:focus {
  outline: none;
  border-color: #f0d9a0;
}

.row {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 6px;
}

.row label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #a8a5a0;
}

.mini-input {
  padding: 6px 8px;
  background: #25252d;
  border: 1px solid #35353f;
  border-radius: 4px;
  color: #e8e6e3;
  font-size: 13px;
  width: 60px;
  min-height: 36px;
}

.mobile-mode .mini-input {
  width: 70px;
  padding: 8px;
  font-size: 14px;
}

.color-input {
  width: 36px;
  height: 30px;
  border: 1px solid #35353f;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
  padding: 0;
  min-width: 36px;
}

.mobile-mode .color-input {
  width: 40px;
  height: 34px;
}

.color-input-small {
  width: 32px;
  height: 26px;
  border: 1px solid #35353f;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
  padding: 0;
  min-width: 32px;
}

.mobile-mode .color-input-small {
  width: 36px;
  height: 30px;
}

.check {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #a8a5a0;
  cursor: pointer;
  margin-top: 4px;
  min-height: 36px;
}

.mobile-mode .check {
  font-size: 14px;
  padding: 4px 0;
}

.export-btn {
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #f0d9a0, #d4a574);
  color: #1a1a2e;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
  min-height: 48px;
}

.mobile-mode .export-btn {
  padding: 14px;
  font-size: 16px;
}

.export-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(240, 217, 160, 0.3);
}

.preview-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  background:
    radial-gradient(circle at 20% 30%, rgba(240, 217, 160, 0.05) 0%, transparent 50%),
    radial-gradient(circle at 80% 70%, rgba(200, 100, 150, 0.05) 0%, transparent 50%),
    #141418;
}

/* 手机端预览区样式 */
.mobile-mode .preview-wrap {
  padding: 16px;
  min-height: 45vh;
  order: 1; /* 预览在上方 */
  background:
    radial-gradient(circle at 50% 50%, rgba(240, 217, 160, 0.08) 0%, transparent 70%),
    #141418;
}

.preview-scaler {
  position: relative;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  border-radius: 4px;
  overflow: hidden;
}

.cover {
  width: 1080px;
  height: 1440px;
  position: relative;
  transform-origin: top left;
}

.cover.mode-landscape {
  width: 1920px;
  height: 1080px;
}

.border-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 10;
}

.border-svg {
  width: 100%;
  height: 100%;
}

.text-layer {
  position: absolute;
  inset: 0;
  padding: 120px;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  z-index: 5;
}

.cover.mode-landscape .text-layer {
  padding: 80px 120px;
}

.align-left { align-items: flex-start; text-align: left; }
.align-center { align-items: center; text-align: center; }
.align-right { align-items: flex-end; text-align: right; }

.valign-top { justify-content: flex-start; }
.valign-middle { justify-content: center; }
.valign-bottom { justify-content: flex-end; }

.title {
  line-height: 1.2;
  margin-bottom: 40px;
  word-break: break-word;
  padding: 10px 20px;
  border-radius: 8px;
  transition: all 0.2s;
}

.subtitle {
  line-height: 1.5;
  word-break: break-word;
  padding: 8px 16px;
  border-radius: 6px;
  transition: all 0.2s;
}

.title.has-stroke {
  -webkit-text-stroke: 3px v-bind(titleStrokeColor);
  paint-order: stroke fill;
}

.subtitle.has-stroke {
  -webkit-text-stroke: 2px v-bind(subtitleStrokeColor);
  paint-order: stroke fill;
}

.title.has-shadow {
  text-shadow: 0 4px 30px rgba(0, 0, 0, 0.6), 0 0 60px rgba(0, 0, 0, 0.3);
}

.subtitle.has-shadow {
  text-shadow: 0 2px 15px rgba(0, 0, 0, 0.5);
}

.title.has-bg, .subtitle.has-bg {
  backdrop-filter: blur(10px);
}

/* 手机端额外优化 */
@media (max-width: 768px) {
  .cover-generator {
    min-height: 100vh;
    min-height: 100dvh; /* 使用动态视口高度，避免移动端浏览器地址栏问题 */
  }
}
</style>