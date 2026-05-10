<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import { useApiStore } from '../../stores/api'
import { useToastStore } from '../../stores/toast'
import { Plus, Search, FileCheck, Calendar, Warehouse, UserCircle, Eye, ArrowRight, ShoppingBag } from 'lucide-vue-next'

definePageMeta({
  layout: 'default'
})

const api = useApiStore()
const toast = useToastStore()

const items = ref<any[]>([])
const loading = ref(false)
const search = ref('')
const currentPage = ref(1)
const perPage = ref(10)
const totalItems = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)))

const showModal = ref(false)
const selectedId = ref<number | null>(null)
const isReadonly = ref(false)

const openModal = (id: number | null = null, readonly = false) => {
  selectedId.value = id
  isReadonly.value = readonly
  showModal.value = true
}

const parseList = (response: any): any[] => {
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response)) return response
  return []
}

const fetchData = async () => {
  loading.value = true
  try {
    const response: any = await api.get('/procurement/receipts', {
      page: currentPage.value,
      per_page: perPage.value,
      search: search.value
    })

    items.value = parseList(response)
    totalItems.value = Number(response?.meta?.total || items.value.length)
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

watch(currentPage, () => {
  fetchData()
})

const route = useRoute()

onMounted(() => {
  if (route.query.search) {
    search.value = String(route.query.search)
  }
  fetchData()
})

const formatDate = (dateString: string) => {
  if (!dateString) return '---'
  return new Date(dateString).toLocaleDateString('lo-LA')
}
</script>

<template>
  <div class="space-y-5">
    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 px-1 font-sans">
      <div>
        <h1 class="text-xl font-black text-primary tracking-tight flex items-center gap-2">
          <ShoppingBag class="w-6 h-6" />
          ໃບຮັບວັດສະດຸເຂົ້າສາງ (Goods Receipts)
        </h1>
        <p class="text-gray-600 text-xs mt-1.5 font-medium italic">ບັນທຶກ ແລະ ຕິດຕາມການຮັບສິນຄ້າເຂົ້າສາງດ້ວຍມາດຕະຖານ GRN</p>
      </div>
      <button
        @click="openModal()"
        class="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-white text-xs font-black rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 uppercase tracking-widest font-sans"
      >
        <Plus class="w-4 h-4" />
        ສ້າງໃບຮັບໃໝ່
      </button>
    </div>

    <!-- Filters & Search Bar -->
    <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 font-sans mx-1">
      <div class="flex flex-col md:flex-row gap-4">
        <div class="relative flex-grow group">
          <Search class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none group-focus-within:text-primary transition-colors" />
          <input
            v-model="search"
            type="text"
            placeholder="ຄົ້ນຫາເລກທີ GRN ຫຼື PO..."
            class="w-full pl-10 pr-4 py-3 bg-gray-50/80 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all"
          />
        </div>
      </div>
    </div>

    <!-- Data Table -->
    <div class="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden font-sans mx-1 transition-all hover:shadow-md hover:shadow-gray-100/50">
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-xs text-left">
          <thead>
            <tr class="bg-gray-50/80 border-b border-gray-200">
              <th class="px-6 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">ຂໍ້ມູນ GRN</th>
              <th class="px-6 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">ອ້າງອີງ PO</th>
              <th class="px-6 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">ສາງທີ່ຮັບເຂົ້າ</th>
              <th class="px-6 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">ຜູ້ຮັບເຄື່ອງ</th>
              <th class="px-6 py-4 text-center text-xs font-black text-gray-600 uppercase tracking-widest">ສະຖານະ</th>
              <th class="px-6 py-4 text-center text-xs font-black text-gray-600 uppercase tracking-widest w-20">Actions</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-gray-100 italic">
            <template v-if="loading && items.length === 0">
              <UiSkeleton type="table-row" :count="perPage" />
            </template>

            <tr v-else-if="items.length === 0" class="not-italic">
              <td colspan="6" class="p-20 text-center">
                <div class="flex flex-col items-center gap-3 opacity-20">
                  <FileCheck class="w-12 h-12" />
                  <p class="text-xs font-black uppercase tracking-widest">No Goods Receipts Found</p>
                </div>
              </td>
            </tr>

            <tr v-for="item in items" :key="item.id" class="group hover:bg-primary/[0.01] transition-colors not-italic">
              <td class="px-6 py-4">
                <div class="flex flex-col">
                  <span class="font-black text-primary text-sm tracking-tight group-hover:underline cursor-pointer decoration-primary/30" @click="openModal(item.id, true)">{{ item.grnNumber }}</span>
                  <div class="flex items-center gap-1.5 mt-1 text-[11px] text-gray-400 font-bold uppercase tracking-widest italic">
                    <Calendar class="w-3 h-3" />
                    {{ formatDate(item.receiptDate) }}
                  </div>
                </div>
              </td>

              <td class="px-6 py-4">
                <div class="inline-flex items-center gap-2 px-2.5 py-1.5 bg-gray-50 rounded-xl border border-gray-100">
                   <span class="text-[11px] font-black text-gray-600 uppercase tracking-widest">{{ item.po?.poNumber || 'No-PO' }}</span>
                </div>
              </td>

              <td class="px-6 py-4 font-black">
                <div class="flex items-center gap-2">
                  <div class="w-7 h-7 bg-orange-50 text-orange-500 rounded-lg flex items-center justify-center border border-orange-100">
                    <Warehouse class="w-3.5 h-3.5" />
                  </div>
                  <span class="text-[11px] font-bold text-gray-700 uppercase tracking-tight">{{ item.warehouse?.name || 'N/A' }}</span>
                </div>
              </td>

              <td class="px-6 py-4">
                <div class="flex items-center gap-2">
                  <div class="w-8 h-8 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all shadow-sm">
                    <UserCircle class="w-4 h-4" />
                  </div>
                  <div class="flex flex-col">
                     <span class="font-bold text-gray-800 text-xs">{{ item.receiver?.username || '-' }}</span>
                     <span class="text-[11px] text-gray-400 font-bold uppercase tracking-widest leading-none mt-0.5">Inventory Team</span>
                  </div>
                </div>
              </td>

              <td class="px-6 py-4 text-center">
                <div class="flex justify-center">
                  <span class="px-3 py-1 rounded-lg border text-[11px] font-black uppercase tracking-widest flex items-center gap-1.5 bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm shadow-emerald-50/50 transition-all">
                    <div class="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                    ຮັບເຄື່ອງແລ້ວ
                  </span>
                </div>
              </td>

              <td class="px-6 py-4 text-center border-l border-gray-50/50">
                <div class="flex items-center justify-center gap-1.5">
                  <button @click="openModal(item.id, true)" class="p-2 bg-gray-50 text-gray-600 hover:text-primary hover:bg-primary/10 rounded-xl transition-all shadow-sm" title="ເບິ່ງລາຍລະອຽດ">
                    <Eye class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalItems > 0" class="border-t border-gray-100 px-6 py-4 bg-gray-50/20 flex items-center justify-between font-sans">
        <p class="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] italic leading-none">Showing {{ items.length }} of {{ totalItems }} records</p>
        <UiPagination
          :current-page="currentPage"
          :total-pages="totalPages"
          :total-items="totalItems"
          :items-per-page="perPage"
          @update:current-page="currentPage = $event"
          @update:items-per-page="(v: number) => { perPage = v; currentPage = 1; fetchData() }"
        />
      </div>
    </div>

    <ProcurementGoodsReceiptModal
      :show="showModal"
      :id="selectedId"
      :readonly="isReadonly"
      @close="showModal = false"
      @saved="fetchData"
    />
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 10px;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
.space-y-5 {
  animation: fadeIn 0.4s ease-out;
}
</style>

