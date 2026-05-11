<script setup lang="ts">
import { 
  Plus, 
  Landmark, 
  PieChart, 
  TrendingDown, 
  Search, 
  Edit3, 
  Trash2, 
  RefreshCcw,
  ChevronDown,
  ArrowRight
} from 'lucide-vue-next'
import { useApiStore } from '~/stores/api'
import { useToastStore } from '~/stores/toast'
import { useAlertStore } from '~/stores/alert'
import AccountModal from '~/components/Accounting/AccountModal.vue'
const { formatNumber, formatCurrency } = useFormatter()

const { can } = usePermission()

definePageMeta({ 
  layout: 'default',
  permission: 'accounts.view'
})

interface Account {
  id: number
  code: string
  nameLa: string
  nameEn: string
  type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
  parentId?: number | null
  balance: number
}

const api = useApiStore()
const toast = useToastStore()
const alert = useAlertStore()

// ========== State ==========
const isLoading = ref(false)
const search = ref('')
const accounts = ref<Account[]>([])
const pagination = ref({
  page: 1,
  perPage: 10,
  totalItems: 0,
  totalPages: 0
})

// Modal State
const isModalOpen = ref(false)
const selectedId = ref<number | null>(null)

// Summary State
const summaryData = ref({
  totalAssets: 0,
  totalLiabilities: 0,
  expenseMonth: 0
})

// ========== Logic ==========
const fetchData = async () => {
  isLoading.value = true
  try {
    const response = await api.get('/accounts', {
      page: pagination.value.page,
      perPage: pagination.value.perPage,
      search: search.value
    })
    accounts.value = response.data || []
    pagination.value.totalItems = response.meta?.total || 0
    pagination.value.totalPages = response.meta?.lastPage || 0
  } catch (err) {
    console.error('Fetch Accounts Error:', err)
  } finally {
    isLoading.value = false
  }
}

const fetchSummary = async () => {
  try {
    const res = await api.get('/accounts/summary')
    summaryData.value = res.data || res
  } catch (err) {
    console.error('Fetch Summary Error:', err)
  }
}

const openAdd = () => {
  selectedId.value = null
  isModalOpen.value = true
}

const openEdit = (id: number) => {
  selectedId.value = id
  isModalOpen.value = true
}

const deleteAccount = async (id: number) => {
  try {
    const res = await api.remove<any>('/accounts', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      const canHard = res.data.canHardDelete
      
      alert.show({
        title: 'ຢືນຢັນການລຶບບັນຊີ',
        message: 'ກະລຸນາເລືອກຮູບແບບການລຶບທີ່ທ່ານຕ້ອງການ:',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white hover:bg-amber-600 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm',
            action: async () => {
              await api.patch(`/accounts/${id}/soft-delete`)
              fetchData()
              toast.success('ປິດການໃຊ້ງານບັນຊີສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: `${canHard ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2 rounded-xl font-bold text-xs transition-all`,
            action: async () => {
              if (!canHard) return
              
              const hasAny = refs.subAccounts > 0 || refs.categories > 0 || refs.purchaseOrders > 0 || refs.jobs > 0 || refs.journals > 0
              if (hasAny) {
                setTimeout(() => {
                  alert.show({
                    title: 'ຢືນຢັນລຶບລາຍການທີ່ຕິດພັນ',
                    message: 'ບັນຊີນີ້ມີຂໍ້ມູນບັນຊີຍ່ອຍ ຫຼື ທຸລະກຳຕິດພັນຢູ່. ຖ້າທ່ານລຶບຖາວອນ ຂໍ້ມູນເຫຼົ່ານັ້ນຈະຖືກລຶບອອກນຳ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                    type: 'error',
                    confirmText: 'ຢືນຢັນລຶບທັງໝົດ',
                    onConfirm: async () => {
                      await api.remove('/accounts', id, { params: { force: 'true' } })
                      fetchData()
                      toast.success('ລຶບບັນຊີ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງສຳເລັດ')
                    }
                  })
                }, 300)
              } else {
                await api.remove('/accounts', id, { params: { force: 'true' } })
                fetchData()
                toast.success('ລຶບບັນຊີຖາວອນສຳເລັດ')
              }
            }
          }
        ],
        html: `
          <div class="mt-4 text-left p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
            <p class="text-[10px] font-black text-slate-400 uppercase mb-3 tracking-widest flex items-center gap-2">
              <span class="w-2 h-2 bg-amber-400 rounded-full animate-pulse"></span>
              ຂໍ້ມູນທີ່ຕິດພັນໃນລະບົບ
            </p>
            <div class="grid grid-cols-2 gap-2">
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ບັນຊີຍ່ອຍ:</span>
                <span class="text-xs font-bold ${refs.subAccounts > 0 ? 'text-amber-600' : 'text-slate-400'}">${refs.subAccounts}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ໝວດໝູ່:</span>
                <span class="text-xs font-bold ${refs.categories > 0 ? 'text-amber-600' : 'text-slate-400'}">${refs.categories}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ໃບສັ່ງຊື້ (PO):</span>
                <span class="text-xs font-bold ${refs.purchaseOrders > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.purchaseOrders}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ວຽກ (Job):</span>
                <span class="text-xs font-bold ${refs.jobs > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.jobs}</span>
              </div>
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3 col-span-2">
                <span class="text-[11px] text-slate-500 font-medium">ບັນທຶກບັນຊີ (Journal):</span>
                <span class="text-xs font-bold ${refs.journals > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.journals}</span>
              </div>
            </div>
            ${!canHard ? '<p class="mt-3 text-[10px] text-rose-500 font-bold italic leading-tight">* ບໍ່ສາມາດລຶບຖາວອນໄດ້ ເນື່ອງຈາກມີເອກະສານອ້າງອີງທີ່ສຳຄັນ</p>' : ''}
          </div>
        `,
        cancelText: 'ຍົກເລີກ',
        onCancel: () => {}
      })
      return
    }
    
    fetchData()
    toast.success('ລຶບບັນຊີສຳເລັດ')
  } catch (err: any) {
    alert.error(err.response?.data?.message || 'ບໍ່ສາມາດລຶບໄດ້')
  }
}

