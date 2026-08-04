// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devServer:{
    host: "0.0.0.0",
    port: 3000
  },

  compatibilityDate: '2024-04-03', 

  modules: [
    '@nuxtjs/tailwindcss',
    '@nuxt/content' 
  ],

  css: [
    'katex/dist/katex.min.css'
  ],

  // Nuxt Content v2 的配置方式
  content: {
    markdown: {
      remarkPlugins: ['remark-math'],
      rehypePlugins: ['rehype-katex']
    }
  },

  app: {
    head: {
      title: '小喵博客 | XiaoMiao Blog',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: '一只小猫的计算机、数学、AI与金融笔记' }
      ]
    }
  },

  devtools: { enabled: true }
})