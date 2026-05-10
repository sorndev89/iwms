<script setup lang="ts">
/**
 * Purchase Order Detail Page
 * Full Premium UI with Print support.
 */
import { ref, onMounted } from 'vue'
import { useApiStore } from '../../../stores/api'
import { useToastStore } from '../../../stores/toast'
import { useRoute, useRouter } from 'vue-router'
import { 
  ArrowLeft, 
  Printer, 
  CheckCircle2, 
  Clock, 
  Truck,
  Building,
  UserCircle,
  Calendar,
  FileText,
  CreditCard,
  Package,
  Info
} from 'lucide-vue-next'

// @ts-ignore
declare function definePageMeta(meta: any): void;
definePageMeta({
  layout: 'default'
})

const api = useApiStore()
const toast = useToastStore()
const route = useRoute()
const router = useRouter()

// State
const item = ref<any>(null)
const loading = ref(true)

const fetchDetail = async () => {
  loading.value = true
  try {
    const response = await api.get(`/procurement/purchase-orders/${route.params.id}`)
    item.value = response.data.data
  } catch (error: any) {
    toast.error('ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໄດ້')
    router.push('/procurement/purchase-orders')
  } finally {
    loading.value = false
  }
}

onMounted(fetchDetail)

// Formatting
const formatCurrency = (amount: any) => {
  return new Intl.NumberFormat('lo-LA', { style: 'currency', currency: 'LAK' }).format(Number(amount))
}

const formatDate = (dateString: string) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('lo-LA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending': return 'bg-amber-50 text-amber-600 border-amber-100'
    case 'approved': return 'bg-blue-50 text-blue-600 border-blue-100'
    case 'partial': return 'bg-indigo-50 text-indigo-600 border-indigo-100'
    case 'completed': return 'bg-emerald-50 text-emerald-600 border-emerald-100'
    case 'cancelled': return 'bg-rose-50 text-rose-600 border-rose-100'
    default: return 'bg-gray-50 text-gray-600 border-gray-100'
  }
}

const getStatusText = (status: string) => {
  const options: any = {
    pending: 'ລໍຖ້າການອະນຸມັດ',
    approved: 'ອະນຸມັດແລ້ວ',
    partial: 'ຮັບເຄື່ອງແລ້ວບາງສ່ວນ',
    completed: 'ສຳເລັດແລ້ວ',
    cancelled: 'ຍົກເລີກແລ້ວ'
  }
  return options[status] || status
}

const printOrder = () => {
  const win = typeof window !== 'undefined' ? window : null;
  if (win) {
    win.print();
  }
}
</script>

