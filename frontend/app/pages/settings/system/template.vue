<script setup lang="ts">
import { 
  Palette, 
  Layout, 
  Circle, 
  Check, 
  Moon, 
  Sun, 
  Monitor, 
  Square,
  Box,
  LayoutGrid,
  Save,
  Type,
  Layers,
  RefreshCcw
} from 'lucide-vue-next'
import { useUiStore } from '../../../stores/ui'
import { storeToRefs } from 'pinia'

definePageMeta({ 
  layout: 'default',
  permission: 'system.view'
})

const uiStore = useUiStore()
const { themeSettings } = storeToRefs(uiStore)

const colorOptions = [
  { name: 'ສີຟ້າອ່ອນ', value: 'cyan', bg: 'bg-[#00dc82]' },
  { name: 'ສີຟ້າ', value: 'blue', bg: 'bg-[#3b82f6]' },
  { name: 'ສີຂຽວມໍລະກົດ', value: 'emerald', bg: 'bg-[#10b981]' },
  { name: 'ສີຄາມ', value: 'indigo', bg: 'bg-[#6366f1]' },
  { name: 'ສີກຸຫຼາບ', value: 'rose', bg: 'bg-[#f43f5e]' },
  { name: 'ສີເຫຼືອງອໍາພັນ', value: 'amber', bg: 'bg-[#f59e0b]' },
  { name: 'ສີມ່ວງ', value: 'violet', bg: 'bg-[#8b5cf6]' },
  { name: 'ສີສົ້ມ', value: 'orange', bg: 'bg-[#f97316]' },
  { name: 'ສີເທົາເຂັ້ມ', value: 'slate', bg: 'bg-[#64748b]' },
]

const radiusOptions = [
  { name: 'ບໍ່ມີ', value: 'none', icon: Square },
  { name: 'ນ້ອຍ', value: 'sm', icon: Box },
  { name: 'ກາງ', value: 'md', icon: Box },
  { name: 'ໃຫຍ່', value: 'lg', icon: Box },
  { name: 'ໃຫຍ່ພິເສດ', value: 'xl', icon: Box },
  { name: '2XL', value: '2xl', icon: Box },
  { name: 'ມົນ', value: 'full', icon: Circle },
]

const sidebarThemes = [
  { name: 'ຂາວ', value: 'light', bg: 'bg-white' },
  { name: 'ມືດ', value: 'dark', bg: 'bg-slate-900' },
  { name: 'ສີຫຼັກ', value: 'primary', bg: 'bg-primary' },
  { name: 'ສີຄາມ', value: 'indigo', bg: 'bg-indigo-900' },
  { name: 'ສີຂຽວ', value: 'emerald', bg: 'bg-emerald-900' },
  { name: 'ສີແດງ', value: 'rose', bg: 'bg-rose-900' },
  { name: 'ສີເຫຼືອງ', value: 'amber', bg: 'bg-amber-900' },
  { name: 'ສີເທົາ', value: 'slate-800', bg: 'bg-slate-800' },
  { name: 'ສີກົມ', value: 'navy', bg: 'bg-[#001e26]' },
  { name: 'ສີເທົາອ່ອນ', value: 'gray', bg: 'bg-gray-100' },
]

const sidebarModes = [
  { name: 'ເຕັມ', value: 'full', icon: Layout },
  { name: 'ໄອຄອນ', value: 'icon', icon: LayoutGrid },
  { name: 'ດ້ານເທິງ', value: 'top', icon: Monitor },
]

const fontWeightOptions = [
  { name: 'ບາງ', value: 'light' },
  { name: 'ປົກກະຕິ', value: 'normal' },
  { name: 'ປານກາງ', value: 'medium' },
  { name: 'ເຄິ່ງເຂັ້ມ', value: 'semibold' },
  { name: 'ເຂັ້ມ', value: 'bold' },
]

const borderIntensityOptions = [
  { name: 'ບາງພິເສດ', value: 'low' },
  { name: 'ປົກກະຕິ', value: 'medium' },
  { name: 'ເຂັ້ມ', value: 'high' },
]

