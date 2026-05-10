<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { 
  TrendingUp, TrendingDown, Package, AlertTriangle, 
  ArrowUpRight, ArrowDownRight, Filter, Calendar,
  Wallet, ShoppingCart, Send, LayoutDashboard, History, Loader2,
  Inbox, Activity, ArrowUpCircle, ArrowDownCircle
} from 'lucide-vue-next'
const api = useApiStore()
const { can } = usePermission()

definePageMeta({ 
  layout: 'default',
  permission: 'dashboard.view'
})

const isInitialLoading = ref(true)
const isUpdating = ref(false)
const period = ref('month')
const periods = [
  { id: 'month', label: 'ປະຈຳເດືອນ' },
  { id: 'quarter', label: 'ປະຈຳງວດ' },
  { id: 'year', label: 'ປະຈຳປີ' }
]

const allStats = [
  { id: 'value', label: 'ມູນຄ່າສິນຄ້າໃນສາງ', value: '0', change: '---', icon: Wallet, color: 'text-blue-600', bg: 'bg-blue-50', permission: 'dashboard.valuation' },
  { id: 'items', label: 'ລາຍການທັງໝົດ', value: '0', change: '---', icon: Package, color: 'text-emerald-500', bg: 'bg-emerald-50' },
  { id: 'low', label: 'ສິນຄ້າໃກ້ໝົດສາງ', value: '0', change: '---', icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-50' },
  { id: 'activity', label: 'ລາຍການຮັບ/ເບີກ', value: '0', change: '---', icon: TrendingUp, color: 'text-primary', bg: 'bg-primary/10' },
]

const stats = computed(() => allStats.filter(s => !s.permission || can(s.permission)))

const recentActivities = ref<any[]>([])
const chartRawData = ref<any[]>([])
const highValueItems = ref<any[]>([])
const nearingExpiryItems = ref<any[]>([])
const lowStockItems = ref<any[]>([])

// Chart Totals Summary
const chartSummary = computed(() => {
  const totalIn = chartRawData.value.reduce((sum, d) => sum + d.in, 0)
  const totalOut = chartRawData.value.reduce((sum, d) => sum + d.out, 0)
  const balance = totalIn - totalOut
  return { totalIn, totalOut, balance }
})

// ApexCharts State
const series = ref<{ name: string, data: number[] }[]>([
  { name: 'ຮັບເຂົ້າ (IN)', data: [] },
  { name: 'ເບີກຈ່າຍ (OUT)', data: [] }
])

const chartOptions = computed(() => ({
  chart: {
    type: 'area',
    toolbar: { show: false },
    zoom: { enabled: false },
    fontFamily: 'Nuanta, Inter, sans-serif',
    sparkline: { enabled: false },
    animations: {
       enabled: true,
       easing: 'easeinout',
       speed: 800,
    }
  },
  dataLabels: { enabled: false },
  stroke: { 
    curve: 'smooth', 
    width: [3, 3],
  },
  fill: {
    type: 'gradient',
    gradient: {
      shadeIntensity: 1,
      opacityFrom: 0.4,
      opacityTo: 0.05,
      stops: [0, 90, 100]
    }
  },
  colors: ['#00dc82', '#003543'],
  grid: {
    borderColor: '#f1f5f9',
    strokeDashArray: 4,
    padding: { left: 10, right: 10, bottom: 0 },
    xaxis: { lines: { show: false } }
  },
  xaxis: {
    categories: chartRawData.value.map(d => {
      if (period.value === 'month') return d.label.split('-')[2]
      if (period.value === 'quarter') return `${d.label.split('-')[1]}/${d.label.split('-')[0].slice(2)}`
      return d.label.split('-')[1]
    }),
    axisBorder: { show: false },
    axisTicks: { show: false },
    labels: {
      style: { 
        colors: '#64748b', 
        fontSize: '10px', 
        fontWeight: 600,
        fontFamily: 'Nuanta, sans-serif'
      },
      rotate: period.value === 'month' ? -45 : 0
    }
  },
  yaxis: {
    labels: {
      style: { 
        colors: '#64748b', 
        fontSize: '10px', 
        fontWeight: 600,
        fontFamily: 'Nuanta, sans-serif'
      },
      formatter: (val: number) => Math.floor(val)
    }
  },
  legend: { 
    show: true,
    position: 'top',
    horizontalAlign: 'right',
    fontFamily: 'Nuanta, sans-serif',
    fontSize: '11px',
    fontWeight: 600,
    labels: { colors: '#64748b' },
    markers: { radius: 12 }
  },
  tooltip: {
    theme: 'light',
    style: {
      fontSize: '12px',
      fontFamily: 'Nuanta, sans-serif'
    },
    x: { 
      show: true,
      formatter: (val: string) => {
         if (period.value === 'month') return `ວັນທີ ${val}`
         return `ເດືອນ ${val}`
      }
    },
    y: { formatter: (val: number) => Number(val).toLocaleString() + ' ລາຍການ' },
    marker: { show: true }
  },
  markers: {
     size: 0,
     hover: { size: 5 }
  }
}))

const getFilterParams = () => {
  const now = new Date()
  let start = new Date()
  let end = new Date()
  let groupBy = 'month'

  if (period.value === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1)
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    groupBy = 'day'
  } else if (period.value === 'quarter') {
    const quarter = Math.floor(now.getMonth() / 3)
    start = new Date(now.getFullYear(), quarter * 3, 1)
    end = new Date(now.getFullYear(), (quarter + 1) * 3, 0)
    groupBy = 'month'
  } else if (period.value === 'year') {
    start = new Date(now.getFullYear(), 0, 1)
    end = new Date(now.getFullYear(), 11, 31)
    groupBy = 'month'
  }

  return {
    start_date: start.toISOString().split('T')[0],
    end_date: end.toISOString().split('T')[0],
    group_by: groupBy
  }
}

