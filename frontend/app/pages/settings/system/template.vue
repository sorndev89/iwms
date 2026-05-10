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
  Layers
} from 'lucide-vue-next'
import { useUiStore } from '../../../stores/ui'
import { storeToRefs } from 'pinia'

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
  <div class="space-y-6 pb-20">
    <!-- Header -->
    <div class="flex items-center justify-between px-1">
      <div>
        <h1 class="text-xl font-black text-primary dark:text-white tracking-tight flex items-center gap-3">
          <Palette class="w-6 h-6 text-accent" />
          ປັບແຕ່ງ Template
        </h1>
        <p class="text-gray-400 text-xs mt-1 font-medium italic">ປັບແຕ່ງໂທນສີ, ຄວາມໂຄ້ງມົນ ແລະ ຮູບແບບການສະແດງຜົນຂອງລະບົບ</p>
      </div>
    </div>

    <!-- Main Content Cards -->
    <div class="grid grid-cols-1 gap-6">
      
      <!-- Color Theme -->
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-8 shadow-sm">
        <div class="flex items-center gap-3 mb-8">
          <div class="p-2 bg-primary/5 rounded-xl">
             <Palette class="w-5 h-5 text-primary dark:text-accent" />
          </div>
          <h3 class="text-sm font-black text-primary dark:text-white uppercase tracking-widest">ໂທນສີຫຼັກ</h3>
        </div>
        
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          <button 
            v-for="color in colorOptions" 
            :key="color.value"
            @click="updateSetting('themeColor', color.value)"
            class="group flex flex-col items-center gap-3 p-4 rounded-2xl border transition-all relative overflow-hidden"
            :class="themeSettings.themeColor === color.value ? 'border-primary bg-primary/[0.02] shadow-md shadow-primary/5' : 'border-gray-100 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700'"
          >
            <div :class="[color.bg, 'w-12 h-12 rounded-2xl shadow-inner flex items-center justify-center text-white transition-transform group-hover:scale-110 duration-500 relative z-10']">
              <Check v-if="themeSettings.themeColor === color.value" class="w-6 h-6" />
            </div>
            <span class="text-[11px] font-black uppercase tracking-widest relative z-10">{{ color.name }}</span>
            <div v-if="themeSettings.themeColor === color.value" class="absolute inset-0 bg-primary/5 animate-pulse"></div>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Border Radius -->
        <div class="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-8 shadow-sm">
          <div class="flex items-center gap-3 mb-8">
            <div class="p-2 bg-primary/5 rounded-xl">
               <Box class="w-5 h-5 text-primary dark:text-accent" />
            </div>
            <h3 class="text-sm font-black text-primary dark:text-white uppercase tracking-widest">ຄວາມໂຄ້ງມົນ</h3>
          </div>
          
          <div class="grid grid-cols-2 gap-3">
            <button 
              v-for="radius in radiusOptions" 
              :key="radius.value"
              @click="updateSetting('borderRadius', radius.value)"
              class="px-4 py-3 rounded-xl border text-[11px] font-black uppercase tracking-widest transition-all flex items-center justify-between group"
              :class="themeSettings.borderRadius === radius.value ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' : 'bg-gray-50/50 dark:bg-slate-800/50 text-gray-400 border-gray-100 dark:border-slate-800 hover:border-gray-300'"
            >
              {{ radius.name }}
              <component :is="radius.icon" class="w-4 h-4 opacity-40 group-hover:opacity-100 transition-opacity" />
            </button>
          </div>
        </div>

        <!-- Dark Mode -->
        <div class="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-8 shadow-sm">
          <div class="flex items-center gap-3 mb-8">
            <div class="p-2 bg-primary/5 rounded-xl">
               <Monitor class="w-5 h-5 text-primary dark:text-accent" />
            </div>
            <h3 class="text-sm font-black text-primary dark:text-white uppercase tracking-widest">ໂໝດກາງຄືນ</h3>
          </div>
          
          <div class="flex flex-col gap-4">
            <button 
              @click="updateSetting('isDarkMode', false)"
              class="flex items-center gap-4 p-5 rounded-2xl border transition-all"
              :class="!themeSettings.isDarkMode ? 'border-primary bg-primary/[0.02] shadow-sm' : 'border-gray-100 dark:border-slate-800 hover:border-gray-300 opacity-50'"
            >
              <div class="w-12 h-12 bg-white border border-gray-100 rounded-2xl flex items-center justify-center shadow-sm">
                <Sun class="w-7 h-7 text-amber-500" />
              </div>
              <div class="text-left">
                <span class="block text-[11px] font-black uppercase tracking-widest">ໂໝດສະຫວ່າງ</span>
                <span class="text-[10px] text-gray-400 italic">ຮູບແບບສີຂາວສະອາດຕາ</span>
              </div>
              <Check v-if="!themeSettings.isDarkMode" class="ml-auto w-5 h-5 text-primary" />
            </button>
            
            <button 
              @click="updateSetting('isDarkMode', true)"
              class="flex items-center gap-4 p-5 rounded-2xl border transition-all"
              :class="themeSettings.isDarkMode ? 'border-primary bg-primary/[0.02] shadow-sm' : 'border-gray-100 dark:border-slate-800 hover:border-gray-300 opacity-50'"
            >
              <div class="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center shadow-sm">
                <Moon class="w-7 h-7 text-blue-400" />
              </div>
              <div class="text-left">
                <span class="block text-[11px] font-black uppercase tracking-widest">ໂໝດກາງຄືນ</span>
                <span class="text-[10px] text-gray-400 italic">ຮູບແບບສີມືດ ຖະໜອມສາຍຕາ</span>
              </div>
              <Check v-if="themeSettings.isDarkMode" class="ml-auto w-5 h-5 text-primary" />
            </button>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Font Weight -->
        <div class="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-8 shadow-sm">
          <div class="flex items-center gap-3 mb-8">
            <div class="p-2 bg-primary/5 rounded-xl">
               <Type class="w-5 h-5 text-primary dark:text-accent" />
            </div>
            <h3 class="text-sm font-black text-primary dark:text-white uppercase tracking-widest">ຄວາມເຂັ້ມຂອງຕົວອັກສອນ</h3>
          </div>
          
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <button 
              v-for="weight in fontWeightOptions" 
              :key="weight.value"
              @click="updateSetting('fontWeight', weight.value)"
              class="px-4 py-3 rounded-xl border text-[11px] font-black uppercase tracking-widest transition-all flex items-center justify-center group"
              :class="themeSettings.fontWeight === weight.value ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' : 'bg-gray-50/50 dark:bg-slate-800/50 text-gray-400 border-gray-100 dark:border-slate-800 hover:border-gray-300'"
            >
              {{ weight.name }}
            </button>
          </div>
        </div>

        <!-- Border Intensity -->
        <div class="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-8 shadow-sm">
          <div class="flex items-center gap-3 mb-8">
            <div class="p-2 bg-primary/5 rounded-xl">
               <Layers class="w-5 h-5 text-primary dark:text-accent" />
            </div>
            <h3 class="text-sm font-black text-primary dark:text-white uppercase tracking-widest">ຄວາມເຂັ້ມຂອງເສັ້ນຂອບ</h3>
          </div>
          
          <div class="grid grid-cols-3 gap-3">
            <button 
              v-for="intensity in borderIntensityOptions" 
              :key="intensity.value"
              @click="updateSetting('borderIntensity', intensity.value)"
              class="px-4 py-3 rounded-xl border text-[11px] font-black uppercase tracking-widest transition-all flex items-center justify-center group"
              :class="themeSettings.borderIntensity === intensity.value ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' : 'bg-gray-50/50 dark:bg-slate-800/50 text-gray-400 border-gray-100 dark:border-slate-800 hover:border-gray-300'"
            >
              {{ intensity.name }}
            </button>
          </div>
        </div>
      </div>

      <!-- Sidebar Settings -->
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-8 shadow-sm">
        <div class="flex items-center gap-3 mb-8">
          <div class="p-2 bg-primary/5 rounded-xl">
             <Layout class="w-5 h-5 text-primary dark:text-accent" />
          </div>
          <h3 class="text-sm font-black text-primary dark:text-white uppercase tracking-widest">ຕັ້ງຄ່າ Sidebar</h3>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-10">
          <div class="space-y-4">
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4 ml-1">ຮູບແບບການສະແດງຜົນເລີ່ມຕົ້ນ</p>
            <div class="flex gap-4">
              <button 
                v-for="mode in sidebarModes" 
                :key="mode.value"
                @click="updateSetting('sidebarMode', mode.value)"
                class="flex-1 flex flex-col items-center gap-4 p-6 rounded-2xl border transition-all"
                :class="themeSettings.sidebarMode === mode.value ? 'border-primary bg-primary/[0.02]' : 'border-gray-100 dark:border-slate-800 hover:border-gray-300'"
              >
                <component :is="mode.icon" class="w-8 h-8" :class="themeSettings.sidebarMode === mode.value ? 'text-primary' : 'text-gray-300'" />
                <span class="text-[11px] font-black uppercase tracking-widest">ຮູບແບບ {{ mode.name }}</span>
              </button>
            </div>
          </div>

          <div class="space-y-4">
             <p class="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4 ml-1">ໂທນສີແຖບຂ້າງ</p>
             <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-y-10 gap-x-6">
                <div 
                  v-for="theme in sidebarThemes" 
                  :key="theme.value"
                  class="flex flex-col items-center gap-3"
                >
                  <button 
                    @click="updateSetting('sidebarTheme', theme.value)"
                    class="group relative w-full aspect-square rounded-2xl border-2 transition-all p-1.5"
                    :class="themeSettings.sidebarTheme === theme.value ? 'border-primary shadow-lg shadow-primary/10' : 'border-gray-100 dark:border-slate-800 hover:border-gray-300'"
                  >
                    <div :class="[theme.bg, 'w-full h-full rounded-xl shadow-inner flex items-center justify-center border border-black/5']">
                      <Check v-if="themeSettings.sidebarTheme === theme.value" :class="theme.value === 'light' || theme.value === 'gray' ? 'text-primary' : 'text-white'" class="w-6 h-6" />
                    </div>
                  </button>
                  <span class="text-[10px] font-black uppercase tracking-widest text-gray-400 text-center">{{ theme.name }}</span>
                </div>
             </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>