const updateSetting = (key: string, value: any) => {
  uiStore.updateThemeSettings({ [key]: value })
}
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <Palette class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ປັບແຕ່ງ Template (UI Settings)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ປັບແຕ່ງໂທນສີ ແລະ ຮູບແບບການສະແດງຜົນຂອງລະບົບ</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button @click="uiStore.resetThemeSettings" class="p-3 text-gray-300 hover:text-primary transition-all hover:rotate-180 duration-500 rounded-xl hover:bg-primary/5 border border-gray-100 bg-white shadow-sm">
          <RefreshCcw class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Main Content Cards -->
    <div class="space-y-6 mx-1">
      
      <!-- Color Theme -->
      <div class="card p-6 shadow-sm">
        <div class="flex items-center gap-3 mb-6">
          <div class="p-1.5 bg-primary/5 rounded-lg">
             <Palette class="w-4 h-4 text-primary" />
          </div>
          <h3 class="text-[10px] font-black text-primary uppercase tracking-[0.2em]">ໂທນສີຫຼັກ (Theme Color)</h3>
        </div>
        
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3">
          <button 
            v-for="color in colorOptions" 
            :key="color.value"
            @click="updateSetting('themeColor', color.value)"
            class="group flex flex-col items-center gap-2 p-3 rounded-xl border transition-all"
            :class="themeSettings.themeColor === color.value ? 'border-primary bg-primary/[0.02] shadow-sm' : 'border-gray-50 hover:border-gray-200'"
          >
            <div :class="[color.bg, 'w-10 h-10 rounded-xl shadow-inner flex items-center justify-center text-white transition-transform group-hover:scale-105 duration-300']">
              <Check v-if="themeSettings.themeColor === color.value" class="w-5 h-5" />
            </div>
            <span class="text-[9px] font-black uppercase tracking-tighter text-slate-500">{{ color.name }}</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Border Radius -->
        <div class="card p-6 shadow-sm">
          <div class="flex items-center gap-3 mb-6">
            <div class="p-1.5 bg-primary/5 rounded-lg">
               <Box class="w-4 h-4 text-primary" />
            </div>
            <h3 class="text-[10px] font-black text-primary uppercase tracking-[0.2em]">ຄວາມໂຄ້ງມົນ (Border Radius)</h3>
          </div>
          
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button 
              v-for="radius in radiusOptions" 
              :key="radius.value"
              @click="updateSetting('borderRadius', radius.value)"
              class="px-3 py-2.5 rounded-lg border text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-between group"
              :class="themeSettings.borderRadius === radius.value ? 'bg-primary text-white border-primary shadow-sm' : 'bg-gray-50/30 text-gray-400 border-gray-100 hover:border-gray-200'"
            >
              {{ radius.name }}
              <component :is="radius.icon" class="w-3 h-3 opacity-40 group-hover:opacity-100" />
            </button>
          </div>
        </div>

        <!-- Dark Mode -->
        <div class="card p-6 shadow-sm">
          <div class="flex items-center gap-3 mb-6">
            <div class="p-1.5 bg-primary/5 rounded-lg">
               <Monitor class="w-4 h-4 text-primary" />
            </div>
            <h3 class="text-[10px] font-black text-primary uppercase tracking-[0.2em]">ໂໝດກາງຄືນ (Display Mode)</h3>
          </div>
          
          <div class="grid grid-cols-2 gap-3">
            <button 
              @click="updateSetting('isDarkMode', false)"
              class="flex items-center gap-3 p-3 rounded-xl border transition-all"
              :class="!themeSettings.isDarkMode ? 'border-primary bg-primary/[0.02] shadow-sm' : 'border-gray-50 hover:border-gray-200 opacity-60'"
            >
              <div class="w-10 h-10 bg-white border border-gray-100 rounded-xl flex items-center justify-center shadow-sm">
                <Sun class="w-6 h-6 text-amber-500" />
              </div>
              <div class="text-left">
                <span class="block text-[10px] font-black uppercase tracking-widest">Light</span>
                <span class="text-[9px] text-gray-400 italic">ສະຫວ່າງ</span>
              </div>
            </button>
            
            <button 
              @click="updateSetting('isDarkMode', true)"
              class="flex items-center gap-3 p-3 rounded-xl border transition-all"
              :class="themeSettings.isDarkMode ? 'border-primary bg-primary/[0.02] shadow-sm' : 'border-gray-50 hover:border-gray-200 opacity-60'"
            >
              <div class="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center shadow-sm">
                <Moon class="w-6 h-6 text-blue-400" />
              </div>
              <div class="text-left">
                <span class="block text-[10px] font-black uppercase tracking-widest">Dark</span>
                <span class="text-[9px] text-gray-400 italic">ກາງຄືນ</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Font Weight -->
        <div class="card p-6 shadow-sm">
          <div class="flex items-center gap-3 mb-6">
            <div class="p-1.5 bg-primary/5 rounded-lg">
               <Type class="w-4 h-4 text-primary" />
            </div>
            <h3 class="text-[10px] font-black text-primary uppercase tracking-[0.2em]">ຕົວອັກສອນ (Font Weight)</h3>
          </div>
          
          <div class="grid grid-cols-3 sm:grid-cols-5 gap-2">
            <button 
              v-for="weight in fontWeightOptions" 
              :key="weight.value"
              @click="updateSetting('fontWeight', weight.value)"
              class="px-2 py-2.5 rounded-lg border text-[9px] font-black uppercase tracking-widest transition-all flex items-center justify-center text-center"
              :class="themeSettings.fontWeight === weight.value ? 'bg-primary text-white border-primary shadow-sm' : 'bg-gray-50/30 text-gray-400 border-gray-100 hover:border-gray-200'"
            >
              {{ weight.name }}
            </button>
          </div>
        </div>

        <!-- Border Intensity -->
        <div class="card p-6 shadow-sm">
          <div class="flex items-center gap-3 mb-6">
            <div class="p-1.5 bg-primary/5 rounded-lg">
               <Layers class="w-4 h-4 text-primary" />
            </div>
            <h3 class="text-[10px] font-black text-primary uppercase tracking-[0.2em]">ເສັ້ນຂອບ (Border Intensity)</h3>
          </div>
          
          <div class="grid grid-cols-3 gap-2">
            <button 
              v-for="intensity in borderIntensityOptions" 
              :key="intensity.value"
              @click="updateSetting('borderIntensity', intensity.value)"
              class="px-3 py-2.5 rounded-lg border text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center"
              :class="themeSettings.borderIntensity === intensity.value ? 'bg-primary text-white border-primary shadow-sm' : 'bg-gray-50/30 text-gray-400 border-gray-100 hover:border-gray-200'"
            >
              {{ intensity.name }}
            </button>
          </div>
        </div>
      </div>

      <!-- Sidebar Settings -->
      <div class="card p-6 shadow-sm">
        <div class="flex items-center gap-3 mb-6">
          <div class="p-1.5 bg-primary/5 rounded-lg">
             <Layout class="w-4 h-4 text-primary" />
          </div>
          <h3 class="text-[10px] font-black text-primary uppercase tracking-[0.2em]">ແຖບຂ້າງ (Sidebar)</h3>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-10">
          <div>
            <p class="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-4 ml-1 italic">Display Mode</p>
            <div class="grid grid-cols-3 gap-3">
              <button 
                v-for="mode in sidebarModes" 
                :key="mode.value"
                @click="updateSetting('sidebarMode', mode.value)"
                class="flex flex-col items-center gap-3 p-4 rounded-xl border transition-all"
                :class="themeSettings.sidebarMode === mode.value ? 'border-primary bg-primary/[0.02] shadow-sm' : 'border-gray-50 hover:border-gray-200'"
              >
                <component :is="mode.icon" class="w-6 h-6" :class="themeSettings.sidebarMode === mode.value ? 'text-primary' : 'text-gray-300'" />
                <span class="text-[10px] font-black uppercase tracking-widest text-slate-500">{{ mode.name }}</span>
              </button>
            </div>
          </div>

          <div>
             <p class="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-4 ml-1 italic">Sidebar Theme</p>
             <div class="grid grid-cols-5 gap-3">
                <div 
                  v-for="theme in sidebarThemes" 
                  :key="theme.value"
                  class="flex flex-col items-center gap-1.5"
                >
                  <button 
                    @click="updateSetting('sidebarTheme', theme.value)"
                    class="group relative w-full aspect-square rounded-xl border-2 transition-all p-1"
                    :class="themeSettings.sidebarTheme === theme.value ? 'border-primary shadow-sm' : 'border-gray-50 hover:border-gray-200'"
                  >
                    <div :class="[theme.bg, 'w-full h-full rounded-lg shadow-inner flex items-center justify-center border border-black/5']">
                      <Check v-if="themeSettings.sidebarTheme === theme.value" :class="theme.value === 'light' || theme.value === 'gray' ? 'text-primary' : 'text-white'" class="w-4 h-4" />
                    </div>
                  </button>
                </div>
             </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>
