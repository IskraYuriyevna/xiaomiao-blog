<template>
  <div class="max-w-4xl mx-auto">
    <!-- 头部信息卡 -->
    <div class="relative bg-slate-900/50 border border-white/10 rounded-xl p-8 mb-8 overflow-hidden">
      <!-- 背景装饰 -->
      <div class="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 blur-3xl"></div>
      
      <div class="relative flex flex-col md:flex-row items-center md:items-start gap-6">
        <div class="relative">
          <div class="w-32 h-32 rounded-full bg-gradient-to-br from-cyan-500 to-indigo-600 p-1">
            <div class="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-5xl">
              ⚡
            </div>
          </div>
          <div class="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full border-4 border-slate-900 flex items-center justify-center">
            <span class="w-3 h-3 bg-white rounded-full animate-pulse"></span>
          </div>
        </div>
        
        <div class="flex-1 text-center md:text-left">
          <h1 class="text-4xl font-bold text-white mb-2">小喵</h1>
          <p class="text-xl text-cyan-400 font-mono mb-4">Full-Stack Developer & AI Enthusiast</p>
          <p class="text-slate-400 leading-relaxed mb-4">
            应用数学，计算机科学与生命科学。
            热爱在多个领域间穿梭，。
            母语：汉语普通话、西南官话，熟练：英语，俄语，粤语，初学：日语，西班牙语，吴语，马来语
          </p>
          <div class="flex flex-wrap gap-2 justify-center md:justify-start">
            <span class="px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 rounded-full text-sm text-cyan-400 font-mono">
              Vue/Nuxt
            </span>
            <span class="px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-sm text-indigo-400 font-mono">
              PyTorch
            </span>
            <span class="px-3 py-1 bg-purple-500/10 border border-purple-500/20 rounded-full text-sm text-purple-400 font-mono">
              Unity&Godot
            </span>
            <span class="px-3 py-1 bg-green-500/10 border border-green-500/20 rounded-full text-sm text-green-400 font-mono">
              Quant Trading
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 技术栈 -->
    <div class="bg-slate-900/50 border border-white/10 rounded-xl p-8 mb-8">
      <h2 class="text-2xl font-bold text-white mb-6 flex items-center gap-3">
        <span class="w-1 h-6 bg-cyan-500 rounded-full"></span>
        技术栈
      </h2>
      <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div v-for="skill in skills" :key="skill.name" class="bg-slate-950/50 border border-white/5 rounded-lg p-4 hover:border-cyan-500/30 transition-colors">
          <div class="text-2xl mb-2">{{ skill.icon }}</div>
          <div class="font-semibold text-slate-200 mb-1">{{ skill.name }}</div>
          <div class="text-xs text-slate-500 font-mono">{{ skill.level }}</div>
        </div>
      </div>
    </div>

    <!-- 学习历程 -->
    <div class="bg-slate-900/50 border border-white/10 rounded-xl p-8 mb-8">
      <h2 class="text-2xl font-bold text-white mb-6 flex items-center gap-3">
        <span class="w-1 h-6 bg-cyan-500 rounded-full"></span>
        学习历程
      </h2>
      <div class="space-y-6">
        <div v-for="item in timeline" :key="item.year" class="flex gap-4">
          <div class="flex flex-col items-center">
            <div class="w-12 h-12 bg-cyan-500/10 border border-cyan-500/30 rounded-lg flex items-center justify-center font-bold text-cyan-400 font-mono">
              {{ item.year }}
            </div>
            <div class="w-0.5 flex-1 bg-gradient-to-b from-cyan-500/50 to-transparent mt-2"></div>
          </div>
          <div class="flex-1 pb-6">
            <h3 class="font-bold text-slate-200 mb-1">{{ item.title }}</h3>
            <p class="text-slate-400 text-sm">{{ item.description }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 联系方式 -->
    <div class="bg-slate-900/50 border border-white/10 rounded-xl p-8">
      <h2 class="text-2xl font-bold text-white mb-6 flex items-center gap-3">
        <span class="w-1 h-6 bg-cyan-500 rounded-full"></span>
        联系方式
      </h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <a 
          v-for="contact in contacts" 
          :key="contact.name"
          :href="contact.url"
          target="_blank"
          rel="noopener noreferrer"
          class="flex items-center gap-3 p-4 bg-slate-950/50 border border-white/5 rounded-lg hover:border-cyan-500/30 hover:bg-slate-950/80 transition-all group"
        >
          <div class="text-2xl group-hover:scale-110 transition-transform">{{ contact.icon }}</div>
          <div class="flex-1">
            <div class="font-semibold text-slate-200">{{ contact.name }}</div>
            <div class="text-sm text-slate-500 font-mono">{{ contact.value }}</div>
          </div>
          <svg class="w-5 h-5 text-slate-600 group-hover:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
          </svg>
        </a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const skills = [
  { name: 'Vue / Nuxt', level: 'Advanced', icon: '💚' },
  { name: 'TypeScript', level: 'Advanced', icon: '📘' },
  { name: 'Python', level: 'Advanced', icon: '🐍' },
  { name: 'PyTorch', level: 'Intermediate', icon: '🔥' },
  { name: 'React', level: 'Intermediate', icon: '⚛️' },
  { name: 'Node.js', level: 'Intermediate', icon: '🟢' },
  { name: 'SQL', level: 'Intermediate', icon: '🗄️' },
  { name: 'Docker', level: 'Basic', icon: '🐳' },
  { name: 'Git', level: 'Advanced', icon: '📦' }
]

const timeline = [
  {
    year: '24',
    title: '系统学习 AI',
    description: '深入研究机器学习、深度学习，完成多个实战项目'
  },
  {
    year: '23',
    title: '全栈开发进阶',
    description: '掌握 Vue/Nuxt 生态，构建个人项目'
  },
  {
    year: '22',
    title: '踏入编程世界',
    description: '学习 Python 和 C++，打下扎实基础'
  }
]

const contacts = [
  { name: 'Email', value: 'your-email@example.com', icon: '📧', url: 'mailto:your-email@example.com' },
  { name: 'GitHub', value: 'github.com/yourusername', icon: '🐙', url: 'https://github.com/yourusername' },
  { name: 'Twitter', value: '@yourusername', icon: '🐦', url: 'https://twitter.com/yourusername' },
  { name: '微信', value: 'your_wechat_id', icon: '💬', url: '#' }
]
</script>