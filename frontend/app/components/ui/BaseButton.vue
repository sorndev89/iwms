<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'

interface Props {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  isLoading?: boolean
  disabled?: boolean
  icon?: any
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  isLoading: false,
  disabled: false
})

const variants = {
  primary: 'bg-accent text-primary shadow-lg shadow-accent/10 hover:bg-opacity-90 active:scale-95',
  secondary: 'bg-white text-primary border border-border hover:bg-gray-50 active:bg-gray-100',
  danger: 'bg-red-500 text-white shadow-lg shadow-red-500/10 hover:bg-red-600 active:scale-95',
  ghost: 'bg-transparent text-gray-500 hover:bg-gray-100 hover:text-primary'
}

const sizes = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-8 py-4 text-base rounded-2xl'
}
</script>

<template>
  <button
    :disabled="disabled || isLoading"
    :class="[
      'inline-flex items-center justify-center gap-2 font-bold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
      variants[variant],
      sizes[size]
    ]"
  >
    <Loader2 v-if="isLoading" class="w-4 h-4 animate-spin" />
    <component :is="icon" v-if="icon && !isLoading" class="w-4 h-4" />
    <slot />
  </button>
</template>
