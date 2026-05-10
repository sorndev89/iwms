<script setup lang="ts">
import { Settings, Save, Bell, Lock, Globe, Database, Palette } from 'lucide-vue-next'

const settingsGroups = [
  { title: 'ຕັ້ງຄ່າທົ່ວໄປ', icon: Globe, desc: 'ພາສາ, ເຂດເວລາ ແລະ ການຕັ້ງຄ່າທົ່ວໄປ.', path: '/settings/system/general' },
  { title: 'ຄວາມປອດໄພ', icon: Lock, desc: 'ຈັດການລະຫັດຜ່ານ ແລະ ສິດການເຂົ້າເຖິງ.', path: '/settings/system/security' },
  { title: 'ການແຈ້ງເຕືອນ', icon: Bell, desc: 'ຕັ້ງຄ່າການແຈ້ງເຕືອນຜ່ານ E-mail/System.', path: '/settings/system/notifications' },
  { title: 'ປັບແຕ່ງຮູບແບບ', icon: Palette, desc: 'ປັບແຕ່ງໂທນສີ, ຄວາມໂຄ້ງມົນ ແລະ Sidebar.', path: '/settings/system/template' },
  { title: 'ຖານຂໍ້ມູນ', icon: Database, desc: 'ຈັດການການເຊື່ອມຕໍ່ຖານຂໍ້ມູນ ແລະ Backup.', path: '/settings/system/database' },
]
</script>

<template>
  <div class="space-y-5">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div>
        <h1 class="text-lg font-black text-primary dark:text-white tracking-tight flex items-center gap-2">
          <Settings class="w-5 h-5" />
          ຕັ້ງຄ່າລະບົບ
        </h1>
        <p class="text-gray-400 text-[11px] mt-0.5 font-medium italic">ຕັ້ງຄ່າການເຮັດວຽກພື້ນຖານ ແລະ ຄວາມປອດໄພຂອງລະບົບ</p>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      <NuxtLink 
        v-for="group in settingsGroups" 
        :key="group.title" 
        :to="group.path || '#'"
        class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 hover:border-primary/20 hover:bg-primary/[0.01] dark:hover:bg-primary/[0.05] transition-all cursor-pointer group shadow-sm flex flex-col justify-between"
      >
        <div class="flex items-start gap-4">
          <div class="p-3 bg-gray-50 dark:bg-slate-800 rounded-xl group-hover:bg-primary/10 transition-colors shadow-inner">
            <component :is="group.icon" class="w-6 h-6 text-gray-400 group-hover:text-primary transition-colors" />
          </div>
          <div>
            <h3 class="text-sm font-black text-primary dark:text-white mb-1">{{ group.title }}</h3>
            <p class="text-gray-400 dark:text-slate-500 text-[11px] font-bold uppercase tracking-tight leading-relaxed">{{ group.desc }}</p>
          </div>
        </div>
        
        <div class="mt-6 pt-4 border-t border-gray-50 dark:border-slate-800 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-primary/40 group-hover:text-primary transition-colors">
           <span>ຕັ້ງຄ່າ</span>
           <div class="w-5 h-5 rounded-full bg-gray-50 dark:bg-slate-800 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all">
              <Settings class="w-3 h-3" />
           </div>
        </div>
      </NuxtLink>
    </div>
  </div>
</template>

