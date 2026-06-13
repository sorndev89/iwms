<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import { useApiStore } from '../../../stores/api'
import { useToastStore } from '../../../stores/toast'
import { useAlertStore } from '~/stores/alert'
import { Plus, Search, FileCheck, Calendar, Warehouse, User, Eye, Edit, Trash2, ArrowRight, BarChart3 } from 'lucide-vue-next'
import { usePermission } from '~/composables/usePermission'
import GoodsReceiptModal from '~/components/Procurement/GoodsReceiptModal.vue'

definePageMeta({
  layout: 'default'
})

const api = useApiStore()
const toast = useToastStore()
const alert = useAlertStore()
const { can } = usePermission()
const { formatDate } = useFormatter()

// State
const items = ref<any[]>([])
const loading = ref(false)
const search = ref('')
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = computed(() => Math.ceil(totalItems.value / perPage.value) || 1)

// Modal State
const showModal = ref(false)
const selectedId = ref<number | null>(null)
const isReadonly = ref(false)

const openModal = (id: number | null = null, readonly = false) => {
  selectedId.value = id
  isReadonly.value = readonly
  showModal.value = true
}

// Fetch Data
const fetchData = async () => {
  loading.value = true
  try {
    const response = await api.get('/procurement/receipts', {
      page: currentPage.value,
      limit: perPage.value,
      search: search.value
    })
    const payload: any = response
    items.value = Array.isArray(payload.data) ? payload.data : []
    totalItems.value = Number(payload.meta?.total || items.value.length)
  } catch (error: any) {
    toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໃບຮັບສິນຄ້າໄດ້')
  } finally {
    loading.value = false
  }
}

watch([search, perPage], () => {
  currentPage.value = 1
  fetchData()
})

onMounted(fetchData)

const handleDelete = (id: number) => {
  alert.show({
    title: 'ຢືນຢັນການລຶບໃບຮັບເຄື່ອງ',
    message: 'ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລຶບໃບຮັບເຄື່ອງນີ້? ການລຶບຈະສົ່ງຜົນໃຫ້ Stock ຖືກ Revert ກັບຄືນ.',
    type: 'danger',
    confirmText: 'ຢືນຢັນລຶບ',
    onConfirm: async () => {
      try {
        await api.remove('/procurement/receipts', id)
        toast.success('ລຶບໃບຮັບເຄື່ອງສຳເລັດ')
        fetchData()
      } catch (error: any) {}
    }
  })
}

// formatDate is now provided by useFormatter
</script>