<template>
  <div class="max-w-5xl mx-auto space-y-6">
    <!-- Static Header -->
    <div class="flex items-center justify-between gap-4">
      <div class="flex items-center gap-4">
        <button 
          @click="router.back()"
          class="p-2.5 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all active:scale-95 text-gray-400 hover:text-primary"
        >
          <ArrowLeft class="w-5 h-5" />
        </button>
        <div v-if="item">
          <h1 class="text-xl font-black text-gray-800 tracking-tight uppercase">ລາຍລະອຽດໃບສັ່ງຊື້</h1>
          <p class="text-[11px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">PO Number: {{ item.poNumber }}</p>
        </div>
      </div>
      
      <div class="flex items-center gap-3">
        <button 
          class="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-gray-600 text-sm font-bold rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all active:bg-gray-50"
          @click="printOrder"
        >
          <Printer class="w-5 h-5 text-primary" />
          ພິມໃບສັ່ງຊື້
        </button>
      </div>
    </div>

    <div v-if="loading" class="space-y-6">
      <div class="h-64 bg-gray-100 animate-pulse rounded-3xl border border-dashed border-gray-200"></div>
      <div class="h-96 bg-gray-100 animate-pulse rounded-3xl border border-dashed border-gray-200"></div>
    </div>

    <template v-else-if="item">
      <!-- Main Content Container -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Summary Sidebar -->
        <div class="lg:col-span-1 space-y-6">
          <!-- Status Card -->
          <div class="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <h3 class="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <div class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></div>
              ສະຖານະປະຈຸບັນ
            </h3>
            <div 
              :class="[
                'px-4 py-3 rounded-2xl border text-sm font-black uppercase tracking-widest flex items-center gap-3 shadow-sm',
                getStatusColor(item.status)
              ]"
            >
              <CheckCircle2 v-if="item.status === 'completed'" class="w-5 h-5" />
              <Clock v-else class="w-5 h-5" />
              {{ getStatusText(item.status) }}
            </div>
          </div>

          <!-- Accounting Card -->
          <div class="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <h3 class="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-4 border-b border-gray-50 pb-2 flex items-center gap-2">
              <CreditCard class="w-4 h-4 text-primary" />
              ການລົງບັນຊີ (Account)
            </h3>
            <div class="space-y-4">
              <div v-if="item.debitAccount" class="flex flex-col">
                <span class="text-[11px] text-gray-400 font-bold uppercase tracking-tighter">ບັນຊີໜີ້ (Debit / Dr)</span>
                <span class="text-xs font-black text-gray-700 mt-1 leading-tight">{{ item.debitAccount.code }} - {{ item.debitAccount.nameLa }}</span>
              </div>
              <div v-if="item.creditAccount" class="flex flex-col pt-4 border-t border-gray-50">
                <span class="text-[11px] text-gray-400 font-bold uppercase tracking-tighter">ບັນຊີມີ (Credit / Cr)</span>
                <span class="text-xs font-black text-gray-700 mt-1 leading-tight">{{ item.creditAccount.code }} - {{ item.creditAccount.nameLa }}</span>
              </div>
              <div v-if="!item.debitAccount && !item.creditAccount" class="py-4 text-center">
                <p class="text-[11px] text-gray-400 font-bold uppercase italic">ບໍ່ມີການກຳນົດບັນຊີ</p>
              </div>
            </div>
          </div>

          <!-- Total Amount Card -->
          <div class="bg-primary p-6 rounded-3xl shadow-xl shadow-primary/20 text-white space-y-2 transform transition-all hover:scale-[1.02] active:scale-95 cursor-default">
             <span class="text-[11px] font-black uppercase tracking-widest opacity-70">ຍອດລວມທັງໝົດ (Total)</span>
             <div class="flex items-baseline gap-2">
               <span class="text-3xl font-black tracking-tight font-mono">{{ formatCurrency(item.totalAmount) }}</span>
               <span class="text-xs font-bold opacity-60 uppercase">Lak</span>
             </div>
          </div>
        </div>

        <!-- Details Main Card -->
        <div class="lg:col-span-2 space-y-6">
          <div class="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-full">
            <div class="p-8 grid grid-cols-2 gap-8 bg-gray-50/20 border-b border-gray-50">
              <!-- Supplier Info -->
              <div class="space-y-1">
                <div class="flex items-center gap-2 text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">
                  <UserCircle class="w-3.5 h-3.5 text-primary" />
                  ຜູ້ສະໜອງ
                </div>
                <div class="text-sm font-black text-gray-800 leading-tight">{{ item.supplier?.name }}</div>
                <div class="text-[11px] text-gray-500 font-medium mt-1">{{ item.supplier?.phone || '-' }}</div>
              </div>

              <!-- Date Info -->
              <div class="space-y-1 text-right lg:text-left">
                <div class="flex items-center gap-2 justify-end lg:justify-start text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">
                  <Calendar class="w-3.5 h-3.5 text-primary" />
                  ວັນທີສັ່ງຊື້
                </div>
                <div class="text-sm font-black text-gray-800 leading-tight">{{ formatDate(item.orderDate) }}</div>
                <div class="text-[11px] text-gray-400 font-bold uppercase mt-1 tracking-tighter">Order Date</div>
              </div>

              <!-- Warehouse Info -->
              <div class="space-y-1">
                <div class="flex items-center gap-2 text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">
                  <Building class="w-3.5 h-3.5 text-primary" />
                  ສາງປາຍທາງ
                </div>
                <div class="text-sm font-black text-gray-800 leading-tight">{{ item.warehouse?.name }}</div>
                <div class="text-[11px] text-gray-600 font-bold mt-1 tracking-wider uppercase">{{ item.warehouse?.code || '-' }}</div>
              </div>

              <!-- Created By Info -->
              <div class="space-y-1 text-right lg:text-left">
                <div class="flex items-center gap-2 justify-end lg:justify-start text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">
                  <FileText class="w-3.5 h-3.5 text-primary" />
                  ຜູ້ບັນທຶກ
                </div>
                <div class="text-sm font-black text-gray-800 leading-tight">{{ item.user?.firstName }} {{ item.user?.lastName }}</div>
                <div class="text-[11px] text-gray-200 mt-1 font-mono uppercase tracking-widest text-[11px] opacity-0 group-hover:opacity-100 italic">SECURE LOGGED ENTRY</div>
              </div>
            </div>

            <!-- Items Table -->
            <div class="p-8 overflow-x-auto">
              <div class="flex items-center gap-4 mb-8">
                <div class="w-12 h-12 bg-primary/5 rounded-2xl flex items-center justify-center">
                  <Package class="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 class="text-sm font-black text-gray-800 uppercase tracking-tight">ລາຍການວັດສະດຸ</h3>
                  <p class="text-[11px] text-gray-400 font-bold uppercase tracking-widest">Ordered Goods & Materials</p>
                </div>
              </div>
              
              <table class="w-full">
                <thead>
                  <tr class="text-[11px] text-gray-400 font-black uppercase tracking-[0.2em] border-b border-gray-100">
                    <th class="p-4 text-left font-black">ວັດສະດຸ</th>
                    <th class="p-4 text-center font-black">ຈຳນວນ</th>
                    <th class="p-4 text-right font-black">ລາຄາ/ໜ່ວຍ</th>
                    <th class="p-4 text-right w-36 font-black uppercase tracking-tighter">ລວມ (Subtotal)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-50">
                  <tr v-for="pi in item.items" :key="pi.id" class="group transition-all hover:bg-gray-50/50">
                    <td class="py-5 px-4">
                      <div class="flex flex-col">
                        <span class="text-xs font-black text-gray-700 group-hover:text-primary transition-colors">{{ pi.material?.nameLa }}</span>
                        <span class="text-[11px] text-gray-400 mt-1 font-mono uppercase tracking-tighter">{{ pi.material?.barcode }}</span>
                      </div>
                    </td>
                    <td class="py-5 px-4 text-center">
                      <span class="text-xs font-black text-gray-600 bg-gray-50 px-3 py-1.5 rounded-xl">{{ pi.quantity }}</span>
                    </td>
                    <td class="py-5 px-4 text-right font-mono text-[11px] text-gray-600 tracking-tighter">
                      {{ formatCurrency(pi.unitPrice) }}
                    </td>
                    <td class="py-5 px-4 text-right font-mono text-[11px] font-black text-gray-800">
                      {{ formatCurrency(pi.subTotal) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Notes Section -->
            <div v-if="item.notes" class="p-8 border-t border-gray-100 bg-gray-50/10 mt-auto">
              <h4 class="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <Info class="w-3.5 h-3.5 text-primary" />
                ໝາຍເຫດເພີ່ມເຕີມ
              </h4>
              <p class="text-[13px] text-gray-600 font-medium leading-relaxed italic bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">{{ item.notes }}</p>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Empty State -->
    <div v-else class="flex flex-col items-center justify-center py-32 bg-white rounded-3xl border border-dashed border-gray-200 shadow-sm">
       <div class="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6 animate-pulse">
         <FileText class="w-12 h-12 text-gray-200" />
       </div>
       <h3 class="text-gray-400 font-black uppercase tracking-[0.3em] mb-2">ບໍ່ພົບຂໍ້ມູນໃບສັ່ງຊື້</h3>
       <p class="text-[11px] text-gray-300 font-bold uppercase tracking-widest">No Record Found in Database</p>
    </div>
  </div>
</template>

<style scoped>
@media print {
  .gap-6 { gap: 1.5rem; }
  .max-w-5xl { max-width: 100%; margin: 0; padding: 0.5cm; }
  button, .NuxtLink, .sticky { display: none !important; }
  .rounded-3xl { border-radius: 8px; }
  .shadow-sm, .shadow-xl { box-shadow: none !important; border: 1px solid #eee !important; }
  .bg-gray-50\/20, .bg-gray-50\/10, .bg-gray-50\/5 { background-color: transparent !important; }
  .bg-primary { background-color: #fff !important; color: #000 !important; border: 2px solid #000 !important; }
  .text-white { color: #000 !important; }
  .bg-emerald-50, .bg-amber-50, .bg-blue-50, .bg-indigo-50, .bg-rose-50 { background-color: #fff !important; border-color: #000 !important; color: #000 !important; }
}
</style>
