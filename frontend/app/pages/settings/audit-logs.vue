<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { 
  History, 
  Search, 
  RefreshCcw, 
  User, 
  Database,
  Info,
  ChevronRight,
  Eye,
  Calendar
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useFormatter } from '~/composables/useFormatter'

definePageMeta({ 
  layout: 'default',
  permission: 'system.view'
})

const api = useApiStore()
const { formatDateTime } = useFormatter()

// ========== State ==========
const isLoading = ref(false)
const search = ref('')
const logs = ref<any[]>([])
const pagination = ref({
  page: 1,
  perPage: 15,
  totalItems: 0,
  totalPages: 0
})

const selectedLog = ref<any>(null)
const isDetailOpen = ref(false)

// ========== Logic ==========
const fetchData = async () => {
  isLoading.value = true
  try {
    const res = await api.get('/settings/audit-logs', {
      page: pagination.value.page,
      perPage: pagination.value.perPage,
      search: search.value
    })
    logs.value = res.data || []
    pagination.value.totalItems = res.meta?.total || 0
    pagination.value.totalPages = res.meta?.lastPage || 0
  } catch (err) {
    console.error('Fetch Logs Error:', err)
  } finally {
    isLoading.value = false
  }
}

const openDetail = (log: any) => {
  selectedLog.value = log
  isDetailOpen.value = true
}

const formatJson = (val: any) => {
  if (!val) return '---'
  try {
    const obj = typeof val === 'string' ? JSON.parse(val) : val
    return JSON.stringify(obj, null, 2)
  } catch (e) {
    return val
  }
}

const handlePageChange = (page: number) => {
  pagination.value.page = page
  fetchData()
}

onMounted(fetchData)

