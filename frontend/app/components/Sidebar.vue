<script setup lang="ts">
import { 
  ChevronLeft,
  ChevronDown,
  Warehouse
} from 'lucide-vue-next'
import { useRoute } from 'vue-router'
import { ref, computed, watch, onMounted } from 'vue'

import { useUiStore } from '~/stores/ui'
import { storeToRefs } from 'pinia'
import { menuGroups } from '~/constants/menu'
import { usePermission } from '~/composables/usePermission'

const route = useRoute()
const uiStore = useUiStore()
const { can } = usePermission()
const { isSidebarCollapsed: isCollapsed, themeSettings } = storeToRefs(uiStore)
const openSubmenus = ref<string[]>([])

// Filtered menu based on permissions
const filteredMenuGroups = computed(() => {
  return menuGroups.map(group => {
    const items = group.items.filter(item => {
      // Check normal item
      if (!item.children) {
        return !item.permission || can(item.permission)
      }
      
      // Check item with children (Dropdown)
      // Show if at least one child is accessible
      const visibleChildren = item.children.filter((child: any) => !child.permission || can(child.permission))
      return visibleChildren.length > 0
    }).map(item => {
       // If it has children, we need to return the version with filtered children
       if (item.children) {
         const visibleChildren = item.children.filter((child: any) => !child.permission || can(child.permission))
         return { ...item, children: visibleChildren }
       }
       return item
    })

    return { ...group, items }
  }).filter(group => group.items.length > 0)
})

// Auto-expand based on route
const checkActiveSubmenu = () => {
  filteredMenuGroups.value.forEach(group => {
    group.items.forEach((item: any) => {
      if (item.children) {
        const hasActiveChild = item.children.some((child: any) => route.path === child.path)
        if (hasActiveChild && !openSubmenus.value.includes(item.name)) {
          openSubmenus.value.push(item.name)
        }
      }
    })
  })
}

onMounted(() => {
  checkActiveSubmenu()
})

watch(() => route.path, () => {
  checkActiveSubmenu()
})

const toggleSubmenu = (title: string) => {
  // If sidebar is collapsed, expand it first
  if (isCollapsed.value) {
    uiStore.setSidebarCollapsed(false)
    // Small delay to allow sidebar to expand before opening submenu
    setTimeout(() => {
      if (!openSubmenus.value.includes(title)) {
        openSubmenus.value.push(title)
      }
    }, 100)
    return
  }

  const index = openSubmenus.value.indexOf(title)
  if (index > -1) {
    openSubmenus.value.splice(index, 1)
  } else {
    openSubmenus.value.push(title)
  }
}

const isSubmenuOpen = (title: string) => openSubmenus.value.includes(title)

// Theme Management
const isLight = computed(() => ['light', 'gray'].includes(themeSettings.value.sidebarTheme))
const isDark = computed(() => ['dark', 'slate-800', 'navy', 'primary', 'indigo', 'emerald', 'rose', 'amber'].includes(themeSettings.value.sidebarTheme))

const sidebarClasses = computed(() => {
  const base = 'h-screen transition-all duration-300 flex flex-col sticky top-0 shrink-0 border-r shadow-2xl z-20'
  const width = isCollapsed.value ? 'w-20' : 'w-72'
  
  const themes: Record<string, string> = {
    'light': 'bg-white border-gray-100 text-slate-600',
    'gray': 'bg-gray-100 border-gray-200 text-slate-600',
    'dark': 'bg-slate-900 border-white/5 text-white',
    'slate-800': 'bg-slate-800 border-white/5 text-white',
    'navy': 'bg-[#001e26] border-white/5 text-white',
    'primary': 'bg-primary border-white/5 text-white',
    'indigo': 'bg-indigo-900 border-white/5 text-white',
    'emerald': 'bg-emerald-900 border-white/5 text-white',
    'rose': 'bg-rose-900 border-white/5 text-white',
    'amber': 'bg-amber-900 border-white/5 text-white'
  }
  
  const themeClass = themes[themeSettings.value.sidebarTheme] || themes['primary']
  return `${base} ${width} ${themeClass}`
})

const textMuted = computed(() => isLight.value ? 'text-slate-400' : 'text-white/30')
const itemHover = computed(() => isLight.value ? 'hover:bg-slate-100/80 hover:text-primary' : 'hover:bg-white/10 hover:text-white')
const borderClass = computed(() => isLight.value ? 'border-gray-100' : 'border-white/5')
const activeBg = computed(() => isLight.value ? 'bg-primary/10 text-primary' : 'bg-white/10 text-accent')
</script>

