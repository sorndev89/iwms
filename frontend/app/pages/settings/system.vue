<script setup lang="ts">
import { ChevronLeft, Settings } from 'lucide-vue-next'

definePageMeta({ layout: 'default' })

const route = useRoute()
const isIndex = computed(() => route.path === '/settings/system' || route.path === '/settings/system/')
</script>

<template>
  <div class="space-y-6">
    <!-- Breadcrumbs / Back button -->
    <div v-if="!isIndex" class="flex items-center gap-2 mb-2">
      <NuxtLink 
        to="/settings/system" 
        class="flex items-center gap-2 px-3 py-1.5 text-[11px] font-black text-gray-400 hover:text-primary bg-white border border-gray-100 rounded-lg transition-all uppercase tracking-widest"
      >
        <ChevronLeft class="w-4 h-4" />
        ກັບຄືນ
      </NuxtLink>
    </div>

    <!-- The actual settings page content -->
    <NuxtPage />
  </div>
</template>
