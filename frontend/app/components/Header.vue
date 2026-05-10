<script setup lang="ts">
import { Search, Bell, UserCircle, LogOut, ChevronLeft, User, Settings, Shield, ChevronDown, Warehouse, Package, FileText, Inbox, Truck, FileOutput, Loader2 } from 'lucide-vue-next'
import { useUiStore } from '~/stores/ui'
import { useAuthStore } from '~/stores/auth'
import { useApiStore } from '~/stores/api'
import { ref, watch, computed } from 'vue'

const uiStore = useUiStore()
const authStore = useAuthStore()
const api = useApiStore()
const route = useRoute()

const isUserMenuOpen = ref(false)
const searchQuery = ref('')
const searchResults = ref<any[]>([])
const isSearching = ref(false)
const showResults = ref(false)
let searchTimer: any = null

const handleLogout = async () => {
  await authStore.logout()
  navigateTo('/login')
}

const performSearch = async () => {
  if (searchQuery.value.length < 2) {
    searchResults.value = []
    showResults.value = false
    return
  }

  isSearching.value = true
  showResults.value = true
  try {
    const res = await api.get(`/search?q=${encodeURIComponent(searchQuery.value)}`)
    searchResults.value = res.data?.data || res.data || []
  } catch (err) {
    console.error('Search error:', err)
  } finally {
    isSearching.value = false
  }
}

watch(searchQuery, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(performSearch, 500)
})

// Grouped results
const groupedResults = computed(() => {
  return searchResults.value.reduce((acc: Record<string, any[]>, item) => {
    const type = item.type || 'ອື່ນໆ'
    if (!acc[type]) {
      acc[type] = []
    }
    acc[type]!.push(item) // Use non-null assertion or safer access
    return acc
  }, {})
})

const getCategoryIcon = (type: string) => {
  switch (type) {
    case 'ວັດສະດຸ': return Package
    case 'ໃບສັ່ງຊື້ (PO)': return FileText
    case 'ໃບຮັບເຄື່ອງ (GRN)': return Inbox
    case 'ໃບຮ້ອງຂໍ (MR)': return Truck
    case 'ໃບເບີກເຄື່ອງ (GIN)': return FileOutput
    default: return Search
  }
}

const handleResultClick = (result: any) => {
  // Use the specific searchKey (name or document number) for filtering on the target page
  const finalSearch = result.searchKey || result.title
  let url = result.url

  // Append search query to the target URL
  if (url.includes('?')) {
    url += `&search=${encodeURIComponent(finalSearch)}`
  } else {
    url += `?search=${encodeURIComponent(finalSearch)}`
  }
  
  navigateTo(url)
  showResults.value = false
  searchQuery.value = ''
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
        <Search v-if="!isSearching" class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-accent transition-colors" />
        <Loader2 v-else class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-accent animate-spin" />
        
        <input 
          v-model="searchQuery"
          @focus="showResults = searchQuery.length >= 2"
          type="text" 
          placeholder="ຄົ້ນຫາວັດສະດຸ, ເລກທີໃບເບີກ, ສັ່ງຊື້..."
          class="w-full bg-gray-100 dark:bg-slate-800 border-none rounded-2xl py-3 pl-12 pr-4 focus:ring-2 focus:ring-accent/20 focus:bg-white dark:focus:bg-slate-700 transition-all outline-none text-sm dark:text-white font-lao"
        >

        <!-- Search Results Dropdown -->
        <div 
          v-if="showResults"
          class="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-gray-100 dark:border-slate-800 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200"
        >
           <div v-if="searchResults.length > 0" class="max-h-[450px] overflow-y-auto p-2">
              <div v-for="(groupItems, type) in groupedResults" :key="type" class="mb-4 last:mb-0">
                 <!-- Category Header -->
                 <div class="px-3 py-2 flex items-center gap-2 mb-1">
                    <component :is="getCategoryIcon(type as string)" class="w-3 h-3 text-slate-400" />
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{{ type }}</span>
                 </div>

                 <div v-for="(result, idx) in groupItems" :key="idx" 
                    @click="handleResultClick(result)"
                    class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors group/item"
                 >
                    <div class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 group-hover/item:bg-accent group-hover/item:text-slate-900 transition-all">
                       <component :is="getCategoryIcon(result.type)" class="w-4 h-4" />
                    </div>
                    <div class="flex flex-col min-w-0">
                       <span class="text-[11px] font-black text-slate-900 dark:text-white truncate uppercase tracking-tight">{{ result.title }}</span>
                    </div>
                 </div>
              </div>
           </div>
           <div v-else-if="!isSearching" class="p-10 text-center">
              <Search class="w-8 h-8 text-slate-200 mx-auto mb-2" />
              <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest italic font-lao">ບໍ່ພົບຂໍ້ມູນທີ່ທ່ານຄົ້ນຫາ</p>
           </div>
           
           <div v-if="searchResults.length > 0" class="p-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 text-center">
              <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">ສະແດງທັງໝົດ {{ searchResults.length }} ລາຍການ</span>
           </div>
        </div>

        <!-- Overlay to close results -->
        <div v-if="showResults" @click="showResults = false" class="fixed inset-0 z-40"></div>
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
            <NuxtLink 
              to="/profile"
              @click="isUserMenuOpen = false"
              class="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors group"
            >
              <div class="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-500 rounded-lg group-hover:bg-blue-500 group-hover:text-white transition-colors">
                <User class="w-4 h-4" />
              </div>
              <span class="text-xs font-bold text-gray-600 dark:text-gray-300">ຂໍ້ມູນສ່ວນຕົວ (Profile)</span>
            </NuxtLink>

            <div class="my-1 border-b border-gray-50 dark:border-slate-800"></div>

            <!-- Logout Button -->
            <button 
              @click="handleLogout"
              class="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-red-50 transition-colors group text-red-500"
            >
              <div class="p-2 bg-red-50 text-red-500 rounded-lg group-hover:bg-red-500 group-hover:text-white transition-colors">
                <LogOut class="w-4 h-4" />
              </div>
              <span class="text-xs font-black uppercase tracking-widest">ອອກຈາກລະບົບ (Logout)</span>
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