<template>
  <div class="space-y-6 font-lao">
    <!-- Page Header (Raw HTML style like Jobs) -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100 shadow-sm transition-transform">
          <FileCheck class="w-5 h-5 text-emerald-600 shadow-sm" />
        </div>
        <div>
          <h1 class="text-lg font-black text-emerald-600 tracking-tight leading-tight uppercase">ໃບຮັບສິນຄ້າ (Goods Receipts)</h1>
          <p class="text-gray-400 text-[10px] mt-1 font-black italic opacity-80 uppercase tracking-[0.2em] leading-none">ຈັດການການຮັບວັດສະດຸເຂົ້າສາງ ແລະ ອັບເດດສະຕັອກ</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <NuxtLink
          v-if="can('reports.procurement')"
          to="/reports/procurement/grn"
          class="flex items-center gap-2 bg-white text-emerald-700 border border-emerald-100 px-5 py-3 rounded-xl font-black text-xs shadow-sm hover:bg-emerald-50 active:scale-95 transition-all uppercase tracking-widest"
        >
          <BarChart3 class="w-4.5 h-4.5" />
          ເບິ່ງລາຍງານ GRN
        </NuxtLink>
        <button 
          v-if="can('receipts.create')"
          @click="openModal()"
          class="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg shadow-emerald-200 hover:scale-105 active:scale-95 transition-all uppercase tracking-widest"
        >
          <Plus class="w-5 h-5" />
          ຮັບເຄື່ອງເຂົ້າສາງ
        </button>
      </div>
    </div>

    <!-- Filters & Search -->
    <div class="card p-5 flex flex-col md:flex-row items-center gap-4 mx-1 transition-all hover:shadow-md">
      <div class="flex-grow w-full md:max-w-md relative group">
        <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 pointer-events-none group-focus-within:text-emerald-500 transition-colors" />
        <input 
          v-model="search"
          type="text" 
          placeholder="ຄົ້ນຫາເລກທີ GRN ຫຼື PO..." 
          class="w-full pl-11 pr-4 py-3 bg-gray-50/50 border border-gray-100 rounded-xl text-xs font-black text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all outline-none"
        >
      </div>
    </div>

    <!-- Table Section -->
    <div class="table-container transition-all hover:shadow-md">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="table-modern">
          <thead>
            <tr class="italic">
              <th class="px-6 py-5 leading-none">ເລກທີ GRN / ວັນທີ</th>
              <th class="px-6 py-5 leading-none">ອ້າງອີງ PO</th>
              <th class="px-6 py-5 leading-none">ສາງທີ່ຮັບເຂົ້າ</th>
              <th class="px-6 py-5 leading-none">ຜູ້ຮັບ</th>
              <th class="px-6 py-5 text-center leading-none">ສະຖານະ</th>
              <th class="px-6 py-5 text-center leading-none w-24 shadow-inner">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50/50">
            <template v-if="loading && items.length === 0">
               <tr v-for="i in 5" :key="i" class="animate-pulse">
                  <td v-for="j in 6" :key="j" class="px-6 py-6"><div class="h-10 bg-gray-50/50 rounded-xl w-full"></div></td>
               </tr>
            </template>
            <tr v-else-if="items.length === 0 && !loading">
              <td colspan="6" class="py-24 text-center">
                <div class="flex flex-col items-center gap-4 opacity-20 translate-y-4">
                  <FileCheck class="w-16 h-16 text-gray-400" />
                  <p class="text-[11px] font-black uppercase tracking-widest italic leading-none">ບໍ່ມີຂໍ້ມູນໃບຮັບສິນຄ້າທີ່ຈະສະແດງ</p>
                </div>
              </td>
            </tr>
            <tr 
              v-for="item in items" 
              :key="item.id"
              class="group hover:bg-emerald-50/[0.01] transition-colors"
            >
              <td class="px-6 py-5">
                <div class="flex flex-col gap-1.5">
                  <span class="text-xs font-black text-gray-800 tracking-tight leading-none uppercase group-hover:text-emerald-600 transition-colors">{{ item.grnNumber }}</span>
                  <div class="flex items-center gap-1.5 text-[11px] text-gray-400 font-black uppercase tracking-widest italic leading-none opacity-60">
                    <Calendar class="w-3.5 h-3.5 opacity-40" />
                    {{ formatDate(item.receiptDate) }}
                  </div>
                </div>
              </td>
              <td class="px-6 py-5">
                <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-50/50 border border-gray-100 rounded-xl text-[11px] font-black text-gray-400 font-mono tracking-widest shadow-sm group-hover:bg-white transition-colors">
                  <ArrowRight class="w-3 h-3 opacity-30" />
                  {{ item.po?.poNumber || 'N/A' }}
                </div>
              </td>
              <td class="px-6 py-5">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 bg-gray-50 border border-gray-100 rounded-xl flex items-center justify-center text-gray-300 group-hover:bg-amber-500 group-hover:text-white transition-all shadow-sm">
                    <Warehouse class="w-4.5 h-4.5" />
                  </div>
                  <span class="font-black text-gray-800 text-[11px] tracking-tight leading-none uppercase">{{ item.warehouse?.name }}</span>
                </div>
              </td>
              <td class="px-6 py-5">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 bg-gray-50 border border-gray-100 rounded-full flex items-center justify-center text-gray-300 group-hover:bg-primary group-hover:text-white transition-all shadow-sm">
                    <User class="w-4.5 h-4.5" />
                  </div>
                  <span class="font-black text-gray-800 text-[11px] tracking-tight leading-none uppercase">{{ item.receiver?.username }}</span>
                </div>
              </td>
              <td class="px-6 py-5 text-center">
                <span class="px-3.5 py-1.5 rounded-xl bg-white border border-emerald-100 text-emerald-600 text-[11px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-sm shadow-emerald-50 leading-none">
                  <div class="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                  ຮັບເຄື່ອງແລ້ວ
                </span>
              </td>
              <td class="px-6 py-5 text-right border-l border-gray-50/50">
                <div class="flex items-center justify-center gap-1.5 translate-x-1 group-hover:translate-x-0 transition-transform">
                  <button 
                    @click="openModal(item.id, true)"
                    class="p-2.5 bg-gray-50 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm active:scale-95"
                    title="View"
                  >
                    <Eye class="w-4.5 h-4.5" />
                  </button>
                  <button 
                    v-if="can('receipts.edit')"
                    @click="openModal(item.id, false)"
                    class="p-2.5 bg-gray-50 text-gray-400 hover:text-amber-500 hover:bg-amber-50 rounded-xl transition-all shadow-sm active:scale-95"
                    title="Edit"
                  >
                    <Edit class="w-4.5 h-4.5" />
                  </button>
                  <button 
                    v-if="can('receipts.delete')"
                    @click="handleDelete(item.id)"
                    class="p-2.5 bg-gray-50 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all shadow-sm active:scale-95"
                    title="Delete"
                  >
                    <Trash2 class="w-4.5 h-4.5" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Section -->
      <div class="px-8 py-5 border-t border-gray-100 bg-gray-50/30 flex items-center justify-between">
        <p class="text-[11px] text-gray-400 font-black uppercase tracking-[0.2em] italic leading-none">
          TOTAL {{ totalItems }} RECEIPT RECORDS
        </p>
        <UiPagination 
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-items="totalItems"
          :items-per-page="perPage"
          @update:current-page="currentPage = $event; fetchData()"
        />
      </div>
    </div>

    <!-- Modals -->
    <GoodsReceiptModal :show="showModal" :id="selectedId" :readonly="isReadonly" @close="showModal = false" @saved="fetchData" />
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  height: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(16, 185, 129, 0.05);
  border-radius: 10px;
}
</style>
