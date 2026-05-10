<script setup lang="ts">
import { Search, Scan } from 'lucide-vue-next'
import { ref, watch } from 'vue'

const props = defineProps<{
  label?: string
  placeholder?: string
  categories?: any[]
}>()

const emit = defineEmits(['select', 'scan'])

const searchQuery = ref('')
const selectedCategory = ref('')
const isScanning = ref(false)

const handleScan = () => {
  if (!searchQuery.value) return
  isScanning.value = true
  emit('scan', searchQuery.value)
  setTimeout(() => {
    isScanning.value = false
    searchQuery.value = ''
  }, 500)
}

watch(searchQuery, (newVal) => {
  if (newVal.length >= 3) {
    // Logic for auto-search suggest could go here
  }
})
</script>

<template>
  <div class="card-premium p-8 space-y-6">
    <div class="flex items-center justify-between mb-4">
      <h4 class="text-lg font-black text-primary flex items-center gap-2">
        <Search class="w-5 h-5 text-accent" />
        ຄົ້ນຫາວັດສະດຸ
      </h4>
      <div v-if="isScanning" class="flex items-center gap-2 text-accent animate-pulse">
        <div class="w-1.5 h-1.5 rounded-full bg-accent"></div>
        <span class="text-[11px] font-black uppercase tracking-widest">Scanning...</span>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
      <!-- Category Filter -->
      <div class="md:col-span-4">
        <select 
          v-model="selectedCategory"
          class="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm text-primary focus:ring-0 focus:bg-white transition-all appearance-none cursor-pointer"
        >
          <option value="">ທຸກໝວດໝູ່</option>
          <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
        </select>
      </div>

      <!-- Search Input with Barcode Action -->
      <div class="md:col-span-8 relative group">
        <input 
          v-model="searchQuery"
          @keyup.enter="handleScan"
          class="w-full pl-12 pr-28 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm text-primary focus:ring-0 focus:bg-white transition-all outline-none"
          :placeholder="placeholder || 'ຄົ້ນຫາຊື່ ຫຼື ສະແກນບາໂຄດ...'"
        />
        <Search class="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-hover:text-accent transition-colors" />
        
        <div class="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
          <div class="h-6 w-[2px] bg-gray-100 rounded-full mx-1"></div>
          <button 
            @click="handleScan"
            class="px-4 py-2 bg-primary text-white text-[11px] font-black uppercase tracking-tighter rounded-xl hover:bg-accent transition-all flex items-center gap-2"
          >
            <Scan class="w-3.5 h-3.5" />
            Scan
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
