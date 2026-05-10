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
  Truck, 
  Phone, 
  Mail, 
  MapPin, 
  ArrowUpDown, 
  ChevronUp, 
  ChevronDown,
  Contact
} from 'lucide-vue-next'
import SupplierModal from '~/components/MasterData/SupplierModal.vue'
import { usePermission } from '~/composables/usePermission'

definePageMeta({ 
  layout: 'default',
  permission: 'suppliers.view'
})

const api = useApiStore()
const alert = useAlertStore()
const toast = useToastStore()
const { can } = usePermission()

interface Supplier {
  id: number | null
  name: string
  contactPerson?: string
  phone?: string
  email?: string
  address?: string
  isInternal?: boolean
}

// ========== State ==========
const suppliers = ref<Supplier[]>([])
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
const fetchSuppliers = async (): Promise<void> => {
  loading.value = true
  try {
    const res = await api.get<{ data: Supplier[], meta: { total: number } }>('/suppliers', {
      page: currentPage.value,
      per_page: perPage.value,
      search: debouncedSearch.value,
      sort_by: sortBy.value,
      sort_direction: sortDirection.value
    })
    suppliers.value = res.data || []
    totalItems.value = res.meta?.total || 0
  } catch (err) {
    console.error('Fetch suppliers error:', err)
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
  fetchSuppliers()
}

// ========== Watchers ==========
watch(debouncedSearch, () => {
  currentPage.value = 1
  fetchSuppliers()
})

watch([currentPage, perPage], () => {
  fetchSuppliers()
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
    const res = await api.remove<any>('/suppliers', id, { params: { checkOnly: 'true' } })
    
    if (res.success && res.message === 'FOUND_REFERENCES') {
      const refs = res.data.references
      const canHard = res.data.canHardDelete
      
      alert.show({
        title: 'ຢືນຢັນການລຶບຜູ້ສະໜອງ',
        message: 'ກະລຸນາເລືອກຮູບແບບການລຶບທີ່ທ່ານຕ້ອງການ:',
        type: 'warning',
        customButtons: [
          {
            text: 'ປິດການໃຊ້ງານ (Soft Delete)',
            class: 'bg-amber-500 text-white hover:bg-amber-600 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm',
            action: async () => {
              await api.patch(`/suppliers/${id}/soft-delete`)
              fetchSuppliers()
              toast.success('ປິດການໃຊ້ງານຜູ້ສະໜອງສຳເລັດ')
            }
          },
          {
            text: 'ລຶບຖາວອນ (Hard Delete)',
            class: `${canHard ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2 rounded-xl font-bold text-xs transition-all`,
            action: async () => {
              if (!canHard) return
              
              const hasAny = refs.purchaseOrders > 0
              if (hasAny) {
                setTimeout(() => {
                  alert.show({
                    title: 'ຢືນຢັນລຶບລາຍການທີ່ຕິດພັນ',
                    message: 'ຜູ້ສະໜອງນີ້ມີຂໍ້ມູນໃບບິນ ຫຼື ທຸລະກຳຕິດພັນຢູ່. ຖ້າທ່ານລຶບຖາວອນ ຂໍ້ມູນເຫຼົ່ານັ້ນຈະຖືກລຶບອອກນຳ. ທ່ານແນ່ໃຈແທ້ບໍ?',
                    type: 'error',
                    confirmText: 'ຢືນຢັນລຶບທັງໝົດ',
                    onConfirm: async () => {
                      await api.remove('/suppliers', id, { params: { force: 'true' } })
                      fetchSuppliers()
                      toast.success('ລຶບຜູ້ສະໜອງ ແລະ ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງສຳເລັດ')
                    }
                  })
                }, 300)
              } else {
                await api.remove('/suppliers', id, { params: { force: 'true' } })
                fetchSuppliers()
                toast.success('ລຶບຜູ້ສະໜອງຖາວອນສຳເລັດ')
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
                <span class="text-[11px] text-slate-500 font-medium">ໃບສັ່ງຊື້ (PO):</span>
                <span class="text-xs font-bold ${refs.purchaseOrders > 0 ? 'text-rose-600' : 'text-slate-400'}">${refs.purchaseOrders}</span>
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
      message: 'ທ່ານແນ່ໃຈແທ້ບໍວ່າຕ້ອງການລຶບຜູ້ສະໜອງນີ້?',
      type: 'warning',
      confirmText: 'ຢືນຢັນລຶບ',
      onConfirm: async () => {
        await api.remove('/suppliers', id)
        fetchSuppliers()
        toast.success('ລຶບຜູ້ສະໜອງສຳເລັດ')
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
  fetchSuppliers()
})
</script>

<template>
  <div class="space-y-5 flex flex-col animate-fade">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1 font-sans">
      <div>
        <h1 class="text-xl font-black text-primary tracking-tight flex items-center gap-2">
          <Truck class="w-5 h-5" />
          ລາຍຊື່ຜູ້ສະໜອງ
        </h1>
        <p class="text-gray-600 text-xs mt-1.5 font-medium italic opacity-70 uppercase tracking-widest leading-none">ຈັດການ ແລະ ບັນທຶກຂໍ້ມູນບໍລິສັດຜູ້ສະໜອງວັດສະດຸ</p>
      </div>
      <button
        v-if="can('suppliers.create')"
        @click="openAdd"
        class="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-[11px] font-black rounded-xl shadow-lg shadow-primary/20 hover:bg-primary/90 hover:-translate-y-0.5 transition-all uppercase tracking-widest border-b-4 border-primary/20 transform active:scale-95"
      >
        <Plus class="w-4 h-4 shadow-sm" />
        ເພີ່ມຜູ້ສະໜອງໃໝ່
      </button>
    </div>

    <!-- Filters & Search Bar -->
    <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 font-sans mx-1 transition-all hover:shadow-md">
      <div class="flex flex-col md:flex-row gap-4">
        <div class="relative flex-grow group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາຊື່ຜູ້ສະໜອງ, ເບີໂທ, ອີເມວ..." 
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
                   ຜູ້ສະໜອງ / ບໍລິສັດ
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
              <th class="px-5 py-4 text-[11px] font-black text-gray-500 uppercase tracking-widest italic leading-none">ການຕິດຕໍ່</th>
              <th class="px-5 py-4 text-[11px] font-black text-gray-500 uppercase tracking-widest hidden md:table-cell italic leading-none">ທີ່ຢູ່</th>
              <th class="px-5 py-4 text-center text-[11px] font-black text-gray-500 uppercase tracking-widest w-24 italic leading-none shadow-inner">ACTIONS</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 italic">
            <template v-if="loading && suppliers.length === 0">
              <UiSkeleton type="table-row" :count="perPage" />
            </template>
            <tr v-for="s in suppliers" :key="s.id ?? 0" class="hover:bg-primary/[0.01] transition-colors group group/row not-italic">
              <td class="px-5 py-4 font-black text-gray-400 text-xs">{{ s.id }}</td>
              <td class="px-5 py-4">
                <div class="flex items-center gap-3">
                   <div class="w-9 h-9 bg-gray-50 rounded-xl flex items-center justify-center text-gray-300 group-hover/row:bg-primary group-hover/row:text-white transition-all shadow-sm">
                      <Truck class="w-5 h-5 shadow-sm" />
                   </div>
                   <div class="flex flex-col max-w-[250px] overflow-hidden">
                      <span class="font-black text-gray-800 tracking-tight text-xs truncate uppercase group-hover/row:text-primary transition-colors leading-none mb-1">{{ s.name }}</span>
                      <span v-if="s.isInternal" class="text-[11px] px-1.5 py-0.5 bg-primary/10 text-primary rounded-lg font-black uppercase tracking-widest w-fit italic leading-none">ພາຍໃນ</span>
                   </div>
                </div>
              </td>
              <td class="px-5 py-4 hidden sm:table-cell">
                <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50/50 rounded-xl border border-blue-100/50 group-hover/row:bg-blue-100 transition-colors">
                   <Contact class="w-3 h-3 text-blue-400 shadow-sm" />
                   <span class="text-[11px] font-black text-blue-600 uppercase tracking-tighter">{{ s.contactPerson || 'N/A' }}</span>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="flex flex-col">
                   <div class="flex items-center gap-1.5 font-black text-gray-700 text-[11px]">
                      <Phone class="w-3 h-3 text-primary opacity-40 shadow-sm" />
                       {{ s.phone || '---' }}
                   </div>
                   <div v-if="s.email" class="flex items-center gap-1.5 font-bold text-gray-400 text-[11px] mt-1 italic opacity-60">
                      <Mail class="w-3 h-3 text-gray-300 shadow-sm" />
                      {{ s.email }}
                   </div>
                </div>
              </td>
              <td class="px-5 py-4 hidden md:table-cell">
                <div class="flex items-start gap-1.5 max-w-[200px] overflow-hidden leading-relaxed">
                   <MapPin class="w-3.5 h-3.5 text-rose-400 opacity-40 flex-shrink-0 mt-0.5 shadow-sm" />
                   <span class="text-[11px] text-gray-500 font-medium italic truncate group-hover/row:text-gray-700 transition-colors">{{ s.address || '---' }}</span>
                </div>
              </td>
              <td class="px-5 py-4 text-center">
                <div class="flex items-center justify-center gap-1">
                  <button v-if="can('suppliers.edit')" @click="openEdit(s.id!)" class="p-2.5 bg-gray-50 text-gray-400 hover:text-primary hover:bg-white rounded-xl transition-all shadow-sm border border-transparent hover:border-primary/20 transform active:scale-95"><Edit3 class="w-4 h-4 shadow-sm" /></button>
                  <button v-if="can('suppliers.delete')" @click="confirmDelete(s.id!)" class="p-2.5 bg-gray-50 text-gray-400 hover:text-rose-500 hover:bg-white rounded-xl transition-all shadow-sm border border-transparent hover:border-rose-200 transform active:scale-95"><Trash2 class="w-4 h-4 shadow-sm" /></button>
                </div>
              </td>
            </tr>
            <tr v-if="suppliers.length === 0 && !loading">
              <td colspan="6" class="px-6 py-24 text-center">
                <div class="flex flex-col items-center gap-4 opacity-10 group hover:opacity-100 transition-opacity italic">
                  <Truck class="w-20 h-20 mb-2 group-hover:scale-110 transition-transform duration-700" />
                  <div class="space-y-1">
                    <p class="text-[11px] font-black uppercase tracking-[0.4em]">ບໍ່ມີລາຍຊື່ຜູ້ສະໜອງ</p>
                    <p class="text-[11px] font-bold text-gray-400 uppercase tracking-widest italic opacity-50 leading-none">ຈັດການລາຍຊື່ຜູ້ສະໜອງຂອງທ່ານຢູ່ບ່ອນນີ້</p>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Wrap -->
      <div v-if="totalItems > 0" class="border-t border-gray-100 px-8 py-5 bg-gray-50/20 flex items-center justify-between font-sans shadow-inner">
         <p class="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] italic leading-none opacity-60">ຈຳນວນທັງໝົດ: {{ totalItems }} ລາຍການ</p>
         <UiPagination
           :current-page="currentPage"
           :total-pages="totalPages"
           :total-items="totalItems"
           :items-per-page="perPage"
           @update:current-page="currentPage = $event"
           @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; fetchSuppliers() }"
         />
      </div>
    </div>

    <!-- Supplier Modal -->
    <SupplierModal 
      :show="showModal" 
      :id="selectedId" 
      @close="showModal = false" 
      @saved="fetchSuppliers" 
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
