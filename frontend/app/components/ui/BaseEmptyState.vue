<script setup lang="ts">
import { Box } from 'lucide-vue-next'

interface Props {
  title?: string
  description?: string
  icon?: any
}

withDefaults(defineProps<Props>(), {
  title: 'ບໍ່ພົບຂໍ້ມູນ',
  description: 'ກະລຸນາລອງຄົ້ນຫາຄືນໃໝ່ ຫຼື ເພີ່ມຂໍ້ມູນໃໝ່ເຂົ້າໃນລະບົບ',
  icon: Box
})
</script>

<template>
  <div class="flex flex-col items-center justify-center py-20 px-4 text-center animate-in fade-in zoom-in duration-700">
    <div class="relative mb-6">
      <!-- Decorative background -->
      <div class="absolute inset-0 bg-accent/10 blur-3xl rounded-full scale-150 animate-pulse"></div>
      
      <!-- Icon container -->
      <div class="relative bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-xl shadow-gray-200/50 dark:shadow-none border border-gray-100 dark:border-slate-700 transform hover:scale-110 transition-transform duration-500">
        <component 
          :is="icon" 
          class="w-12 h-12 text-accent" 
          stroke-width="1.5"
        />
      </div>
    </div>
    
    <h3 class="text-lg font-black text-primary dark:text-white tracking-tight mb-2 uppercase tracking-widest">
      {{ title }}
    </h3>
    <p class="text-sm text-gray-500 dark:text-slate-400 max-w-xs mx-auto font-medium leading-relaxed italic">
      {{ description }}
    </p>
    
    <div class="mt-8">
      <slot name="action" />
    </div>
  </div>
</template>
