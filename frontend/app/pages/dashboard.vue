<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { 
  TrendingUp, TrendingDown, Package, AlertTriangle, 
  ArrowUpRight, ArrowDownRight, Filter, Calendar,
  Wallet, ShoppingCart, Send, LayoutDashboard, History, Loader2,
  Inbox, Activity, ArrowUpCircle, ArrowDownCircle,
  CheckCircle, ShieldCheck
} from 'lucide-vue-next'
const api = useApiStore()
const { can } = usePermission()
const { formatNumber, formatCurrency, formatDateTime, formatDate } = useFormatter()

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

const chartMode = ref<'quantity' | 'value'>('quantity')
const chartModes = [
  { id: 'quantity', label: 'ຈຳນວນ', icon: Package },
  { id: 'value', label: 'ມູນຄ່າ (₭)', icon: Wallet }
]

const allStats = [
  // Financial / Accounting View
  { id: 'value', label: 'ມູນຄ່າສິນຄ້າຄົງສາງລວມ', value: '0', change: '---', icon: Wallet, color: 'text-blue-600', bg: 'bg-blue-50', permission: 'dashboard.valuation', group: 'financial' },
  { id: 'received_value', label: 'ມູນຄ່າຮັບເຂົ້າປະຈຳງວດ', value: '0', change: '---', icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50', permission: 'dashboard.valuation', group: 'financial' },
  { id: 'issued_value', label: 'ມູນຄ່າເບີກຈ່າຍປະຈຳງວດ', value: '0', change: '---', icon: TrendingDown, color: 'text-rose-600', bg: 'bg-rose-50', permission: 'dashboard.valuation', group: 'financial' },
  
  // Operational / Storekeeper View
  { id: 'pending_receipts', label: 'ໃບສັ່ງຊື້ລໍຖ້າຮັບເຂົ້າ', value: '0', change: '---', icon: Inbox, color: 'text-orange-500', bg: 'bg-orange-50', group: 'operational' },
  { id: 'pending_issues', label: 'ໃບເບີກລໍຖ້າຈ່າຍເຄື່ອງ', value: '0', change: '---', icon: Send, color: 'text-primary', bg: 'bg-primary/10', group: 'operational' },
  { id: 'low', label: 'ວັດສະດຸໃກ້ໝົດສາງ', value: '0', change: '---', icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-50', group: 'operational' },
  { id: 'items', label: 'ລາຍການວັດສະດຸທັງໝົດ', value: '0', change: '---', icon: Package, color: 'text-slate-500', bg: 'bg-slate-50', group: 'operational' },
]

const stats = computed(() => allStats.filter(s => !s.permission || can(s.permission)))

const statsMap = computed(() => {
  const map: Record<string, any> = {}
  stats.value.forEach(s => { map[s.id] = s })
  return map
})

const recentActivities = ref<any[]>([])
const chartRawData = ref<any[]>([])
const highValueItems = ref<any[]>([])
const nearingExpiryItems = ref<any[]>([])
const lowStockItems = ref<any[]>([])

// Chart Totals Summary
const chartSummary = computed(() => {
  const totalIn = chartRawData.value.reduce((sum, d) => sum + (chartMode.value === 'quantity' ? d.in : d.valueIn), 0)
  const totalOut = chartRawData.value.reduce((sum, d) => sum + (chartMode.value === 'quantity' ? d.out : d.valueOut), 0)
  const balance = totalIn - totalOut
  return { totalIn, totalOut, balance }
})

// ApexCharts State
const series = computed(() => [
  { 
    name: chartMode.value === 'quantity' ? 'ຮັບເຂົ້າ (IN)' : 'ມູນຄ່າຮັບເຂົ້າ (IN)', 
    data: chartRawData.value.map(d => chartMode.value === 'quantity' ? d.in : d.valueIn) 
  },
  { 
    name: chartMode.value === 'quantity' ? 'ເບີກຈ່າຍ (OUT)' : 'ມູນຄ່າເບີກຈ່າຍ (OUT)', 
    data: chartRawData.value.map(d => chartMode.value === 'quantity' ? d.out : d.valueOut) 
  }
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
      formatter: (val: number) => {
        if (chartMode.value === 'value') {
          if (val >= 1000000) return (val / 1000000).toFixed(1) + 'M'
          if (val >= 1000) return (val / 1000).toFixed(0) + 'K'
          return val.toLocaleString('en-US')
        }
        return val.toLocaleString('en-US')
      }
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
    y: { 
      formatter: (val: number) => {
        if (chartMode.value === 'value') return formatCurrency(val)
        return formatNumber(val) + ' ລາຍການ'
      }
    },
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
    if (statsMap.value.value) statsMap.value.value.value = formatCurrency(metrics.totalInventoryValue || 0)
    if (statsMap.value.received_value) statsMap.value.received_value.value = formatCurrency(metrics.periodReceivedValue || 0)
    if (statsMap.value.issued_value) statsMap.value.issued_value.value = formatCurrency(metrics.periodIssuedValue || 0)
    
    if (statsMap.value.pending_receipts) statsMap.value.pending_receipts.value = formatNumber(metrics.pendingReceipts || 0)
    if (statsMap.value.pending_issues) statsMap.value.pending_issues.value = formatNumber(metrics.pendingIssues || 0)
    if (statsMap.value.low) statsMap.value.low.value = formatNumber(metrics.lowStockItems || 0)
    if (statsMap.value.items) statsMap.value.items.value = formatNumber(metrics.totalMaterials || 0)

    // Map activities
    recentActivities.value = (activities || []).map((a: any) => ({
      id: a.id,
      type: a.transactionType?.toLowerCase().includes('receipt') ? 'in' : 'out',
      title: `${a.transactionType}: ${a.material?.nameLa || 'Unknown'}`,
      time: formatDateTime(a.transactionDatetime),
      amount: `${formatNumber(a.quantity)} ${a.material?.unit?.name || ''}`,
      ref: a.referenceNumber
    }))

    // Map analytical tables
    highValueItems.value = highValue || []
    nearingExpiryItems.value = expiry || []
    lowStockItems.value = lowStock || []

    // --- ZERO FILLING LOGIC ---
    const filledData: Record<string, { in: number, out: number, valueIn: number, valueOut: number }> = {}
    const start = new Date(params.start_date as string)
    const end = new Date(params.end_date as string)
    
    let current = new Date(start)
    while (current <= end) {
      const dateLabel = params.group_by === 'day' 
        ? current.toISOString().split('T')[0]
        : `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}`
      
      if (dateLabel && !filledData[dateLabel]) {
        filledData[dateLabel] = { in: 0, out: 0, valueIn: 0, valueOut: 0 }
      }

      if (params.group_by === 'day') {
        current.setDate(current.getDate() + 1)
      } else {
        current.setMonth(current.getMonth() + 1)
      }
    }

    // Merge API data
    monthly.forEach((item: any) => {
      const label = item.label
      const type = item.type?.toUpperCase()
      const dayData = filledData[label]
      
      if (label && dayData) {
        if (type === 'IN') {
          dayData.in += Number(item.count || 0)
          dayData.valueIn += Number(item.totalValue || 0)
        } else if (type === 'OUT') {
          dayData.out += Number(item.count || 0)
          dayData.valueOut += Number(item.totalValue || 0)
        }
      }
    })

    const sortedLabels = Object.keys(filledData).sort()
    chartRawData.value = sortedLabels.map(label => ({
      label,
      in: filledData[label]?.in || 0,
      out: filledData[label]?.out || 0,
      valueIn: filledData[label]?.valueIn || 0,
      valueOut: filledData[label]?.valueOut || 0
    }))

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
  <div class="space-y-6 font-lao pb-10">
    <!-- Page Header (Standardized Raw Style) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-primary/5 rounded-xl border border-primary/10 shadow-sm transition-transform">
          <LayoutDashboard class="w-5 h-5 text-primary shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-primary tracking-tight leading-tight uppercase">ແດຊບອດລະບົບສາງ (Dashboard)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ສະແດງພາບລວມການເຄື່ອນໄຫວ ແລະ ສະຖານະສາງທັງໝົດໃນລະບົບ</p>
        </div>
      </div>
      
      <div class="flex items-center gap-3">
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
          <button class="p-3 text-gray-300 hover:text-primary transition-all rounded-xl hover:bg-primary/5 border border-gray-100 bg-white shadow-sm">
            <Filter class="w-4 h-4" />
          </button>
        </div>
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
    <div v-else class="space-y-6 px-1">
      <!-- Top Metrics Section -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        <!-- Left Side: Financial Summary -->
        <div v-if="can('dashboard.valuation')" class="lg:col-span-5 space-y-4">
           <div class="flex items-center gap-3 mb-2">
              <div class="p-1.5 bg-blue-50 rounded-lg border border-blue-100">
                 <Wallet class="w-3.5 h-3.5 text-blue-500" />
              </div>
              <h3 class="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] italic">Accounting & Valuation</h3>
           </div>
           <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
    <div v-for="stat in stats.filter(s => s.group === 'financial')" :key="stat.id" 
         class="bg-white rounded-xl p-4 shadow-sm border border-gray-300 transition-all hover:shadow-md hover:border-blue-200 group relative overflow-hidden">
                 <div class="relative z-10 flex flex-col gap-2">
                    <div :class="['w-8 h-8 rounded-lg flex items-center justify-center transition-transform group-hover:scale-105', stat.bg, stat.color]">
                       <component :is="stat.icon" class="w-4 h-4" />
                    </div>
                    <div class="space-y-0.5">
                       <p class="text-[10px] font-black text-slate-400 uppercase tracking-tight truncate">{{ stat.label }}</p>
                       <h3 class="text-base font-black text-primary tracking-tighter truncate">{{ stat.value }}</h3>
                    </div>
                 </div>
              </div>
           </div>
        </div>

        <!-- Right Side: Operational Summary -->
        <div :class="[can('dashboard.valuation') ? 'lg:col-span-7' : 'lg:col-span-12', 'space-y-4']">
           <div class="flex items-center gap-3 mb-2">
              <div class="p-1.5 bg-primary/5 rounded-lg border border-primary/10">
                 <Package class="w-3.5 h-3.5 text-primary" />
              </div>
              <h3 class="text-[10px] font-black text-primary uppercase tracking-[0.2em] italic">Inventory Tasks</h3>
           </div>
           <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
    <div v-for="stat in stats.filter(s => s.group === 'operational')" :key="stat.id" 
         class="bg-white rounded-xl p-4 shadow-sm border border-gray-300 transition-all hover:shadow-md hover:border-primary/20 group relative overflow-hidden">
                 <div class="relative z-10 flex flex-col gap-2">
                    <div class="flex justify-between items-start">
                       <div :class="['w-8 h-8 rounded-lg flex items-center justify-center transition-transform group-hover:scale-105', stat.bg, stat.color]">
                          <component :is="stat.icon" class="w-4 h-4" />
                       </div>
                       <div v-if="stat.id.includes('pending') && parseInt(stat.value) > 0" class="w-2 h-2 bg-rose-500 rounded-full animate-ping"></div>
                    </div>
                    <div class="space-y-0.5">
                       <p class="text-[10px] font-black text-slate-400 uppercase tracking-tight truncate">{{ stat.label }}</p>
                       <h3 class="text-base font-black text-primary tracking-tighter">{{ stat.value }}</h3>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      </div>

      <!-- Main Content Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-8">
         <div class="bg-white rounded-xl shadow-sm border border-gray-300 p-0 h-[400px] flex flex-col transition-all hover:shadow-md relative overflow-hidden">
              <div v-if="isUpdating" class="absolute inset-0 bg-white/40 backdrop-blur-[1px] z-20 flex items-center justify-center">
                 <Loader2 class="w-8 h-8 text-primary animate-spin" />
              </div>

              <!-- Chart Header -->
              <div class="p-6 pb-2">
                 <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-10">
                    <div class="flex items-center gap-3">
                       <div class="p-2 bg-accent/10 rounded-xl border border-accent/20">
                          <TrendingUp class="w-4 h-4 text-accent" />
                       </div>
                       <div>
                          <h3 class="text-sm font-black text-primary uppercase tracking-widest">ການເຄື່ອນໄຫວສາງ</h3>
                          <p class="text-[10px] font-bold text-slate-400 italic uppercase tracking-widest">{{ periods.find(p => p.id === period)?.label }} Movement</p>
                       </div>
                    </div>

                    <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                      <button 
                        v-for="m in chartModes" :key="m.id" @click="chartMode = m.id as any"
                        :class="['px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2', chartMode === m.id ? 'bg-white text-primary shadow-sm' : 'text-slate-400 hover:text-slate-600']"
                      >
                        <component :is="m.icon" class="w-3 h-3" />
                        {{ m.label }}
                      </button>
                    </div>
                 </div>
              </div>
              
              <div class="flex-1 w-full px-4">
                 <client-only>
                    <apexchart v-if="chartRawData.length > 0" :key="chartMode" type="area" height="100%" :options="chartOptions" :series="series" />
                    <div v-else class="w-full h-full flex flex-col items-center justify-center opacity-20"><TrendingDown class="w-12 h-12 mb-2" /><span class="text-xs font-black uppercase tracking-widest italic text-center">ບໍ່ມີຂໍ້ມູນ</span></div>
                 </client-only>
              </div>

              <!-- Compact Chart Summary -->
              <div class="bg-slate-50/50 border-t border-slate-100 px-6 py-3 grid grid-cols-3 gap-6">
                 <div class="flex flex-col gap-0.5">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">{{ chartMode === 'quantity' ? 'ຮັບເຂົ້າລວມ' : 'ມູນຄ່າຮັບລວມ' }}</span>
                    <span class="text-xs font-black text-emerald-600">{{ chartMode === 'quantity' ? formatNumber(chartSummary.totalIn) : formatCurrency(chartSummary.totalIn) }}</span>
                 </div>
                 <div class="flex flex-col gap-0.5 border-x border-slate-200 px-6">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">{{ chartMode === 'quantity' ? 'ເບີກຈ່າຍລວມ' : 'ມູນຄ່າເບີກລວມ' }}</span>
                    <span class="text-xs font-black text-primary">{{ chartMode === 'quantity' ? formatNumber(chartSummary.totalOut) : formatCurrency(chartSummary.totalOut) }}</span>
                 </div>
                 <div class="flex flex-col gap-0.5">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest">ສ່ວນຕ່າງ (Balance)</span>
                    <span :class="['text-xs font-black', chartSummary.balance >= 0 ? 'text-blue-600' : 'text-rose-600']">{{ chartMode === 'quantity' ? formatNumber(chartSummary.balance) : formatCurrency(chartSummary.balance) }}</span>
                 </div>
              </div>
           </div>
        </div>

      <div v-if="can('transactions.view')" class="lg:col-span-4">
         <div class="bg-white rounded-xl shadow-sm border border-gray-300 p-6 h-[400px] flex flex-col transition-all hover:shadow-md relative overflow-hidden">
              <div class="flex items-center gap-3 mb-6">
                <div class="p-2 bg-primary/10 rounded-xl border border-primary/20"><History class="w-4 h-4 text-primary" /></div>
                <h3 class="text-[11px] font-black text-primary uppercase tracking-widest">ທຸລະກຳຫຼ້າສຸດ</h3>
              </div>
              <div class="flex-1 space-y-4 overflow-y-auto pr-1 custom-scrollbar">
                 <div v-for="act in recentActivities" :key="act.id" class="flex items-center gap-3 group border-b border-slate-50 pb-4 last:border-0 last:pb-0">
                    <div :class="['w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all border', act.type === 'in' ? 'bg-emerald-50 text-emerald-500 border-emerald-100' : 'bg-rose-50 text-rose-500 border-rose-100']">
                       <ArrowUpRight v-if="act.type === 'in'" class="w-4 h-4" />
                       <ArrowDownRight v-else class="w-4 h-4" />
                    </div>
                    <div class="flex-1 min-w-0">
                       <h4 class="text-[11px] font-black text-slate-700 truncate uppercase tracking-tight">{{ act.title }}</h4>
                       <div class="flex justify-between items-center mt-0.5">
                          <span class="text-[9px] font-bold text-slate-400 uppercase">{{ act.time }}</span>
                          <span class="text-[11px] font-black text-primary tracking-tighter">{{ act.amount }}</span>
                       </div>
                    </div>
                 </div>
              </div>
              <NuxtLink to="/inventory/transactions" class="mt-4 py-2 bg-slate-50 rounded-xl text-[10px] font-black text-slate-400 hover:text-primary hover:bg-primary/5 transition-all uppercase tracking-widest text-center">
                View All History
              </NuxtLink>
           </div>
        </div>
      </div>

      <!-- Analytical Tables Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 pb-10">
      <div v-if="can('dashboard.valuation')" class="bg-white rounded-xl shadow-sm border border-gray-300 p-5 transition-all hover:shadow-md">
           <div class="flex justify-between items-center mb-5">
              <div class="flex items-center gap-2">
                 <div class="p-1.5 bg-blue-50 rounded-lg border border-blue-100"><Wallet class="w-3.5 h-3.5 text-blue-500" /></div>
                 <h3 class="text-[11px] font-black text-slate-500 uppercase tracking-widest">ວັດສະດຸມູນຄ່າສູງ</h3>
              </div>
              <NuxtLink to="/reports/inventory/valuation" class="text-[9px] font-black text-primary/40 hover:text-primary transition-colors uppercase tracking-widest">View All</NuxtLink>
           </div>
           <div class="space-y-1.5">
              <div v-for="item in highValueItems" :key="item.materialId" class="flex justify-between items-center p-2.5 rounded-xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100 group">
                 <div class="flex flex-col min-w-0">
                    <span class="text-[11px] font-black text-slate-700 truncate uppercase tracking-tight">{{ item.materialName }}</span>
                    <span class="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Stock: {{ formatNumber(item.quantity) }}</span>
                 </div>
                 <span class="text-[11px] font-black text-blue-600 tracking-tighter shrink-0 ml-4">{{ formatCurrency(item.value) }}</span>
              </div>
              <div v-if="highValueItems.length === 0" class="py-10 text-center opacity-10"><Package class="w-8 h-8 mx-auto mb-1" /><p class="text-[9px] font-black uppercase">No Data</p></div>
           </div>
        </div>

      <div v-if="can('stock.view')" class="bg-white rounded-xl shadow-sm border border-gray-300 p-5 transition-all hover:shadow-md">
           <div class="flex justify-between items-center mb-5">
              <div class="flex items-center gap-2">
                 <div class="p-1.5 bg-rose-50 rounded-lg border border-rose-100"><AlertTriangle class="w-3.5 h-3.5 text-rose-500" /></div>
                 <h3 class="text-[11px] font-black text-slate-500 uppercase tracking-widest">ວັດສະດຸໃກ້ໝົດສາງ</h3>
              </div>
              <NuxtLink to="/reports/inventory/low-stock" class="text-[9px] font-black text-primary/40 hover:text-primary transition-colors uppercase tracking-widest">Manage</NuxtLink>
           </div>
           <div class="space-y-1.5">
              <div v-for="item in lowStockItems" :key="item.id" class="flex justify-between items-center p-2.5 rounded-xl hover:bg-rose-50/50 transition-all border border-transparent hover:border-rose-100 group">
                 <div class="flex flex-col min-w-0">
                    <span class="text-[11px] font-black text-slate-700 truncate uppercase tracking-tight">{{ item.materialName }}</span>
                    <span class="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Safety: {{ item.reorderPoint }}</span>
                 </div>
                 <div class="flex flex-col items-end shrink-0 ml-4">
                    <span class="text-[11px] font-black text-rose-600 tracking-tighter">{{ item.currentQty }}</span>
                    <span class="text-[8px] font-black text-rose-400 uppercase tracking-widest leading-none">Low Stock</span>
                 </div>
              </div>
              <div v-if="lowStockItems.length === 0" class="py-10 text-center opacity-10"><CheckCircle class="w-8 h-8 mx-auto mb-1 text-emerald-500" /><p class="text-[9px] font-black uppercase">Stock Healthy</p></div>
           </div>
        </div>

      <div v-if="can('stock.view')" class="bg-white rounded-xl shadow-sm border border-gray-300 p-5 transition-all hover:shadow-md">
           <div class="flex justify-between items-center mb-5">
              <div class="flex items-center gap-2">
                 <div class="p-1.5 bg-orange-50 rounded-lg border border-orange-100"><Calendar class="w-3.5 h-3.5 text-orange-500" /></div>
                 <h3 class="text-[11px] font-black text-slate-500 uppercase tracking-widest">ວັດສະດຸໃກ້ໝົດອາຍຸ</h3>
              </div>
              <NuxtLink to="/reports/inventory/summary" class="text-[9px] font-black text-primary/40 hover:text-primary transition-colors uppercase tracking-widest">Track</NuxtLink>
           </div>
           <div class="space-y-1.5">
              <div v-for="item in nearingExpiryItems" :key="item.id" class="flex justify-between items-center p-2.5 rounded-xl hover:bg-orange-50/50 transition-all border border-transparent hover:border-orange-100 group">
                 <div class="flex flex-col min-w-0">
                    <span class="text-[11px] font-black text-slate-700 truncate uppercase tracking-tight">{{ item.materialName }}</span>
                    <span class="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Lot: {{ item.lotNumber || '---' }}</span>
                 </div>
                 <div class="flex flex-col items-end shrink-0 ml-4">
                    <span class="text-[11px] font-black text-orange-600 tracking-tighter">{{ formatDate(item.expiryDate) }}</span>
                    <span class="text-[8px] font-black text-orange-400 uppercase tracking-widest leading-none">Expiring</span>
                 </div>
              </div>
              <div v-if="nearingExpiryItems.length === 0" class="py-10 text-center opacity-10"><ShieldCheck class="w-8 h-8 mx-auto mb-1 text-blue-500" /><p class="text-[9px] font-black uppercase">No Expiry Issue</p></div>
           </div>
        </div>
      </div>
    </div>
  </div>
</template>