watch(search, () => {
  pagination.value.page = 1
  fetchData()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div>
        <h1 class="text-lg font-black text-primary tracking-tight flex items-center gap-2">
          <History class="w-5 h-5 shadow-sm" />
          ປະຫວັດການເຄື່ອນໄຫວ (Activity Logs)
        </h1>
        <p class="text-gray-400 text-[11px] mt-1 font-medium italic opacity-80 uppercase tracking-widest">ຕິດຕາມທຸກການປ່ຽນແປງຂໍ້ມູນ ແລະ ການເຂົ້າໃຊ້ງານລະບົບ</p>
      </div>
      <button @click="fetchData" class="p-3 text-gray-300 hover:text-primary transition-all hover:rotate-180 duration-500 rounded-xl hover:bg-primary/5 border border-gray-100 bg-white">
        <RefreshCcw class="w-4 h-4" />
      </button>
    </div>

    <!-- Filters -->
    <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mx-1">
      <div class="relative group">
        <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors" />
        <input
          v-model="search"
          type="text"
          placeholder="ຄົ້ນຫາການກະທຳ, ຊື່ຕາຕະລາງ, ຄຳອະທິບາຍ..."
          class="w-full pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-100 rounded-xl text-xs font-black text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all outline-none"
        />
      </div>
    </div>

    <!-- Table -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mx-1">
      <div class="overflow-x-auto">
        <table class="w-full text-xs text-left">
          <thead>
            <tr class="bg-gray-50/50 border-b border-gray-100 text-gray-400 font-black uppercase tracking-[0.2em] text-[10px]">
              <th class="px-6 py-5 w-48">ວັນທີ ແລະ ເວລາ</th>
              <th class="px-6 py-5 w-40">ຜູ້ໃຊ້ງານ</th>
              <th class="px-6 py-5 w-32">ການກະທຳ</th>
              <th class="px-6 py-5 w-40">ຕາຕະລາງ</th>
              <th class="px-6 py-5">ລາຍລະອຽດ</th>
              <th class="px-6 py-5 text-center w-20">ເບິ່ງ</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50/50">
            <template v-if="isLoading">
               <tr v-for="i in 5" :key="i" class="animate-pulse">
                  <td v-for="j in 6" :key="j" class="px-6 py-6"><div class="h-4 bg-gray-50 rounded w-full"></div></td>
               </tr>
            </template>
            <tr v-else v-for="log in logs" :key="log.id" class="group hover:bg-slate-50/50 transition-colors">
              <td class="px-6 py-5 font-mono text-[10px] text-slate-500">
                {{ formatDateTime(log.createdAt) }}
              </td>
              <td class="px-6 py-5">
                <div class="flex items-center gap-2">
                   <div class="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400">
                      <User class="w-3.5 h-3.5" />
                   </div>
                   <div class="flex flex-col">
                      <span class="font-black text-slate-700 text-[11px] leading-none">{{ log.user?.name || 'Unknown' }}</span>
                      <span class="text-[9px] text-slate-400 uppercase font-bold tracking-tighter mt-1">@{{ log.user?.username }}</span>
                   </div>
                </div>
              </td>
              <td class="px-6 py-5">
                 <span 
                   class="px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border"
                   :class="{
                     'bg-emerald-50 text-emerald-600 border-emerald-100': log.action === 'create',
                     'bg-blue-50 text-blue-600 border-blue-100': log.action === 'update',
                     'bg-rose-50 text-rose-600 border-rose-100': log.action === 'delete',
                     'bg-amber-50 text-amber-600 border-amber-100': log.action === 'login',
                     'bg-slate-50 text-slate-600 border-slate-100': log.action === 'logout'
                   }"
                 >
                    {{ log.action }}
                 </span>
              </td>
              <td class="px-6 py-5">
                 <div class="flex items-center gap-1.5 font-bold text-slate-500 uppercase tracking-tight text-[10px]">
                    <Database class="w-3 h-3 opacity-30" />
                    {{ log.tableName || '---' }}
                 </div>
              </td>
              <td class="px-6 py-5">
                 <p class="text-[11px] text-slate-600 line-clamp-1 font-medium italic opacity-70">{{ log.description || 'No description provided' }}</p>
              </td>
              <td class="px-6 py-5 text-center">
                 <button @click="openDetail(log)" class="p-2 text-slate-300 hover:text-primary transition-colors">
                    <Eye class="w-4 h-4" />
                 </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <div class="px-6 py-4 border-t border-gray-50 bg-gray-50/30">
        <UiPagination 
          :current-page="pagination.page" 
          :total-pages="pagination.totalPages" 
          :total-items="pagination.totalItems" 
          :items-per-page="pagination.perPage" 
          @update:current-page="handlePageChange"
        />
      </div>
    </div>

    <!-- Detail Modal -->
    <UiBaseModal :show="isDetailOpen" @close="isDetailOpen = false" title="ລາຍລະອຽດປະຫວັດການເຄື່ອນໄຫວ">
       <div v-if="selectedLog" class="space-y-6">
          <div class="grid grid-cols-2 gap-4">
             <div class="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <span class="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-1">ວັນທີ ແລະ ເວລາ</span>
                <span class="text-xs font-bold text-slate-700">{{ formatDateTime(selectedLog.createdAt) }}</span>
             </div>
             <div class="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <span class="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-1">IP Address</span>
                <span class="text-xs font-bold text-slate-700 font-mono">{{ selectedLog.ipAddress || '---' }}</span>
             </div>
          </div>

          <div v-if="selectedLog.oldValues || selectedLog.newValues" class="space-y-4">
             <div v-if="selectedLog.oldValues" class="space-y-2">
                <h4 class="text-[10px] font-black text-rose-500 uppercase tracking-widest flex items-center gap-2">
                   <span class="w-1.5 h-1.5 bg-rose-500 rounded-full"></span>
                   ຂໍ້ມູນກ່ອນການແກ້ໄຂ (Old Values)
                </h4>
                <pre class="p-4 bg-slate-900 rounded-2xl text-[10px] text-slate-300 overflow-x-auto font-mono leading-relaxed">{{ formatJson(selectedLog.oldValues) }}</pre>
             </div>
             <div v-if="selectedLog.newValues" class="space-y-2">
                <h4 class="text-[10px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-2">
                   <span class="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                   ຂໍ້ມູນຫຼັງການແກ້ໄຂ (New Values)
                </h4>
                <pre class="p-4 bg-slate-900 rounded-2xl text-[10px] text-slate-300 overflow-x-auto font-mono leading-relaxed">{{ formatJson(selectedLog.newValues) }}</pre>
             </div>
          </div>
          
          <div class="p-4 bg-amber-50/50 border border-amber-100 rounded-2xl flex gap-3">
             <Info class="w-4 h-4 text-amber-500 shrink-0" />
             <p class="text-[10px] text-amber-700 font-medium italic leading-relaxed">
                Log ນີ້ຖືກບັນທຶກໂດຍລະບົບອັດຕະໂນມັດ ແລະ ບໍ່ສາມາດແກ້ໄຂ ຫຼື ລຶບອອກໄດ້ ເພື່ອຄວາມໂປ່ງໃສໃນການກວດສອບ.
             </p>
          </div>
       </div>
    </UiBaseModal>
  </div>
</template>
