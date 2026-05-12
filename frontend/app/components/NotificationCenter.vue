<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Bell, Check, CheckCheck, Inbox, AlertCircle, AlertTriangle, Info, CheckCircle2, ChevronRight, Loader2 } from 'lucide-vue-next'
import { useNotificationStore } from '~/stores/notification'
import { storeToRefs } from 'pinia'

const notificationStore = useNotificationStore()
const { notifications, unreadCount, loading } = storeToRefs(notificationStore)

const isOpen = ref(false)

const getTypeIcon = (type: string) => {
  switch (type) {
    case 'low_stock': return AlertTriangle
    case 'approval': return AlertCircle
    case 'transfer': return Info
    case 'success': return CheckCircle2
    case 'error': return AlertCircle
    case 'warning': return AlertTriangle
    default: return Info
  }
}

const getTypeColor = (type: string) => {
  switch (type) {
    case 'low_stock': return 'text-amber-500 bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800'
    case 'approval': return 'text-blue-500 bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800'
    case 'transfer': return 'text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 border-indigo-100 dark:border-indigo-800'
    case 'success': return 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800'
    case 'error': return 'text-rose-500 bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-800'
    case 'warning': return 'text-amber-500 bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800'
    default: return 'text-slate-500 bg-slate-50 dark:bg-slate-900/20 border-slate-100 dark:border-slate-800'
  }
}

const formatDate = (date: string) => {
  const d = new Date(date)
  return d.toLocaleString('lo-LA', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const handleMarkAsRead = async (id: number) => {
  await notificationStore.markAsRead(id)
}

const handleMarkAllAsRead = async () => {
  await notificationStore.markAllAsRead()
}

const notificationRef = ref<HTMLElement | null>(null)

const handleClickOutside = (event: MouseEvent) => {
  if (notificationRef.value && !notificationRef.value.contains(event.target as Node)) {
    isOpen.value = false
  }
}

onMounted(() => {
  notificationStore.fetchNotifications()
  window.addEventListener('click', handleClickOutside)
  // Refresh every 2 minutes
  setInterval(() => {
    notificationStore.fetchNotifications()
  }, 120000)
})

import { onUnmounted } from 'vue'
onUnmounted(() => {
  window.removeEventListener('click', handleClickOutside)
})
</script>

<template>
  <div ref="notificationRef" class="relative">
    <button 
      @click="isOpen = !isOpen"
      class="relative p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-500 dark:text-gray-400 hover:bg-primary dark:hover:bg-primary hover:text-white rounded-xl transition-all shadow-sm hover:shadow-md active:scale-95 group"
    >
      <Bell class="w-5 h-5 transition-transform group-hover:rotate-12" />
      <span 
        v-if="unreadCount > 0"
        class="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-black border-2 border-white dark:border-slate-900 rounded-full flex items-center justify-center animate-bounce shadow-sm"
      >
        {{ unreadCount > 9 ? '9+' : unreadCount }}
      </span>
    </button>

    <!-- Dropdown Menu -->
    <div 
      v-if="isOpen"
      class="absolute right-0 mt-4 w-[400px] bg-white dark:bg-slate-900 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.15)] border border-gray-100 dark:border-slate-800 overflow-hidden z-50 animate-in fade-in slide-in-from-top-4 duration-300"
    >
      <!-- Header -->
      <div class="p-6 bg-gray-50/50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h3 class="text-sm font-black text-primary dark:text-white uppercase tracking-widest flex items-center gap-2">
            ແຈ້ງເຕືອນ
            <span v-if="unreadCount > 0" class="px-2 py-0.5 bg-rose-500 text-white text-[9px] rounded-full animate-pulse">{{ unreadCount }} ໃໝ່</span>
          </h3>
          <p class="text-[10px] text-gray-400 font-medium italic mt-0.5">ລາຍການເຄື່ອນໄຫວລ່າສຸດໃນລະບົບ</p>
        </div>
        <button 
          v-if="unreadCount > 0"
          @click="handleMarkAllAsRead"
          class="text-[10px] font-black text-accent hover:underline uppercase tracking-widest flex items-center gap-1.5 transition-all"
        >
          <CheckCheck class="w-3 h-3" />
          ອ່ານທັງໝົດ
        </button>
      </div>

      <!-- Content -->
      <div class="max-h-[500px] overflow-y-auto custom-scrollbar p-2">
        <template v-if="notifications.length > 0">
          <div 
            v-for="item in notifications" 
            :key="item.id"
            class="relative group"
          >
            <div 
              @click="handleMarkAsRead(item.id); isOpen = false; if(item.link) navigateTo(item.link)"
              :class="[
                'flex gap-4 p-4 rounded-2xl cursor-pointer transition-all border border-transparent',
                item.isRead ? 'opacity-60 grayscale-[0.5]' : 'bg-white dark:bg-slate-800 shadow-sm border-gray-100 dark:border-slate-700 hover:border-accent/30 hover:shadow-md'
              ]"
            >
              <!-- Icon -->
              <div 
                :class="[
                  'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-transform group-hover:scale-110 duration-500',
                  getTypeColor(item.type)
                ]"
              >
                <component :is="getTypeIcon(item.type)" class="w-5 h-5" />
              </div>

              <!-- Text -->
              <div class="flex-grow min-w-0">
                <div class="flex items-center justify-between mb-1">
                  <span class="text-[11px] font-black text-primary dark:text-white uppercase tracking-tight truncate">{{ item.title }}</span>
                  <span class="text-[9px] text-gray-400 font-medium whitespace-nowrap">{{ formatDate(item.createdAt) }}</span>
                </div>
                <p class="text-[11px] text-gray-500 dark:text-slate-400 line-clamp-2 leading-relaxed">{{ item.message }}</p>
              </div>

              <!-- Unread Dot -->
              <div v-if="!item.isRead" class="absolute top-4 right-4 w-1.5 h-1.5 bg-accent rounded-full"></div>
            </div>
          </div>
        </template>
        
        <div v-else-if="!loading" class="py-20 text-center">
          <div class="relative mb-4 flex justify-center">
             <div class="absolute inset-0 bg-gray-100 dark:bg-slate-800 blur-2xl rounded-full scale-150"></div>
             <Inbox class="w-12 h-12 text-gray-200 dark:text-slate-700 relative" />
          </div>
          <p class="text-[11px] font-black text-gray-300 dark:text-slate-600 uppercase tracking-[0.2em]">ບໍ່ມີການແຈ້ງເຕືອນໃໝ່</p>
        </div>

        <div v-if="loading" class="py-10 text-center flex flex-col items-center gap-3">
          <Loader2 class="w-6 h-6 text-accent animate-spin" />
          <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest animate-pulse">ກຳລັງໂຫຼດ...</span>
        </div>
      </div>

      <!-- Footer -->
      <div v-if="notifications.length > 0" class="p-4 bg-gray-50/30 dark:bg-slate-800/30 border-t border-gray-100 dark:border-slate-800 text-center">
        <button 
          @click="isOpen = false"
          class="text-[10px] font-black text-gray-400 hover:text-primary dark:hover:text-white uppercase tracking-[0.2em] transition-colors"
        >
          ປິດໜ້າຈໍ
        </button>
      </div>
    </div>

  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #e5e7eb; /* bg-gray-200 */
  border-radius: 9999px;
}
.dark .custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #334155; /* bg-slate-700 */
}
</style>
