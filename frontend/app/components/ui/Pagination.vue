<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps<{
  currentPage: number
  totalPages: number
  totalItems: number
  itemsPerPage: number
  perPageOptions?: number[]
}>()

const emit = defineEmits(['update:currentPage', 'update:itemsPerPage'])

const pages = computed(() => {
  const range = []
  for (let i = 1; i <= props.totalPages; i++) {
    if (
      i === 1 || 
      i === props.totalPages || 
      (i >= props.currentPage - 1 && i <= props.currentPage + 1)
    ) {
      range.push(i)
    } else if (i === props.currentPage - 2 || i === props.currentPage + 2) {
      range.push('...')
    }
  }
  return range
})
</script>

<template>
  <div class="flex flex-col sm:flex-row items-center justify-between gap-6 px-4 py-2">
    <!-- Info -->
    <p class="text-[11px] font-black text-gray-400 uppercase tracking-widest">
      Showing 
      <span class="text-primary">{{ (currentPage - 1) * itemsPerPage + 1 }}</span>
      to 
      <span class="text-primary">{{ Math.min(currentPage * itemsPerPage, totalItems) }}</span>
      of 
      <span class="text-primary">{{ totalItems }}</span>
      Results
    </p>

    <div class="flex items-center gap-8">
      <!-- Items Per Page -->
      <div v-if="perPageOptions" class="flex items-center gap-3">
        <span class="text-[11px] font-black text-gray-300 uppercase tracking-tighter">Per Page:</span>
        <select 
          :value="itemsPerPage"
          @change="emit('update:itemsPerPage', +($event.target as HTMLSelectElement).value)"
          class="bg-gray-100 border-none rounded-xl text-[11px] font-black text-primary px-3 py-1.5 focus:ring-0 appearance-none cursor-pointer hover:bg-gray-200 transition-colors"
        >
          <option v-for="opt in perPageOptions" :key="opt" :value="opt">{{ opt }}</option>
        </select>
      </div>

      <!-- Page Numbers -->
      <div class="flex items-center gap-1.5">
        <button 
          @click="currentPage > 1 && emit('update:currentPage', currentPage - 1)"
          :disabled="currentPage === 1"
          class="w-8 h-8 flex items-center justify-center bg-gray-100 text-gray-400 rounded-lg hover:bg-accent hover:text-white disabled:opacity-30 disabled:hover:bg-gray-100 disabled:hover:text-gray-400 transition-all group"
        >
          <ChevronLeft class="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
        </button>

        <div class="flex items-center gap-1">
          <template v-for="(p, i) in pages" :key="i">
            <button 
              v-if="typeof p === 'number'"
              @click="emit('update:currentPage', p)"
              class="w-8 h-8 rounded-lg text-[11px] font-black transition-all"
              :class="currentPage === p ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'"
            >
              {{ p }}
            </button>
            <span v-else class="w-8 h-8 flex items-center justify-center text-gray-200 font-black text-[11px]">...</span>
          </template>
        </div>

        <button 
          @click="currentPage < totalPages && emit('update:currentPage', currentPage + 1)"
          :disabled="currentPage === totalPages"
          class="w-8 h-8 flex items-center justify-center bg-gray-100 text-gray-400 rounded-lg hover:bg-accent hover:text-white disabled:opacity-30 disabled:hover:bg-gray-100 disabled:hover:text-gray-400 transition-all group"
        >
          <ChevronRight class="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
        </button>
      </div>
    </div>
  </div>
</template>
