<script setup lang="ts">
import { ChevronDown, Search, X } from 'lucide-vue-next'
import { ref, computed, onMounted, onUnmounted } from 'vue'

interface Option {
  id: string | number
  label: string
  [key: string]: any
}

const props = defineProps<{
  modelValue: any
  options: Option[]
  label?: string
  placeholder?: string
  error?: string
  required?: boolean
  reduce?: (opt: any) => any
}>()

const emit = defineEmits(['update:modelValue'])

const isOpen = ref(false)
const searchQuery = ref('')
const containerRef = ref<HTMLElement | null>(null)

const toggle = () => (isOpen.value = !isOpen.value)
const close = () => {
  isOpen.value = false
  searchQuery.value = ''
}

const filteredOptions = computed(() => {
  if (!searchQuery.value) return props.options
  return props.options.filter(opt => 
    opt.label.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

const selectedOption = computed(() => {
  return props.options.find(opt => {
    const val = props.reduce ? props.reduce(opt) : opt.id
    return val === props.modelValue
  })
})

const select = (opt: Option) => {
  const val = props.reduce ? props.reduce(opt) : opt.id
  emit('update:modelValue', val)
  close()
}

const clear = () => {
  emit('update:modelValue', null)
  close()
}

// Click outside to close
const handleClickOutside = (e: MouseEvent) => {
  if (containerRef.value && !containerRef.value.contains(e.target as Node)) {
    close()
  }
}

onMounted(() => window.addEventListener('click', handleClickOutside))
onUnmounted(() => window.removeEventListener('click', handleClickOutside))
</script>

<template>
  <div class="space-y-2 relative" ref="containerRef">
    <label v-if="label" class="text-xs font-black text-primary uppercase tracking-widest flex items-center gap-1">
      {{ label }}
      <span v-if="required" class="text-red-500">*</span>
    </label>

    <div 
      @click="toggle"
      class="w-full px-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl transition-all cursor-pointer flex items-center justify-between group hover:bg-gray-100"
      :class="{ 
        'border-accent bg-white shadow-lg shadow-accent/5': isOpen,
        '!border-red-500 bg-red-50': error 
      }"
    >
      <span v-if="selectedOption" class="text-primary font-bold">{{ selectedOption.label }}</span>
      <span v-else class="text-gray-300 font-bold">{{ placeholder || '-- ເລືອກ --' }}</span>
      
      <div class="flex items-center gap-2">
        <X v-if="modelValue && !isOpen" @click.stop="clear" class="w-4 h-4 text-gray-300 hover:text-red-500 transition-colors" />
        <ChevronDown class="w-5 h-5 text-gray-400 group-hover:text-primary transition-transform" :class="{ 'rotate-180': isOpen }" />
      </div>
    </div>

    <!-- Dropdown -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-2 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-2 scale-95"
    >
      <div v-if="isOpen" class="absolute z-50 w-full mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
        <div class="p-4 border-b border-gray-100">
          <div class="relative">
            <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
            <input 
              v-model="searchQuery"
              class="w-full pl-11 pr-4 py-3 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-0 placeholder:text-gray-300"
              placeholder="ຄົ້ນຫາ..."
              @click.stop
            />
          </div>
        </div>
        
        <div class="max-h-60 overflow-y-auto">
          <div 
            v-for="opt in filteredOptions" 
            :key="opt.id"
            @click="select(opt)"
            class="px-6 py-4 hover:bg-accent/5 text-sm font-bold transition-colors cursor-pointer flex items-center justify-between group"
            :class="{ 'text-accent bg-accent/5': modelValue === (reduce ? reduce(opt) : opt.id) }"
          >
            <span>{{ opt.label }}</span>
            <div v-if="modelValue === (reduce ? reduce(opt) : opt.id)" class="w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_10px_rgba(255,107,0,0.5)]"></div>
          </div>
          <div v-if="filteredOptions.length === 0" class="px-6 py-10 text-center text-gray-300 font-bold italic">
            ບໍ່ພົບຂໍ້ມູນ
          </div>
        </div>
      </div>
    </Transition>

    <p v-if="error" class="text-xs font-bold text-red-500 pl-1">{{ error }}</p>
  </div>
</template>
