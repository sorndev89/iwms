<script setup lang="ts">
import { Search, Bell, UserCircle, LogOut, ChevronLeft, User, Settings, Shield, ChevronDown, Warehouse } from 'lucide-vue-next'
import { useUiStore } from '~/stores/ui'
import { useAuthStore } from '~/stores/auth'
import { ref } from 'vue'

const uiStore = useUiStore()
const authStore = useAuthStore()
const isUserMenuOpen = ref(false)

const handleLogout = async () => {
  await authStore.logout()
  navigateTo('/login')
}
</script>

<template>
  <header class="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-border dark:border-slate-800 sticky top-0 z-30 flex items-center justify-between px-8 h-20 shrink-0">
    <div class="flex items-center gap-4">
      <!-- Sidebar Toggle (Hide if TOP mode) -->
      <button 
        v-if="uiStore.themeSettings.sidebarMode !== 'top'"
        @click="uiStore.toggleSidebar()"
        class="p-2.5 bg-gray-50 dark:bg-slate-800 text-gray-500 dark:text-gray-400 hover:bg-primary dark:hover:bg-primary hover:text-white rounded-xl transition-all shadow-sm hover:shadow-md active:scale-95 group"
      >
        <ChevronLeft :class="['w-5 h-5 transition-transform duration-500', uiStore.isSidebarCollapsed ? 'rotate-180' : '']" />
      </button>

      <!-- Logo (Only in TOP mode) -->
      <div v-else class="flex items-center gap-3 pr-4 border-r border-gray-100 dark:border-slate-800">
        <div class="w-10 h-10 bg-accent rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-accent/20">
          <Warehouse class="text-slate-900 w-6 h-6" />
        </div>
        <div class="overflow-hidden whitespace-nowrap">
          <h1 class="font-black text-lg text-primary dark:text-white leading-tight uppercase tracking-tighter">IWMS Pro</h1>
          <p class="text-[9px] text-accent font-black uppercase tracking-widest bg-accent/10 px-1.5 py-0.5 rounded-full inline-block">Enterprise</p>
        </div>
      </div>

      <!-- Search Bar -->
      <div class="relative w-96 group">
      <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-accent transition-colors" />
      <input 
        type="text" 
        placeholder="ຄົ້ນຫາຂໍ້ມູນ..."
        class="w-full bg-gray-100 dark:bg-slate-800 border-none rounded-2xl py-3 pl-12 pr-4 focus:ring-2 focus:ring-accent/20 focus:bg-white dark:focus:bg-slate-700 transition-all outline-none text-sm dark:text-white"
      >
    </div>
  </div>

    <!-- Actions -->
    <div class="flex items-center gap-6">
      <!-- Notifications -->
      <button class="relative p-2 text-gray-500 hover:text-primary transition-colors">
        <Bell class="w-6 h-6" />
        <span class="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full"></span>
      </button>

      <!-- User Profile Dropdown -->
      <div class="relative group">
        <button 
          @click="isUserMenuOpen = !isUserMenuOpen"
          :class="[
            'flex items-center gap-3 pl-6 border-l border-border h-10 transition-all hover:opacity-80',
            isUserMenuOpen ? 'opacity-80' : ''
          ]"
        >
          <div class="text-right hidden sm:block">
            <p class="text-sm font-bold text-primary dark:text-white">{{ authStore.user?.username || 'User' }}</p>
            <p class="text-[11px] text-gray-500 font-medium uppercase tracking-wider">{{ authStore.user?.role?.name || 'Staff' }}</p>
          </div>
          <div class="w-10 h-10 bg-primary/5 dark:bg-white/5 rounded-xl border border-primary/10 dark:border-white/10 flex items-center justify-center overflow-hidden relative group-hover:border-primary/20 transition-all">
            <UserCircle class="w-7 h-7 text-primary/40 dark:text-white/40" />
            <div class="absolute bottom-0 right-0 w-2.5 h-2.5 bg-accent border-2 border-white dark:border-slate-900 rounded-full"></div>
          </div>
          <ChevronDown :class="['w-4 h-4 text-gray-400 transition-transform duration-300', isUserMenuOpen ? 'rotate-180' : '']" />
        </button>

        <!-- Dropdown Menu -->
        <div 
          v-if="isUserMenuOpen"
          class="absolute right-0 mt-3 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-gray-100 dark:border-slate-800 overflow-hidden z-50 animate-in fade-in slide-in-from-top-4 duration-200"
        >
          <!-- User Info Header -->
          <div class="p-5 bg-gray-50/50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-800">
            <p class="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Signed in as</p>
            <p class="text-sm font-bold text-primary dark:text-white truncate">{{ authStore.user?.email || 'admin@nampapa.com' }}</p>
          </div>

          <!-- Menu Items -->
          <div class="p-2">
            <button class="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors group">
              <div class="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-500 rounded-lg group-hover:bg-blue-500 group-hover:text-white transition-colors">
                <User class="w-4 h-4" />
              </div>
              <span class="text-xs font-bold text-gray-600 dark:text-gray-300">ຂໍ້ມູນສ່ວນຕົວ</span>
            </button>
            <button class="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors group">
              <div class="p-2 bg-purple-50 dark:bg-purple-900/30 text-purple-500 rounded-lg group-hover:bg-purple-500 group-hover:text-white transition-colors">
                <Settings class="w-4 h-4" />
              </div>
              <span class="text-xs font-bold text-gray-600 dark:text-gray-300">ຕັ້ງຄ່າບັນຊີ</span>
            </button>
            <button class="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors group border-b border-gray-50 dark:border-slate-800 mb-1 pb-4">
              <div class="p-2 bg-orange-50 dark:bg-orange-900/30 text-orange-500 rounded-lg group-hover:bg-orange-500 group-hover:text-white transition-colors">
                <Shield class="w-4 h-4" />
              </div>
              <span class="text-xs font-bold text-gray-600 dark:text-gray-300">ຄວາມປອດໄພ</span>
            </button>

            <!-- Logout Button -->
            <button 
              @click="handleLogout"
              class="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-red-50 transition-colors group text-red-500"
            >
              <div class="p-2 bg-red-50 text-red-500 rounded-lg group-hover:bg-red-500 group-hover:text-white transition-colors">
                <LogOut class="w-4 h-4" />
              </div>
              <span class="text-xs font-black uppercase tracking-widest">ອອກຈາກລະບົບ</span>
            </button>
          </div>
        </div>

        <!-- Click Outside Overlay -->
        <div 
          v-if="isUserMenuOpen" 
          @click="isUserMenuOpen = false"
          class="fixed inset-0 z-40"
        ></div>
      </div>
    </div>
  </header>
</template>
