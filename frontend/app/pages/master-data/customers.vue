<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import { useApiStore } from '~/stores/api'
import { useDebounce } from '~/composables/useDebounce'
import { useAlertStore } from '~/stores/alert'
import { useToastStore } from '~/stores/toast'
import { 
  Search, 
  Plus, 
  Edit3, 
  Trash2, 
  UserCircle, 
  Phone, 
  Mail, 
  MapPin, 
  ArrowUpDown, 
  ChevronUp, 
  ChevronDown,
  Contact
} from 'lucide-vue-next'
import CustomerModal from '~/components/MasterData/CustomerModal.vue'
import { usePermission } from '~/composables/usePermission'

definePageMeta({ 
  layout: 'default',
  permission: 'customers.view'
})

const api = useApiStore()
const alert = useAlertStore()
const toast = useToastStore()
const { can } = usePermission()

interface Customer {
  id: number | null
  name: string
  contactPerson?: string
  phone?: string
  email?: string
  address?: string
  taxId?: string
}

// ========== State ==========
const customers = ref<Customer[]>([])
const loading = ref(false)

// Pagination & Sorting
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)))

const sortBy = ref('id')
const sortDirection = ref<'asc' | 'desc'>('asc')

// Search
const search = ref('')
const debouncedSearch = useDebounce(search, 500)

// Modal State
const showModal = ref(false)
const selectedId = ref<number | null>(null)

// ========== Fetch Data ==========
const fetchCustomers = async (): Promise<void> => {
  loading.value = true
  try {
    const res = await api.get<{ data: Customer[], meta: { total: number } }>('/customers', {
      page: currentPage.value,
      per_page: perPage.value,
      search: debouncedSearch.value,
      sort_by: sortBy.value,
      sort_direction: sortDirection.value
    })
    customers.value = res.data || []
    totalItems.value = res.meta?.total || 0
  } catch (err) {
    console.error('Fetch customers error:', err)
  } finally {
    loading.value = false
  }
}

// ========== Sorting Logic ==========
const toggleSort = (column: string) => {
  if (sortBy.value === column) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = column
    sortDirection.value = 'asc'
  }
  fetchCustomers()
}

// ========== Watchers ==========
watch(debouncedSearch, () => {
  currentPage.value = 1
  fetchCustomers()
})

watch([currentPage, perPage], () => {
  fetchCustomers()
})

// ========== Operations ==========
const openAdd = () => {
  selectedId.value = null
  showModal.value = true
}

const openEdit = (id: number) => {
  selectedId.value = id
  showModal.value = true
}

