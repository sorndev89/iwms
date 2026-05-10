<script setup lang="ts">
import { AlertCircle } from 'lucide-vue-next'

defineProps<{
  modelValue: any
  label?: string
  error?: string
  type?: string
  placeholder?: string
  required?: boolean
  disabled?: boolean
  readonly?: boolean
}>()

defineEmits(['update:modelValue', 'blur'])
</script>

<template>
  <div class="space-y-2">
    <label v-if="label" class="text-xs font-black text-primary uppercase tracking-widest flex items-center gap-1">
      {{ label }}
      <span v-if="required" class="text-red-500">*</span>
    </label>
    <div class="relative group">
      <input
        :type="type || 'text'"
        :value="modelValue"
        @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        @blur="$emit('blur')"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        class="w-full px-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl transition-all outline-none text-primary font-bold placeholder:text-gray-300 focus:bg-white focus:border-accent group-hover:bg-gray-100 disabled:opacity-50"
        :class="{ '!border-red-500 bg-red-50 focus:bg-red-50': error }"
      />
      
      <!-- Error Icon -->
      <div v-if="error" class="absolute right-4 top-1/2 -translate-y-1/2 text-red-500">
        <AlertCircle class="w-5 h-5" />
      </div>
    </div>
    
    <!-- Error Message -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-1"
    >
      <p v-if="error" class="text-xs font-bold text-red-500 pl-1">{{ error }}</p>
    </Transition>
  </div>
</template>
