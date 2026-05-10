<script setup lang="ts">
interface Props {
  type?: 'text' | 'circle' | 'rectangle' | 'table-row'
  count?: number
  height?: string
  width?: string
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  count: 1,
  height: 'auto',
  width: 'auto'
})
</script>

<template>
  <div v-if="type === 'table-row'" class="w-full">
    <div v-for="i in count" :key="i" class="flex items-center gap-4 px-5 py-4 border-b border-gray-50 last:border-0 animate-pulse">
      <div v-for="j in 5" :key="j" class="h-3 bg-gray-100 rounded-full flex-1"></div>
      <div class="h-8 w-24 bg-gray-100 rounded-xl"></div>
    </div>
  </div>

  <div v-else :class="['animate-pulse bg-gray-100', count > 1 ? 'flex flex-col gap-2' : '']">
    <div 
      v-for="i in count" 
      :key="i" 
      :class="[
        type === 'circle' ? 'rounded-full' : 'rounded-xl',
        'bg-gray-100'
      ]"
      :style="{ height: height, width: width }"
    ></div>
  </div>
</template>

<style scoped>
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
.animate-pulse {
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
</style>
