<template>
  <article v-if="article" class="max-w-4xl mx-auto">
    <!-- 文章头部 -->
    <header class="mb-8 md:mb-12 pb-6 md:pb-8 border-b border-white/10 px-4 md:px-0">
      <h1 class="text-2xl md:text-4xl lg:text-5xl font-bold text-white mb-4 md:mb-6 leading-tight">
        {{ article.title }}
      </h1>
      
      <div class="flex flex-wrap items-center gap-2 md:gap-4 text-xs md:text-sm font-mono text-slate-400">
        <span v-if="article.date" class="flex items-center gap-2">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
          </svg>
          {{ new Date(article.date).toLocaleDateString('zh-CN') }}
        </span>
        
        <span v-if="article.tags && article.tags.length > 0" class="flex items-center gap-2">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
          </svg>
          <span class="flex gap-2">
            <span 
              v-for="tag in article.tags" 
              :key="tag"
              class="text-cyan-400 bg-cyan-400/10 px-2 py-0.5 rounded text-xs"
            >
              {{ tag }}
            </span>
          </span>
        </span>
      </div>
    </header>

    <!-- 文章内容（关键：添加明确的文字颜色） -->
    <div class="prose prose-invert prose-sm max-w-none px-4 md:px-0
                prose-headings:text-white prose-headings:font-bold
                prose-p:text-slate-300 prose-p:leading-tight
                prose-p:my-2
                prose-a:text-cyan-400 prose-a:no-underline hover:prose-a:underline
                prose-strong:text-slate-200
                prose-code:text-cyan-300 prose-code:bg-slate-800/50 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded
                prose-pre:bg-slate-900 prose-pre:border prose-pre:border-white/10
                prose-blockquote:border-l-cyan-500 prose-blockquote:bg-slate-900/30 prose-blockquote:text-slate-300 prose-blockquote:py-2 prose-blockquote:px-6 prose-blockquote:rounded-r-lg
                prose-li:text-slate-300
                prose-hr:border-white/10
                prose-table:text-slate-300
                prose-th:text-white prose-th:bg-slate-900/50
                prose-td:border-white/10">
      <ContentRenderer :value="article" />
    </div>
  </article>
  
  <div v-else class="text-center py-20">
    <div class="text-6xl mb-4 opacity-50">📭</div>
    <p class="text-xl text-slate-400 mb-2">文章不存在或正在加载...</p>
    <p class="text-sm text-slate-600 font-mono">请检查文件路径是否正确</p>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()

const { data: articles } = await useAsyncData(`article-${route.path}`, () => 
  queryContent(route.path).find()
)

const article = computed(() => {
  if (articles.value && articles.value.length > 0) {
    return articles.value[0]
  }
  return null
})
</script>