<template>
  <aside :class="sidebarClasses">
    <!-- Logo Section -->
    <div :class="['p-6 flex items-center gap-3 border-b h-20 shrink-0 overflow-hidden', borderClass]">
      <div class="w-10 h-10 bg-accent rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-accent/20">
        <Warehouse class="text-slate-900 w-6 h-6" />
      </div>
      <div v-if="!isCollapsed" class="overflow-hidden whitespace-nowrap">
        <h1 :class="['font-black text-lg leading-tight uppercase tracking-tighter', isLight ? 'text-primary' : 'text-white']">IWMS Pro</h1>
        <p class="text-[9px] text-accent font-black uppercase tracking-widest bg-accent/10 px-2 py-0.5 rounded-full inline-block">Enterprise</p>
      </div>
    </div>

    <!-- Navigation -->
    <nav class="flex-grow p-4 space-y-6 overflow-y-auto custom-scrollbar overflow-x-hidden">
      <div v-for="group in filteredMenuGroups" :key="group.header">
        <p v-if="!isCollapsed" :class="['text-[10px] font-black uppercase tracking-[0.2em] mb-4 ml-2', textMuted]">
          {{ group.header }}
        </p>
        <div class="space-y-1">
          <div v-for="item in group.items" :key="item.name">
            <!-- Normal Item -->
            <NuxtLink 
              v-if="!('children' in item)"
              :to="item.path"
              :class="['flex items-center gap-4 p-3 rounded-xl transition-all group relative overflow-hidden font-bold text-xs tracking-wide', itemHover]"
              :active-class="activeBg + ' active-link'"
            >
              <!-- Active Indicator Bar -->
              <div class="active-indicator absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-accent rounded-r-full opacity-0 transition-all duration-300"></div>
              
              <component :is="item.icon" class="w-5 h-5 shrink-0 group-hover:scale-110 transition-transform active-icon" />
              <span v-if="!isCollapsed" class="whitespace-nowrap truncate active-text">{{ item.name }}</span>
            </NuxtLink>

            <!-- Item with Children -->
            <div v-else class="space-y-1">
              <button 
                @click="toggleSubmenu(item.name)"
                :class="[
                  'w-full flex items-center gap-4 p-3 rounded-xl transition-all group relative text-left font-bold text-xs tracking-wide',
                  isSubmenuOpen(item.name) ? activeBg : (isLight ? 'text-slate-600 hover:bg-slate-100/80' : 'text-white/70 hover:bg-white/5 hover:text-white')
                ]"
              >
                <component :is="item.icon" class="w-5 h-5 shrink-0 group-hover:scale-110 transition-transform" />
                <span v-if="!isCollapsed" class="flex-grow truncate">{{ item.name }}</span>
                <ChevronDown 
                  v-if="!isCollapsed" 
                  :class="['w-4 h-4 transition-transform duration-300 opacity-50 group-hover:opacity-100', isSubmenuOpen(item.name) ? 'rotate-180 opacity-100' : '']" 
                />
              </button>
              
              <!-- Submenu List -->
              <div 
                v-if="!isCollapsed && isSubmenuOpen(item.name)" 
                :class="['ml-6 pl-4 border-l space-y-1 py-1', borderClass]"
              >
                <NuxtLink 
                  v-for="child in (item as any).children" 
                  :key="child.path"
                  :to="child.path"
                  :class="['flex items-center gap-3 p-2.5 rounded-lg transition-all text-[11px] font-bold truncate group/child', isLight ? 'text-slate-400 hover:bg-slate-50 hover:text-primary' : 'text-white/50 hover:bg-white/5 hover:text-white']"
                  active-class="active-child"
                >
                  <div class="w-1 h-1 rounded-full bg-current opacity-40 group-hover/child:scale-150 transition-transform"></div>
                  <span>{{ child.name }}</span>
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>

    <!-- Sidebar Footer -->
    <div :class="['h-4 border-t mx-4', borderClass]"></div>
  </aside>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

.active-link {
  background: rgba(255, 255, 255, 0.12) !important;
  box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.05);
}
.active-link .active-indicator {
  opacity: 1;
  left: 0;
  height: 24px;
}
.active-link .active-icon {
  color: var(--accent-color); /* Dynamic accent */
  transform: scale(1.1);
}
.active-link .active-text {
  color: inherit;
  font-weight: 800;
}
.active-child {
  color: var(--accent-color) !important;
  font-weight: 800 !important;
  background: rgba(255, 255, 255, 0.08);
}
.active-child div {
  transform: scale(1.5);
  opacity: 1 !important;
  background-color: var(--accent-color) !important;
}
</style>
