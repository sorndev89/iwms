<script setup lang="ts">
import { 
  BarChart3, PieChart, History, AlertCircle, ShoppingCart, 
  PackageCheck, ClipboardList, FileOutput, ShieldCheck, 
  Landmark, Briefcase, ChevronRight, Calculator, Activity
} from 'lucide-vue-next'

definePageMeta({ layout: 'default' })

const reportSections = [
  {
    title: 'ຄັງສິນຄ້າ',
    color: 'text-emerald-500',
    bg: 'bg-emerald-50',
    reports: [
      { name: 'ລາຍງານສິນຄ້າຕ່ຳກວ່າເກນ', desc: 'ຕິດຕາມສິນຄ້າຕ່ຳກວ່າເກນ', icon: AlertCircle, url: '/reports/inventory/low-stock' },
      { name: 'ມູນຄ່າສິນຄ້າຄົງຄັງ', desc: 'ການຕີລາຄາມູນຄ່າສິນຄ້າ', icon: Calculator, url: '/reports/inventory/valuation' },
    ]
  },
  {
    title: 'ການຈັດຊື້',
    color: 'text-blue-500',
    bg: 'bg-blue-50',
    reports: [
      { name: 'ສະຖານະໃບສັ່ງຊື້', desc: 'ຕິດຕາມສະຖານະໃບສັ່ງຊື້', icon: ShoppingCart, url: '/reports/procurement/po-status' },
      { name: 'ລາຍການຮັບສິນຄ້າ', desc: 'ປະຫວັດການຮັບສິນຄ້າ', icon: PackageCheck, url: '/reports/procurement/grn' },
    ]
  },
  {
    title: 'ການເບີກ-ຈ່າຍ',
    color: 'text-rose-500',
    bg: 'bg-rose-50',
    reports: [
      { name: 'ສະຖານະໃບເບີກ', desc: 'ຕິດຕາມສະຖານະໃບເບີກ', icon: ClipboardList, url: '/reports/issuance/mr-status' },
      { name: 'ລາຍການຈ່າຍສິນຄ້າ', desc: 'ບັນທຶກການຈ່າຍສິນຄ້າ', icon: FileOutput, url: '/reports/issuance/gin' },
    ]
  },
  {
    title: 'ການກວດສອບ',
    color: 'text-orange-500',
    bg: 'bg-orange-50',
    reports: [
      { name: 'ການປັບປຸງສະຕ໋ອກ', desc: 'ກວດສອບການປັບປຸງສະຕ໋ອກ', icon: ShieldCheck, url: '/reports/audit/adjustments' },
      { name: 'ຜົນກວດນັບ', desc: 'ການກວດນັບສິນຄ້າຕາມຮອບວຽນ', icon: Briefcase, url: '/reports/audit/cycle-count-variance' },
    ]
  },
  {
    title: 'ບັນຊີ',
    color: 'text-indigo-500',
    bg: 'bg-indigo-50',
    reports: [
      { name: 'ສະຫຼຸບຍອດເຫຼືອວັດສະດຸ', desc: 'ຍອດເຫຼືອວັດສະດຸຄົງເຫຼືອ', icon: Activity, url: '/reports/accounting/material-balance' },
      { name: 'ລາຍການບັນຊີລາຍຈ່າຍ', desc: 'ລາຍການບັນຊີທົ່ວໄປ', icon: Landmark, url: '/reports/accounting/expense-transactions' },
      { name: 'ສະຫຼຸບລາຍຈ່າຍຕາມ Job', desc: 'ຕົ້ນທຶນຕາມໂຄງການ', icon: BarChart3, url: '/reports/accounting/expense-summary' },
    ]
  }
]
</script>

<template>
  <div class="space-y-10 pb-20 font-lao px-1 animate-in fade-in duration-700">
    <!-- Header -->
    <div class="space-y-2">
      <h1 class="text-3xl font-black text-slate-900 tracking-tight">ສູນລວມລາຍງານ</h1>
      <p class="text-slate-500 font-medium italic">ເລືອກລາຍງານທີ່ທ່ານຕ້ອງການເພື່ອຕິດຕາມຂໍ້ມູນ ແລະ ວິເຄາະສະຖານະຂອງລະບົບ.</p>
    </div>

    <!-- Grouped Reports -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-10">
       <div v-for="section in reportSections" :key="section.title" class="space-y-5">
          <h2 :class="['text-xs font-black uppercase tracking-[0.3em] flex items-center gap-3', section.color]">
             <span :class="['w-2 h-2 rounded-full shadow-lg shadow-current/20', section.color.replace('text', 'bg')]"></span>
             {{ section.title }}
          </h2>
          
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
             <NuxtLink 
               v-for="report in section.reports" 
               :key="report.url" 
               :to="report.url"
               class="group bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-2xl hover:shadow-slate-200/50 hover:-translate-y-1 transition-all duration-500 flex items-center gap-4 relative overflow-hidden"
             >
                <!-- Icon Container -->
                <div :class="['w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 shadow-sm border border-slate-100/50', section.bg, section.color]">
                   <component :is="report.icon" class="w-6 h-6" />
                </div>
                
                <div class="flex-grow">
                   <h4 class="text-[13px] font-black text-slate-800 tracking-tight transition-colors">{{ report.name }}</h4>
                   <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 opacity-60 leading-tight">{{ report.desc }}</p>
                </div>
                
                <ChevronRight class="w-4 h-4 text-slate-300 group-hover:translate-x-1 transition-all" />
             </NuxtLink>
          </div>
       </div>
    </div>
  </div>
</template>

<style scoped>
/* Scoped styles */
</style>