const fetchDashboardData = async (updateOnly = false) => {
  if (updateOnly) isUpdating.value = true
  else isInitialLoading.value = true

  try {
    const params = getFilterParams()
    const [metricsRes, activitiesRes, chartRes, highValueRes, expiryRes, lowStockRes] = await Promise.all([
      api.get('/dashboard/metrics', params),
      api.get('/dashboard/recent-transactions', params),
      api.get('/dashboard/monthly-activity', params),
      api.get('/dashboard/top-high-value-items'),
      api.get('/dashboard/nearing-expiry-items'),
      api.get('/dashboard/low-stock-items')
    ])

    const metrics = metricsRes.data || metricsRes
    const activities = activitiesRes.data || activitiesRes
    const monthly = chartRes.data || chartRes
    const highValue = highValueRes.data || highValueRes
    const expiry = expiryRes.data || expiryRes
    const lowStock = lowStockRes.data || lowStockRes

    // Map stats
    if (stats.value[0]) stats.value[0].value = metrics.totalInventoryValue || '0'
    if (stats.value[1]) stats.value[1].value = Number(metrics.totalMaterials || 0).toLocaleString()
    if (stats.value[2]) stats.value[2].value = Number(metrics.lowStockItems || 0).toLocaleString()
    if (stats.value[3]) stats.value[3].value = Number((metrics.pendingReceipts || 0) + (metrics.pendingIssues || 0)).toLocaleString()

    // Map activities
    recentActivities.value = (activities || []).map((a: any) => ({
      id: a.id,
      type: a.transactionType?.toLowerCase().includes('in') ? 'in' : 'out',
      title: `${a.transactionType}: ${a.material?.nameLa || 'Unknown'}`,
      time: new Date(a.transactionDatetime).toLocaleString('lo-LA', { dateStyle: 'short', timeStyle: 'short' }),
      amount: `${Number(a.quantity).toLocaleString()} ${a.material?.unit?.name || ''}`,
      ref: a.referenceNumber
    }))

    // Map analytical tables
    highValueItems.value = highValue || []
    nearingExpiryItems.value = expiry || []
    lowStockItems.value = lowStock || []

    // --- ZERO FILLING LOGIC ---
    const filledData: Record<string, { in: number, out: number }> = {}
    const start = new Date(params.start_date as string)
    const end = new Date(params.end_date as string)
    
    let current = new Date(start)
    while (current <= end) {
      const dateLabel = params.group_by === 'day' 
        ? current.toISOString().split('T')[0]
        : `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}`
      
      if (dateLabel && !filledData[dateLabel]) {
        filledData[dateLabel] = { in: 0, out: 0 }
      }

      if (params.group_by === 'day') {
        current.setDate(current.getDate() + 1)
      } else {
        current.setMonth(current.getMonth() + 1)
      }
    }

    // Merge API data
    monthly.forEach((item: any) => {
      if (item.label && filledData[item.label]) {
        if (item.type?.includes('IN')) filledData[item.label]!.in += item.count
        else filledData[item.label]!.out += item.count
      }
    })

    const sortedLabels = Object.keys(filledData).sort()
    chartRawData.value = sortedLabels.map(label => ({
      label,
      in: filledData[label]?.in || 0,
      out: filledData[label]?.out || 0
    }))

    series.value = [
      { name: 'ຮັບເຂົ້າ (IN)', data: chartRawData.value.map(d => d.in) },
      { name: 'ເບີກຈ່າຍ (OUT)', data: chartRawData.value.map(d => d.out) }
    ]

  } catch (err) {
    console.error('Dashboard loading error:', err)
  } finally {
    isInitialLoading.value = false
    isUpdating.value = false
  }
}