onMounted(() => {
  fetchData()
  fetchSummary()
})

watch(search, () => {
  pagination.value.page = 1
  fetchData()
})

const handlePageChange = (page: number) => {
  pagination.value.page = page
  fetchData()
}
</script>

<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div>
        <h1 class="text-lg font-black text-primary tracking-tight flex items-center gap-2">
          <Landmark class="w-5 h-5 shadow-sm" />
          ຜັງບັນຊີ (Chart of Accounts)
        </h1>
        <p class="text-gray-400 text-[11px] mt-1 font-medium italic opacity-80 uppercase tracking-widest">ຈັດການໂຄງສ້າງ ແລະ ລະຫັດບັນຊີສຳລັບການບັນທຶກລາຍການທາງການເງິນ</p>
      </div>
      <button 
        v-if="can('accounts.create')"
        @click="openAdd" 
        class="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest"
      >
        <Plus class="w-4 h-4 text-white" />
        ເພີ່ມບັນຊີໃໝ່
      </button>
    </div>

     <div v-if="can('dashboard.valuation')" class="grid grid-cols-1 md:grid-cols-3 gap-6 px-1">
        <div class="bg-gradient-to-br from-primary to-blue-900 p-8 rounded-2xl text-white flex flex-col justify-between shadow-xl shadow-primary/10 group overflow-hidden relative border border-white/10">
           <div class="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700"></div>
           <div class="relative z-10">
              <div class="flex justify-between items-start">
                 <Landmark class="w-8 h-8 text-blue-300 opacity-30 group-hover:rotate-12 transition-transform" />
                 <span class="text-[11px] font-black uppercase tracking-[0.2em] opacity-40">Total Assets</span>
              </div>
              <p class="text-2xl font-black mt-6 tracking-tighter">{{ formatCurrency(summaryData.totalAssets) }} <span class="text-[11px] opacity-40 uppercase ml-1 font-black leading-none">KIP</span></p>
           </div>
        </div>
        
        <div class="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between group overflow-hidden relative hover:shadow-md transition-all">
           <div class="absolute top-0 right-0 w-32 h-32 bg-red-50/50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700"></div>
           <div class="relative z-10">
              <div class="flex justify-between items-start">
                 <TrendingDown class="w-8 h-8 text-red-100 group-hover:rotate-12 transition-transform" />
                 <span class="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] leading-none">Total Liabilities</span>
              </div>
              <p class="text-2xl font-black text-primary mt-6 tracking-tighter">{{ formatCurrency(summaryData.totalLiabilities) }} <span class="text-[11px] text-gray-300 uppercase ml-1 font-black leading-none">KIP</span></p>
           </div>
        </div>
 
        <div class="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between group overflow-hidden relative hover:shadow-md transition-all">
           <div class="absolute top-0 right-0 w-32 h-32 bg-amber-50/50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700"></div>
           <div class="relative z-10">
              <div class="flex justify-between items-start">
                 <PieChart class="w-8 h-8 text-amber-100 group-hover:rotate-12 transition-transform" />
                 <span class="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] leading-none">Expense Month</span>
              </div>
              <p class="text-2xl font-black text-amber-600 mt-6 tracking-tighter">{{ formatCurrency(summaryData.expenseMonth) }} <span class="text-[11px] text-gray-300 uppercase ml-1 font-black leading-none">KIP</span></p>
           </div>
        </div>
     </div>

    <!-- Filters & Search -->
    <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mx-1 transition-all hover:shadow-md">
      <div class="flex flex-col md:flex-row gap-4">
        <div class="relative flex-1 group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາລະຫັດບັນຊີ, ຊື່ບັນຊີ..."
            class="w-full pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-100 rounded-xl text-xs font-black text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all outline-none"
          />
        </div>
        <div class="flex items-center gap-2">
           <button @click="fetchData" class="p-3 text-gray-300 hover:text-primary transition-all hover:rotate-180 duration-500 rounded-xl hover:bg-primary/5 border border-gray-100">
             <RefreshCcw class="w-4 h-4" />
           </button>
        </div>
      </div>
    </div>

    <!-- Data Table -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden font-sans mx-1 transition-all hover:shadow-md">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-xs text-left">
          <thead>
            <tr class="bg-gray-50/50 border-b border-gray-100 text-gray-400 font-black uppercase tracking-[0.2em] text-[11px]">
              <th class="px-6 py-5 w-32 leading-none">ລະຫັດບັນຊີ</th>
              <th class="px-6 py-5 leading-none">ຊື່ບັນຊີ / ລາຍລະອຽດ</th>
              <th class="px-6 py-5 leading-none">ປະເພດ</th>
              <th class="px-6 py-5 text-right leading-none">ຍອດເຫຼືອ</th>
              <th class="px-6 py-5 text-center leading-none shadow-inner w-24">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50/50">
            <template v-if="isLoading">
               <tr v-for="i in 5" :key="i" class="animate-pulse">
                  <td v-for="j in 5" :key="j" class="px-6 py-6"><div class="h-8 bg-gray-50/50 rounded-xl w-full"></div></td>
               </tr>
            </template>
            <tr v-else-if="accounts.length === 0" class="group">
               <td colspan="5" class="py-20 text-center opacity-30">
                  <div class="flex flex-col items-center gap-4">
                     <Landmark class="w-16 h-16 text-gray-300" />
                     <p class="font-black text-[11px] uppercase tracking-widest italic">ບໍ່ມີຂໍ້ມູນຜັງບັນຊີທີ່ຈະສະແດງ</p>
                  </div>
               </td>
            </tr>
            <tr v-for="acc in accounts" :key="acc.id" class="group hover:bg-primary/[0.01] transition-colors relative">
              <td class="px-6 py-5">
                <span class="px-3 py-1.5 bg-gray-50/80 border border-gray-100 rounded-xl font-mono font-black text-primary text-xs shadow-sm hover:translate-x-1 transition-transform inline-block">{{ acc.code }}</span>
              </td>
              <td class="px-6 py-5">
                <div class="flex flex-col gap-1.5">
                  <span class="font-black text-gray-800 text-[11px] uppercase tracking-tight leading-none">{{ acc.nameLa }}</span>
                  <span class="text-[11px] text-gray-400 font-black uppercase tracking-widest opacity-60 leading-none italic">{{ acc.nameEn || '---' }}</span>
                </div>
              </td>
              <td class="px-6 py-5">
                  <span 
                  class="px-3 py-1.5 rounded-xl text-[11px] font-black uppercase border tracking-widest shadow-sm leading-none"
                  :class="{
                    'bg-blue-50 text-blue-600 border-blue-100': acc.type?.toLowerCase() === 'asset',
                    'bg-red-50 text-red-600 border-red-100': acc.type?.toLowerCase() === 'liability',
                    'bg-orange-50 text-orange-600 border-orange-100': acc.type?.toLowerCase() === 'expense',
                    'bg-emerald-50 text-emerald-600 border-emerald-100': acc.type?.toLowerCase() === 'revenue',
                    'bg-purple-50 text-purple-600 border-purple-100': acc.type?.toLowerCase() === 'equity'
                  }"
                 >
                   {{ acc.type }}
                 </span>
              </td>
              <td class="px-6 py-5 text-right font-black">
                <div class="flex items-center justify-end gap-1.5">
                   <span class="text-gray-800 text-xs tracking-tight">{{ formatNumber(acc.balance || 0) }}</span>
                   <span class="text-[11px] text-gray-400 uppercase tracking-widest opacity-50">KIP</span>
                   <ArrowRight class="w-3 h-3 text-emerald-400 opacity-0 group-hover:opacity-100 translate-x-1 transition-all" />
                </div>
              </td>
              <td class="px-6 py-5 text-center">
                <div class="flex items-center justify-center gap-1.5 transition-all">
                  <button v-if="can('accounts.edit')" @click="openEdit(acc.id)" class="p-2 bg-slate-50 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm" title="ແກ້ໄຂ"><Edit3 class="w-4 h-4" /></button>
                  <button v-if="can('accounts.delete')" @click="deleteAccount(acc.id)" class="p-2 bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm" title="ລຶບ"><Trash2 class="w-4 h-4" /></button>
                </div>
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

    <!-- Modals -->
    <AccountModal 
      :show="isModalOpen" 
      :id="selectedId" 
      @close="isModalOpen = false" 
      @saved="fetchData" 
    />
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}
</style>

