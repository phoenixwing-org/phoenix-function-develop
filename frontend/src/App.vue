<script setup lang="ts">
import { RouterView } from 'vue-router'
import { onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from './stores/authStore'

const authStore = useAuthStore()

// 应用挂载时，如果已有token，启动过期检查
onMounted(() => {
  if (authStore.token) {
    (authStore as any).startTokenExpireCheck()
  }
})

// 应用卸载时，停止过期检查
onBeforeUnmount(() => {
  (authStore as any).stopTokenExpireCheck()
})
</script>

<template>
  <RouterView />
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
}

body {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Helvetica Neue', sans-serif;
}

#app {
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  margin: 0 !important;
  padding: 0 !important;
  display: block;
  position: relative;
}
</style>
