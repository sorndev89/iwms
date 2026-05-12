<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { ChevronDown, Warehouse } from 'lucide-vue-next'
import { menuGroups } from '~/constants/menu'
import { useUiStore } from '~/stores/ui'

const uiStore = useUiStore()
const { can } = usePermission()
const activeSubmenu = ref<string | null>(null)
const dropdownPosition = ref({ top: 0, left: 0 })
const activeBtnRef = ref<HTMLElement | null>(null)

// Filtered menu based on permissions
const filteredMenuGroups = computed(() => {
  return menuGroups.map(group => {
    const items = group.items.filter(item => {
      if (!item.children) {
        return !item.permission || can(item.permission)
      }
      const visibleChildren = item.children.filter((child: any) => !child.permission || can(child.permission))
      return visibleChildren.length > 0
    }).map(item => {
       if (item.children) {
         const visibleChildren = item.children.filter((child: any) => !child.permission || can(child.permission))
         return { ...item, children: visibleChildren }
       }
       return item
    })
    return { ...group, items }
  }).filter(group => group.items.length > 0)
})

const toggleSubmenu = (event: MouseEvent, title: string) => {
  if (activeSubmenu.value === title) {
    activeSubmenu.value = null
    activeBtnRef.value = null
  } else {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    dropdownPosition.value = {
      top: rect.bottom + window.scrollY + 4,
      left: rect.left + window.scrollX
    }
    activeSubmenu.value = title
    activeBtnRef.value = event.currentTarget as HTMLElement
  }
}

// Close on scroll or resize to keep position accurate (or just close it)
const handleScrollResize = () => {
  activeSubmenu.value = null
}

onMounted(() => {
  window.addEventListener('scroll', handleScrollResize)
  window.addEventListener('resize', handleScrollResize)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScrollResize)
  window.removeEventListener('resize', handleScrollResize)
})
</script>

<template>
  <nav class="bg-primary text-white shadow-lg sticky top-20 z-40 border-t border-white/5 font-lao select-none">
    <div class="max-w-[1600px] mx-auto px-6 flex items-center gap-1 overflow-x-auto no-scrollbar flex-nowrap h-14">
      <div v-for="group in filteredMenuGroups" :key="group.header" class="flex items-center gap-1 shrink-0">
        <!-- Separator -->
        <div class="w-px h-6 bg-white/10 mx-2 hidden lg:block first:hidden"></div>
        
        <div v-for="item in group.items" :key="item.name" class="relative flex items-center">
          <!-- Normal Link -->
          <NuxtLink 
            v-if="!('children' in item)"
            :to="item.path"
            class="flex items-center gap-2.5 px-4 h-10 rounded-xl transition-all hover:bg-white/10 text-[11px] font-black uppercase tracking-widest whitespace-nowrap"
            active-class="bg-white/15 text-accent shadow-inner"
          >
            <component :is="item.icon" class="w-4 h-4" />
            {{ item.name }}
          </NuxtLink>

          <!-- Dropdown Link -->
          <div v-else class="relative flex items-center">
            <button 
              @click="(e) => toggleSubmenu(e, item.name)"
              class="flex items-center gap-2.5 px-4 h-10 rounded-xl transition-all hover:bg-white/10 text-[11px] font-black uppercase tracking-widest whitespace-nowrap"
              :class="activeSubmenu === item.name ? 'bg-white/15 text-accent' : 'text-white/80'"
            >
              <component :is="item.icon" class="w-4 h-4" />
              {{ item.name }}
              <ChevronDown class="w-3.5 h-3.5 opacity-50 transition-transform" :class="activeSubmenu === item.name ? 'rotate-180' : ''" />
            </button>

            <!-- Dropdown Menu (Teleported to body to avoid clipping) -->
            <Teleport to="body">
              <div 
                v-if="activeSubmenu === item.name"
                class="fixed z-[999] min-w-[220px] bg-white dark:bg-slate-900 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-gray-100 dark:border-slate-800 p-2 animate-in fade-in slide-in-from-top-2 duration-200 font-lao"
                :style="{ top: dropdownPosition.top + 'px', left: dropdownPosition.left + 'px' }"
              >
                <NuxtLink 
                  v-for="child in (item as any).children" 
                  :key="child.path"
                  :to="child.path"
                  @click="activeSubmenu = null"
                  class="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-600 dark:text-gray-300 transition-colors group/sub"
                  active-class="!bg-primary/5 !text-primary dark:!text-accent font-black"
                >
                  <div class="w-1.5 h-1.5 rounded-full bg-current opacity-40 group-hover/sub:scale-150 group-[.router-link-active]/sub:scale-150 group-[.router-link-active]/sub:opacity-100 transition-all"></div>
                  <span class="text-xs font-bold">{{ child.name }}</span>
                </NuxtLink>
              </div>
            </Teleport>
          </div>
        </div>
      </div>
    </div>

    <!-- Click Outside Overlay -->
    <div v-if="activeSubmenu" @click="activeSubmenu = null" class="fixed inset-0 z-40 bg-transparent"></div>
  </nav>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
