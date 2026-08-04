<template>
  <div class="max-w-6xl mx-auto">
    <!-- 页面标题 -->
    <div class="text-center mb-12">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm font-mono mb-4">
        <span class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
        Network Connections
      </div>
      <h1 class="text-4xl md:text-5xl font-bold text-white mb-4">
        友情链接
      </h1>
      <p class="text-xl text-slate-400">
        这些是我关注的朋友们，每一个都充满了独特的思考和创意。
      </p>
    </div>

    <!-- 友链网格 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
      <a 
        v-for="friend in friends" 
        :key="friend.url"
        :href="friend.url"
        target="_blank"
        rel="noopener noreferrer"
        class="group relative bg-slate-900/50 border border-white/10 rounded-xl overflow-hidden hover:border-cyan-500/30 transition-all duration-300"
      >
        <!-- 顶部渐变条 -->
        <div class="h-1" :style="{ background: friend.gradient }"></div>
        
        <div class="p-6">
          <div class="flex items-start gap-4 mb-4">
            <div class="relative flex-shrink-0">
              <div class="w-16 h-16 rounded-full bg-gradient-to-br p-0.5" :style="{ backgroundImage: friend.gradient }">
                <div class="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-2xl">
                  {{ friend.icon }}
                </div>
              </div>
            </div>
            <div class="flex-1 min-w-0">
              <h2 class="text-xl font-bold text-slate-200 group-hover:text-cyan-400 transition-colors mb-1 truncate">
                {{ friend.name }}
              </h2>
              <p class="text-sm text-slate-400 line-clamp-2">
                {{ friend.description }}
              </p>
            </div>
          </div>

          <!-- 标签 -->
          <div v-if="friend.tags && friend.tags.length > 0" class="flex flex-wrap gap-2 mb-4">
            <span 
              v-for="tag in friend.tags" 
              :key="tag"
              class="px-2 py-1 bg-slate-950/50 border border-white/5 text-slate-400 text-xs rounded font-mono"
            >
              {{ tag }}
            </span>
          </div>

          <!-- 链接指示器 -->
          <div class="flex items-center justify-between text-sm">
            <span class="text-slate-500 font-mono truncate flex-1">
              {{ friend.url.replace('https://', '') }}
            </span>
            <svg class="w-4 h-4 text-slate-600 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all flex-shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
            </svg>
          </div>
        </div>
      </a>
    </div>

    <!-- 交换友链 -->
    <div class="bg-slate-900/50 border border-white/10 rounded-xl p-8">
      <div class="flex items-start gap-4">
        <div class="text-4xl flex-shrink-0">🤝</div>
        <div class="flex-1">
          <h2 class="text-2xl font-bold text-white mb-3">
            想交换友链？
          </h2>
          <p class="text-slate-400 mb-4">
            如果你也有一个有趣的个人博客，欢迎联系我交换友链！我喜欢认识志同道合的朋友。
          </p>
          <div class="bg-slate-950/50 border border-white/5 rounded-lg p-4">
            <p class="text-sm text-slate-300 font-semibold mb-2">请提供以下信息：</p>
            <ul class="space-y-1 text-sm text-slate-400">
              <li class="flex items-center gap-2">
                <span class="w-1 h-1 rounded-full bg-cyan-400"></span>
                网站名称
              </li>
              <li class="flex items-center gap-2">
                <span class="w-1 h-1 rounded-full bg-cyan-400"></span>
                网站地址
              </li>
              <li class="flex items-center gap-2">
                <span class="w-1 h-1 rounded-full bg-cyan-400"></span>
                头像链接（建议 200x200）
              </li>
              <li class="flex items-center gap-2">
                <span class="w-1 h-1 rounded-full bg-cyan-400"></span>
                一句话介绍（20字以内）
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const friends = [
  {
    name: '技术探索者',
    url: 'https://example.com',
    icon: '💻',
    description: '专注于前端技术和用户体验设计',
    gradient: 'linear-gradient(135deg, #06b6d4 0%, #8b5cf6 100%)',
    tags: ['Vue', '设计', '前端']
  },
  {
    name: 'AI 研究员',
    url: 'https://example.org',
    icon: '🤖',
    description: '分享机器学习和深度学习的实践经验',
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
    tags: ['PyTorch', 'NLP', '论文']
  },
  {
    name: '游戏开发者',
    url: 'https://example.net',
    icon: '🎮',
    description: '独立游戏开发与游戏设计思考',
    gradient: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
    tags: ['Unity', '独立游戏', '设计']
  },

]
</script>