<template>
  <div class="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col selection:bg-cyan-500/30">
    <!-- 科技感顶栏导航（内嵌搜索栏） -->
    <header class="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-white/10">
      <nav class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between items-center h-16 gap-4">
          
          <!-- Logo -->
          <NuxtLink to="/" class="flex items-center space-x-2 flex-shrink-0 group">
            <span class="text-2xl group-hover:animate-pulse">⚡</span>
            <span class="text-xl font-bold tracking-tight text-white group-hover:text-cyan-400 transition-colors hidden sm:inline">
              小喵博客
            </span>
          </NuxtLink>

          <!-- PC 端主菜单（左侧） -->
          <div class="hidden xl:flex items-center space-x-1 flex-shrink-0">
            <NuxtLink 
              v-for="item in mainMenu" 
              :key="item.path"
              :to="item.path"
              class="px-3 py-2 rounded-md text-sm font-medium text-slate-400 hover:text-cyan-400 hover:bg-white/5 transition-all whitespace-nowrap"
              active-class="text-cyan-400 bg-white/5"
            >
              {{ item.name }}
            </NuxtLink>
          </div>

          <!-- 搜索栏（直接嵌入，不再弹窗） -->
          <div class="flex-1 max-w-md mx-4 hidden md:block">
            <div class="relative">
              <input 
                v-model="searchQuery"
                type="text"
                placeholder="搜索文章..."
                class="w-full bg-slate-900/50 text-slate-200 px-4 py-2 pl-10 rounded-lg border border-white/10 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all text-sm placeholder:text-slate-600"
              />
              <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
            </div>
          </div>

          <!-- PC 端辅助菜单（右侧：友链 + 关于我） -->
          <div class="hidden xl:flex items-center space-x-1 flex-shrink-0">
            <NuxtLink 
              v-for="item in sideMenu" 
              :key="item.path"
              :to="item.path"
              class="px-3 py-2 rounded-md text-sm font-medium text-slate-400 hover:text-cyan-400 hover:bg-white/5 transition-all whitespace-nowrap"
              active-class="text-cyan-400 bg-white/5"
            >
              {{ item.name }}
            </NuxtLink>
          </div>

          <!-- 移动端菜单按钮 -->
          <button 
            @click="isMobileMenuOpen = !isMobileMenuOpen" 
            class="xl:hidden text-slate-400 hover:text-cyan-400 p-2 rounded-md hover:bg-white/5 transition-colors"
          >
            <svg v-if="!isMobileMenuOpen" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
            </svg>
            <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <!-- 移动端下拉菜单（包含搜索框） -->
        <div v-if="isMobileMenuOpen" class="xl:hidden pb-4 pt-2 border-t border-white/10">
          <!-- 移动端搜索框 -->
          <div class="px-3 py-2 mb-3">
            <div class="relative">
              <input 
                v-model="searchQuery"
                type="text"
                placeholder="搜索文章..."
                class="w-full bg-slate-900/50 text-slate-200 px-4 py-2 pl-10 rounded-lg border border-white/10 focus:outline-none focus:border-cyan-500/50 text-sm placeholder:text-slate-600"
              />
              <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
            </div>
          </div>

          <div class="mb-3">
            <div class="px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">内容分类</div>
            <NuxtLink 
              v-for="item in mainMenu" 
              :key="item.path"
              :to="item.path"
              @click="isMobileMenuOpen = false"
              class="block px-3 py-2 rounded-md text-base font-medium text-slate-300 hover:text-cyan-400 hover:bg-white/5"
            >
              {{ item.name }}
            </NuxtLink>
          </div>
          <div class="border-t border-white/10 my-2"></div>
          <div>
            <div class="px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">关于</div>
            <NuxtLink 
              v-for="item in sideMenu" 
              :key="item.path"
              :to="item.path"
              @click="isMobileMenuOpen = false"
              class="block px-3 py-2 rounded-md text-base font-medium text-slate-300 hover:text-cyan-400 hover:bg-white/5"
            >
              {{ item.name }}
            </NuxtLink>
          </div>
        </div>

        <!-- 搜索结果下拉面板（当有搜索结果时显示） -->
        <div v-if="searchQuery && searchResults.length > 0" class="absolute left-0 right-0 top-full bg-slate-900 border-b border-white/10 shadow-2xl max-h-96 overflow-y-auto">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
            <NuxtLink 
              v-for="result in searchResults" 
              :key="result._path"
              :to="result._path"
              @click="searchQuery = ''"
              class="block p-4 hover:bg-white/5 transition-colors border-b border-white/5 last:border-b-0"
            >
              <h3 class="font-semibold text-slate-200 mb-1">{{ result.title }}</h3>
              <p class="text-sm text-slate-400 line-clamp-1">{{ result.description || '暂无描述' }}</p>
              <div class="flex gap-2 mt-2">
                <span v-for="tag in result.tags?.slice(0, 3)" :key="tag" class="text-xs font-mono text-cyan-400 bg-cyan-400/10 px-2 py-0.5 rounded">
                  {{ tag }}
                </span>
              </div>
            </NuxtLink>
          </div>
        </div>
      </nav>
    </header>

    <!-- 主内容区 -->
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <slot />
    </main>

    <!-- 页脚 -->
    <footer class="border-t border-white/10 bg-slate-950">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="flex flex-col md:flex-row justify-between items-center gap-4">
          <div class="flex items-center space-x-2">
            <span class="text-xl">⚡</span>
            <span class="text-slate-400 font-semibold tracking-wide">小喵博客</span>
          </div>
          <p class="text-sm text-slate-600 font-mono">
            © 2026 XiaoMiao Blog. Built with Nuxt 3 & Tailwind CSS.
          </p>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
const isMobileMenuOpen = ref(false)
const searchQuery = ref('')
const searchResults = ref<any[]>([])

const mainMenu = [
  { name: '计算机和数学', path: '/cs-and-math' },
  { name: 'AI 开发', path: '/ai-dev' },
  { name: '游戏', path: '/games' },
  { name: '金融和商业', path: '/finance' },
  { name: '笔记和随笔', path: '/notes' },
  { name: '小工具', path: '/tools' }
]

const sideMenu = [
  { name: '友链', path: '/friends' },
  { name: '关于我', path: '/about' }
]

// 实时搜索逻辑（防抖 250ms，避免每次按键都查询）
let searchTimer: ReturnType<typeof setTimeout> | null = null

watch(searchQuery, (newQuery) => {
  if (searchTimer) clearTimeout(searchTimer)
  if (!newQuery.trim()) {
    searchResults.value = []
    return
  }
  searchTimer = setTimeout(async () => {
    try {
      const allArticles = await queryContent('/').where({ _extension: 'md' }).find()
      const keyword = newQuery.toLowerCase()
      searchResults.value = allArticles.filter((article: any) => {
        const titleMatch = article.title?.toLowerCase().includes(keyword)
        const descMatch = article.description?.toLowerCase().includes(keyword)
        const tagMatch = article.tags?.some((tag: string) => tag.toLowerCase().includes(keyword))
        return titleMatch || descMatch || tagMatch
      }).slice(0, 5) // 只显示前 5 条结果
    } catch (error) {
      console.error('搜索失败:', error)
      searchResults.value = []
    }
  }, 250)
})
</script>