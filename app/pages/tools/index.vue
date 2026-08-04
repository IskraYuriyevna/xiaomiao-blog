<template>
  <!-- 手机端减小页面边距，给内容留出更多空间 -->
  <div class="min-h-screen bg-slate-950 py-6 px-3 sm:py-8 sm:px-4">
    <div class="max-w-7xl mx-auto">
      <!-- 手机端标题和副标题稍微紧凑一点 -->
      <h1 class="text-2xl sm:text-3xl font-bold text-white mb-2 sm:mb-3">🧰 在线小工具</h1>
      <p class="text-slate-400 mb-6 sm:mb-8 text-sm sm:text-base">
        这里是一些实用的小工具，帮助你更高效地工作和学习。
      </p>

      <!-- 核心修改：手机端改为 2 列，并减小手机端网格间距 -->
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4">
        <!-- 已移除标签内的注释，确保编译通过 -->
        <NuxtLink
          v-for="tool in tools"
          :key="tool.path"
          :to="tool.path"
          class="tool-card group relative p-3 sm:p-4 rounded-xl overflow-hidden transition-all duration-300 hover:-translate-y-1"
        >
          <!-- 渐变边框 -->
          <span class="card-border"></span>
          <!-- 背景光晕 -->
          <span class="card-glow"></span>

          <!-- 内容 -->
          <div class="relative z-10">
            <!-- 手机端图标缩小，间距减小 -->
            <div class="text-2xl sm:text-4xl mb-2 sm:mb-4 drop-shadow-[0_0_8px_rgba(139,92,246,0.5)]">
              {{ tool.icon }}
            </div>
            <!-- 手机端标题缩小 -->
            <h2 class="text-sm sm:text-xl font-semibold text-white mb-1 sm:mb-2 group-hover:text-cyan-300 transition-colors leading-tight">
              {{ tool.name }}
            </h2>
            <!-- 手机端描述极小，并限制最多显示 2 行，防止高度不一 -->
            <p class="text-slate-400 text-xs sm:text-sm leading-relaxed group-hover:text-slate-300 transition-colors line-clamp-2">
              {{ tool.description }}
            </p>

            <!-- 手机端箭头区域间距减小 -->
            <div class="mt-2 sm:mt-4 flex justify-end">
              <span class="text-cyan-400 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-[-8px] group-hover:translate-x-0 text-xs sm:text-base">
                →
              </span>
            </div>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const tools = [
  {
    name: '词根语法标注',
    description: '输入文章片段，使用LLM自动标注词根和语法成分',
    icon: '📐',
    path: '/tools/morphology'
  },
  {
    name: '时间表计算',
    description: '将一个时间表作为基准，根据不同的起床时间修改为新的版本',
    icon: '📋',
    path: '/tools/schedule'
  },
  {
    name: 'LaTeX 实时预览',
    description: '输入 LaTeX 代码，实时预览数学公式渲染效果',
    icon: '🔢',
    path: '/tools/latex-viewer'
  }, 
  {
    name: '健身计算器',
    description: '换算常用的健身数据',
    icon: '💪',
    path: '/tools/fitness'
  }, 
  {
    name: '营养计算器',
    description: '对每日营养进行计算，并换算成食物重量',
    icon: '🥗',
    path: '/tools/nutrition'
  },
  {
    name: '命令解析器测试',
    description: '使用自然语言下令，使用LLM将命令解析成标准的游戏指令',
    icon: '⌨️',
    path: '/tools/command-parser'
  },
  {
    name: 'adhd阅读器测试',
    description: '使用LLM对词根或重要词汇加粗',
    icon: '🧠',
    path: '/tools/adhd-reader'
  },
  {
    name: '时间规划器测试',
    description: '利用LLM对每日工作进行规划的测试',
    icon: '🕐',
    path: '/tools/planner'
  },
  {
    name: '封面生成器',
    description: '生成简约的卡牌式封面，支持横屏和竖屏',
    icon: '🎨',
    path: '/tools/cover-maker'
  },
  {
    name: '深色图片转换器',
    description: '将浅色的示意图转化为深色，适应深色背景笔记',
    icon: '🪖',
    path: '/tools/dark-image'
  }
]
</script>

<style scoped>
/* 卡片基础样式：深靛蓝背景 */
.tool-card {
  background: linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%);
  border: 1px solid rgba(139, 92, 246, 0.2);
}

/* 渐变边框：用伪元素 + 背景渐变实现 */
.card-border {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(
    135deg,
    rgba(34, 211, 238, 0.6) 0%,    /* 青色 */
    rgba(139, 92, 246, 0.6) 50%,   /* 紫色 */
    rgba(236, 72, 153, 0.4) 100%   /* 粉色 */
  );
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
          mask-composite: exclude;
  opacity: 0.7;
  transition: opacity 0.3s;
  pointer-events: none;
}

/* hover 时边框更亮 */
.tool-card:hover .card-border {
  opacity: 1;
}

/* 背景光晕：hover 时从中心扩散 */
.card-glow {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(
    circle at 50% 0%,
    rgba(139, 92, 246, 0.15) 0%,
    transparent 60%
  );
  opacity: 0;
  transition: opacity 0.3s;
  pointer-events: none;
}

.tool-card:hover .card-glow {
  opacity: 1;
}

/* hover 时卡片整体发光 */
.tool-card:hover {
  box-shadow:
    0 0 20px rgba(139, 92, 246, 0.3),
    0 0 40px rgba(34, 211, 238, 0.15);
}
</style>