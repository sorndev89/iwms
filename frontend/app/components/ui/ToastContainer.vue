<script setup lang="ts">
import { useToastStore } from '~/stores/toast'
import { 
  CheckCircle2, 
  AlertCircle, 
  Info, 
  X,
  CircleAlert
} from 'lucide-vue-next'

const toastStore = useToastStore()

const icons = {
  success: CheckCircle2,
  error: CircleAlert,
  warning: AlertCircle,
  info: Info
}

const colors = {
  success: 'bg-white border-green-100 text-green-600 shadow-green-100/50',
  error: 'bg-white border-red-100 text-red-600 shadow-red-100/50',
  warning: 'bg-white border-orange-100 text-orange-600 shadow-orange-100/50',
  info: 'bg-white border-blue-100 text-blue-600 shadow-blue-100/50'
}

const iconColors = {
  success: 'text-green-500 bg-green-50',
  error: 'text-red-500 bg-red-50',
  warning: 'text-orange-500 bg-orange-50',
  info: 'text-blue-500 bg-blue-50'
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed top-6 right-6 z-[300] flex flex-col gap-3 w-full max-w-xs pointer-events-none font-sans">
      <TransitionGroup
        enter-active-class="transition duration-500 ease-out"
        enter-from-class="opacity-0 translate-x-12 scale-90"
        enter-to-class="opacity-100 translate-x-0 scale-100"
        leave-active-class="transition duration-300 ease-in absolute"
        leave-from-class="opacity-100 translate-x-0"
        leave-to-class="opacity-0 translate-x-12"
      >
        <div 
          v-for="toast in toastStore.toasts" 
          :key="toast.id"
          :class="[
            'pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border shadow-xl transition-all',
            colors[toast.type]
          ]"
        >
          <!-- Icon -->
          <div :class="['p-2 rounded-xl shrink-0', iconColors[toast.type]]">
            <component :is="icons[toast.type]" class="w-4 h-4" />
          </div>

          <!-- Message -->
          <div class="flex-grow pt-1">
            <p class="text-xs font-black leading-tight tracking-tight uppercase">{{ toast.type }}</p>
            <p class="text-[11px] font-bold text-gray-400 mt-0.5 leading-relaxed">{{ toast.message }}</p>
          </div>

          <!-- Close -->
          <button 
            @click="toastStore.remove(toast.id)"
            class="text-gray-300 hover:text-gray-600 transition-colors pt-1"
          >
            <X class="w-4 h-4" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.v-move {
  transition: all 0.5s ease;
}
</style>
