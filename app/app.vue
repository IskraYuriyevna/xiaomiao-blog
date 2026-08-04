<template>
  <div>
    <!-- NuxtRouteAnnouncer 是无障碍访问支持，保留它 -->
    <NuxtRouteAnnouncer />
    
    <!-- 🛠️ 关键：NuxtLayout 会包裹所有页面，并应用 layouts/default.vue 的布局 -->
    <NuxtLayout>
      <!-- NuxtPage 会根据当前 URL 渲染对应的 pages/ 下的页面 -->
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>