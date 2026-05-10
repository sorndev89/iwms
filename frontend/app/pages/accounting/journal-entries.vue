<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useApiStore } from '../../stores/api'
import { 
  Search, 
  Filter, 
  ArrowUpDown, 
  FileText, 
  Calendar, 
  ExternalLink,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-vue-next'

definePageMeta({
  layout: 'default'
})

const api = useApiStore()
const loading = ref(false)
const entries = ref<any[]>([])
const search = ref('')

const fetchData = async () => {
  loading.value = true
  try {
    const res = await api.get('/accounting/journal-entries', { params: { limit: 100 } })
    entries.value = res.data.data || res.data
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

const formatDate = (date: string) => {
  if (!date) return ''
  return new Date(date).toLocaleDateString('lo-LA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('lo-LA', { style: 'currency', currency: 'LAK' }).format(val)
}

onMounted(fetchData)
</script>

<template>
  <div class="max-w-7xl mx-auto space-y-8 pb-20">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white/40 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/60 shadow-xl shadow-slate-200/50">
      <div class="flex items-center gap-5">
        <div class="p-4 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200 text-white">
          <FileText class="w-6 h-6" />
        </div>
        <div>
          <h1 class="text-2xl font-black text-slate-800 tracking-tight uppercase">ລາຍການບັນຊີ</h1>
          <p class="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">ບັນທຶກທຸລະກຳທາງການເງິນ</p>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <div class="relative group">
          <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
          <input 
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາເລກທີອ້າງອີງ..."
            class="pl-11 pr-4 py-3 bg-white border-none rounded-2xl text-sm font-bold text-slate-600 shadow-sm ring-1 ring-slate-100 focus:ring-2 focus:ring-indigo-500/20 transition-all w-64"
          >
        </div>
        <button class="p-3 bg-white text-slate-400 rounded-2xl shadow-sm ring-1 ring-slate-100 hover:text-indigo-600 hover:ring-indigo-100 transition-all">
          <Filter class="w-5 h-5" />
        </button>
      </div>
    </div>

    <!-- Quick Stats -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="bg-indigo-600 p-8 rounded-[2.5rem] shadow-xl shadow-indigo-200 text-white flex justify-between items-center overflow-hidden relative group">
        <div class="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
        <div class="relative">
          <p class="text-[11px] font-black uppercase tracking-[0.2em] opacity-60 mb-2">ທັງໝົດ</p>
          <p class="text-3xl font-black tracking-tighter">{{ entries.length }} <span class="text-sm opacity-60">ລາຍການ</span></p>
        </div>
        <Wallet class="w-10 h-10 opacity-20 relative" />
      </div>

      <div class="bg-emerald-500 p-8 rounded-[2.5rem] shadow-xl shadow-emerald-100 text-white flex justify-between items-center overflow-hidden relative group font-bold">
        <div class="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
        <div class="relative">
          <p class="text-[11px] font-black uppercase tracking-[0.2em] opacity-60 mb-2">ເບື້ອງໜີ້</p>
          <p class="text-3xl font-black tracking-tighter">{{ formatCurrency(entries.reduce((s,e) => s + Number(e.debit || 0), 0)) }}</p>
        </div>
        <ArrowUpRight class="w-10 h-10 opacity-20 relative" />
      </div>

      <div class="bg-rose-500 p-8 rounded-[2.5rem] shadow-xl shadow-rose-100 text-white flex justify-between items-center overflow-hidden relative group font-bold">
        <div class="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
        <div class="relative">
          <p class="text-[11px] font-black uppercase tracking-[0.2em] opacity-60 mb-2">ເບື້ອງມີ</p>
          <p class="text-3xl font-black tracking-tighter">{{ formatCurrency(entries.reduce((s,e) => s + Number(e.credit || 0), 0)) }}</p>
        </div>
        <ArrowDownLeft class="w-10 h-10 opacity-20 relative" />
      </div>
    </div>

    <!-- Main Table -->
    <div class="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full border-collapse">
          <thead>
            <tr class="text-[11px] text-slate-400 font-black uppercase tracking-[0.2em] border-b border-slate-50">
              <th class="p-6 text-left">ວັນທີ</th>
              <th class="p-6 text-left">ເລກທີອ້າງອີງ</th>
              <th class="p-6 text-left w-1/3">ລາຍລະອຽດ</th>
              <th class="p-6 text-left">ບັນຊີ</th>
              <th class="p-6 text-right">ເບື້ອງໜີ້</th>
              <th class="p-6 text-right">ເບື້ອງມີ</th>
              <th class="p-6"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50">
            <tr v-for="entry in entries" :key="entry.id" class="group hover:bg-slate-50/50 transition-colors">
              <td class="p-6">
                <div class="flex items-center gap-3">
                  <div class="p-2 bg-slate-100 rounded-xl text-slate-400 group-hover:bg-white group-hover:text-indigo-600 transition-all shadow-sm">
                    <Calendar class="w-4 h-4" />
                  </div>
                  <span class="text-xs font-bold text-slate-700">{{ formatDate(entry.date) }}</span>
                </div>
              </td>
              <td class="p-6">
                <span class="text-xs font-black text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full tracking-wider uppercase shadow-sm border border-indigo-100/50">
                  {{ entry.referenceNumber }}
                </span>
              </td>
              <td class="p-6">
                <p class="text-xs font-bold text-slate-600 line-clamp-1 group-hover:text-slate-900 transition-colors">{{ entry.description }}</p>
              </td>
              <td class="p-6">
                <div class="flex flex-col">
                  <span class="text-xs font-black text-slate-800 tracking-tight">{{ entry.account?.name }}</span>
                  <span class="text-[11px] text-slate-400 font-bold font-mono tracking-tighter">{{ entry.account?.code }}</span>
                </div>
              </td>
              <td class="p-6 text-right">
                <span v-if="entry.debit > 0" class="text-sm font-black text-slate-800 tabular-nums">
                  {{ formatCurrency(entry.debit) }}
                </span>
                <span v-else class="text-slate-300">-</span>
              </td>
              <td class="p-6 text-right">
                <span v-if="entry.credit > 0" class="text-sm font-black text-slate-800 tabular-nums">
                  {{ formatCurrency(entry.credit) }}
                </span>
                <span v-else class="text-slate-300">-</span>
              </td>
              <td class="p-6 text-center">
                <button class="p-2 text-slate-300 hover:text-indigo-600 hover:bg-white rounded-xl transition-all shadow-sm group/btn active:scale-95">
                  <ExternalLink class="w-4 h-4 group-hover/btn:scale-110" />
                </button>
              </td>
            </tr>
            <tr v-if="entries.length === 0">
              <td colspan="7" class="p-20 text-center">
                <div v-if="loading" class="flex flex-col items-center gap-4 animate-pulse">
                   <div class="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                   <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest">ກຳລັງໂຫຼດຂໍ້ມູນ...</p>
                </div>
                <div v-else class="flex flex-col items-center gap-4 text-slate-300">
                  <FileText class="w-16 h-16 opacity-10" />
                  <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest">ບໍ່ມີຂໍ້ມູນລາຍການບັນຊີ</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
