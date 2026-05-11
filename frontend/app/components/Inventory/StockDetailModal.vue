<script setup lang="ts">
import { ref, watch } from 'vue'
import { Package, Warehouse, History, Settings2, AlertTriangle, Loader2 } from 'lucide-vue-next'
const { formatNumber, formatCurrency, formatDateTime, formatDate } = useFormatter()
import { useApiStore } from '~/stores/api'
import BaseModal from '../ui/BaseModal.vue'

const props = defineProps<{
  show: boolean
  stock?: any
}>()

const emit = defineEmits(['close'])

const api = useApiStore()
const historyData = ref<any[]>([])
const isHistoryLoading = ref(false)

const fetchHistory = async () => {
  if (!props.stock) return
  
  isHistoryLoading.value = true
  try {
    const res = await api.get('/inventory/transactions', {
      materialId: props.stock.materialId,
      perPage: 10,
      page: 1,
      sortBy: 'id',
      sortDirection: 'desc'
    })
    historyData.value = res.data?.data || res.data || []
  } catch (err) {
    historyData.value = []
  } finally {
    isHistoryLoading.value = false
  }
}

watch(() => props.show, (newVal) => {
  if (newVal) fetchHistory()
})
</script>

<template>
  <BaseModal :show="props.show" title="ລາຍລະອຽດສິນຄ້າ ແລະ ປະຫວັດຄວາມເຄື່ອນໄຫວ" size="full" @close="emit('close')">
    <div v-if="props.stock" class="p-2 space-y-8 pb-10 custom-scrollbar">
      
      <!-- TOP SECTION: Material Identity & Key metrics -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
         <!-- LEFT: Image & Core Info -->
         <div class="lg:col-span-4 space-y-6 font-sans">
            <div class="bg-white rounded-xl border border-gray-300 p-5 shadow-sm text-center transition-all hover:shadow-md">
               <div class="w-48 h-48 mx-auto rounded-2xl overflow-hidden border-4 border-gray-50 bg-gray-50 flex items-center justify-center shadow-inner group">
                  <img v-if="props.stock.material?.image" :src="props.stock.material.image" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  <Package v-else class="w-20 h-20 text-gray-200" />
               </div>
               
               <div class="mt-6 space-y-2">
                  <h2 class="text-2xl font-black text-gray-900 tracking-tight uppercase leading-tight">{{ props.stock.material?.nameLa || props.stock.material?.name_la }}</h2>
                  <p class="text-sm font-medium text-gray-400 tracking-tight italic">{{ props.stock.material?.nameEn || props.stock.material?.name_en || '---' }}</p>
               </div>

               <div class="flex items-center justify-center gap-2 mt-6">
                  <span class="px-4 py-1.5 bg-primary/5 text-primary rounded-xl text-xs font-mono font-black border border-primary/10 tracking-widest leading-none">{{ props.stock.material?.barcode || 'NO-SKU' }}</span>
                  <span class="px-4 py-1.5 bg-gray-50 text-gray-500 rounded-xl text-xs font-black border border-gray-100 uppercase tracking-widest leading-none">{{ props.stock.material?.unit?.name }}</span>
               </div>
            </div>

            <!-- Stock Specific Details Card -->
            <div class="bg-primary/[0.02] rounded-xl border border-primary/10 p-5 space-y-4 shadow-sm">
               <div class="flex items-center gap-2">
                  <div class="w-1.5 h-5 bg-primary rounded-full shadow-sm shadow-primary/30"></div>
                  <h3 class="text-xs font-black text-gray-900 uppercase tracking-widest leading-none">ຂໍ້ມູນສະຕັອກ (Stock Stats)</h3>
               </div>
               <div class="grid grid-cols-1 gap-4">
                  <div class="p-5 bg-white rounded-2xl border border-primary/10 shadow-sm flex items-center justify-between group hover:border-primary transition-all">
                     <div>
                        <span class="text-[11px] font-black text-gray-400 uppercase tracking-widest block mb-2 leading-none">ຍອດຄົງເຫຼືອປັດຈຸບັນ</span>
                        <p class="text-2xl font-black text-primary tabular-nums leading-none">{{ formatNumber(props.stock.currentQuantity) }} <span class="text-xs">{{ props.stock.material?.unit?.name }}</span></p>
                     </div>
                     <div class="p-3 bg-primary/5 rounded-xl text-primary transform group-hover:rotate-12 transition-transform">
                        <Package class="w-6 h-6" />
                     </div>
                  </div>
                  <div class="p-5 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
                     <div class="space-y-2">
                        <span class="text-[11px] font-black text-gray-400 uppercase tracking-widest block leading-none font-sans">Warehouse / Location</span>
                        <p class="text-xs font-black text-gray-900 uppercase flex items-center gap-2 leading-none">
                           <Warehouse class="w-4 h-4 text-primary" />
                           {{ props.stock.warehouse?.name }}
                        </p>
                        <p class="text-[11px] font-bold text-gray-500 uppercase italic opacity-70 leading-none">{{ props.stock.location?.name || '---' }}</p>
                     </div>
                  </div>
                  <div class="p-5 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
                     <div class="space-y-2">
                        <span class="text-[11px] font-black text-gray-400 uppercase tracking-widest block leading-none">Lot & Expiry</span>
                        <p class="text-xs font-black text-gray-900 uppercase leading-none">LOT: {{ props.stock.lotNumber || '---' }}</p>
                        <p v-if="props.stock.expiryDate" class="text-[11px] font-black text-rose-500 uppercase italic flex items-center gap-1.5 mt-2 leading-none">
                           <AlertTriangle class="w-3.5 h-3.5" />
                           EXP: {{ formatDate(props.stock.expiryDate) }}
                        </p>
                     </div>
                  </div>
               </div>
            </div>
         </div>

         <!-- RIGHT: Deep Material Info & History -->
         <div class="lg:col-span-8 space-y-8 font-sans">
            <!-- Material attributes grid -->
            <div class="bg-white rounded-xl border border-gray-300 p-5 shadow-sm transition-all hover:shadow-md">
               <div class="flex items-center gap-2 mb-8 text-primary">
                  <Settings2 class="w-5 h-5 shadow-sm" />
                  <h3 class="text-xs font-black uppercase tracking-widest leading-none">ຄຸນສົມບັດວັດສະດຸ (Material Attributes)</h3>
               </div>
               <div class="grid grid-cols-2 md:grid-cols-3 gap-10">
                  <div class="space-y-2">
                     <span class="text-[11px] font-black text-gray-400 uppercase tracking-[0.1em] block leading-none">ໝວດໝູ່</span>
                     <p class="text-xs font-bold text-gray-900 uppercase tracking-tight leading-none">{{ props.stock.material?.category?.name || props.stock.material?.category_name || '---' }}</p>
                  </div>
                  <div class="space-y-2">
                     <span class="text-[11px] font-black text-gray-400 uppercase tracking-[0.1em] block leading-none">ຕົ້ນທຶນສະເລ່ຍ</span>
                     <p class="text-xs font-black text-primary tabular-nums leading-none">{{ formatCurrency(props.stock.material?.avgCost || props.stock.material?.avg_cost || 0) }} LAK</p>
                  </div>
                  <div class="space-y-2">
                     <span class="text-[11px] font-black text-amber-500 uppercase tracking-[0.1em] block leading-none">Reorder Point</span>
                     <p class="text-xs font-black text-amber-600 tabular-nums leading-none">{{ props.stock.material?.reorderPoint }} <span class="text-[11px]">{{ props.stock.material?.unit?.name }}</span></p>
                  </div>
                  <div class="space-y-2">
                     <span class="text-[11px] font-black text-gray-400 uppercase tracking-[0.1em] block leading-none">Costing Method</span>
                     <p class="text-xs font-bold text-gray-700 uppercase tracking-tight leading-none">{{ props.stock.material?.costingMethod?.replace('_', ' ') || 'WAC' }}</p>
                  </div>
                  <div class="space-y-2 md:col-span-2">
                     <span class="text-[11px] font-black text-gray-400 uppercase tracking-[0.1em] block leading-none">ປະເພດການຕິດຕາມ</span>
                     <div class="flex flex-wrap gap-3 mt-1">
                        <span v-if="props.stock.material?.requiresLotNumber" class="px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100 uppercase tracking-tight text-[11px] font-black shadow-sm leading-none">Lot Required</span>
                        <span v-if="props.stock.material?.trackExpiryDate" class="px-2.5 py-1 bg-amber-50 text-amber-600 rounded-lg border border-amber-100 uppercase tracking-tight text-[11px] font-black shadow-sm leading-none">Track Expiry</span>
                        <span v-if="!props.stock.material?.requiresLotNumber && !props.stock.material?.trackExpiryDate" class="italic opacity-50 text-xs font-medium">No special tracking</span>
                     </div>
                  </div>
               </div>
            </div>

            <!-- Transaction History Table -->
            <div class="bg-gray-50/30 rounded-xl border border-gray-100 p-5 shadow-sm transition-all hover:shadow-md">
               <div class="flex items-center justify-between mb-8">
                  <div class="flex items-center gap-2">
                     <History class="w-5 h-5 text-gray-400" />
                     <h3 class="text-xs font-black text-gray-900 uppercase tracking-widest leading-none">ປະຫວັດການເຄື່ອນໄຫວຫຼ້າສຸດ (Movement History)</h3>
                  </div>
                  <NuxtLink :to="`/inventory/transactions?search=${props.stock.material?.barcode || ''}`" class="text-[11px] font-black text-primary hover:text-white hover:bg-primary transition-colors uppercase tracking-widest bg-white px-4 py-2 rounded-xl border border-gray-200 shadow-sm leading-none">View All Records</NuxtLink>
               </div>

               <div class="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
                  <table class="w-full text-[11px] text-left">
                     <thead class="bg-gray-50 border-b border-gray-100 font-black uppercase tracking-widest text-gray-500">
                        <tr>
                           <th class="px-6 py-4">ວັນທີ/ເວລາ</th>
                           <th class="px-6 py-4">ປະເພດ</th>
                           <th class="px-6 py-4">ເລກທີເອກະສານ</th>
                           <th class="px-6 py-4 text-right">ຈຳນວນ</th>
                        </tr>
                     </thead>
                     <tbody class="divide-y divide-gray-50">
                        <tr v-if="isHistoryLoading">
                           <td colspan="4" class="p-12 text-center">
                              <div class="flex flex-col items-center gap-3">
                                 <Loader2 class="w-8 h-8 animate-spin text-primary" />
                                 <p class="text-[11px] font-black text-gray-400 uppercase tracking-widest">Loading history...</p>
                              </div>
                           </td>
                        </tr>
                        <tr v-else-if="historyData.length === 0">
                           <td colspan="4" class="p-12 text-center">
                              <div class="flex flex-col items-center gap-3 opacity-20">
                                 <History class="w-10 h-10" />
                                 <p class="text-[11px] font-black uppercase tracking-widest italic text-gray-500">ບໍ່ມີປະຫວັດການເຄື່ອນໄຫວໃນຂະນະນີ້</p>
                              </div>
                           </td>
                        </tr>
                        <tr v-for="h in historyData" :key="h.id" class="hover:bg-primary/[0.01] transition-colors group">
                           <td class="px-6 py-4 font-bold text-gray-500 whitespace-nowrap">{{ formatDateTime(h.transactionDatetime) }}</td>
                           <td class="px-6 py-4">
                              <span :class="[
                                 h.quantity > 0 ? 'text-emerald-500 bg-emerald-50/50' : 'text-rose-500 bg-rose-50/50',
                                 'font-black uppercase tracking-tight px-2 py-1 rounded-lg border border-current/10 text-[11px]'
                              ]">{{ h.transactionType }}</span>
                           </td>
                           <td class="px-6 py-4 font-black text-gray-700 tracking-tight">{{ h.referenceNumber || '---' }}</td>
                           <td class="px-6 py-4 text-right tabular-nums">
                              <span :class="h.quantity > 0 ? 'text-emerald-600' : 'text-rose-600'" class="font-black text-xs">
                                 {{ h.quantity > 0 ? '+' : '' }}{{ formatNumber(h.quantity) }}
                              </span>
                           </td>
                        </tr>
                     </tbody>
                  </table>
               </div>
            </div>
         </div>
      </div>
    </div>
    <template #footer>
      <div class="px-6 py-3 bg-gray-50/50 flex w-full justify-end border-t border-gray-100">
         <button 
           @click="emit('close')"
           class="px-8 py-2.5 bg-gray-900 text-white text-[11px] font-black rounded-lg hover:bg-gray-800 transition-all shadow-lg hover:shadow-gray-900/20 uppercase tracking-[0.2em] transform active:scale-95 transition-all"
         >
           ປີດໜ້າຕ່າງ (Close)
         </button>
      </div>
    </template>
  </BaseModal>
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