const confirmDelete = async (id: number) => {
  try {
    const res = await api.remove<any>('/customers', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      const canHard = res.data.canHardDelete
      
      alert.show({
        title: 'ຢືນຢັນການລຶບລູກຄ້າ',
        message: 'ກະລຸນາເລືອກຮູບແບບການລຶບທີ່ທ່ານຕ້ອງການ:',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white hover:bg-amber-600 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm',
            action: async () => {
              await api.patch(`/customers/${id}/soft-delete`)
              fetchCustomers()
              toast.success('ປິດການໃຊ້ງານລູກຄ້າສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: `${canHard ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2 rounded-xl font-bold text-xs transition-all`,
            action: async () => {
              if (!canHard) return
              
              const hasAny = refs.salesOrders > 0
              if (hasAny) {
                setTimeout(() => {
                  alert.show({
                    title: 'ຢືນຢັນລຶບລາຍການທີ່ຕິດພັນ',
                    message: 'ລູກຄ້ານີ້ມີຂໍ້ມູນໃບສັ່ງຂາຍ ຫຼື ທຸລະກຳຕິດພັນຢູ່. ຖ້າທ່ານລຶບຖາວອນ ຂໍ້ມູນເຫຼົ່ານັ້ນຈະຖືກລຶບອອກນຳ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                    type: 'error',
                    confirmText: 'ຢືນຢັນລຶບທັງໝົດ',
                    onConfirm: async () => {
                      await api.remove('/customers', id, { params: { force: 'true' } })
                      fetchCustomers()
                      toast.success('ລຶບລູກຄ້າ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງສຳເລັດ')
                    }
                  })
                }, 300)
              } else {
                await api.remove('/customers', id, { params: { force: 'true' } })
                fetchCustomers()
                toast.success('ລຶບລູກຄ້າຖາວອນສຳເລັດ')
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
            <div class="grid grid-cols-1 gap-2">
              <div class="bg-white p-2 rounded-xl border border-slate-100 flex justify-between items-center px-3">
                <span class="text-[11px] text-slate-500 font-medium">ໃບສັ່ງຂາຍ (SO):</span>
                <span class="text-xs font-bold ${refs.salesOrders > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.salesOrders}</span>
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
    
    // No references found -> Ask for simple confirmation before actual delete
    alert.show({
      title: 'ຢືນຢັນການລຶບ',
      message: 'ທ່ານແນ່ໃຈແທ້ບໍວ່າຕ້ອງການລຶບລູກຄ້ານີ້?',
      type: 'warning',
      confirmText: 'ຢືນຢັນລຶບ',
      onConfirm: async () => {
        await api.remove('/customers', id)
        fetchCustomers()
        toast.success('ລຶບລູກຄ້າສຳເລັດ')
      }
    })
  } catch (err: any) {
    alert.error(err.response?.data?.message || 'ບໍ່ສາມາດລຶບໄດ້')
  }
}

const route = useRoute()

onMounted(() => {
  if (route.query.search) {
    search.value = String(route.query.search)
  }
  fetchCustomers()
})
</script>

<template>
  <div class="space-y-5">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1">
      <div>
        <h1 class="text-xl font-black text-primary tracking-tight flex items-center gap-2">
          <UserCircle class="w-5 h-5" />
          ຈັດການລູກຄ້າ
        </h1>
        <p class="text-gray-600 text-xs mt-1.5 font-medium italic opacity-70 uppercase tracking-widest leading-none">ຈັດການຂໍ້ມູນລູກຄ້າ ແລະ ຂໍ້ມູນການຕິດຕໍ່</p>
      </div>
      <button
        v-if="can('customers.create')"
        @click="openAdd"
        class="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[11px] font-black rounded-xl shadow-lg shadow-primary/20 hover:bg-primary/90 hover:-translate-y-0.5 transition-all uppercase tracking-widest font-sans border-b-4 border-primary/20"
      >
        <Plus class="w-4 h-4" />
        ເພີ່ມລູກຄ້າໃໝ່
      </button>
    </div>

    <!-- Filters & Search Bar -->
    <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 font-sans mx-1 transition-all hover:shadow-md">
      <div class="flex flex-col md:flex-row gap-4">
        <!-- Search -->
        <div class="relative flex-grow group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາຊື່ລູກຄ້າ, ເບີໂທ, ຫຼື ຜູ້ຕິດຕໍ່..." 
            class="w-full pl-10 pr-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all uppercase tracking-tighter"
          />
        </div>
      </div>
    </div>

    <!-- Data Table -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden font-sans mx-1 transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-xs text-left">
          <thead>
            <tr class="bg-gray-50/80 border-b border-gray-200">
              <th class="px-5 py-4 w-16 text-[11px] font-black text-gray-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors italic leading-none" @click="toggleSort('id')">
                <div class="flex items-center gap-1">
                  ID
                  <ArrowUpDown v-if="sortBy !== 'id'" class="w-3 h-3 opacity-30" />
                  <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                  <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-5 py-4 text-[11px] font-black text-gray-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors italic leading-none" @click="toggleSort('name')">
                <div class="flex items-center gap-1">
                   ຊື່ລູກຄ້າ / ບໍລິສັດ
                   <ArrowUpDown v-if="sortBy !== 'name'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-5 py-4 text-[11px] font-black text-gray-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors hidden sm:table-cell italic leading-none" @click="toggleSort('contactPerson')">
                <div class="flex items-center gap-1">
                   ຜູ້ຕິດຕໍ່
                   <ArrowUpDown v-if="sortBy !== 'contactPerson'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-5 py-4 text-[11px] font-black text-gray-500 uppercase tracking-widest cursor-pointer hover:text-primary transition-colors italic leading-none" @click="toggleSort('phone')">
                <div class="flex items-center gap-1">
                   ຂໍ້ມູນຕິດຕໍ່
                   <ArrowUpDown v-if="sortBy !== 'phone'" class="w-3 h-3 opacity-30" />
                   <ChevronUp v-else-if="sortDirection === 'asc'" class="w-3 h-3 text-primary" />
                   <ChevronDown v-else class="w-3 h-3 text-primary" />
                </div>
              </th>
              <th class="px-5 py-4 text-[11px] font-black text-gray-500 uppercase tracking-widest hidden lg:table-cell italic leading-none">ທີ່ຢູ່</th>
              <th class="px-5 py-4 text-center text-[11px] font-black text-gray-500 uppercase tracking-widest w-24 italic leading-none shadow-inner">ACTIONS</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 italic">
            <template v-if="loading && customers.length === 0">
              <UiSkeleton type="table-row" :count="perPage" />
            </template>
            <tr v-for="c in customers" :key="c.id ?? 0" class="hover:bg-primary/[0.01] transition-colors group not-italic group/row">
              <td class="px-5 py-4 font-black text-gray-400 text-xs">{{ c.id }}</td>
              <td class="px-5 py-4">
                <div class="flex items-center gap-3">
                   <div class="w-9 h-9 bg-gray-50 rounded-xl flex items-center justify-center text-gray-300 group-hover/row:bg-primary group-hover/row:text-white transition-all shadow-sm">
                      <UserCircle class="w-5 h-5" />
                   </div>
                   <div class="flex flex-col max-w-[250px] overflow-hidden">
                     <span class="font-black text-gray-800 tracking-tight text-xs truncate uppercase group-hover/row:text-primary transition-colors">{{ c.name }}</span>
                     <span v-if="c.taxId" class="text-[11px] text-gray-400 font-bold uppercase tracking-widest mt-0.5 opacity-60">TAX ID: {{ c.taxId }}</span>
                   </div>
                </div>
              </td>
              <td class="px-5 py-4 hidden sm:table-cell">
                <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50/50 rounded-xl border border-blue-100/50 group-hover/row:bg-blue-100 transition-colors">
                   <Contact class="w-3 h-3 text-blue-400" />
                   <span class="text-[11px] font-black text-blue-600 uppercase tracking-tighter">{{ c.contactPerson || 'N/A' }}</span>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="flex flex-col">
                   <div class="flex items-center gap-1.5 font-black text-gray-700 text-[11px]">
                      <Phone class="w-3 h-3 text-primary opacity-40 shadow-sm" />
                      {{ c.phone || '---' }}
                   </div>
                   <div v-if="c.email" class="flex items-center gap-1.5 font-bold text-gray-400 text-[11px] mt-1 italic opacity-60">
                      <Mail class="w-3 h-3 text-gray-300 shadow-sm" />
                      {{ c.email }}
                   </div>
                </div>
              </td>
              <td class="px-5 py-4 hidden lg:table-cell">
                <div class="flex items-start gap-1.5 max-w-[200px] overflow-hidden">
                   <MapPin class="w-3.5 h-3.5 text-rose-400 opacity-40 flex-shrink-0 mt-0.5 shadow-sm" />
                   <span class="text-[11px] text-gray-500 font-medium italic truncate leading-relaxed group-hover/row:text-gray-700 transition-colors">{{ c.address || '---' }}</span>
                </div>
              </td>
              <td class="px-5 py-4 text-center">
                <div class="flex items-center justify-center gap-1">
                  <button v-if="can('customers.edit')" @click="openEdit(c.id!)" class="p-2.5 bg-gray-50 text-gray-400 hover:text-primary hover:bg-white rounded-xl transition-all shadow-sm border border-transparent hover:border-primary/20 transform active:scale-95"><Edit3 class="w-4 h-4 shadow-sm" /></button>
                  <button v-if="can('customers.delete')" @click="confirmDelete(c.id!)" class="p-2.5 bg-gray-50 text-gray-400 hover:text-rose-500 hover:bg-white rounded-xl transition-all shadow-sm border border-transparent hover:border-rose-200 transform active:scale-95"><Trash2 class="w-4 h-4 shadow-sm" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="customers.length === 0 && !loading">
               <td colspan="6" class="px-6 py-24 text-center text-gray-300">
                <div class="flex flex-col items-center gap-4 opacity-10 group hover:opacity-100 transition-opacity italic">
                  <UserCircle class="w-20 h-20 mb-2 group-hover:scale-110 transition-transform duration-700" />
                  <div class="space-y-1">
                    <p class="text-[11px] font-black uppercase tracking-[0.4em]">ບໍ່ມີລາຍຊື່ລູກຄ້າ</p>
                    <p class="text-[11px] font-bold text-gray-400 uppercase tracking-widest italic opacity-50 leading-none">ເລີ່ມຕົ້ນໂດຍການເພີ່ມລາຍຊື່ລູກຄ້າທຳອິດຂອງທ່ານ</p>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Wrap -->
      <div v-if="totalItems > 0" class="border-t border-gray-100 px-8 py-5 bg-gray-50/20 flex items-center justify-between font-sans">
         <p class="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] italic leading-none opacity-60">ຈຳນວນທັງໝົດ: {{ totalItems }} ລາຍການ</p>
         <UiPagination
           :current-page="currentPage"
           :total-pages="totalPages"
           :total-items="totalItems"
           :items-per-page="perPage"
           @update:current-page="currentPage = $event"
           @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; fetchCustomers() }"
         />
      </div>
    </div>

    <!-- Customer Modal -->
    <CustomerModal 
      :show="showModal" 
      :id="selectedId" 
      @close="showModal = false" 
      @saved="fetchCustomers" 
    />
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 3px;
  height: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
.animate-shake {
  animation: shake 0.4s ease-in-out;
}
.animate-fade {
  animation: fadeIn 0.4s ease-out;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
