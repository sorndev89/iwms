<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import Cleave from 'vue-cleave-component'
import { AlertCircle } from 'lucide-vue-next'

const props = defineProps<{
  modelValue: any
  label?: string
  error?: string
  placeholder?: string
  required?: boolean
  disabled?: boolean
  readonly?: boolean
  options?: any
  isNumber?: boolean
  inputClass?: string
}>()

const emit = defineEmits(['update:modelValue', 'blur'])

const cleaveOptions = computed(() => {
  return props.options || {
    numeral: true,
    numeralThousandsGroupStyle: 'thousand',
    numeralDecimalScale: 2,
    numeralPositiveOnly: true,
    noImmediatePrefix: true,
    rawValueTrimPrefix: true
  }
})

const internalValue = ref(props.modelValue)

// Watch for external changes only
watch(() => props.modelValue, (newVal) => {
  const currentVal = internalValue.value
  const currentNumeric = typeof currentVal === 'string' 
    ? parseFloat(currentVal.replace(/[^\d.-]/g, '')) 
    : (typeof currentVal === 'number' ? currentVal : NaN)
  
  const newNumeric = typeof newVal === 'string'
    ? parseFloat(newVal.replace(/[^\d.-]/g, ''))
    : (typeof newVal === 'number' ? newVal : NaN)

  // Only update internalValue if the numeric value actually changed
  // Note: (NaN !== NaN) is true, so we handle it explicitly
  const bothNaN = isNaN(newNumeric) && isNaN(currentNumeric)
  if (!bothNaN && newNumeric !== currentNumeric) {
    internalValue.value = newVal
  }
})

const onInput = (event: any) => {
  const target = event.target
  if (!target) return

  const value = target.value
  
  // Use Cleave's raw value if available, otherwise manual strip
  let rawValue = target._cleave ? target._cleave.getRawValue() : value.replace(/[^\d.-]/g, '')
  
  if (props.isNumber) {
    // If empty, emit null to allow clearing the field
    if (rawValue === '' || rawValue === null) {
      emit('update:modelValue', null)
      return
    }
    
    const numericValue = parseFloat(rawValue)
    if (!isNaN(numericValue)) {
      emit('update:modelValue', numericValue)
    }
  } else {
    emit('update:modelValue', rawValue)
  }
}

const onCleaveBlur = () => {
  emit('blur')
}
</script>

<template>
  <div class="space-y-2">
    <label v-if="label" class="text-xs font-black text-primary uppercase tracking-widest flex items-center gap-1">
      {{ label }}
      <span v-if="required" class="text-red-500">*</span>
    </label>
    <div class="relative group">
      <Cleave
        v-model="internalValue"
        :options="cleaveOptions"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        class="w-full px-5 py-3 bg-gray-50 border-2 border-transparent rounded-2xl transition-all outline-none text-primary font-bold placeholder:text-gray-300 focus:bg-white focus:border-accent group-hover:bg-gray-100 disabled:opacity-50 tabular-nums"
        :class="[{ '!border-red-500 bg-red-50 focus:bg-red-50': error }, props.inputClass]"
        @input="onInput"
        @blur="onCleaveBlur"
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
