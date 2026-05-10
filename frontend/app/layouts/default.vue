<script setup lang="ts">
import { useUiStore } from '~/stores/ui'
import { useConfigStore } from '~/stores/config'
import { storeToRefs } from 'pinia'
import { onMounted } from 'vue'

const uiStore = useUiStore()
const configStore = useConfigStore()
const { themeSettings } = storeToRefs(uiStore)

onMounted(() => {
  configStore.fetchSettings()
})
</script>

<template>
  <div class="flex h-screen bg-surface dark:bg-slate-950 overflow-hidden transition-colors duration-300">
    <!-- Sidebar (Only if not in TOP mode) -->
    <Sidebar v-if="themeSettings.sidebarMode !== 'top'" />

    <!-- Main Content Area -->
    <div class="flex-grow flex flex-col min-w-0 h-full">
      <Header />
      
      <!-- Top Navigation (Only if in TOP mode) -->
      <TopNav v-if="themeSettings.sidebarMode === 'top'" />
      
      <main class="flex-grow overflow-y-auto p-8 custom-scrollbar">
        <slot />
      </main>
      
      <!-- Footer -->
      <AppFooter />
    </div>
  </div>
</template>

<style>
/* Page transition animations */
.page-enter-active,
.page-leave-active {
  transition: all 0.2s ease;
}
.page-enter-from,
.page-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
