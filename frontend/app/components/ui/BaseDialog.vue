<script setup lang="ts">
import { 
  CheckCircle2, 
  AlertCircle, 
  Info, 
  CircleAlert,
  X 
} from 'lucide-vue-next'
import { useAlertStore } from '~/stores/alert'

const alertStore = useAlertStore()

const icons = {
  success: { icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-50', border: 'border-green-100', btn: 'bg-green-500 hover:bg-green-600 shadow-green-100' },
  error: { icon: CircleAlert, color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-100', btn: 'bg-red-500 hover:bg-red-600 shadow-red-100' },
  warning: { icon: AlertCircle, color: 'text-orange-500', bg: 'bg-orange-50', border: 'border-orange-100', btn: 'bg-orange-500 hover:bg-orange-600 shadow-orange-100' },
  info: { icon: Info, color: 'text-blue-500', bg: 'bg-blue-50', border: 'border-blue-100', btn: 'bg-blue-500 hover:bg-blue-600 shadow-blue-100' }
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="alertStore.state.show" class="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-primary/20 backdrop-blur-md">
        <Transition
          enter-active-class="transition duration-300 ease-out"
          enter-from-class="opacity-0 scale-90 translate-y-4"
          enter-to-class="opacity-100 scale-100 translate-y-0"
          leave-active-class="transition duration-200 ease-in"
          leave-from-class="opacity-100 scale-100 translate-y-0"
          leave-to-class="opacity-0 scale-90 translate-y-4"
        >
          <div 
            v-if="alertStore.state.show"
            class="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden border-4 border-white"
          >
            <!-- Content Wrapper -->
            <div class="p-10 text-center space-y-6">
              <!-- Icon Container -->
              <div 
                :class="[
                  'mx-auto w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500',
                  icons[alertStore.state.type].bg
                ]"
              >
                <component 
                  :is="icons[alertStore.state.type].icon" 
                  :class="['w-12 h-12', icons[alertStore.state.type].color]"
                />
              </div>

              <!-- Text Info -->
              <div class="space-y-2">
                <h3 class="text-2xl font-black text-primary tracking-tight">
                  {{ alertStore.state.title }}
                </h3>
                <p 
                  v-if="alertStore.state.message"
                  class="text-sm font-bold text-gray-400 leading-relaxed px-4"
                >
                  {{ alertStore.state.message }}
                </p>
                <!-- HTML Content Slot -->
                <div 
                  v-if="alertStore.state.html"
                  v-html="alertStore.state.html"
                  class="text-left"
                ></div>
              </div>

              <!-- Custom Buttons -->
              <div v-if="alertStore.state.customButtons?.length" class="flex flex-col gap-2">
                <button 
                  v-for="(btn, index) in alertStore.state.customButtons"
                  :key="index"
                  @click="async () => { if (btn.action) await btn.action(); alertStore.dismiss() }"
                  :class="[
                    'w-full py-4 rounded-2xl text-xs font-black uppercase tracking-[0.1em] transition-all shadow-md hover:scale-[1.02] active:scale-95',
                    btn.class || icons[alertStore.state.type].btn
                  ]"
                >
                  {{ btn.text }}
                </button>
              </div>

              <!-- Default Action Button (if no custom buttons) -->
              <button 
                v-else
                @click="alertStore.confirm"
                :class="[
                  'w-full py-4 rounded-2xl text-white text-xs font-black uppercase tracking-[0.2em] transition-all shadow-xl hover:scale-[1.02] active:scale-95',
                  icons[alertStore.state.type].btn
                ]"
              >
                {{ alertStore.state.confirmText }}
              </button>

              <!-- Optional Cancel -->
              <button 
                v-if="alertStore.state.onCancel || alertStore.state.cancelText"
                @click="alertStore.close"
                class="w-full py-2 text-[11px] font-black text-gray-300 uppercase tracking-widest hover:text-red-500 transition-colors"
              >
                {{ alertStore.state.cancelText }}
              </button>
            </div>

            <!-- Header Close (Optional) -->
            <button 
              @click="alertStore.dismiss"
              class="absolute top-6 right-6 p-2 text-gray-200 hover:text-primary transition-colors hover:rotate-90 duration-300"
            >
              <X class="w-5 h-5" />
            </button>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>