watch(period, () => fetchDashboardData(true))
onMounted(() => fetchDashboardData(false))

</script>

<template>
  <div class="max-w-7xl mx-auto space-y-8 font-lao pb-10">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 px-1">
      <div class="space-y-1">
        <div class="flex items-center gap-2 text-primary/60 mb-1">
          <LayoutDashboard class="w-4 h-4" />
          <span class="text-xs font-black uppercase tracking-widest">System Overview</span>
        </div>
        <h1 class="text-3xl font-black text-primary tracking-tighter">ແດຊບອດລະບົບສາງ</h1>
        <p class="text-sm font-bold text-gray-400 tracking-tight italic">ສະແດງພາບລວມການເຄື່ອນໄຫວ ແລະ ສະຖານະສາງທັງໝົດ</p>
      </div>

      <div class="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-gray-100 shadow-sm relative">
        <div v-if="isUpdating" class="absolute -top-1 -right-1">
           <span class="relative flex h-3 w-3">
             <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
             <span class="relative inline-flex rounded-full h-3 w-3 bg-accent"></span>
           </span>
        </div>
        <div class="flex items-center gap-1 bg-gray-50 p-1 rounded-xl">
          <button 
            v-for="p in periods" 
            :key="p.id"
            @click="period = p.id"
            :class="[
              'px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all',
              period === p.id ? 'bg-white text-primary shadow-sm' : 'text-gray-400 hover:text-gray-600'
            ]"
          >
            {{ p.label }}
          </button>
        </div>
        <button class="w-10 h-10 flex items-center justify-center rounded-xl bg-primary text-white hover:bg-primary/90 transition-all shadow-lg shadow-primary/20">
          <Filter class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Initial Loading State -->
    <div v-if="isInitialLoading" class="flex items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm mx-1">
       <div class="flex flex-col items-center gap-4">
          <Loader2 class="w-10 h-10 text-primary animate-spin" />
          <p class="text-xs font-black text-gray-400 uppercase tracking-widest animate-pulse">ກຳລັງໂຫລດຂໍ້ມູນ...</p>
       </div>
    </div>

    <!-- Dashboard Content -->
    <div v-else class="space-y-6">
      <!-- Stats Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 px-1">
        <div v-for="stat in stats" :key="stat.label" class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm transition-all hover:border-primary/10 group relative overflow-hidden">
           <div class="relative z-10 flex flex-col justify-between gap-4">
              <div class="flex justify-between items-start">
                <div :class="['w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105', stat.bg, stat.color]">
                   <component :is="stat.icon" class="w-5 h-5" />
                </div>
                <div v-if="stat.change !== '---'" :class="['flex items-center gap-0.5 text-xs font-black px-2 py-1 rounded-md', stat.change.startsWith('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600']">
                    <ArrowUpRight v-if="stat.change.startsWith('+')" class="w-3 h-3" />
                    <ArrowDownRight v-else class="w-3 h-3" />
                    {{ stat.change }}
                </div>
              </div>
              <div class="space-y-1">
                 <p class="text-xs font-black text-gray-400 uppercase tracking-widest">{{ stat.label }}</p>
                 <h3 class="text-2xl font-black text-primary tracking-tighter">{{ stat.value }}</h3>
              </div>
              <p class="text-[10px] font-bold text-gray-300 tracking-tighter italic opacity-60 uppercase">Real-time Data</p>
           </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 px-1">
        <!-- Apex Dynamic Line Chart -->
        <div class="lg:col-span-8">
           <div class="bg-white rounded-2xl border border-gray-100 shadow-sm h-[420px] flex flex-col transition-all hover:shadow-md relative overflow-hidden">
              <!-- Inline Updating Indicator -->
              <div v-if="isUpdating" class="absolute inset-0 bg-white/40 backdrop-blur-[1px] z-20 flex items-center justify-center">
                 <Loader2 class="w-8 h-8 text-primary animate-spin" />
              </div>

              <!-- Chart Header -->
              <div class="p-6 pb-2">
                 <div class="flex justify-between items-center mb-2 relative z-10">
                    <h3 class="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2">
                      <TrendingUp class="w-4 h-4 text-accent" />
                      ການເຄື່ອນໄຫວສາງ: {{ periods.find(p => p.id === period)?.label }}
                    </h3>
                 </div>
              </div>
              
              <!-- Chart Body -->
              <div class="flex-1 w-full px-4">
                 <client-only>
                    <apexchart
                      v-if="chartRawData.length > 0"
                      type="area"
                      height="100%"
                      :options="chartOptions"
                      :series="series"
                    />
                    <div v-else class="w-full h-full flex flex-col items-center justify-center opacity-20">
                       <TrendingDown class="w-12 h-12 mb-2" />
                       <span class="text-xs font-black uppercase tracking-widest italic text-center">ບໍ່ມີຂໍ້ມູນການເຄື່ອນໄຫວໃນໄລຍະເວລານີ້</span>
                    </div>
                 </client-only>
              </div>

              <!-- Chart Footer Summary -->
              <div class="bg-gray-50/50 border-t border-gray-100 p-4 grid grid-cols-3 gap-4">
                 <div class="flex flex-col items-center text-center">
                    <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">ຮັບເຂົ້າລວມ</span>
                    <div class="flex items-center gap-1.5 text-emerald-600">
                       <ArrowDownCircle class="w-3.5 h-3.5" />
                       <span class="text-sm font-black">{{ chartSummary.totalIn.toLocaleString() }}</span>
                    </div>
                 </div>
                 <div class="flex flex-col items-center text-center border-x border-gray-100 px-4">
                    <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">ເບີກຈ່າຍລວມ</span>
                    <div class="flex items-center gap-1.5 text-primary">
                       <ArrowUpCircle class="w-3.5 h-3.5" />
                       <span class="text-sm font-black">{{ chartSummary.totalOut.toLocaleString() }}</span>
                    </div>
                 </div>
                 <div class="flex flex-col items-center text-center">
                    <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">ສ່ວນຕ່າງ (Balance)</span>
                    <div :class="['flex items-center gap-1.5', chartSummary.balance >= 0 ? 'text-blue-600' : 'text-red-600']">
                       <Activity class="w-3.5 h-3.5" />
                       <span class="text-sm font-black">{{ chartSummary.balance.toLocaleString() }}</span>
                    </div>
                 </div>
              </div>
           </div>
        </div>

        <!-- Recent Transactions -->
        <div v-if="can('transactions.view')" class="lg:col-span-4">
           <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm h-[420px] flex flex-col overflow-hidden transition-all hover:shadow-md relative">
              <!-- Inline Updating Indicator -->
              <div v-if="isUpdating" class="absolute inset-0 bg-white/40 backdrop-blur-[1px] z-20 flex items-center justify-center">
                 <Loader2 class="w-6 h-6 text-primary animate-spin" />
              </div>

              <h3 class="text-sm font-black text-primary uppercase tracking-widest mb-6 flex items-center gap-2">
                <History class="w-4 h-4 text-primary" />
                ທຸລະກຳຫຼ້າສຸດ
              </h3>
              <div class="flex-1 space-y-5 overflow-y-auto pr-1 custom-scrollbar">
                 <div v-for="act in recentActivities" :key="act.id" class="flex gap-4 group cursor-pointer border-b border-gray-50 pb-5 last:border-0 last:pb-0">
                    <div :class="['w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all border', act.type === 'in' ? 'bg-emerald-50 text-emerald-500 border-emerald-100 group-hover:bg-emerald-500 group-hover:text-white' : 'bg-primary/5 text-primary border-primary/10 group-hover:bg-primary group-hover:text-white']">
                       <ArrowUpRight v-if="act.type === 'in'" class="w-5 h-5" />
                       <ArrowDownRight v-else class="w-5 h-5" />
                    </div>
                    <div class="flex flex-col gap-1 w-full overflow-hidden">
                       <h4 class="text-xs font-black text-primary truncate group-hover:text-primary/70 transition-colors uppercase tracking-tight">{{ act.title }}</h4>
                       <div class="flex justify-between items-center">
                          <span class="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">{{ act.time }}</span>
                          <span class="text-xs font-black text-primary tracking-tighter">{{ act.amount }}</span>
                       </div>
                       <span class="text-[9px] font-bold text-gray-300 uppercase tracking-widest italic">Ref: {{ act.ref }}</span>
                    </div>
                 </div>
                 <div v-if="recentActivities.length === 0" class="flex flex-col items-center justify-center h-full opacity-20">
                    <History class="w-10 h-10 mb-2" />
                    <span class="text-xs font-black uppercase tracking-widest italic text-center">ບໍ່ມີປະຫວັດການເຄື່ອນໄຫວ</span>
                 </div>
              </div>
              <NuxtLink to="/inventory/transactions" class="w-full mt-6 py-2.5 border border-dashed border-gray-200 rounded-xl text-xs font-black text-gray-400 hover:text-primary hover:border-primary/20 transition-all uppercase tracking-widest italic text-center bg-gray-50/50">
                ເບິ່ງປະຫວັດທັງໝົດ
              </NuxtLink>
           </div>
        </div>
      </div>

      <!-- Analytical Tables Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 px-1 pb-10">
        <!-- High Value Items -->
        <div v-if="can('dashboard.valuation')" class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col transition-all hover:shadow-md">
           <div class="flex justify-between items-center mb-6">
              <h3 class="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2">
                <Wallet class="w-4 h-4 text-blue-500" />
                ວັດສະດຸມູນຄ່າສູງ
              </h3>
              <NuxtLink to="/reports/inventory/valuation" class="text-xs font-black text-primary/50 hover:text-primary transition-colors uppercase tracking-widest">ທັງໝົດ</NuxtLink>
           </div>
           <div class="flex-1 space-y-4">
              <div v-for="item in highValueItems" :key="item.materialId" class="flex justify-between items-center p-3 rounded-2xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
                 <div class="flex flex-col gap-1 overflow-hidden">
                    <span class="text-xs font-black text-primary truncate uppercase tracking-tight">{{ item.materialName }}</span>
                    <span class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Stock: {{ Number(item.quantity).toLocaleString() }}</span>
                 </div>
                 <span class="text-xs font-black text-blue-600 tracking-tighter">{{ Number(item.value).toLocaleString() }}</span>
              </div>
              <div v-if="highValueItems.length === 0" class="flex flex-col items-center justify-center py-10 opacity-20">
                 <Package class="w-10 h-10 mb-2" />
                 <span class="text-xs font-black uppercase tracking-widest italic text-center">ບໍ່ມີຂໍ້ມູນ</span>
              </div>
           </div>
        </div>

        <!-- Low Stock Alerts -->
        <div v-if="can('stock.view')" class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col transition-all hover:shadow-md">
           <div class="flex justify-between items-center mb-6">
              <h3 class="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2">
                <AlertTriangle class="w-4 h-4 text-red-500" />
                ວັດສະດຸໃກ້ໝົດສາງ
              </h3>
              <NuxtLink to="/reports/inventory/low-stock" class="text-xs font-black text-primary/50 hover:text-primary transition-colors uppercase tracking-widest">ທັງໝົດ</NuxtLink>
           </div>
           <div class="flex-1 space-y-4">
              <div v-for="item in lowStockItems" :key="item.id" class="flex justify-between items-center p-3 rounded-2xl hover:bg-red-50 transition-colors border border-transparent hover:border-red-100">
                 <div class="flex flex-col gap-1 overflow-hidden">
                    <span class="text-xs font-black text-primary truncate uppercase tracking-tight">{{ item.materialName }}</span>
                    <span class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Order at: {{ item.reorderPoint }}</span>
                 </div>
                 <div class="flex flex-col items-end">
                    <span class="text-xs font-black text-red-600 tracking-tighter">{{ item.currentQty }}</span>
                    <span class="text-[9px] font-black text-red-400 uppercase tracking-widest">CRITICAL</span>
                 </div>
              </div>
              <div v-if="lowStockItems.length === 0" class="flex flex-col items-center justify-center py-10 opacity-20">
                 <Package class="w-10 h-10 mb-2" />
                 <span class="text-xs font-black uppercase tracking-widest italic text-center">ສາງປົກກະຕິ</span>
              </div>
           </div>
        </div>

        <!-- Expiry Alerts -->
        <div v-if="can('stock.view')" class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col transition-all hover:shadow-md">
           <div class="flex justify-between items-center mb-6">
              <h3 class="text-sm font-black text-primary uppercase tracking-widest flex items-center gap-2">
                <Calendar class="w-4 h-4 text-orange-500" />
                ສິນຄ້າໃກ້ໝົດອາຍຸ
              </h3>
              <NuxtLink to="/reports/inventory/summary" class="text-xs font-black text-primary/50 hover:text-primary transition-colors uppercase tracking-widest">ທັງໝົດ</NuxtLink>
           </div>
           <div class="flex-1 space-y-4">
              <div v-for="item in nearingExpiryItems" :key="item.id" class="flex justify-between items-center p-3 rounded-2xl hover:bg-orange-50 transition-colors border border-transparent hover:border-orange-100">
                 <div class="flex flex-col gap-1 overflow-hidden">
                    <span class="text-xs font-black text-primary truncate uppercase tracking-tight">{{ item.materialName }}</span>
                    <span class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Lot: {{ item.lotNumber || '---' }}</span>
                 </div>
                 <div class="flex flex-col items-end">
                    <span class="text-xs font-black text-orange-600 tracking-tighter">{{ new Date(item.expiryDate).toLocaleDateString('lo-LA') }}</span>
                    <span class="text-[9px] font-black text-orange-400 uppercase tracking-widest">EXPIRED</span>
                 </div>
              </div>
              <div v-if="nearingExpiryItems.length === 0" class="flex flex-col items-center justify-center py-10 opacity-20">
                 <Package class="w-10 h-10 mb-2" />
                 <span class="text-xs font-black uppercase tracking-widest italic text-center">ບໍ່ມີລາຍການ</span>
              </div>
           </div>
        </div>
      </div>
    </div>
  </div>
</template>
