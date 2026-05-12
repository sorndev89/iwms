<script setup lang="ts">
import type { Component } from 'vue'

interface Props {
  title: string
  description?: string
  icon?: Component
}

defineProps<Props>()
</script>

<template>
  <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
    <div class="flex items-center gap-3">
      <div v-if="icon" class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm group-hover:scale-110 transition-transform">
        <component :is="icon" class="w-5 h-5 text-primary shadow-sm" />
      </div>
      <div>
        <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">{{ title }}</h1>
        <p v-if="description" class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">{{ description }}</p>
      </div>
    </div>
    
    <!-- Action Slot -->
    <div class="flex items-center gap-3">
      <slot name="actions" />
    </div>
  </div>
</template>
