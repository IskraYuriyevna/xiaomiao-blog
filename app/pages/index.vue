<template>
  <div class="max-w-4xl mx-auto">
    <!-- Hero 区域 (科技感) -->
    <div class="text-center mb-12 pt-4 md:pt-8 px-4">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm font-mono mb-6">
        <span class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
        System Online
      </div>
      <h1 class="text-3xl md:text-5xl lg:text-6xl font-bold tracking-tight text-white mb-4 md:mb-6">
        探索 <span class="bg-gradient-to-r from-cyan-300 to-indigo-400 bg-clip-text text-transparent font-bold">逻辑与熵</span> 的边界
      </h1>
      <p class="text-base md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
        记录计算机科学、数学推导、AI 模型训练、量化交易与独立游戏开发的思考与实践。
      </p>
    </div>

    <!-- 最新文章列表 (科技感卡片) -->
    <div>
      <div class="flex items-center justify-between mb-8 border-b border-white/10 pb-4">
        <h2 class="text-2xl font-bold text-white flex items-center gap-3">
          <span class="w-1 h-6 bg-cyan-500 rounded-full"></span>
          最新日志
        </h2>
        <span class="text-sm font-mono text-slate-500">
          TOTAL: {{ articles?.length || 0 }} ENTRIES
        </span>
      </div>
      
      <div v-if="articles && articles.length > 0" class="space-y-4">
        <article 
          v-for="article in articles" 
          :key="article._path"
          class="group relative bg-slate-900/50 border border-white/10 rounded-lg hover:border-cyan-500/30 hover:bg-slate-900/80 transition-all duration-300 overflow-hidden"
        >
          <!-- 悬停发光效果 -->
          <div class="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-500/5 to-indigo-500/0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
          
          <NuxtLink :to="article._path" class="relative block p-4 md:p-6">
            <!-- 标题 -->
            <h3 class="text-lg md:text-xl font-semibold text-white mb-2 md:mb-3 group-hover:text-cyan-400 transition-colors">
              {{ article.title }}
            </h3>
            
            <!-- 元数据 (等宽字体增加极客感) -->
            <div class="flex flex-wrap items-center gap-4 text-sm font-mono text-slate-500 mb-4">
              <span v-if="article.date" class="flex items-center gap-1.5">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
                {{ new Date(article.date).toLocaleDateString('zh-CN') }}
              </span>
              <span v-if="article.tags && article.tags.length > 0" class="flex items-center gap-2">
                <span class="w-1 h-1 rounded-full bg-slate-600"></span>
                <span class="text-cyan-400/80">{{ article.tags.slice(0, 3).join(' / ') }}</span>
              </span>
            </div>
            
            <!-- 描述 -->
            <p class="text-slate-400 leading-relaxed mb-4 line-clamp-2">
              {{ article.description || '暂无描述，点击查看详情...' }}
            </p>
            
            <!-- 阅读更多指示器 -->
            <div class="flex items-center text-cyan-400 text-sm font-medium opacity-0 group-hover:opacity-100 transform translate-x-[-10px] group-hover:translate-x-0 transition-all duration-300">
              <span>Read Entry</span>
              <svg class="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3"></path>
              </svg>
            </div>
          </NuxtLink>
        </article>
      </div>
      
      <div v-else class="text-center py-20 border border-dashed border-white/10 rounded-lg">
        <div class="text-4xl mb-4 opacity-50">📭</div>
        <p class="text-lg text-slate-400 mb-2">No entries found</p>
        <p class="text-sm text-slate-600 font-mono">初始化数据库或创建第一篇 Markdown 文件</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { data: articles } = await useAsyncData('articles-list', () => 
  queryContent('/')
    .where({ _extension: 'md' })
    .sort({ date: -1 })
    .find()
)
</script>